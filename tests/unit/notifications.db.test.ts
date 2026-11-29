import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { eq, sql } from "drizzle-orm";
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
import { merchantNewOrderEmail } from "@/lib/email/templates";

const url = process.env.TEST_DATABASE_URL;

describe("new-order e-mail to the business", () => {
  it("has what the business needs and no customer contact details", () => {
    const m = merchantNewOrderEmail("owner@shop.test", {
      storeName: "מאפיית <בדיקה>",
      number: 17,
      totalAgorot: 4500,
      customerName: "דנה",
      channel: "whatsapp",
      fulfillment: "pickup",
      link: "https://app.example/stores/s/orders/o",
      items: [{ title: "חלה", qty: 2, unitPriceAgorot: 2000 }],
    });
    expect(m.subject).toBe("הזמנה חדשה #17 · ₪45.00 · מאפיית <בדיקה>");
    expect(m.text).toContain("איסוף עצמי · דרך וואטסאפ");
    expect(m.text).toContain("חלה × 2");
    expect(m.html).toContain("מאפיית &lt;בדיקה&gt;"); // escaped
    expect(m.html).toContain('href="https://app.example/stores/s/orders/o"');
  });
});

describe.skipIf(!url)("new-order e-mail through the outbox", () => {
  const pool = new Pool({ connectionString: url, max: 6 });
  const db = drizzle(pool, { schema });
  const suffix = Math.random().toString(36).slice(2, 8);
  const ownerEmail = `owner-${suffix}@t.test`;
  let A: string, userId: string, variantId: string;
  const mails = () =>
    spy.mock.calls
      .map((c) => String(c[0]))
      .filter((l) => l.startsWith("[email:console]") && l.includes(ownerEmail));
  const spy = vi.spyOn(console, "info").mockImplementation(() => {});

  const paidOrder = async (phone: string) => {
    const cartId = await addToCart(A, null, variantId, 1, db);
    const o = await createOrderFromCart(
      A,
      cartId,
      checkoutInputSchema.parse({
        name: "דנה",
        phone,
        email: "",
        shippingMethod: "pickup",
      }),
      db,
    );
    const event = {
      providerRef: `mock_${o.orderId}`,
      orderId: paymentOrderRef(A, o.orderId),
      amountAgorot: o.totalAgorot,
      status: "paid" as const,
      raw: {},
    };
    await processPaymentEvent("mock", event, db);
    await processPaymentEvent("mock", event, db); // duplicate webhook
    await runOutbox({ db, limit: 50, storeId: A });
    return o;
  };

  beforeAll(async () => {
    process.env.AUTH_SECRET = "test-secret";
    process.env.PAYMENT_PROVIDER = "mock";
    process.env.INVOICE_PROVIDER = "mock";
    process.env.APP_URL = "http://app.localhost:3000";
    await migrate(db, { migrationsFolder: "drizzle" });
    userId = (
      await db
        .insert(schema.users)
        .values({ email: ownerEmail, name: "o" })
        .returning()
    )[0].id;
    A = (
      await createStoreForUser(
        userId,
        { name: "חנות התראות", slug: `nt-${suffix}` },
        db,
      )
    ).id;
    const r = parseProductForm({
      title: "חלה",
      status: "active",
      variants: [{ title: "רגיל", price: "20", stockQty: 50 }],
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
    spy.mockRestore();
    await db.delete(schema.stores).where(sql`id = ${A}`);
    await db.delete(schema.users).where(eq(schema.users.id, userId));
    await pool.end();
  });

  it("the owner gets exactly one e-mail per paid order, and none when turned off", async () => {
    const o = await paidOrder("050-111-2222");
    expect(mails()).toEqual([
      `[email:console] to=${ownerEmail} subject=הזמנה חדשה #${o.number} · ₪20.00 · חנות התראות`,
    ]);

    await withStore(
      A,
      (tx) =>
        tx
          .update(schema.stores)
          .set({ settings: { notifications: { newOrderEmail: false } } })
          .where(eq(schema.stores.id, A)),
      db,
    );
    await paidOrder("050-333-4444");
    expect(mails()).toHaveLength(1); // still only the first one
  });
});
