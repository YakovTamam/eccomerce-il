import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { Client } from "pg";
import { newOwner, seedProduct } from "./helpers";

const run = Math.random().toString(36).slice(2, 8);

async function sql<T = Record<string, unknown>>(
  q: string,
  args: unknown[] = [],
) {
  const c = new Client({ connectionString: process.env.DATABASE_URL });
  await c.connect();
  try {
    return (await c.query(q, args)).rows as T[];
  } finally {
    await c.end();
  }
}

test("offline payment: owner turns on Bit, shopper orders without a card, owner marks it paid", async ({
  browser,
}) => {
  const o = await newOwner(browser, "op", run);
  const { page } = o;
  const productId = await seedProduct(
    o.storeId,
    "מגש פורים",
    "purim-tray",
    8000,
  );

  // ── owner: payments page, turn on Bit (instructions are required for Bit)
  await page.goto(`${o.base}/payments`);
  await expect(
    page.getByRole("heading", { name: /תשלום בלי סליקה/ }),
  ).toBeVisible();
  await page.getByLabel("ביט / פייבוקס").check();
  await page.getByRole("button", { name: "שמירה" }).click();
  await expect(page.getByText(/צריך לכתוב ללקוחות לאן לשלם/)).toBeVisible();
  await page
    .getByLabel("מה הלקוחות צריכים לדעת כדי לשלם")
    .fill("ביט למספר 050-0000000, עד יום לפני האיסוף");
  await page.getByRole("button", { name: "שמירה" }).click();
  await expect(page.getByText(/נשמר. הלקוחות יראו/)).toBeVisible();

  // ── shopper
  const ctx = await browser.newContext({
    viewport: { width: 375, height: 800 },
  });
  const shop = await ctx.newPage();
  const SHOP = `http://${o.slug}.localhost:3000`;
  await shop.goto(`${SHOP}/products/purim-tray`);
  await shop.getByRole("button", { name: "הוספה לעגלה" }).click();
  await expect(shop.getByRole("heading", { name: "עגלת קניות" })).toBeVisible();
  await shop.getByRole("link", { name: "המשך לתשלום" }).click();
  await shop.getByLabel("שם מלא").fill("רון לוי");
  await shop.getByLabel("טלפון נייד").fill("052-765-4321");
  await expect(shop.getByRole("group", { name: "איך משלמים?" })).toBeVisible();
  await shop.getByLabel("ביט / פייבוקס").check();
  await expect(shop.getByText(/ביט למספר 050-0000000/)).toBeVisible();
  const axe = await new AxeBuilder({ page: shop })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  expect(
    axe.violations
      .filter((v) => v.impact === "critical" || v.impact === "serious")
      .map((v) => v.id),
  ).toEqual([]);
  await shop.getByRole("button", { name: "שליחת ההזמנה" }).click();

  await expect(
    shop.getByRole("heading", { name: "תודה! ההזמנה התקבלה" }),
  ).toBeVisible();
  await expect(
    shop.getByRole("heading", { name: "תשלום: ביט / פייבוקס" }),
  ).toBeVisible();
  await expect(shop.getByText(/ביט למספר 050-0000000/)).toBeVisible();

  // ── DB: reserved (stock 5 → 4), not paid yet
  const [order] = await sql<{
    id: string;
    status: string;
    payment_method: string;
  }>("select id, status, payment_method from orders where store_id=$1", [
    o.storeId,
  ]);
  expect(order).toMatchObject({
    status: "pending_payment",
    payment_method: "bit",
  });
  const stock = async () =>
    (
      await sql<{ stock_qty: number }>(
        "select stock_qty from product_variants where product_id=$1",
        [productId],
      )
    )[0].stock_qty;
  expect(await stock()).toBe(4);

  // ── owner: the order list says what is owed, the order page marks it paid
  await page.goto(`${o.base}/orders`);
  await expect(page.getByText("ממתינה לתשלום (ביט / פייבוקס)")).toBeVisible();
  await page.goto(`${o.base}/orders/${order.id}`);
  await page.getByRole("button", { name: /התקבל תשלום/ }).click();
  await expect(page.getByText(/ההזמנה סומנה כשולמה/)).toBeVisible();
  const [after] = await sql<{ status: string }>(
    "select status from orders where id=$1",
    [order.id],
  );
  expect(after.status).toBe("paid");
  expect(await stock()).toBe(4);
  await ctx.close();
});
