import { and, desc, eq } from "drizzle-orm";
import { formatAgorot } from "@/lib/catalog/money";
import type { Db } from "@/lib/db/client";
import { chatMessages, stores, type ChatDepartment } from "@/lib/db/schema";
import { withStore } from "@/lib/db/with-store";
import {
  describeWeightTiers,
  readShipping,
  type ShippingSettings,
} from "@/lib/shipping/settings";
import { handoff } from "./agent-tools";
import { readAiSettings } from "./settings";
import { getConversation } from "./service";

/**
 * Rule-first chat router (ADR 0025). Every customer message is tried against a short list of rules
 * BEFORE the AI agent: a rule costs 0 tokens and only reads the store's own server data, so it can
 * never invent a product or a price. No match → the AI agent answers, as before.
 *
 * Rules must be conservative: when in doubt, return null and let the agent (or a person) handle it.
 */

/** Server data a rule may read. Built once per message from the store row. */
export type RuleContext = {
  hours: string;
  policies: string;
  shipping: ShippingSettings;
};

export type RuleOutcome = {
  ruleId: string;
  department: ChatDepartment;
  reply: string;
  /** Pass the conversation to a person (mode=human + notify the business). */
  handoffReason?: string;
};

export type ChatRule = {
  id: string;
  department: ChatDepartment;
  /** Returns the reply, or null to fall through to the next rule / the AI agent. */
  run: (text: string, ctx: RuleContext) => RuleOutcome | null;
};

