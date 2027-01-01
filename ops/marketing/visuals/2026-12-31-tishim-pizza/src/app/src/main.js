import { SIZES, SAUCES, TOPPINGS, PIZZAS, size, sauce, topping, toppingPrice, price, nis, crust, list } from "./menu.js";
import { U, paint, layout, scatter, piece, pic, files, ready, watch, dice } from "./paint.js";
const $ = (q, e = document) => e.querySelector(q), $$ = (q, e = document) => [...e.querySelectorAll(q)], el = (h) => { const t = document.createElement("template"); t.innerHTML = h.trim(); return t.content.firstChild; };
const calm = matchMedia("(prefers-reduced-motion:reduce)"), DELIVERY = 2000;
const STEPS = [["dough", "בצק"], ["sauce", "רוטב"], ["toppings", "תוספות"], ["oven", "תנור"], ["finish", "גימור"], ["ready", "חיתוך"]], ORDER = STEPS.map((s) => s[0]), VIEWS = ["home", "menu", ...ORDER, "cart"];
const fresh = () => ({ cm: 30, sauce: "sauce", top: {}, sec: 90, cut: 8 }), copy = (p) => JSON.parse(JSON.stringify(p));
let pz = fresh(), name = "", view = "", seen = 0, editing = -1, cur = null, spread = 0, cooked = false;
let cart = []; try { cart = (JSON.parse(localStorage.getItem("tishim-cart")) || []).filter((i) => size(i.p.cm) && sauce(i.p.sauce) && Object.keys(i.p.top).every(topping) && i.n > 0); } catch { /* storage may be closed */ }
const keep = () => { try { localStorage.setItem("tishim-cart", JSON.stringify(cart)); } catch { /* the cart then lives only on this page */ } };
const say = (t) => { $("#say").textContent = ""; setTimeout(() => ($("#say").textContent = t), 60); };

/* ---------- moving things ---------- */
const cv = $("#pz"), cx = cv.getContext("2d"), air = $("#air"), ax = air.getContext("2d"), tw = new Map();
const now = { x: 0, y: 0, u: 1, cm: 30, rot: 0, bake: 0, open: 0, show: 1, ring: 1, fan: 0 }; let dirty = true, flying = [], landed = [], W = 0, H = 0, sheet = {}, mask = null, raf = 0, recipe = [];
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
function to(k, v, ms = 700, e = ease) { if (calm.matches || !ms) { tw.delete(k); now[k] = v; } else if (now[k] !== v) tw.set(k, { a: now[k], b: v, t: performance.now(), ms, e }); wake(); }
const wake = () => { dirty = true; raf ||= requestAnimationFrame(frame); };
watch.load = () => wake();
let last = 0, clock = null;
function frame(t) {
  raf = 0; const dt = Math.min(0.05, (t - last) / 1000 || 0); last = t; let more = false;
  for (const [k, w] of [...tw]) { const u = Math.min(1, Math.max(0, (t - w.t) / w.ms)); now[k] = w.a + (w.b - w.a) * w.e(u); if (u >= 1) tw.delete(k); more = true; }
  if (clock) { clock(dt); more = true; }
  if (flying.length) { more = true; for (const f of [...flying]) if (t >= f.t + f.ms) { flying.splice(flying.indexOf(f), 1); landed.push({ ...f.p, at: f.pour ? 0 : t }); } }
  for (const p of landed) if (p.at) { const u = (t - p.at) / 200; p.pop = u >= 1 ? 1 : 1 + 0.12 * Math.sin(Math.PI * u); if (u >= 1) delete p.at; else more = true; }
  hold();
  if ((more || dirty) && !window.__norender) { dirty = false; draw(t); }
  if (more || dirty) raf ||= requestAnimationFrame(frame);
  if (more) dirty = true;
}
const tables = [[$("#table"), 1.6, 0, 13, 7.4], [$("#table2"), 0.8, -0.1, 8.4, 5.4]]; // the counter: picture, its centre from the pizza, its size, in units of 10 cm
function draw(t) {
  drawRing();
  for (const [im, cx0, cy0, w, h] of tables) { const k = Math.max(now.u, now.x / (w / 2 - cx0), (W - now.x) / (w / 2 + cx0), now.y / (h / 2 + cy0), (H - now.y) / (h / 2 - cy0)); im.style.transform = `translate(${now.x - (w / 2 - cx0) * k}px,${now.y - (h / 2 + cy0) * k}px) scale(${k / 100})`; }
  const s = (now.u * U * (now.cm / 30)) / 1000;
  cv.style.transform = `translate(${now.x}px,${now.y}px) rotate(${now.rot}rad) scale(${s}) translate(-500px,-500px)`; cv.style.opacity = now.show; cv.style.visibility = now.show < 0.01 ? "hidden" : "visible";
  if (now.show >= 0.01) paint(cx, cv.width, { sauce: view === "dough" || !spread ? "" : pz.sauce, mask: spread < 1 ? mask : null, bake: now.bake, pieces: landed, cut: view === "ready" && pz.cut ? { n: pz.cut, open: now.open, sheet: tw.has("bake") ? null : sheet } : null });
  ax.clearRect(0, 0, air.width, air.height); const d = air.width / W;
  for (const f of flying) { if (t < f.t) continue; const u = (t - f.t) / f.ms;
    if (f.pour) { const k = now.u * (now.cm / 30), q = target(f.p), y = 1.35 - 2.7 * u; ax.setTransform(d, 0, 0, d, 0, 0); ax.save(); ax.translate(q.x, q.y); ax.rotate(-f.pour); ax.beginPath(); ax.rect(-2 * k, y * k, 4 * k, 4 * k); ax.clip(); ax.rotate(f.pour); piece(ax, f.p, 0, 0, k, now.bake); ax.restore(); ax.setTransform(1, 0, 0, 1, 0, 0); continue; }
    const e = u * (1.6 - 0.6 * u), k = now.u * f.p.s * (now.cm / 30), q = target(f.p), h = Math.sin(Math.PI * u) * H * 0.13; ax.setTransform(d, 0, 0, d, 0, 0); piece(ax, { ...f.p, a: f.p.a + (1 - u) * f.spin }, f.x + (q.x - f.x) * e, f.y + (q.y - f.y) * e - h, k * (1 + 0.35 * Math.sin(Math.PI * u)), now.bake); ax.setTransform(1, 0, 0, 1, 0, 0); }
}
function hold() { // the white point stays on the rim
  const g = $("#grip"); if (!g.hidden) { const r = 1.5 * now.u * (now.cm / 30); g.style.left = now.x + r * 0.7071 + "px"; g.style.top = now.y + r * 0.7071 + "px"; $$("#rings i").forEach((i, n) => i.classList.toggle("on", SIZES[n].cm === near(now.cm))); }
}
const target = (p) => { const k = now.u * (now.cm / 30); return { x: now.x + p.x * k, y: now.y + p.y * k }; };
const near = (cm) => SIZES.reduce((a, s) => (Math.abs(s.cm - cm) < Math.abs(a - cm) ? s.cm : a), 24);
const settle = () => { flying = []; landed = layout(pz).filter((p) => cooked || !topping(p.id).after); sheet = {}; wake(); };

