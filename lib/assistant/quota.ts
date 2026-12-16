import { z } from "zod";

/**
 * The assistant runs on "fuel" (ADR 0033): a shekel balance that drains by the tokens each answer
 * actually used. Each plan includes some fuel every month; the owner tops up on demand (pay-as-you-go).
 * Prices are platform settings (agorot per million tokens, VAT included), editable by platform admins.
 */
export type Plan = "basic" | "pro" | "growth";

const agorot = z.number().int().min(0).max(100_000_000);
export const fuelConfigSchema = z.object({
  rates: z.object({
    inputPerM: agorot,
    cacheWritePerM: agorot,
    cacheReadPerM: agorot,
    outputPerM: agorot,
  }),
  monthly: z.object({ basic: agorot, pro: agorot, growth: agorot }),
  packages: z.array(z.number().int().min(500).max(10_000_000)).min(1).max(6),
  /** A new answer starts only with at least this much fuel left (an answer may overdraw slightly). */
  minToStart: z.number().int().min(0).max(100_000),
});
export type FuelConfig = z.infer<typeof fuelConfigSchema>;

/**
 * Defaults: about 2× the model's list price (Opus 5.5: $4 / $20 per 1M input / output tokens,
 * cache reads $0.20, cache writes $5) at ~₪3.7 per $, VAT included.
 */
export const DEFAULT_FUEL: FuelConfig = {
  rates: {
    inputPerM: 3000,
    cacheWritePerM: 3750,
    cacheReadPerM: 150,
    outputPerM: 15000,
  },
  monthly: { basic: 0, pro: 2000, growth: 8000 },
  packages: [5000, 10000, 25000],
  minToStart: 50,
};

export function readFuelConfig(raw: unknown): FuelConfig {
  const r = fuelConfigSchema.safeParse(raw);
  return r.success ? r.data : DEFAULT_FUEL;
}

export type TokenBreakdown = {
  input: number;
  cacheWrite: number;
  cacheRead: number;
  output: number;
};

/** Agorot for one answer, rounded up. Pure. */
export function fuelCost(t: TokenBreakdown, rates: FuelConfig["rates"]) {
  const micro =
    t.input * rates.inputPerM +
    t.cacheWrite * rates.cacheWritePerM +
    t.cacheRead * rates.cacheReadPerM +
    t.output * rates.outputPerM;
  return Math.ceil(micro / 1_000_000);
}

/** The plan's monthly fuel first, then the wallet. Pure. */
export function splitCharge(cost: number, includedLeft: number) {
  const included = Math.min(cost, Math.max(0, includedLeft));
  return { included, wallet: cost - included };
}

const settingsSchema = z.object({
  monthlyFuelAgorot: agorot.nullable().optional(),
});
export type AssistantSettings = z.infer<typeof settingsSchema>;

export function readAssistantSettings(settings: unknown): AssistantSettings {
  const raw = (settings as { assistant?: unknown } | null)?.assistant;
  const r = settingsSchema.safeParse(raw ?? {});
  return r.success ? r.data : {};
}

/** Monthly included fuel (agorot): the store's override, else the plan's. */
export function monthlyIncluded(
  plan: Plan,
  settings: unknown,
  cfg: FuelConfig,
): number {
  const o = readAssistantSettings(settings).monthlyFuelAgorot;
  return o === null || o === undefined ? cfg.monthly[plan] : o;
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
