import { log } from "@/lib/log";
import { createHash, randomInt } from "node:crypto";
import { and, desc, eq, gt, inArray, isNotNull, ne, sql } from "drizzle-orm";
import { getDb, type Db } from "@/lib/db/client";
import {
  assistantLinks,
  assistantMessages,
  assistantUsage,
  drafts,
  stores,
  telegramBots,
  users,
  whatsappAccounts,
  type AssistantChannel,
  type ChatChannel,
} from "@/lib/db/schema";
import { withStore, type StoreTx } from "@/lib/db/with-store";
import { decryptSecret } from "@/lib/crypto/secrets";
import { approveDraft, DraftError, rejectDraft } from "@/lib/drafts/service";
import { enqueue } from "@/lib/outbox/enqueue";
import { rateLimit } from "@/lib/ratelimit";
import { invalidateStoreFromRoute } from "@/lib/storefront/revalidate";
import { isMemberOfStore } from "@/lib/tenancy/stores";
import type { InboundMessage } from "@/lib/chat/inbound";
import { usageMonth } from "@/lib/chat/service";
import { getTransport } from "@/lib/chat/transport";
import type { ModelFn } from "@/lib/chat/agent";
import { runAssistantTurn, type HistoryItem } from "./agent";
import { chargeAnswer, fuelStatus } from "./fuel";
import { appOrigin } from "@/lib/payments";
import { formatAgorot } from "@/lib/catalog/money";
import { readNotifications } from "@/lib/notifications/settings";
import { getOrder } from "@/lib/orders/service";
import { unpaidMethodLabel } from "@/lib/payments/offline";
import {
  approvalCommand,
  canUseAssistant,
  linkCodeIn,
  type TokenBreakdown,
} from "./quota";

/** All assistant data is tenant-scoped (withStore → RLS). See ADR 0032. */

export const HISTORY = 16;
export const LINK_CODE_TTL_MS = 15 * 60_000;

let modelOverride: ModelFn | null | undefined;
/** Tests inject a scripted model; production uses the real one. */
export function setAssistantModelForTests(m: ModelFn | null | undefined) {
  modelOverride = m;
}
const modelDeps = () =>
  modelOverride !== undefined ? { model: modelOverride } : {};

const hash = (code: string) =>
  createHash("sha256").update(`assistant-link:${code}`).digest("hex");

// ── status & quota ───────────────────────────────────────────────────────────

export { fuelStatus as assistantStatus } from "./fuel";

async function bumpUsage(tx: StoreTx, storeId: string, tokens: TokenBreakdown) {
  const input = tokens.input + tokens.cacheWrite + tokens.cacheRead;
  await tx
    .insert(assistantUsage)
    .values({
      storeId,
      month: usageMonth(),
      messages: 1,
      inputTokens: input,
      outputTokens: tokens.output,
    })
    .onConflictDoUpdate({
      target: [assistantUsage.storeId, assistantUsage.month],
      set: {
        messages: sql`${assistantUsage.messages} + 1`,
        inputTokens: sql`${assistantUsage.inputTokens} + ${input}`,
        outputTokens: sql`${assistantUsage.outputTokens} + ${tokens.output}`,
      },
    });
}

/** Owner/admin of an active membership, or null. */
async function allowedRole(storeId: string, userId: string, db?: Db) {
  const role = await isMemberOfStore(userId, storeId, db ?? getDb());
  return role && canUseAssistant(role) ? role : null;
}

// ── the thread ───────────────────────────────────────────────────────────────

export type ThreadMessage = typeof assistantMessages.$inferSelect;

/** The member's thread across channels, oldest first. */
export async function getThread(
  storeId: string,
  userId: string,
  limit = 50,
  db?: Db,
): Promise<ThreadMessage[]> {
  const rows = await withStore(
    storeId,
    (tx) =>
      tx
        .select()
        .from(assistantMessages)
        .where(eq(assistantMessages.userId, userId))
        .orderBy(desc(assistantMessages.createdAt), desc(assistantMessages.id))
        .limit(limit),
    db,
  );
  return rows.reverse();
}

