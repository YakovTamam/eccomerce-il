import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { eq, sql } from "drizzle-orm";
import { randomBytes } from "node:crypto";
import type Anthropic from "@anthropic-ai/sdk";
import * as schema from "@/lib/db/schema";
import { withStore } from "@/lib/db/with-store";
import { createStoreForUser } from "@/lib/tenancy/stores";
import { createProduct } from "@/lib/catalog/service";
import { parseProductForm } from "@/lib/catalog/schemas";
import { encryptSecret } from "@/lib/crypto/secrets";
import { runOutbox } from "@/lib/outbox/worker";
import { setTransportForTests, type Transport } from "@/lib/chat/transport";
import { recordInbound } from "@/lib/chat/service";
import type { ModelFn } from "@/lib/chat/agent";
import type { InboundMessage } from "@/lib/chat/inbound";
import {
  askFromDashboard,
  assistantStatus,
  createLinkCode,
  decideDrafts,
  getThread,
  ownerInbound,
  setAssistantModelForTests,
} from "@/lib/assistant/service";
import { setMonthlyFuel } from "@/lib/admin/service";
import { adjustFuel, fuelRef, startTopup } from "@/lib/assistant/fuel";
import { processPaymentEvent } from "@/lib/orders/payments";
import { addToCart } from "@/lib/cart/service";
import {
  checkoutInputSchema,
  createOrderFromCart,
  paymentOrderRef,
} from "@/lib/orders/checkout";

const url = process.env.TEST_DATABASE_URL;

type Block = Anthropic.Beta.BetaContentBlock;
const toolUse = (name: string, input: object): Block =>
  ({
    type: "tool_use",
    id: `tu_${Math.random().toString(36).slice(2)}`,
    name,
    input,
    caller: { type: "direct" },
  }) as unknown as Block;
const text = (t: string): Block =>
  ({ type: "text", text: t, citations: null }) as unknown as Block;
type Step = (results: unknown[]) => Block[];
function scripted(steps: Step[]) {
  let i = 0;
  const calls: Anthropic.Beta.MessageCreateParamsNonStreaming[] = [];
  const fn = (async (p: Anthropic.Beta.MessageCreateParamsNonStreaming) => {
    calls.push(structuredClone(p));
    const last = p.messages[p.messages.length - 1];
    const results =
      last.role === "user" && Array.isArray(last.content)
        ? last.content.flatMap((b) => {
            if ((b as { type: string }).type !== "tool_result") return [];
            const c = String((b as { content: string }).content);
            try {
              return [JSON.parse(c) as unknown];
            } catch {
              return [{ error: c }];
            }
          })
        : [];
    const content = steps[Math.min(i++, steps.length - 1)](results);
    return {
      id: `msg_${i}`,
      type: "message",
      role: "assistant",
      model: p.model,
      content,
      stop_reason: content.some((b) => b.type === "tool_use")
        ? "tool_use"
        : "end_turn",
      stop_sequence: null,
      usage: { input_tokens: 10, output_tokens: 5 },
    } as unknown as Anthropic.Beta.BetaMessage;
  }) as ModelFn & { calls: typeof calls };
  fn.calls = calls;
  return fn;
}

