import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { APP } from "./helpers";

const run = Date.now().toString(36);

test("new store from a template: drafts only, no invented reviews, checklist guides setup", async ({
  browser,
}) => {
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  await page.goto(`${APP}/sign-up`);
  await page.getByLabel("שם מלא").fill("Owner ob");
  await page.getByLabel("אימייל").fill(`ob-${run}@example.com`);
  await page.getByLabel("סיסמה").fill("correct-horse-9");
  await page.getByRole("button", { name: "הרשמה" }).click();
  await expect(
    page.getByRole("heading", { name: /שלום,? Owner/ }),
  ).toBeVisible();

  const picker = page.getByRole("group", { name: "להתחיל מתבנית" });
  await expect(picker.getByRole("radio")).toHaveCount(8);
  const axe = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
    .analyze();
  expect(axe.violations.map((v) => v.id)).toEqual([]);

  await page.getByLabel("שם העסק").fill("המאפייה של אורי");
  await page.getByLabel("כתובת החנות").fill(`ob${run}`);
  await picker.getByText("מאפייה ואוכל").click();
  await expect(
    picker.getByRole("radio", { name: /^מאפייה ואוכל/ }),
  ).toBeChecked();
  await page.getByRole("button", { name: "יצירת חנות" }).click();
  await expect(page).toHaveURL(/\/stores\/[0-9a-f-]{36}$/, { timeout: 60_000 });
  await expect(
    page.getByRole("heading", { name: "המאפייה של אורי", level: 1 }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "מה נשאר כדי להתחיל למכור" }),
  ).toBeVisible();
  await expect(page.getByText("1 מתוך 5 שלבי חובה הושלמו")).toBeVisible();
  await expect(page.getByText(/יש \d+ מוצרים בטיוטה/)).toBeVisible();
  await expect(
    page.getByRole("link", { name: "איך הלקוחות משלמים" }),
  ).toBeVisible();
  const axe2 = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
    .analyze();
  expect(axe2.violations.map((v) => v.id)).toEqual([]);

  // the storefront has the template's look but sells nothing fake and shows no made-up reviews
  const shop = await ctx.newPage();
  await shop.goto(`http://ob${run}.localhost:3000/`);
  await expect(
    shop.getByRole("heading", { name: "נאפה הלילה. אצלכם בבוקר." }),
  ).toBeVisible();
  await expect(
    shop.getByText("חלות לשישי: מזמינים עד חמישי ב-20:00"),
  ).toBeVisible();
  // the weekly order countdown states its rule in plain text
  await expect(
    shop.getByText("ההזמנות נסגרות בכל יום חמישי ב-20:00."),
  ).toBeVisible();
  await expect(shop.getByRole("button", { name: "הוספה לעגלה" })).toHaveCount(
    0,
  );
  await expect(shop.locator("blockquote")).toHaveCount(0);

  // shipping is part of the template → done; the step list reflects real state
  await expect(
    page
      .getByRole("listitem")
      .filter({ hasText: "משלוח ואיסוף" })
      .getByText("(הושלם)"),
  ).toHaveCount(1);
  await ctx.close();
});
