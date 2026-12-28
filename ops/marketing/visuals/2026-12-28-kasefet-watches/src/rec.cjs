/* eslint-disable @typescript-eslint/no-require-imports */
// Records the 16 s scripted demo at 1600x1000, frame by frame: node rec.cjs <from> <to>
const { chromium } = require("playwright"),
  fs = require("fs");
const [, , a, b] = process.argv;
(async () => {
  const br = await chromium.launch({
    args: [
      "--use-gl=angle",
      "--use-angle=swiftshader",
      "--enable-unsafe-swiftshader",
      "--ignore-gpu-blocklist",
    ],
  });
  const p = await br.newPage({ viewport: { width: 1600, height: 1000 } });
  p.on("pageerror", (e) => console.log("ERR", e.message));
  await p.addInitScript(() => (window.__manual = 1));
  await p.goto("file://" + __dirname + "/kasefet.html");
  await p.waitForFunction(() => document.body.dataset.ready, null, {
    timeout: 90000,
  });
  await p.evaluate(() => {
    const A = window.__api,
      C = document.createElement("div");
    C.style.cssText =
      "position:fixed;z-index:9;left:0;top:0;width:34px;height:34px;filter:drop-shadow(0 2px 3px #0008)";
    C.innerHTML =
      '<svg viewBox="0 0 24 24" width="38" height="38"><path d="M4 2l15 12.5-7 .8 4 7.2-3 1.6-3.9-7.3L4 21.500z" fill="#111" stroke="#fff" stroke-width="1.500"/></svg>';
    document.body.append(C);
    const at = (s) => {
      const r = document.querySelector(s).getBoundingClientRect();
      return [r.x + r.width * 0.55, r.y + r.height * 0.55];
    };
    const E = [
      [14, "#nx"],
      [42, "#nx"],
      [70, "#nx"],
      [98, "#nx"],
      [126, "#nx"],
      [156, "#op"],
      [284, "#pt"],
      [374, "#pt"],
      [418, "#x"],
    ];
    let f = 0,
      from = [1010, 700],
      k = 0,
      to = null,
      press = 0;
    window.__f = () => {
      const [t, s] = E[k] ?? [9999, "#nx"],
        prev = k ? E[k - 1][0] : -20,
        st = Math.max(prev + 6, t - 34);
      if (f === Math.max(0, st)) to = at(s);
      const u = Math.min(1, Math.max(0, (f - st) / Math.max(1, t - 4 - st))),
        e = u * u * (3 - 2 * u);
      const q = to
        ? [from[0] + (to[0] - from[0]) * e, from[1] + (to[1] - from[1]) * e]
        : from;
      if (f === t) {
        document.querySelector(s).click();
        from = q;
        to = null;
        k++;
        press = 1;
      }
      press *= 0.8;
      C.style.transform = `translate(${q[0]}px,${q[1]}px) scale(${1 - press * 0.18})`;
      A.set((q[0] / innerWidth) * 2 - 1, (q[1] / innerHeight) * 2 - 1);
      // zoom into the hands, glide to the date, back out; later into the movement
      const S = (a, b) => {
        const v = Math.min(1, Math.max(0, (f - a) / (b - a)));
        return v * v * (3 - 2 * v);
      };
      if (f >= 182 && f < 268) {
        const v = S(182, 214) - S(246, 267),
          g = S(210, 246);
        A.zoom(Math.exp(Math.log(6.2) * v), -0.06 + g * 0.82, 0.15 - g * 0.13);
      } else if (f === 268) A.zreset();
      if (f >= 322 && f < 372) {
        const v = S(322, 344) - S(356, 371);
        A.zoom(Math.exp(Math.log(2.7) * v), 0.02, 0.05);
      } else if (f === 372) A.zreset();
      f++;
    };
    window.__skip = 1;
    for (let i = 0; i < 40; i++) window.__tick(1 / 30);
  });
  fs.mkdirSync("rec/wide", { recursive: true });
  const go = (n) =>
    p.evaluate((n) => {
      for (let i = 0; i < n; i++) {
        window.__f();
        window.__tick(1 / 30);
      }
    }, n);
  if (+a) await go(+a);
  await p.evaluate(() => (window.__skip = 0));
  for (let f = +a; f < +b; f++) {
    await go(1);
    await p.screenshot({
      path: `rec/wide/${String(f).padStart(4, "0")}.jpg`,
      type: "jpeg",
      quality: 95,
    });
  }
  await br.close();
  console.log("done", a, b);
})();