/* ---------- where things stand ---------- */
const phone = () => W <= 820, bowlsNow = () => (view === "toppings" || view === "finish" ? TOPPINGS.filter((t) => !!t.after === (view === "finish") && (!t.extra || recipe.includes(t.id))) : []);
function place(ms = 800) {
  if (RING()) paintPlates();
  W = innerWidth; H = innerHeight; const d = Math.min(2, devicePixelRatio || 1); if (air.width !== Math.round(W * d) || air.height !== Math.round(H * d)) { air.width = Math.round(W * d); air.height = Math.round(H * d); }
  const step = ORDER.includes(view), bw = bowlsNow(), sec = $(`#v-${view}`); let x, y, u, b = 0;
  if (phone()) {
    const strip = bw.length ? 118 : 0, top = 62, bottom = H - (step || RING() ? sec.offsetHeight : 0) - strip - 8, free = Math.max(120, bottom - top); b = 78;
    x = W / 2; y = top + free / 2; u = Math.min(W / 2 - 16, free / 2) / 1.86; if (RING()) { u = Math.min(W * 0.34, free * 0.3) / 1.55; y = top + free * 0.66; }
    const box = $("#bowls"); box.style.cssText = bw.length ? `position:absolute;left:0;right:0;top:${bottom}px;height:${strip}px;overflow-x:auto;overflow-y:hidden;z-index:3;touch-action:pan-x;scrollbar-width:none` : "";
    for (const e of $$(".bowl")) { const i = bw.findIndex((t) => t.id === e.dataset.id), n = bw.length, gap = n * (b + 16) + 16 < W ? (W - n * b) / (n + 1) : 16; e.classList.toggle("away", i < 0); e.style.cssText = `width:${b}px;height:${b}px;top:10px;right:${i < 0 ? 0 : gap + i * (b + gap)}px`; if (i < 0) e.style.display = "none"; }
  } else {
    const free = W - (Math.min(0.27 * W, 400) + 0.041 * W) - 24; b = Math.min(122, (H - 150) / Math.max(4, Math.ceil(bw.length / 2)) - 32); x = free / 2; y = H * 0.505; u = Math.min(H * 0.41, free / 2 - 20) / 1.8;
    if (bw.length) u = Math.min(H * 0.41, (free - 2 * b - 84) / 2) / 1.8;
    if (RING()) { u = Math.min(H * 0.3, W * 0.17) / 1.55; x = W * 0.325; y = H * 0.645; }
    $("#bowls").style.cssText = "";
    const left = bw.slice(0, Math.ceil(bw.length / 2)), right = bw.slice(left.length), r = u * 1.8 + b / 2 + 22;
    for (const e of $$(".bowl")) { let col = left, i = left.findIndex((t) => t.id === e.dataset.id), sx = -1; if (i < 0) { col = right; i = right.findIndex((t) => t.id === e.dataset.id); sx = 1; } const off = i < 0, n = col.length || 1, pitch = Math.min(b + 46, (H - 150) / n), yy = H * 0.5 + (i - (n - 1) / 2) * pitch - 8; e.classList.toggle("away", off); e.style.cssText = `width:${b}px;height:${b}px;` + (off ? `left:${x - b / 2}px;top:${H}px` : `left:${x + sx * r - b / 2}px;top:${yy - b / 2}px`); }
  }
  to("x", x, ms); to("y", y, ms); to("u", u, ms); to("show", RING() || view === "cart" ? 0 : 1, ms / 2); to("fan", RING() ? 1 : 0, ms);
  const rings = view === "dough"; $("#grip").hidden = !rings; $("#rings").hidden = !rings;
  if (rings) $("#rings").innerHTML = SIZES.map((s) => { const r = 1.5 * u * (s.cm / 30); return `<i style="left:${x - r}px;top:${y - r}px;width:${2 * r}px;height:${2 * r}px"></i>`; }).join("");
}

