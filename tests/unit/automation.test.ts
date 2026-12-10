import { describe, expect, it } from "vitest";
import { readShipping } from "@/lib/shipping/settings";
import { matchRule, scrubSnippet, type RuleContext } from "@/lib/chat/router";
import {
  dayRange,
  estimateCostAgorot,
  aiCostRates,
  summarize,
  type TagRow,
} from "@/lib/chat/automation-stats";
import { pieArcs, splitPercents } from "@/components/charts/automation";

const ctx = (over: Partial<RuleContext> = {}): RuleContext => ({
  hours: "א׳–ה׳ 9:00–18:00",
  policies: "החזרה תוך 14 יום בצירוף קבלה.",
  shipping: readShipping({
    shipping: { pickupAddress: "הרצל 1, תל אביב" },
  }),
  ...over,
});

describe("rule-first router", () => {
  it("hands off when the customer asks for a person", () => {
    const out = matchRule("אפשר לדבר עם נציג?", ctx());
    expect(out?.ruleId).toBe("human_request");
    expect(out?.department).toBe("human");
    expect(out?.handoffReason).toBeTruthy();
  });

  it("answers hours from store data only", () => {
    const out = matchRule("מה שעות הפתיחה?", ctx());
    expect(out?.ruleId).toBe("info");
    expect(out?.reply).toContain("9:00–18:00");
  });

  it("falls through when the store has no data for the topic", () => {
    expect(matchRule("מה שעות הפתיחה?", ctx({ hours: "" }))).toBeNull();
    expect(matchRule("מה מדיניות ההחזרות?", ctx({ policies: "" }))).toBeNull();
  });

  it("does not answer partially: one unknown topic → AI", () => {
    expect(
      matchRule("מה השעות ומה עם החזרות?", ctx({ policies: "" })),
    ).toBeNull();
  });

  it("answers shipping with server prices and the pickup address", () => {
    const out = matchRule("כמה עולה משלוח?", ctx());
    expect(out?.reply).toContain("₪30");
    expect(out?.reply).toContain("הרצל 1");
  });

  it("leaves order intent and unknown questions to the AI agent", () => {
    expect(matchRule("רוצה להזמין עוגה עם משלוח", ctx())).toBeNull();
    expect(matchRule("יש לכם עוגת גבינה?", ctx())).toBeNull();
    expect(matchRule("שלום", ctx())).toBeNull();
  });

  it("ignores long messages for info rules", () => {
    const long = `${"בדיוק רציתי לשאול משהו קטן על המוצרים שלכם ".repeat(3)} שעות?`;
    expect(matchRule(long, ctx())).toBeNull();
  });

  it("scrubs snippets of digits, e-mails and links", () => {
    const s = scrubSnippet(
      "הטלפון שלי 0501234567 והמייל a@b.co ראו https://x.y/z",
    );
    expect(s).not.toMatch(/[0-9]/);
    expect(s).not.toContain("@");
    expect(s).not.toContain("https");
    expect(scrubSnippet("א".repeat(200)).length).toBe(80);
  });
});

describe("automation stats aggregation", () => {
  const days = ["2026-12-08", "2026-12-09", "2026-12-10"];
  const rows: TagRow[] = [
    {
      day: "2026-12-08",
      resolvedBy: "rule",
      department: "info",
      n: 3,
      inputTokens: 0,
      outputTokens: 0,
    },
    {
      day: "2026-12-09",
      resolvedBy: "ai",
      department: "ai",
      n: 4,
      inputTokens: 2_000_000,
      outputTokens: 100_000,
    },
    {
      day: "2026-12-10",
      resolvedBy: "human",
      department: "human",
      n: 2,
      inputTokens: 0,
      outputTokens: 0,
    },
    {
      day: "2026-12-10",
      resolvedBy: "rule",
      department: "human",
      n: 1,
      inputTokens: 0,
      outputTokens: 0,
    },
    {
      day: "2025-01-01",
      resolvedBy: "ai",
      department: null,
      n: 1,
      inputTokens: 0,
      outputTokens: 0,
    },
  ];
  const rates = { inputPerMTok: 1000, outputPerMTok: 5000 };

  it("totals, automated share, series and departments", () => {
    const s = summarize(rows, days, rates);
    expect(s.totals).toEqual({ rule: 4, ai: 5, human: 2 });
    expect(s.total).toBe(11);
    expect(s.automatedPct).toBe(82);
    expect(s.days.map((d) => d.split)).toEqual([
      { rule: 3, ai: 0, human: 0 },
      { rule: 0, ai: 4, human: 0 },
      { rule: 1, ai: 0, human: 2 },
    ]);
    expect(s.departments[0]).toEqual({
      department: "ai",
      split: { rule: 0, ai: 4, human: 0 },
      total: 4,
    });
    expect(s.departments.find((d) => d.department === "other")?.total).toBe(1);
    expect(s.tokens).toEqual({
      input: 2_000_000,
      output: 100_000,
      costAgorot: 2500,
    });
  });

  it("is all zeros on no data", () => {
    const s = summarize([], days, rates);
    expect(s.total).toBe(0);
    expect(s.automatedPct).toBe(0);
    expect(s.days).toHaveLength(3);
    expect(s.departments).toEqual([]);
  });

  it("cost rates are integers and env-overridable", () => {
    expect(
      aiCostRates({
        AI_COST_INPUT_AGOROT_PER_MTOK: "500",
        AI_COST_OUTPUT_AGOROT_PER_MTOK: "x",
      }).inputPerMTok,
    ).toBe(500);
    expect(Number.isInteger(aiCostRates({}).outputPerMTok)).toBe(true);
    expect(estimateCostAgorot(0, 0)).toBe(0);
  });

  it("day range is N calendar days ending today (Israel)", () => {
    const r = dayRange(30, new Date("2026-12-10T23:30:00Z")); // already 11.12 in Israel
    expect(r).toHaveLength(30);
    expect(r.at(-1)).toBe("2026-12-11");
    expect(r[0]).toBe("2026-11-12");
  });
});

describe("pie math", () => {
  it("percentages always sum to 100", () => {
    for (const v of [
      { rule: 1, ai: 1, human: 1 },
      { rule: 2, ai: 5, human: 0 },
      { rule: 997, ai: 2, human: 1 },
      { rule: 0, ai: 0, human: 7 },
    ]) {
      const p = splitPercents(v);
      expect(p.rule + p.ai + p.human).toBe(100);
    }
  });

  it("zero data → zeros and no arcs", () => {
    expect(splitPercents({ rule: 0, ai: 0, human: 0 })).toEqual({
      rule: 0,
      ai: 0,
      human: 0,
    });
    expect(pieArcs({ rule: 0, ai: 0, human: 0 })).toEqual([]);
  });

  it("arcs cover the full circle and skip empty slices", () => {
    const arcs = pieArcs({ rule: 1, ai: 0, human: 3 });
    expect(arcs.map((a) => a.key)).toEqual(["rule", "human"]);
    expect(arcs[0].from).toBe(0);
    expect(arcs.at(-1)!.to).toBeCloseTo(1);
  });
});
