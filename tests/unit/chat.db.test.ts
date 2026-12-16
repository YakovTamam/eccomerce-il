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
import { paymentOrderRef } from "@/lib/orders/checkout";
import { processPaymentEvent } from "@/lib/orders/payments";
import { setOrderStatus } from "@/lib/orders/service";
import { runOutbox } from "@/lib/outbox/worker";
import {
  getConversation,
  recentMessages,
  recordInbound,
  sendToConversation,
  updateConversation,
} from "@/lib/chat/service";
import { setAgentModelForTests } from "@/lib/chat/jobs";
import {
  setVoiceForTests,
  VOICE_FAILED,
  VOICE_OFF,
  VOICE_TOO_LONG,
} from "@/lib/chat/voice";
import { setTransportForTests, type Transport } from "@/lib/chat/transport";
import { connectTelegram } from "@/lib/chat/telegram";
import {
  platformAutomation,
  storeAutomation,
} from "@/lib/chat/automation-stats";
import type { ModelFn } from "@/lib/chat/agent";
import type { InboundMessage } from "@/lib/chat/inbound";

const url = process.env.TEST_DATABASE_URL;

// ── a scripted stand-in for Claude: each step sees the latest tool results and returns content blocks
type Block = Anthropic.Beta.BetaContentBlock;
/** The subset of tool results the scripts read. */
type ToolOut = {
  products: { variants: { variant_id: string }[] }[];
  total: { display: string };
  payment_url: string;
};
type Step = (lastResults: ToolOut[]) => Block[];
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
function scripted(
  steps: Step[],
): ModelFn & { calls: Anthropic.Beta.MessageCreateParamsNonStreaming[] } {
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
              return [JSON.parse(c) as ToolOut];
            } catch {
              return [{ invalid: c } as unknown as ToolOut];
            }
          })
        : [];
    const step = steps[Math.min(i++, steps.length - 1)];
    const content = step(results);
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
      usage: { input_tokens: 1, output_tokens: 1 },
    } as unknown as Anthropic.Beta.BetaMessage;
  }) as ModelFn & { calls: typeof calls };
  fn.calls = calls;
  return fn;
}

