import { z } from "zod";
import type { Mapping } from "./columns";
import { kgToGrams, parseUnit, UNIT_KEYS } from "../units";

/**
 * Turns spreadsheet rows (+ a column mapping) into product groups. Pure and client-safe: the browser uses it
 * for the preview, and the server re-validates every group with `importGroupSchema` before writing.
 */
export type Cell = string | number | boolean | Date | null | undefined;

/** "₪1,234.50" | "1234,5" | "1.234,50" | 19.9 → agorot; invalid → null. Integer math after the boundary. */
export function parsePriceCell(v: Cell): number | null {
  if (v === null || v === undefined || v === "") return null;
  let s: string;
  if (typeof v === "number") {
    if (!Number.isFinite(v) || v < 0) return null;
    s = v.toFixed(2); // spreadsheet floats (11.6999999) → "11.70"
  } else s = String(v);
  s = s.replace(/[^\d.,-]/g, "");
  if (!s || s.startsWith("-")) return null;
  const hasDot = s.includes(".");
  const hasComma = s.includes(",");
  if (hasDot && hasComma) {
    // the later separator is the decimal one
    s =
      s.lastIndexOf(",") > s.lastIndexOf(".")
        ? s.replace(/\./g, "").replace(",", ".")
        : s.replace(/,/g, "");
  } else if (hasComma) {
    s = /^\d{1,3}(,\d{3})+$/.test(s)
      ? s.replace(/,/g, "")
      : s.replace(",", ".");
  } else if (/^\d{1,3}(\.\d{3}){2,}$/.test(s)) s = s.replace(/\./g, "");
  const m = /^(\d{1,7})(?:\.(\d{1,2}))?$/.exec(s);
  if (!m) return null;
  return Number(m[1]) * 100 + Number((m[2] ?? "").padEnd(2, "0"));
}

export function parseStockCell(v: Cell): number | null {
  if (v === null || v === undefined || v === "") return null;
  const n = typeof v === "number" ? v : Number(String(v).replace(/[,\s]/g, ""));
  if (!Number.isFinite(n)) return null;
  return Math.max(0, Math.min(1_000_000, Math.floor(n)));
}

const text = (v: Cell) =>
  v === null || v === undefined
    ? ""
    : v instanceof Date
      ? v.toISOString().slice(0, 10)
      : String(v).trim();

export const importVariantSchema = z.object({
  row: z.number().int().min(1),
  sku: z.string().trim().max(64).nullable(),
  title: z.string().trim().min(1).max(120),
  priceAgorot: z.number().int().min(0).max(100_000_000).nullable(),
  compareAtAgorot: z.number().int().min(0).max(100_000_000).nullable(),
  stockQty: z.number().int().min(0).max(1_000_000).nullable(),
  weightGrams: z
    .number()
    .int()
    .min(0)
    .max(100_000_000)
    .nullable()
    .default(null),
});

export const importGroupSchema = z.object({
  key: z.string().max(200),
  title: z.string().trim().max(200),
  description: z.string().max(10_000).nullable(),
  category: z.string().trim().max(80).nullable(),
  unit: z.enum(UNIT_KEYS).nullable().default(null),
  // remote links from the file (fetched by the server), or images already uploaded from the ZIP
  imageUrls: z
    .array(
      z
        .string()
        .max(2000)
        .refine(
          (u) =>
            /^https?:\/\/[^\s]+$/i.test(u) || /^\/uploads\/[\w./-]+$/.test(u),
        ),
    )
    .max(10),
  variants: z.array(importVariantSchema).min(1).max(100),
});
export type ImportGroup = z.infer<typeof importGroupSchema>;
export type RowError = { row: number; message: string };

export type NormalizeResult = {
  groups: ImportGroup[];
  errors: RowError[];
  rows: number;
  withoutSku: number;
};

const IMG_SPLIT = /[\s,;|]+/;

/**
 * rows[0] is the header. Rows without a title AND without a SKU are skipped (blank lines).
 * A row needs a price unless it only updates an existing SKU (checked on the server).
 */
