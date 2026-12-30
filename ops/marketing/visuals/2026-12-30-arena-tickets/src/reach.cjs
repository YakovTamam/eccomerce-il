/* eslint-disable @typescript-eslint/no-require-imports */
// Every area, every screen: how many free places can really be pressed (on screen, not under the bars). node reach.cjs
const { chromium } = require("playwright");
(async () => {
  const b = await chromium.launch({
    args: [
      "--use-gl=angle",
      "--use-angle=swiftshader",
      "--enable-unsafe-swiftshader",
    ],
  });
  let bad = 0;
  await Promise.all(
    [
      ["desktop", 1280, 720],
      ["wide", 1920, 1080],
      ["tablet", 820, 1180],
      ["phone", 390, 844],
      ["land", 844, 390],
    ].map(async ([n, w, h]) => {
      const p = await (
        await b.newContext({
          viewport: { width: w, height: h },
          reducedMotion: "reduce",
        })
      ).newPage();
      await p.addInitScript(() => {
        window.__t = 0;
        window.__dpr = 0.2;
        window.__stop = 1;
        window.__norender = true;
      });
      await p.goto("file://" + __dirname + "/dist/index.html");
      const r = await p.evaluate(() => {
        const H = __hall,
          out = {},
          low = [];
        let k = 0;
        H.frame(1);
        for (const B of H.blocks) {
          H.toBlock(B);
          H.frame((k += 100));
          const top = document
              .querySelector("#back")
              .getBoundingClientRect().bottom,
            bar = document.querySelector("#bar").getBoundingClientRect();
          let ok = 0;
          for (const s of B.freeL) {
            const a = H.where2d({
              x: s.x,
              y: s.y + (B.tier.kind === "stand" ? 1.3 : 0.6),
              z: s.z,
            });
            if (
              a[0] > 12 &&
              a[0] < innerWidth - 12 &&
              a[1] > top &&
              a[1] < innerHeight - 20 &&
              !(a[1] > bar.top - 4 && a[0] > bar.left && a[0] < bar.right)
            )
              ok++;
          }
          const o = (out[B.tier.id] ||= [0, 0]);
          o[0] += ok;
          o[1] += B.free;
          if (ok / B.free < 0.75) low.push(`${B.label}:${ok}/${B.free}`);
          H.toHome();
          H.frame((k += 100));
        }
        return {
          share: Object.fromEntries(
            Object.entries(out).map(([k, v]) => [
              k,
              Math.round((v[0] / v[1]) * 100),
            ]),
          ),
          low: low.length,
          eg: low.slice(0, 5),
          none: low.filter((q) => /:0\//.test(q)).length,
        };
      });
      if (r.none || r.low) bad++;
      console.log(n, JSON.stringify(r));
    }),
  );
  await b.close();
  console.log(bad ? "NOT YET" : "ALL REACHABLE");
})();
