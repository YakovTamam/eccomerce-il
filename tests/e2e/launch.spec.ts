import AxeBuilder from "@axe-core/playwright";
import { execFileSync } from "node:child_process";
import { expect, test, type Page } from "@playwright/test";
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
async function axe(page: Page) {
  // axe scrolls while it checks, which would start scroll-reveal fades mid-scan and measure
  // half-transparent text: check every section in its final, revealed state instead
  await page.evaluate(() =>
    document
      .querySelectorAll("[data-reveal]")
      .forEach((el) => el.classList.add("is-in")),
  );
  await page.waitForFunction(
    () => !document.getAnimations().some((a) => a instanceof CSSTransition),
  );
  const r = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  return r.violations
    .filter((v) => v.impact === "critical" || v.impact === "serious")
    .map((v) => v.id);
}

test("security headers and request ids on every response", async () => {
  const res = await fetch("http://localhost:3000/");
  const csp = res.headers.get("content-security-policy") ?? "";
  expect(csp).toContain("default-src 'self'");
  expect(csp).toContain("frame-ancestors 'none'");
  expect(csp).toContain("object-src 'none'");
  expect(res.headers.get("x-frame-options")).toBe("DENY");
  expect(res.headers.get("permissions-policy")).toContain("camera=()");
  expect(res.headers.get("x-request-id")).toMatch(/^[0-9a-f-]{36}$/);
});

test("platform legal pages", async ({ page }) => {
  await page.goto("/");
  await page
    .getByRole("navigation", { name: "מידע משפטי" })
    .getByRole("link", { name: "הצהרת נגישות" })
    .click();
  await expect(
    page.getByRole("heading", { level: 1, name: "הצהרת נגישות" }),
  ).toBeVisible();
  await expect(page.getByText(/ת״י 5568/)).toBeVisible();
  expect(await axe(page)).toEqual([]);
  await page.goto("/privacy");
  await expect(
    page.getByRole("heading", { level: 1, name: "מדיניות פרטיות" }),
  ).toBeVisible();
});

test("store legal pages are filled from the dashboard and linked from the footer and checkout", async ({
  browser,
}) => {
  const o = await newOwner(browser, "lg", run);
  const { page } = o;
  await seedProduct(o.storeId, "חלה", "challah", 2000);
  const SHOP = `http://${o.slug}.localhost:3000`;

  await page.goto(`${o.base}/legal`);
  await expect(page.getByText(/חסרים פרטים שמופיעים בעמודים/)).toBeVisible();
  await page.getByLabel("שם העסק הרשמי").fill("מאפיית בדיקה בע״מ");
  await page.getByLabel("טלפון לפניות").fill("03-1234567");
  await page.getByLabel("רכז/ת נגישות (שם)").fill("רונית כהן");
  await page.getByLabel("אימייל של רכז/ת הנגישות").fill("a11y@example.com");
  await page.getByRole("button", { name: "שמירה" }).click();
  await expect(page.getByText("נשמר. העמודים בחנות עודכנו.")).toBeVisible();
  expect(await axe(page)).toEqual([]);

  const shopCtx = await browser.newContext();
  const shop = await shopCtx.newPage();
  await shop.goto(SHOP);
  const legalNav = shop.getByRole("navigation", { name: "מידע משפטי" });
  await legalNav.getByRole("link", { name: "הצהרת נגישות" }).click();
  await expect(
    shop.getByRole("heading", { level: 1, name: "הצהרת נגישות" }),
  ).toBeVisible();
  await expect(
    shop.getByText("רונית כהן, אימייל a11y@example.com"),
  ).toBeVisible();
  expect(await axe(shop)).toEqual([]);
  await shop.goto(`${SHOP}/privacy`);
  await expect(shop.getByText(/מאפיית בדיקה בע״מ/).first()).toBeVisible();
  await shop.goto(`${SHOP}/returns`);
  await expect(shop.getByText(/5% ממחיר העסקה או 100 ₪/)).toBeVisible();

  // checkout links to the policies
  await shop.goto(`${SHOP}/products/challah`);
  await shop.getByRole("button", { name: "הוספה לעגלה" }).click();
  await shop.getByRole("link", { name: "המשך לתשלום" }).click();
  await expect(
    shop.getByRole("link", { name: /מדיניות הביטול/ }),
  ).toHaveAttribute("href", "/returns");
  await expect(
    shop.getByRole("link", { name: /מדיניות הפרטיות/ }),
  ).toHaveAttribute("href", "/privacy");

  // ── a customer asks to be forgotten
  await sql(
    "insert into customers (store_id, name, phone_e164, email, marketing_opt_in) values ($1,'שרה לוי','+972521234567','sara@example.com',true)",
    [o.storeId],
  );
  await page.goto(`${o.base}/customers`);
  const row = page.getByRole("row", { name: /שרה לוי/ });
  await expect(row).toContainText("+972521234567");
  await row.getByRole("button", { name: "מחיקת פרטים אישיים" }).click();
  await expect(
    page.getByText("יש לאשר את המחיקה").or(row.getByLabel(/מאשר\/ת מחיקה/)),
  ).toBeVisible(); // confirmation required
  await row.getByLabel(/מאשר\/ת מחיקה/).check();
  await row.getByRole("button", { name: "מחיקת פרטים אישיים" }).click();
  // the list refreshes: the row is now anonymised and marked as erased
  await expect(page.getByRole("row", { name: /לקוח שנמחק/ })).toContainText(
    "נמחק",
  );
  await expect(page.getByText("שרה לוי")).toHaveCount(0);
  const [c] = await sql<{ name: string; email: string | null }>(
    "select name, email from customers where store_id = $1",
    [o.storeId],
  );
  expect(c).toEqual({ name: "לקוח שנמחק", email: null });
  expect(await axe(page)).toEqual([]);

  await shopCtx.close();
  await o.ctx.close();
});

