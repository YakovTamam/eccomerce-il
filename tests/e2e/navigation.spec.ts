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

  // announcement bar + a richer footer
  await page.getByLabel("פס הודעה פעיל").check();
  await page.getByLabel(/טקסט ההודעה/).fill("משלוח חינם מעל 300 ₪");
  await page.getByLabel(/כמה מילים על העסק/).fill("סטודיו קטן לתכשיטים");
  await page.getByRole("button", { name: "הוספת עמודת קישורים" }).click();
  await page.getByLabel("טלפון", { exact: true }).fill("03-1234567");
  await page.getByRole("button", { name: "הוספת רשת חברתית" }).click();
  await page.getByLabel(/קישור לרשת 1/).fill("https://instagram.com/my-shop");
  await page.getByRole("button", { name: "שמירת הניווט" }).click();
  await expect(page.getByText("הניווט נשמר")).toBeVisible();
  await expect(async () => {
    await shop.goto(SHOP);
    await expect(shop.getByRole("region", { name: "הודעה" })).toHaveText(
      "משלוח חינם מעל 300 ₪",
    );
  }).toPass({ timeout: 20_000 });
  const footer = shop.getByRole("contentinfo");
  await expect(footer.getByText("סטודיו קטן לתכשיטים")).toBeVisible();
  await expect(
    footer
      .getByRole("navigation", { name: "קטגוריות" })
      .getByRole("link", { name: "טבעות" }),
  ).toBeVisible();
  await expect(
    footer.getByRole("link", { name: "03-1234567" }),
  ).toHaveAttribute("href", "tel:031234567");
  await expect(footer.getByRole("link", { name: /אינסטגרם/ })).toHaveAttribute(
    "href",
    "https://instagram.com/my-shop",
  );
  await expect(
    footer.getByRole("link", { name: "הצהרת נגישות" }),
  ).toBeVisible();
  expect(
    (
      await new AxeBuilder({ page: shop })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
        .analyze()
    ).violations.map((v) => v.id),
  ).toEqual([]);

  // a bad social link is refused with a clear message
  await page.getByLabel(/קישור לרשת 1/).fill("http://instagram.com/x");
  await page.getByRole("button", { name: "שמירת הניווט" }).click();
  await expect(page.getByText(/פוטר רשת 1: .*https/)).toBeVisible();
  await page.getByLabel(/קישור לרשת 1/).fill("https://instagram.com/my-shop");

  // turning the bottom bar off removes it
  await page.getByLabel("תפריט תחתון פעיל").uncheck();
  await page.getByRole("button", { name: "שמירת הניווט" }).click();
  await expect(page.getByText("הניווט נשמר")).toBeVisible();
  await expect(async () => {
    await shop.goto(SHOP);
    await expect(bar).toHaveCount(0);
  }).toPass({ timeout: 20_000 });
});

test("the side menu opens even before the page's scripts run", async ({
  browser,
}) => {
  const o = await newOwner(browser, "njs", run);
  const ctx = await browser.newContext({
    viewport: { width: 390, height: 844 },
  });
  const shop = await ctx.newPage();
  await shop.route(/\/_next\/.*\.js/, (r) => r.abort()); // React never starts
  await shop.goto(`http://${o.slug}.localhost:3000`);
  await shop.getByRole("button", { name: "תפריט" }).first().click();
  await expect(shop.getByRole("dialog", { name: "תפריט" })).toBeVisible();
  await ctx.close();
});
