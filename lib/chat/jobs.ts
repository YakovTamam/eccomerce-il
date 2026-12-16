import { and, desc, eq, sql } from "drizzle-orm";
import { appOrigin } from "@/lib/payments";
import type { Db } from "@/lib/db/client";
import { chatMessages, conversations, stores } from "@/lib/db/schema";
import { withStore } from "@/lib/db/with-store";
import { formatAgorot } from "@/lib/catalog/money";
import { getEmailProvider } from "@/lib/email";
import { getOrder } from "@/lib/orders/service";
import { orderStatusSchema } from "@/lib/outbox/types";
import { storeManagerEmails } from "@/lib/tenancy/stores";
import { runAgentTurn, type ModelFn } from "./agent";
import { routeInbound, scrubSnippet } from "./router";
import { sendToConversation } from "./service";
import { transcribePending } from "./voice";

async function latestInboundText(
  storeId: string,
  conversationId: string,
  db?: Db,
) {
  const [m] = await withStore(
    storeId,
    (tx) =>
      tx
        .select({ body: chatMessages.body })
        .from(chatMessages)
        .where(
          and(
            eq(chatMessages.conversationId, conversationId),
            eq(chatMessages.direction, "in"),
          ),
        )
        .orderBy(desc(chatMessages.createdAt), desc(chatMessages.id))
        .limit(1),
    db,
  );
  return m?.body ?? null;
}

type Job = { storeId: string; type: string; payload: unknown };

let modelOverride: ModelFn | null | undefined;
/** Tests inject a scripted model; production uses the real one (lib/chat/agent defaultModel). */
export function setAgentModelForTests(m: ModelFn | null | undefined) {
  modelOverride = m;
}

const STATUS_TEXT: Record<string, string> = {
  preparing: "ההזמנה שלך בהכנה 👩‍🍳",
  ready: "ההזמנה שלך מוכנה! ✅",
  shipped: "ההזמנה שלך יצאה למשלוח 🚚",
  completed: "ההזמנה הושלמה. תודה שקנית אצלנו! 🙏",
};

/** The conversation an order came from: the one whose last checkout created it, else the one holding its cart. */
async function conversationForOrder(
  storeId: string,
  order: { id: string; cartId: string | null },
  db?: Db,
) {
  return withStore(
    storeId,
    async (tx) => {
      const [c] = await tx
        .select()
        .from(conversations)
        .where(
          sql`${conversations.state}->>'lastOrderId' = ${order.id} or (${order.cartId}::uuid is not null and ${conversations.cartId} = ${order.cartId}::uuid)`,
        )
        .limit(1);
      return c ?? null;
    },
    db,
  );
}

export const isChatJob = (type: string) => type.startsWith("chat_");

export async function handleChatJob(job: Job, db?: Db) {
  const p = (job.payload ?? {}) as Record<string, string>;

  if (job.type === "chat_reply") {
    // Several quick messages → answer once, from the latest one (it sees the whole history).
    const [latest] = await withStore(
      job.storeId,
      (tx) =>
        tx
          .select({ id: chatMessages.id })
          .from(chatMessages)
          .where(
            and(
              eq(chatMessages.conversationId, p.conversationId),
              eq(chatMessages.direction, "in"),
            ),
          )
          .orderBy(desc(chatMessages.createdAt), desc(chatMessages.id))
          .limit(1),
      db,
    );
    if (latest && latest.id !== p.messageId) return;
    // Voice notes → text first, so the rules and the agent read them like typed messages.
    await transcribePending(job.storeId, p.conversationId, db);
    // Rules first (0 tokens, server data only); the AI agent only when no rule answers (ADR 0025).
    const ruled = await routeInbound(job.storeId, p.conversationId, db);
    if (ruled) {
      await sendToConversation(
        job.storeId,
        p.conversationId,
        ruled.reply,
        {
          author: "bot",
          category: "service",
          tag: { resolvedBy: "rule", department: ruled.department },
        },
        db,
      );
      return;
    }
    const r = await runAgentTurn(job.storeId, p.conversationId, {
      db,
      ...(modelOverride !== undefined ? { model: modelOverride } : {}),
    });
    if (r.kind === "skip") return;
    const handedOff =
      r.kind === "handoff" || (r.kind === "reply" && r.handedOff);
    const trigger = await latestInboundText(job.storeId, p.conversationId, db);
    await sendToConversation(
      job.storeId,
      p.conversationId,
      r.text,
      {
        author: "bot",
        category: "service",
        requestPhone: r.kind === "reply" && r.requestPhone,
        tag: {
          resolvedBy: handedOff ? "human" : "ai",
          department: handedOff ? "human" : "ai",
          inputTokens: r.usage.input,
          outputTokens: r.usage.output,
          triggerSnippet: trigger ? scrubSnippet(trigger) : null,
        },
      },
      db,
    );
    return;
  }

  if (job.type === "chat_order_paid" || job.type === "chat_order_status") {
    const order = await getOrder(job.storeId, p.orderId, db);
    if (!order) return;
    const conv = await conversationForOrder(job.storeId, order, db);
    if (!conv) return;
    const text =
      job.type === "chat_order_paid"
        ? `תודה! התשלום התקבל ✅\nהזמנה #${order.number} · סה״כ ${formatAgorot(order.totalAgorot)}\n${order.shippingMethod === "pickup" ? "נעדכן כאן כשההזמנה מוכנה לאיסוף." : "נעדכן כאן כשההזמנה יוצאת למשלוח."}`
        : `${STATUS_TEXT[orderStatusSchema.parse(p.status)] ?? "ההזמנה עודכנה"} (הזמנה #${order.number})`;
    await sendToConversation(
      job.storeId,
      conv.id,
      text,
      { author: "system", category: "utility" },
      db,
    );
    return;
  }

  if (job.type === "chat_handoff_notify") {
    const [s] = await withStore(
      job.storeId,
      (tx) => tx.select({ name: stores.name }).from(stores),
      db,
    );
    const link = `${appOrigin()}/stores/${job.storeId}/inbox/${p.conversationId}`;
    const mail = getEmailProvider();
    for (const to of await storeManagerEmails(job.storeId, db))
      await mail.send({
        to,
        subject: `לקוח מחכה לתשובה בצ'אט · ${s?.name ?? ""}`,
        text: `שיחה הועברה לטיפול אנושי. סיבה: ${p.reason ?? ""}\n${link}`,
        html: `<div dir="rtl" style="font-family:Arial,sans-serif"><p>שיחה הועברה לטיפול אנושי.</p><p>סיבה: ${String(p.reason ?? "").replace(/[<>&]/g, "")}</p><p><a href="${link}">לפתיחת השיחה</a></p></div>`,
      });
    return;
  }
  throw new Error(`unknown chat job ${job.type}`);
}