async function addMessage(
  storeId: string,
  v: {
    userId: string;
    channel: AssistantChannel;
    role: "user" | "assistant";
    body: string;
    externalId?: string | null;
    draftIds?: string[];
    tokens?: TokenBreakdown | null;
    countUsage?: boolean;
  },
  db?: Db,
) {
  return withStore(
    storeId,
    async (tx) => {
      const [m] = await tx
        .insert(assistantMessages)
        .values({
          storeId,
          userId: v.userId,
          channel: v.channel,
          role: v.role,
          body: v.body.trim().slice(0, 8000),
          externalId: v.externalId ?? null,
          draftIds: v.draftIds ?? [],
          inputTokens: v.tokens
            ? v.tokens.input + v.tokens.cacheWrite + v.tokens.cacheRead
            : null,
          outputTokens: v.tokens?.output ?? null,
        })
        .onConflictDoNothing()
        .returning();
      if (m && v.countUsage && v.tokens) await bumpUsage(tx, storeId, v.tokens);
      return m ?? null;
    },
    db,
  );
}

const noFuel = (storeId: string) =>
  `נגמר הדלק של העוזר ⛽ אפשר לטעון דלק כאן: ${appOrigin()}/stores/${storeId}/assistant\nבינתיים אפשר לנהל הכל מלוח הבקרה.`;

/**
 * Answers the member's latest message: a fuel check, then the tool loop. Stores the reply and charges
 * the tokens it used (monthly fuel first, then the wallet). A failed answer is not charged.
 */
export async function answerLatest(
  storeId: string,
  userId: string,
  channel: AssistantChannel,
  db?: Db,
): Promise<ThreadMessage | null> {
  if (!(await allowedRole(storeId, userId, db))) return null;
  const st = await fuelStatus(storeId, db);
  if (!st.canStart)
    return addMessage(
      storeId,
      { userId, channel, role: "assistant", body: noFuel(storeId) },
      db,
    );

  const thread = await getThread(storeId, userId, HISTORY, db);
  const history: HistoryItem[] = thread.map((m) => ({
    role: m.role,
    body: m.body,
    draftIds: m.draftIds,
  }));
  const [person] = await (db ?? getDb())
    .select({ name: users.name })
    .from(users)
    .where(eq(users.id, userId));
  const r = await runAssistantTurn(
    { storeId, userId },
    { storeName: st.storeName, userName: person?.name ?? "", channel, history },
    modelDeps(),
  );
  if (!r.text) return null;
  const m = await addMessage(
    storeId,
    {
      userId,
      channel,
      role: "assistant",
      body: r.text,
      draftIds: r.draftIds,
      tokens: r.usage,
      countUsage: !r.failed,
    },
    db,
  );
  if (m && !r.failed) await chargeAnswer(storeId, m.id, r.usage, db);
  return m;
}

/** Dashboard: store the question, answer synchronously. */
export async function askFromDashboard(
  storeId: string,
  userId: string,
  text: string,
  db?: Db,
) {
  const body = text.trim().slice(0, 4000);
  if (!body) return null;
  if (!(await allowedRole(storeId, userId, db))) return null;
  await addMessage(
    storeId,
    { userId, channel: "dashboard", role: "user", body },
    db,
  );
  return answerLatest(storeId, userId, "dashboard", db);
}

// ── drafts proposed by the assistant ─────────────────────────────────────────

export type DraftBrief = {
  id: string;
  title: string;
  status: string;
  summary: string[];
  parentId: string | null;
};

export async function draftBriefs(
  storeId: string,
  ids: string[],
  db?: Db,
): Promise<DraftBrief[]> {
  if (!ids.length) return [];
  return withStore(
    storeId,
    (tx) =>
      tx
        .select({
          id: drafts.id,
          title: drafts.title,
          status: drafts.status,
          summary: drafts.summary,
          parentId: drafts.parentId,
        })
        .from(drafts)
        .where(inArray(drafts.id, ids)),
    db,
  );
}

/**
 * Approves or rejects the pending drafts of one assistant message — always a person's decision
 * (a dashboard button, or an "אישור"/"ביטול" reply). Only drafts the assistant created for this member.
 */
