/* eslint-disable @typescript-eslint/no-require-imports */
// node s.cjs out.png w h pos,pos.. [dpr] : pictures at given places of the table
const { chromium } = require("playwright"),
  http = require("http"),
  fs = require("fs");
(async () => {
  const [, , out, w, h, ps, d] = process.argv,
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
  const b = await chromium.launch({
      args: [
        "--use-gl=angle",
        "--use-angle=swiftshader",
        "--enable-unsafe-swiftshader",
      ],
    }),
    p = await b.newPage({
      viewport: { width: +w, height: +h },
      deviceScaleFactor: +(d || 1),
    });
  p.on("console", (m) => console.log(m.text()));
  p.on("pageerror", (e) => console.log("ERR", e.message));
  await p.addInitScript(() => (window.__dpr = window.devicePixelRatio));
  await p.goto(`http://localhost:${srv.address().port}/`);
  await p.waitForFunction(
    () => window.__table && __table.state.every((s) => s === 2),
    null,
    { timeout: 90000 },
  );
  let i = 0;
  for (const x of ps.split(",")) {
    await p.evaluate(
      (x) =>
        new Promise((ok) => {
          window.__stop = true;
          setTimeout(() => {
            __table.pos = x;
            __table.on = 1;
            let t = performance.now();
            window.__norender = true;
            for (let k = 0; k < 30; k++) __table.frame((t += 40));
            __table.pos = x;
            window.__norender = false;
            requestAnimationFrame(() => {
              __table.frame(t + 16);
              requestAnimationFrame(() => requestAnimationFrame(ok));
            });
          }, 200);
        }),
      +x,
    );
    await p.screenshot({ path: out.replace(".png", `_${i++}.png`) });
  }
  await b.close();
  srv.close();
})();
