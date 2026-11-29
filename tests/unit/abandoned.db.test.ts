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
import { devMailbox } from "@/lib/email";
import {
  abandonedStats,
  signLink,
  sweepAbandonedCheckouts,
  verifyLink,
} from "@/lib/marketing/abandoned";

const url = process.env.TEST_DATABASE_URL;
const S1 = "11111111-1111-4111-8111-111111111111";
const S2 = "22222222-2222-4222-8222-222222222222";
const ID = "33333333-3333-4333-8333-333333333333";

describe("signed reminder links", () => {
  beforeAll(() => {
    process.env.AUTH_SECRET = "test-secret";
  });
  it("only open for the same store, purpose and before expiry", () => {
    const t = signLink("recover", S1, ID, 7);
    expect(verifyLink("recover", S1, t)).toBe(ID);
    expect(verifyLink("recover", S2, t)).toBeNull();
    expect(verifyLink("unsubscribe", S1, t)).toBeNull();
    expect(verifyLink("recover", S1, t.slice(0, -2) + "xx")).toBeNull();
    expect(verifyLink("recover", S1, t.replace(ID, S2))).toBeNull();
    expect(
      verifyLink("recover", S1, t, Date.now() + 8 * 86_400_000),
    ).toBeNull();
    expect(verifyLink("recover", S1, "junk")).toBeNull();
    expect(verifyLink("recover", S1, null)).toBeNull();
  });
});

describe.skipIf(!url)("abandoned-checkout reminders", () => {
  const pool = new Pool({ connectionString: url, max: 6 });
  const db = drizzle(pool, { schema });
  const suffix = Math.random().toString(36).slice(2, 8);
  let A: string, userId: string, variantId: string;
  let phoneN = 0;
  const info = vi.spyOn(console, "info").mockImplementation(() => {});

  const setSettings = (abandonedCart: unknown) =>
    db
      .update(schema.stores)
      .set({
        settings: sql`settings || ${JSON.stringify({ abandonedCart })}::jsonb`,
      })
      .where(eq(schema.stores.id, A));

  /** A checkout that wasn't paid, `minutesAgo` old. */
  const checkout = async (opts: {
    email: string | null;
    optIn: boolean;
    minutesAgo: number;
  }) => {
    const cartId = await addToCart(A, null, variantId, 2, db);
    const o = await createOrderFromCart(
      A,
      cartId,
      checkoutInputSchema.parse({
        name: "דנה",
        phone: `05${String(40000000 + ++phoneN + Math.floor(Math.random() * 1e6))}`,
        email: opts.email ?? "",
        marketingOptIn: opts.optIn,
        shippingMethod: "pickup",
      }),
      db,
    );
    await db.execute(
      sql`update orders set created_at = now() - make_interval(mins => ${opts.minutesAgo}) where id = ${o.orderId}`,
    );
    return { ...o, cartId };
  };
  const mailFor = (to: string) => devMailbox(to);

  beforeAll(async () => {
    process.env.AUTH_SECRET = "test-secret";
    process.env.PAYMENT_PROVIDER = "mock";
    process.env.INVOICE_PROVIDER = "mock";
    await migrate(db, { migrationsFolder: "drizzle" });
    userId = (
      await db
        .insert(schema.users)
        .values({ email: `ab-${suffix}@t.test`, name: "o" })
        .returning()
    )[0].id;
    A = (
      await createStoreForUser(
        userId,
        { name: "חנות תזכורות", slug: `ab-${suffix}` },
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
    await withStore(
      A,
      (tx) =>
        tx.insert(schema.discounts).values({
          storeId: A,
          code: "COMEBACK10",
          type: "percent",
          value: 10,
        }),
      db,
    );
  });
  afterAll(async () => {
    info.mockRestore();
    await db.delete(schema.stores).where(sql`id = ${A}`);
    await db.delete(schema.users).where(eq(schema.users.id, userId));
    await pool.end();
  });

  it("sends nothing while the store has reminders off", async () => {
    const e = `off-${suffix}@c.test`;
    await checkout({ email: e, optIn: true, minutesAgo: 120 });
    await sweepAbandonedCheckouts(db);
    await runOutbox({ db, limit: 100, storeId: A });
    expect(mailFor(e)).toHaveLength(0);
  });

  it("e-mails opted-in customers once, after the delay and within 72 hours", async () => {
    await setSettings({
      enabled: true,
      delayMinutes: 60,
      couponCode: "COMEBACK10",
    });
    const due = `due-${suffix}@c.test`;
    const noConsent = `nc-${suffix}@c.test`;
    const tooSoon = `soon-${suffix}@c.test`;
    const tooOld = `old-${suffix}@c.test`;
    const o = await checkout({ email: due, optIn: true, minutesAgo: 90 });
    await checkout({ email: noConsent, optIn: false, minutesAgo: 90 });
    await checkout({ email: tooSoon, optIn: true, minutesAgo: 20 });
    await checkout({ email: tooOld, optIn: true, minutesAgo: 73 * 60 });
    await checkout({ email: null, optIn: true, minutesAgo: 90 });

    await sweepAbandonedCheckouts(db);
    await runOutbox({ db, limit: 100, storeId: A });
    await sweepAbandonedCheckouts(db); // a second cron run doesn't repeat it
    await runOutbox({ db, limit: 100, storeId: A });

    const m = mailFor(due);
    expect(m).toHaveLength(1);
    expect(m[0].subject).toBe("שכחת משהו בעגלה ב-חנות תזכורות");
    expect(m[0].text).toContain("חלה × 2 — ₪40.00");
    expect(m[0].text).toContain("קוד COMEBACK10 (10% הנחה)");
    const recover = m[0].text.match(/\/cart\/recover\?t=(\S+)/)![1];
    expect(verifyLink("recover", A, recover)).toBe(o.cartId);
    const unsub = m[0].text.match(/\/unsubscribe\?t=(\S+)/)![1];
    expect(verifyLink("unsubscribe", A, unsub)).toBeTruthy();
    for (const e of [noConsent, tooSoon, tooOld])
      expect(mailFor(e)).toHaveLength(0);

    // paid after the reminder → counted as recovered
    await processPaymentEvent(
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
    const st = await abandonedStats(A, 30, db);
    expect(st.reminded).toBe(2); // incl. the checkout from while reminders were off: once on, it's due too
    expect(st.recovered).toBe(1);
    expect(st.recovered_agorot).toBe(4000);
  });

  it("doesn't send if the customer paid or opted out before the mail went out", async () => {
    const paid = `paid-${suffix}@c.test`;
    const out = `out-${suffix}@c.test`;
    const o = await checkout({ email: paid, optIn: true, minutesAgo: 90 });
    const o2 = await checkout({ email: out, optIn: true, minutesAgo: 90 });
    await sweepAbandonedCheckouts(db); // queued…
    await processPaymentEvent(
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
    await db.execute(
      sql`update customers set marketing_opt_in = false where id = (select customer_id from orders where id = ${o2.orderId})`,
    );
    await runOutbox({ db, limit: 100, storeId: A }); // …but re-checked at send time
    expect(mailFor(paid).filter((x) => /שכחת/.test(x.subject))).toHaveLength(0);
    expect(mailFor(out)).toHaveLength(0);
  });
});