export async function decideDrafts(
  storeId: string,
  userId: string,
  messageId: string | null,
  decision: "approve" | "reject",
  db?: Db,
): Promise<{ done: number; errors: string[]; found: boolean }> {
  const [msg] = await withStore(
    storeId,
    (tx) =>
      tx
        .select()
        .from(assistantMessages)
        .where(
          and(
            eq(assistantMessages.userId, userId),
            eq(assistantMessages.role, "assistant"),
            messageId
              ? eq(assistantMessages.id, messageId)
              : sql`jsonb_array_length(${assistantMessages.draftIds}) > 0`,
          ),
        )
        .orderBy(desc(assistantMessages.createdAt))
        .limit(1),
    db,
  );
  if (!msg) return { done: 0, errors: [], found: false };
  const briefs = await draftBriefs(storeId, msg.draftIds, db);
  const ids = new Set(briefs.map((d) => d.id));
  // Campaign children are decided together with their parent.
  const pending = briefs.filter(
    (d) => d.status === "pending" && !(d.parentId && ids.has(d.parentId)),
  );
  let done = 0;
  const errors: string[] = [];
  for (const d of pending) {
    try {
      if (decision === "approve")
        await approveDraft(storeId, d.id, `user:${userId}`, db);
      else await rejectDraft(storeId, d.id, `user:${userId}`, db);
      done++;
    } catch (e) {
      if (e instanceof DraftError) {
        if (e.code !== "not_pending") errors.push(`${d.title}: ${e.message}`);
      } else throw e;
    }
  }
  if (done && decision === "approve") {
    try {
      invalidateStoreFromRoute(storeId);
    } catch (e) {
      // outside a Next request (scripts/tests) there is no cache to refresh
      log.warn("assistant.revalidate_skipped", { storeId, error: String(e) });
    }
  }
  return { done, errors, found: pending.length > 0 };
}

// ── WhatsApp / Telegram ──────────────────────────────────────────────────────

/** Creates (or replaces) the member's one-time code for linking a chat channel. */
export async function createLinkCode(
  storeId: string,
  userId: string,
  channel: ChatChannel,
  db?: Db,
) {
  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  const expiresAt = new Date(Date.now() + LINK_CODE_TTL_MS);
  await withStore(
    storeId,
    (tx) =>
      tx
        .insert(assistantLinks)
        .values({
          storeId,
          userId,
          channel,
          codeHash: hash(code),
          codeExpiresAt: expiresAt,
        })
        .onConflictDoUpdate({
          target: [
            assistantLinks.storeId,
            assistantLinks.userId,
            assistantLinks.channel,
          ],
          set: { codeHash: hash(code), codeExpiresAt: expiresAt },
        }),
    db,
  );
  return { code, expiresAt };
}

export async function memberLinks(storeId: string, userId: string, db?: Db) {
  return withStore(
    storeId,
    (tx) =>
      tx
        .select({
          channel: assistantLinks.channel,
          linkedAt: assistantLinks.linkedAt,
          externalId: assistantLinks.externalId,
        })
        .from(assistantLinks)
        .where(eq(assistantLinks.userId, userId)),
    db,
  );
}

export async function unlinkChannel(
  storeId: string,
  userId: string,
  channel: ChatChannel,
  db?: Db,
) {
  await withStore(
    storeId,
    (tx) =>
      tx
        .delete(assistantLinks)
        .where(
          and(
            eq(assistantLinks.userId, userId),
            eq(assistantLinks.channel, channel),
          ),
        ),
    db,
  );
}

/** "+972 50-123 4567" style for showing a linked WhatsApp number; Telegram shows nothing. */
export const maskExternal = (channel: ChatChannel, id: string | null) =>
  channel === "whatsapp" && id ? `+${id.slice(0, 3)}…${id.slice(-3)}` : "";

/**
 * Called by the chat webhooks BEFORE the customer flow. Handles a link code, or a message from a linked
 * owner/admin (→ the assistant). Returns handled=false for everyone else (customers).
 */
