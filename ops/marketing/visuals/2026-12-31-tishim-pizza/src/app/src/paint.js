// Draws a pizza from its layers: dough and sauce at five stages of the oven, and every topping as its own picture.
import { TOPPINGS, topping } from "./menu.js";
export const U = 4.2; // units across the canvas; a 30 cm pizza is 3 units wide
const STAGES = [0, 0.35, 0.7, 1, 1.25], cache = new Map();
export const watch = { load: () => {} };
export function pic(name) {
  let m = cache.get(name);
  if (!m) {
    m = new Image(); m.ok = false; m.decoding = "async";
    m.onload = () => { m.ok = true; watch.load(name); };
    m.src = window.__SRC ? window.__SRC(name) : `img/${name}`; cache.set(name, m);
  }
  return m;
}
export const base = (l, b) => pic(`${l}_${String(b).replace(".", "")}.avif`);
export const ready = (names) => Promise.all(names.map((n) => { const m = pic(n); return m.ok ? 0 : new Promise((r) => { m.addEventListener("load", r); m.addEventListener("error", r); }); }));
export const files = (p, bake) => [...new Set([...near(bake).flatMap(([b]) => [`none_${String(b).replace(".", "")}.avif`, ...(p.sauce ? [`${p.sauce}_${String(b).replace(".", "")}.avif`] : [])]), ...Object.keys(p.top).flatMap((id) => VAR(id).map((v) => `${id}_${v}${!topping(id).after && bake > 0.5 ? "b" : "a"}.avif`))])];
export const VAR = (id) => (id === "burrata" ? [0] : topping(id).pour ? [0, 1] : [0, 1, 2, 3, 4]);
const near = (b) => { const i = Math.max(0, STAGES.findLastIndex((s) => s <= b)), j = Math.min(STAGES.length - 1, i + 1); const f = i === j ? 0 : (b - STAGES[i]) / (STAGES[j] - STAGES[i]); return f < 0.004 ? [[STAGES[i], 1]] : [[STAGES[i], 1], [STAGES[j], f]]; };
// a small repeatable dice, so the same pizza always looks the same
export const dice = (s) => () => ((s = (s * 1664525 + 1013904223) >>> 0), s / 4294967296);
/** Where the pieces of one topping lie. `taken` keeps toppings from piling on each other. */
export function scatter(id, o, cm, taken = []) {
  const t = topping(id), k = 30 / cm, r = dice(id.split("").reduce((a, c) => a * 31 + c.charCodeAt(0), 7) + (o.twice ? 5 : 0)), n = Math.max(1, Math.round((t.n * (cm / 30) ** 2 * (o.twice ? 1.75 : 1)) * (o.half && t.n > 1 ? 0.5 : 1))), out = [], R = id === "burrata" ? 0 : ["basil", "rocket", "rosemary"].includes(id) ? 0.92 : id === "eggplant" || id === "egg" ? 0.94 : 1.06, gap = t.gap * k * (o.twice ? 0.78 : 1);
  if (t.pour) return Array.from({ length: o.twice ? 2 : 1 }, (_, i) => ({ id, v: o.half ? 1 : 0, x: 0, y: i * 0.11, a: 0, s: 1 }));
  if (t.n === 1) return Array.from({ length: Math.max(1, Math.min(2, n)) }, (_, i, l = Math.min(2, n)) => ({ id, v: 0, x: (o.half ? 0.55 : l > 1 ? (i ? 0.5 : -0.5) : 0.04) * 1, y: l > 1 ? (i ? 0.2 : -0.2) : 0.03, a: 0, s: k }));
  for (let tries = 0; out.length < n && tries < 9000; tries++) {
    const g = 1 - tries / 11000, a = r() * 6.2832, d = R * Math.sqrt(r()), x = d * Math.cos(a), y = d * Math.sin(a);
    if (o.half && x < 0.12) continue;
    if (out.every((p) => Math.hypot(p.x - x, p.y - y) > gap * g) && (t.z === 0 || taken.every((p) => Math.hypot(p.x - x, p.y - y) > (p.id === "cheese" ? 0 : 0.2 * g * k)))) out.push({ id, v: Math.floor(r() * 5), x, y, a: (r() - 0.5) * 0.4, s: k * (0.92 + r() * 0.16) });
  }
  return out;
}
export const layout = (p) => { const all = []; for (const t of TOPPINGS) if (p.top[t.id]) all.push(...scatter(t.id, p.top[t.id], p.cm, all)); return all; };
let tmp;
/** o: { sauce, mask, bake, pieces, dots, cut: {n, open} } */
export function paint(c, W, o) {
  const k = W / U; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, W);
  const whole = (g) => {
    const w = 3.5 * k, at = (W - w) / 2, st = near(o.bake);
    for (const [b, a] of st) { const m = base("none", b); if (m.ok) { g.globalAlpha = a; g.drawImage(m, at, at, w, w); } } g.globalAlpha = 1;
    if (o.sauce) {
      let src = null; if (!o.mask) { for (const [b, a] of st) { const m = base(o.sauce, b); if (m.ok) { g.globalAlpha = a; g.drawImage(m, at, at, w, w); } } g.globalAlpha = 1; }
      else { tmp ||= document.createElement("canvas"); if (tmp.width !== W) tmp.width = tmp.height = W; const q = tmp.getContext("2d"); q.globalCompositeOperation = "source-over"; q.clearRect(0, 0, W, W); for (const [b, a] of st) { const m = base(o.sauce, b); if (m.ok) { q.globalAlpha = a; q.drawImage(m, at, at, w, w); } } q.globalAlpha = 1; q.globalCompositeOperation = "destination-in"; q.drawImage(o.mask, 0, 0, W, W); src = tmp; }
      if (src) g.drawImage(src, 0, 0);
    }
    for (const d of o.dots || []) { const x = W / 2 + d.x * k, y = W / 2 + d.y * k, r = d.r * k, f = g.createRadialGradient(x, y, 0, x, y, r); f.addColorStop(0, `rgba(40,8,0,${d.a})`); f.addColorStop(1, "rgba(40,8,0,0)"); g.fillStyle = f; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
    for (const p of o.pieces) piece(g, p, W / 2 + p.x * k, W / 2 + p.y * k, k * p.s * (p.pop || 1), o.bake, p.o ?? 1);
  };
  if (!o.cut || !o.cut.n) return whole(c);
  const sheet = document.createElement("canvas"); sheet.width = sheet.height = W; const key = o.cut.sheet; let s = key?.canvas; if (!s) { s = sheet; whole(s.getContext("2d")); if (key) key.canvas = s; }
  if (o.cut.open < 0.01) return c.drawImage(s, 0, 0);
  // the knife: a dark line on the pizza only, never on its shadow, and one slice pulled out
  const step = (Math.PI * 2) / o.cut.n, h = W / 2, R = 1.485 * k, at = (g, r) => { g.beginPath(); g.moveTo(h, h); g.arc(h, h, r, -Math.PI / 2, step - Math.PI / 2); g.closePath(); };
  c.save(); c.drawImage(s, 0, 0); c.lineCap = "round"; for (const [w, col] of [[0.034, "rgba(255,214,160,.35)"], [0.02, "rgba(38,14,6,.85)"]]) { c.strokeStyle = col; c.lineWidth = w * k; for (let i = 0; i < o.cut.n; i++) { const a = i * step - Math.PI / 2, r = R * Math.min(1, Math.max(0, o.cut.open * 1.6)); c.beginPath(); c.moveTo(h, h); c.lineTo(h + Math.cos(a) * r, h + Math.sin(a) * r); c.stroke(); } } c.restore();
  const pull = Math.max(0, (o.cut.open - 0.45) / 0.55); if (pull <= 0) return;
  const one = document.createElement("canvas"); one.width = one.height = W; const g = one.getContext("2d"); at(g, 1.6 * k); g.clip(); g.drawImage(s, 0, 0); // its own old shadow goes: the rim ends at about 1.53
  g.globalCompositeOperation = "destination-in"; const f = g.createRadialGradient(h, h, 1.5 * k, h, h, 1.6 * k); f.addColorStop(0, "#000"); f.addColorStop(1, "#0000"); g.fillStyle = f; g.fillRect(0, 0, W, W);
  c.save(); at(c, 1.76 * k); c.clip(); c.clearRect(0, 0, W, W); c.restore();
  const m = step / 2 - Math.PI / 2, d = 0.22 * pull * k; c.save(); c.shadowColor = "rgba(14,24,44,.5)"; c.shadowBlur = 0.1 * k; c.shadowOffsetX = 0.06 * k; c.shadowOffsetY = 0.08 * k; c.drawImage(one, Math.cos(m) * d, Math.sin(m) * d); c.restore();
}
export function piece(g, p, x, y, k, bake = 0, alpha = 1) {
  const t = topping(p.id), w = t.w * k, b = t.after ? 0 : Math.min(1, Math.max(0, (bake - 0.15) / 0.75)); g.save(); g.translate(x, y); g.rotate(p.a);
  const put = (n, a) => { const m = pic(`${p.id}_${p.v}${n}.avif`); if (m.ok && a > 0.004) { g.globalAlpha = a * alpha; g.drawImage(m, -w / 2, -w / 2, w, w); } };
  put("a", b < 0.6 ? 1 : 1 - (b - 0.6) / 0.4); if (b > 0) put("b", b); g.restore();
}
