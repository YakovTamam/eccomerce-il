import { and, asc, desc, eq, gte, sql } from "drizzle-orm";
import { z } from "zod";
import {
  chatMessages,
  conversations,
  customers,
  messageUsage,
  telegramBots,
  whatsappAccounts,
  type ChatChannel,
  type ChatDepartment,
  type ResolvedBy,
} from "@/lib/db/schema";
import { withStore, type StoreTx } from "@/lib/db/with-store";
import type { Db } from "@/lib/db/client";
import { decryptSecret } from "@/lib/crypto/secrets";
import { enqueue } from "@/lib/outbox/enqueue";
import type { InboundMessage } from "./inbound";
import { getTransport, SendError, type SendOptions } from "./transport";

/** All chat data access is tenant-scoped (withStore → RLS). Channels share one model (ADR 0011). */

export const WHATSAPP_WINDOW_MS = 24 * 3600_000;
/** Inbound messages per conversation per 5 minutes that still get an AI reply (cost/abuse guard). */
export const MAX_REPLIES_PER_5_MIN = 15;

export const conversationStateSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  email: z.string().trim().email().max(200).optional(),
  fulfillment: z.enum(["pickup", "delivery"]).optional(),
  address: z
    .object({
      street: z.string().trim().min(2).max(150),
      city: z.string().trim().min(2).max(80),
      notes: z.string().trim().max(200).optional(),
    })
    .optional(),
  lastOrderId: z.string().uuid().optional(),
});
export type ConversationState = z.infer<typeof conversationStateSchema>;
export const readState = (raw: unknown): ConversationState => {
  const r = conversationStateSchema.safeParse(raw ?? {});
  return r.success ? r.data : {};
};

export const usageMonth = (d = new Date()) =>
  d.toLocaleDateString("en-CA", { timeZone: "Asia/Jerusalem" }).slice(0, 7);

/**
 * Stores an incoming message (idempotent by provider id) and, when the AI is in charge of the
 * conversation, queues the reply in the same transaction.
 */
export function recordInbound(
  storeId: string,
  channel: ChatChannel,
  msg: InboundMessage,
  db?: Db,
) {
  return withStore(
    storeId,
    async (tx) => {
      const now = new Date();
      await tx
        .insert(conversations)
        .values({
          storeId,
          channel,
          externalId: msg.threadId,
          displayName: msg.displayName,
          phoneE164: msg.phoneE164,
        })
        .onConflictDoNothing();
      const [conv] = await tx
        .select()
        .from(conversations)
        .where(
          and(
            eq(conversations.channel, channel),
            eq(conversations.externalId, msg.threadId),
          ),
        )
        .for("update");

      const [m] = await tx
        .insert(chatMessages)
        .values({
          storeId,
          conversationId: conv.id,
          direction: "in",
          author: "customer",
          externalId: msg.externalId,
          body: msg.text,
          status: "received",
          media: msg.voice
            ? { kind: "voice", ...msg.voice, status: "pending" }
            : null,
        })
        .onConflictDoNothing()
        .returning({ id: chatMessages.id });
      if (!m)
        return {
          conversationId: conv.id,
          messageId: null,
          duplicate: true,
          replyQueued: false,
        };

      const phone = msg.phoneE164 ?? conv.phoneE164;
      let customerId = conv.customerId;
      if (!customerId && phone) {
        const [c] = await tx
          .select({ id: customers.id })
          .from(customers)
          .where(eq(customers.phoneE164, phone));
        customerId = c?.id ?? null;
      }
      await tx
        .update(conversations)
        .set({
          displayName: msg.displayName || conv.displayName,
          phoneE164: phone,
          customerId,
          lastInboundAt: now,
          lastMessageAt: now,
          unread: sql`${conversations.unread} + 1`,
        })
        .where(eq(conversations.id, conv.id));

      let replyQueued = false;
      if (conv.mode === "bot") {
        const [{ n }] = await tx
          .select({ n: sql<number>`count(*)::int` })
          .from(chatMessages)
          .where(
            and(
              eq(chatMessages.conversationId, conv.id),
              eq(chatMessages.direction, "in"),
              gte(chatMessages.createdAt, new Date(now.getTime() - 5 * 60_000)),
            ),
          );
        if (n <= MAX_REPLIES_PER_5_MIN) {
          await enqueue(
            tx,
            storeId,
            "chat_reply",
            { conversationId: conv.id, messageId: m.id },
            `reply:${m.id}`,
          );
          replyQueued = true;
        }
      }
      return {
        conversationId: conv.id,
        messageId: m.id,
        duplicate: false,
        replyQueued,
      };
    },
    db,
  );
}

async function bumpUsage(
  tx: StoreTx,
  storeId: string,
  channel: ChatChannel,
  category: string,
) {
  await tx
    .insert(messageUsage)
    .values({ storeId, month: usageMonth(), channel, category, count: 1 })
    .onConflictDoUpdate({
      target: [
        messageUsage.storeId,
        messageUsage.month,
        messageUsage.channel,
        messageUsage.category,
      ],
      set: { count: sql`${messageUsage.count} + 1` },
    });
}

export type OutboundAuthor = "bot" | "agent" | "system";

/** Automation tag of an outbound reply (ADR 0025). */
export type ReplyTag = {
  resolvedBy: ResolvedBy;
  department: ChatDepartment;
  inputTokens?: number;
  outputTokens?: number;
  triggerSnippet?: string | null;
};

/**
 * Sends a message into a conversation on its own channel, then records it (sent / skipped / failed)
 * and counts usage. WhatsApp free-form messages are only allowed within 24h of the customer's last
 * message (templates are not configured in the MVP): outside the window the message is stored as skipped.
 */