const norm = (s: string) =>
  s
    .toLowerCase()
    .replace(/[֑-ׇ]/g, "") // Hebrew niqqud / cantillation
    .replace(/[?!.,;:"'״׳()\-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const has = (text: string, words: RegExp) => words.test(` ${norm(text)} `);

/** Whole-word match that also allows Hebrew one/two-letter prefixes (ה, ב, ל, מ, ו, ש, כ): "המשלוח", "ובמשלוח". */
const kw = (...words: string[]) =>
  new RegExp(` (?:[ובהלמשכ]{0,2})(?:${words.join("|")}) `);

/** Order/shopping intent: such messages go to the agent even if they mention shipping or hours. */
const ORDER_INTENT = kw(
  "רוצה",
  "רוצים",
  "להזמין",
  "אזמין",
  "הזמנה",
  "תזמין",
  "לקנות",
  "אקנה",
  "תוסיף",
  "להוסיף",
  "עגלה",
  "תשלח לי",
  "אפשר לקבל",
);
const MAX_INFO_LEN = 80;

const HUMAN = kw(
  "נציג",
  "נציגה",
  "נציגים",
  "בן אדם",
  "בנאדם",
  "אדם אמיתי",
  "מישהו אמיתי",
  "לדבר עם מישהו",
  "human",
  "agent",
  "representative",
  "operator",
);
const HOURS = kw(
  "שעות",
  "שעות פתיחה",
  "מתי פתוח",
  "מתי פתוחים",
  "פתוחים",
  "פתוח היום",
  "סוגרים",
  "נסגרים",
  "hours",
);
const ADDRESS = kw("כתובת", "איפה אתם", "איפה החנות", "איפה נמצאים", "address");
const SHIPPING = kw(
  "משלוח",
  "משלוחים",
  "שליח",
  "שילוח",
  "איסוף",
  "shipping",
  "delivery",
  "pickup",
);
const RETURNS = kw(
  "החזרה",
  "החזרות",
  "להחזיר",
  "החלפה",
  "להחליף",
  "ביטול",
  "לבטל",
  "זיכוי",
  "החזר",
  "return",
  "returns",
  "refund",
  "exchange",
);

export function describeFulfillment(ship: ShippingSettings): string | null {
  const parts: string[] = [];
  if (ship.pickupEnabled)
    parts.push(
      `איסוף עצמי${ship.pickupAddress ? ` מ${ship.pickupAddress}` : ""} (ללא עלות)`,
    );
  if (ship.deliveryEnabled) {
    const price = ship.weightTiers.length
      ? `לפי משקל: ${describeWeightTiers(ship, formatAgorot)}`
      : formatAgorot(ship.flatRateAgorot);
    parts.push(
      `משלוח: ${price}${ship.freeOverAgorot !== null ? `, חינם בהזמנה מעל ${formatAgorot(ship.freeOverAgorot)}` : ""}`,
    );
  }
  return parts.length ? parts.join("\n") : null;
}

const FOLLOW_UP = "\nאפשר לשאול כאן כל דבר נוסף, או לכתוב מה תרצו להזמין 🙂";

export const RULES: ChatRule[] = [
  {
    id: "human_request",
    department: "human",
    run: (text) =>
      has(text, HUMAN) && norm(text).length <= 120
        ? {
            ruleId: "human_request",
            department: "human",
            reply:
              "בטח! העברתי את השיחה לצוות של העסק, וימשיכו איתך כאן בהקדם.",
            handoffReason: "הלקוח ביקש לדבר עם נציג",
          }
        : null,
  },
  {
    id: "info",
    department: "info",
    run: (text, ctx) => {
      const t = norm(text);
      if (t.length > MAX_INFO_LEN || has(text, ORDER_INTENT)) return null;
      const answers: string[] = [];
      let unanswered = false;
      if (has(text, HOURS)) {
        if (ctx.hours) answers.push(`שעות פתיחה: ${ctx.hours}`);
        else unanswered = true;
      }
      if (has(text, ADDRESS)) {
        if (ctx.shipping.pickupEnabled && ctx.shipping.pickupAddress)
          answers.push(`הכתובת שלנו: ${ctx.shipping.pickupAddress}`);
        else unanswered = true;
      }
      if (has(text, SHIPPING)) {
        const f = describeFulfillment(ctx.shipping);
        if (f) answers.push(f);
        else unanswered = true;
      }
      if (has(text, RETURNS)) {
        if (ctx.policies) answers.push(ctx.policies);
        else unanswered = true;
      }
      // Answer only when every topic asked about has server data; otherwise the agent handles it.
      if (!answers.length || unanswered) return null;
      return {
        ruleId: "info",
        department: "info",
        reply: answers.join("\n\n") + FOLLOW_UP,
      };
    },
  },
];

/** First rule that answers, or null (→ AI agent). Pure: no I/O. */
export function matchRule(
  text: string,
  ctx: RuleContext,
  rules: ChatRule[] = RULES,
): RuleOutcome | null {
  for (const r of rules) {
    const out = r.run(text, ctx);
    if (out) return out;
  }
  return null;
}

/** Short, scrubbed sample of a customer message for "what the rules didn't recognise" (no digits, e-mails, links). */
export function scrubSnippet(text: string, max = 80): string {
  const s = text
    .replace(/\S+@\S+/g, "…")
    .replace(/https?:\/\/\S+/g, "…")
    .replace(/[0-9٠-٩]+/g, "#")
    .replace(/\s+/g, " ")
    .trim();
  return s.length > max ? `${s.slice(0, max - 1)}…` : s;
}

/**
 * Tries the rules for the latest customer message of a conversation in bot mode.
 * On a match it performs the hand-off (if any) and returns the reply to send; otherwise null.
 */
export async function routeInbound(
  storeId: string,
  conversationId: string,
  db?: Db,
): Promise<(RuleOutcome & { text: string }) | null> {
  const conv = await getConversation(storeId, conversationId, db);
  if (!conv || conv.mode !== "bot") return null;
  const { store, last } = await withStore(
    storeId,
    async (tx) => {
      const [store] = await tx
        .select({ settings: stores.settings })
        .from(stores)
        .where(eq(stores.id, storeId));
      const [last] = await tx
        .select({ body: chatMessages.body })
        .from(chatMessages)
        .where(
          and(
            eq(chatMessages.conversationId, conversationId),
            eq(chatMessages.direction, "in"),
          ),
        )
        .orderBy(desc(chatMessages.createdAt), desc(chatMessages.id))
        .limit(1);
      return { store, last };
    },
    db,
  );
  if (!store || !last) return null;
  const ai = readAiSettings(store.settings);
  const out = matchRule(last.body, {
    hours: ai.hours,
    policies: ai.policies,
    shipping: readShipping(store.settings),
  });
  if (!out) return null;
  if (out.handoffReason)
    await handoff(storeId, conversationId, out.handoffReason, db);
  return { ...out, text: last.body };
}
