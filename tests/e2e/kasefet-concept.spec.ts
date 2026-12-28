import { expect, test } from "@playwright/test";

test("/kasefet browses the watches and takes one apart", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (/Content Security Policy/i.test(m.text())) errors.push(m.text());
  });
  const res = await page.goto("/kasefet");
  expect(res?.status()).toBe(200);
  await expect(page.locator("body")).toHaveAttribute("data-ready", "1", {
    timeout: 30_000,
  });
  await expect(
    page.getByRole("link", { name: /קונספט של איקומרס/ }),
  ).toHaveAttribute("href", "/");

  await expect(page.locator("#gn")).toHaveText("GMT-Master II");
  await page.keyboard.press("ArrowLeft");
  await expect(page.locator("#gn")).toHaveText("Nautilus");
  await page.locator("#op").click();
  await expect(page.locator("#pt")).toBeFocused({ timeout: 20_000 });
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

test("/kasefet on a store host stays inside that store", async ({ page }) => {
  await page.goto("http://no-such-store.localhost:3000/kasefet");
  await expect(page.locator("canvas#c")).toHaveCount(0);
});
