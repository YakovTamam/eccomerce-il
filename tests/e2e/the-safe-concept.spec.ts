import { expect, test } from "@playwright/test";

test("/the-safe browses the watches, zooms in and fills the bag", async ({
  page,
}) => {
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
  await expect(page.locator("dialog[open]")).toHaveCount(0);
  expect(errors).toEqual([]);
});

// a test of its own: together with the one above it ran out of time on the CI machine
test("/the-safe takes a watch apart and returns to the collection", async ({
  page,
}) => {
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
  await page.keyboard.press("ArrowLeft");
  await expect(page.locator("#gn")).toHaveText("Nautilus");
  await page.locator("#op").click();
  await expect(page.locator("#pt")).toBeFocused({ timeout: 20_000 });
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

test("a watch on the visitor's wrist: found on a photo, on the device only", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 700 });
  const outside: string[] = [];
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (/Content Security Policy/i.test(m.text())) errors.push(m.text());
  });
  page.on("request", (r) => {
    if (!/^(http:\/\/localhost:3000\/|data:|blob:)/.test(r.url()))
      outside.push(r.url());
  });
  await page.goto("/the-safe");
  await expect(page.locator("body")).toHaveAttribute("data-ready", "1", {
    timeout: 30_000,
  });
  await page.locator("#op").click();
  // wait for the watch to finish opening: on CI, without a graphics card, a click in mid-animation got stuck
  await expect(page.locator("#pt")).toBeFocused({ timeout: 45_000 });
  await page.locator("#try").click({ timeout: 45_000 });
  await expect(page.locator("#tstart")).toContainText("לא נשלחת ולא נשמרת");
  await page.locator("#tfile").setInputFiles("tests/e2e/fixtures-arm.jpg");
  // this text appears only when the hand was found; otherwise the visitor is asked to place the watch
  await expect(page.locator("#thint")).toContainText("גוררים כדי לדייק", {
    timeout: 45_000,
  });
  await page.keyboard.press("Escape");
  await expect(page.locator("#tv")).toBeHidden();
  await expect(page.locator("#nm")).toBeVisible({ timeout: 20_000 });
  expect(outside).toEqual([]);
  expect(errors).toEqual([]);
});

test("the first watch shows at once, and the tracker waits for an open watch", async ({
  page,
  request,
}) => {
  await page.setViewportSize({ width: 390, height: 700 });
  const files: string[] = [];
  page.on("request", (r) => {
    if (r.url().includes("/the-safe/ar/")) files.push(r.url());
  });
  // counted inside the page at the moment it says "ready": asking from outside is a race the page can win
  await page.addInitScript(() => {
    const w = window as unknown as {
      __api: { wt: object };
      __first?: number;
    };
    new MutationObserver(() => {
      if (document.body?.dataset.ready === "1")
        w.__first ??= Object.keys(w.__api.wt).length;
    }).observe(document, { attributes: true, subtree: true });
  });
  await page.goto("/the-safe");
  await expect(page.locator("body")).toHaveAttribute("data-ready", "1", {
    timeout: 30_000,
  });
  const built = () =>
    page.evaluate(
      () =>
        Object.keys((window as unknown as { __api: { wt: object } }).__api.wt)
          .length,
    );
  const first = await page.evaluate(
    () => (window as unknown as { __first: number }).__first,
  );
  expect(first).toBeGreaterThan(0);
  expect(first).toBeLessThan(6);
  await expect.poll(built, { timeout: 40_000 }).toBe(6);
  expect(files).toEqual([]);

  await page.locator("#op").click();
  const kept = () =>
    page.evaluate(async () => {
      const all = await Promise.all(
        (await caches.keys()).map(async (k) =>
          (await (await caches.open(k)).keys()).map((r) => r.url),
        ),
      );
      return all.flat().length;
    });
  await expect.poll(kept, { timeout: 40_000 }).toBe(2);
  // the packed copies worked: the plain ones were never asked for
  expect(files.filter((f) => /\.br\?/.test(f))).toHaveLength(2);
  expect(files.filter((f) => /\.(wasm|task)\?/.test(f))).toEqual([]);

  const packed = await request.get("/demo/the-safe/ar/hand_landmarker.task.br");
  expect(packed.headers()["content-encoding"]).toBe("br");
  expect((await packed.body()).length).toBe(7819105);
});

test("the camera is allowed on /the-safe only", async ({ request }) => {
  const policy = async (path: string, host = "localhost:3000") =>
    (await request.get(path, { headers: { host } })).headers();
  const ours = await policy("/the-safe");
  expect(ours["permissions-policy"]).toContain("camera=(self)");
  expect(ours["content-security-policy"]).toContain("connect-src 'self';");
  expect(ours["x-frame-options"]).toBe("DENY");
  for (const h of [
    await policy("/"),
    await policy("/demo/the-safe/index.html"),
    await policy("/the-safe", "no-such-store.localhost:3000"),
  ])
    expect(h["permissions-policy"]).toContain("camera=()");
});
