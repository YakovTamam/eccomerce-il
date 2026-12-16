import { z } from "zod";

/**
 * The in-house assistant runs on our model budget, so it is limited per plan (ADR 0032).
 * basic: not included. A platform admin can override the monthly limit per store (settings.assistant).
 */
export const ASSISTANT_PLAN_LIMITS = {
  basic: 0,
  pro: 500,
  growth: 2000,
} as const;
export type Plan = keyof typeof ASSISTANT_PLAN_LIMITS;

const settingsSchema = z.object({
  monthlyLimit: z.number().int().min(0).max(100_000).nullable().optional(),
});
export type AssistantSettings = z.infer<typeof settingsSchema>;

export function readAssistantSettings(settings: unknown): AssistantSettings {
  const raw = (settings as { assistant?: unknown } | null)?.assistant;
  const r = settingsSchema.safeParse(raw ?? {});
  return r.success ? r.data : {};
}

/** Messages per month this store may send to the assistant (0 = not available). */
export function assistantMonthlyLimit(plan: Plan, settings: unknown): number {
  const o = readAssistantSettings(settings).monthlyLimit;
  return o === null || o === undefined ? ASSISTANT_PLAN_LIMITS[plan] : o;
}

/** Owner and admin only: staff have limited access and must not change prices or pages through the AI. */
export const canUseAssistant = (role: "owner" | "admin" | "staff") =>
  role === "owner" || role === "admin";

const APPROVE = new Set([
  "אישור",
  "מאשר",
  "מאשרת",
  "אשר",
  "אשרי",
  "כן אשר",
  "approve",
]);
const REJECT = new Set(["ביטול", "בטל", "דחייה", "דחה", "לא לאשר", "reject"]);

/** A reply on WhatsApp/Telegram that approves or rejects the drafts of the last assistant message. Pure. */
export function approvalCommand(text: string): "approve" | "reject" | null {
  const t = text
    .replace(/[.!?,״"'׳]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
  if (APPROVE.has(t)) return "approve";
  if (REJECT.has(t)) return "reject";
  return null;
}

/** "קישור 123456" sent from WhatsApp/Telegram links that chat to the member who created the code. Pure. */
export function linkCodeIn(text: string): string | null {
  const m = /^\s*(?:קישור|link)\s*[:\-]?\s*(\d{6})\s*$/i.exec(text);
  return m ? m[1] : null;
}
