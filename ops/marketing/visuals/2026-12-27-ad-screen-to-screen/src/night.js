/* eslint-disable @typescript-eslint/no-require-imports */
const { chromium } = require("playwright");
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1080, height: 2280 } });
  await p.goto("file://" + process.cwd() + "/night.html");
  await p.evaluate(() => window.st("א", "1", 5));
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(400);
  let i = 0;
  for (const a of [
    ["יום חמישי", "21:49", 0],
    ["יום חמישי", "21:49", 1],
    ["יום שישי", "00:47", 2],
    ["יום שישי", "02:20", 3],
    ["יום שישי", "04:05", 4],
    ["יום שישי", "05:31", 5],
    ["יום שישי", "07:02", 5],
  ]) {
    await p.evaluate((a) => window.st(...a), a);
    await p.screenshot({ path: `g${i++}.png` });
  }
  await b.close();
})();
