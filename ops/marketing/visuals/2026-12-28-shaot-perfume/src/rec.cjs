/* eslint-disable @typescript-eslint/no-require-imports */
// Records the 16 s scripted demo frame by frame: node rec.cjs <wide|phone> <from> <to>
const { chromium } = require("playwright"),
  fs = require("fs");
const [, , mode, a, b] = process.argv,
  wide = mode === "wide";
(async () => {
  const br = await chromium.launch({
    args: [
      "--use-gl=angle",
      "--use-angle=swiftshader",
      "--enable-unsafe-swiftshader",
      "--ignore-gpu-blocklist",
    ],
  });
  const p = await br.newPage(
    wide
      ? { viewport: { width: 1920, height: 1080 } }
      : { viewport: { width: 390, height: 844 }, deviceScaleFactor: 1.6 },
  );
  p.on("pageerror", (e) => console.log("ERR", e.message));
  await p.addInitScript(() => {
    window.__manual = 1;
    window.__hour = 23;
  });
  await p.goto("file://" + __dirname + "/shaot.html");
  await p.waitForFunction(() => document.body.dataset.ready, null, {
    timeout: 60000,
  });
  await p.evaluate((wide) => {
    const A = window.__api,
      lag = wide ? 4 : 0; // the screen follows the phone
    const el = (s) => () => {
      const r = document.querySelector(s).getBoundingClientRect();
      return [r.x + r.width / 2, r.y + r.height / 2];
    };
    const at = (i) => () => A.at(i);
    // [frame, action, where the finger is]
    const E = [
      [22, () => A.open(1), at(1)],
      [66, () => A.spray(), el("#spray")],
      [122, () => A.close(), el("#x")],
      [160, () => A.open(3), at(3)],
      [204, () => A.spray(), el("#spray")],
      [258, () => A.close(), el("#x")],
      [294, () => A.open(0), at(0)],
      [340, () => A.add(), el("#add")],
      [384, () => A.close(), el("#x")],
      [402, () => A.light(4), null],
      [416, () => A.light(2), null],
      [430, () => A.light(3), null],
    ];
    let f = 0;
    const pos = {};
    window.__f = () => {
      let o = 0,
        q = [0, 0];
      E.forEach(([t, fn, w], k) => {
        if (!wide && w && f >= t - 7 && f <= t + 8) {
          if (f <= t || !pos[k]) pos[k] = w();
          q = pos[k];
          o = f < t ? (f - t + 8) / 8 : 1 - (f - t) / 8;
        }
        if (f === t + lag) fn();
      });
      A.tap(q[0], q[1], o);
      const x = innerWidth * (0.5 + 0.42 * Math.sin((f / 480) * Math.PI * 6)),
        y = innerHeight * (0.5 + 0.3 * Math.sin((f / 480) * Math.PI * 4));
      dispatchEvent(
        new PointerEvent("pointermove", { clientX: x, clientY: y }),
      );
      f++;
    };
    for (let i = 0; i < 60; i++) window.__tick(1 / 30); // settle on the first picture
  }, wide);
  fs.mkdirSync("rec/" + mode, { recursive: true });
  const gl = (n) =>
    p.evaluate((n) => {
      for (let i = 0; i < n; i++) {
        window.__f();
        window.__tick(1 / 30);
      }
    }, n);
  await p.evaluate(() => (window.__skip = 1));
  for (let i = 0; i < +a; i += 20) await gl(Math.min(20, +a - i));
  await p.evaluate(() => (window.__skip = 0));
  for (let f = +a; f < +b; f++) {
    await gl(1);
    await p.screenshot({
      path: `rec/${mode}/${String(f).padStart(4, "0")}.jpg`,
      type: "jpeg",
      quality: 95,
    });
  }
  await br.close();
  console.log("done", mode, a, b);
})();
