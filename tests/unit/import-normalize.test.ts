import { describe, expect, it } from "vitest";
import { guessMapping } from "@/lib/catalog/import/columns";
import {
  normalizeRows,
  parsePriceCell,
  parseStockCell,
} from "@/lib/catalog/import/normalize";

describe("price and stock cells", () => {
  it("reads Israeli and international formats into agorot", () => {
    expect(parsePriceCell("₪1,234.50")).toBe(123450);
    expect(parsePriceCell("1234,5")).toBe(123450);
    expect(parsePriceCell("1.234,50")).toBe(123450);
    expect(parsePriceCell("19.90 ש״ח")).toBe(1990);
    expect(parsePriceCell(11.699999999999999)).toBe(1170);
    expect(parsePriceCell(42)).toBe(4200);
    expect(parsePriceCell("1,234")).toBe(123400);
    expect(parsePriceCell("")).toBeNull();
    expect(parsePriceCell("abc")).toBeNull();
    expect(parsePriceCell("-5")).toBeNull();
    expect(parsePriceCell("12.345")).toBeNull();
    expect(parseStockCell("1,200")).toBe(1200);
    expect(parseStockCell(-3)).toBe(0);
    expect(parseStockCell("x")).toBeNull();
  });
});

describe("header detection", () => {
  it("maps Hebrew, Shopify and ERP headers", () => {
    expect(
      guessMapping([
        "מק״ט",
        "שם מוצר",
        "מחיר לצרכן",
        "כמות במלאי",
        "מחלקה",
        "קישור לתמונה",
      ]),
    ).toEqual({
      sku: 0,
      title: 1,
      price: 2,
      stock: 3,
      category: 4,
      images: 5,
    });
    expect(
      guessMapping([
        "Handle",
        "Title",
        "Body (HTML)",
        "Option1 Value",
        "Variant SKU",
        "Variant Price",
        "Variant Compare At Price",
        "Variant Inventory Qty",
        "Image Src",
      ]),
    ).toMatchObject({
      group: 0,
      title: 1,
      description: 2,
      variant: 3,
      sku: 4,
      price: 5,
      compareAt: 6,
      stock: 7,
      images: 8,
    });
  });
});

describe("rows → products", () => {
  const header = ["sku", "name", "price", "stock", "group", "size", "image"];
  const m = {
    sku: 0,
    title: 1,
    price: 2,
    stock: 3,
    group: 4,
    variant: 5,
    images: 6,
  };

  it("groups variants, collects images, reports bad rows with their row numbers", () => {
    const r = normalizeRows(
      [
        header,
        [
          "CEM-25",
          "מלט אפור",
          "32.90",
          100,
          "CEM",
          "25 ק״ג",
          "https://cdn.example.com/c.jpg",
        ],
        [
          "CEM-40",
          "מלט אפור",
          "49.90",
          40,
          "CEM",
          "40 ק״ג",
          "https://cdn.example.com/c.jpg, https://cdn.example.com/c2.jpg",
        ],
        ["SCR-1", "ברגים לעץ 4x40", "₪12", "", "", "", ""],
        [null, null, null, null, null, null, null],
        ["SCR-1", "כפול", "5", 1, "", "", ""],
        ["BAD", "מוצר", "חינם", 1, "", "", ""],
        ["", "בלי מקט", "10", "", "", "", "not-a-url"],
      ],
      m,
    );
    expect(r.rows).toBe(6);
    expect(r.withoutSku).toBe(1);
    expect(r.errors).toEqual([
      { row: 6, message: 'מק"ט SCR-1 מופיע יותר מפעם אחת בקובץ' },
      { row: 7, message: 'מחיר לא תקין: "חינם"' },
    ]);
    expect(r.groups).toHaveLength(3);
    const cem = r.groups[0];
    expect(cem.title).toBe("מלט אפור");
    expect(cem.imageUrls).toEqual([
      "https://cdn.example.com/c.jpg",
      "https://cdn.example.com/c2.jpg",
    ]);
    expect(
      cem.variants.map((v) => [v.sku, v.title, v.priceAgorot, v.stockQty]),
    ).toEqual([
      ["CEM-25", "25 ק״ג", 3290, 100],
      ["CEM-40", "40 ק״ג", 4990, 40],
    ]);
    expect(r.groups[1].variants[0]).toMatchObject({
      sku: "SCR-1",
      title: "רגיל",
      priceAgorot: 1200,
      stockQty: null,
    });
    expect(r.groups[2].imageUrls).toEqual([]);
  });

  it("caps the file size", () => {
    const rows = [
      header,
      ...Array.from({ length: 5 }, (_, i) => [
        `S${i}`,
        "x",
        "1",
        1,
        "",
        "",
        "",
      ]),
    ];
    expect(normalizeRows(rows, m, 3).errors[0].message).toContain(
      "הקובץ ארוך מדי",
    );
  });
});
