/* eslint-disable @typescript-eslint/no-require-imports */
// Text cards of the vertical video as transparent PNGs.
const { chromium } = require("playwright"),
  fs = require("fs");
const F =
    "node_modules/@fontsource/bellefair/files/bellefair-hebrew-400-normal.woff2",
  G = F.replace("hebrew", "latin"),
  b64 = (f) => fs.readFileSync(f).toString("base64");
(async () => {
  const b = await chromium.launch(),
    p = await b.newPage({ viewport: { width: 1080, height: 360 } });
  const T = [
    ["t0", "נוגעים בטלפון.", "והחנות נדלקת."],
    ["t1", "ככה נראית חנות", "שאי אפשר לשכוח."],
    ["t2", "רוצים כזאת?", "כתבו ״בושם״"],
  ];
  for (const [n, a, c] of T) {
    await p.setContent(
      `<style>@font-face{font-family:B;src:url(data:font/woff2;base64,${b64(F)})}@font-face{font-family:C;src:url(data:font/woff2;base64,${b64(G)})}body{margin:0;height:360px;display:grid;place-content:center;text-align:center;direction:rtl;font:104px/1.06 B,C,serif;color:#fbf6ee;text-shadow:0 2px 24px #000b}</style><div>${a}<br>${c}</div>`,
    );
    await p.evaluate(() => document.fonts.ready);
    await p.waitForTimeout(150);
    await p.screenshot({ path: n + ".png", omitBackground: true });
  }
  await b.close();
})();
