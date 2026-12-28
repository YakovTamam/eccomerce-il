/* eslint-disable @typescript-eslint/no-require-imports */
// Real two-finger pinch, pan, double tap, limits, mouse wheel. Prints what it measures.
const { chromium } = require("playwright");
(async () => {
  const br = await chromium.launch({
    args: [
      "--use-gl=angle",
      "--use-angle=swiftshader",
      "--enable-unsafe-swiftshader",
      "--ignore-gpu-blocklist",
    ],
  });
  const run = async (name, opt, f) => {
    const c = await br.newContext(opt),
      p = await c.newPage(),
      errs = [];
    p.on("pageerror", (e) => errs.push(e.message));
    await p.addInitScript(() => (window.__manual = 1));
    await p.goto("file://" + __dirname + "/kasefet.html");
    await p.waitForFunction(() => document.body.dataset.ready, null, {
      timeout: 60000,
    });
    const t = (n) =>
      p.evaluate((n) => {
        __skip = 1;
        for (let i = 0; i < n; i++) __tick(1 / 30);
        const z = __api.z;
        return { ...z, open: __api.S.open, vv: visualViewport.scale };
      }, n);
    const ok = (m, v, x) => console.log(name, v ? "OK " : "BAD", m, x ?? "");
    await f(p, t, ok, await c.newCDPSession(p));
    ok("no errors", !errs.length, errs[0]);
    await c.close();
  };
  await Promise.all([
    run(
      "phone",
      {
        viewport: { width: 390, height: 844 },
        hasTouch: true,
        isMobile: true,
        deviceScaleFactor: 1,
      },
      async (p, t, ok, cdp) => {
        const T = (type, pts) =>
          cdp.send("Input.dispatchTouchEvent", {
            type,
            touchPoints: pts.map(([x, y], id) => ({ x, y, id })),
          });
        const pinch = async (cx, cy, a, b) => {
          await T("touchStart", [
            [cx - a, cy],
            [cx + a, cy],
          ]);
          for (let i = 1; i <= 8; i++) {
            const d = a + ((b - a) * i) / 8;
            await T("touchMove", [
              [cx - d, cy],
              [cx + d, cy],
            ]);
            await t(2);
          }
          await T("touchEnd", []);
          return t(60);
        };
        let z = await pinch(195, 350, 30, 90);
        ok("pinch opens the watch from the collection", z.open, z.s);
        await t(80);
        z = await pinch(195, 260, 30, 120);
        ok("pinch zooms in", z.s > 2, z.s.toFixed(2));
        ok("the page itself did not zoom", z.vv === 1);
        for (let i = 0; i < 4; i++) z = await pinch(195, 260, 30, 170);
        ok(
          "stops at the limit",
          Math.abs(z.s - z.max) < 0.05,
          `${z.s.toFixed(2)} of ${z.max.toFixed(2)}`,
        );
        const a = z;
        await T("touchStart", [[200, 300]]);
        for (let i = 1; i < 8; i++) {
          await T("touchMove", [[200 - i * 12, 300]]);
          await t(2);
        }
        await T("touchEnd", []);
        z = await t(40);
        ok("one finger pans", Math.abs(z.x - a.x) > 3, (z.x - a.x).toFixed(1));
        for (let k = 0; k < 14; k++) {
          await T("touchStart", [[380, 300]]);
          for (let i = 1; i < 6; i++)
            await T("touchMove", [[380 - i * 70, 300]]);
          await T("touchEnd", []);
        }
        z = await t(60);
        const half = 195 / z.s;
        ok("the watch cannot be lost", z.x - half < 160, `x ${z.x.toFixed(0)}`);
        for (let i = 0; i < 4; i++) z = await pinch(195, 300, 170, 20);
        ok("pinch out returns to the full watch", z.s === 1 && z.x === 0, z.s);
        const tap = async () => {
          await T("touchStart", [[230, 260]]);
          await T("touchEnd", []);
        };
        await tap();
        await tap();
        z = await t(60);
        ok("double tap zooms", z.s > 3, z.s.toFixed(2));
        await p.waitForTimeout(400);
        await tap();
        await tap();
        z = await t(60);
        ok("double tap returns", z.s === 1);
        await p.locator("#zi").click();
        z = await t(60);
        ok("plus button", z.s > 1.7, z.s.toFixed(2));
        await p.locator("#zo").click();
        z = await t(60);
        ok("minus button", z.s === 1);
      },
    ),
    run(
      "desktop",
      { viewport: { width: 1400, height: 900 } },
      async (p, t, ok) => {
        await p.evaluate(() => __api.open());
        await t(90);
        await p.mouse.move(520, 450);
        for (let i = 0; i < 6; i++) {
          await p.mouse.wheel(0, -120);
        }
        await p.waitForTimeout(100);
        let z = await t(60);
        ok("wheel zooms", z.s > 2, z.s.toFixed(2));
        for (let i = 0; i < 30; i++) await p.mouse.wheel(0, -120);
        await p.waitForTimeout(100);
        z = await t(60);
        ok("limit", Math.abs(z.s - z.max) < 0.05, z.max.toFixed(2));
        await p.keyboard.press("Escape");
        z = await t(60);
        ok("Escape leaves the zoom first", z.s === 1 && z.open);
        await p.keyboard.press("+");
        z = await t(60);
        ok("keyboard +", z.s > 1.5);
        await p.keyboard.press("0");
        z = await t(60);
        ok("keyboard 0", z.s === 1);
        console.log(
          await p.evaluate(() => {
            __skip = 0;
            __tick(0.03);
            const i = __api.ren.info;
            return `one watch: ${i.render.triangles} triangles, ${i.render.calls} calls, ${i.memory.geometries} shapes`;
          }),
        );
      },
    ),
  ]);
  await br.close();
})();
