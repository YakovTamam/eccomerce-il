import { expect, test, type Page } from "@playwright/test";

const watch = (page: Page) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (/Content Security Policy/i.test(m.text())) errors.push(m.text());
  });
  return errors;
};

test("/the-cover: a hand pulls the cloth off the car", async ({ page }) => {
  test.setTimeout(180_000);
  await page.setViewportSize({ width: 640, height: 400 });
  const errors = watch(page);
  const files: string[] = [];
  page.on("request", (r) => {
    if (r.url().includes("/the-cover/cars/")) files.push(r.url());
  });
  const res = await page.goto("/the-cover");
  expect(res?.status()).toBe(200);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("The-Cover");
  await expect(page.locator("#go")).toBeEnabled({ timeout: 30_000 });
  await page.mouse.move(420, 235);
  await page.mouse.down();
  for (let i = 1; i <= 10; i++) {
    await page.mouse.move(420 - i * 22, 235 - i * 9);
    await page.waitForTimeout(60);
  }
  await page.mouse.up();
  await expect(page.locator("body")).toHaveAttribute("data-state", "open", {
    timeout: 80_000,
  });
  // set only when the cloth that is drawn, not just the one that is calculated, has left the car
  await expect(page.locator("body")).toHaveAttribute("data-bare", "1");
  // the packed files worked: the plain ones were never asked for
  expect(files.length).toBeGreaterThan(1);
  expect(files.filter((f) => !/\.br\?/.test(f))).toEqual([]);
  expect(errors).toEqual([]);
});

test("/the-cover without motion, by keyboard", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 390, height: 700 });
  const errors = watch(page);
  await page.goto("/the-cover");
  await page.keyboard.press("ArrowRight");
  await expect(page.locator("#nm")).toHaveText("דממה");
  await expect(page.locator("#go")).toBeEnabled({ timeout: 30_000 });
  await page.locator("#go").press("Enter");
  await expect(page.locator("#start")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("#start")).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("radio", { name: "יין" }).click();
  await page.locator("#visit").click();
  await expect(page.locator("#vt")).toHaveText("דממה, יין");
  await page.keyboard.press("Escape");
  await expect(page.locator("body")).toHaveAttribute("data-state", "open");
  await page.keyboard.press("Escape");
  await expect(page.locator("body")).toHaveAttribute("data-state", "covered");
  await page.locator("#cr").click();
  await expect(page.getByRole("link", { name: "CC BY 4.0" })).toBeVisible();
  expect(errors).toEqual([]);
});

test("/the-cover on a store host stays inside that store", async ({ page }) => {
  await page.goto("http://no-such-store.localhost:3000/the-cover");
  await expect(page.locator("canvas#c")).toHaveCount(0);
});