export async function ownerInbound(
  storeId: string,
  channel: ChatChannel,
  msg: InboundMessage,
  db?: Db,
): Promise<{ handled: boolean; queued: boolean }> {
  const code = linkCodeIn(msg.text);
  if (code) {
    if (
      !(await rateLimit(`assistant-link:${channel}:${msg.threadId}`, 5, 3600))
    )
      return { handled: true, queued: false };
    const linked = await withStore(
      storeId,
      async (tx) => {
        const [row] = await tx
          .select()
          .from(assistantLinks)
          .where(
            and(
              eq(assistantLinks.channel, channel),
              eq(assistantLinks.codeHash, hash(code)),
              gt(assistantLinks.codeExpiresAt, new Date()),
            ),
          )
          .for("update");
        if (!row) return null;
        await tx
          .delete(assistantLinks)
          .where(
            and(
              eq(assistantLinks.channel, channel),
              eq(assistantLinks.externalId, msg.threadId),
              ne(assistantLinks.id, row.id),
            ),
          );
        await tx
          .update(assistantLinks)
          .set({
            externalId: msg.threadId,
            linkedAt: new Date(),
            codeHash: null,
            codeExpiresAt: null,
          })
          .where(eq(assistantLinks.id, row.id));
        return row;
      },
      db,
    );
    const ok = linked && (await allowedRole(storeId, linked.userId, db));
    await withStore(
      storeId,
      (tx) =>
        enqueue(
          tx,
          storeId,
          "assistant_reply",
          {
            channel,
            to: msg.threadId,
            notice: ok
              ? 'מחובר ✅ מעכשיו ההודעות שלך מכאן מגיעות לעוזר החכם של החנות. נסו למשל: "כמה הזמנות היו השבוע?"'
              : "הקוד לא תקין או שפג תוקפו. אפשר ליצור קוד חדש בלוח הבקרה, בעמוד ״העוזר החכם״.",
          },
          `assistant-link:${msg.externalId}`,
        ),
      db,
    );
    return { handled: true, queued: true };
  }

  const [link] = await withStore(
    storeId,
    (tx) =>
      tx
        .select({ userId: assistantLinks.userId })
        .from(assistantLinks)
        .where(
          and(
            eq(assistantLinks.channel, channel),
            eq(assistantLinks.externalId, msg.threadId),
            isNotNull(assistantLinks.linkedAt),
          ),
        ),
    db,
  );
  if (!link || !(await allowedRole(storeId, link.userId, db)))
    return { handled: false, queued: false };

  const m = await addMessage(
    storeId,
    {
      userId: link.userId,
      channel,
      role: "user",
      body: msg.text,
      externalId: msg.externalId,
    },
    db,
  );
  if (!m) return { handled: true, queued: false }; // duplicate webhook
  await withStore(
    storeId,
    (tx) =>
      enqueue(
        tx,
        storeId,
        "assistant_reply",
        { userId: link.userId, channel, to: msg.threadId, messageId: m.id },
        `assistant:${m.id}`,
      ),
    db,
  );
  return { handled: true, queued: true };
}

/** Sends a plain message to a WhatsApp number / Telegram chat on the store's own channel. */
async function sendDirect(
  storeId: string,
  channel: ChatChannel,
  to: string,
  text: string,
  db?: Db,
) {
  const creds = await withStore(
    storeId,
    async (tx) =>
      channel === "whatsapp"
        ? {
            wa: (await tx.select().from(whatsappAccounts))[0] ?? null,
            tg: null,
          }
        : { wa: null, tg: (await tx.select().from(telegramBots))[0] ?? null },
    db,
  );
  const t = getTransport();
  // Long answers go out in parts (WhatsApp allows 4096 characters per message).
  const parts: string[] = [];
  let rest = text.trim();
  while (rest.length > 3500) {
    const cut = rest.lastIndexOf("\n", 3500);
    const at = cut > 1000 ? cut : 3500;
    parts.push(rest.slice(0, at));
    rest = rest.slice(at).trim();
  }
  if (rest) parts.push(rest);
  for (const p of parts) {
    if (channel === "whatsapp") {
      if (!creds.wa || creds.wa.status !== "active") return;
      await t.whatsapp(
        {
          phoneNumberId: creds.wa.phoneNumberId,
          accessToken: decryptSecret(creds.wa.accessTokenEncrypted),
        },
        to,
        p,
      );
    } else {
      if (!creds.tg || creds.tg.status !== "active") return;
      await t.telegram(
        { token: decryptSecret(creds.tg.tokenEncrypted) },
        to,
        p,
        {},
      );
    }
  }
}

export const isAssistantJob = (type: string) => type.startsWith("assistant_");

const CHANNEL_FROM: Record<string, string> = {
  web: "מהאתר",
  whatsapp: "מוואטסאפ",
  telegram: "מטלגרם",
  mcp: "דרך Claude",
};

/** The Telegram message about a new paid order. Pure (exported for tests). */
export function orderNotice(
  o: {
    number: number;
    totalAgorot: number;
    channel: string;
    shippingMethod: string;
    shippingAddress: { street: string; city: string } | null;
    notes: string;
    customerName: string;
    items: { title: string; qty: number }[];
    /** Offline order not paid yet (ADR 0038). */
    unpaidMethod?: string;
  },
  link: string,
) {
  const lines = [
    `🛒 הזמנה חדשה #${o.number} · ${formatAgorot(o.totalAgorot)}`,
    o.unpaidMethod
      ? `התקבלה ${CHANNEL_FROM[o.channel] ?? ""} · תשלום ב${o.unpaidMethod}, טרם שולמה`
      : `שולמה ${CHANNEL_FROM[o.channel] ?? ""}`.trim(),
    "",
    ...o.items.slice(0, 15).map((i) => `${i.qty} × ${i.title}`),
    ...(o.items.length > 15 ? [`ועוד ${o.items.length - 15} פריטים`] : []),
    "",
    o.shippingMethod === "delivery" && o.shippingAddress
      ? `משלוח: ${o.shippingAddress.street}, ${o.shippingAddress.city}`
      : o.shippingMethod === "delivery"
        ? "משלוח"
        : "איסוף עצמי",
    ...(o.customerName ? [`לקוח/ה: ${o.customerName}`] : []),
    ...(o.notes ? [`הערות: ${o.notes.slice(0, 300)}`] : []),
    "",
    `לפתיחת ההזמנה: ${link}`,
  ];
  return lines.join("\n");
}

