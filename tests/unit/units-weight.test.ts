import { describe, expect, it } from "vitest";
import { kgToGrams, parseUnit, unitPer } from "@/lib/catalog/units";
import { computeTotals } from "@/lib/cart/pricing";
import {
  describeWeightTiers,
  shippingSettingsSchema,
} from "@/lib/shipping/settings";
import { formatAgorot } from "@/lib/catalog/money";
import { guessMapping } from "@/lib/catalog/import/columns";
import { normalizeRows } from "@/lib/catalog/import/normalize";

describe("sale units and weights", () => {
  it("parses units and kilograms", () => {
    expect(parseUnit("מ״ר")).toBe("m2");
    expect(parseUnit('מ"ר')).toBe("m2");
    expect(parseUnit("SQM")).toBe("m2");
    expect(parseUnit("שק")).toBe("bag");
    expect(parseUnit("יח'")).toBe("unit");
    expect(parseUnit("חתיכה")).toBeNull();
    expect(unitPer("bag")).toBe("לשק");
    expect(unitPer("unit")).toBe("");
    expect(kgToGrams("25")).toBe(25_000);
    expect(kgToGrams("2,5")).toBe(2_500);
    expect(kgToGrams(0.75)).toBe(750);
    expect(kgToGrams("1.2345")).toBe(1_234);
    expect(kgToGrams("abc")).toBeNull();
  });
});

describe("shipping by weight", () => {
  const ship = shippingSettingsSchema.parse({
    flatRateAgorot: 3000,
    freeOverAgorot: 50_000,
    weightTiers: [
      { maxGrams: 500_000, priceAgorot: 25_000 },
      { maxGrams: 30_000, priceAgorot: 4_900 },
    ],
  });
  const totals = (qty: number, weightGrams: number | null, price = 3290) =>
    computeTotals({
      lines: [{ variantId: "v", unitPriceAgorot: price, qty, weightGrams }],
      shippingMethod: "delivery",
      shipping: ship,
      discount: null,
    });

  it("charges by the first tier that fits, sorted", () => {
    expect(ship.weightTiers.map((t) => t.maxGrams)).toEqual([30_000, 500_000]);
    expect(totals(1, 25_000)).toMatchObject({
      weightGrams: 25_000,
      shippingAgorot: 4_900,
      deliveryBlocked: false,
    });
    expect(totals(4, 25_000)).toMatchObject({
      weightGrams: 100_000,
      shippingAgorot: 25_000,
    });
    expect(describeWeightTiers(ship, formatAgorot)).toBe(
      "עד 30 ק״ג: ₪49.00 · עד 500 ק״ג: ₪250.00",
    );
  });

  it("blocks delivery above the last tier, even over the free-shipping amount", () => {
    const t = totals(30, 25_000);
    expect(t).toMatchObject({
      weightGrams: 750_000,
      deliveryBlocked: true,
      shippingAgorot: 0,
      freeShipping: false,
    });
    expect(t.totalAgorot).toBe(30 * 3290);
  });

  it("unknown weights count as 0; pickup is never blocked; no tiers = flat rate", () => {
    expect(totals(2, null)).toMatchObject({ shippingAgorot: 4_900 });
    expect(
      computeTotals({
        lines: [
          {
            variantId: "v",
            unitPriceAgorot: 100,
            qty: 999,
            weightGrams: 100_000,
          },
        ],
        shippingMethod: "pickup",
        shipping: ship,
        discount: null,
      }),
    ).toMatchObject({ deliveryBlocked: false, shippingAgorot: 0 });
    expect(
      computeTotals({
        lines: [
          {
            variantId: "v",
            unitPriceAgorot: 100,
            qty: 1,
            weightGrams: 999_999,
          },
        ],
        shippingMethod: "delivery",
        shipping: shippingSettingsSchema.parse({}),
        discount: null,
      }),
    ).toMatchObject({ shippingAgorot: 3000, deliveryBlocked: false });
  });
});

describe("import: unit and weight columns", () => {
  it("detects and parses them (Shopify grams too)", () => {
    const h = ["מק״ט", "שם מוצר", "מחיר", "יחידת מידה", "משקל (ק״ג)"];
    const m = guessMapping(h);
    expect(m).toMatchObject({ sku: 0, title: 1, price: 2, unit: 3, weight: 4 });
    const r = normalizeRows(
      [
        h,
        ["T-1", "אריח 60x60", "89.90", "מ״ר", "22.5"],
        ["T-2", "בלוק", "5", "משהו", "1"],
      ],
      m,
    );
    expect(r.groups[0]).toMatchObject({ unit: "m2" });
    expect(r.groups[0].variants[0].weightGrams).toBe(22_500);
    expect(r.errors).toEqual([
      { row: 3, message: 'יחידת מכירה לא מוכרת: "משהו"' },
    ]);
    const s = ["Variant SKU", "Title", "Variant Price", "Variant Grams"];
    const r2 = normalizeRows([s, ["A", "x", "1", "1500"]], guessMapping(s));
    expect(r2.groups[0].variants[0].weightGrams).toBe(1500);
  });
});