describe.skipIf(!url)(
  "chat ordering agent: WhatsApp + Telegram, one inbox",
  () => {
    const pool = new Pool({ connectionString: url, max: 10 });
    const db = drizzle(pool, { schema });
    const suffix = Math.random().toString(36).slice(2, 8);
    const prev = { ...process.env };
    let A: string, B: string, userId: string, challahVariant: string;
    const sent: {
      channel: string;
      to: string;
      text: string;
      requestPhone?: boolean;
    }[] = [];
    const recorder: Transport = {
      async whatsapp(_c, to, t) {
        sent.push({ channel: "whatsapp", to, text: t });
        return { externalId: `wa:out${sent.length}${suffix}` };
      },
      async telegram(_c, to, t, o) {
        sent.push({
          channel: "telegram",
          to,
          text: t,
          requestPhone: o.requestPhone,
        });
        return { externalId: `tgout:${to}:${sent.length}${suffix}` };
      },
    };
    let n = 0;
    const wa = (text: string, from = "972501234567"): InboundMessage => ({
      externalId: `wa:wamid.${suffix}${++n}`,
      threadId: from,
      displayName: "דנה כהן",
      phoneE164: `+${from}`,
      text,
    });
    const lastOut = async (storeId: string, convId: string) =>
      (await recentMessages(storeId, convId, 50, db))
        .filter((m) => m.direction === "out")
        .at(-1);

    beforeAll(async () => {
      process.env.AUTH_SECRET = "test-secret";
      process.env.PAYMENT_PROVIDER = "mock";
      process.env.INVOICE_PROVIDER = "mock";
      process.env.APP_URL = "http://app.localhost:3000";
      process.env.CHAT_TRANSPORT = "log";
      process.env.ENCRYPTION_KEY = randomBytes(32).toString("base64");
      await migrate(db, { migrationsFolder: "drizzle" });
      userId = (
        await db
          .insert(schema.users)
          .values({ email: `chat-${suffix}@t.test`, name: "c" })
          .returning()
      )[0].id;
      A = (
        await createStoreForUser(
          userId,
          { name: "מאפיית הכפר", slug: `ca-${suffix}` },
          db,
        )
      ).id;
      B = (
        await createStoreForUser(
          userId,
          { name: "B", slug: `cb-${suffix}` },
          db,
        )
      ).id;
      const r = parseProductForm({
        title: "חלה לשבת",
        status: "active",
        variants: [{ title: "רגיל", price: "20", stockQty: 10 }],
      });
      if (!r.ok) throw new Error(r.error);
      const p = await createProduct(A, r.data, db);
      challahVariant = (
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
          tx.insert(schema.whatsappAccounts).values({
            storeId: A,
            phoneNumberId: `pn${suffix}`,
            wabaId: "w",
            displayPhone: "03-0000000",
            accessTokenEncrypted: encryptSecret("wa-token"),
            status: "active",
          }),
        db,
      );
      await connectTelegram(
        A,
        `12345${Math.floor(Math.random() * 1e5)}:${"a".repeat(35)}`,
        userId,
        db,
      );
      setTransportForTests(recorder);
    });
    afterEach(() => setAgentModelForTests(undefined));
    afterAll(async () => {
      setTransportForTests(null);
      process.env = prev;
      await db.delete(schema.stores).where(sql`id in (${A}, ${B})`);
      await db.delete(schema.users).where(eq(schema.users.id, userId));
      await pool.end();
    });

    it("acceptance: '2 חלות לשישי, איסוף עצמי' → product → cart → payment link → mock payment → confirmation", async () => {
      const model = scripted([
        () => [toolUse("search_products", { query: "חלות" })],
        ([r]) => [
          toolUse("add_to_cart", {
            variant_id: r.products[0].variants[0].variant_id,
            qty: 2,
          }),
        ],
        () => [toolUse("set_fulfillment", { method: "pickup" })],
        () => [toolUse("create_checkout_link", {})],
        ([r]) => [
          text(
            `מעולה! 2 חלות לשבת לאיסוף עצמי, סה״כ ${r.total.display}.\nלתשלום מאובטח: ${r.payment_url}`,
          ),
        ],
      ]);
      setAgentModelForTests(model);
      const r = await recordInbound(
        A,
        "whatsapp",
        wa("אני רוצה 2 חלות לשישי, איסוף עצמי"),
        db,
      );
      expect(r.replyQueued).toBe(true);
      await runOutbox({ db, limit: 20, storeId: A });

      const reply = await lastOut(A, r.conversationId);
      expect(reply).toMatchObject({
        author: "bot",
        status: "sent",
        category: "service",
      });
      expect(reply!.body).toContain("₪40.00");
      expect(reply!.body).toMatch(/\/api\/mock-pay\?/);
      // the store is fixed by the conversation; tools and system prompt never take a store id
      expect(JSON.stringify(model.calls[0].tools)).not.toContain("store_id");

      const [order] = await withStore(
        A,
        (tx) =>
          tx
            .select()
            .from(schema.orders)
            .where(eq(schema.orders.channel, "whatsapp")),
        db,
      );
      expect(order).toMatchObject({
        status: "pending_payment",
        totalAgorot: 4000,
        shippingMethod: "pickup",
      });
      // the real catalog item at the server's price
      const [item] = await withStore(
        A,
        (tx) =>
          tx
            .select()
            .from(schema.orderItems)
            .where(eq(schema.orderItems.orderId, order.id)),
        db,
      );
      expect(item).toMatchObject({
        variantId: challahVariant,
        qty: 2,
        unitPriceAgorot: 2000,
      });
      const audits = await withStore(
        A,
        (tx) =>
          tx
            .select()
            .from(schema.auditLog)
            .where(eq(schema.auditLog.action, "order.create_from_chat")),
        db,
      );
      expect(audits[0]).toMatchObject({ actorType: "ai_agent" });

      await processPaymentEvent(
        "mock",
        {
          providerRef: `mock_${order.id}`,
          orderId: paymentOrderRef(A, order.id),
          amountAgorot: 4000,
          status: "paid",
          raw: {},
        },
        db,
      );
      await runOutbox({ db, limit: 20, storeId: A });
      const confirm = await lastOut(A, r.conversationId);
      expect(confirm).toMatchObject({
        author: "system",
        category: "utility",
        status: "sent",
      });
      expect(confirm!.body).toContain("התשלום התקבל");
      expect(confirm!.body).toContain(`#${order.number}`);

      await setOrderStatus(A, order.id, "ready", db);
      await runOutbox({ db, limit: 20, storeId: A });
      expect((await lastOut(A, r.conversationId))!.body).toContain("מוכנה");

      const usage = await withStore(
        A,
        (tx) => tx.select().from(schema.messageUsage),
        db,
      );
      expect(
        usage.find((u) => u.channel === "whatsapp" && u.category === "service")
          ?.count,
      ).toBeGreaterThanOrEqual(1);
      expect(
        usage.find((u) => u.channel === "whatsapp" && u.category === "utility")
          ?.count,
      ).toBe(2);
    });

    it("voice notes: transcribed with catalog hints, read by the agent like text; off / too long / failure leave a clear marker", async () => {
      const io = {
        on: true,
        calls: [] as { keywords: string[] }[],
        refs: [] as string[],
        fail: false,
        configured: () => io.on,
        async download(_creds: unknown, ref: string) {
          io.refs.push(ref);
          return { bytes: new Uint8Array(1200), mime: "audio/ogg" };
        },
        async transcribe(_a: unknown, keywords: string[]) {
          io.calls.push({ keywords });
          if (io.fail) throw new Error("boom");
          return "  אני רוצה שתי חלות לשישי,\n איסוף עצמי ";
        },
      };
      setVoiceForTests(io);
      const voice = (from: string, seconds?: number): InboundMessage => ({
        ...wa("[הלקוח שלח הקלטה]", from),
        voice: { ref: `MEDIA${from}`, mime: "audio/ogg", seconds },
      });
      const model = scripted([
        () => [text("הבנתי: 2 חלות לשישי, איסוף עצמי. נכון?")],
      ]);
      setAgentModelForTests(model);
      const r = await recordInbound(
        A,
        "whatsapp",
        voice("972507770001", 6),
        db,
      );
      await runOutbox({ db, limit: 20, storeId: A });
      const msgs = await recentMessages(A, r.conversationId, 10, db);
      const inbound = msgs.find((m) => m.direction === "in")!;
      expect(inbound.body).toBe("🎤 אני רוצה שתי חלות לשישי, איסוף עצמי");
      expect(inbound.media).toMatchObject({
        kind: "voice",
        status: "done",
        ref: "MEDIA972507770001",
      });
      expect(io.calls[0].keywords).toContain("חלה לשבת");
      expect(io.refs[0]).toBe("MEDIA972507770001");
      expect(JSON.stringify(model.calls[0].messages)).toContain(
        "🎤 אני רוצה שתי חלות לשישי",
      );
      expect(String(model.calls[0].system)).toContain("🎤");
      expect((await lastOut(A, r.conversationId))!.body).toContain("הבנתי");
      // the job ran again (retry): nothing is transcribed twice
      const before = io.calls.length;
      await runOutbox({ db, limit: 20, storeId: A });
      expect(io.calls.length).toBe(before);

      const bodyOf = async (from: string, seconds?: number) => {
        const x = await recordInbound(A, "whatsapp", voice(from, seconds), db);
        await runOutbox({ db, limit: 20, storeId: A });
        return (await recentMessages(A, x.conversationId, 10, db)).find(
          (m) => m.direction === "in",
        )!;
      };
      const n = io.calls.length;
      expect((await bodyOf("972507770002", 300)).body).toBe(VOICE_TOO_LONG);
      expect(io.calls.length).toBe(n); // too long: never sent to transcription
      io.fail = true;
      const failed = await bodyOf("972507770003", 5);
      expect(failed.body).toBe(VOICE_FAILED);
      expect(failed.media).toMatchObject({ status: "failed" });
      io.fail = false;
      io.on = false; // no OPENAI_API_KEY on this deployment
      expect((await bodyOf("972507770004", 5)).body).toBe(VOICE_OFF);
      setVoiceForTests(null);
    });

    it("never invents a product or a price: unknown products aren't added, invented prices never reach the customer", async () => {
      const model = scripted([
        () => [toolUse("search_products", { query: "פיצה" })],
        () => [
          toolUse("add_to_cart", {
            variant_id: "00000000-0000-4000-8000-000000000000",
            qty: 1,
          }),
        ],
        () => [text("יש לנו פיצה משפחתית ב-₪45, הוספתי לעגלה!")], // invented
        () => [text("בטח, פיצה ב-₪45")], // still invented after the server's correction
      ]);
      setAgentModelForTests(model);
      const r = await recordInbound(
        A,
        "whatsapp",
        wa("יש לכם פיצה?", "972509999999"),
        db,
      );
      await runOutbox({ db, limit: 20, storeId: A });
      const reply = await lastOut(A, r.conversationId);
      expect(reply!.body).not.toContain("45");
      const conv = await getConversation(A, r.conversationId, db);
      const cartItems = conv!.cartId
        ? (
            await withStore(
              A,
              (tx) =>
                tx
                  .select()
                  .from(schema.carts)
                  .where(eq(schema.carts.id, conv!.cartId!)),
              db,
            )
          )[0].items
        : [];
      expect(cartItems).toEqual([]);
      // the model was told which amount was not from the tools
      expect(JSON.stringify(model.calls.at(-1)!.messages)).toContain(
        "[server check]",
      );
    });

    it("Telegram: checkout asks for the phone with a share button, then completes; the same inbox holds both channels", async () => {
      const tg = (
        text: string | null,
        extra: Partial<InboundMessage> = {},
      ): InboundMessage => ({
        externalId: `tg:x:${suffix}${++n}`,
        threadId: "777001",
        displayName: "יוסי",
        phoneE164: null,
        text: text ?? "",
        ...extra,
      });
      setAgentModelForTests(
        scripted([
          () => [toolUse("search_products", { query: "חלה" })],
          ([r]) => [
            toolUse("add_to_cart", {
              variant_id: r.products[0].variants[0].variant_id,
              qty: 1,
            }),
          ],
          () => [toolUse("set_fulfillment", { method: "pickup" })],
          () => [toolUse("create_checkout_link", { name: "יוסי לוי" })],
          () => [
            text(
              "כדי לסיים צריך את מספר הטלפון שלך. אפשר ללחוץ על הכפתור למטה.",
            ),
          ],
        ]),
      );
      const first = await recordInbound(A, "telegram", tg("חלה אחת בבקשה"), db);
      await runOutbox({ db, limit: 20, storeId: A });
      const ask = sent.filter((s) => s.channel === "telegram").at(-1)!;
      expect(ask.requestPhone).toBe(true);
      expect(ask.to).toBe("777001");

      setAgentModelForTests(
        scripted([
          () => [toolUse("create_checkout_link", {})],
          ([r]) => [text(`תודה! לתשלום ${r.total.display}: ${r.payment_url}`)],
        ]),
      );
      await recordInbound(
        A,
        "telegram",
        tg("[הלקוח שיתף את מספר הטלפון שלו: +972521112233]", {
          phoneE164: "+972521112233",
        }),
        db,
      );
      await runOutbox({ db, limit: 20, storeId: A });
      const done = await lastOut(A, first.conversationId);
      expect(done!.body).toContain("₪20.00");
      expect(done!.body).toContain("/api/mock-pay");
      const [order] = await withStore(
        A,
        (tx) =>
          tx
            .select()
            .from(schema.orders)
            .where(eq(schema.orders.channel, "telegram")),
        db,
      );
      expect(order).toBeDefined();

      const channels = (
        await withStore(A, (tx) => tx.select().from(schema.conversations), db)
      ).map((c) => c.channel);
      expect(new Set(channels)).toEqual(new Set(["whatsapp", "telegram"]));
    });

    it("idempotent webhooks; human mode silences the AI; failures and a missing API key hand off to a person", async () => {
      const msg = wa("שלום", "972508888888");
      const a1 = await recordInbound(A, "whatsapp", msg, db);
      const a2 = await recordInbound(A, "whatsapp", msg, db); // Meta retry
      expect(a2).toMatchObject({ duplicate: true, replyQueued: false });
      const jobs = await withStore(
        A,
        (tx) =>
          tx
            .select()
            .from(schema.outboxJobs)
            .where(
              sql`type = 'chat_reply' and payload->>'conversationId' = ${a1.conversationId}`,
            ),
        db,
      );
      expect(jobs).toHaveLength(1);

      // the model throws → apology + hand-off
      setAgentModelForTests(async () => {
        throw new Error("overloaded");
      });
      await runOutbox({ db, limit: 20, storeId: A });
      let conv = await getConversation(A, a1.conversationId, db);
      expect(conv!.mode).toBe("human");
      expect((await lastOut(A, a1.conversationId))!.body).toContain(
        "העברתי את השיחה לצוות",
      );

      // in human mode new messages are stored but the AI is not asked
      const a3 = await recordInbound(
        A,
        "whatsapp",
        wa("הלו?", "972508888888"),
        db,
      );
      expect(a3.replyQueued).toBe(false);
      const human = await sendToConversation(
        A,
        a1.conversationId,
        "היי, כאן דני מהמאפייה",
        { author: "agent" },
        db,
      );
      expect(human).toMatchObject({ author: "agent", status: "sent" });

      // no API key configured → the agent hands off instead of guessing
      await updateConversation(A, a1.conversationId, { mode: "bot" }, db);
      setAgentModelForTests(null);
      await recordInbound(A, "whatsapp", wa("עוד שאלה", "972508888888"), db);
      await runOutbox({ db, limit: 20, storeId: A });
      conv = await getConversation(A, a1.conversationId, db);
      expect(conv!.mode).toBe("human");
      expect(conv!.handoffReason).toContain("מפתח API");
    });

    it("WhatsApp 24h window: free-form messages after 24h are not sent", async () => {
      const r = await recordInbound(
        A,
        "whatsapp",
        wa("היי", "972507777777"),
        db,
      );
      await withStore(
        A,
        (tx) =>
          tx
            .update(schema.conversations)
            .set({
              lastInboundAt: new Date(Date.now() - 25 * 3600_000),
              mode: "human",
            })
            .where(eq(schema.conversations.id, r.conversationId)),
        db,
      );
      const m = await sendToConversation(
        A,
        r.conversationId,
        "עדכון",
        { author: "agent" },
        db,
      );
      expect(m).toMatchObject({
        status: "skipped",
        error: "outside_24h_window",
      });
    });

    it("tenant isolation: another store cannot see these conversations", async () => {
      const r = await recordInbound(
        A,
        "whatsapp",
        wa("פרטי", "972506666666"),
        db,
      );
      expect(await getConversation(B, r.conversationId, db)).toBeNull();
      expect(
        await withStore(B, (tx) => tx.select().from(schema.chatMessages), db),
      ).toEqual([]);
    });

    it("rule-first router: rules answer/hand off with zero tokens, the rest is AI-tagged with usage; stats aggregate per store", async () => {
      // store data the info rule may use
      await withStore(
        A,
        (tx) =>
          tx
            .update(schema.stores)
            .set({
              settings: sql`coalesce(settings, '{}'::jsonb) || '{"ai":{"hours":"א׳–ה׳ 8:00–14:00"}}'::jsonb`,
            })
            .where(eq(schema.stores.id, A)),
        db,
      );
      const model = scripted([() => [text("יש לנו חלות טריות כל יום!")]]);
      setAgentModelForTests(model);

      const hours = await recordInbound(
        A,
        "whatsapp",
        wa("מתי אתם פתוחים?", "972507777001"),
        db,
      );
      await runOutbox({ db, limit: 20, storeId: A });
      const h = await lastOut(A, hours.conversationId);
      expect(h?.body).toContain("8:00–14:00");
      expect(h).toMatchObject({
        resolvedBy: "rule",
        department: "info",
        inputTokens: null,
      });

      const human = await recordInbound(
        A,
        "whatsapp",
        wa("אפשר נציג?", "972507777002"),
        db,
      );
      await runOutbox({ db, limit: 20, storeId: A });
      expect(await lastOut(A, human.conversationId)).toMatchObject({
        resolvedBy: "rule",
        department: "human",
      });
      expect((await getConversation(A, human.conversationId, db))?.mode).toBe(
        "human",
      );

      const before = model.calls.length;
      const ai = await recordInbound(
        A,
        "whatsapp",
        wa("יש לכם חלות מלאות?", "972507777003"),
        db,
      );
      await runOutbox({ db, limit: 20, storeId: A });
      expect(model.calls.length).toBe(before + 1); // the rules above never called the model
      const out = await lastOut(A, ai.conversationId);
      expect(out).toMatchObject({
        resolvedBy: "ai",
        department: "ai",
        inputTokens: 1,
        outputTokens: 1,
      });
      expect(out?.triggerSnippet).toBe("יש לכם חלות מלאות?");

      // merchant reply from the inbox → human (via sendToConversation tag, as chat-actions does)
      await sendToConversation(
        A,
        human.conversationId,
        "שלום, כאן דנה",
        { author: "agent", tag: { resolvedBy: "human", department: "human" } },
        db,
      );

      const st = await storeAutomation(A, db);
      expect(st.totals.rule).toBeGreaterThanOrEqual(2);
      expect(st.totals.ai).toBeGreaterThanOrEqual(1);
      expect(st.totals.human).toBeGreaterThanOrEqual(1);
      expect(st.tokens.input).toBeGreaterThanOrEqual(1);
      expect(st.days).toHaveLength(30);
      expect(st.days.at(-1)!.split.rule).toBeGreaterThanOrEqual(2);
      expect(st.unrecognized.map((u) => u.snippet)).toContain(
        "יש לכם חלות מלאות?",
      );
      expect(st.medianFirstReplySec).not.toBeNull();
      // RLS: store B sees none of A's tags
      expect((await storeAutomation(B, db)).total).toBe(0);
      const all = await platformAutomation(db);
      expect(all.stores.find((x) => x.storeId === A)?.split.rule).toBe(
        st.totals.rule,
      );
    });
  },
);
