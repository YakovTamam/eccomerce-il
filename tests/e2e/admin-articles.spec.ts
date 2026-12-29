import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { Client } from "pg";
import { ARTICLES } from "../../lib/articles";
import { APP, newOwner } from "./helpers";

const run = Math.random().toString(36).slice(2, 8);
const drafts = ARTICLES.filter((a) => a.status === "draft");

test("guides: a draft is readable by the platform admin only", async ({
  browser,
}) => {
  const anon = await browser.newContext();
  const asApp = (path: string) =>
    anon.request.get(`http://localhost:3000${path}`, {
      headers: { "x-forwarded-host": "app.localhost:3000" },
      maxRedirects: 0,
    });
  const sitemap = await (
    await anon.request.get("http://localhost:3000/sitemap.xml")
  ).text();
  for (const a of drafts) {
    const open = await anon.request.get(
      `http://localhost:3000/guides/${a.slug}`,
    );
    // production streams the "not found" page with status 200, so the content is what counts
    const html = await open.text();
    expect(html).toMatch(/name="robots" content="[^"]*noindex/);
    expect(html).not.toContain(a.lead);
    expect(html).not.toContain(a.points[0]);
    expect(sitemap).not.toContain(a.slug);
    // signed out: the text must not travel in the HTML that carries the redirect either
    for (const p of [`/article-preview/${a.slug}`, "/admin/articles"]) {
      const html = await (await asApp(p)).text();
      expect(html, p).not.toContain(a.lead);
      expect(html, p).not.toContain(a.description);
    }
  }
  await anon.close();

  const owner = await newOwner(browser, "ar", run);
  await owner.page.goto(`${APP}/article-preview/${ARTICLES[0].slug}`);
  await expect(
    owner.page.getByText("This page could not be found"),
  ).toBeVisible();

  const c = new Client({ connectionString: process.env.DATABASE_URL });
  await c.connect();
  await c.query("update users set platform_role = 'admin' where email = $1", [
    owner.email,
  ]);
  await c.end();

  const { page } = owner;
  await page.goto(`${APP}/admin/articles`);
  await page.getByRole("link", { name: ARTICLES[0].title }).first().click();
  await expect(
    page.getByRole("heading", { level: 1, name: ARTICLES[0].title }),
  ).toBeVisible();
  if (ARTICLES[0].status === "draft")
    await expect(page.getByRole("status")).toContainText("טיוטה");
  for (const width of [1280, 390]) {
    await page.setViewportSize({ width, height: 800 });
    expect(
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth <=
          document.documentElement.clientWidth,
      ),
    ).toBe(true);
    const { violations } = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    expect(violations.map((v) => v.id)).toEqual([]);
  }
  await owner.ctx.close();
});