/* ---------- views ---------- */
function show(v, focus = true) {
  if (!VIEWS.includes(v)) v = "home"; const i = ORDER.indexOf(v), was = view; if (i > seen && i > 0) { v = ORDER[seen]; if (location.hash !== "#" + v) return history.replaceState(null, "", "#" + v), show(v, focus); }
  view = v; clock = null; document.body.dataset.v = v; document.body.classList.toggle("dark", v === "oven"); $$(".v").forEach((s) => s.classList.toggle("on", s.id === "v-" + v)); cur = null;
  const st = $("#steps"); st.style.visibility = i < 0 ? "hidden" : "visible"; $$("button", st).forEach((b, n) => { b.disabled = n > seen; if (n === i) b.setAttribute("aria-current", "step"); else b.removeAttribute("aria-current"); });
  if (v === "home") { pz = fresh(); if (!calm.matches) { let w = 1.6; clock = (dt) => { if ((w -= dt) < 0) { w = 2.3; spin(1, 1300); } }; } }
  if (i >= 0) {
    const hot = i >= 3; if (!hot && cooked) cooked = false; if (i < 2 && v === "dough") { flying = []; landed = []; }
    if (v !== "dough" && v !== "sauce") spread = 1; if (i === 0) spread = editing >= 0 || Object.keys(pz.top).length ? 1 : 0;
    if (i > 3) cooked = true; to("cm", pz.cm, 500); if (i < 3) to("bake", 0, 0); if (i > 3) to("bake", heat(pz.sec), 0); if (i !== 0) settle();
  }
  if (v === "sauce") { if (spread < 1) clean(); } if (v === "ready") cutUp(true); else now.open = 0;
  if (v !== "oven") to("rot", 0, was === "oven" ? 900 : 0);
  ({ menu: () => drawMenu(), dough: drawDough, sauce: drawSauce, toppings: () => drawTop("t"), finish: () => drawTop("f"), oven: startOven, ready: drawReady, cart: drawCart })[v]?.();
  if ((was === "home" || was === "menu") && i === 0) now.show = 0; // the baked pizza leaves, the raw dough comes in
  place(was ? 800 : 0); if (focus && was) { const h = $(`#v-${v} h2`) || $("#start"); h?.focus({ preventScroll: true }); } $(`#v-${v}`).scrollTop = 0;
  const f = ORDER.includes(v) ? files(pz, now.bake) : []; for (const n of f) pic(n); wake();
}
const go = (v) => { const i = ORDER.indexOf(v); if (i >= 0) seen = Math.max(seen, i); if (location.hash === "#" + v) show(v); else location.hash = v; };
addEventListener("hashchange", () => show(location.hash.slice(1) || "home"));
document.addEventListener("click", (e) => { const b = e.target.closest("[data-to]"); if (!b) return; if (b.id === "start") begin(fresh(), ""); else go(b.dataset.to); });
function begin(p, n, at = -1) { pz = copy(p); recipe = Object.keys(pz.top); name = n; editing = at; seen = 0; spread = 0; cooked = false; now.cm = pz.cm; if (Object.keys(pz.top).length) spread = 1; seen = at >= 0 ? 5 : 0; go("dough"); }
const radios = (box, items, val, pick) => { // one tab stop, arrows move
  if (box.childElementCount !== items.length) { box.replaceChildren(...items.map(([v, t]) => { const b = el(`<button type="button" role="radio"></button>`); b.textContent = t; b.onclick = () => pick(v); return b; })); box.onkeydown = (e) => { const d = { ArrowLeft: 1, ArrowDown: 1, ArrowRight: -1, ArrowUp: -1 }[e.key], a = $$("button", box); if (!d) return; e.preventDefault(); const n = a[(a.indexOf(document.activeElement) + d + a.length) % a.length]; n.focus(); n.click(); }; }
  $$("button", box).forEach((b, i) => { const on = items[i][0] === val; b.setAttribute("aria-checked", on); b.tabIndex = on ? 0 : -1; });
};
const running = () => "עד עכשיו " + nis(price(pz));

