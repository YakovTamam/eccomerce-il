/** Sale units: what the price is "per". Client-safe. */
export const UNITS = {
  unit: { label: "יחידה", per: "" },
  m2: { label: "מ״ר", per: "למ״ר" },
  m: { label: "מטר", per: "למטר" },
  kg: { label: "ק״ג", per: "לק״ג" },
  liter: { label: "ליטר", per: "לליטר" },
  bag: { label: "שק", per: "לשק" },
  box: { label: "קופסה", per: "לקופסה" },
  pallet: { label: "משטח", per: "למשטח" },
  set: { label: "סט", per: "לסט" },
  pack: { label: "אריזה", per: "לאריזה" },
} as const;
export type UnitKey = keyof typeof UNITS;
export const UNIT_KEYS = Object.keys(UNITS) as [UnitKey, ...UnitKey[]];

const ALIASES: Record<string, UnitKey> = {
  יח: "unit",
  יחידה: "unit",
  unit: "unit",
  pcs: "unit",
  pc: "unit",
  ea: "unit",
  מר: "m2",
  "מ״ר": "m2",
  'מ"ר': "m2",
  "מטר מרובע": "m2",
  m2: "m2",
  sqm: "m2",
  מטר: "m",
  "מטר רץ": "m",
  מ: "m",
  m: "m",
  קג: "kg",
  "ק״ג": "kg",
  'ק"ג': "kg",
  קילו: "kg",
  kg: "kg",
  ליטר: "liter",
  ל: "liter",
  l: "liter",
  liter: "liter",
  litre: "liter",
  שק: "bag",
  bag: "bag",
  sack: "bag",
  קופסה: "box",
  קופסא: "box",
  box: "box",
  משטח: "pallet",
  pallet: "pallet",
  סט: "set",
  set: "set",
  אריזה: "pack",
  חבילה: "pack",
  pack: "pack",
  pkg: "pack",
};

/** "מ״ר" / "m2" / "שק" → unit key; unknown → null. */
export function parseUnit(v: string): UnitKey | null {
  const k = v.trim().toLowerCase().replace(/['׳.]/g, "");
  return ALIASES[k] ?? (k in UNITS ? (k as UnitKey) : null);
}

export const unitPer = (u: string) => UNITS[u as UnitKey]?.per ?? "";

/** "2.5" kg / "2,5" / 2.5 → grams (integer); invalid → null. */
export function kgToGrams(
  v: string | number | null | undefined,
): number | null {
  if (v === null || v === undefined || v === "") return null;
  const s =
    typeof v === "number"
      ? v.toFixed(3)
      : String(v)
          .replace(",", ".")
          .replace(/[^\d.]/g, "");
  const m = /^(\d{1,6})(?:\.(\d{1,3})\d*)?$/.exec(s);
  if (!m) return null;
  return Number(m[1]) * 1000 + Number((m[2] ?? "").padEnd(3, "0"));
}
