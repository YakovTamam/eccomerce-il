import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { APP, mailLink, newOwner } from "./helpers";

const run = Date.now().toString(36);

const axe = async (page: import("@playwright/test").Page) =>
  (
    await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
      .analyze()
  ).violations.map((v) => v.id);

test("e-mail verification: banner, resend, verify link, bad link", async ({
  browser,
}) => {
  const o = await newOwner(browser, "ve", run);
  const { page } = o;
  const banner = page.getByRole("region", { name: "אימות אימייל" });
  await page.goto(APP);
  await expect(banner).toContainText(o.email);
  await banner.getByRole("button", { name: "שליחת קישור אימות" }).click();
  await expect(banner.getByRole("status")).toHaveText(
    `שלחנו קישור אימות אל ${o.email}`,
  );
  expect(await axe(page)).toEqual([]);

  await page.goto(
    `${APP}/api/auth/verify-email?token=junk&callbackURL=/email-verified`,
  );
  await expect(
    page.getByRole("heading", { name: "לא הצלחנו לאמת את האימייל" }),
  ).toBeVisible();

  await page.goto(await mailLink(o.email, /אימות כתובת האימייל/));
  await expect(
    page.getByRole("heading", { name: "האימייל אומת" }),
  ).toBeVisible();
  await page.goto(o.base + "/products");
  await expect(page.getByRole("heading", { name: "מוצרים" })).toBeVisible();
  await expect(banner).toHaveCount(0);
});

test("forgot password: same answer for unknown e-mail, reset signs out everywhere", async ({
  browser,
}) => {
  const o = await newOwner(browser, "pw", run);
  const ctx = await browser.newContext();
  const page = await ctx.newPage();

  await page.goto(`${APP}/sign-in`);
  await page.getByRole("link", { name: "שכחתי סיסמה" }).click();
  await expect(
    page.getByRole("heading", { name: "שכחתי סיסמה" }),
  ).toBeVisible();
  expect(await axe(page)).toEqual([]);
  await page.getByLabel("אימייל").fill(`nobody-${run}@example.com`);
  await page.getByRole("button", { name: "שליחת קישור" }).click();
  await expect(
    page.getByRole("heading", { name: "בדקו את תיבת הדואר" }),
  ).toBeVisible();

  await page.goto(`${APP}/forgot-password`);
  await page.getByLabel("אימייל").fill(o.email);
  await page.getByRole("button", { name: "שליחת קישור" }).click();
  await expect(
    page.getByRole("heading", { name: "בדקו את תיבת הדואר" }),
  ).toBeVisible();

  await page.goto(await mailLink(o.email, /איפוס סיסמה/));
  await expect(
    page.getByRole("heading", { name: "בחירת סיסמה חדשה" }),
  ).toBeVisible();
  expect(await axe(page)).toEqual([]);
  await page.getByLabel("סיסמה חדשה").fill("new-horse-staple-7");
  await page.getByLabel("אימות הסיסמה").fill("something-else-1");
  await page.getByRole("button", { name: "שמירת הסיסמה" }).click();
  await expect(page.getByText("הסיסמאות לא תואמות")).toBeVisible();
  await page.getByLabel("אימות הסיסמה").fill("new-horse-staple-7");
  await page.getByRole("button", { name: "שמירת הסיסמה" }).click();
  await expect(
    page.getByRole("heading", { name: "הסיסמה עודכנה" }),
  ).toBeVisible();

  // the owner's other browser was signed out
  await o.page.goto(o.base + "/products");
  await expect(o.page).toHaveURL(/\/sign-in/);

  // old password no longer works, the new one does
  await page.goto(`${APP}/sign-in`);
  await page.getByLabel("אימייל").fill(o.email);
  await page.getByLabel("סיסמה").fill("correct-horse-9");
  await page.getByRole("button", { name: "כניסה" }).click();
  await expect(page.getByText("אימייל או סיסמה שגויים")).toBeVisible();
  await page.getByLabel("סיסמה").fill("new-horse-staple-7");
  await page.getByRole("button", { name: "כניסה" }).click();
  await expect(
    page.getByRole("heading", { name: /שלום,? Owner/ }),
  ).toBeVisible();

  // a used link can't be used again
  await page.goto(await mailLink(o.email, /איפוס סיסמה/));
  await expect(
    page.getByRole("heading", { name: "הקישור לא תקף" }),
  ).toBeVisible();
  await ctx.close();
});
