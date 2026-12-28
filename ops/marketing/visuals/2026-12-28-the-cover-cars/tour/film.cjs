/* eslint-disable @typescript-eslint/no-require-imports */
// Films the tour on a clock of its own, so a slow machine still gives smooth motion.
const fs = require("fs"),
  site = require("./site.cjs");
(async () => {
  const p = await site(
    { width: 432, height: 800 },
    { ctx: { hasTouch: true, isMobile: true } },
  );
  await p.until(
    () =>
      document.body.dataset.ready && !document.querySelector("#go").disabled,
    60000,
  );
  await p.addInitScript(() => {
    let t = 0,
      q = [];
    window.requestAnimationFrame = (f) => q.push(f);
    performance.now = () => t;
    window.__tick = () => {
      t += 1000 / 60;
      const l = q;
      q = [];
      for (const f of l) f(t);
    };
  });
  await p.reload();
  await p.until(() => {
    return (
      document.body.dataset.ready && !document.querySelector("#go").disabled
    );
  }, 60000);
  let n = 0;
  const run = async (sec, each) => {
    for (let i = 0; i < sec * 30; i++) {
      if (each) await each(i / (sec * 30));
      await p.evaluate(() => {
        __tick();
        __tick();
      });
      fs.writeFileSync(
        `film/${String(n++).padStart(4, 0)}.jpg`,
        await p.screenshot({ type: "jpeg", quality: 88 }),
      );
    }
  };
  const ev = (type, x, y) =>
      p.evaluate(
        ([type, x, y]) => {
          const c = document.querySelector("#c");
          c.setPointerCapture = () => {};
          c.dispatchEvent(
            new PointerEvent(type, {
              pointerId: 1,
              pointerType: "touch",
              clientX: x,
              clientY: y,
              bubbles: true,
            }),
          );
        },
        [type, x, y],
      ),
    glide = (x0, y0, x1, y1) => async (u) => {
      if (u === 0) await ev("pointerdown", x0, y0);
      const e = u * u * (3 - 2 * u);
      await ev("pointermove", x0 + (x1 - x0) * e, y0 + (y1 - y0) * e);
    };
  await run(1.6);
  await run(1.1, glide(120, 300, 330, 300));
  await ev("pointerup", 330, 300);
  await run(0.3);
  await p.evaluate(() => document.querySelector('#map [data-i="2"]').click());
  await run(2.9);
  await run(2.4, glide(330, 330, 90, 330));
  await ev("pointerup", 90, 330);
  await run(0.5);
  await p.evaluate(() => document.querySelector("#next").click());
  await run(2.8);
  await p.evaluate(() => document.querySelector("#next").click());
  await run(2.9);
  await p.evaluate(() => document.querySelector("#go").click());
  await run(4.2);
  console.log(n, p.bad);
  await p.end();
})().catch((e) => {
  console.log(e.message);
  process.exit(1);
});
