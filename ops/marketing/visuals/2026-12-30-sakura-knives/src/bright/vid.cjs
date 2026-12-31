/* eslint-disable @typescript-eslint/no-require-imports */
// node vid.cjs outdir w h dpr part parts [from to] : the journey and a walk along the table, one picture per frame (30 a second)
const { chromium } = require("playwright"), http = require("http"), fs = require("fs");
const [, , out, w, h, dpr, a, n, lo, hi] = process.argv, CUT = 1.06, END = 1.62, clamp = (v, p, q) => Math.min(q, Math.max(p, v)), sm = (p, q, x) => { const t = clamp((x - p) / (q - p), 0, 1); return t * t * (3 - 2 * t); };
const pace = (T) => (T < 0.12 ? 0.042 : T < 0.8 ? 0.062 : T < 1 ? 0.052 : T < CUT ? 0.035 : 0.1), way = []; let T = 0, v = 0;   // the same rhythm as the page
while (T < END) { way.push(T); v += (pace(T) * sm(0, 1.2, way.length / 30) - v) * Math.min(1, 7 / 30); T += v / 30; }
const M = way.length, FR = M + 285, stops = { [M + 105]: 3, [M + 195]: 4 };
if (!out) { console.log(FR, M); process.exit(); }
(async () => {
  const D = process.env.DIST || __dirname + "/dist", type = { html: "text/html", json: "application/json", webp: "image/webp", avif: "image/avif" }, srv = http.createServer((q, r) => { const f = D + (q.url === "/" ? "/index.html" : q.url.split("?")[0]); if (!fs.existsSync(f)) return r.writeHead(404).end(); r.setHeader("content-type", type[f.split(".").pop()] || "text/plain"); r.end(fs.readFileSync(f)); }).listen(0); fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }), p = await b.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: +dpr }); p.on("pageerror", (e) => console.log("ERR", e.message));
  await p.addInitScript((d) => { window.__dpr = d; window.__norender = true; }, +dpr); await p.goto(`http://localhost:${srv.address().port}/`); await p.waitForFunction(() => window.__table?.fly?.ready && __table.fly.size === 61, null, { timeout: 60000 });
  const from = lo ? +lo : Math.floor((FR * a) / n), to = hi ? +hi : Math.floor((FR * (+a + 1)) / n);
  await p.evaluate(() => { window.__stop = true; document.documentElement.classList.add("flying"); window.T0 = performance.now() + 9000; }); await p.waitForTimeout(300);
  await p.addStyleTag({ content: "#skip,#l0,#l1{transition:none!important}" });
  for (let f = Math.min(from, M); f < to; f++) {
    if (f < M) {
      await p.evaluate(async ([T, t]) => { const F = __table.fly, x = Math.min(T, 1) * 60, i = Math.floor(x), need = [i, Math.min(60, i + 1)]; for (let k = 0; k < 200 && !need.every((q) => F.live.includes(q)); k++) { F.keep(T, 0.06); await new Promise((r) => setTimeout(r, 15)); } window.__norender = false; await new Promise((r) => requestAnimationFrame(r)); __table.film(T, t); }, [way[f], f / 30]);
    } else {
      if (f === M) await p.evaluate(async () => { __table.skip(); for (let k = 0; k < 400 && !__table.state.every((s) => s === 2); k++) { __table.pos = k % 5; __table.frame(window.T0 - 33); await new Promise((r) => setTimeout(r, 40)); } __table.pos = 2; __table.on = 0; document.documentElement.classList.remove("lit"); });
      await p.evaluate(([f, go, draw]) => new Promise((ok) => { if (go !== undefined) __table.go(go); window.__norender = !draw; const step = () => { __table.frame(window.T0 + f * 33.333); for (const x of document.getAnimations()) { x.pause(); x.__t = (x.__t || 0) + 33.333; if (x.__t >= x.effect.getComputedTiming().endTime) x.finish(); else x.currentTime = x.__t; } ok(); }; if (draw) requestAnimationFrame(step); else step(); }), [f, stops[f], f >= from]);
    }
    if (f >= from) await p.screenshot({ path: `${out}/${String(f).padStart(4, "0")}.jpg`, type: "jpeg", quality: 94 });
  }
  await b.close(); srv.close();
})();