export async function sendToConversation(
  storeId: string,
  conversationId: string,
  text: string,
  o: {
    author: OutboundAuthor;
    category?: "service" | "utility";
    requestPhone?: boolean;
    tag?: ReplyTag;
  } & SendOptions,
  db?: Db,
) {
  const body = text.trim().slice(0, 4000);
  const ctx = await withStore(
    storeId,
    async (tx) => {
      const [conv] = await tx
        .select()
        .from(conversations)
        .where(eq(conversations.id, conversationId));
      if (!conv) return null;
      if (conv.channel === "whatsapp") {
        const [a] = await tx.select().from(whatsappAccounts);
        return { conv, wa: a ?? null, tg: null };
      }
      const [b] = await tx.select().from(telegramBots);
      return { conv, wa: null, tg: b ?? null };
    },
    db,
  );
  if (!ctx) throw new Error("conversation not found");
  const { conv } = ctx;
  const category = o.category ?? "service";

  let status: "sent" | "skipped" | "failed" = "sent";
  let error: string | null = null;
  let externalId: string | null = null;
  try {
    if (conv.channel === "whatsapp") {
      if (!ctx.wa || ctx.wa.status !== "active")
        throw new SendError("whatsapp_not_connected");
      const inWindow =
        conv.lastInboundAt &&
        Date.now() - conv.lastInboundAt.getTime() < WHATSAPP_WINDOW_MS;
      if (!inWindow) {
        status = "skipped";
        error = "outside_24h_window";
      } else {
        externalId = (
          await getTransport().whatsapp(
            {
              phoneNumberId: ctx.wa.phoneNumberId,
              accessToken: decryptSecret(ctx.wa.accessTokenEncrypted),
            },
            conv.externalId,
            body,
          )
        ).externalId;
      }
    } else {
      if (!ctx.tg || ctx.tg.status !== "active")
        throw new SendError("telegram_not_connected");
      externalId = (
        await getTransport().telegram(
          { token: decryptSecret(ctx.tg.tokenEncrypted) },
          conv.externalId,
          body,
          { requestPhone: o.requestPhone },
        )
      ).externalId;
    }
  } catch (e) {
    status = "failed";
    error = (e instanceof Error ? e.message : String(e)).slice(0, 300);
  }

  return withStore(
    storeId,
    async (tx) => {
      const [m] = await tx
        .insert(chatMessages)
        .values({
          storeId,
          conversationId,
          direction: "out",
          author: o.author,
          externalId,
          body,
          category,
          status,
          error,
          resolvedBy: o.tag?.resolvedBy ?? null,
          department: o.tag?.department ?? null,
          inputTokens: o.tag?.inputTokens ?? null,
          outputTokens: o.tag?.outputTokens ?? null,
          triggerSnippet: o.tag?.triggerSnippet ?? null,
        })
        .returning();
      await tx
        .update(conversations)
        .set({ lastMessageAt: new Date() })
        .where(eq(conversations.id, conversationId));
      if (status === "sent")
        await bumpUsage(tx, storeId, conv.channel, category);
      return m;
    },
    db,
  );
}

export function getConversation(storeId: string, id: string, db?: Db) {
  return withStore(
    storeId,
    async (tx) => {
      const [c] = await tx
        .select()
        .from(conversations)
        .where(eq(conversations.id, id));
      return c ?? null;
    },
    db,
  );
}

/** Oldest → newest, at most `limit` (the most recent ones). */
export function recentMessages(
  storeId: string,
  conversationId: string,
  limit = 20,
  db?: Db,
) {
  return withStore(
    storeId,
    async (tx) =>
      (
        await tx
          .select()
          .from(chatMessages)
          .where(eq(chatMessages.conversationId, conversationId))
          .orderBy(desc(chatMessages.createdAt), desc(chatMessages.id))
          .limit(limit)
      ).reverse(),
    db,
  );
}

export function listConversations(storeId: string, db?: Db) {
  return withStore(
    storeId,
    async (tx) => {
      const rows = await tx
        .select()
        .from(conversations)
        .orderBy(desc(conversations.lastMessageAt))
        .limit(200);
      const last = rows.length
        ? await tx.execute<{
            conversation_id: string;
            body: string;
            author: string;
          }>(sql`
            select distinct on (conversation_id) conversation_id, body, author
            from chat_messages where store_id = ${storeId}
            order by conversation_id, created_at desc`)
        : { rows: [] };
      const byConv = new Map(last.rows.map((r) => [r.conversation_id, r]));
      return rows.map((c) => ({ ...c, last: byConv.get(c.id) ?? null }));
    },
    db,
  );
}

export function updateConversation(
  storeId: string,
  id: string,
  patch: Partial<{
    mode: "bot" | "human";
    handoffReason: string | null;
    unread: number;
    cartId: string | null;
    state: ConversationState;
  }>,
  db?: Db,
) {
  return withStore(
    storeId,
    (tx) => tx.update(conversations).set(patch).where(eq(conversations.id, id)),
    db,
  );
}

export function conversationForCart(storeId: string, cartId: string, db?: Db) {
  return withStore(
    storeId,
    async (tx) => {
      const [c] = await tx
        .select()
        .from(conversations)
        .where(eq(conversations.cartId, cartId))
        .orderBy(asc(conversations.createdAt))
        .limit(1);
      return c ?? null;
    },
    db,
  );
}

/** Conversations with unread messages or waiting for a person (dashboard badge). */
export function chatsNeedingAttention(storeId: string, db?: Db) {
  return withStore(
    storeId,
    async (tx) =>
      (
        await tx
          .select({ n: sql<number>`count(*)::int` })
          .from(conversations)
          .where(
            sql`${conversations.unread} > 0 or ${conversations.mode} = 'human'`,
          )
      )[0].n,
    db,
  );
}