export function normalizeRows(
  rows: Cell[][],
  mapping: Mapping,
  maxRows = 20_000,
): NormalizeResult {
  const errors: RowError[] = [];
  const groups = new Map<string, ImportGroup>();
  const seenSku = new Set<string>();
  let count = 0;
  let withoutSku = 0;
  const get = (r: Cell[], k: keyof Mapping) =>
    mapping[k] === undefined ? undefined : r[mapping[k]!];

  for (let i = 1; i < rows.length; i++) {
    const r = rows[i] ?? [];
    const rowNo = i + 1; // spreadsheet row number (header is row 1)
    const sku = text(get(r, "sku")).slice(0, 64) || null;
    const title = text(get(r, "title"));
    if (!sku && !title) continue;
    if (++count > maxRows) {
      errors.push({
        row: rowNo,
        message: `הקובץ ארוך מדי: עד ${maxRows.toLocaleString("he-IL")} שורות בכל ייבוא`,
      });
      break;
    }
    if (!sku) withoutSku++;
    if (sku) {
      const k = sku.toLowerCase();
      if (seenSku.has(k)) {
        errors.push({
          row: rowNo,
          message: `מק"ט ${sku} מופיע יותר מפעם אחת בקובץ`,
        });
        continue;
      }
      seenSku.add(k);
    }
    const rawPrice = get(r, "price");
    const priceAgorot = parsePriceCell(rawPrice);
    if (
      mapping.price !== undefined &&
      text(rawPrice) !== "" &&
      priceAgorot === null
    ) {
      errors.push({ row: rowNo, message: `מחיר לא תקין: "${text(rawPrice)}"` });
      continue;
    }
    const compareRaw = get(r, "compareAt");
    let compareAtAgorot = parsePriceCell(compareRaw);
    if (
      compareAtAgorot !== null &&
      priceAgorot !== null &&
      compareAtAgorot <= priceAgorot
    )
      compareAtAgorot = null;
    const stockRaw = get(r, "stock");
    const stockQty = parseStockCell(stockRaw);
    if (
      mapping.stock !== undefined &&
      text(stockRaw) !== "" &&
      stockQty === null
    ) {
      errors.push({ row: rowNo, message: `מלאי לא תקין: "${text(stockRaw)}"` });
      continue;
    }
    const unitRaw = text(get(r, "unit"));
    const unit = unitRaw ? parseUnit(unitRaw) : null;
    if (unitRaw && !unit) {
      errors.push({
        row: rowNo,
        message: `יחידת מכירה לא מוכרת: "${unitRaw}"`,
      });
      continue;
    }
    const weightRaw = get(r, "weight");
    // Shopify exports grams ("Variant Grams"); everything else is kg
    const header =
      mapping.weight === undefined
        ? ""
        : String(rows[0]?.[mapping.weight] ?? "").toLowerCase();
    const weightGrams =
      text(weightRaw) === ""
        ? null
        : header.includes("gram")
          ? Math.round(Number(text(weightRaw))) || null
          : kgToGrams(
              typeof weightRaw === "number" ? weightRaw : text(weightRaw),
            );
    if (text(weightRaw) !== "" && weightGrams === null) {
      errors.push({
        row: rowNo,
        message: `משקל לא תקין: "${text(weightRaw)}"`,
      });
      continue;
    }
    if (title.length > 200) {
      errors.push({ row: rowNo, message: "שם המוצר ארוך מ-200 תווים" });
      continue;
    }
    const groupVal = text(get(r, "group"));
    const key = (groupVal || sku || `row-${rowNo}`).toLowerCase();
    const variantName = text(get(r, "variant")).slice(0, 120);
    const imageUrls = text(get(r, "images"))
      .split(IMG_SPLIT)
      .filter((u) => /^https?:\/\/\S+$/i.test(u))
      .slice(0, 10);

    let g = groups.get(key);
    if (!g) {
      g = {
        key,
        title,
        description:
          mapping.description === undefined
            ? null
            : text(get(r, "description")).slice(0, 10_000),
        category:
          mapping.category === undefined
            ? null
            : text(get(r, "category")).slice(0, 80) || null,
        unit,
        imageUrls: [],
        variants: [],
      };
      groups.set(key, g);
    } else {
      if (!g.title && title) g.title = title;
      if (!g.unit && unit) g.unit = unit;
    }
    if (g.variants.length >= 100) {
      errors.push({ row: rowNo, message: "יותר מ-100 אפשרויות למוצר אחד" });
      continue;
    }
    for (const u of imageUrls)
      if (g.imageUrls.length < 10 && !g.imageUrls.includes(u))
        g.imageUrls.push(u);
    g.variants.push({
      row: rowNo,
      sku,
      title: variantName || (groupVal ? title || "רגיל" : "רגיל"),
      priceAgorot,
      compareAtAgorot,
      stockQty,
      weightGrams,
    });
  }
  // a group of several rows: variants named after the row titles when no variant column
  for (const g of groups.values()) {
    if (g.variants.length > 1 && mapping.variant === undefined)
      g.variants.forEach(
        (v, i) => (v.title = v.title === "רגיל" ? `אפשרות ${i + 1}` : v.title),
      );
    const names = new Set<string>();
    for (const v of g.variants) {
      while (names.has(v.title))
        v.title = `${v.title} (${v.sku ?? v.row})`.slice(0, 120);
      names.add(v.title);
    }
  }
  return { groups: [...groups.values()], errors, rows: count, withoutSku };
}
