import { log } from "@/lib/log";
import { and, eq, lte, sql } from "drizzle-orm";
import { getDb, type Db } from "@/lib/db/client";
import { outboxJobs } from "@/lib/db/schema";
import { withStore } from "@/lib/db/with-store";
import { getOrder } from "@/lib/orders/service";
import { getInvoiceProvider } from "@/lib/invoices";
import { getEmailProvider } from "@/lib/email";
import {
  merchantNewOrderEmail,
  orderConfirmationEmail,
  orderStatusEmail,
} from "@/lib/email/templates";
import { invoices, stores } from "@/lib/db/schema";
import {
  storeManagerEmails,
  verifiedPrimaryDomain,
} from "@/lib/tenancy/stores";
import { readNotifications } from "@/lib/notifications/settings";
import { appOrigin } from "@/lib/payments";
import { orderAttributionSchema } from "@/lib/marketing/attribution";
import { sendCapiPurchase } from "@/lib/marketing/capi";
import { readCapiToken, readMarketingRaw } from "@/lib/marketing/settings";
import { storeBaseUrl } from "@/lib/storefront/urls";
import { orderStatusSchema } from "./types";
import { handleChatJob, isChatJob } from "@/lib/chat/jobs";

const MAX_ATTEMPTS = 5;
const LEASE_SECONDS = 120;

type Job = typeof outboxJobs.$inferSelect;

async function storeName(storeId: string, db?: Db) {
  const [s] = await withStore(
    storeId,
    (tx) => tx.select({ name: stores.name }).from(stores),
    db,
  );
  return s?.name ?? "";
}

async function handle(job: Job, db?: Db) {
  if (isChatJob(job.type)) return handleChatJob(job, db);
  const orderId = String((job.payload as { orderId?: string }).orderId ?? "");
  const order = await getOrder(job.storeId, orderId, db);
  if (!order) return; // order gone: nothing to do

  if (job.type === "create_invoice") {
    if (order.invoice) return;
    const provider = getInvoiceProvider();
    const doc = await provider.createInvoiceReceipt({
      id: order.id,
      number: order.number,
      totalAgorot: order.totalAgorot,
      vatRateBp: order.vatRateBp,
      customer: order.customer
        ? {
            name: order.customer.name,
            email: order.customer.email,
            phone: order.customer.phoneE164,
          }
        : null,
      items: order.items.map((i) => ({
        title: i.titleSnapshot,
        qty: i.qty,
        unitPriceAgorot: i.unitPriceAgorot,
      })),
    });
    await withStore(
      job.storeId,
      (tx) =>
        tx
          .insert(invoices)
          .values({
            storeId: job.storeId,
            orderId,
            provider: provider.name,
            providerDocId: doc.docId,
            url: doc.url,
          })
          .onConflictDoNothing(),
      db,
    );
    return;
  }

  if (job.type === "send_order_email" || job.type === "send_status_email") {
    const to = order.customer?.email;
    if (!to) return;
    const mail = {
      storeName: await storeName(job.storeId, db),
      number: order.number,
      totalAgorot: order.totalAgorot,
      customerName: order.customer?.name ?? "",
      items: order.items.map((i) => ({
        title: i.titleSnapshot,
        qty: i.qty,
        unitPriceAgorot: i.unitPriceAgorot,
      })),
    };
    const msg =
      job.type === "send_order_email"
        ? orderConfirmationEmail(to, mail, order.invoice?.url)
        : orderStatusEmail(
            to,
            mail,
            orderStatusSchema.parse(
              (job.payload as { status?: string }).status,
            ),
          );
    await getEmailProvider().send(msg);
    return;
  }
  if (job.type === "notify_merchant_order") {
    const [st] = await withStore(
      job.storeId,
      (tx) =>
        tx
          .select({ name: stores.name, settings: stores.settings })
          .from(stores),
      db,
    );
    if (!st || !readNotifications(st.settings).newOrderEmail) return;
    const mail = getEmailProvider();
    for (const to of await storeManagerEmails(job.storeId, db))
      await mail.send(
        merchantNewOrderEmail(to, {
          storeName: st.name,
          number: order.number,
          totalAgorot: order.totalAgorot,
          customerName: order.customer?.name ?? "",
          channel: order.channel,
          fulfillment: order.shippingMethod,
          link: `${appOrigin()}/stores/${job.storeId}/orders/${order.id}`,
          items: order.items.map((i) => ({
            title: i.titleSnapshot,
            qty: i.qty,
            unitPriceAgorot: i.unitPriceAgorot,
          })),
        }),
      );
    return;
  }
  if (job.type === "meta_capi_purchase") {
    const [s] = await withStore(
      job.storeId,
      (tx) =>
        tx
          .select({ slug: stores.slug, settings: stores.settings })
          .from(stores),
      db,
    );
    if (!s) return;
    const domain = await verifiedPrimaryDomain(job.storeId, db);
    const att = orderAttributionSchema.safeParse(order.attribution);
    await sendCapiPurchase({
      pixelId: readMarketingRaw(s.settings).metaPixelId,
      token: readCapiToken(s.settings),
      eventSourceUrl: `${storeBaseUrl({ slug: s.slug, primaryDomain: domain })}/checkout/success`,
      order: {
        id: order.id,
        totalAgorot: order.totalAgorot,
        createdAt: order.createdAt,
        paidAt: order.paidAt,
        attribution: att.success ? att.data : null,
        customer: order.customer
          ? { email: order.customer.email, phoneE164: order.customer.phoneE164 }
          : null,
        items: order.items.map((i) => ({ variantId: i.variantId, qty: i.qty })),
      },
    });
    return;
  }
  throw new Error(`unknown job type ${job.type}`);
}

/**
 * Claims due jobs with a short lease (so concurrent workers don't double-run), runs them,
 * and retries failures with backoff. Safe to call from cron and right after a payment.
 */
export async function runOutbox({
  limit = 20,
  db = getDb(),
}: { limit?: number; db?: Db } = {}) {
  const claimed = await db.execute<Job & Record<string, unknown>>(sql`
    update outbox_jobs set attempts = attempts + 1, run_at = now() + make_interval(secs => ${LEASE_SECONDS})
    where id in (
      select id from outbox_jobs where status = 'pending' and run_at <= now()
      order by run_at limit ${limit} for update skip locked
    )
    returning id, store_id as "storeId", type, payload, attempts`);

  let done = 0;
  let failed = 0;
  for (const row of claimed.rows as unknown as (Job & { attempts: number })[]) {
    try {
      await handle(row, db);
      await db
        .update(outboxJobs)
        .set({ status: "done", lastError: null })
        .where(eq(outboxJobs.id, row.id));
      done++;
    } catch (e) {
      failed++;
      log.error("outbox.job_failed", e, {
        storeId: row.storeId,
        job: row.type,
        attempt: row.attempts,
      });
      const exhausted = row.attempts >= MAX_ATTEMPTS;
      await db
        .update(outboxJobs)
        .set({
          status: exhausted ? "failed" : "pending",
          lastError: String(e instanceof Error ? e.message : e).slice(0, 500),
          runAt: sql`now() + make_interval(secs => ${Math.min(2 ** row.attempts * 30, 3600)})`,
        })
        .where(
          and(
            eq(outboxJobs.id, row.id),
            lte(outboxJobs.attempts, MAX_ATTEMPTS),
          ),
        );
    }
  }
  return { claimed: claimed.rows.length, done, failed };
}
