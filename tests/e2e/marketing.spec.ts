import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { Client as Pg } from "pg";
import { newOwner, seedProduct } from "./helpers";

const run = Math.random().toString(36).slice(2, 8);

async function sql<T = Record<string, unknown>>(
  q: string,
  params: unknown[] = [],
) {
  const c = new Pg({ connectionString: process.env.DATABASE_URL });
  await c.connect();
  try {
    return (await c.query(q, params)).rows as T[];
  } finally {
    await c.end();
  }
}

test("marketing: feed, pixel settings, consent-gated pixels, attributed purchase, report", async ({
  browser,
}) => {
  const o = await newOwner(browser, "mk", run);
  const { page } = o;
  const productId = await seedProduct(o.storeId, "נר וניל", "vanilla", 6000);
  const SHOP = `http://${o.slug}.localhost:3000`;
  // Node cannot resolve *.localhost: reach the store host through the proxy's forwarded-host header
  const getFeed = () =>
    fetch("http://localhost:3000/feeds/products.xml", {
      headers: { "x-forwarded-host": `${o.slug}.localhost:3000` },
    });

  // ── feed: products without an image are left out; with an image they appear
  const feed = await getFeed();
  expect(feed.status).toBe(200);
  expect(feed.headers.get("x-feed-skipped-no-image")).toBe("1");
  await sql(`update products set images = $2 where id = $1`, [
    productId,
    JSON.stringify([{ url: "/uploads/x/a.png", alt: "נר וניל" }]),
  ]);
  await page.goto(`${o.base}/marketing`); // dashboard action below revalidates the store cache
  await page.getByLabel("מזהה פיקסל של Meta").fill("123456789012");
  await page.getByRole("button", { name: "שמירה" }).click();
  await expect(page.getByText("נשמר")).toBeVisible();
  await expect(page.getByText(`${SHOP}/feeds/products.xml`)).toBeVisible();
  // cache revalidation may serve one stale copy first
  await expect
    .poll(async () => (await getFeed()).text(), { timeout: 10_000 })
    .toContain("<g:title>נר וניל</g:title>");
  const xml = await (await getFeed()).text();
  expect(xml).toContain("<g:title>נר וניל</g:title>");
  expect(xml).toContain("<g:price>60.00 ILS</g:price>");
  expect(xml).toContain(`<g:image_link>${SHOP}/uploads/x/a.png</g:image_link>`);

  // (the image above is a placeholder path; drop it so the store page has no broken image)
  await sql(`update products set images = '[]' where id = $1`, [productId]);

  // invalid ids are refused
  await page.getByLabel("מזהה תג של Google").fill("UA-123");
  await page.getByRole("button", { name: "שמירה" }).click();
  await expect(page.getByText(/G- או AW-/)).toBeVisible();
  await page.getByLabel("מזהה תג של Google").fill("");

  // ── shopper arrives from a newsletter; no Meta/Google request before consent
  const ctx = await browser.newContext({
    viewport: { width: 375, height: 800 },
  });
  const thirdParty: string[] = [];
  await ctx.route(
    /(facebook\.net|facebook\.com|googletagmanager\.com)/,
    (r) => {
      thirdParty.push(r.request().url());
      return r.abort();
    },
  );
  const shop = await ctx.newPage();
  await shop.goto(
    `${SHOP}/products/vanilla?utm_source=newsletter&utm_medium=email&utm_campaign=winter`,
  );
  const banner = shop.getByRole("region", { name: "הסכמה לעוגיות שיווק" });
  await expect(banner).toBeVisible();
  const axe = await new AxeBuilder({ page: shop })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  expect(
    axe.violations
      .filter((v) => v.impact === "critical" || v.impact === "serious")
      .map((v) => v.id),
  ).toEqual([]);
  expect((await ctx.cookies()).find((c) => c.name === "att")?.httpOnly).toBe(
    true,
  );
  await shop.getByRole("button", { name: "לא, תודה" }).click();
  await expect(banner).toBeHidden();
  await shop.reload();
  await expect(banner).toBeHidden(); // the choice is remembered
  expect(thirdParty).toEqual([]);

  // the choice can be changed from the footer; accepting loads the pixel
  await shop.getByRole("button", { name: "הגדרות עוגיות" }).click();
  await expect(banner).toBeVisible();
  await shop.getByRole("button", { name: "אישור" }).click();
  await expect
    .poll(() => thirdParty.some((u) => u.includes("connect.facebook.net")))
    .toBe(true);

  // ── purchase: the order is attributed to the newsletter campaign
  await shop.getByRole("button", { name: "הוספה לעגלה" }).click();
  await expect(shop.getByRole("heading", { name: "עגלת קניות" })).toBeVisible();
  await shop.getByRole("link", { name: "המשך לתשלום" }).click();
  await shop.getByLabel("שם מלא").fill("דנה כהן");
  await shop.getByLabel("טלפון נייד").fill("050-123-4567");
  await shop.getByRole("button", { name: "לתשלום" }).click();
  await shop.getByRole("button", { name: "שלם עכשיו" }).click();
  await expect(
    shop.getByRole("heading", { name: "תודה! ההזמנה התקבלה" }),
  ).toBeVisible();
  const [order] = await sql<{ attribution: Record<string, unknown> }>(
    "select attribution from orders where store_id = $1 and status = 'paid'",
    [o.storeId],
  );
  expect(order.attribution).toMatchObject({
    source: "newsletter",
    medium: "email",
    campaign: "winter",
    consent: true,
  });
  // consent given + pixel set, but no CAPI token: the job is queued and the worker will skip it
  expect(
    (
      await sql(
        "select 1 from outbox_jobs where store_id = $1 and type = 'meta_capi_purchase'",
        [o.storeId],
      )
    ).length,
  ).toBe(1);

  // ── the merchant sees it in the report
  await page.goto(`${o.base}/marketing?by=campaign`);
  const row = page.getByRole("row", { name: /newsletter \/ email/ });
  await expect(row).toContainText("winter");
  await expect(row).toContainText("₪");
  await expect(row).toContainText("100%");

  await ctx.close();
  await o.ctx.close();
});
