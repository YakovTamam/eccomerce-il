import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { eq, sql } from "drizzle-orm";
import { randomBytes } from "node:crypto";
import * as schema from "@/lib/db/schema";
import { withStore } from "@/lib/db/with-store";
import { createStoreForUser } from "@/lib/tenancy/stores";
import { createProduct } from "@/lib/catalog/service";
import { parseProductForm } from "@/lib/catalog/schemas";
import { addToCart } from "@/lib/cart/service";
import {
  checkoutInputSchema,
  createOrderFromCart,
  paymentOrderRef,
} from "@/lib/orders/checkout";
import { processPaymentEvent } from "@/lib/orders/payments";
import { runOutbox } from "@/lib/outbox/worker";
import { encryptSecret } from "@/lib/crypto/secrets";
import { attributionReport } from "@/lib/marketing/report";
import { hashEmail } from "@/lib/marketing/capi";
import type { OrderAttribution } from "@/lib/marketing/attribution";

const url = process.env.TEST_DATABASE_URL;

describe.skipIf(!url)(
  "marketing: attribution on orders, consent-gated CAPI, report",
  () => {
    const pool = new Pool({ connectionString: url, max: 8 });
    const db = drizzle(pool, { schema });
    const suffix = Math.random().toString(36).slice(2, 8);
    const prev = { ...process.env };
    let A: string, userId: string, variantId: string;
    const today = new Date().toLocaleDateString("en-CA", {
      timeZone: "Asia/Jerusalem",
    });

    const order = async (
      att: OrderAttribution | null,
      phone = "050-123-4567",
    ) => {
      const cartId = await addToCart(A, null, variantId, 1, db);
      return createOrderFromCart(
        A,
        cartId,
        checkoutInputSchema.parse({
          name: "דנה",
          phone,
          email: "Dana@Example.com",
          shippingMethod: "pickup",
        }),
        db,
        { attribution: att },
      );
    };
    const pay = (o: { orderId: string; totalAgorot: number }) =>
      processPaymentEvent(
        "mock",
        {
          providerRef: `mock_${o.orderId}`,
          orderId: paymentOrderRef(A, o.orderId),
          amountAgorot: o.totalAgorot,
          status: "paid",
          raw: {},
        },
        db,
      );
    const capiJobs = async () =>
      (
        await withStore(A, (tx) => tx.select().from(schema.outboxJobs), db)
      ).filter((j) => j.type === "meta_capi_purchase");

    beforeAll(async () => {
      process.env.AUTH_SECRET = "test-secret";
      process.env.PAYMENT_PROVIDER = "mock";
      process.env.INVOICE_PROVIDER = "mock";
      process.env.ENCRYPTION_KEY = randomBytes(32).toString("base64");
      await migrate(db, { migrationsFolder: "drizzle" });
      userId = (
        await db
          .insert(schema.users)
          .values({ email: `mk-${suffix}@t.test`, name: "m" })
          .returning()
      )[0].id;
      A = (
        await createStoreForUser(
          userId,
          { name: "A", slug: `mk-${suffix}` },
          db,
        )
      ).id;
      const r = parseProductForm({
        title: "נר",
        status: "active",
        variants: [{ title: "רגיל", price: "50", stockQty: 100 }],
      });
      if (!r.ok) throw new Error(r.error);
      const p = await createProduct(A, r.data, db);
      variantId = (
        await withStore(
          A,
          (tx) =>
            tx
              .select()
              .from(schema.productVariants)
              .where(eq(schema.productVariants.productId, p.id)),
          db,
        )
      )[0].id;
    });
    afterAll(async () => {
      process.env = prev;
      vi.unstubAllGlobals();
      await db.delete(schema.stores).where(sql`id = ${A}`);
      await db.delete(schema.users).where(eq(schema.users.id, userId));
      await pool.end();
    });

    it("the order keeps its source; a server-side conversion is queued only for consenting shoppers, once", async () => {
      const withConsent = await order({
        source: "facebook",
        medium: "paid_social",
        campaign: "hanukkah",
        at: new Date().toISOString(),
        consent: true,
        fbp: "fb.1.1.2",
      });
      const noConsent = await order(
        {
          source: "google",
          medium: "organic",
          at: new Date().toISOString(),
          consent: false,
        },
        "052-765-4321",
      );
      const saved = await withStore(
        A,
        (tx) =>
          tx
            .select()
            .from(schema.orders)
            .where(eq(schema.orders.id, withConsent.orderId)),
        db,
      );
      expect(saved[0].attribution).toMatchObject({
        source: "facebook",
        campaign: "hanukkah",
        consent: true,
      });

      await pay(withConsent);
      await pay(withConsent); // duplicate webhook
      await pay(noConsent);
      const jobs = await capiJobs();
      expect(jobs).toHaveLength(1);
      expect(jobs[0].payload).toEqual({ orderId: withConsent.orderId });
    });

    it("the worker skips quietly when the store has no pixel/token, and sends hashed data when it does", async () => {
      const fetchSpy = vi.fn(async () => new Response("{}", { status: 200 }));
      vi.stubGlobal("fetch", fetchSpy);
      await runOutbox({ db, limit: 50, storeId: A });
      expect(fetchSpy).not.toHaveBeenCalled();
      expect((await capiJobs())[0].status).toBe("done");

      await withStore(
        A,
        (tx) =>
          tx
            .update(schema.stores)
            .set({
              settings: {
                marketing: {
                  metaPixelId: "123456789",
                  googleTagId: null,
                  metaCapiTokenEnc: encryptSecret("x".repeat(40)),
                },
              },
            })
            .where(eq(schema.stores.id, A)),
        db,
      );
      const o = await order(
        {
          source: "instagram",
          medium: "social",
          at: new Date().toISOString(),
          consent: true,
        },
        "053-111-2222",
      );
      await pay(o);
      await runOutbox({ db, limit: 50, storeId: A });
      expect(fetchSpy).toHaveBeenCalledTimes(1);
      const [calledUrl, init] = fetchSpy.mock.calls[0] as unknown as [
        string,
        RequestInit,
      ];
      expect(calledUrl).toBe(
        "https://graph.facebook.com/v21.0/123456789/events",
      );
      const body = JSON.parse(String(init.body));
      expect(body.data[0]).toMatchObject({
        event_name: "Purchase",
        event_id: o.orderId,
        custom_data: { currency: "ILS", value: 50 },
      });
      expect(body.data[0].user_data.em).toEqual([
        hashEmail("dana@example.com"),
      ]);
      expect(String(init.body)).not.toContain("Dana@Example.com");
    });

    it("report: paid revenue by source and by campaign; unattributed orders are '(direct)'; unpaid orders don't count", async () => {
      const direct = await order(null, "054-999-8888");
      await pay(direct);
      await order(
        {
          source: "tiktok",
          medium: "social",
          at: new Date().toISOString(),
          consent: false,
        },
        "054-000-1111",
      ); // never paid
      const bySource = await attributionReport(
        A,
        { from: today, to: today, groupBy: "source" },
        db,
      );
      const row = (s: string) => bySource.rows.find((r) => r.source === s);
      expect(row("facebook")).toMatchObject({
        medium: "paid_social",
        orders: 1,
        revenue_agorot: 5000,
      });
      expect(row("(direct)")).toMatchObject({ orders: 1 });
      expect(row("tiktok")).toBeUndefined();
      expect(bySource.total_orders).toBe(4);
      expect(bySource.rows.reduce((n, r) => n + r.share, 0)).toBeCloseTo(1);
      const byCampaign = await attributionReport(
        A,
        { from: today, to: today, groupBy: "campaign" },
        db,
      );
      expect(
        byCampaign.rows.find((r) => r.campaign === "hanukkah"),
      ).toMatchObject({ source: "facebook", orders: 1 });
      const empty = await attributionReport(
        A,
        { from: "2020-01-01", to: "2020-01-31", groupBy: "source" },
        db,
      );
      expect(empty.rows).toEqual([]);
    });
  },
);