/* dough */
function drawDough(cm = pz.cm) {
  const s = size(cm); $("#dcm").textContent = `${cm} ס״מ`; $("#dtext").textContent = `${s.name}, ${s.people}. מותחים את הבצק מהנקודה הלבנה.`; $("#dpr").textContent = nis(s.price); radios($("#sizes"), SIZES.map((x) => [x.cm, x.name]), cm, (v) => { pz.cm = v; to("cm", v, 500); drawDough(); });
  const g = $("#grip"); g.setAttribute("aria-valuenow", cm); g.setAttribute("aria-valuetext", `${cm} סנטימטר, ${s.name}, ${nis(s.price)}`);
}
{ const g = $("#grip"); let on = false; const cmAt = (e) => Math.max(21.5, Math.min(38, (Math.hypot(e.clientX - now.x, e.clientY - now.y) / now.u / 1.5) * 30));
  g.addEventListener("pointerdown", (e) => { on = true; g.setPointerCapture(e.pointerId); tw.delete("cm"); }); g.addEventListener("pointermove", (e) => { if (!on) return; now.cm = cmAt(e); const n = near(now.cm); if (n !== pz.cm) { pz.cm = n; drawDough(); } wake(); });
  const off = () => { if (on) { on = false; to("cm", pz.cm, 350); } }; g.addEventListener("pointerup", off); g.addEventListener("pointercancel", off);
  g.addEventListener("keydown", (e) => { const d = { ArrowUp: 1, ArrowRight: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; if (!d) return; e.preventDefault(); const i = Math.max(0, Math.min(2, SIZES.findIndex((s) => s.cm === pz.cm) + d)); pz.cm = SIZES[i].cm; to("cm", pz.cm, 400); drawDough(); }); }

/* sauce */
const M = 420; let mx, cover, hits = 0, total = 0;
function clean() { mask = document.createElement("canvas"); mask.width = mask.height = M; mx = mask.getContext("2d"); cover = new Uint8Array(24 * 24); hits = 0; total = 0; for (let i = 0; i < 576; i++) if (Math.hypot((i % 24) - 11.5, Math.floor(i / 24) - 11.5) < 9.4) total++; spread = 0; }
function stamp(x, y) { // in pizza units
  const k = M / U, R = 0.36, r0 = dice(Math.round(x * 997 + y * 1009)); for (let n = 0; n < 3; n++) { const px = M / 2 + (x + (r0() - 0.5) * 0.16) * k, py = M / 2 + (y + (r0() - 0.5) * 0.16) * k, r = R * k * (0.8 + r0() * 0.4), g = mx.createRadialGradient(px, py, r * 0.55, px, py, r); g.addColorStop(0, "#000"); g.addColorStop(1, "#0000"); mx.fillStyle = g; mx.fillRect(px - r, py - r, 2 * r, 2 * r); }
  const q = 24 / 3.0; for (let i = 0; i < 576; i++) if (!cover[i]) { const cxu = ((i % 24) - 11.5) / q, cyu = (Math.floor(i / 24) - 11.5) / q; if (Math.hypot(cxu, cyu) < 1.18 && Math.hypot(cxu - x, cyu - y) < R * 0.85) { cover[i] = 1; hits++; } }
  if (!spread) spread = 0.001; wake();
}
const line = (a, b) => { const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.09)); for (let i = 1; i <= n; i++) stamp(a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n); };
function drawSauce() { const s = sauce(pz.sauce); $("#sname").textContent = s.name; $("#stext").textContent = s.text + (s.price ? ` עוד ${nis(s.price)}.` : ""); radios($("#sauces"), SAUCES.map((x) => [x.id, x.name]), pz.sauce, (v) => { pz.sauce = v; for (const n of files(pz, 0)) pic(n); drawSauce(); sheet = {}; wake(); }); $("#shint").textContent = spread === 1 ? "מרוח עד הקצה. אפשר להמשיך." : "מורחים על הבצק בתנועה סיבובית."; $("#spread").style.visibility = spread === 1 ? "hidden" : ""; }
const full = () => { if (spread === 1) return; spread = 1; clock = null; drawSauce(); say("הרוטב מרוח"); wake(); };
const test = () => { if (hits / total > 0.86) full(); };
const spiral = () => { if (spread === 1) return; if (calm.matches) return full(); let a = 0, p = [0, 0]; clock = (dt) => { a += dt * 7.5; const r = Math.min(1.1, 0.045 * a), q = [Math.cos(a) * r, Math.sin(a) * r]; line(p, q); p = q; if (a > 31) full(); else test(); }; wake(); };
$("#spread").onclick = () => { $("#v-sauce h2").focus(); spiral(); };
{ let p = null; const at = (e) => { const k = now.u * (now.cm / 30); return [(e.clientX - now.x) / k, (e.clientY - now.y) / k]; }; cv.style.touchAction = "none";
  cv.addEventListener("pointerdown", (e) => { if (view !== "sauce" || spread === 1) return; clock = null; cv.setPointerCapture(e.pointerId); p = at(e); stamp(...p); });
  cv.addEventListener("pointermove", (e) => { if (!p || spread === 1) return; const q = at(e); line(p, q); p = q; test(); }); for (const n of ["pointerup", "pointercancel"]) cv.addEventListener(n, () => (p = null)); }

// a quick finger ends in a fling, and the browser then swallows the next tap: these two handle their own touches
for (const n of [cv, $("#grip")]) for (const t of ["touchstart", "touchmove"]) n.addEventListener(t, (e) => { if (e.cancelable && (n !== cv || view === "sauce")) e.preventDefault(); }, { passive: false });

