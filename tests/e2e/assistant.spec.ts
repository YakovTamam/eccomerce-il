import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { Client } from "pg";
import { newOwner } from "./helpers";

const run = Math.random().toString(36).slice(2, 8);

async function sql(q: string, args: unknown[] = []) {
  const c = new Client({ connectionString: process.env.DATABASE_URL });
  await c.connect();
  try {
    return (await c.query(q, args)).rows;
  } finally {
    await c.end();
  }
}

const axeBad = async (page: Page) =>
  (
    await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze()
  ).violations
    .filter((v) => v.impact === "critical" || v.impact === "serious")
    .map((v) => `${v.id}: ${v.nodes[0]?.html.slice(0, 110)}`);

test("in-house assistant: plan gate, chat in the dashboard, phone linking needs a connected channel", async ({
  browser,
}) => {
  const o = await newOwner(browser, "asst", run);
  const page = o.page;

  // basic plan: explained, no chat box
  await page.getByRole("link", { name: "העוזר החכם" }).click();
  await expect(
    page.getByRole("heading", { name: "העוזר החכם", level: 1 }),
  ).toBeVisible();
  await expect(page.getByText(/כלול בחבילות Pro ו-Growth/)).toBeVisible();
  await expect(page.getByLabel("מה לעשות בחנות?")).toHaveCount(0);
  expect(await axeBad(page)).toEqual([]);

  // pro plan: the chat works (no model key in tests → a clear message, nothing invented)
  await sql("update stores set plan = 'pro' where id = $1", [o.storeId]);
  await page.reload();
  await expect(page.getByText("החודש: 0 מתוך 500 הודעות.")).toBeVisible();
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
  // a failed turn does not use the quota
  await expect(page.getByText("החודש: 0 מתוך 500 הודעות.")).toBeVisible();

  const phone = page.getByRole("region", { name: "לדבר עם העוזר מהטלפון" });
  await expect(phone.getByText(/קודם צריך לחבר את הוואטסאפ/)).toBeVisible();
  expect(await axeBad(page)).toEqual([]);
  await o.ctx.close();
});
