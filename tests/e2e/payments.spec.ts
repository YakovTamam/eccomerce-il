import { expect, test } from "@playwright/test";
import { mailLink, newOwner, seedProduct } from "./helpers";
import { startFakeCardcom } from "../support/fake-cardcom";

const run = Math.random().toString(36).slice(2, 8);
const FAKE_PORT = 4010;

// Needs the app started with CARDCOM_BASE_URL=http://localhost:4010 (set in CI and in local e2e runs).
test.skip(
  process.env.CARDCOM_BASE_URL !== `http://localhost:${FAKE_PORT}`,
  "CARDCOM_BASE_URL must point at the fake",
);

test("a store connects its own Cardcom terminal and the customer pays on it", async ({
  browser,
}) => {
  const fake = await startFakeCardcom(FAKE_PORT);
  try {
    const o = await newOwner(browser, "py", run);
    await seedProduct(o.storeId, "חלה לשבת", "challah", 2000);
    const { page } = o;

    await page.goto(`${o.base}/payments`);
    await expect(page.getByText("עוד לא חובר מסוף")).toBeVisible();
    // an unverified e-mail can't connect payments
    await page.getByLabel("מספר מסוף").fill("77001");
    await page.getByLabel("שם משתמש API").fill("store-api");
    await page.getByRole("button", { name: "חיבור המסוף" }).click();
    await expect(
      page.getByText(/קודם צריך לאמת את כתובת האימייל/),
    ).toBeVisible();
    await page.goto(await mailLink(o.email, /אימות כתובת האימייל/));
    await expect(
      page.getByRole("heading", { name: "האימייל אומת" }),
    ).toBeVisible();
    await page.goto(`${o.base}/payments`);
    await expect(
      page.getByRole("region", { name: "אימות אימייל" }),
    ).toHaveCount(0);

    await page.getByLabel("מספר מסוף").fill("12a");
    await page.getByLabel("שם משתמש API").fill("store-api");
    await page.getByRole("button", { name: "חיבור המסוף" }).click();
    await expect(
      page.getByText("מספר מסוף הוא מספר בן 3–10 ספרות"),
    ).toBeVisible();
    await page.getByLabel("מספר מסוף").fill("77001");
    await page.getByRole("button", { name: "חיבור המסוף" }).click();
    await expect(page.getByText(/קארדקום חובר/)).toBeVisible();
    await page.reload();
    await expect(
      page.getByRole("heading", { name: "מסוף קארדקום מחובר" }),
    ).toBeVisible();
    await expect(page.getByText("החזרים לא זמינים")).toBeVisible();

    // customer buys: the store's own terminal opens the payment page
    const ctx = await browser.newContext();
    const shop = await ctx.newPage();
    await shop.goto(`http://${o.slug}.localhost:3000/products/challah`);
    await shop.getByRole("button", { name: "הוספה לעגלה" }).click();
    await shop.getByRole("link", { name: "המשך לתשלום" }).click();
    await shop.getByLabel("שם מלא").fill("דנה כהן");
    await shop.getByLabel("טלפון נייד").fill("050-123-4567");
    await shop.getByRole("button", { name: "לתשלום" }).click();
    await expect(
      shop.getByRole("heading", { name: "דף תשלום קארדקום (בדיקה)" }),
    ).toBeVisible();
    expect(
      fake.calls.find((c) => c.path === "LowProfile/Create")?.body,
    ).toMatchObject({
      TerminalNumber: 77001,
      ApiName: "store-api",
      WebHookUrl: `http://app.localhost:3000/api/webhooks/payments/cardcom/${o.storeId}`,
    });
    await shop.getByRole("button", { name: "תשלום" }).click();
    // the webhook was verified with the store's terminal before the customer is sent back
    await expect(
      shop.getByRole("heading", { name: "תודה! ההזמנה התקבלה" }),
    ).toBeVisible();
    expect(
      fake.calls.some(
        (c) =>
          c.path === "LowProfile/GetLpResult" &&
          c.body.TerminalNumber === 77001,
      ),
    ).toBe(true);

    // webhooks addressed to another store, or to no store, are refused
    const lpId = [...fake.lps.keys()][0];
    const other = await fetch(
      `http://localhost:3000/api/webhooks/payments/cardcom/00000000-0000-4000-8000-000000000000`,
      {
        method: "POST",
        body: JSON.stringify({ LowProfileId: lpId }),
      },
    );
    expect(other.status).toBe(404);
    const junk = await fetch(
      `http://localhost:3000/api/webhooks/payments/cardcom/not-a-store`,
      { method: "POST", body: "{}" },
    );
    expect(junk.status).toBe(404);
    await ctx.close();
    await o.ctx.close();
  } finally {
    await fake.close();
  }
});
