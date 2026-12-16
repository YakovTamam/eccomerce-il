import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { newOwner } from "./helpers";

const run = Math.random().toString(36).slice(2, 8);

const axeBad = async (page: Page) =>
  (
    await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze()
  ).violations
    .filter((v) => v.impact === "critical" || v.impact === "serious")
    .map((v) => `${v.id}: ${v.nodes[0]?.html.slice(0, 110)}`);

test("in-house assistant: fuel top-up, chat in the dashboard, phone linking needs a connected channel", async ({
  browser,
}) => {
  const o = await newOwner(browser, "asst", run);
  const page = o.page;

  // basic plan: no monthly fuel → no chat box, but fuel can be bought
  await page.getByRole("link", { name: "העוזר החכם" }).click();
  await expect(
    page.getByRole("heading", { name: "העוזר החכם", level: 1 }),
  ).toBeVisible();
  const fuel = page.getByRole("region", { name: "דלק לעוזר" });
  await expect(fuel.getByText("₪0.00").first()).toBeVisible();
  await expect(page.getByText(/נגמר הדלק של העוזר/)).toBeVisible();
  await expect(page.getByLabel("מה לעשות בחנות?")).toHaveCount(0);
  expect(await axeBad(page)).toEqual([]);

  // top up ₪50 on the (mock) hosted payment page
  await fuel.getByRole("button", { name: "טעינת ₪50.00" }).click();
  await expect(page).toHaveURL(/\/api\/mock-pay/);
  await expect(page.getByText("₪50.00")).toBeVisible();
  await page.getByRole("button", { name: "שלם עכשיו" }).click();
  await expect(page).toHaveURL(/fuel=paid/);
  await expect(page.getByRole("status")).toContainText("התשלום התקבל");
  await expect(
    fuel.getByRole("definition").filter({ hasText: "₪50.00" }).first(),
  ).toBeVisible();

  // the chat works (no model key in tests → a clear message, nothing invented)
  await page
    .getByRole("button", { name: "כמה הזמנות ומכירות היו השבוע?" })
    .click();
  await expect(page.getByLabel("מה לעשות בחנות?")).toHaveValue(
    "כמה הזמנות ומכירות היו השבוע?",
  );
  await page.getByRole("button", { name: "שליחה" }).click();
  const msgs = page.getByRole("list", { name: "הודעות" });
  await expect(msgs.getByText("כמה הזמנות ומכירות היו השבוע?")).toBeVisible();
  await expect(msgs.getByText(/העוזר עדיין לא הופעל/)).toBeVisible();
  // a failed answer is not charged
  await page.reload();
  await expect(page.getByText(/נצרך החודש: ₪0.00/)).toBeVisible();

  const phone = page.getByRole("region", { name: "לדבר עם העוזר מהטלפון" });
  await expect(phone.getByText(/קודם צריך לחבר את הוואטסאפ/)).toBeVisible();
  expect(await axeBad(page)).toEqual([]);
  await o.ctx.close();
});
