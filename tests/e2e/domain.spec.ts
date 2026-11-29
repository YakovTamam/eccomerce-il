import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { Client } from "pg";
import { newOwner } from "./helpers";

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

test("custom domain: DNS instructions, check, routing once verified, removal", async ({
  browser,
}) => {
  const o = await newOwner(browser, "dm", run);
  const { page } = o;
  const host = `shop-${run}.example.co.il`;

  await page.goto(`${o.base}/domain`);
  await page.getByLabel("הדומיין שלכם").fill("not a domain");
  await page.getByRole("button", { name: "הוספת דומיין" }).click();
  await expect(page.getByText("שם דומיין לא תקין")).toBeVisible();
  await page.getByLabel("הדומיין שלכם").fill(`https://${host}/`);
  await page.getByRole("button", { name: "הוספת דומיין" }).click();
  await expect(page.getByText(`${host} נוסף.`)).toBeVisible();

  const card = page.getByRole("region", { name: `דומיין ${host}` });
  await expect(card.getByText("ממתין להגדרת DNS")).toBeVisible();
  const table = card.getByRole("table", { name: `רשומות DNS עבור ${host}` });
  await expect(table.getByRole("row", { name: /CNAME/ })).toContainText(
    "cname.vercel-dns.com",
  );
  await expect(table.getByRole("row", { name: /TXT/ })).toContainText(
    `_ecomil-verify.${host}`,
  );
  const axe = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
    .analyze();
  expect(axe.violations.map((v) => v.id)).toEqual([]);

  // no DNS yet → a clear "not yet"
  await card.getByRole("button", { name: `בדיקת הדומיין ${host}` }).click();
  await expect(card.getByText(/עוד לא: רשומת ה-TXT/)).toBeVisible({
    timeout: 30_000,
  });

  // once verified (DNS simulated here), the custom host serves this store
  await sql(
    "update store_domains set verified_at = now(), is_primary = true where hostname = $1",
    [host],
  );
  const res = await fetch("http://localhost:3000/", {
    headers: { "x-forwarded-host": host },
  });
  expect(res.status).toBe(200);
  expect(await res.text()).toContain("חנות dm");
  await page.reload();
  await expect(card.getByText("מחובר · ראשי")).toBeVisible();

  await card.getByRole("button", { name: `הסרת הדומיין ${host}` }).click();
  await expect(card).toHaveCount(0);
  expect(
    await sql("select 1 from store_domains where hostname = $1", [host]),
  ).toHaveLength(0);
});
