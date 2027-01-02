import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { Client } from "pg";
import { PRIVATE_DEMOS, PUBLIC_DEMOS } from "../../lib/admin/demos";
import { APP, newOwner } from "./helpers";

const run = Math.random().toString(36).slice(2, 8);

async function makeAdmin(email: string) {
  const c = new Client({ connectionString: process.env.DATABASE_URL });
  await c.connect();
  await c.query("update users set platform_role = 'admin' where email = $1", [
    email,
  ]);
  await c.end();
}

test("demo sites: only a platform admin gets the page or any file of a private site", async ({
  browser,
}) => {
  const anon = await browser.newContext();
  // raw answers, as a script would see them (the host is resolved by proxy.ts)
  const raw = (path: string) =>
    anon.request.get(`http://localhost:3000${path}`, {
      headers: { "x-forwarded-host": "app.localhost:3000" },
      maxRedirects: 0,
    });
  for (const f of ["index.html", "cover.jpg"]) {
    const r = await raw(`/admin/demos/view/the-house/${f}`);
    expect(r.status()).toBe(307);
    expect(r.headers().location).toContain("/sign-in");
  }
  // the page's content must not travel in the HTML that carries the redirect either
  for (const p of [
    "",
    "/stores",
    "/domains",
    "/system",
    "/automation",
    "/marketing",
    "/team",
    "/audit",
    "/demos",
    "/articles",
  ])
    expect(await (await raw(`/admin${p}`)).text(), p).not.toContain(
      "a-page-head",
    );
  // not reachable from the marketing site
  for (const p of [
    "/private/demos/the-house/index.html",
    "/demo/the-house/index.html",
    "/the-house",
  ])
    expect((await anon.request.get(`http://localhost:3000${p}`)).status()).toBe(
      404,
    );
  await anon.close();

  const owner = await newOwner(browser, "dn", run);
  await owner.page.goto(APP);
  await expect(owner.page.getByRole("link", { name: "אתרי דמו" })).toHaveCount(
    0,
  );
  await owner.page.goto(`${APP}/admin/demos`);
  await expect(
    owner.page.getByText("This page could not be found"),
  ).toBeVisible();
  for (const f of ["index.html", "app.js", "cover.jpg"])
    expect(
      await owner.page.evaluate(
        async (u) => (await fetch(u)).status,
        `/admin/demos/view/the-house/${f}`,
      ),
    ).toBe(404);
  await owner.ctx.close();
});

test("demo sites: the admin reaches them from the dashboard and the furniture house works", async ({
  browser,
}) => {
  const adm = await newOwner(browser, "dm", run);
  await makeAdmin(adm.email);
  const { page, ctx } = adm;
  await page.goto(APP);
  await page.getByRole("link", { name: "אתרי דמו" }).click();
  await expect(page.getByRole("heading", { name: "אתרי דמו" })).toBeVisible();
  const sites = page.getByRole("list", { name: "אתרי קונספט" });
  await expect(sites.getByRole("listitem")).toHaveCount(
    PRIVATE_DEMOS.length + PUBLIC_DEMOS.length,
  );
  // covers load as they come into view
  for (const img of await sites.getByRole("img").all())
    await img.scrollIntoViewIfNeeded();
  await expect
    .poll(() =>
      sites
        .getByRole("img")
        .evaluateAll((l) =>
          l.every((i) => (i as HTMLImageElement).naturalWidth > 0),
        ),
    )
    .toBe(true);
  const bad = (
    await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze()
  ).violations.filter((v) => ["critical", "serious"].includes(v.impact ?? ""));
  expect(bad.map((v) => v.id)).toEqual([]);
  await page.setViewportSize({ width: 375, height: 800 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    ),
  ).toBeLessThanOrEqual(0);

  await page.setViewportSize({ width: 1280, height: 720 });
  const [house] = await Promise.all([
    ctx.waitForEvent("page"),
    page.getByRole("link", { name: /כניסה לאתר The-House/ }).click(),
  ]);
  const errors: string[] = [];
  house.on("pageerror", (e) => errors.push(e.message));
  house.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  // the house lights up by itself; then a piece is opened, dyed and added
  await house
    .getByRole("button", { name: "ספה מודולרית", exact: true })
    .click({ timeout: 90_000 });
  await expect(
    house.getByRole("heading", { name: "ספה מודולרית" }),
  ).toBeVisible({ timeout: 60_000 });
  await house.getByRole("button", { name: "בד בורדו" }).click();
  await house.getByRole("button", { name: "להוסיף לסל", exact: true }).click();
  await expect(
    house.getByRole("button", { name: "הסל, רהיט אחד" }),
  ).toBeVisible();
  expect(errors).toEqual([]);
  await ctx.close();
});

// One test each, so a longer list never runs out of one test's time.
for (const [id, text] of [
  ["kaluy", "להזמין קפה"],
  ["tishim", "להרכבה אישית"],
  ["magash", "מה יצא עכשיו מהתנור"],
  ["names", "תבנו אותו לפני שיימס"],
  ["chalon", "למצוא צמח למקום"],
  ["kis", "לארוז תיק"],
  ["the-velvet", "לפתוח את הקופסה"],
  ["rega", "להרכיב שעון"],
  ["bis", "למלא מגש"],
  ["tzatz", "הרובוט"],
  ["perek", "מכתב לירח"],
  ["givol", "בוקר בכרמל"],
  ["davsha", "השדרה"],
  ["kubia", "בוסתן"],
  ["sinvur", "צוהר"],
  ["gavan", "הדרן"],
  ["sense", "ספרייה"],
  ["ptil", "ארוחה לשניים"],
  ["lgima", "לטעום מקרוב"],
  ["tickets", "לבחור מקום"],
  ["sakura", "סקורה"],
])
  test(`demo sites: ${id} loads whole under the real headers`, async ({
    browser,
  }) => {
    const adm = await newOwner(browser, `dk-${id}`, run);
    await makeAdmin(adm.email);
    const p = await adm.ctx.newPage();
    const bad: string[] = [];
    p.on("pageerror", (e) => bad.push(e.message));
    p.on(
      "console",
      (m) =>
        m.type() === "error" &&
        /Security Policy/.test(m.text()) &&
        bad.push(m.text()),
    );
    p.on("response", (r) => r.status() >= 400 && bad.push(r.url()));
    await p.goto(`${APP}/admin/demos/view/${id}/index.html`);
    await expect(p.getByText(text).first()).toBeAttached({ timeout: 60_000 });
    await p.waitForTimeout(3000);
    expect(bad, id).toEqual([]);
    await adm.ctx.close();
  });
