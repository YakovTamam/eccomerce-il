"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireStoreAccess } from "@/lib/auth/access";
import {
  askFromDashboard,
  createLinkCode,
  decideDrafts,
  unlinkChannel,
} from "@/lib/assistant/service";
import { canUseAssistant } from "@/lib/assistant/quota";
import { rateLimit } from "@/lib/ratelimit";
import { FuelError, startTopup } from "@/lib/assistant/fuel";

export type AssistantState = {
  error?: string;
  ok?: string;
  code?: { channel: "whatsapp" | "telegram"; value: string; until: string };
};

const sid = (fd: FormData) => String(fd.get("storeId") ?? "");
const channel = z.enum(["whatsapp", "telegram"]);

async function access(storeId: string) {
  const a = await requireStoreAccess(storeId);
  return canUseAssistant(a.role) ? a : null;
}
const page = (storeId: string) => `/stores/${storeId}/assistant`;

export async function askAssistantAction(
  _p: AssistantState,
  fd: FormData,
): Promise<AssistantState> {
  const storeId = sid(fd);
  const a = await access(storeId);
  if (!a) return { error: "העוזר זמין לבעלים ולמנהלים של החנות." };
  const text = z.string().trim().min(1).max(4000).safeParse(fd.get("text"));
  if (!text.success) return { error: "כתבו הודעה (עד 4,000 תווים)." };
  if (!(await rateLimit(`assistant:${a.user.id}:ask`, 10, 60)))
    return { error: "יותר מדי הודעות בדקה. נסו שוב בעוד רגע." };
  await askFromDashboard(storeId, a.user.id, text.data);
  revalidatePath(page(storeId));
  return { ok: "sent" };
}

export async function decideAssistantDraftsAction(fd: FormData) {
  const storeId = sid(fd);
  const a = await access(storeId);
  if (!a) return;
  const id = z.string().uuid().safeParse(fd.get("messageId"));
  const decision = z.enum(["approve", "reject"]).safeParse(fd.get("decision"));
  if (!id.success || !decision.success) return;
  await decideDrafts(storeId, a.user.id, id.data, decision.data);
  revalidatePath(page(storeId));
}

export async function createLinkCodeAction(
  _p: AssistantState,
  fd: FormData,
): Promise<AssistantState> {
  const storeId = sid(fd);
  const a = await access(storeId);
  const ch = channel.safeParse(fd.get("channel"));
  if (!a || !ch.success) return { error: "לא ניתן ליצור קוד." };
  const { code, expiresAt } = await createLinkCode(storeId, a.user.id, ch.data);
  return {
    code: {
      channel: ch.data,
      value: code,
      until: expiresAt.toLocaleTimeString("he-IL", {
        hour: "2-digit",
        minute: "2-digit",
        timeZone: "Asia/Jerusalem",
      }),
    },
  };
}

export async function unlinkChannelAction(fd: FormData) {
  const storeId = sid(fd);
  const a = await access(storeId);
  const ch = channel.safeParse(fd.get("channel"));
  if (!a || !ch.success) return;
  await unlinkChannel(storeId, a.user.id, ch.data);
  revalidatePath(page(storeId));
}

/** Buys a fuel package: sends the owner to the platform's hosted payment page. */
export async function startTopupAction(fd: FormData) {
  const storeId = sid(fd);
  const a = await access(storeId);
  if (!a) redirect(page(storeId));
  const amount = z.coerce.number().int().positive().safeParse(fd.get("amount"));
  if (!amount.success) redirect(`${page(storeId)}?fuel=error`);
  if (!(await rateLimit(`assistant:${a.user.id}:topup`, 10, 3600)))
    redirect(`${page(storeId)}?fuel=error`);
  let url: string;
  try {
    url = await startTopup(
      storeId,
      { id: a.user.id, email: a.user.email, name: a.user.name ?? "" },
      amount.data,
    );
  } catch (e) {
    if (!(e instanceof FuelError)) throw e;
    redirect(`${page(storeId)}?fuel=unavailable`);
  }
  redirect(url);
}
