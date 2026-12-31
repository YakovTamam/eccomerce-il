/* eslint-disable @typescript-eslint/no-require-imports */
// node jr.cjs out.png width height T,T,... [columns] [cell width] : pictures of the flight at given places
const { chromium } = require("playwright"), http = require("http"), fs = require("fs"), { execFileSync } = require("child_process"); const [out, w, h, ts, cols = 3, cw = 640] = process.argv.slice(2);
(async () => {
  const D = process.env.DIST || __dirname + "/dist", srv = http.createServer((q, r) => { const f = D + (q.url === "/" ? "/index.html" : q.url.split("?")[0]); if (!fs.existsSync(f)) return r.writeHead(404).end(); r.setHeader("content-type", f.endsWith("html") ? "text/html" : f.endsWith("json") ? "application/json" : f.endsWith("webp") ? "image/webp" : "image/avif"); r.end(fs.readFileSync(f)); }).listen(0);
  const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }), p = await b.newPage({ viewport: { width: +w, height: +h } }); p.on("pageerror", (e) => console.log("ERR", e.message)); p.on("console", (m) => m.type() === "error" && console.log("console", m.text().slice(0, 600))); await p.addInitScript(() => { window.__dpr = 1; window.__norender = true; }); await p.goto(`http://localhost:${srv.address().port}/`);
  await p.waitForFunction(() => window.__table?.fly?.ready, null, { timeout: 40000 }); await p.evaluate(() => { window.__stop = true; }); await p.waitForTimeout(300); const fs2 = [];
  let i = 0; for (const T of ts.split(",").map(Number)) { await p.evaluate(async (T) => { const f = __table.fly; for (let k = 0; k < 60; k++) { f.keep(T, 0.1); await new Promise((r) => setTimeout(r, 30)); } window.__norender = false; const c = document.querySelector("canvas"); __table.at = T; __table.film(T, 3); await new Promise((r) => setTimeout(r, 60)); }, T); const n = `/tmp/jr${process.pid}-${i++}.png`; await p.screenshot({ path: n }); fs2.push(n); }
  await b.close(); srv.close(); execFileSync("python3", ["-c", `import sys
from PIL import Image
I=[Image.open(f).convert("RGB") for f in sys.argv[4:]]; c=int(sys.argv[2]); w=int(sys.argv[3]); h=I[0].height*w//I[0].width; S=Image.new("RGB",(w*c,h*-(-len(I)//c)))
[S.paste(i.resize((w,h)),(k%c*w,k//c*h)) for k,i in enumerate(I)]; S.save(sys.argv[1])`, out, cols, cw, ...fs2]); fs2.forEach((f) => fs.unlinkSync(f));
})();
