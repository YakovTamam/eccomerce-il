import { afterAll, beforeAll, describe, expect, it } from "vitest";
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
} from "@/lib/orders/checkout";
import { recordInbound } from "@/lib/chat/service";
import {
  CustomerError,
  ERASED_NAME,
  eraseCustomer,
  listCustomers,
} from "@/lib/customers/service";

const url = process.env.TEST_DATABASE_URL;

describe.skipIf(!url)("customer erasure on request (privacy)", () => {
  const pool = new Pool({ connectionString: url, max: 6 });
  const db = drizzle(pool, { schema });
  const suffix = Math.random().toString(36).slice(2, 8);
  let A: string, B: string, userId: string, variantId: string;

  beforeAll(async () => {
    process.env.AUTH_SECRET = "test-secret";
    await migrate(db, { migrationsFolder: "drizzle" });
    userId = (
      await db
        .insert(schema.users)
        .values({ email: `cu-${suffix}@t.test`, name: "c" })
        .returning()
    )[0].id;
    A = (
      await createStoreForUser(
        userId,
        { name: "A", slug: `cu-a-${suffix}` },
        db,
      )
    ).id;
    B = (
      await createStoreForUser(
        userId,
        { name: "B", slug: `cu-b-${suffix}` },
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
    await db.delete(schema.stores).where(sql`id in (${A}, ${B})`);
    await db.delete(schema.users).where(eq(schema.users.id, userId));
    await pool.end();
  });

  it("removes personal data everywhere, keeps the anonymised order, and logs without PII", async () => {
    const cartId = await addToCart(A, null, variantId, 2, db);
    const order = await createOrderFromCart(
      A,
      cartId,
      checkoutInputSchema.parse({
        name: "דנה כהן",
        phone: "050-123-4567",
        email: "dana@example.com",
        marketingOptIn: true,
        shippingMethod: "delivery",
        address: { street: "הרצל 1", city: "תל אביב" },
        notes: "להשאיר אצל השכן דוד",
      }),
      db,
      {
        attribution: {
          consent: true,
          fbp: "fb.1.1.2",
          source: "facebook",
          medium: "cpc",
        },
      },
    );
    await recordInbound(
      A,
      "whatsapp",
      {
        externalId: `wa:x${suffix}`,
        threadId: "972501234567",
        displayName: "דנה",
        phoneE164: "+972501234567",
        text: "שלום",
      },
      db,
    );

    const [c] = await listCustomers(A, "דנה", db);
    expect(c).toMatchObject({
      phone: "+972501234567",
      orders: 1,
      marketingOptIn: true,
      erased: false,
    });
    expect(await listCustomers(A, "0501234567", db)).toHaveLength(1); // local format finds it too

    const r = await eraseCustomer(A, c.id, userId, db);
    expect(r).toEqual({ orders: 1, conversations: 1 });

    const [after] = await withStore(
      A,
      (tx) =>
        tx.select().from(schema.customers).where(eq(schema.customers.id, c.id)),
      db,
    );
    expect(after).toMatchObject({
      name: ERASED_NAME,
      email: null,
      marketingOptIn: false,
      optInAt: null,
    });
    expect(after.phoneE164).toBe(`erased:${c.id}`);
    const [o] = await withStore(
      A,
      (tx) =>
        tx
          .select()
          .from(schema.orders)
          .where(eq(schema.orders.id, order.orderId)),
      db,
    );
    expect(o).toMatchObject({
      totalAgorot: 4000 + o.shippingAgorot,
      shippingAddress: null,
      notes: "",
    });
    expect(o.attribution).toEqual({
      consent: true,
      source: "facebook",
      medium: "cpc",
    }); // fbp removed
    expect(
      await withStore(A, (tx) => tx.select().from(schema.conversations), db),
    ).toEqual([]);
    expect(
      await withStore(A, (tx) => tx.select().from(schema.chatMessages), db),
    ).toEqual([]);

    const [entry] = await withStore(
      A,
      (tx) =>
        tx
          .select()
          .from(schema.auditLog)
          .where(eq(schema.auditLog.action, "customer.erase")),
      db,
    );
    const logged = JSON.stringify(entry);
    expect(logged).not.toContain("דנה");
    expect(logged).not.toContain("0501234567");
    expect(logged).not.toContain("dana@");

    await expect(eraseCustomer(A, c.id, userId, db)).rejects.toBeInstanceOf(
      CustomerError,
    ); // already erased
    expect((await listCustomers(A, "", db))[0].erased).toBe(true);
  });

  it("another store cannot see or erase this store's customers", async () => {
    const [c] = await listCustomers(A, "", db);
    expect(await listCustomers(B, "", db)).toEqual([]);
    await expect(eraseCustomer(B, c.id, userId, db)).rejects.toBeInstanceOf(
      CustomerError,
    );
  });
});
