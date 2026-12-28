/* eslint-disable @typescript-eslint/no-require-imports */
// Text cards of the vertical video as transparent PNGs.
const { chromium } = require("playwright"),
  fs = require("fs");
const F =
  "node_modules/@fontsource/frank-ruhl-libre/files/frank-ruhl-libre-hebrew-500-normal.woff2";
(async () => {
  const b = await chromium.launch(),
    p = await b.newPage({ viewport: { width: 1080, height: 200 } });
  for (const [n, t] of [
    ["t0", "אתר לחנות שעוני יוקרה"],
    ["t1", "מתקרבים עד המחוג"],
    ["t4", "ומפרקים עד המנגנון"],
    ["t2", "מוכרים שעונים? כתבו ״כספת״"],
  ]) {
    await p.setContent(
      `<style>@font-face{font-family:M;src:url(data:font/woff2;base64,${fs.readFileSync(F).toString("base64")})}body{margin:0;height:200px;display:grid;place-content:center;direction:rtl;font:500 86px/1 M;color:#fff;text-shadow:0 2px 18px #000c;white-space:nowrap}</style>${t}`,
    );
    await p.evaluate(() => document.fonts.ready);
    await p.waitForTimeout(150);
    await p.screenshot({ path: n + ".png", omitBackground: true });
  }
  await p.setContent(
    `<style>@font-face{font-family:M;src:url(data:font/woff2;base64,${fs.readFileSync(F).toString("base64")})}body{margin:0;height:80px;display:grid;place-content:center;direction:rtl;font:500 32px/1 M;color:#ffffffc4;text-shadow:0 1px 8px #000}</style>קונספט בהדמיה. אין קשר למותגים המוצגים.`,
  );
  await p.setViewportSize({ width: 1080, height: 80 });
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(150);
  await p.screenshot({ path: "t3.png", omitBackground: true });
  await b.close();
})();
