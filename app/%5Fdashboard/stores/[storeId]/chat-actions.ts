"use server";

import { log } from "@/lib/log";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireStoreAccess } from "@/lib/auth/access";
import { audit } from "@/lib/audit/log";
import { stores } from "@/lib/db/schema";
import { withStore } from "@/lib/db/with-store";
import { invalidateStore } from "@/lib/storefront/revalidate";
import { aiSettingsSchema } from "@/lib/chat/settings";
import {
  getConversation,
  sendToConversation,
  updateConversation,
} from "@/lib/chat/service";
import {
  connectTelegram,
  disconnectTelegram,
  TelegramError,
} from "@/lib/chat/telegram";

export type ChatState = { error?: string; ok?: string };
const uuid = z.string().uuid();

/** A person from the business answers; the AI stops answering this conversation. */
export async function sendHumanReplyAction(
  _p: ChatState,
  fd: FormData,
): Promise<ChatState> {
  const storeId = String(fd.get("storeId") ?? "");
  await requireStoreAccess(storeId);
  const id = uuid.safeParse(fd.get("conversationId"));
  const text = z
    .string()
    .trim()
    .min(1, "ההודעה ריקה")
    .max(4000)
    .safeParse(fd.get("text") ?? "");
  if (!id.success) return { error: "שיחה לא תקינה" };
  if (!text.success) return { error: text.error.issues[0].message };
  const conv = await getConversation(storeId, id.data);
  if (!conv) return { error: "השיחה לא נמצאה" };
  if (conv.mode !== "human")
    await updateConversation(storeId, conv.id, {
      mode: "human",
      handoffReason: "נציג ענה",
    });
  const m = await sendToConversation(storeId, conv.id, text.data, {
    author: "agent",
    tag: { resolvedBy: "human", department: "human" },
  });
  revalidatePath(`/stores/${storeId}/inbox/${conv.id}`);
  if (m.status === "skipped")
    return {
      error:
        "לא נשלח: עברו יותר מ-24 שעות מההודעה האחרונה של הלקוח בוואטסאפ (נדרשת תבנית מאושרת)",
    };
  if (m.status === "failed") return { error: "השליחה נכשלה. נסו שוב." };
  return { ok: "נשלח" };
}

export async function setConversationModeAction(fd: FormData) {
  const storeId = String(fd.get("storeId") ?? "");
  const { user } = await requireStoreAccess(storeId);
  const id = uuid.parse(fd.get("conversationId"));
  const mode = z.enum(["bot", "human"]).parse(fd.get("mode"));
  await withStore(storeId, async (tx) => {
    await updateConversation(storeId, id, {
      mode,
      handoffReason: mode === "human" ? "הועבר ידנית" : null,
    });
    await audit(
      tx,
      storeId,
      { type: "user", id: user.id },
      {
        action: "chat.mode_change",
        entity: "conversation",
        entityId: id,
        after: { mode },
      },
    );
  });
  revalidatePath(`/stores/${storeId}/inbox/${id}`);
}

export async function connectTelegramAction(
  _p: ChatState,
  fd: FormData,
): Promise<ChatState> {
  const storeId = String(fd.get("storeId") ?? "");
  const { user } = await requireStoreAccess(storeId);
  try {
    const r = await connectTelegram(
      storeId,
      String(fd.get("token") ?? ""),
      user.id,
    );
    revalidatePath(`/stores/${storeId}/channels`);
    invalidateStore(storeId); // the privacy page lists the chat channels
    return { ok: `הבוט @${r.username} מחובר` };
  } catch (e) {
    if (e instanceof z.ZodError) return { error: e.issues[0].message };
    if (e instanceof TelegramError)
      return { error: `טלגרם דחה את הטוקן: ${e.message}` };
    if (e instanceof Error && /duplicate|unique/i.test(e.message))
      return { error: "הבוט הזה כבר מחובר לחנות אחרת" };
    if (e instanceof Error && /ENCRYPTION_KEY/.test(e.message))
      return { error: "חסר מפתח הצפנה בשרת (ENCRYPTION_KEY)" };
    log.error("telegram.connect_failed", e, { storeId });
    return { error: "החיבור נכשל. נסו שוב." };
  }
}

export async function disconnectTelegramAction(fd: FormData) {
  const storeId = String(fd.get("storeId") ?? "");
  const { user } = await requireStoreAccess(storeId);
  await disconnectTelegram(storeId, user.id);
  invalidateStore(storeId);
  revalidatePath(`/stores/${storeId}/channels`);
}

export async function saveAiSettingsAction(
  _p: ChatState,
  fd: FormData,
): Promise<ChatState> {
  const storeId = String(fd.get("storeId") ?? "");
  const { user } = await requireStoreAccess(storeId);
  const p = aiSettingsSchema.safeParse({
    tone: fd.get("tone") ?? "",
    hours: fd.get("hours") ?? "",
    policies: fd.get("policies") ?? "",
    voiceNotes: fd.get("voiceNotes") === "on",
  });
  if (!p.success) return { error: p.error.issues[0].message };
  await withStore(storeId, async (tx) => {
    const [s] = await tx
      .select({ settings: stores.settings })
      .from(stores)
      .where(eq(stores.id, storeId));
    await tx
      .update(stores)
      .set({
        settings: {
          ...((s?.settings as Record<string, unknown>) ?? {}),
          ai: p.data,
        },
      })
      .where(eq(stores.id, storeId));
    await audit(
      tx,
      storeId,
      { type: "user", id: user.id },
      {
        action: "ai.settings_update",
        entity: "store",
        entityId: storeId,
        after: p.data,
      },
    );
  });
  revalidatePath(`/stores/${storeId}/channels`);
  return { ok: "נשמר" };
}
