/* eslint-disable @typescript-eslint/no-require-imports */
// node shot.js VAR out list-of-times | node shot.js VAR out range from to
const { chromium } = require("playwright");
(async () => {
  const [, , v, out, mode, ...a] = process.argv;
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  p.on("pageerror", (e) => console.log("ERR", e.message));
  await p.goto("file://" + __dirname + `/reel${v}.html`, {
    waitUntil: "networkidle",
  });
  await p.evaluate(() => window.ready);
  const f =
    mode == "range"
      ? [...Array(a[1] - a[0])].map((_, i) => +a[0] + i)
      : a.map((x) => Math.round(x * 30));
  for (const n of f) {
    await p.evaluate((t) => render(t), n / 30);
    await p.screenshot({
      path: `${out}/${String(n).padStart(5, "0")}.jpg`,
      type: "jpeg",
      quality: 94,
    });
  }
  await b.close();
})();
