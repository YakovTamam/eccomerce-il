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
      [14, "#op"],
      [222, "#pt"],
      [320, "#pt"],
      [362, "#x"],
      ...[0, 1, 2, 3, 4, 5].map((i) => [378 + i * 13, "#nx"]),
    ];
    let f = 0,
      from = at("#nx"),
      k = 0,
      to = null,
      press = 0;
    const S = (a, b) => {
      const v = Math.min(1, Math.max(0, (f - a) / (b - a)));
      return v * v * (3 - 2 * v);
    };
    // camera path over the watch: frame, zoom, x, y (in case radii); "arc" follows the bezel from 12 to 6 on the 24-hour scale
    const path = () => {
      const n = 0.86,
        top = [0, n],
        P = [
          [28, 1, ...top],
          [52, 5.4, ...top],
          [96, 5.4, n, 0],
          [122, 5.8, 0.44, -0.2],
          [150, 3.3, 0, 1.42],
          [176, 1, 0, 0],
        ];
      if (f >= 264) {
        const v = S(264, 288) - S(304, 319);
        return [Math.exp(Math.log(2.8) * v), -0.38, 0.05];
      }
      let i = 0;
      while (i < P.length - 2 && f >= P[i + 1][0]) i++;
      const [a, b] = [P[i], P[i + 1]],
        u = S(a[0], b[0]),
        s = Math.exp(Math.log(a[1]) + Math.log(b[1] / a[1]) * u);
      if (i === 1) {
        const t = (Math.PI / 2) * (1 - u);
        return [s, Math.cos(t) * n, Math.sin(t) * n];
      }
      return [s, a[2] + (b[2] - a[2]) * u, a[3] + (b[3] - a[3]) * u];
    };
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
      C.style.opacity = 1 - S(26, 34) + S(176, 186) - S(262, 270) + S(296, 304);
      C.style.transform = `translate(${q[0]}px,${q[1]}px) scale(${1 - press * 0.18})`;
      A.set((q[0] / innerWidth) * 2 - 1, (q[1] / innerHeight) * 2 - 1);
      if ((f > 28 && f < 178) || (f >= 264 && f < 319)) {
        const [s, x, y] = path(),
          { wx, wy, unit } = A.base,
          w = Math.min(1, s - 1);
        A.raw(s, w * (wx + (x + 1.05 / s) * unit), w * (wy - y * unit));
      } else if (f === 178 || f === 319) A.zreset();
      if (f > 174 && f < 226)
        A.rot(
          Math.sin(((f - 174) / 52) * 2 * Math.PI) * 0.42,
          Math.sin(((f - 174) / 52) * Math.PI) * 0.16,
        );
      else A.free();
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
