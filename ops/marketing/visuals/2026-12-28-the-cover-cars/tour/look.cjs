/* eslint-disable @typescript-eslint/no-require-imports */
const site = require("./site.cjs");
const [w, h, t] = process.argv.slice(2);
(async () => {
  const tall = +w < 600,
    p = await site(
      { width: +w, height: +h },
      {
        ctx: {
          reducedMotion: "reduce",
          ...(tall ? { hasTouch: true, isMobile: true } : {}),
        },
      },
    );
  await p.until(() => document.body.dataset.ready);
  await p.waitForTimeout(2500);
  let n = 0;
  const shot = async () => p.screenshot({ path: `img/t${t}${n++}.png` });
  await shot();
  for (const i of [2, 0, 1, 3]) {
    await p.locator(`#map [data-i="${i}"]`).click();
    await p.until(
      () =>
        document.body.dataset.at === "1" &&
        !document.querySelector("#go").disabled,
    );
    await p.waitForTimeout(1500);
    await shot();
    await p.locator("#leave").click();
    await p.waitForTimeout(200);
  }
  console.log(p.bad);
  await p.end();
})().catch((e) => {
  console.log(e.message);
  process.exit(1);
});
