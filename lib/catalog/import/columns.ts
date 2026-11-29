/**
 * Fields a product file can fill, and the header names we recognise for each (Hebrew and English,
 * including what Shopify / WooCommerce / common Israeli ERPs export). Client-safe.
 */
export const IMPORT_FIELDS = [
  {
    key: "sku",
    label: 'מק"ט',
    hint: "מזהה ייחודי. לפיו מעדכנים מוצרים קיימים",
  },
  { key: "title", label: "שם מוצר", hint: "" },
  { key: "price", label: "מחיר", hint: "בשקלים, כולל מע״מ" },
  { key: "compareAt", label: "מחיר לפני הנחה", hint: "" },
  { key: "stock", label: "מלאי", hint: "" },
  { key: "category", label: "קטגוריה", hint: "" },
  { key: "description", label: "תיאור", hint: "" },
  { key: "images", label: "קישורי תמונות", hint: "אפשר כמה, מופרדים בפסיק" },
  {
    key: "group",
    label: "קבוצת מוצר",
    hint: "שורות עם אותו ערך יהיו מוצר אחד עם כמה אפשרויות",
  },
  { key: "variant", label: "אפשרות (וריאציה)", hint: "למשל: 25 ק״ג, אדום, XL" },
  { key: "unit", label: "יחידת מכירה", hint: "יחידה, מ״ר, מטר, שק, משטח…" },
  { key: "weight", label: "משקל (ק״ג)", hint: "ליחידה, לחישוב משלוח" },
] as const;

export type FieldKey = (typeof IMPORT_FIELDS)[number]["key"];
export type Mapping = Partial<Record<FieldKey, number>>; // field → column index

const SYNONYMS: Record<FieldKey, string[]> = {
  sku: [
    "קוד פריט",
    "מפתח פריט",
    "מספר פריט",
    "מקט",
    'מק"ט',
    "מק״ט",
    "קוד מוצר",
    "ברקוד",
    "sku",
    "variant sku",
    "item code",
    "code",
    "barcode",
    "part number",
  ],
  title: [
    "שם מוצר",
    "שם פריט",
    "תיאור פריט",
    "שם",
    "תיאור מוצר קצר",
    "מוצר",
    "title",
    "name",
    "product name",
    "item name",
  ],
  price: [
    "מחיר",
    "מחיר לצרכן",
    "מחיר מכירה",
    "מחיר כולל מעמ",
    "price",
    "variant price",
    "regular price",
    "sale price",
  ],
  compareAt: [
    "מחיר לפני הנחה",
    "מחיר מקורי",
    "מחיר מחירון",
    "compare at price",
    "variant compare at price",
    "compare at",
    "list price",
    "msrp",
  ],
  stock: [
    "מלאי",
    "כמות",
    "כמות במלאי",
    "יתרה",
    "stock",
    "qty",
    "quantity",
    "inventory",
    "variant inventory qty",
    "stock quantity",
  ],
  category: [
    "קטגוריה",
    "מחלקה",
    "קבוצה ראשית",
    "category",
    "categories",
    "product type",
    "type",
  ],
  description: [
    "תיאור",
    "תיאור מוצר",
    "פרטים",
    "description",
    "body (html)",
    "body",
    "long description",
  ],
  images: [
    "תמונה",
    "תמונות",
    "קישור לתמונה",
    "image",
    "images",
    "image src",
    "image url",
    "picture",
  ],
  group: [
    "קבוצת מוצר",
    "מקט אב",
    'מק"ט אב',
    "מק״ט אב",
    "דגם",
    "handle",
    "parent",
    "parent sku",
    "group",
    "model",
  ],
  variant: [
    "אפשרות",
    "וריאציה",
    "גודל",
    "מידה",
    "צבע",
    "option1 value",
    "variant",
    "variation",
    "size",
    "color",
  ],
  unit: [
    "יחידת מכירה",
    "יחידת מידה",
    "יחידה",
    "יח מידה",
    "unit",
    "uom",
    "unit of measure",
    "sales unit",
  ],
  weight: [
    "משקל",
    "משקל קג",
    "משקל (קג)",
    "weight",
    "weight kg",
    "variant grams",
    "grams",
  ],
};

const norm = (s: string) =>
  s
    .toLowerCase()
    .replace(/["'״׳`]/g, "")
    .replace(/[_\-:]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

/** Best guess mapping from a header row; each column is used at most once. */
export function guessMapping(header: string[]): Mapping {
  const m: Mapping = {};
  const used = new Set<number>();
  const cols = header.map((h) => norm(String(h ?? "")));
  // exact matches first, then "header contains synonym"
  for (const pass of ["exact", "contains"] as const) {
    for (const f of IMPORT_FIELDS) {
      if (m[f.key] !== undefined) continue;
      const syns = SYNONYMS[f.key].map(norm);
      const i = cols.findIndex(
        (c, idx) =>
          !used.has(idx) &&
          c !== "" &&
          (pass === "exact"
            ? syns.includes(c)
            : syns.some((s) => s.length > 2 && c.includes(s))),
      );
      if (i >= 0) {
        m[f.key] = i;
        used.add(i);
      }
    }
  }
  return m;
}