/* toppings, before and after the oven */
$("#bowls").append(...TOPPINGS.map((t) => { const b = el(`<button type="button" class="bowl away" data-id="${t.id}"><img alt="" src="" draggable="false"><span>${t.name}</span></button>`); $("img", b).src = window.__SRC ? window.__SRC(`w_${t.id}.webp`) : `img/w_${t.id}.webp`; b.onclick = () => tap(t.id); return b; }));
function tap(id) {
  if (!pz.top[id]) { pz.top[id] = { half: false, twice: false }; pour(id); say(`${topping(id).name} על הפיצה. ${running()}`); }
  cur = id; drawTop();
}
function pour(id) {
  const before = landed.concat(flying.map((f) => f.p)).filter((p) => p.id !== id), all = scatter(id, pz.top[id], pz.cm, before.filter((p) => topping(p.id).z < topping(id).z)); landed = landed.filter((p) => p.id !== id); flying = flying.filter((f) => f.p.id !== id); sheet = {};
  if (calm.matches) { landed.push(...all); return wake(); }
  if (topping(id).pour) { const t = performance.now(); all.forEach((p, i) => flying.push({ p, t: t + i * 700, ms: 1100, pour: { tahini: 0.35, amba: 1.25, silan: -0.55, honey: 0.9 }[id] })); return wake(); }
  const r = $(`.bowl[data-id=${id}]`).getBoundingClientRect(), t = performance.now(), q = dice(id.length * 91); all.forEach((p, i) => flying.push({ p, x: r.x + r.width / 2 + (q() - 0.5) * r.width * 0.4, y: r.y + r.height / 2 + (q() - 0.5) * r.height * 0.4, t: t + i * Math.min(60, 900 / all.length), ms: 480 + q() * 120, spin: (q() - 0.5) * 5 })); wake();
}
function drawTop() {
  const f = view === "finish", box = $(f ? "#fopts" : "#topts"), h = $(f ? "#fname" : "#tname"), p = $(f ? "#ftext" : "#ttext"), on = cur && pz.top[cur];
  for (const b of $$(".bowl")) { const o = pz.top[b.dataset.id]; b.setAttribute("aria-pressed", !!o); b.setAttribute("aria-label", `${topping(b.dataset.id).name}, ${nis(toppingPrice(b.dataset.id, o || {}))}`); }
  if (on) {
    const t = topping(cur); h.textContent = t.name; p.textContent = `${on.half ? "על חצי" : "על כל הפיצה"}${on.twice ? ", כמות כפולה" : ""}. ${nis(toppingPrice(cur, on))}. ${running()}.`;
    const mk = (txt, press, fn) => { const b = el(`<button type="button"${press === null ? "" : ` aria-pressed="${press}"`}></button>`); b.textContent = txt; b.onclick = () => { const i = $$("button", box).indexOf(b); fn(); ($$("button", box)[i] || h).focus(); }; return b; }, id = cur;
    box.replaceChildren(mk("רק על חצי", on.half, () => { on.half = !on.half; pour(id); drawTop(); }), ...(id === "burrata" ? [] : [mk("כמות כפולה", on.twice, () => { on.twice = !on.twice; pour(id); drawTop(); })]), mk("להוריד", null, () => { delete pz.top[id]; landed = landed.filter((x) => x.id !== id); flying = flying.filter((x) => x.p.id !== id); cur = null; say(`${topping(id).name} ירד מהפיצה`); drawTop(); wake(); }));
  } else {
    box.replaceChildren(); const has = Object.keys(pz.top).filter((i) => topping(i).after === (f || undefined)).map((i) => topping(i).name);
    h.textContent = f ? "ורגע לפני" : "מה שמים?"; p.textContent = (f ? "מה שלא אוהב תנור עולה רק עכשיו. " : "לוחצים על קערה, והתוספת נוחתת על הפיצה. ") + (has.length ? `כבר עליה: ${list(has)}. ` : "") + running() + ".";
  }
  if (phone()) place(300);
}

/* oven */
const heat = (s) => (s <= 90 ? (s / 90) ** 1.35 : 1 + (s - 90) / 80);
function startOven() {
  const h = $("#heat"), out = $("#out"), bar = $("#bar"); let s = 0, on = true; if (cooked) { on = false; s = pz.sec; } cooked = cooked || false;
  const text = () => { $("#sec").textContent = Math.round(s); h.value = Math.max(50, s); h.style.setProperty("--p", ((h.value - 50) / 60) * 100 + "%"); const c = s < 50 ? "הבצק תופח" : crust(s); h.setAttribute("aria-valuetext", `${Math.round(s)} שניות, ${crust(s)}`); if ($("#oname").textContent !== c) $("#oname").textContent = c; now.bake = heat(s); wake(); };
  const stop = () => { on = false; clock = null; pz.sec = Math.round(s); cooked = true; out.disabled = false; out.textContent = "להוציא מהתנור"; $("#otext").textContent = "אפשר עוד לשנות, עד שהקצה נראה כמו שאתם אוהבים."; text(); say(`${pz.sec} שניות, ${crust(pz.sec)}`); if (phone()) place(300); };
  h.oninput = () => { s = +h.value; if (on) stop(); pz.sec = s; text(); }; out.onclick = () => { if (on) stop(); else go("finish"); };
  $("#otext").textContent = "כאן השניות רצות מהר יותר. עוצרים כשהקצה נראה טוב."; out.textContent = "לעצור עכשיו"; out.disabled = on && !calm.matches;
  if (!on) return stop(); if (calm.matches) { s = 90; return stop(); }
  let wait = 0.9; text(); clock = (dt) => { if ((wait -= dt) > 0) return; s = Math.min(90, s + dt * 13); now.rot += dt * 0.35; if (s >= 50) out.disabled = false; text(); if (s >= 90) stop(); };
}

