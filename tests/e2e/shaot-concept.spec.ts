import { expect, test, type Page } from "@playwright/test";

const watch = (page: Page, errors: string[]) => {
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (/Content Security Policy/i.test(m.text())) errors.push(m.text());
  });
};

test("a phone that scans the code controls the big screen at /shaot", async ({
  page,
  browser,
}) => {
  const errors: string[] = [];
  watch(page, errors);
  const res = await page.goto("/shaot");
  expect(res?.status()).toBe(200);
  await expect(page.locator("body")).toHaveAttribute("data-ready", "1");
  await expect(
    page.getByRole("link", { name: /קונספט של איקומרס/ }),
  ).toHaveAttribute("href", "/");

  await page.getByRole("button", { name: "שליטה מהטלפון" }).click();
  const qr = page.locator("#qr");
  await expect(qr).toHaveAttribute("data-code", /^[2-9A-Z]{8}$/);
  const code = await qr.getAttribute("data-code");

  const ctx = await browser.newContext({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  const phone = await ctx.newPage();
  watch(phone, errors);
  await phone.goto(`http://localhost:3000/shaot?r=${code}`);
  await expect(phone.locator("body")).toHaveAttribute("data-ready", "1");
  await expect(page.locator("#qd")).toBeHidden();

  await phone.getByRole("button", { name: /חצות/ }).tap();
  await expect(page.getByRole("heading", { name: "חצות" })).toBeVisible();
  await phone.getByRole("button", { name: "הוספה לסל" }).tap();
  await expect(page.locator("#bn")).toHaveText("1");
  await phone.getByRole("button", { name: "חזרה לכל השעות" }).tap();
  await expect(page.locator("#det")).toBeHidden();
  await ctx.close();
  expect(errors).toEqual([]);
});

test("/shaot on a store host stays inside that store", async ({ page }) => {
  await page.goto("http://no-such-store.localhost:3000/shaot");
  await expect(page.locator("canvas#c")).toHaveCount(0);
});
