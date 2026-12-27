/* eslint-disable @typescript-eslint/no-require-imports */
const { chromium } = require("playwright"),
  fs = require("fs");
const f =
  "data:font/woff2;base64," +
  fs
    .readFileSync(
      "node_modules/@fontsource/karantina/files/karantina-hebrew-700-normal.woff2",
    )
    .toString("base64");
const f2 =
  "data:font/woff2;base64," +
  fs
    .readFileSync(
      "node_modules/@fontsource/karantina/files/karantina-latin-700-normal.woff2",
    )
    .toString("base64");
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  for (const [n, a, c] of [
    ["o1", "החנות סגורה.", "תרימו את התריס."],
    ["o2", "כתבו ״דרום״", "ונשלח לכם את החנות"],
  ]) {
    await p.setContent(
      `<style>@font-face{font-family:K;src:url(${f2})}@font-face{font-family:K;src:url(${f});unicode-range:U+0590-05FF}body{margin:0;direction:rtl;text-align:center;font:700 158px/.88 K;color:#fff;text-shadow:0 4px 30px #000c,0 2px 6px #000a}div{position:absolute;inset-inline:60px;top:205px}</style><div>${a}<br>${c}</div>`,
    );
    await p.evaluate(() => document.fonts.ready);
    await p.waitForTimeout(150);
    await p.screenshot({ path: n + ".png", omitBackground: true });
  }
  await b.close();
})();
