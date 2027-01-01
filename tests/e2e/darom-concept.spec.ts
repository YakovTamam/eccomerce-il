import { expect, test } from "@playwright/test";

test("the store concept is served at /darom and links back to us", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (/Content Security Policy/i.test(m.text())) errors.push(m.text());
  });
  const res = await page.goto("/darom");
  expect(res?.status()).toBe(200);
  await expect(page).toHaveTitle(/דרום/);
  await expect(page.locator("body")).toHaveAttribute("data-ready", "1");
  await page.getByRole("button", { name: /גללו/ }).click();
  const link = page.getByRole("link", { name: /קונספט של איקומרס/ });
  await expect(link).toBeVisible();
  await expect(link).toHaveAttribute("href", "/");
  expect(errors).toEqual([]);
});

for (const [width, height] of [
  [1280, 720],
  [1024, 600],
  [1920, 1080],
])
  test(`the longest garment name stays below the logo at ${width}x${height}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await page.goto("/darom");
    await expect(page.locator("body")).toHaveAttribute("data-ready", "1");
    await page.locator("#sr button", { hasText: "הודי כתום זוהר" }).focus();
    await page.keyboard.press("Enter");
    await expect(page.locator("#panel")).toBeVisible();
    const logo = (await page.locator("#logo").boundingBox())!;
    const name = (await page.locator("#pn").boundingBox())!;
    expect(name.y).toBeGreaterThanOrEqual(logo.y + logo.height - 2);
  });

test("/darom on a store host stays inside that store", async ({ page }) => {
  await page.goto("http://no-such-store.localhost:3000/darom");
  await expect(page.locator("canvas#gl")).toHaveCount(0);
});
