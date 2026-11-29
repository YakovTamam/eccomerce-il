import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { APP, mailLink, newOwner } from "./helpers";

const run = Date.now().toString(36);

test("team: invite by e-mail, sign up from the link, join as staff, limited access, removal", async ({
  browser,
}) => {
  const o = await newOwner(browser, "tm", run);
  const { page } = o;
  const staffEmail = `staff-${run}@example.com`;

  await page.goto(`${o.base}/team`);
  await expect(
    page.getByRole("heading", { name: "צוות", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "חברי הצוות (1)" }),
  ).toBeVisible();
  await page.getByRole("textbox", { name: "אימייל" }).fill(staffEmail);
  await page
    .getByLabel("תפקיד", { exact: true })
    .selectOption({ label: "עובד/ת" });
  await page.getByRole("button", { name: "שליחת הזמנה" }).click();
  await expect(page.getByText(`נשלחה הזמנה אל ${staffEmail}`)).toBeVisible();
  await expect(
    page.getByRole("button", { name: `ביטול ההזמנה של ${staffEmail}` }),
  ).toBeVisible();
  const axe = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
    .analyze();
  expect(axe.violations.map((v) => v.id)).toEqual([]);

  // ── the invitee opens the link, creates an account, joins
  const link = await mailLink(staffEmail, /הוזמנת לצוות של/);
  expect(link).toMatch(/\/invite\/[\w-]+$/);
  const ctx = await browser.newContext();
  const p2 = await ctx.newPage();
  await p2.goto(link);
  await expect(
    p2.getByRole("heading", { name: `הוזמנת לצוות של חנות tm` }),
  ).toBeVisible();
  await p2.getByRole("link", { name: "יצירת חשבון" }).click();
  await p2.getByLabel("שם מלא").fill("רון עובד");
  await p2.getByLabel("אימייל").fill(staffEmail);
  await p2.getByLabel("סיסמה").fill("staff-horse-77");
  await p2.getByRole("button", { name: "הרשמה" }).click();
  await p2.getByRole("button", { name: "הצטרפות לצוות" }).click();
  await expect(p2).toHaveURL(new RegExp(`/stores/${o.storeId}/orders`));
  // the invite proved the address: no verification banner
  await expect(p2.getByRole("region", { name: "אימות אימייל" })).toHaveCount(0);

  // staff can't change payments or the team
  await p2.goto(`${o.base}/payments`);
  await expect(
    p2.getByText("רק בעלי החנות או מנהלים יכולים לשנות"),
  ).toBeVisible();
  await p2.goto(`${o.base}/team`);
  await expect(p2.getByRole("button", { name: "שליחת הזמנה" })).toHaveCount(0);

  // the used link is dead
  await p2.goto(link);
  await expect(
    p2.getByRole("heading", { name: "ההזמנה לא תקפה" }),
  ).toBeVisible();

  // ── the owner promotes, then removes
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "חברי הצוות (2)" }),
  ).toBeVisible();
  await page.getByLabel("תפקיד של רון עובד").selectOption({ label: "מנהל/ת" });
  await page.getByRole("button", { name: "עדכון" }).click();
  await expect(page.getByText("התפקיד עודכן")).toBeVisible();
  page.once("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "הסרת רון עובד" }).click();
  await expect(
    page.getByRole("heading", { name: "חברי הצוות (1)" }),
  ).toBeVisible();

  // removed member loses access
  await p2.goto(`${o.base}/orders`);
  await expect(p2.getByRole("heading", { name: "הזמנות" })).toHaveCount(0);
  await ctx.close();
  void APP;
});
