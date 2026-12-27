/* eslint-disable @typescript-eslint/no-require-imports */
const { chromium } = require("playwright");
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1080, height: 2280 } });
  await p.goto("file://" + process.cwd() + "/ui.html");
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(300);
  await p.screenshot({ path: "ui.png" });
  await p.evaluate(() => document.querySelector(".n").remove());
  await p.screenshot({ path: "ui0.png" });
  await b.close();
})();
