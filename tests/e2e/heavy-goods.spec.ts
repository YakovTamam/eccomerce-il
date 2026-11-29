import { expect, test } from "@playwright/test";
import { newOwner, seedProduct } from "./helpers";

const run = Date.now().toString(36);

test("building materials: price per bag, weight, shipping by weight, too heavy → pickup only", async ({
  browser,
}) => {
  const o = await newOwner(browser, "hv", run);
  const { page } = o;
  const productId = await seedProduct(o.storeId, "מלט אפור", "cement", 3290);
  const SHOP = `http://${o.slug}.localhost:3000`;

  // the owner sets the unit and the weight in the product form
  await page.goto(`${o.base}/products/${productId}`);
  await page
    .getByLabel("יחידת מכירה (המחיר הוא ל…)")
    .selectOption({ label: "שק" });
  const v1 = page.getByRole("group", { name: "וריאציה 1" });
  await v1.getByLabel("משקל ליחידה (ק״ג)").fill("25");
  await page.getByRole("button", { name: "שמירה" }).click();
  await expect(page).toHaveURL(new RegExp(`/stores/${o.storeId}/products$`));
  await page.goto(`${o.base}/products/${productId}`);
  await expect(page.getByLabel("יחידת מכירה (המחיר הוא ל…)")).toHaveValue(
    "bag",
  );
  await expect(v1.getByLabel("משקל ליחידה (ק״ג)")).toHaveValue("25");

  // shipping tiers
  await page.goto(`${o.base}/shipping`);
  await page.locator('input[name="tierKg_0"]').fill("30");
  await page.locator('input[name="tierPrice_0"]').fill("49");
  await page.locator('input[name="tierKg_1"]').fill("500");
  await page.locator('input[name="tierPrice_1"]').fill("250");
  await page.getByLabel(/משלוח חינם מעל/).fill("");
  await page.getByRole("button", { name: "שמירה" }).click();
  await expect(page.getByText("הגדרות המשלוח נשמרו")).toBeVisible();

  // the customer sees the price per bag
  const shop = await (await browser.newContext()).newPage();
  await shop.goto(`${SHOP}/products/cement`);
  await expect(shop.getByText("₪32.90 לשק")).toBeVisible();
  await shop.getByLabel("כמות (שק)").fill("4");
  await shop.getByRole("button", { name: "הוספה לעגלה" }).click();
  await expect(shop.getByText("₪32.90 לשק")).toBeVisible();
  await shop.getByLabel(/^משלוח — לפי משקל/).check();
  await shop.getByRole("button", { name: "עדכון שיטת קבלה" }).click();
  await expect(shop.getByText("100 ק״ג")).toBeVisible();
  await expect(
    shop.locator("dt", { hasText: /^משלוח$/ }).locator(".."),
  ).toContainText("₪250.00");

  // 30 bags = 750 kg: no regular delivery
  await shop.getByLabel("כמות").first().fill("30");
  await shop.getByRole("button", { name: "עדכון: מלט אפור" }).click();
  await expect(shop.getByText(/ההזמנה כבדה מדי למשלוח הרגיל/)).toBeVisible();
  await expect(
    shop.locator("dt", { hasText: /^משלוח$/ }).locator(".."),
  ).toContainText("לא זמין");
});
