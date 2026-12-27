/* eslint-disable @typescript-eslint/no-require-imports */
const { chromium } = require("playwright"),
  fs = require("fs");
const f = (p) =>
  "data:font/woff2;base64," +
  fs.readFileSync("node_modules/@fontsource/" + p).toString("base64");
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1305, height: 715 } });
  await p.setContent(
    `<style>@font-face{font-family:K;src:url(${f("karantina/files/karantina-hebrew-700-normal.woff2")})}body{margin:0;background:#000;color:#fff;font:700 780px/715px K;text-align:center;direction:rtl;overflow:hidden}span{display:inline-block;transform:translateY(-14px) scaleX(1.1)}</style><span>דרום</span>`,
  );
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(200);
  await p.screenshot({ path: "img/word.png" });
  await b.close();
})();
