import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { newOwner } from "./helpers";

const run = Math.random().toString(36).slice(2, 8);

test("the owner configures the side menu and the mobile bottom bar; the store follows", async ({
  browser,
}) => {
  const o = await newOwner(browser, "nav", run);
  const { page } = o;

  // a category to link to
  await page.goto(`${o.base}/categories`);
  await page.getByLabel("שם קטגוריה חדשה").fill("טבעות");
  await page.getByRole("button", { name: "הוספה" }).click();
  await expect(page.getByText("טבעות", { exact: true })).toBeVisible();

  // default storefront: bottom bar home · categories · cart; side menu opens and closes
  const shop = await (
    await browser.newContext({ viewport: { width: 390, height: 800 } })
  ).newPage();
  const SHOP = `http://${o.slug}.localhost:3000/`;
  await shop.goto(SHOP);
  const bar = shop.getByRole("navigation", { name: "ניווט מהיר" });
  await expect(bar.getByRole("link", { name: "דף הבית" })).toBeVisible();
  await bar.getByRole("button", { name: "קטגוריות" }).click();
  const menu = shop.getByRole("dialog", { name: "תפריט" });
  await expect(menu.getByRole("link", { name: "טבעות" })).toBeVisible();
  expect(
    (
      await new AxeBuilder({ page: shop })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
        .analyze()
    ).violations.map((v) => v.id),
  ).toEqual([]);
  await shop.keyboard.press("Escape");
  await expect(menu).toBeHidden();

  // the owner adds a WhatsApp button to the bottom bar and turns off the legal links in the side menu
  await page.goto(`${o.base}/design`);
  const bottom = page.getByRole("group", { name: /כפתורים בתפריט התחתון/ });
  await bottom.getByRole("button", { name: /הוספת פריט/ }).click();
  await bottom.getByLabel("סוג פריט 4").selectOption("whatsapp");
  await bottom.getByLabel(/מספר וואטסאפ/).fill("+972501234567");
  await page.getByLabel(/להציג למטה את עמודי המידע/).uncheck();
  await page.getByRole("button", { name: "שמירת הניווט" }).click();
  await expect(page.getByText("הניווט נשמר")).toBeVisible();

  await expect(async () => {
    await shop.goto(SHOP);
    await expect(bar.getByRole("link", { name: "וואטסאפ" })).toHaveAttribute(
      "href",
      "https://wa.me/972501234567",
    );
  }).toPass({ timeout: 20_000 });
  await bar.getByRole("button", { name: "קטגוריות" }).click();
  await expect(menu.getByRole("link", { name: "טבעות" })).toBeVisible();
  await expect(menu.getByRole("link", { name: "מדיניות פרטיות" })).toHaveCount(
    0,
  );

  // turning the bottom bar off removes it
  await page.getByLabel("תפריט תחתון פעיל").uncheck();
  await page.getByRole("button", { name: "שמירת הניווט" }).click();
  await expect(page.getByText("הניווט נשמר")).toBeVisible();
  await expect(async () => {
    await shop.goto(SHOP);
    await expect(bar).toHaveCount(0);
  }).toPass({ timeout: 20_000 });
});
