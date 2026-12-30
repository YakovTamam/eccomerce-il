// Records a site at a fixed 30 fps on its own clock. node rec.mjs <site folder> <plan.json> <out dir> <from> <to>
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const [, , S, PF, OUT, A, B] = process.argv;
const plan = JSON.parse(fs.readFileSync(PF));
fs.mkdirSync(OUT, { recursive: true });
const T = {
  html: "text/html",
  js: "text/javascript",
  css: "text/css",
  webp: "image/webp",
  jpg: "image/jpeg",
  woff2: "font/woff2",
  json: "application/json",
};
const srv = http
  .createServer((q, r) => {
    let p = path.join(S, decodeURI(q.url.split("?")[0]));
    if (p.endsWith("/")) p += "index.html";
    if (!fs.existsSync(p)) {
      r.writeHead(404);
      return r.end();
    }
    r.writeHead(200, { "content-type": T[p.split(".").pop()] || "text/plain" });
    fs.createReadStream(p).pipe(r);
  })
  .listen(0);
const b = await chromium.launch({
  args: [
    "--use-gl=angle",
    "--use-angle=swiftshader",
    "--enable-unsafe-swiftshader",
  ],
});
const p = await (
  await b.newContext({
    viewport: { width: 1280, height: 720 },
    deviceScaleFactor: 1.5,
  })
).newPage();
p.setDefaultTimeout(60000);
p.on("pageerror", (e) => console.log("ERR", e.message));
let open = 0;
p.on("request", () => open++);
for (const n of ["requestfinished", "requestfailed"]) p.on(n, () => open--);
await p.addInitScript(() => {
  let now = 1000,
    id = 1;
  const raf = new Map(),
    tm = new Map(),
    real = { st: window.setTimeout.bind(window) };
  const d0 = Date.now();
  window.__real = real;
  performance.now = () => now;
  Date.now = () => d0 + now;
  window.requestAnimationFrame = (f) => (raf.set(++id, f), id);
  window.cancelAnimationFrame = (i) => raf.delete(i);
  window.setTimeout = (f, ms = 0, ...a) => (
    tm.set(++id, { f, at: now + ms, a }),
    id
  );
  window.setInterval = (f, ms = 0, ...a) => (
    tm.set(++id, { f, at: now + ms, a, ev: ms }),
    id
  );
  window.clearTimeout = window.clearInterval = (i) => tm.delete(i);
  const seen = new WeakMap();
  window.__step = (ms) => {
    now += ms;
    for (const [i, t] of [...tm])
      if (t.at <= now && tm.has(i)) {
        t.ev ? (t.at += t.ev) : tm.delete(i);
        t.f(...t.a);
      }
    const q = [...raf];
    raf.clear();
    for (const [, f] of q) f(now);
    for (const a of document.getAnimations()) {
      if (!seen.has(a)) {
        seen.set(a, now);
        a.pause();
      }
      const t = now - seen.get(a),
        e = a.effect.getComputedTiming().endTime;
      t >= e ? a.finish() : (a.currentTime = t);
    }
  };
});
await p.goto(`http://localhost:${srv.address().port}/${plan.start || ""}`);
const settle = async () => {
  do {
    await p.evaluate(
      () =>
        new Promise((r) => {
          const c = new MessageChannel();
          let n = 0;
          c.port1.onmessage = () => (++n < 6 ? c.port2.postMessage(0) : r());
          c.port2.postMessage(0);
        }),
    );
  } while (open > 0 && (await new Promise((r) => setTimeout(r, 15)), true));
};
for (let i = 0; i < (plan.warm || 240); i++) {
  await p.evaluate(() => __step(33.333));
  if (i % 6 === 0) await settle();
}
await p.evaluate(() => {
  const C = document.createElement("div");
  C.id = "cur";
  C.style.cssText =
    "position:fixed;z-index:99;left:0;top:0;pointer-events:none;filter:drop-shadow(0 2px 4px #0009)";
  C.innerHTML =
    '<svg viewBox="0 0 24 24" width="30" height="30"><path d="M4 2l15 12.5-7 .8 4 7.2-3 1.6-3.900-7.300L4 21.500z" fill="#fff" stroke="#111" stroke-width="1.300"/></svg>';
  document.body.append(C);
});
const E = plan.events;
let k = 0,
  from = plan.cursor || [760, 330],
  to = null,
  st = 0,
  press = 0;
const F = Math.round(plan.length * 30),
  ez = (t) => t * t * (3 - 2 * t);
for (let f = 0; f < Math.min(F, +B || F); f++) {
  const e = E[k];
  if (e && !to && f >= Math.round(e.t * 30) - (e.lead || 20)) {
    to = await p.evaluate(
      ([q, i]) => {
        const n = [...document.querySelectorAll(q)][i || 0];
        const r = n?.getBoundingClientRect();
        return (
          r?.width &&
          !document.body.className.match(/moving|opening/) && [
            r.x + r.width * 0.5,
            r.y + r.height * 0.55,
          ]
        );
      },
      [e.on, e.i],
    );
    st = f;
    if (to) e.n = Math.max(Math.round(e.t * 30), f + 16);
  }
  let q = from;
  if (to) {
    const n = e.n,
      u = ez(Math.min(1, (f - st) / Math.max(1, n - 3 - st)));
    q = [
      from[0] + (to[0] - from[0]) * u,
      from[1] + (to[1] - from[1]) * u - Math.sin(u * Math.PI) * 18,
    ];
    if (f >= n) {
      await p.evaluate(
        ([q, i]) => [...document.querySelectorAll(q)][i || 0].click(),
        [e.on, e.i],
      );
      from = q = to;
      to = null;
      k++;
      press = 1;
      console.log("CLICK", f);
    }
  }
  await p.evaluate(
    ([q, s, w]) => {
      document.querySelector("#cur").style.transform =
        `translate(${q[0] - 5}px,${q[1] - 3}px) scale(${s})`;
      const c = document.querySelector("#view");
      if (w && c)
        window.dispatchEvent(
          new PointerEvent("pointermove", {
            bubbles: true,
            pointerType: "mouse",
            clientX: q[0],
            clientY: q[1],
          }),
        );
    },
    [q, 1 - press * 0.22, f % 2 === 0],
  );
  press *= 0.8;
  await settle();
  await p.evaluate(() => __step(33.3333));
  await settle();
  if (f >= (+A || 0))
    await p.screenshot({
      path: `${OUT}/${String(f).padStart(4, "0")}.jpg`,
      type: "jpeg",
      quality: 94,
      animations: "allow",
      caret: "hide",
    });
}
console.log("REC", A, B, "events", k, "/", E.length);
await b.close();
srv.close();
