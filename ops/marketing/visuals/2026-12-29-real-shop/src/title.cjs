/* eslint-disable @typescript-eslint/no-require-imports */
const { chromium } = require("playwright"),
  fs = require("fs");
(async () => {
  const [, , src, out] = process.argv;
  const b = await chromium.launch(),
    p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  const f = (n) =>
    fs
      .readFileSync("/home/user/eccomerce-il/assets/fonts/" + n)
      .toString("base64");
  await p.setContent(`<html dir=rtl lang=he><style>@font-face{font-family:H;font-weight:800;src:url(data:font/ttf;base64,${f("Heebo-ExtraBold.ttf")})}body{margin:0;width:1080px;height:1920px;background:url(data:image/png;base64,${fs.readFileSync(src).toString("base64")}) center/cover;position:relative;font-family:H}
h1{position:absolute;inset-inline:0;top:190px;margin:0;text-align:center;font-weight:800;font-size:96px;line-height:1.08;color:#fff;letter-spacing:-1px;text-shadow:0 3px 0 rgba(10,25,22,.55),0 10px 34px rgba(5,15,13,.75)}</style><div style="position:absolute;inset:0 0 auto 0;height:640px;background:linear-gradient(rgba(6,20,17,.86),rgba(6,20,17,.72) 58%,transparent)"></div><h1>אם האתר שלכם<br>היה חנות אמיתית</h1></html>`);
  await p.evaluate(() => document.fonts.ready);
  await p.screenshot({ path: out, type: "jpeg", quality: 92 });
  await b.close();
})();