test("the demo-store script builds a complete store", async ({ browser }) => {
  const o = await newOwner(browser, "dm", run);
  const slug = `demo${run}`;
  execFileSync(
    "pnpm",
    ["demo:store", `dm-${run}@example.com`, "bakery", slug],
    {
      env: process.env,
      stdio: "pipe",
    },
  );
  const shopCtx = await browser.newContext();
  const shop = await shopCtx.newPage();
  await shop.goto(`http://${slug}.localhost:3000/`);
  await expect(
    shop.getByRole("heading", { name: "נאפה הלילה. אצלכם בבוקר." }),
  ).toBeVisible();
  await expect(
    shop.getByRole("link", { name: /חלה לשבת/ }).first(),
  ).toBeVisible();
  // every image actually loads
  const broken = await shop.evaluate(() =>
    [...document.images]
      .filter((i) => i.complete && i.naturalWidth === 0)
      .map((i) => i.src),
  );
  expect(broken).toEqual([]);
  expect(await axe(shop)).toEqual([]);
  await shopCtx.close();
  await o.ctx.close();
});

test("a platform admin creates the example stores with one click", async ({
  browser,
}) => {
  test.setTimeout(240_000); // seven stores with ~150 photos
  const slugs = [
    "noga-jewelry-demo",
    "kfar-bakery-demo",
    "darom-street-demo",
    "noa-boutique-demo",
    "gal-cosmetics-demo",
    "green-house-demo",
    "north-coffee-demo",
  ];
  await sql("delete from stores where slug = any($1)", [slugs]);
  const o = await newOwner(browser, "sa", run);
  await sql("update users set platform_role = 'admin' where email = $1", [
    `sa-${run}@example.com`,
  ]);
  const { page } = o;
  await page.goto("http://app.localhost:3000/admin");
  await expect(
    page.getByRole("heading", { name: "סקירת פלטפורמה" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "יצירת חנויות הדוגמה" }).click();
  await expect(page.getByText(/נוצרו 7 חנויות/)).toBeVisible({
    timeout: 120_000,
  });
  await page.getByRole("button", { name: "יצירת חנויות הדוגמה" }).click();
  await expect(page.getByText("כל חנויות הדוגמה כבר קיימות")).toBeVisible();

  // the stores are the admin's own: they appear in the dashboard
  await page.goto("http://app.localhost:3000/");
  for (const name of [
    "נגה תכשיטים (דוגמה)",
    "מאפיית הכפר (דוגמה)",
    "דרום (דוגמה)",
    "בוטיק נועה (דוגמה)",
    "קוסמטיקה גל (דוגמה)",
    "חנות הצמחים (דוגמה)",
    "קפה הצפון (דוגמה)",
  ])
    await expect(
      page
        .getByRole("region", { name: "החנויות שלי" })
        .getByRole("listitem")
        .filter({ hasText: name }),
    ).toBeVisible();

  const shopCtx = await browser.newContext();
  const shop = await shopCtx.newPage();
  await shop.goto("http://noa-boutique-demo.localhost:3000/");
  await expect(
    shop.getByRole("heading", { name: "לערב שזוכרים אחר כך" }),
  ).toBeVisible();
  // visit the boutique: address, hours table from the server, live open/closed status on the client
  const visit = shop.getByRole("region", { name: "בואי למדוד אצלנו" });
  await expect(visit.getByText("שדרות רוטשילד 50, תל אביב")).toBeVisible();
  await expect(visit.getByText("ראשון–חמישי")).toBeVisible();
  await expect(visit.getByText(/^(פתוח|סגור) עכשיו/)).toBeVisible();
  await expect(
    visit.getByRole("link", { name: /ניווט לחנות/ }),
  ).toHaveAttribute("href", /google\.com\/maps/);
  const broken = await shop.evaluate(() =>
    [...document.images]
      .filter((i) => i.complete && i.naturalWidth === 0)
      .map((i) => i.src),
  );
  expect(broken).toEqual([]);
  expect(await axe(shop)).toEqual([]);

  // the street store: drop countdown, a pausable marquee, the drop archive, accessible
  await shop.goto("http://darom-street-demo.localhost:3000/");
  await expect(
    shop.getByRole("heading", { name: "בגדים לשעות הקטנות" }),
  ).toBeVisible();
  await expect(
    shop.getByRole("heading", { name: "הדרופ הבא עולה בעוד" }),
  ).toBeVisible();
  await shop.getByRole("button", { name: /^עצירה/ }).click();
  await expect(shop.getByRole("button", { name: /^הפעלה/ })).toBeVisible();
  await expect(
    shop.getByRole("link", { name: /שעות קטנות/ }).first(),
  ).toBeVisible();
  expect(await axe(shop)).toEqual([]);

  // the jewelry store: editorial home, lookbook points to real products, product gallery, accessible
  await shop.goto("http://noga-jewelry-demo.localhost:3000/");
  await expect(
    shop.getByRole("heading", { name: "זהב שקט, ליום־יום" }),
  ).toBeVisible();
  const look = shop.getByRole("region", { name: "בוקר אחד, ארבעה תכשיטים" });
  await expect(
    look.getByRole("link", { name: /^1\. שרשרת פנינה$/ }),
  ).toBeVisible();
  await expect(look.getByRole("listitem")).toHaveCount(4);
  await shop.evaluate(() =>
    window.scrollTo(0, document.documentElement.scrollHeight),
  );
  await shop.waitForTimeout(1200); // sections finish fading in
  expect(await axe(shop)).toEqual([]);
  await look.getByRole("link", { name: /^1\. שרשרת פנינה$/ }).click();
  await expect(
    shop.getByRole("heading", { level: 1, name: "שרשרת פנינה" }),
  ).toBeVisible();
  await expect(
    shop.getByRole("list", { name: "תמונות של שרשרת פנינה" }).getByRole("img"),
  ).toHaveCount(2);
  await shop
    .getByRole("heading", { name: "עוד שרשראות" })
    .scrollIntoViewIfNeeded();
  await shop.waitForTimeout(1200);
  await expect(
    shop.getByRole("heading", { name: "עוד שרשראות" }),
  ).toBeVisible();
  expect(await axe(shop)).toEqual([]);
  await shopCtx.close();

  await page.goto("http://app.localhost:3000/admin/audit");
  await expect(page.getByText("יצירת חנויות דוגמה").first()).toBeVisible();
  await o.ctx.close();
});