/**
 * Tells the store's owners/admins about a new paid order on Telegram: everyone who linked their
 * Telegram to the store (assistant page) gets it from the store's bot. WhatsApp is not used here:
 * a message outside the 24-hour window would need an approved template.
 */
async function notifyOrderOnTelegram(
  storeId: string,
  orderId: string,
  db?: Db,
) {
  const [st] = await withStore(
    storeId,
    (tx) => tx.select({ settings: stores.settings }).from(stores),
    db,
  );
  if (!st || !readNotifications(st.settings).newOrderTelegram) return;
  const links = await withStore(
    storeId,
    (tx) =>
      tx
        .select({
          userId: assistantLinks.userId,
          to: assistantLinks.externalId,
        })
        .from(assistantLinks)
        .where(
          and(
            eq(assistantLinks.channel, "telegram"),
            isNotNull(assistantLinks.linkedAt),
            isNotNull(assistantLinks.externalId),
          ),
        ),
    db,
  );
  if (links.length === 0) return;
  const order = await getOrder(storeId, orderId, db);
  if (!order) return;
  const text = orderNotice(
    {
      number: order.number,
      totalAgorot: order.totalAgorot,
      channel: order.channel,
      shippingMethod: order.shippingMethod,
      shippingAddress: order.shippingAddress,
      notes: order.notes,
      customerName: order.customer?.name ?? "",
      items: order.items.map((i) => ({ title: i.titleSnapshot, qty: i.qty })),
      unpaidMethod: unpaidMethodLabel(order),
    },
    `${appOrigin()}/stores/${storeId}/orders/${orderId}`,
  );
  for (const l of links) {
    const role = await isMemberOfStore(l.userId, storeId, db);
    if (!role || !canUseAssistant(role)) continue; // role re-checked: staff never get order details
    await sendDirect(storeId, "telegram", l.to!, text, db);
  }
}

export async function handleAssistantJob(
  job: { storeId: string; type: string; payload: unknown },
  db?: Db,
) {
  if (job.type === "assistant_order_notify") {
    const { orderId } = (job.payload ?? {}) as { orderId?: string };
    if (orderId) await notifyOrderOnTelegram(job.storeId, orderId, db);
    return;
  }
  const p = (job.payload ?? {}) as {
    userId?: string;
    channel: ChatChannel;
    to: string;
    messageId?: string;
    notice?: string;
  };
  if (p.notice) return sendDirect(job.storeId, p.channel, p.to, p.notice, db);
  if (!p.userId || !p.messageId) return;
  const userId = p.userId;

  // Several quick messages → answer once, from the latest one.
  const [latest] = await withStore(
    job.storeId,
    (tx) =>
      tx
        .select()
        .from(assistantMessages)
        .where(
          and(
            eq(assistantMessages.userId, userId),
            eq(assistantMessages.role, "user"),
          ),
        )
        .orderBy(desc(assistantMessages.createdAt), desc(assistantMessages.id))
        .limit(1),
    db,
  );
  if (!latest || latest.id !== p.messageId) return;

  let reply: string | null = null;
  const cmd = approvalCommand(latest.body);
  if (cmd) {
    const r = await decideDrafts(job.storeId, userId, null, cmd, db);
    if (r.found || r.errors.length) {
      reply = r.errors.length
        ? `לא הצלחתי ${cmd === "approve" ? "לאשר" : "לבטל"} חלק מהשינויים:\n${r.errors.join("\n")}`
        : cmd === "approve"
          ? `אושר ✅ ${r.done === 1 ? "השינוי עלה לחנות." : `${r.done} שינויים עלו לחנות.`}`
          : "בוטל. שום דבר לא השתנה בחנות.";
      await addMessage(
        job.storeId,
        { userId, channel: p.channel, role: "assistant", body: reply },
        db,
      );
    }
  }
  if (reply === null) {
    const m = await answerLatest(job.storeId, userId, p.channel, db);
    if (!m) return;
    reply = m.body;
  }
  await sendDirect(job.storeId, p.channel, p.to, reply, db);
}