describe.skipIf(!url)("in-house store assistant (ADR 0032)", () => {
  const pool = new Pool({ connectionString: url, max: 10 });
  const db = drizzle(pool, { schema });
  const suffix = Math.random().toString(36).slice(2, 8);
  const prev = { ...process.env };
  let A: string, B: string, owner: string, staff: string, productId: string;
  const sent: { channel: string; to: string; text: string }[] = [];
  const recorder: Transport = {
    async whatsapp(_c, to, t) {
      sent.push({ channel: "whatsapp", to, text: t });
      return { externalId: `wa:o${sent.length}${suffix}` };
    },
    async telegram(_c, to, t) {
      sent.push({ channel: "telegram", to, text: t });
      return { externalId: `tg:o${sent.length}${suffix}` };
    },
  };
  let n = 0;
  // rate limits persist across runs: a fresh number per run
  const ME = `9725${String(Math.floor(Math.random() * 1e8)).padStart(8, "0")}`;
  const wa = (body: string, from = ME): InboundMessage => ({
    externalId: `wa:wamid.as${suffix}${++n}`,
    threadId: from,
    displayName: "בעלת החנות",
    phoneE164: `+${from}`,
    text: body,
  });
  const priceOf = async () =>
    (
      await withStore(
        A,
        (tx) =>
          tx
            .select({ p: schema.productVariants.priceAgorot })
            .from(schema.productVariants)
            .where(eq(schema.productVariants.productId, productId)),
        db,
      )
    )[0].p;

  beforeAll(async () => {
    process.env.AUTH_SECRET = "test-secret";
    process.env.APP_URL = "http://app.localhost:3000";
    process.env.CHAT_TRANSPORT = "log";
    process.env.ENCRYPTION_KEY = randomBytes(32).toString("base64");
    await migrate(db, { migrationsFolder: "drizzle" });
    [owner, staff] = (
      await db
        .insert(schema.users)
        .values([
          { email: `as-o-${suffix}@t.test`, name: "נועה" },
          { email: `as-s-${suffix}@t.test`, name: "עובד" },
        ])
        .returning()
    ).map((u) => u.id);
    A = (
      await createStoreForUser(
        owner,
        { name: "מאפייה", slug: `as-a-${suffix}` },
        db,
      )
    ).id;
    B = (
      await createStoreForUser(owner, { name: "B", slug: `as-b-${suffix}` }, db)
    ).id;
    await db
      .insert(schema.storeMembers)
      .values({ storeId: A, userId: staff, role: "staff" });
    await db
      .update(schema.stores)
      .set({ plan: "pro" })
      .where(eq(schema.stores.id, A));
    const r = parseProductForm({
      title: "חלה",
      status: "active",
      variants: [{ title: "רגיל", price: "20", stockQty: 10 }],
    });
    if (!r.ok) throw new Error(r.error);
    productId = (await createProduct(A, r.data, db)).id;
    await withStore(
      A,
      (tx) =>
        tx.insert(schema.whatsappAccounts).values({
          storeId: A,
          phoneNumberId: `pnas${suffix}`,
          wabaId: "w",
          displayPhone: "03-0000000",
          accessTokenEncrypted: encryptSecret("wa-token"),
          status: "active",
        }),
      db,
    );
    setTransportForTests(recorder);
  });
  afterEach(() => setAssistantModelForTests(undefined));
  afterAll(async () => {
    setTransportForTests(null);
    process.env = prev;
    await db.delete(schema.stores).where(sql`id in (${A}, ${B})`);
    await db.delete(schema.users).where(sql`id in (${owner}, ${staff})`);
    await pool.end();
  });

  it("basic plan without fuel: says how to top up, never calls the model", async () => {
    const model = scripted([() => [text("לא אמור לרוץ")]]);
    setAssistantModelForTests(model);
    const m = await askFromDashboard(B, owner, "כמה הזמנות?", db);
    expect(m?.body).toContain("נגמר הדלק");
    expect(m?.body).toContain(`/stores/${B}/assistant`);
    expect(model.calls).toHaveLength(0);
  });

  it("staff cannot use it", async () => {
    setAssistantModelForTests(scripted([() => [text("x")]]));
    expect(await askFromDashboard(A, staff, "תוריד מחירים", db)).toBeNull();
  });

  it("dashboard: price change becomes a draft; only the person approves it", async () => {
    const model = scripted([
      () => [toolUse("list_products", { query: "חלה" })],
      () => [
        toolUse("update_prices", {
          product_ids: [productId],
          kind: "amount",
          value: 200,
        }),
      ],
      () => [text("הכנתי טיוטה: חלה מ-₪20 ל-₪22. לאישור לחצו על הכפתור.")],
    ]);
    setAssistantModelForTests(model);
    const reply = await askFromDashboard(A, owner, "תעלה את החלה ב-2 שקל", db);
    expect(reply?.draftIds).toHaveLength(1);
    // the model never sees approve_draft, and the store id is not a tool input
    const names = (model.calls[0].tools ?? []).map(
      (t) => (t as { name: string }).name,
    );
    expect(names).toContain("update_prices");
    expect(names).not.toContain("approve_draft");
    expect(JSON.stringify(model.calls[0].tools)).not.toContain("store_id");
    expect(await priceOf()).toBe(2000); // nothing changed yet

    const [draft] = await withStore(
      A,
      (tx) =>
        tx
          .select()
          .from(schema.drafts)
          .where(eq(schema.drafts.id, reply!.draftIds[0])),
      db,
    );
    expect(draft.createdBy).toBe("ai_agent");

    // charged by tokens from the plan's monthly fuel; the wallet is untouched
    const st = await assistantStatus(A, db);
    expect(st.included).toBe(2000);
    expect(st.includedUsed).toBeGreaterThan(0);
    expect(st.includedUsed).toBeLessThan(10);
    expect(st.wallet).toBe(0);
    const usage = await withStore(
      A,
      (tx) =>
        tx
          .select()
          .from(schema.assistantFuel)
          .where(eq(schema.assistantFuel.ref, reply!.id)),
      db,
    );
    expect(usage).toHaveLength(1);
    expect(usage[0].tokens).toMatchObject({ input: 30, output: 15 });

    const r = await decideDrafts(A, owner, reply!.id, "approve", db);
    expect(r.done).toBe(1);
    expect(await priceOf()).toBe(2200);
    const thread = await getThread(A, owner, 10, db);
    expect(thread.map((m) => m.role)).toEqual(["user", "assistant"]);
  });

  it("fuel: runs out, admin gift, paid top-up (idempotent), then the wallet pays", async () => {
    await setMonthlyFuel(owner, A, 0, db);
    expect((await assistantStatus(A, db)).canStart).toBe(false);
    const model = scripted([() => [text("תשובה")]]);
    setAssistantModelForTests(model);
    const m = await askFromDashboard(A, owner, "עוד שאלה", db);
    expect(m?.body).toContain("נגמר הדלק");
    expect(model.calls).toHaveLength(0);

    await adjustFuel(owner, A, 100, "מתנה", db);
    expect((await assistantStatus(A, db)).wallet).toBe(100);

    process.env.PAYMENT_PROVIDER = "mock";
    const payUrl = await startTopup(
      A,
      { id: owner, email: "o@t.test", name: "נועה" },
      5000,
      db,
    );
    expect(payUrl).toBeTruthy();
    await expect(
      startTopup(A, { id: owner, email: "o@t.test", name: "נ" }, 1234, db),
    ).rejects.toThrow("חבילה");
    const [t] = await withStore(
      A,
      (tx) =>
        tx
          .select()
          .from(schema.fuelTopups)
          .where(eq(schema.fuelTopups.status, "pending")),
      db,
    );
    const ev = {
      providerRef: "mock-1",
      orderId: fuelRef(A, t.id),
      status: "paid" as const,
      amountAgorot: 5000,
      raw: {},
    };
    // a wrong amount is refused and never credited
    const bad = await processPaymentEvent(
      t.provider,
      { ...ev, orderId: fuelRef(A, t.id), amountAgorot: 1 },
      db,
    );
    expect(bad.status).not.toBe("paid");
    await withStore(
      A,
      (tx) =>
        tx
          .update(schema.fuelTopups)
          .set({ status: "pending" })
          .where(eq(schema.fuelTopups.id, t.id)),
      db,
    );
    expect((await processPaymentEvent(t.provider, ev, db)).status).toBe("paid");
    expect((await processPaymentEvent(t.provider, ev, db)).status).not.toBe(
      "paid",
    );
    expect((await assistantStatus(A, db)).wallet).toBe(5100);

    const r = await askFromDashboard(A, owner, "עוד שאלה", db);
    expect(r?.body).toBe("תשובה");
    const st = await assistantStatus(A, db);
    expect(st.wallet).toBe(5099);
    expect(st.includedLeft).toBe(0);

    await setMonthlyFuel(owner, A, null, db);
    expect((await assistantStatus(A, db)).included).toBe(2000);
  });

  it("WhatsApp: link with a one-time code, talk, approve with 'אישור'; customers are untouched", async () => {
    // a wrong code does not link
    expect(
      (await ownerInbound(A, "whatsapp", wa("קישור 000000"), db)).handled,
    ).toBe(true);
    await runOutbox({ db, limit: 20, storeId: A });
    expect(sent.at(-1)?.text).toContain("לא תקין");
    const { code } = await createLinkCode(A, owner, "whatsapp", db);
    expect(
      (await ownerInbound(A, "whatsapp", wa(`קישור ${code}`), db)).queued,
    ).toBe(true);
    await runOutbox({ db, limit: 20, storeId: A });
    expect(sent.at(-1)?.text).toContain("מחובר");
    // the code is single-use
    const reuse = await ownerInbound(
      A,
      "whatsapp",
      wa(`קישור ${code}`, `9726${ME.slice(4)}`),
      db,
    );
    expect(reuse.handled).toBe(true);
    await runOutbox({ db, limit: 20, storeId: A });
    expect(sent.at(-1)?.text).toContain("לא תקין");

    setAssistantModelForTests(
      scripted([
        () => [
          toolUse("update_prices", {
            product_ids: [productId],
            kind: "set",
            value: 2500,
          }),
        ],
        () => [text('הכנתי טיוטה: חלה ל-₪25. לאישור השיבו "אישור".')],
      ]),
    );
    const ask = await ownerInbound(A, "whatsapp", wa("תשנה את החלה ל-25"), db);
    expect(ask).toEqual({ handled: true, queued: true });
    await runOutbox({ db, limit: 20, storeId: A });
    expect(sent.at(-1)).toMatchObject({ to: ME });
    expect(sent.at(-1)?.text).toContain("אישור");
    expect(await priceOf()).toBe(2200);

    const before = sent.length;
    await ownerInbound(A, "whatsapp", wa("אישור"), db);
    await runOutbox({ db, limit: 20, storeId: A });
    expect(sent.length).toBe(before + 1);
    expect(sent.at(-1)?.text).toContain("אושר");
    expect(await priceOf()).toBe(2500);

    // a duplicate webhook is ignored
    const dup = wa("שאלה");
    await ownerInbound(A, "whatsapp", dup, db);
    expect(await ownerInbound(A, "whatsapp", dup, db)).toEqual({
      handled: true,
      queued: false,
    });

    // another number is a customer, as before
    expect(
      (await ownerInbound(A, "whatsapp", wa("שלום", "972539998877"), db))
        .handled,
    ).toBe(false);
    const c = await recordInbound(
      A,
      "whatsapp",
      wa("שלום", "972539998877"),
      db,
    );
    expect(c.duplicate).toBe(false);

    // a member who lost access is treated as a customer
    await db
      .update(schema.storeMembers)
      .set({ role: "staff" })
      .where(sql`store_id = ${A} and user_id = ${owner}`);
    expect(
      (await ownerInbound(A, "whatsapp", wa("מה המכירות?"), db)).handled,
    ).toBe(false);
    await db
      .update(schema.storeMembers)
      .set({ role: "owner" })
      .where(sql`store_id = ${A} and user_id = ${owner}`);
  });

  it("Telegram: owners who linked Telegram get a message on each new paid order; staff never do", async () => {
    process.env.PAYMENT_PROVIDER = "mock";
    process.env.INVOICE_PROVIDER = "mock";
    await withStore(
      A,
      async (tx) => {
        await tx.insert(schema.telegramBots).values({
          storeId: A,
          botUserId: `9${suffix.length}${Date.now() % 1e6}`,
          username: `as_${suffix}_bot`,
          tokenEncrypted: encryptSecret("1:tg"),
          webhookSecretEncrypted: encryptSecret("s"),
        });
        await tx.insert(schema.assistantLinks).values([
          {
            storeId: A,
            userId: owner,
            channel: "telegram",
            externalId: `tg-owner-${suffix}`,
            linkedAt: new Date(),
          },
          {
            storeId: A,
            userId: staff,
            channel: "telegram",
            externalId: `tg-staff-${suffix}`,
            linkedAt: new Date(),
          },
        ]);
      },
      db,
    );
    const [variant] = await withStore(
      A,
      (tx) =>
        tx
          .select({ id: schema.productVariants.id })
          .from(schema.productVariants)
          .where(eq(schema.productVariants.productId, productId)),
      db,
    );
    const paid = async () => {
      const cartId = await addToCart(A, null, variant.id, 2, db);
      const o = await createOrderFromCart(
        A,
        cartId,
        checkoutInputSchema.parse({
          name: "דנה",
          phone: `05${String(Math.floor(Math.random() * 1e8)).padStart(8, "0")}`,
          email: "",
          shippingMethod: "pickup",
          notes: "בלי שומשום",
        }),
        db,
      );
      const ev = {
        providerRef: `mock_${o.orderId}`,
        orderId: paymentOrderRef(A, o.orderId),
        amountAgorot: o.totalAgorot,
        status: "paid" as const,
        raw: {},
      };
      await processPaymentEvent("mock", ev, db);
      await processPaymentEvent("mock", ev, db); // duplicate webhook
      await runOutbox({ db, limit: 50, storeId: A });
      return o;
    };
    const toOwner = () => sent.filter((m) => m.to === `tg-owner-${suffix}`);
    const o = await paid();
    expect(toOwner()).toHaveLength(1); // once, despite the duplicate webhook
    const msg = toOwner()[0].text;
    expect(msg).toContain(`הזמנה חדשה #${o.number}`);
    expect(msg).toContain("2 × חלה");
    expect(msg).toContain("איסוף עצמי");
    expect(msg).toContain("בלי שומשום");
    expect(msg).toContain(`/stores/${A}/orders/${o.orderId}`);
    expect(msg).not.toMatch(/05\d{8}/); // no customer phone
    expect(sent.some((m) => m.to === `tg-staff-${suffix}`)).toBe(false);

    // turned off in the orders page → no message
    await withStore(
      A,
      (tx) =>
        tx
          .update(schema.stores)
          .set({ settings: { notifications: { newOrderTelegram: false } } })
          .where(eq(schema.stores.id, A)),
      db,
    );
    await paid();
    expect(toOwner()).toHaveLength(1);
  });

  it("is tenant-isolated", async () => {
    expect(await getThread(B, owner, 50, db)).toHaveLength(2); // only the upgrade exchange in B
    const rows = await withStore(
      B,
      (tx) => tx.select().from(schema.assistantMessages),
      db,
    );
    expect(rows.every((r) => r.storeId === B)).toBe(true);
    const links = await withStore(
      B,
      (tx) => tx.select().from(schema.assistantLinks),
      db,
    );
    expect(links).toHaveLength(0);
  });
});
