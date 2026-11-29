import { afterAll, beforeAll, describe, expect, it } from "vitest";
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
  startPayment,
} from "@/lib/orders/checkout";
import { processPaymentEvent } from "@/lib/orders/payments";
import { getOrder, refundOrder } from "@/lib/orders/service";
import {
  disconnectPaymentAccount,
  getStorePaymentProvider,
  paymentAccountStatus,
  PaymentsNotConfigured,
  saveCardcomAccount,
  savePaymentAccount,
} from "@/lib/payments/store";
import { startFakeCardcom } from "../support/fake-cardcom";

const url = process.env.TEST_DATABASE_URL;

describe.skipIf(!url)("each store takes payments on its own terminal", () => {
  const pool = new Pool({ connectionString: url, max: 8 });
  const db = drizzle(pool, { schema });
  const suffix = Math.random().toString(36).slice(2, 8);
  const prev = { ...process.env };
  let fake: Awaited<ReturnType<typeof startFakeCardcom>>;
  let A: string, B: string, C: string, userId: string, variantId: string;

  beforeAll(async () => {
    fake = await startFakeCardcom();
    Object.assign(process.env, {
      AUTH_SECRET: "test-secret",
      PAYMENT_PROVIDER: "mock",
      INVOICE_PROVIDER: "mock",
      APP_URL: "http://app.localhost:3000",
      CARDCOM_BASE_URL: fake.url,
      ENCRYPTION_KEY: randomBytes(32).toString("base64"),
    });
    await migrate(db, { migrationsFolder: "drizzle" });
    userId = (
      await db
        .insert(schema.users)
        .values({ email: `pay-${suffix}@t.test`, name: "p" })
        .returning()
    )[0].id;
    [A, B, C] = await Promise.all(
      ["a", "b", "c"].map(
        async (x) =>
          (
            await createStoreForUser(
              userId,
              { name: x, slug: `pay-${x}-${suffix}` },
              db,
            )
          ).id,
      ),
    );
    const r = parseProductForm({
      title: "חלה",
      status: "active",
      variants: [{ title: "רגיל", price: "20", stockQty: 10 }],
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
    await saveCardcomAccount(
      A,
      {
        terminalNumber: "1001",
        apiName: "store-a-api",
        apiPassword: "store-a-pass",
      },
      userId,
      db,
    );
    await saveCardcomAccount(
      C,
      { terminalNumber: "3003", apiName: "store-c-api" },
      userId,
      db,
    );
  });
  afterAll(async () => {
    process.env = prev;
    await fake.close();
    await db.delete(schema.stores).where(sql`id in (${A}, ${B}, ${C})`);
    await db.delete(schema.users).where(eq(schema.users.id, userId));
    await pool.end();
  });

  it("credentials are encrypted at rest and invisible to other stores", async () => {
    const [row] = await withStore(
      A,
      (tx) => tx.select().from(schema.paymentAccounts),
      db,
    );
    expect(row.publicRef).toBe("1001");
    expect(row.provider).toBe("cardcom");
    expect(JSON.stringify(row)).not.toContain("store-a-api");
    expect(JSON.stringify(row)).not.toContain("store-a-pass");
    expect(await paymentAccountStatus(A, db)).toMatchObject({
      connected: true,
      terminalNumber: "1001",
      refunds: true,
    });
    expect(await paymentAccountStatus(C, db)).toMatchObject({
      connected: true,
      refunds: false,
    });
    expect(await paymentAccountStatus(B, db)).toEqual({ connected: false });

    // updating with empty secret fields keeps the saved ones
    await savePaymentAccount(
      A,
      "cardcom",
      { terminalNumber: "1001", apiName: "", apiPassword: "" },
      userId,
      db,
    );
    expect(await paymentAccountStatus(A, db)).toMatchObject({ refunds: true });
    await expect(
      savePaymentAccount(A, "nope", { x: "1" }, userId, db),
    ).rejects.toThrow("ספק סליקה לא מוכר");
    expect(
      await withStore(B, (tx) => tx.select().from(schema.paymentAccounts), db),
    ).toEqual([]);
  });

  it("checkout opens the store's own Cardcom page; the payment is verified with that terminal; refunds go back through it", async () => {
    const cartId = await addToCart(A, null, variantId, 2, db);
    const order = await createOrderFromCart(
      A,
      cartId,
      checkoutInputSchema.parse({
        name: "דנה",
        phone: "050-123-4567",
        email: "",
        shippingMethod: "pickup",
      }),
      db,
    );
    const payUrl = await startPayment(
      A,
      order,
      "http://pay-a.localhost:3000",
      db,
    );
    expect(payUrl).toMatch(new RegExp(`^${fake.url}/pay/`));
    const create = fake.calls.find((c) => c.path === "LowProfile/Create")!;
    expect(create.body).toMatchObject({
      TerminalNumber: 1001,
      ApiName: "store-a-api",
      Amount: 40,
      ReturnValue: `${A}:${order.orderId}`,
      WebHookUrl: `http://app.localhost:3000/api/webhooks/payments/cardcom/${A}`,
    });

    // the customer pays on Cardcom's page; Cardcom then calls our webhook with only the page id
    const lpId = payUrl.split("/pay/")[1];
    fake.lps.get(lpId)!.tx = 555;
    const webhook = () =>
      new Request("http://x", {
        method: "POST",
        body: JSON.stringify({ LowProfileId: lpId }),
      });

    // another store's terminal cannot read (or claim) this payment
    const other = await getStorePaymentProvider(C, db);
    await expect(other.provider.verifyWebhook(webhook())).rejects.toThrow();

    const mine = await getStorePaymentProvider(A, db);
    const event = await mine.provider.verifyWebhook(webhook());
    expect(event).toMatchObject({
      status: "paid",
      amountAgorot: 4000,
      orderId: `${A}:${order.orderId}`,
    });
    expect((await processPaymentEvent("cardcom", event, db)).status).toBe(
      "paid",
    );
    expect((await getOrder(A, order.orderId, db))!.status).toBe("paid");

    await refundOrder(A, order.orderId, db);
    const refund = fake.calls.find(
      (c) => c.path === "Transactions/RefundByTransactionId",
    )!;
    expect(refund.body).toMatchObject({
      TerminalNumber: 1001,
      ApiName: "store-a-api",
      TransactionId: 555,
      PartialSum: 40,
    });
    expect((await getOrder(A, order.orderId, db))!.status).toBe("refunded");
  });

  it("a store without a terminal: the mock in dev; never a shared platform terminal in production unless allowed", async () => {
    expect(await getStorePaymentProvider(B, db)).toMatchObject({
      own: false,
      webhookUrl: "http://app.localhost:3000/api/webhooks/payments/mock",
    });
    const platform = {
      ...process.env,
      NODE_ENV: "production",
      PAYMENT_PROVIDER: "cardcom",
      CARDCOM_TERMINAL_NUMBER: "9999",
      CARDCOM_API_NAME: "platform",
      CARDCOM_API_PASSWORD: "x",
    };
    await expect(
      getStorePaymentProvider(B, db, platform),
    ).rejects.toBeInstanceOf(PaymentsNotConfigured);
    expect(
      (
        await getStorePaymentProvider(B, db, {
          ...platform,
          ALLOW_PLATFORM_TERMINAL: "1",
        })
      ).provider.name,
    ).toBe("cardcom");
    // a store with its own terminal never falls back to the platform's
    expect((await getStorePaymentProvider(A, db, platform)).own).toBe(true);
  });

  it("disconnecting removes the credentials (audited)", async () => {
    await disconnectPaymentAccount(C, userId, db);
    expect(await paymentAccountStatus(C, db)).toEqual({ connected: false });
    const actions = (
      await withStore(C, (tx) => tx.select().from(schema.auditLog), db)
    ).map((a) => a.action);
    expect(actions).toEqual(
      expect.arrayContaining([
        "payments.terminal_connect",
        "payments.terminal_disconnect",
      ]),
    );
  });
});

describe.skipIf(!url)(
  "legacy Cardcom rows (before the provider registry)",
  () => {
    it("still resolve to the store's terminal", async () => {
      const pool = new Pool({ connectionString: url, max: 2 });
      const db = drizzle(pool, { schema });
      const prevEnv = { ...process.env };
      process.env.ENCRYPTION_KEY ??= Buffer.alloc(32, 7).toString("base64");
      const suffix = Math.random().toString(36).slice(2, 8);
      const [u] = await db
        .insert(schema.users)
        .values({ email: `legacy-${suffix}@t.test`, name: "l" })
        .returning();
      const s = await createStoreForUser(
        u.id,
        { name: "ישן", slug: `lg-${suffix}` },
        db,
      );
      try {
        const { encryptSecret } = await import("@/lib/crypto/secrets");
        await withStore(
          s.id,
          (tx) =>
            tx.insert(schema.paymentAccounts).values({
              storeId: s.id,
              provider: "cardcom",
              publicRef: "4004",
              terminalNumber: "4004",
              apiNameEncrypted: encryptSecret("legacy-api"),
              apiPasswordEncrypted: encryptSecret("legacy-pass"),
            }),
          db,
        );
        const r = await getStorePaymentProvider(s.id, db, {
          ...process.env,
          CARDCOM_BASE_URL: "http://localhost:1",
        });
        expect(r.own).toBe(true);
        expect(r.provider.name).toBe("cardcom");
        expect(r.webhookUrl).toMatch(
          new RegExp(`/api/webhooks/payments/cardcom/${s.id}$`),
        );
        expect(await paymentAccountStatus(s.id, db)).toMatchObject({
          publicRef: "4004",
          refunds: true,
        });
      } finally {
        process.env = prevEnv;
        await db.delete(schema.stores).where(eq(schema.stores.id, s.id));
        await db.delete(schema.users).where(eq(schema.users.id, u.id));
        await pool.end();
      }
    });
  },
);
