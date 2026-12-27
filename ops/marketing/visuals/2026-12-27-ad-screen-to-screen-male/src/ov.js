/* eslint-disable @typescript-eslint/no-require-imports */
const { chromium } = require("playwright"),
  [, , a, b] = process.argv;
(async () => {
  const br = await chromium.launch();
  const p = await br.newPage({ viewport: { width: 1080, height: 1920 } });
  await p.goto("file://" + __dirname + "/ov.html");
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(300);
  const L =
    a == "t"
      ? b.split(",").map((x) => Math.round(x * 24))
      : [...Array(b - a)].map((_, i) => +a + i);
  for (const n of L) {
    await p.evaluate((n) => window.render(n), n);
    await p.screenshot({
      path: `${__dirname}/${a == "t" ? "ot3" : "of3"}/${String(n).padStart(5, "0")}.jpg`,
      type: "jpeg",
      quality: 95,
    });
  }
  await br.close();
})();
