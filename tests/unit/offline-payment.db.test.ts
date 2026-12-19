import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { and, eq, sql } from "drizzle-orm";
import * as schema from "@/lib/db/schema";
import { withStore } from "@/lib/db/with-store";
import { createStoreForUser } from "@/lib/tenancy/stores";
import { createProduct } from "@/lib/catalog/service";
import { parseProductForm } from "@/lib/catalog/schemas";
import { addToCart } from "@/lib/cart/service";
import {
  CheckoutError,
  checkoutInputSchema,
  createOrderFromCart,
} from "@/lib/orders/checkout";
import {
  markOfflineOrderPaid,
  processPaymentEvent,
} from "@/lib/orders/payments";
import { getOrder, refundOrder, setOrderStatus } from "@/lib/orders/service";
import { paymentOrderRef } from "@/lib/orders/checkout";

const url = process.env.TEST_DATABASE_URL;

describe.skipIf(!url)(
  "offline payment: cash / transfer / Bit (ADR 0038)",
  () => {
    const pool = new Pool({ connectionString: url, max: 6 });
    const db = drizzle(pool, { schema });
    const suffix = Math.random().toString(36).slice(2, 8);
    let S: string, userId: string, variantId: string;
    const input = checkoutInputSchema.parse({
      name: "דנה לוי",
      phone: "0501234567",
      email: "dana@example.test",
      shippingMethod: "pickup",
    });
    const stock = async () =>
      (
        await withStore(
          S,
          (tx) =>
            tx
              .select({ q: schema.productVariants.stockQty })
              .from(schema.productVariants)
              .where(eq(schema.productVariants.id, variantId)),
          db,
        )
      )[0].q;
    const jobs = async (orderId: string) =>
      (
        await withStore(
          S,
          (tx) =>
            tx
              .select({ type: schema.outboxJobs.type })
              .from(schema.outboxJobs)
              .where(
                sql`${schema.outboxJobs.payload} ->> 'orderId' = ${orderId}`,
              ),
          db,
        )
      )
        .map((j) => j.type)
        .sort();

    beforeAll(async () => {
      await migrate(db, { migrationsFolder: "drizzle" });
      userId = (
        await db
          .insert(schema.users)
          .values({ email: `off-${suffix}@t.test`, name: "o" })
          .returning()
      )[0].id;
      S = (
        await createStoreForUser(
          userId,
          { name: "מאפה", slug: `off-${suffix}` },
          db,
        )
      ).id;
      await withStore(
        S,
        (tx) =>
          tx
            .update(schema.stores)
            .set({
              settings: {
                offlinePayment: {
                  methods: ["cash", "bit"],
                  instructions: "ביט ל-050-0000000",
                },
              },
            })
            .where(eq(schema.stores.id, S)),
        db,
      );
      const r = parseProductForm({
        title: "משלוח מנות",
        status: "active",
        variants: [{ title: "רגיל", price: "80", stockQty: 10 }],
      });
      if (!r.ok) throw new Error(r.error);
      const p = await createProduct(S, r.data, db);
      variantId = (
        await withStore(
          S,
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
      await db.delete(schema.stores).where(eq(schema.stores.id, S));
      await db.delete(schema.users).where(eq(schema.users.id, userId));
      await pool.end();
    });

    it("a method the store did not turn on is refused", async () => {
      const cartId = await addToCart(S, null, variantId, 1, db);
      await expect(
        createOrderFromCart(S, cartId, input, db, {
          paymentMethod: "bank_transfer",
        }),
      ).rejects.toBeInstanceOf(CheckoutError);
    });

    it("placing reserves stock and tells the business; paying is the store's call, audited, once", async () => {
      const before = await stock();
      const cartId = await addToCart(S, null, variantId, 3, db);
      const order = await createOrderFromCart(S, cartId, input, db, {
        paymentMethod: "bit",
      });
      expect(order.paymentMethod).toBe("bit");
      expect(await stock()).toBe(before - 3);
      let o = await getOrder(S, order.orderId, db);
      expect(o?.status).toBe("pending_payment");
      expect(await jobs(order.orderId)).toEqual([
        "assistant_order_notify",
        "notify_merchant_order",
        "send_order_placed_email",
      ]);
      const [cart] = await withStore(
        S,
        (tx) =>
          tx
            .select({ status: schema.carts.status })
            .from(schema.carts)
            .where(eq(schema.carts.id, cartId)),
        db,
      );
      expect(cart.status).toBe("converted");

      // a forged provider webhook can't mark an offline order paid
      const forged = await processPaymentEvent("mock", {
        orderId: paymentOrderRef(S, order.orderId),
        providerRef: "x1",
        status: "paid",
        amountAgorot: order.totalAgorot,
        raw: {},
      });
      expect(forged.status).toBe("duplicate");

      expect(
        (await markOfflineOrderPaid(S, order.orderId, userId, db)).changed,
      ).toBe(true);
      expect(
        (await markOfflineOrderPaid(S, order.orderId, userId, db)).changed,
      ).toBe(false);
      o = await getOrder(S, order.orderId, db);
      expect(o?.status).toBe("paid");
      expect(o?.paidAt).not.toBeNull();
      expect(o?.payments.map((p) => [p.provider, p.amountAgorot])).toEqual([
        ["offline:bit", order.totalAgorot],
      ]);
      expect(await stock()).toBe(before - 3); // not decremented twice
      expect(await jobs(order.orderId)).toEqual([
        "assistant_order_notify",
        "create_invoice",
        "notify_merchant_order",
        "send_order_email",
        "send_order_placed_email",
      ]);
      const audits = await withStore(
        S,
        (tx) =>
          tx
            .select()
            .from(schema.auditLog)
            .where(
              and(
                eq(schema.auditLog.entityId, order.orderId),
                eq(schema.auditLog.action, "order.mark_paid"),
              ),
            ),
        db,
      );
      expect(audits).toHaveLength(1);
      expect(audits[0].actorId).toBe(userId);

      // refund of an offline order: recorded and restocked, no provider call
      await refundOrder(S, order.orderId, db);
      expect((await getOrder(S, order.orderId, db))?.status).toBe("refunded");
      expect(await stock()).toBe(before);
    });

    it("cancelling an unpaid offline order gives the stock back", async () => {
      const before = await stock();
      const cartId = await addToCart(S, null, variantId, 2, db);
      const order = await createOrderFromCart(S, cartId, input, db, {
        paymentMethod: "cash",
      });
      expect(await stock()).toBe(before - 2);
      await setOrderStatus(S, order.orderId, "cancelled", db);
      expect(await stock()).toBe(before);
    });

    it("a card order can't be marked paid by hand", async () => {
      const cartId = await addToCart(S, null, variantId, 1, db);
      const order = await createOrderFromCart(S, cartId, input, db);
      expect(order.paymentMethod).toBe("card");
      await expect(
        markOfflineOrderPaid(S, order.orderId, userId, db),
      ).rejects.toThrow();
    });
  },
);
