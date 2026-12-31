/* eslint-disable @typescript-eslint/no-require-imports */
// node vid.cjs outdir part parts : the opening and a walk along the table, one picture per frame (30 a second)
const { chromium } = require("playwright"),
  http = require("http"),
  fs = require("fs");
(async () => {
  const [, , out, a, n] = process.argv,
    FR = 450,
    stops = { 225: 3, 325: 4 },
    srv = http
      .createServer((q, r) => {
        const f =
          __dirname +
          "/" +
          (process.env.DIST || "dist") +
          (q.url === "/" ? "/index.html" : q.url);
        if (!fs.existsSync(f)) return r.writeHead(404).end();
        r.setHeader(
          "content-type",
          f.endsWith("html") ? "text/html" : "image/avif",
        );
        r.end(fs.readFileSync(f));
      })
      .listen(0);
  fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch({
      args: [
        "--use-gl=angle",
        "--use-angle=swiftshader",
        "--enable-unsafe-swiftshader",
      ],
    }),
    p = await b.newPage({
      viewport: { width: 1280, height: 720 },
      deviceScaleFactor: 1.5,
    });
  await p.addInitScript(() => (window.__dpr = 1.5));
  await p.goto(`http://localhost:${srv.address().port}/`);
  await p.waitForFunction(
    () => window.__table && __table.state.every((s) => s === 2),
    null,
    { timeout: 60000 },
  );
  await p.evaluate(
    () =>
      new Promise((ok) => {
        window.__stop = true;
        setTimeout(() => {
          __table.pos = 2;
          __table.on = 0;
          __table.at = -1;
          __table.wait = 0;
          document.documentElement.classList.add("opening");
          document.documentElement.classList.remove("lit");
          window.T0 = performance.now() + 9000;
          window.__norender = true;
          __table.frame(window.T0 - 33);
          __table.wait = 0;
          ok();
        }, 200);
      }),
  );
  await p.waitForTimeout(1200);
  const from = Math.floor((FR * a) / n),
    to = Math.floor((FR * (+a + 1)) / n);
  for (let f = 0; f < to; f++) {
    await p.evaluate(
      ([f, go, draw]) =>
        new Promise((ok) => {
          if (go !== undefined) __table.go(go);
          window.__norender = !draw;
          const step = () => {
            __table.frame(window.T0 + f * 33.333);
            for (const x of document.getAnimations()) {
              x.pause();
              x.__t = (x.__t || 0) + 33.333;
              if (x.__t >= x.effect.getComputedTiming().endTime) x.finish();
              else x.currentTime = x.__t;
            }
            ok();
          };
          if (draw) requestAnimationFrame(step);
          else step();
        }),
      [f, stops[f], f >= from],
    );
    if (f >= from)
      await p.screenshot({
        path: `${out}/${String(f).padStart(4, "0")}.jpg`,
        type: "jpeg",
        quality: 94,
      });
  }
  await b.close();
  srv.close();
})();
