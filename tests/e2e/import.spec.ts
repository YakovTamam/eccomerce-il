import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { zipSync } from "fflate";
import { newOwner, PNG } from "./helpers";

const run = Date.now().toString(36);

/** Excel saves Hebrew CSVs as Windows-1255: Hebrew letters U+05D0–U+05EA → 0xE0–0xFA. */
function win1255(s: string) {
  return Buffer.from(
    [...s].map((ch) => {
      const c = ch.codePointAt(0)!;
      if (c < 0x80) return c;
      if (c >= 0x5d0 && c <= 0x5ea) return c - 0x5d0 + 0xe0;
      if (c === 0x20aa) return 0xa4; // ₪
      throw new Error(`no 1255 mapping for ${ch}`);
    }),
  );
}

test("bulk import: Excel-style Hebrew CSV + image ZIP, preview, publish, then a price update by SKU", async ({
  browser,
}) => {
  const o = await newOwner(browser, "im", run);
  const { page } = o;
  const SHOP = `http://${o.slug}.localhost:3000`;

  await page.goto(`${o.base}/products`);
  await page.getByRole("link", { name: "ייבוא מקובץ" }).click();
  await expect(
    page.getByRole("heading", { name: "ייבוא מוצרים מקובץ" }),
  ).toBeVisible();

  const csv = [
    "מקט,שם מוצר,מחיר לצרכן,כמות במלאי,מחלקה,דגם,גודל",
    "CEM-25,מלט אפור,32.90,120,מלט וטיח,CEM,שק 25",
    "CEM-40,מלט אפור,49.90,60,מלט וטיח,CEM,שק 40",
    "SCR-440,ברגים לעץ,18.50,300,ברגים,,",
    "BAD-1,מוצר שבור,חינם,1,ברגים,,",
  ].join("\r\n");
  await page.getByLabel("תמונות בקובץ ZIP").setInputFiles({
    name: "images.zip",
    mimeType: "application/zip",
    buffer: Buffer.from(
      zipSync({
        "CEM-25.png": new Uint8Array(PNG),
        "photos/CEM-25_2.png": new Uint8Array(PNG),
      }),
    ),
  });
  await page.getByLabel("קובץ מוצרים").setInputFiles({
    name: "מחירון.csv",
    mimeType: "text/csv",
    buffer: win1255(csv),
  });

  // columns detected from Hebrew ERP-style headers
  await expect(page.getByLabel(/^מק"ט/)).toHaveValue("0");
  await expect(page.getByLabel(/^מחיר ·/)).toHaveValue("2");
  await expect(page.getByLabel(/^קבוצת מוצר/)).toHaveValue("5");
  await page
    .getByLabel(/^אפשרות \(וריאציה\)/)
    .selectOption({ label: "גודל (למשל: שק 25)" });
  await expect(
    page.getByText(/4 שורות → 2 מוצרים \(3 אפשרויות\)/),
  ).toBeVisible();
  await expect(page.getByText('שורה 5: מחיר לא תקין: "חינם"')).toBeVisible();
  await page.getByLabel(/לפרסם מיד מוצרים חדשים/).check();
  const axe = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
    .analyze();
  expect(axe.violations.map((v) => v.id)).toEqual([]);

  await page.getByRole("button", { name: "ייבוא 2 מוצרים" }).click();
  await expect(
    page.getByRole("heading", { name: "הייבוא הסתיים" }),
  ).toBeVisible({ timeout: 60_000 });
  await expect(page.getByText("נוצרו 2 · עודכנו 0 · לא יובאו 0")).toBeVisible();
  await expect(page.getByText(/ועוד 1 שורות שלא נשלחו/)).toBeVisible();
  await expect(page.getByText(/SCR-440.*נשמר כטיוטה: אין תמונה/)).toBeVisible();

  // storefront: the cement (has images) is live with both sizes; the screws (no image) are a draft
  const shop = await (await browser.newContext()).newPage();
  await shop.goto(`${SHOP}/`);
  await shop
    .getByRole("link", { name: /מלט אפור/ })
    .first()
    .click();
  await expect(
    shop.getByRole("heading", { name: "מלט אפור", level: 1 }),
  ).toBeVisible();
  await expect(shop.getByText("שק 40")).toBeVisible();
  await expect(
    shop.getByRole("img", { name: "מלט אפור" }).first(),
  ).toBeVisible();
  await shop.goto(`${SHOP}/`);
  await expect(shop.getByText("ברגים לעץ")).toHaveCount(0);

  // the supplier's new price list: same SKUs, new prices → updated, nothing duplicated
  await page.goto(`${o.base}/products/import`);
  await expect(page.getByRole("cell", { name: "מחירון.csv" })).toBeVisible();
  await page.getByLabel("קובץ מוצרים").setInputFiles({
    name: "update.csv",
    mimeType: "text/csv",
    buffer: Buffer.from(
      "﻿sku,price,stock\nCEM-25,34.90,80\nSCR-440,19.90,250\n",
    ),
  });
  await page.getByRole("button", { name: "ייבוא 2 מוצרים" }).click();
  await expect(page.getByText("נוצרו 0 · עודכנו 2 · לא יובאו 0")).toBeVisible({
    timeout: 60_000,
  });
  await page.goto(`${o.base}/products`);
  await expect(page.getByRole("row", { name: /מלט אפור/ })).toHaveCount(1);
});
