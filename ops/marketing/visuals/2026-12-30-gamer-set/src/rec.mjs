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
if (plan.init) await p.addInitScript(plan.init);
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
await p.addStyleTag({
  content: ":focus-visible{outline:none!important}#rem{display:none!important}",
});
await p.evaluate(() => {
  const C = document.createElement("div");
  C.id = "cur";
  C.style.cssText =
    "position:fixed;z-index:99;left:0;top:0;pointer-events:none;filter:drop-shadow(0 2px 4px #0009)";
  C.innerHTML =
    '<svg viewBox="0 0 24 24" width="46" height="46" style="display:block"><path d="M4 2l15 12.5-7 .8 4 7.2-3 1.6-3.900-7.300L4 21.500z" fill="#fff" stroke="#111" stroke-width="1.300"/></svg>';
  document.body.append(C);
  // what a press looks like: a dot under the pointer and a ring that opens
  const K = document.createElement("div");
  K.id = "ring";
  K.style.cssText =
    "position:fixed;z-index:98;left:0;top:0;width:100px;height:100px;margin:-50px;border-radius:50%;pointer-events:none;opacity:0;box-sizing:border-box";
  document.body.append(K); // above open dialogs too
  for (const n of [K, C]) {
    n.popover = "manual";
    n.style.cssText +=
      ";margin:0;padding:0;border:0;background:none;overflow:visible;inset:auto;left:0;top:0;color:inherit";
  }
  K.style.margin = "-50px";
  window.__top = () => {
    const d = document.querySelectorAll("dialog[open]").length;
    if (window.__dl !== d) {
      window.__dl = d;
      for (const n of [K, C]) {
        if (n.matches(":popover-open")) n.hidePopover();
        n.showPopover();
      }
    }
  };
  __top();
});
let at = null,
  drag = null,
  hv = null;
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
  const rest = 5;
  if (e && !to && f >= Math.round(e.t * 30) - (e.lead || 20)) {
    to = e.at
      ? await p.evaluate((j) => (0, eval)(j), e.at)
      : await p.evaluate(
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
  if (plan.hover && f === 0)
    hv = await p.evaluate(
      (l) => l.map((h) => [h.t * 30, ...(0, eval)(h.at)]),
      plan.hover,
    );
  let q = from;
  // glides over a few things before the first press, resting a moment on each
  if (hv && !to && k === 0) {
    const i = hv.findLastIndex((h) => f >= h[0]),
      a = hv[Math.max(0, i)],
      n = hv[i + 1];
    if (i >= 0) {
      const u = n
        ? ez(
            Math.max(
              0,
              Math.min(
                1,
                (f - a[0] - (n[0] - a[0]) * 0.3) / ((n[0] - a[0]) * 0.7),
              ),
            ),
          )
        : 0;
      q = from = n
        ? [a[1] + (n[1] - a[1]) * u, a[2] + (n[2] - a[2]) * u]
        : [a[1], a[2]];
    }
  }
  if (to) {
    const n = e.n,
      u = ez(Math.min(1, (f - st) / Math.max(1, n - rest - st)));
    q = [
      from[0] + (to[0] - from[0]) * u,
      from[1] + (to[1] - from[1]) * u - Math.sin(u * Math.PI) * 18,
    ];
    if (f >= n) {
      await p.mouse.move(...to);
      if (e.at) {
        await p.mouse.down();
        if (e.drag) drag = [f, ...to, ...e.drag];
        else await p.mouse.up();
      } else
        await p.evaluate(
          ([q, i]) => [...document.querySelectorAll(q)][i || 0].click(),
          [e.on, e.i],
        );
      at = [f, ...to];
      from = q = to;
      to = null;
      k++;
      press = 1;
      console.log("CLICK", f);
    }
  }
  if (drag) {
    const u = Math.min(1, (f - drag[0]) / drag[5]),
      w = u < 0.5 ? ez(u * 2) : 1 - (drag[6] ?? 1) * ez(u * 2 - 1);
    q = from = [drag[1] + drag[3] * w, drag[2] + drag[4] * w];
    if (u >= 1) {
      await p.mouse.move(...q);
      await p.mouse.up();
      drag = null;
    }
  }
  await p.mouse.move(q[0], q[1]);
  const u = at ? (f - at[0]) / 17 : 2;
  const lit = await p.evaluate(
    ([q, s, u, a]) => {
      __top();
      document.querySelector("#cur").style.transform =
        `translate(${q[0] - 8}px,${q[1] - 4}px) scale(${s})`;
      const K = document.querySelector("#ring");
      if (u <= 1) {
        const e = 1 - (1 - u) ** 3;
        K.style.transform = `translate(${a[1]}px,${a[2]}px) scale(${0.22 + 0.95 * e})`;
        K.style.border = `${7 - 4 * e}px solid #fff`;
        K.style.background = `rgba(255,255,255,${0.5 * (1 - u) ** 2})`;
        K.style.boxShadow = "0 0 0 1.5px #0007, inset 0 0 0 1.5px #0005";
        K.style.opacity = u < 0.45 ? 1 : (1 - u) / 0.55;
      } else K.style.opacity = 0;
      return [...document.querySelectorAll("#niches button")].indexOf(
        document.elementFromPoint(q[0], q[1]),
      );
    },
    [q, 1 - press * 0.25, u, at],
  );
  if (lit >= 0) console.log("LIT", f, lit);
  press *= 0.8;
  if (plan.skip)
    await p.evaluate(
      (v) => {
        window.__norender = v;
      },
      f < (+A || 0) - 1,
    );
  await settle();
  await p.evaluate(() => __step(33.3333));
  await settle();
  if (f >= (+A || 0)) {
    await p.evaluate(() => __top());
    await p.screenshot({
      path: `${OUT}/${String(f).padStart(4, "0")}.jpg`,
      type: "jpeg",
      quality: 94,
      animations: "allow",
      caret: "hide",
    });
  }
}
console.log("REC", A, B, "events", k, "/", E.length);
await b.close();
srv.close();
