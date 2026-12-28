import { expect, test } from "@playwright/test";

test("/the-safe browses the watches and takes one apart", async ({ page }) => {
  await page.setViewportSize({ width: 1000, height: 600 });
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (/Content Security Policy/i.test(m.text())) errors.push(m.text());
  });
  const res = await page.goto("/the-safe");
  expect(res?.status()).toBe(200);
  await expect(page.locator("body")).toHaveAttribute("data-ready", "1", {
    timeout: 30_000,
  });
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("The-Safe");
  await expect(page.getByRole("link")).toHaveCount(0);

  await expect(page.locator("#gn")).toHaveText("GMT-Master II");
  await page.keyboard.press("ArrowLeft");
  await expect(page.locator("#gn")).toHaveText("Nautilus");
  await page.locator("#op").click();
  await expect(page.locator("#pt")).toBeFocused({ timeout: 20_000 });
  // next and previous without going back to the collection
  await page.locator("#dn").click();
  await expect(page.locator("#nm")).toHaveText("Royal Oak");
  // the text fades out while the watch slides in, then returns (software rendering is slow: no exact 1)
  await expect
    .poll(
      () => page.locator("#det").evaluate((e) => +getComputedStyle(e).opacity),
      { timeout: 20_000 },
    )
    .toBeGreaterThan(0.8);
  await page.locator("#dp").click();
  await expect(page.locator("#nm")).toHaveText("Nautilus");
  // zooming in clears the text away; Escape first leaves the zoom, not the watch
  await page.getByRole("button", { name: "להתקרב" }).click();
  await expect(page.locator("#det")).toBeHidden({ timeout: 20_000 });
  await page.keyboard.press("Escape");
  await expect(page.locator("#pt")).toBeVisible({ timeout: 20_000 });

  await page.locator("#add").click();
  await expect(page.locator("#bm")).toContainText("PATEK PHILIPPE Nautilus");
  await page.keyboard.press("Escape");
  await page.locator("#pt").click();
  await expect(page.locator("#labs")).toBeVisible({ timeout: 20_000 });
  await page.keyboard.press("Escape");
  await expect(page.locator("#op")).toBeFocused({ timeout: 20_000 });
  expect(errors).toEqual([]);
});

test("/the-safe on a store host stays inside that store", async ({ page }) => {
  await page.goto("http://no-such-store.localhost:3000/the-safe");
  await expect(page.locator("canvas#c")).toHaveCount(0);
});

test("the old /kasefet link leads to /the-safe, on our host only", async ({
  request,
}) => {
  const old = await request.get("/kasefet", { maxRedirects: 0 });
  expect(old.status()).toBe(307);
  expect(old.headers().location).toBe("/the-safe");
  const store = await request.get("/kasefet", {
    maxRedirects: 0,
    headers: { host: "no-such-store.localhost:3000" },
  });
  expect(store.headers().location).toBeUndefined();
});