/* cut and pay */
const cutUp = (again) => { if (again) now.open = 0; sheet = {}; to("open", pz.cut ? 1 : 0, 1300); };
const lines = (p) => [[`בצק ${p.cm} ס״מ`, size(p.cm).price], [`רוטב ${sauce(p.sauce).name}`, sauce(p.sauce).price], ...TOPPINGS.filter((t) => p.top[t.id]).map((t) => [t.name + (p.top[t.id].half ? " על חצי" : "") + (p.top[t.id].twice ? ", כפול" : ""), toppingPrice(t.id, p.top[t.id])])];
function drawReady() { radios($("#cuts"), [[8, "8 משולשים"], [6, "6 משולשים"], [0, "בלי לחתוך"]], pz.cut, (v) => { pz.cut = v; cutUp(true); drawReady(); }); $("#bill").replaceChildren(...lines(pz).map(([t, a]) => { const l = el("<li><span></span><b></b></li>"); l.firstChild.textContent = t; l.lastChild.textContent = a ? nis(a) : "כלול"; return l; })); $("#total").textContent = nis(price(pz)); $("#add").textContent = editing >= 0 ? "לשמור את השינוי" : "להוסיף לסל"; if (phone()) place(300); }
const title = (p, n) => n || (Object.keys(p.top).length ? "הפיצה שלכם" : "רק בצק ורוטב");
const same = (p) => PIZZAS.find((x) => x.sauce === p.sauce && JSON.stringify(Object.keys(x.top).sort()) === JSON.stringify(Object.keys(p.top).sort()) && Object.values(p.top).every((o) => !o.half && !o.twice))?.name || "";
$("#add").onclick = () => { name = same(pz); if (editing >= 0 && cart[editing]) cart[editing] = { ...cart[editing], p: copy(pz), name }; else cart.push({ p: copy(pz), name, n: 1 }); editing = -1; keep(); badge(); go("cart"); say("הפיצה בסל"); };
const count = () => cart.reduce((a, i) => a + i.n, 0), sum = () => cart.reduce((a, i) => a + i.n * price(i.p), 0);
const badge = () => { const n = count(); $("#cartb").textContent = n ? `הסל, ${n === 1 ? "פיצה אחת" : n + " פיצות"}` : "הסל ריק"; };
function thumb(c, p) { const d = () => { const b = document.createElement("canvas"); b.width = b.height = 440; paint(b.getContext("2d"), 440, { sauce: p.sauce, bake: heat(p.sec), pieces: layout(p) }); c.width = c.height = 440; const g = c.getContext("2d"); g.drawImage(b, 0, 0); }; d(); ready(files(p, heat(p.sec))).then(d); }

/* menu */
let mcm = 30;
const MINE = { id: "mine", name: "הרכבה אישית", text: "גודל, רוטב ותוספות, הכול לבחירתכם. אנחנו נותנים לה 90 שניות בתנור." }, RINGS = [MINE, ...PIZZAS], N = RINGS.length;
const RING = () => view === "home" || view === "menu", front = () => ((Math.round(tw.get("ring")?.b ?? now.ring) % N) + N) % N;
const plates = RINGS.map((m, i) => { const c = el('<canvas aria-hidden="true"></canvas>'); $("#plates").append(c); return c; });
const near0 = (d) => ((d % N) + N * 1.5) % N - N / 2; // the short way round
$("#plates").onclick = (e) => { // the pizza under the finger, not the empty corner of its picture
  if (drag.moved) return; let best = null; plates.forEach((c, i) => { const q = c.at; if (q && q.o > 0.5 && Math.hypot(e.clientX - q.x, e.clientY - q.y) < q.r * 1.08 && (!best || q.r > best.r)) best = { ...q, i }; }); if (!best) return; const d = Math.round(near0(best.i - now.ring)); if (view === "home") go("menu"); if (d) spin(d); };
