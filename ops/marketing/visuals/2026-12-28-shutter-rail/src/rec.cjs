/* eslint-disable @typescript-eslint/no-require-imports */
const { chromium } = require("playwright"),
  fs = require("fs");
const [, , mode, a, b, W, H, D] = process.argv;
const F0 = +a,
  F1 = +b,
  FPS = 30;
(async () => {
  const br = await chromium.launch({
    args: [
      "--use-gl=angle",
      "--use-angle=swiftshader",
      "--enable-unsafe-swiftshader",
      "--ignore-gpu-blocklist",
    ],
  });
  const p = await br.newPage({
    viewport: { width: +W, height: +H },
    deviceScaleFactor: +D,
  });
  p.on("pageerror", (e) => console.log("ERR", e.message));
  await p.addInitScript(() => {
    window.__manual = 1;
    let s = 7;
    Math.random = () => (s = (s * 16807) % 2147483647) / 2147483647;
  });
  await p.goto("file://" + __dirname + "/darom.html");
  await p.waitForFunction(() => document.body.dataset.ready, null, {
    timeout: 60000,
  });
  fs.mkdirSync("rec/" + mode, { recursive: true });
  await p.evaluate(() => {
    window.__skip = 1;
    document.querySelector("#load").remove();
    __api.startAuto();
    window.__an = () => {
      for (const x of document.getAnimations()) {
        if (x.__t === undefined) {
          x.pause();
          x.__t = 0;
        } else x.__t += 1000 / 30;
        x.currentTime = x.__t;
        const e = x.effect.getComputedTiming().endTime;
        if (x.__t >= e && x instanceof CSSTransition) x.finish();
      }
    };
  });
  const st = (n) =>
    p.evaluate((n) => {
      for (let i = 0; i < n; i++) {
        __tick(1 / 30);
        __an();
      }
    }, n);
  if (F0 > 0) await st(F0);
  await p.evaluate(() => (window.__skip = 0));
  for (let f = F0; f < F1; f++) {
    await st(1);
    await p.screenshot({
      path: `rec/${mode}/${String(f).padStart(4, "0")}.jpg`,
      type: "jpeg",
      quality: 94,
    });
  }
  await br.close();
  console.log("done", a, b);
})();
