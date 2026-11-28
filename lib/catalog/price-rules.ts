import { z } from "zod";

/**
 * Bulk price rules, computed in integer agorot only.
 * - percent:  price × (100 + value) / 100   (value -90..+500, e.g. -15 = 15% off)
 * - amount:   price + value agorot           (may be negative)
 * - set:      price = value agorot
 * - end_sale: price = compare-at price, compare-at cleared (undoes a sale)
 * `as_sale` keeps the old price as the struck-through compare-at price (only when the price goes down).
 * Rounding happens after the rule: "none", "whole" (₪X.00) or "90" (₪X.90, the Israeli retail habit).
 */
export const priceRuleSchema = z
  .object({
    kind: z.enum(["percent", "amount", "set", "end_sale"]),
    value: z.number().int().default(0),
    as_sale: z.boolean().default(false),
    rounding: z.enum(["none", "whole", "90"]).default("none"),
  })
  .superRefine((r, ctx) => {
    if (
      r.kind === "percent" &&
      (r.value < -90 || r.value > 500 || r.value === 0)
    )
      ctx.addIssue({
        code: "custom",
        path: ["value"],
        message: "אחוז בין -90 ל-500 (ולא 0)",
      });
    if (
      r.kind === "amount" &&
      (r.value === 0 || Math.abs(r.value) > 10_000_000)
    )
      ctx.addIssue({
        code: "custom",
        path: ["value"],
        message: "סכום לא תקין",
      });
    if (r.kind === "set" && (r.value < 0 || r.value > 100_000_000))
      ctx.addIssue({
        code: "custom",
        path: ["value"],
        message: "מחיר לא תקין",
      });
  });
export type PriceRule = z.infer<typeof priceRuleSchema>;

type Prices = { priceAgorot: number; compareAtAgorot: number | null };

/** Round half away from zero, integer math. */
const divRound = (n: number, d: number) =>
  n >= 0
    ? Math.floor((2 * n + d) / (2 * d))
    : -Math.floor((2 * -n + d) / (2 * d));

export function roundPrice(agorot: number, mode: PriceRule["rounding"]) {
  if (mode === "none" || agorot <= 0) return agorot;
  if (mode === "whole") return Math.max(100, divRound(agorot, 100) * 100);
  // "90": nearest ₪X.90 (never below ₪0.90)
  const candidate = Math.floor(agorot / 100) * 100 + 90;
  const lower = candidate - 100;
  const best =
    lower >= 90 && agorot - lower < candidate - agorot ? lower : candidate;
  return Math.max(90, best);
}

/** New prices for one variant, or null when the rule does not change it. */
export function applyPriceRule(cur: Prices, rule: PriceRule): Prices | null {
  if (rule.kind === "end_sale") {
    if (cur.compareAtAgorot === null) return null;
    return { priceAgorot: cur.compareAtAgorot, compareAtAgorot: null };
  }
  let next =
    rule.kind === "percent"
      ? divRound(cur.priceAgorot * (100 + rule.value), 100)
      : rule.kind === "amount"
        ? cur.priceAgorot + rule.value
        : rule.value;
  next = roundPrice(Math.max(0, next), rule.rounding);
  if (next > 100_000_000) next = 100_000_000;

  let compareAt = cur.compareAtAgorot;
  if (rule.as_sale && next < cur.priceAgorot) {
    // keep the original (pre-sale) price when a sale is already running
    compareAt = Math.max(cur.priceAgorot, cur.compareAtAgorot ?? 0);
  }
  if (compareAt !== null && compareAt <= next) compareAt = null; // must stay above the price
  if (next === cur.priceAgorot && compareAt === cur.compareAtAgorot)
    return null;
  return { priceAgorot: next, compareAtAgorot: compareAt };
}

export function describeRule(r: PriceRule) {
  const sign = (n: number) => (n > 0 ? `+${n}` : `${n}`);
  const base =
    r.kind === "percent"
      ? `${sign(r.value)}%`
      : r.kind === "amount"
        ? `${r.value > 0 ? "+" : "-"}₪${(Math.abs(r.value) / 100).toFixed(2)}`
        : r.kind === "set"
          ? `מחיר קבוע ₪${(r.value / 100).toFixed(2)}`
          : "סיום מבצע (חזרה למחיר המקורי)";
  const extras = [
    r.as_sale && r.kind !== "end_sale"
      ? "המחיר הקודם יוצג כמחיר לפני הנחה"
      : "",
    r.rounding === "90"
      ? "עיגול ל-₪X.90"
      : r.rounding === "whole"
        ? "עיגול לשקל שלם"
        : "",
  ].filter(Boolean);
  return [base, ...extras].join(", ");
}