let bigPlates = 0;
function paintPlates() { const px = phone() ? 720 : 1200; if (bigPlates === px) return; bigPlates = px; RINGS.forEach((m, i) => { const c = plates[i], h = (...ids) => Object.fromEntries(ids.map((k) => [k, { half: true, twice: false }])), p = i ? { ...fresh(), sauce: m.sauce, top: m.top } : { ...fresh(), top: h("cheese", "mushroom", "tomato", "olive", "basil") }, bake = i ? 1 : 0; const d = () => { c.width = c.height = px; const g = c.getContext("2d"); g.clearRect(0, 0, px, px); paint(g, px, { sauce: p.sauce, bake, pieces: layout(p) }); wake(); }; ready(files(p, bake)).then(d); }); }
// the pizzas go round on a leaning ellipse: near is big, far is small
const SIZE = [1, 0.43, 0.36, 0.31, 0.27, 0.25], TURN = [0, 62, 112, 160, 196, 230], mid = (a, d) => { const i = Math.min(a.length - 2, Math.floor(d)), f = Math.min(1, d - i), e = f * f * (3 - 2 * f); return a[i] + (a[i + 1] - a[i]) * (a === SIZE ? 1 - (1 - f) ** 1.7 : 0.35 * e + 0.65 * f); };
function drawRing() {
  const box = $("#plates"); box.style.display = now.fan < 0.01 ? "none" : ""; if (now.fan < 0.01) return; const ph = phone(), out = 1 + (1 - now.fan) * 0.7, A = (ph ? W * 0.5 : W * 0.27) * out, B = (ph ? now.u * 0.95 : H * 0.265) * out, lean = -0.13, w = 4.2 * now.u;
  plates.forEach((c, i) => { const d = near0(i - now.ring), q = Math.abs(d), a = (mid(TURN, Math.min(q, 4.9)) * Math.PI) / 180, s = mid(SIZE, Math.min(q, 4.9)) * (q < 1 ? 1 + (1 - q) * (mcm / 30 - 1) * 0.45 : 1) * (0.82 + 0.18 * now.fan), ex = Math.sin(a) * A * Math.sign(d), ey = -(1 - Math.cos(a)) * B, x = now.x + ex * Math.cos(lean) - ey * Math.sin(lean) * 0.5, y = now.y + ex * Math.sin(lean) + ey, o = Math.max(0, Math.min(1, (3.75 - q) / 0.6)) * now.fan; c.at = { x, y, o, r: (1.5 * s * w) / 4.2 }; c.style.opacity = o; c.style.visibility = o < 0.01 ? "hidden" : "visible"; c.style.zIndex = 20 - Math.round(q * 3); c.style.transform = `translate(${x}px,${y}px) rotate(${d * 0.8}rad) scale(${(s * w) / 1000}) translate(-500px,-500px)`; c.style.filter = `brightness(${1 - Math.min(0.3, q * 0.16)})`; });
}
let goal = null;
function spin(n, ms = 900) { const from = tw.get("ring")?.b ?? Math.round(now.ring); goal = from + n; to("ring", goal, ms); if (view === "menu") drawMenu(true); }
const drag = { on: false, moved: false }; { const r = $("#plates"), stage = $("#stage"); let x0, r0, v, px, pt;
  stage.addEventListener("pointerdown", (e) => { if (!RING() || e.target.closest("button")) return; Object.assign(drag, { on: true, moved: false }); x0 = px = e.clientX; r0 = now.ring; v = 0; pt = performance.now(); });
  addEventListener("pointermove", (e) => { if (!drag.on) return; const d = e.clientX - x0; if (!drag.moved && Math.abs(d) < 7) return; drag.moved = true; if (view === "home") clock = null; tw.delete("ring"); now.ring = r0 - d / (W * (phone() ? 0.5 : 0.24)); const dt = performance.now() - pt; if (dt > 0) v = v * 0.6 + ((e.clientX - px) / dt) * 0.4; px = e.clientX; pt = performance.now(); wake(); });
  const up = () => { if (!drag.on) return; drag.on = false; if (!drag.moved) return; const b = Math.round(now.ring - v * 1.1); to("ring", b, 650, (t) => 1 - (1 - t) ** 3); if (view === "menu") drawMenu(true); setTimeout(() => (drag.moved = false), 30); }; addEventListener("pointerup", up); addEventListener("pointercancel", up); }
$("#v-menu").addEventListener("keydown", (e) => { if (e.target.closest("[role=radio]")) return; const d = { ArrowLeft: 1, ArrowRight: -1 }[e.key]; if (d) { e.preventDefault(); spin(d); } });
$("#next").onclick = () => spin(1); $("#prev").onclick = () => spin(-1);
function drawMenu(turned) {
  const i = front(), m = RINGS[i], mine = !i, t = mine ? "" : nis(price({ cm: mcm, sauce: m.sauce, top: m.top })), p = () => ({ ...fresh(), cm: mcm, sauce: m.sauce, top: copy(m.top) });
  $("#hm").textContent = m.name; $("#mtext").textContent = m.text; $("#mno").textContent = `${i + 1} מתוך ${N}`; radios($("#msize"), SIZES.map((s) => [s.cm, s.name]), mcm, (v) => { mcm = v; drawMenu(); wake(); }); $("#mcmt").textContent = `${mcm} ס״מ, ${size(mcm).people}`;
  const b = $("#mgo"), a = $("#medit"); b.textContent = mine ? "להרכיב מהבצק" : `לסל, ${t}`; b.onclick = mine ? () => begin({ ...fresh(), cm: mcm }, "") : () => { cart.push({ p: p(), name: m.name, n: 1 }); keep(); badge(); go("cart"); say(`${m.name} בסל`); }; a.style.visibility = mine ? "hidden" : ""; a.onclick = () => begin(p(), m.name); a.setAttribute("aria-label", `לשנות את ה${m.name}`);
  if (turned) say(`${m.name}. ${mine ? m.text : t}`); if (phone()) place(300);
}

