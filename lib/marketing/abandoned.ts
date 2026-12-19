import { createHmac, timingSafeEqual } from "node:crypto";
import { and, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { getDb, type Db } from "@/lib/db/client";
import { customers, discounts, orders } from "@/lib/db/schema";
import { withStore, type StoreTx } from "@/lib/db/with-store";
import { enqueue } from "@/lib/outbox/enqueue";

/**
 * Abandoned checkout = the customer filled in their details (a `pending_payment` web order exists) but didn't pay.
 * One reminder e-mail per order, only to customers who opted in to marketing (Israeli anti-spam law §30A),
 * with an unsubscribe link. The link restores the same cart; prices are recomputed as always.
 */
export const REMINDER_DELAYS = [60, 180, 1440] as const;
export const MAX_AGE_HOURS = 72;

export const abandonedSettingsSchema = z.object({
  enabled: z.boolean().default(false),
  delayMinutes: z
    .number()
    .int()
    .refine((n) => (REMINDER_DELAYS as readonly number[]).includes(n))
    .default(60),
  couponCode: z.string().trim().toUpperCase().max(40).nullable().default(null),
});
export type AbandonedSettings = z.infer<typeof abandonedSettingsSchema>;

export function readAbandoned(settings: unknown): AbandonedSettings {
  const raw = (settings as { abandonedCart?: unknown } | null)?.abandonedCart;
  const r = abandonedSettingsSchema.safeParse(raw ?? {});
  return r.success ? r.data : abandonedSettingsSchema.parse({});
}

// ── signed links: <id>.<expiry>.<hmac(purpose, storeId, id, expiry)>
type Purpose = "recover" | "unsubscribe";

function secret() {
  const s = process.env.AUTH_SECRET;
  if (!s) throw new Error("AUTH_SECRET is required for signed links");
  return s;
}
const sign = (p: Purpose, storeId: string, id: string, exp: number) =>
  createHmac("sha256", secret())
    .update(`${p}|${storeId}|${id}|${exp}`)
    .digest("base64url");

export function signLink(
  p: Purpose,
  storeId: string,
  id: string,
  ttlDays: number,
  now = Date.now(),
) {
  const exp = Math.floor(now / 1000) + ttlDays * 86_400;
  return `${id}.${exp}.${sign(p, storeId, id, exp)}`;
}

/** Returns the id when the token is genuine, for this store and purpose, and not expired. */
export function verifyLink(
  p: Purpose,
  storeId: string,
  token: string | null | undefined,
  now = Date.now(),
): string | null {
  const m = /^([0-9a-f-]{36})\.(\d{9,11})\.([\w-]{43})$/.exec(token ?? "");
  if (!m) return null;
  const [, id, expS, sig] = m;
  const exp = Number(expS);
  if (exp * 1000 < now) return null;
  const want = Buffer.from(sign(p, storeId, id, exp));
  const got = Buffer.from(sig);
  return want.length === got.length && timingSafeEqual(want, got) ? id : null;
}

/** The store's reminder coupon, only if it can still be used right now. */
export async function usableCoupon(tx: StoreTx, code: string | null) {
  if (!code) return null;
  const [d] = await tx
    .select()
    .from(discounts)
    .where(and(eq(discounts.code, code), eq(discounts.status, "active")));
  const now = new Date();
  if (
    !d ||
    (d.startsAt && d.startsAt > now) ||
    (d.endsAt && d.endsAt < now) ||
    (d.usageLimit !== null && d.usedCount >= d.usageLimit)
  )
    return null;
  return d;
}

const candidatesSql = (delayMinutes: number) => sql`
  select o.id from orders o
  join customers c on c.id = o.customer_id
  join carts k on k.id = o.cart_id
  where o.status = 'pending_payment' and o.payment_method = 'card' and o.channel = 'web' and o.recovery_sent_at is null
    and o.created_at <= now() - make_interval(mins => ${delayMinutes})
    and o.created_at >= now() - make_interval(hours => ${MAX_AGE_HOURS})
    and c.marketing_opt_in and c.email is not null and k.status = 'open'
    and not exists (
      select 1 from orders p where p.customer_id = o.customer_id
        and p.paid_at is not null and p.paid_at > o.created_at)
  order by o.created_at limit 50`;

/** Finds due abandoned checkouts in every store that turned reminders on and queues one e-mail each. */
export async function sweepAbandonedCheckouts(db: Db = getDb()) {
  const enabled = await db.execute<{ id: string }>(sql`
    select id from stores
    where status = 'active' and (settings -> 'abandonedCart' ->> 'enabled') = 'true'`);
  let queued = 0;
  for (const { id: storeId } of enabled.rows) {
    queued += await withStore(
      storeId,
      async (tx) => {
        const [s] = await tx
          .execute<{ settings: unknown }>(
            sql`select settings from stores where id = ${storeId}`,
          )
          .then((r) => r.rows);
        const cfg = readAbandoned(s?.settings);
        if (!cfg.enabled) return 0;
        const due = (
          await tx.execute<{ id: string }>(candidatesSql(cfg.delayMinutes))
        ).rows;
        for (const { id } of due) {
          await tx
            .update(orders)
            .set({ recoverySentAt: new Date() })
            .where(eq(orders.id, id));
          await enqueue(
            tx,
            storeId,
            "abandoned_cart_email",
            { orderId: id },
            `abandoned:${id}`,
          );
        }
        return due.length;
      },
      db,
    );
  }
  return { queued };
}

/** Dashboard numbers for the last `days` days. */
export async function abandonedStats(storeId: string, days = 30, db?: Db) {
  const [r] = await withStore(
    storeId,
    (tx) =>
      tx
        .execute<{
          abandoned: number;
          reminded: number;
          recovered: number;
          recovered_agorot: number;
        }>(
          sql`
        with reminded as (
          select cart_id, recovery_sent_at from orders
          where recovery_sent_at >= now() - make_interval(days => ${days})
        ), recovered as (
          select distinct on (p.cart_id) p.cart_id, p.total_agorot from orders p
          join reminded r on r.cart_id = p.cart_id
          where p.paid_at > r.recovery_sent_at
          order by p.cart_id, p.paid_at)
        select
          (select count(distinct o.cart_id) from orders o
            where o.channel = 'web' and o.cart_id is not null
              and o.created_at >= now() - make_interval(days => ${days})
              and not exists (select 1 from orders p where p.cart_id = o.cart_id and p.paid_at is not null))::int as abandoned,
          (select count(*) from reminded)::int as reminded,
          (select count(*) from recovered)::int as recovered,
          coalesce((select sum(total_agorot) from recovered), 0)::int as recovered_agorot`,
        )
        .then((x) => x.rows),
    db,
  );
  return r;
}

/** Marketing opt-out from a signed unsubscribe link. Returns false for a bad/expired link. */
export async function optOutByLink(
  storeId: string,
  token: string | null | undefined,
  db?: Db,
): Promise<boolean> {
  const customerId = verifyLink("unsubscribe", storeId, token);
  if (!customerId) return false;
  await withStore(
    storeId,
    (tx) =>
      tx
        .update(customers)
        .set({ marketingOptIn: false, optInAt: null })
        .where(
          and(eq(customers.id, customerId), eq(customers.storeId, storeId)),
        ),
    db,
  );
  return true;
}
