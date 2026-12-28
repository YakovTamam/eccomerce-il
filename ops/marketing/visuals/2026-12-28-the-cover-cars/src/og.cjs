/* eslint-disable @typescript-eslint/no-require-imports */
const site = require("./site.cjs");
(async () => {
  const p = await site({ width: 1200, height: 630 });
  await p.until(() => !document.querySelector("#go").disabled);
  await p.addStyleTag({
    content:
      "#bar,.nav,#cr,header{visibility:hidden}header{justify-content:center!important}h1{font-size:44px!important}",
  });
  await p.locator("#go").evaluate((b) => b.click());
  await p.waitForTimeout(500);
  let i = 0;
  const t = Date.now();
  while (
    Date.now() - t < 45000 &&
    (await p.evaluate(() => document.body.dataset.state)) !== "open"
  ) {
    await p.screenshot({ path: `img/og${String(i++).padStart(2, 0)}.png` });
    await p.waitForTimeout(500);
  }
  console.log(i);
  await p.end();
})();