/* cart */
const who = { way: "delivery", name: "", phone: "", address: "", note: "" };
function drawCart() {
  const v = $("#v-cart"); if (!cart.length) { v.innerHTML = `<h2 id="hc" tabindex="-1">הסל עוד ריק</h2><p>מתחילים מהבצק, או בוחרים פיצה מוכנה.</p><button class="go" type="button" id="c0">להתחיל מהבצק</button><br><button class="alt" type="button" data-to="menu">לתפריט</button>`; $("#c0").onclick = () => begin(fresh(), ""); return; }
  v.innerHTML = `<h2 id="hc" tabindex="-1">הסל שלכם</h2><div class="cols"><div><div id="items"></div><button class="alt" type="button" id="more">עוד פיצה</button><br><button class="alt" type="button" data-to="menu">להוסיף מהתפריט</button></div><form novalidate><fieldset><legend>איך מקבלים?</legend><div class="row" role="radiogroup" aria-label="איך מקבלים" id="way"></div></fieldset><p id="when"></p><label>שם<input name="name" autocomplete="name"></label><label>טלפון<input name="phone" type="tel" inputmode="tel" autocomplete="tel" dir="ltr" style="text-align:end"></label><label id="adr">כתובת<input name="address" autocomplete="street-address"></label><label>הערה למטבח, אם יש<textarea name="note" rows="1"></textarea></label><ul class="bill" id="cbill"></ul><p class="sum"><span>סה״כ</span><span id="csum"></span></p><p class="err" id="err" role="alert"></p><button class="go">לתשלום</button></form></div>`;
  $("#more").onclick = () => begin(fresh(), ""); const f = $("form", v);
  for (const n of ["name", "phone", "address", "note"]) { f.elements[n].value = who[n]; f.elements[n].oninput = () => (who[n] = f.elements[n].value); }
  $("#items").replaceChildren(...cart.map((it, i) => { const t = title(it.p, it.name), l = el(`<div class="item"><canvas width="440" height="440" aria-hidden="true"></canvas><div><h3></h3><p></p><div class="links"><button type="button" class="less">פחות</button><span style="align-self:center;font-weight:600"></span><button type="button" class="plus">עוד</button><button type="button" class="edit">לשנות</button></div></div><b></b></div>`); $("h3", l).textContent = t; $("p", l).textContent = lines(it.p).map((x) => x[0]).join(", ") + `. ${crust(it.p.sec)}, ${it.p.cut ? it.p.cut + " משולשים" : "לא חתוכה"}`; $("span", l).textContent = it.n; $("b", l).textContent = nis(it.n * price(it.p)); thumb($("canvas", l), it.p);
    const set = (q, a, fn) => { const b = $(q, l); b.setAttribute("aria-label", `${a}: ${t}`); b.onclick = fn; }, redo = (q) => { keep(); badge(); drawCart(); ($$(q)[i] || $("#hc")).focus(); say(cart.length ? `סך הכול ${nis(sum())}` : "הסל ריק"); }; if (it.n === 1) $(".less", l).textContent = "להוריד";
    set(".less", it.n === 1 ? "להוריד מהסל" : "אחת פחות", () => { if (--it.n < 1) cart.splice(i, 1); redo(".less"); }); set(".plus", "עוד אחת", () => { it.n = Math.min(20, it.n + 1); redo(".plus"); }); set(".edit", "לשנות", () => begin(it.p, it.name, i)); return l; }));
  const bill = () => { const d = who.way === "delivery"; radios($("#way"), [["delivery", "משלוח"], ["pickup", "איסוף מהפיצרייה"]], who.way, (x) => { who.way = x; bill(); }); $("#adr").hidden = !d; $("#when").textContent = d ? "כ-40 דקות עד הדלת. הזמן לדוגמה." : "מוכנה בעוד כ-15 דקות. הזמן לדוגמה."; $("#cbill").innerHTML = `<li><span>${count() === 1 ? "פיצה אחת" : count() + " פיצות"}</span><b>${nis(sum())}</b></li>` + (d ? `<li><span>משלוח</span><b>${nis(DELIVERY)}</b></li>` : ""); $("#csum").textContent = nis(sum() + (d ? DELIVERY : 0)); }; bill();
  f.onsubmit = (e) => { e.preventDefault(); const miss = [["name", who.name.trim().length > 1, "חסר שם"], ["phone", /^0\d{8,9}$/.test(who.phone.replace(/[\s-]/g, "")), "מספר הטלפון לא נראה שלם"], ["address", who.way === "pickup" || who.address.trim().length > 4, "חסרה כתובת למשלוח"]], bad = miss.find((m) => !m[1]); for (const [n, ok] of miss) { const q = f.elements[n]; if (ok) { q.removeAttribute("aria-invalid"); q.removeAttribute("aria-describedby"); } else { q.setAttribute("aria-invalid", "true"); q.setAttribute("aria-describedby", "err"); } }
    if (bad) { $("#err").textContent = bad[2]; f.elements[bad[0]].focus(); return; } const total = $("#csum").textContent; v.innerHTML = `<h2 id="hc" tabindex="-1">כאן עוברים לתשלום</h2><p>בחנות אמיתית נפתח עכשיו עמוד התשלום המאובטח של חברת הסליקה, על סך ${total}. זו חנות הדגמה: לא חויבתם, ולא נשלחה הזמנה.</p><button class="go" type="button" id="back">חזרה לסל</button>`; $("#back").onclick = () => { drawCart(); $("#hc").focus(); }; $("#hc").focus(); };
}

/* start */
$("#steps").append(...STEPS.map(([v, t]) => { const l = el(`<li><button type="button">${t}</button></li>`); l.firstChild.onclick = () => go(v); return l; }));
badge(); addEventListener("resize", () => place(0)); calm.addEventListener("change", () => place(0));
show(location.hash.slice(1) || "home", false); document.fonts?.ready.then(() => place(0));
const q = files({ sauce: "sauce", top: {} }, 0); setTimeout(() => q.forEach((n) => pic(n)), 1500);
drawMenu(); window.__t = { now, get pz() { return pz; }, get cart() { return cart; }, get landed() { return landed; }, get flying() { return flying; }, get spread() { return spread; }, get view() { return view; }, get front() { return RINGS[front()].id; }, spin: (n, ms) => spin(n, ms), price, idle: () => !tw.size && !flying.length && !clock };
