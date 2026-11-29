import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { Client } from "pg";
import { newOwner, seedProduct } from "./helpers";

const run = Date.now().toString(36);

async function sql(q: string, params: unknown[] = []) {
  const c = new Client({ connectionString: process.env.DATABASE_URL });
  await c.connect();
  try {
    return (await c.query(q, params)).rows;
  } finally {
    await c.end();
  }
}

test("abandoned checkout: reminder settings, one e-mail, cart restored with coupon, unsubscribe", async ({
  browser,
}) => {
  const o = await newOwner(browser, "ab", run);
  const { page } = o;
  await seedProduct(o.storeId, "חלה", "challah", 2000);
  const SHOP = `http://${o.slug}.localhost:3000`;
  const email = `dana-ab-${run}@example.com`;

  // ── the business turns reminders on (the coupon must exist)
  await page.goto(`${o.base}/marketing`);
  const sec = page.getByRole("region", { name: "עגלות נטושות" });
  await sec.getByLabel(/לשלוח תזכורת במייל/).check();
  await sec.getByLabel("מתי לשלוח").selectOption({ label: "שעה אחרי" });
  await sec.getByLabel(/קופון לצרף/).fill("back10");
  await sec.getByRole("button", { name: "שמירת התזכורות" }).click();
  await expect(sec.getByText(/הקופון BACK10 לא קיים/)).toBeVisible();
  await sql(
    "insert into discounts (store_id, code, type, value) values ($1,'BACK10','percent',10)",
    [o.storeId],
  );
  await sec.getByRole("button", { name: "שמירת התזכורות" }).click();
  await expect(sec.getByText("נשמר. התזכורות פעילות.")).toBeVisible();

  // ── a customer fills in details, opts in, reaches the payment page and leaves
  const ctx = await browser.newContext();
  const shop = await ctx.newPage();
  await shop.goto(`${SHOP}/products/challah`);
  await shop.getByRole("button", { name: "הוספה לעגלה" }).click();
  await shop.getByRole("link", { name: "המשך לתשלום" }).click();
  await shop.getByLabel("שם מלא").fill("דנה כהן");
  await shop.getByLabel("טלפון נייד").fill("050-765-4321");
  await shop.getByLabel(/^אימייל/).fill(email);
  await shop.getByLabel(/אני מאשר\/ת קבלת עדכונים/).check();
  await shop.getByRole("button", { name: "לתשלום" }).click();
  await expect(
    shop.getByRole("heading", { name: /דף תשלום מאובטח/ }),
  ).toBeVisible();
  await ctx.close();

  // an hour passes, the cron runs (twice: still one mail)
  await sql(
    "update orders set created_at = now() - interval '61 minutes' where store_id = $1",
    [o.storeId],
  );
  for (let i = 0; i < 2; i++) {
    const r = await fetch("http://localhost:3000/api/cron/outbox", {
      headers: {
        authorization: `Bearer ${process.env.CRON_SECRET ?? "e2e-cron"}`,
      },
    });
    expect(r.status).toBe(200);
  }
  const mails = (await (
    await fetch(
      `http://localhost:3000/api/dev/mail?to=${encodeURIComponent(email)}`,
    )
  ).json()) as { subject: string; text: string }[];
  const reminders = mails.filter((m) =>
    m.subject.startsWith("שכחת משהו בעגלה"),
  );
  expect(reminders).toHaveLength(1);
  const text = reminders[0].text;
  expect(text).toContain("חלה × 1 — ₪20.00");
  expect(text).toContain("קוד BACK10 (10% הנחה)");
  const recoverUrl = text.match(/https?:\/\/\S+\/cart\/recover\?t=\S+/)![0];
  const unsubUrl = text.match(/https?:\/\/\S+\/unsubscribe\?t=\S+/)![0];

  // ── on another device: the link restores the cart and applies the coupon
  const ctx2 = await browser.newContext();
  const shop2 = await ctx2.newPage();
  await shop2.goto(recoverUrl);
  await expect(
    shop2.getByRole("heading", { name: "עגלת קניות" }),
  ).toBeVisible();
  await expect(shop2.getByText("הוחל")).toBeVisible();
  await expect(shop2.getByText("סה״כ לתשלום").locator("..")).toContainText(
    "₪18.00",
  );
  // a forged link doesn't
  await shop2.goto(recoverUrl.slice(0, -3) + "abc");
  await expect(shop2.getByText("הקישור מהמייל כבר לא תקף")).toBeVisible();

  // ── unsubscribe needs a click (link scanners must not opt people out)
  await shop2.goto(unsubUrl);
  await expect(
    shop2.getByRole("heading", { name: "הסרה מרשימת התפוצה" }),
  ).toBeVisible();
  const axe = await new AxeBuilder({ page: shop2 })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
    .analyze();
  expect(axe.violations.map((v) => v.id)).toEqual([]);
  const [before] = await sql(
    "select marketing_opt_in from customers where store_id = $1",
    [o.storeId],
  );
  expect(before.marketing_opt_in).toBe(true);
  await shop2.getByRole("button", { name: "הסרה מרשימת התפוצה" }).click();
  await expect(shop2.getByRole("status")).toContainText("הוסרת מרשימת התפוצה");
  const [after] = await sql(
    "select marketing_opt_in from customers where store_id = $1",
    [o.storeId],
  );
  expect(after.marketing_opt_in).toBe(false);
  // one-click unsubscribe endpoint (List-Unsubscribe-Post): forged tokens are refused
  const bad = await fetch(
    `http://localhost:3000/api/unsubscribe?s=${o.storeId}&t=x`,
    { method: "POST", body: "List-Unsubscribe=One-Click" },
  );
  expect(bad.status).toBe(400);
  await ctx2.close();

  // ── the dashboard counts it
  await page.reload();
  await expect(sec.getByText("תזכורות שנשלחו").locator("..")).toContainText(
    "1",
  );
});
