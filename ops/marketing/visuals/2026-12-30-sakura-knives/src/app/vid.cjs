/* eslint-disable @typescript-eslint/no-require-imports */
// node vid.cjs outdir part parts : a walk along the table, one picture per frame (30 a second)
const { chromium } = require("playwright"),
  http = require("http"),
  fs = require("fs");
(async () => {
  const [, , out, a, n] = process.argv,
    FR = 510,
    stops = [0, 1, 2, 3, 4],
    srv = http
      .createServer((q, r) => {
        const f = __dirname + "/dist" + (q.url === "/" ? "/index.html" : q.url);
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
          __table.pos = 0;
          __table.on = 1;
          window.__norender = true;
          for (let k = 0; k < 60; k++)
            __table.frame(performance.now() + k * 40);
          __table.on = 0;
          window.T0 = performance.now() + 9000;
          ok();
        }, 200);
      }),
  );
  const from = Math.floor((FR * a) / n),
    to = Math.floor((FR * (+a + 1)) / n);
  for (let f = 0; f < to; f++) {
    const s = Math.floor(f / 102);
    await p.evaluate(
      ([f, go, draw]) =>
        new Promise((ok) => {
          if (go >= 0) __table.go(go);
          window.__norender = !draw;
          const step = () => {
            __table.frame(window.T0 + f * 33.333);
            ok();
          };
          if (draw)
            requestAnimationFrame(() => {
              step();
            });
          else step();
        }),
      [f, f % 102 === 0 ? stops[s] : -1, f >= from],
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
