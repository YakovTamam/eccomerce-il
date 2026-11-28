import { describe, expect, it } from "vitest";
import {
  applyPriceRule,
  describeRule,
  priceRuleSchema,
  roundPrice,
} from "@/lib/catalog/price-rules";

const rule = (r: object) => priceRuleSchema.parse(r);
const p = (price: number, compareAt: number | null = null) => ({
  priceAgorot: price,
  compareAtAgorot: compareAt,
});

describe("price rules (integer agorot)", () => {
  it("percent: 15% off ₪35 = ₪29.75; rounding to .90 and whole shekels", () => {
    expect(
      applyPriceRule(p(3500), rule({ kind: "percent", value: -15 })),
    ).toEqual(p(2975));
    expect(
      applyPriceRule(
        p(3500),
        rule({ kind: "percent", value: -15, rounding: "90" }),
      ),
    ).toEqual(p(2990));
    expect(
      applyPriceRule(
        p(3500),
        rule({ kind: "percent", value: -15, rounding: "whole" }),
      ),
    ).toEqual(p(3000));
    // never floats: 1/3 of an agora rounds half away from zero
    expect(
      applyPriceRule(p(1999), rule({ kind: "percent", value: 10 })),
    ).toEqual(p(2199));
  });

  it("roundPrice .90 picks the nearest X.90 and never goes below ₪0.90", () => {
    expect(roundPrice(3510, "90")).toBe(3490);
    expect(roundPrice(3560, "90")).toBe(3590);
    expect(roundPrice(30, "90")).toBe(90);
    expect(roundPrice(40, "whole")).toBe(100);
  });

  it("as_sale keeps the old price struck through, and keeps the ORIGINAL price when a sale is running", () => {
    const sale = rule({ kind: "percent", value: -20, as_sale: true });
    expect(applyPriceRule(p(5000), sale)).toEqual(p(4000, 5000));
    expect(applyPriceRule(p(4000, 5000), sale)).toEqual(p(3200, 5000));
  });

  it("end_sale returns to the compare-at price; no-op when there is no sale", () => {
    const end = rule({ kind: "end_sale" });
    expect(applyPriceRule(p(4000, 5000), end)).toEqual(p(5000));
    expect(applyPriceRule(p(4000), end)).toBeNull();
  });

  it("amount and set; compare-at that would fall below the price is cleared; never negative", () => {
    expect(
      applyPriceRule(p(5000, 5500), rule({ kind: "amount", value: 1000 })),
    ).toEqual(p(6000));
    expect(
      applyPriceRule(p(500), rule({ kind: "amount", value: -1000 })),
    ).toEqual(p(0));
    expect(
      applyPriceRule(p(5000), rule({ kind: "set", value: 5000 })),
    ).toBeNull();
    expect(applyPriceRule(p(5000), rule({ kind: "set", value: 4500 }))).toEqual(
      p(4500),
    );
  });

  it("rejects nonsense rules", () => {
    expect(() => rule({ kind: "percent", value: -95 })).toThrow();
    expect(() => rule({ kind: "percent", value: 0 })).toThrow();
    expect(() => rule({ kind: "amount", value: 0 })).toThrow();
    expect(() => rule({ kind: "set", value: -1 })).toThrow();
    expect(() => rule({ kind: "percent", value: 1.5 })).toThrow();
  });

  it("describes the rule in Hebrew", () => {
    expect(
      describeRule(
        rule({ kind: "percent", value: -15, as_sale: true, rounding: "90" }),
      ),
    ).toBe("-15%, המחיר הקודם יוצג כמחיר לפני הנחה, עיגול ל-₪X.90");
  });
});
