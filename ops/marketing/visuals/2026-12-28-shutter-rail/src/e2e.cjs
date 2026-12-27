/* eslint-disable @typescript-eslint/no-require-imports */
const { chromium } = require("playwright"),
  assert = require("assert");
(async () => {
  const b = await chromium.launch({
    args: [
      "--use-gl=angle",
      "--use-angle=swiftshader",
      "--enable-unsafe-swiftshader",
      "--ignore-gpu-blocklist",
    ],
  });
  const ctx = await b.newContext({
    viewport: { width: 640, height: 400 },
    offline: true,
  });
  const p = await ctx.newPage();
  const er = [];
  p.on("pageerror", (e) => er.push(e.message));
  p.on("request", (r) => {
    if (/^http/.test(r.url())) er.push("net " + r.url());
  });
  await p.goto("file://" + __dirname + "/darom.html");
  await p.waitForFunction(() => document.body.dataset.ready);
  const S = (k) => p.evaluate((k) => __S[k], k),
    until = (f, m) =>
      p.waitForFunction(f, null, { timeout: 9000 }).then(
        () => console.log("ok", m),
        () => {
          console.log("FAIL", m);
          process.exitCode = 1;
        },
      );
  await p.mouse.move(320, 200);
  for (let i = 0; i < 17; i++) await p.mouse.wheel(0, 100);
  await until(() => __S.p > 0.99, "mouse wheel opens and enters");
  await p.mouse.move(330, 220);
  await p.mouse.move(320, 220);
  await until(() => __S.act === 3, "hover picks the orange hoodie");
  await p.mouse.click(320, 220);
  await until(
    () => __S.open === 3 && document.body.classList.contains("detail"),
    "click opens product",
  );
  await p.click("#add");
  assert.equal(await S("bag"), 0);
  console.log("ok add needs a size");
  await p.click("#sizes [data-s=L]");
  await p.click("#add");
  assert.equal(await p.textContent("#bagn"), "1");
  console.log("ok added", await p.textContent("#add"));
  await p.click("#next");
  await until(() => __S.open === 4, "next");
  assert.equal(await p.textContent("#pp"), "549 ₪");
  await p.keyboard.press("Escape");
  await until(() => __S.open === -1, "escape");
  await p.keyboard.press("r");
  await until(
    () =>
      __S.p === 0 && __S.bag === 0 && document.body.classList.contains("start"),
    "R resets",
  );
  await p.keyboard.press("Tab");
  await p.keyboard.press("Tab");
  await p.keyboard.press("Tab");
  console.log(
    "focus",
    await p.evaluate(() =>
      document.activeElement.textContent.trim().slice(0, 30),
    ),
  );
  await p.evaluate(() => document.querySelector("#sr button").focus());
  await p.keyboard.press("Enter");
  await until(() => __S.open === 0, "keyboard opens product");
  await p.keyboard.press("Escape");
  await p.keyboard.press("a");
  await until(() => __S.auto && __S.auto.t > 1, "A autoplays");
  await p.keyboard.press("a");
  await p.keyboard.press("s");
  await p.keyboard.press("s");
  await p.keyboard.press("h");
  await until(
    () => document.querySelector("#help").classList.contains("on"),
    "help",
  );
  console.log("errors", er);
  const c2 = await b.newContext({
    viewport: { width: 390, height: 780 },
    hasTouch: true,
    isMobile: true,
  });
  const q = await c2.newPage();
  q.on("pageerror", (e) => console.log("PH ERR", e.message));
  await q.goto("file://" + __dirname + "/darom.html");
  await q.waitForFunction(() => document.body.dataset.ready);
  const cd = await c2.newCDPSession(q);
  const sw = async (x0, y0, x1, y1) => {
    await cd.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [{ x: x0, y: y0 }],
    });
    for (let i = 1; i <= 8; i++)
      await cd.send("Input.dispatchTouchEvent", {
        type: "touchMove",
        touchPoints: [
          { x: x0 + ((x1 - x0) * i) / 8, y: y0 + ((y1 - y0) * i) / 8 },
        ],
      });
    await cd.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
  };
  const w = (f, m) =>
    q.waitForFunction(f, null, { timeout: 9000 }).then(
      () => console.log("ok phone", m),
      () => {
        console.log("FAIL phone", m);
        process.exitCode = 1;
      },
    );
  for (let i = 0; i < 3; i++) await sw(200, 700, 200, 120);
  await w(() => __S.p > 0.99, "swipe opens");
  await sw(300, 400, 120, 400);
  await w(() => __S.act !== 3 && __S.act >= 0, "side swipe changes garment");
  console.log("act", await q.evaluate(() => __S.act));
  await q.touchscreen.tap(195, 300);
  await w(() => __S.open >= 0, "tap opens");
  await q.tap("#sizes [data-s=M]");
  await q.tap("#add");
  await w(() => __S.bag === 1, "add");
  await b.close();
})();
