import { FLAVOURS, BASES, TOPS, SCOOPS, SIZES, DELIVERY, MAX, flavour, size, top, nis, price, good, title, describe, days } from "./menu.js";
const $ = (q, e = document) => e.querySelector(q), $$ = (q, e = document) => [...e.querySelectorAll(q)], el = (h) => { const t = document.createElement("template"); t.innerHTML = h.trim(); return t.content.firstChild; };
const calm = matchMedia("(prefers-reduced-motion:reduce)"), VIEWS = ["home", "cone", "box", "bag"], KEY = "names-bag", LAST = 23;
let cart = []; try { cart = (JSON.parse(localStorage.getItem(KEY)) || []).filter(good); } catch { /* storage may be closed */ }
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(cart)); } catch { /* the bag then lives only on this page */ } };
const say = (t) => { $("#say").textContent = ""; setTimeout(() => ($("#say").textContent = t), 60); };
const ease = (u) => u * u * (3 - 2 * u), clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), rnd = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();

/* ---------- pictures ---------- */
const cache = new Map(), src = (n) => (window.__SRC ? window.__SRC(n + ".webp") : `img/${n}.webp`);
function pic(n) { let p = cache.get(n); if (!p) { p = new Image(); p.decoding = "async"; p.src = src(n); p.onload = () => { p.ok = true; wake(); }; p.onerror = () => { if (!p.again) { p.again = 1; setTimeout(() => (p.src = src(n) + "?2"), 800); } else p.bad = true; }; cache.set(n, p); } return p; }
const ball = (f, i) => `${f}_${String(i).padStart(2, "0")}`, melting = (f) => { for (let i = 0; i <= LAST; i++) pic(ball(f, i)); pic("drop_" + f); pic("pool_" + f); };

/* ---------- the stage: one studio, 3000 x 1660, 200 to the radius of a scoop ---------- */
const cv = $("#cv"), C9 = Math.cos(Math.PI / 20), FLOOR = -3.75, LIFT = FLOOR + 1.42, GAP = 1.13;
let cx = cv.getContext("2d"); // also lent to the small pictures in the bag
const X = (x) => 1500 + x * 200, Y = (z) => 830 - (z + 0.55) * C9 * 200;
let W = 0, H = 0, D = 1, raf = 0, last = 0, clock = 0, view = "", frozen = calm.matches, dirty = true;
const cam = { s: 0, x: 0, y: 0 }, wall = [143, 211, 234];
// a build on the stage: its balls each melt by themselves
const make = (base, f, tops = []) => ({ base, tops: [...tops], balls: f.map((id, i) => ({ id, m: 0, t: 2 - i * 0.2 })) });
let toned = false, hero = make("cone", ["straw", "pist"]), mine = make("cone", []), box = { size: "half", f: [], t: [] }, drops = [], pools = [], rest = 0, spill = 0, old = null, mix = 1;
const now = () => (view === "cone" ? mine : hero), stacked = () => W <= 820 || W / H < 1.25;
const spot = (b, i, n) => (b.base === "cone" ? [0, 0.42 + i * GAP] : n === 1 ? [0, LIFT + 0.02] : i < 2 ? [i ? 0.56 : -0.56, LIFT + 0.06] : [0.02, LIFT + 0.95]);
const wake = () => { dirty = true; raf ||= requestAnimationFrame(tick); };
function aim() { // where the camera should stand
  const st = stacked(), h = st ? stageH : H, b = now(), n = view === "box" ? 0 : Math.max(1, b.balls.length); let hi, lo, ax = st ? 0.5 : 0.27;
  if (view === "box") { const l = size(box.size).lanes; const s = Math.min(h / (st ? 1420 : 1330), ((st ? W : W * 0.5) * 0.94) / (l * 200 + 120)); return { s, x: W * ax - 1500 * s, y: h * (st ? 0.55 : 0.52) - 690 * s }; }
  if (b.base === "cone") { hi = Y(0.42 + (n - 1) * GAP + 1) - (st ? 130 : 120); lo = st ? 1350 : 1600; } else { hi = Y(LIFT + (n > 2 ? 2 : 1.1)) - (st ? 200 : 330); lo = st ? 1560 : 1640; }
  if (b.tops.includes("wafer")) hi -= st ? 240 : 130; let s = h / (lo - hi); if (st) { const pad = 74; hi += 130; if (b.base === "cup") hi += 40; s = (h - pad) / (lo - hi); hi -= pad / s; } return { s, x: W * ax - 1500 * s, y: -hi * s };
}
let stageH = 0, fresh = true;
const put = (n, x, z, cz, w, h) => { const p = pic(n); if (p.ok) cx.drawImage(p, X(x) - w / 2, Y(z + cz) - h / 2, w, h); return p.ok; };
function melt(b, x, z) { const f = b.m * LAST, i = Math.floor(f), u = f - i; if (!put(ball(b.id, i), x, z, -0.4, 560, 660)) { put(ball(b.id, 0), x, z, -0.4, 560, 660); return; } if (u > 0.01 && pic(ball(b.id, i + 1)).ok) { cx.globalAlpha = u; put(ball(b.id, i + 1), x, z, -0.4, 560, 660); cx.globalAlpha = 1; } }
const shadow = (x, z, w, h, a) => { const g = cx.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, `rgba(50,15,10,${a})`); g.addColorStop(0.55, `rgba(50,15,10,${a * 0.55})`); g.addColorStop(1, "rgba(50,15,10,0)"); cx.save(); cx.translate(X(x), Y(z)); cx.scale(w, h); cx.fillStyle = g; cx.fillRect(-1, -1, 2, 2); cx.restore(); };
function inside(shape, fn) { cx.save(); cx.beginPath(); shape(); cx.clip(); fn(); cx.restore(); }
const fall = (t) => (t >= 0.42 ? 0 : (1 - (t / 0.42) ** 2) * 5), squash = (t) => (t < 0.42 || t > 0.95 ? 0 : 0.09 * Math.sin(((t - 0.42) / 0.53) * Math.PI) * (1 - (t - 0.42) / 0.53));
function build(b) {
  const n = b.balls.length, cup = b.base === "cup";
  for (const p of pools) { cx.globalAlpha = clamp(p.a); const q = pic("pool_" + p.f), k = 90 * p.r; if (q.ok) cx.drawImage(q, X(p.x) - k, Y(FLOOR) + 20 + p.y - k, 2 * k, 2 * k); cx.globalAlpha = 1; }
  if (cup) put("cupb", 0, LIFT, -0.7, 800, 480); else { put("cone", 0, 0, -1.72, 480, 820); put("block", 0, 0, -3.1, 440, 400); }
  const scoops = () => b.balls.forEach((q, i) => {
    const [x, z] = spot(b, i, n), up = fall(q.t), sq = squash(q.t); const on = up < 0.25;
    if (i === n - 1 && b.tops.includes("wafer") && on) put("wafer", x, z + 0.02, 0.55, 700, 860);
    if (on && !cup) { if (i) inside(() => cx.rect(X(x) - 186, Y(z - GAP + 1.1), 372, 300), () => shadow(x, z - 0.72, 200, 62, 0.5)); else inside(() => { cx.moveTo(X(-0.99), Y(0.15)); cx.lineTo(X(0.99), Y(0.15)); cx.lineTo(X(0.62), Y(-1.2)); cx.lineTo(X(-0.62), Y(-1.2)); }, () => shadow(0, -0.30, 205, 80, 0.42)); }
    if (cup && on && i === 2) inside(() => { cx.arc(X(-0.56), Y(LIFT + 0.06), 205, 0, 7); cx.arc(X(0.56), Y(LIFT + 0.06), 205, 0, 7); }, () => shadow(x, z - 0.62, 190, 62, 0.45));
    cx.save(); if (sq) { const by = Y(z - 0.75); cx.translate(X(x), by); cx.scale(1 + sq, 1 - sq); cx.translate(-X(x), -by); } melt(q, x, z + up);
    if (i === n - 1) for (const t of TOPS) if (t.id !== "wafer" && b.tops.includes(t.id)) { const s = 1 - 0.1 * q.m; cx.save(); cx.translate(X(x), Y(z + up - 0.07 * q.m)); cx.scale(1, s); cx.translate(-X(x), -Y(z + up)); const a = (b.age?.[t.id] ?? 9) / 0.35; cx.globalAlpha = clamp(a); put(t.id, x, z + up + (1 - clamp(a)) * 0.35 - (t.id === "sauce" ? 0.05 : 0), 0.55, 700, 860); cx.restore(); }
    cx.restore();
  });
  if (cup) { const top = Y(LIFT + 0.03); inside(() => { cx.moveTo(X(-9), -900); cx.lineTo(X(9), -900); cx.lineTo(X(9), top - 4); cx.lineTo(X(1.73), top - 4); cx.lineTo(X(1.28), Y(LIFT - 1.4)); cx.lineTo(X(-1.28), Y(LIFT - 1.4)); cx.lineTo(X(-1.73), top - 4); cx.lineTo(X(-9), top - 4); }, scoops); put("cupf", 0, LIFT, -0.7, 800, 480); } else scoops();
  for (const d of drops) { const q = pic("drop_" + d.f); if (q.ok) cx.drawImage(q, X(d.x) - 62, d.y - 62, 124, 124); }
}
const C52 = Math.cos((52 * Math.PI) / 180), put52 = (n, x, w, h) => { const p = pic(n); if (p.ok) cx.drawImage(p, X(x) - w / 2, 830 - h / 2, w, h); };
function tub() {
  const l = size(box.size).lanes, w = l === 4 ? 1120 : 720; put52("tub" + l, 0, w, 860);
  box.f.forEach((f, i) => { const t = clamp(box.t[i] / 0.7), x = i - (l - 1) / 2; if (t >= 1) return put52("lane_" + f, x, 300, 860); cx.save(); cx.beginPath(); cx.rect(X(x) - 102, 380, 204, 900 * ease(t)); cx.clip(); put52("lane_" + f, x, 300, 860); cx.restore(); });
  put52("rim" + l, 0, w, 860);
}
const roomOf = () => (view === "box" ? "room_tub" + size(box.size).lanes : "room_" + now().base);
// the shop round the product: one picture, and a mask of what wears the colour of the flavour (the tiles, the cloth)
const RX = -200, RY = -700, RW = 4400, RH = 2460, dye = document.createElement("canvas"); let dyed = "";
function room(n) {
  const p = pic(n), m = pic(n.replace("cup", "cone").replace("room", "mask")); if (!p.ok) return; cx.drawImage(p, RX, RY, RW, RH);
  if (m.ok) { const c = `rgb(${wall.map((v) => Math.round(v + (255 - v) * 0.16))})`, g = dye.getContext("2d"); if (dyed !== m.src + c) { dyed = m.src + c; if (dye.width !== m.naturalWidth) { dye.width = m.naturalWidth; dye.height = m.naturalHeight; } g.globalCompositeOperation = "copy"; g.drawImage(m, 0, 0); g.globalCompositeOperation = "source-in"; g.fillStyle = c; g.fillRect(0, 0, dye.width, dye.height); } cx.globalCompositeOperation = "multiply"; cx.drawImage(dye, RX, RY, RW, RH); cx.globalCompositeOperation = "source-over"; }
  const l = -cam.x / cam.s, e = (W - cam.x) / cam.s, t = -cam.y / cam.s, px = (x) => Math.round((x * cam.s + cam.x) * D); // a screen wider than the picture: its edge goes on
  if (l < RX) cx.drawImage(cv, px(RX) + 2, 0, 1, cv.height, l, t, RX - l + 4 / cam.s, cv.height / D / cam.s); if (e > RX + RW) cx.drawImage(cv, px(RX + RW) - 3, 0, 1, cv.height, RX + RW - 4 / cam.s, t, e - RX - RW + 4 / cam.s, cv.height / D / cam.s);
}
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), paint = () => { const f = view === "box" ? box.f.at(-1) : now().balls.at(-1)?.id; return flavour(f || "straw").wall; };
function draw() {
  cx.setTransform(1, 0, 0, 1, 0, 0); cx.fillStyle = "#fff"; cx.fillRect(0, 0, cv.width, cv.height); cx.setTransform(D * cam.s, 0, 0, D * cam.s, D * cam.x, D * cam.y); room(roomOf());
  cx.setTransform(D * cam.s, 0, 0, D * cam.s, D * cam.x, D * cam.y); if (view === "box") tub(); else build(now());
  if (mix < 1 && old && old.width === cv.width && old.height === cv.height) { cx.setTransform(1, 0, 0, 1, 0, 0); cx.globalAlpha = 1 - ease(mix); cx.drawImage(old, 0, 0); cx.globalAlpha = 1; }
}
const snap = () => { if (calm.matches || !cv.width) return; old ||= document.createElement("canvas"); old.width = cv.width; old.height = cv.height; old.getContext("2d").drawImage(cv, 0, 0); mix = 0; };
function tick(t) {
  raf = 0; const dt = Math.min(0.05, (t - last) / 1000 || 0); last = t; clock += dt; let more = false; const b = now(), on = view !== "bag" && view !== "box";
  if (mix < 1) { mix = Math.min(1, mix + dt / 0.35); more = true; }
  const to = aim(), k = calm.matches || !cam.s ? 1 : 1 - Math.exp(-dt * 5.5); for (const q of ["s", "x", "y"]) { const d = to[q] - cam[q]; if (Math.abs(d) > (q === "s" ? 1e-5 : 0.05)) { cam[q] += d * k; more = true; } else cam[q] = to[q]; }
  const was = wall.join(); hex(paint()).forEach((v, i) => { if (Math.abs(v - wall[i]) > 0.4) { wall[i] += (v - wall[i]) * (calm.matches ? 1 : 1 - Math.exp(-dt * 5)); more = true; } else wall[i] = v; }); if (wall.join() !== was || !toned) { toned = true; document.documentElement.style.setProperty("--wall", `rgb(${wall.map(Math.round)})`); }
  for (const q of b.balls) if (q.t < 1) { q.t = calm.matches ? 1 : q.t + dt; more = true; } for (const a in b.age || {}) if (b.age[a] < 1) { b.age[a] += calm.matches ? 1 : dt; more = true; }
  if (view === "box") box.t.forEach((q, i) => { if (q < 1) { box.t[i] = calm.matches ? 1 : q + dt; more = true; } });
  if (on && b.balls.length) {
    rest += dt; const soft = !frozen && rest > 2.2 && b.balls.every((q) => q.t >= 1 && pic(ball(q.id, 1)).ok);
    for (const q of b.balls) { const was = q.m; if (frozen) q.m = Math.max(0, q.m - dt / 0.7); else if (soft) q.m = Math.min(1, q.m + dt / 24); if (q.m !== was) more = true; } if (!frozen && !soft) more = true;
    const wet = b.balls.filter((q) => q.m > 0.55); if (wet.length && soft) { spill -= dt; if (spill < 0 && drops.length < 4) { spill = 0.5 + rnd() * 0.9; const q = wet[Math.floor(rnd() * wet.length)], i = b.balls.indexOf(q), [x, z] = spot(b, i, b.balls.length), side = rnd() < 0.5 ? -1 : 1; if (b.base === "cone") drops.push({ f: q.id, x: x + side * (0.62 + rnd() * 0.34), y: Y(z - 0.9 - q.m * 0.7), v: 30 }); } more = true; }
  }
  if (drops.length) { more = true; drops = drops.filter((d) => { d.v += 2600 * dt; d.y += d.v * dt; const g = Y(FLOOR) + 22; if (d.y < g) return true; const p = pools.find((q) => Math.abs(q.x - d.x) < 0.22); if (p) p.r = Math.min(1.5, p.r + 0.16); else pools.push({ f: d.f, x: d.x, y: 18 + rnd() * 26, r: 0.7, a: 1 }); return false; }); }
  if (pools.length && (frozen || !b.balls.length)) { pools.forEach((p) => (p.a -= dt * 1.6)); pools = pools.filter((p) => p.a > 0); more = true; }
  if ((dirty || more) && !window.__norender && (view !== "bag" || fresh)) { draw(); fresh = !pic(roomOf()).ok; } dirty = more || !!window.__norender; if (dirty && !document.hidden) raf ||= requestAnimationFrame(tick);
}
document.addEventListener("visibilitychange", () => { last = performance.now(); wake(); });
function place() {
  W = innerWidth; H = innerHeight; D = Math.min(2, devicePixelRatio || 1); const st = stacked(); document.body.classList.toggle("stack", st); stageH = st ? Math.round(H * (view === "home" ? 0.55 : H < 620 ? 0.36 : 0.43)) : H; $("#stage").style.height = stageH + "px"; document.documentElement.style.setProperty("--top", stageH + "px");
  const w = Math.round(W * D), h = Math.round(stageH * D); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; fresh = true; } Object.assign(cam, aim()); mix = 1; wake();
}

/* ---------- views ---------- */
let step = 0, count = 1, editing = -1;
const STEPS = ["גביע או כוס", "כדורים", "מה מעל"];
function show(v, focus = true) {
  if (!VIEWS.includes(v)) v = "home"; const was = view; if (was && was !== v) snap(); view = v; if (stacked() && (was === "home") !== (v === "home")) place(); if (v !== "cone" && v !== "box") editing = -1; document.body.dataset.v = v; $$(".v").forEach((s) => s.classList.toggle("on", s.id === "v-" + v)); drops = []; pools = []; rest = 0;
  if (v === "home") { hero = make("cone", ["straw", "pist"]); hero.balls.forEach((b) => (b.t = 2)); melting("straw"); melting("pist"); } if (v === "cone") { if (editing < 0 && !mine.balls.length) { step = 0; count = 1; } FLAVOURS.forEach((f) => pic(ball(f.id, 0))); mine.balls.forEach((q) => melting(q.id)); drawCone(); } if (v === "box") { FLAVOURS.forEach((f) => pic("lane_" + f.id)); drawBox(); } if (v === "bag") drawBag();
  badge(); cold(); wake(); if (focus && was) $(".v.on h1, .v.on h2")?.focus({ preventScroll: true }); $(".v.on").scrollTop = 0;
}
const go = (v) => { if (location.hash === "#" + v) show(v); else location.hash = v; };
addEventListener("hashchange", () => show(location.hash.slice(1) || "home"));
document.addEventListener("click", (e) => { const b = e.target.closest("[data-to]"); if (b) go(b.dataset.to); });
const cold = () => { const b = $("#ice"); b.hidden = view === "box" || view === "bag" || !now().balls.length; b.textContent = frozen ? "להפשיר" : "להקפיא"; b.setAttribute("aria-label", frozen ? "להפשיר, הגלידה תתחיל להימס על המסך" : "להקפיא, הגלידה תפסיק להימס על המסך"); };
$("#ice").onclick = () => { frozen = !frozen; rest = 9; cold(); wake(); };
const radios = (boxEl, items, val, pick, make_) => { // one tab stop, arrows move
  if (boxEl.childElementCount !== items.length) { boxEl.replaceChildren(...items.map(([v, t]) => { const b = make_ ? make_(v, t) : el("<button type='button'></button>"); if (!make_) b.textContent = t; b.setAttribute("role", "radio"); b.onclick = () => pick(v); return b; })); boxEl.onkeydown = (e) => { const d = { ArrowLeft: 1, ArrowDown: 1, ArrowRight: -1, ArrowUp: -1 }[e.key], a = $$("button", boxEl); if (!d) return; e.preventDefault(); const n = a[(a.indexOf(document.activeElement) + d + a.length) % a.length]; n.focus(); n.click(); }; }
  $$("button", boxEl).forEach((b, i) => { const on = items[i][0] === val; b.setAttribute("aria-checked", on); b.tabIndex = on ? 0 : -1; });
};
const tile = (img, name, line) => el(`<button type="button"><img src="${src(img)}" alt="" loading="lazy" draggable="false"><span>${name}</span>${line ? `<small>${line}</small>` : ""}</button>`);
const line = () => ({ kind: "cone", base: mine.base, f: mine.balls.map((b) => b.id), tops: [...mine.tops], n: count });
function chips(ul, ids, drop, none) { ul.replaceChildren(...(ids.length ? ids.map((t, i) => { const l = el(`<li><button type="button">${t}<i aria-hidden="true">×</i></button></li>`); l.firstChild.setAttribute("aria-label", `להוריד ${t}`); l.firstChild.onclick = () => { drop(i); ($$("button", ul)[Math.min(i, ids.length - 2)] || $(".v.on h2")).focus(); }; return l; }) : [el(`<li class="no">${none}</li>`)])); }
function drawCone() {
  const n = mine.balls.length; $("#ct").textContent = ["במה מגישים?", "אילו כדורים?", "ומה מעל?"][step]; const ol = $("#steps"); if (!ol.childElementCount) ol.replaceChildren(...STEPS.map((s, i) => { const l = el(`<li><button type="button">${s}</button></li>`); l.firstChild.onclick = () => turn(i); return l; }));
  $$("button", ol).forEach((b, i) => { if (i === step) b.setAttribute("aria-current", "step"); else b.removeAttribute("aria-current"); b.disabled = i === 2 && !n; }); $$("[data-s]").forEach((d) => (d.hidden = +d.dataset.s !== step));
  radios($("#base"), BASES, mine.base, (v) => { if (v !== mine.base) { snap(); mine.base = v; drops = []; pools = []; } drawCone(); wake(); }, (v, t) => tile("t_" + v, t));
  const fl = $("#flav"); if (!fl.childElementCount) fl.replaceChildren(...FLAVOURS.map((f) => { const b = tile("t_" + f.id, f.name, f.line); b.onclick = () => scoop(f.id); b.onpointerenter = () => pic(ball(f.id, 0)); return b; })); $$("button", fl).forEach((b) => b.setAttribute("aria-disabled", n >= 3)); $("#fl").textContent = n >= 3 ? "יש שלושה כדורים, זה המקסימום. אפשר להוריד אחד ולהחליף." : "עד שלושה כדורים. כל לחיצה מוסיפה אחד.";
  const tp = $("#tops"); if (!tp.childElementCount) tp.replaceChildren(...TOPS.map((t) => { const b = tile("t_" + t.id, t.name, `עוד ${nis(t.price)}`); b.onclick = () => { const i = mine.tops.indexOf(t.id); if (i < 0) { mine.tops.push(t.id); (mine.age ||= {})[t.id] = 0; } else mine.tops.splice(i, 1); rest = 0; drawCone(); wake(); say(`${t.name}, ${i < 0 ? "נוסף" : "ירד"}. ${$("#cp").textContent}`); }; return b; })); $$("button", tp).forEach((b, i) => b.setAttribute("aria-pressed", mine.tops.includes(TOPS[i].id)));
  $("#in").hidden = step !== 1; chips($("#in"), mine.balls.map((b) => flavour(b.id).name), (i) => { mine.balls.splice(i, 1); if (!mine.balls.length) mine.tops = []; drops = []; rest = 0; drawCone(); cold(); wake(); }, "עוד אין כדורים");
  $("#cp").textContent = n ? nis(price(line()) * count) : ""; $("#cp").hidden = !n; $("#cq").hidden = step !== 2; qty("#cq"); const b = $("#next"); b.disabled = step === 1 && !n; b.textContent = step === 0 ? "לבחור כדורים" : step === 1 ? "מה מעל?" : editing >= 0 ? "לשמור" : "להוסיף לסל";
}
const qty = (q) => { $(q + " output").textContent = count; $(q + " [data-q='-1']").disabled = count <= 1; $(q + " [data-q='1']").disabled = count >= MAX; };
$$("[data-q]").forEach((b) => (b.onclick = () => { count = clamp(count + +b.dataset.q, 1, MAX); if (view === "box") drawBox(); else drawCone(); say(`${count}, ${$(view === "box" ? "#bp" : "#cp").textContent}`); }));
const turn = (i) => { step = i; drawCone(); $("#v-cone").scrollTop = 0; $("#ct").focus({ preventScroll: true }); };
function scoop(id) { if (mine.balls.length >= 3) return say("יש כבר שלושה כדורים"); mine.balls.push({ id, m: 0, t: 0 }); melting(id); drops = []; rest = 0; drawCone(); cold(); wake(); say(`${flavour(id).name} נוסף. ${nis(price(line()))}`); }
$("#next").onclick = () => { if (step < 2) return turn(step + 1); const l = line(), from = now(); from.balls.forEach((q) => (q.m = Math.min(q.m, 0.1))); add(l); };
function drawBox() {
  const s = size(box.size), left = s.lanes - box.f.length; radios($("#size"), SIZES.map((x) => [x.id, x]), box.size, (v) => { if (v !== box.size) { snap(); box.size = v; box.f = box.f.slice(0, size(v).lanes); box.t = box.t.slice(0, size(v).lanes); } drawBox(); wake(); }, (v, x) => el(`<button type="button"><span>${x.name}, ${nis(x.price)}</span><small>${x.lanes} שורות, טעם לכל שורה</small></button>`));
  $("#bl").textContent = left ? `${left === 1 ? "נשארה שורה אחת" : `נשארו ${left} שורות`} למלא. אפשר אותו טעם כמה פעמים.` : "המארז מלא. אפשר להוריד שורה ולהחליף."; const g = $("#lanes"); if (!g.childElementCount) g.replaceChildren(...FLAVOURS.map((f) => { const b = tile("t_" + f.id, f.name, f.line); b.onclick = () => { if (box.f.length >= size(box.size).lanes) return say("המארז מלא"); box.f.push(f.id); box.t.push(0); drawBox(); wake(); say(`${f.name} במארז. ${$("#bl").textContent}`); }; return b; })); $$("button", g).forEach((b) => b.setAttribute("aria-disabled", !left));
  chips($("#inb"), box.f.map((f) => flavour(f).name), (i) => { box.f.splice(i, 1); box.t.splice(i, 1); drawBox(); wake(); }, "המארז עוד ריק"); $("#bp").textContent = nis(s.price * count); qty("#bq"); $("#addb").disabled = left > 0; $("#addb").textContent = editing >= 0 ? "לשמור" : "להוסיף לסל";
}
$("#addb").onclick = () => add({ kind: "box", size: box.size, f: [...box.f], n: count });
const same = (a, b) => JSON.stringify({ ...a, n: 0, f: [...a.f].sort(), tops: [...(a.tops || [])].sort() }) === JSON.stringify({ ...b, n: 0, f: [...b.f].sort(), tops: [...(b.tops || [])].sort() });
function add(l) {
  const was = editing; if (was >= 0) cart.splice(was, 1); const twin = cart.find((c) => c.kind === l.kind && same(c, l)); if (twin) twin.n = Math.min(MAX, twin.n + l.n); else cart.splice(was >= 0 ? was : cart.length, 0, l); editing = -1; keep(); fly(l); mine = make("cone", []); box = { size: "half", f: [], t: [] }; step = 0; count = 1; say(`${title(l)} בסל. סך הכול ${nis(sum())}`); go("bag");
}
function shot(l, c) { // a small picture of one line, drawn with the same stage
  const g = c.getContext("2d"), w = c.width, need = l.kind === "box" ? ["tub" + size(l.size).lanes, "rim" + size(l.size).lanes, ...l.f.map((f) => "lane_" + f)] : [...(l.base === "cup" ? ["cupb", "cupf"] : ["cone", "block"]), ...l.f.map((f) => ball(f, 0)), ...l.tops];
  const put_ = () => {
    const main = cx; cx = g; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = flavour(l.f.at(-1)).wall; g.fillRect(0, 0, w, w);
    if (l.kind === "box") { const o = box, s = w / (size(l.size).lanes === 4 ? 1060 : 860); box = { size: l.size, f: l.f, t: l.f.map(() => 9) }; g.setTransform(s, 0, 0, s, w / 2 - 1500 * s, w / 2 - 830 * s); tub(); box = o; }
    else { const b = make(l.base, l.f, l.tops), n = l.f.length, cup = l.base === "cup", s = w / (cup ? 860 : 720 + n * 140), mid = cup ? Y(LIFT + (n > 2 ? 0.3 : -0.1)) : Y(-0.55 + n * 0.5), p = pools, d = drops; b.balls.forEach((q) => (q.t = 9)); pools = []; drops = []; g.setTransform(s, 0, 0, s, w / 2 - 1500 * s, w / 2 - mid * s); build(b); pools = p; drops = d; }
    cx = main;
  };
  put_(); for (const n of need) { const p = pic(n); if (!p.ok) p.addEventListener("load", put_, { once: true }); }
}
function fly(l) { // from the counter into the bag
  if (calm.matches) return; const b = $("#bagb").getBoundingClientRect(), r = Math.min(stageH * 0.6, W * 0.4), x = W * (stacked() ? 0.5 : 0.27), y = stageH * 0.5, e = el('<canvas class="fly" width="420" height="420" aria-hidden="true"></canvas>'); shot(l, e); e.style.cssText = `width:${r}px;height:${r}px;left:${x - r / 2}px;top:${y - r / 2}px;border-radius:50%`; document.body.append(e);
  const dx = b.x + b.width / 2 - x, dy = b.y + b.height / 2 - y; e.animate([{ transform: "none", opacity: 1 }, { transform: `translate(${dx * 0.45}px,${dy * 0.75 - 30}px) scale(.45)`, opacity: 1, offset: 0.55 }, { transform: `translate(${dx}px,${dy}px) scale(.08)`, opacity: 0 }], { duration: 900, fill: "forwards", easing: "cubic-bezier(.45,.05,.3,1)" }); setTimeout(() => { e.remove(); $("#bagb").animate([{ transform: "scale(1)" }, { transform: "scale(1.12)" }, { transform: "scale(1)" }], 320); }, 900);
}
const pieces = () => cart.reduce((a, c) => a + c.n, 0), sum = () => cart.reduce((a, c) => a + c.n * price(c), 0), plural = (n) => (n === 1 ? "פריט אחד" : `${n} פריטים`);
const badge = () => { const n = pieces(); $("#bagb").textContent = n ? `הסל, ${nis(sum())}` : "הסל ריק"; $("#bagb").setAttribute("aria-label", n ? `הסל, ${plural(n)}, ${nis(sum())}` : "הסל ריק"); };

/* ---------- the bag ---------- */
const who = { way: "pickup", day: "", time: "", name: "", phone: "", address: "", note: "" };
function drawBag() {
  const v = $("#v-bag"); if (!cart.length) { v.innerHTML = '<h2 tabindex="-1">הסל עוד ריק</h2><div class="two"><button class="go" type="button" data-to="cone">לבנות גביע</button><button class="go sec" type="button" data-to="box" style="border:2px solid">מארז הביתה</button></div>'; return; }
  const ds = days(window.__now ? new Date(window.__now) : new Date()), cones = cart.some((c) => c.kind === "cone"), boxes = cart.some((c) => c.kind === "box"); if (!ds.some((d) => d.id === who.day)) who.day = ds[0].id; if (cones) who.way = "pickup";
  v.innerHTML = `<h2 tabindex="-1">הסל שלכם</h2><div class="cols"><div><div id="items"></div><div class="links" style="gap:24px;margin-block-start:8px"><button class="alt" type="button" data-to="cone">עוד גביע</button><button class="alt" type="button" data-to="box">${boxes ? "עוד מארז" : "להוסיף מארז הביתה"}</button></div></div><form novalidate><p class="lab" id="lw">איך מקבלים?</p><div class="row" role="radiogroup" aria-labelledby="lw" id="way"></div><p id="wn"></p><p class="lab" id="ld">מתי?</p><div class="row" role="radiogroup" aria-labelledby="ld" id="day"></div><label>שעה<select name="time"></select></label><label>שם<input name="name" autocomplete="name"></label><label>טלפון<input name="phone" type="tel" inputmode="tel" autocomplete="tel" dir="ltr"></label><label id="adr">כתובת<input name="address" autocomplete="street-address"></label><label>הערה, לא חובה<textarea name="note" rows="2"></textarea></label><ul class="bill" id="bill"></ul><p class="sum"><span>סה״כ</span><span id="total"></span></p><p class="err" id="err" role="alert"></p><button class="go" type="submit">לתשלום</button></form></div>`;
  const f = $("form", v); for (const n of ["name", "phone", "address", "note"]) { f.elements[n].value = who[n]; f.elements[n].oninput = () => (who[n] = f.elements[n].value); } f.elements.time.onchange = () => { who.time = f.elements.time.value; };
  $("#items").replaceChildren(...cart.map((c, i) => { const t = title(c), l = el(`<div class="item"><canvas width="300" height="300" aria-hidden="true"></canvas><div><h3>${t}</h3><p>${describe(c)}</p><div class="links"><button type="button" class="less">${c.n === 1 ? "להוריד" : "פחות"}</button><span class="num">${c.n}</span><button type="button" class="plus">עוד</button><button type="button" class="edit">לשנות</button></div></div><b>${nis(c.n * price(c))}</b></div>`);
    shot(c, $("canvas", l)); const on = (q, a, fn) => { const b = $(q, l); b.setAttribute("aria-label", `${a}: ${t}, ${describe(c)}`); b.onclick = fn; }, redo = (q) => { keep(); badge(); drawBag(); ($$(q)[i] || $("#v-bag h2")).focus(); say(cart.length ? `סך הכול ${nis(sum())}` : "הסל ריק"); };
    on(".less", c.n === 1 ? "להוריד מהסל" : "אחד פחות", () => { if (--c.n < 1) cart.splice(i, 1); redo(".less"); }); on(".plus", "עוד אחד", () => { c.n = Math.min(MAX, c.n + 1); redo(".plus"); });
    on(".edit", "לשנות", () => { editing = i; count = c.n; if (c.kind === "box") box = { size: c.size, f: [...c.f], t: c.f.map(() => 9) }; else { mine = make(c.base, c.f, c.tops); mine.balls.forEach((q) => (q.t = 2)); step = 1; } go(c.kind); }); return l; }));
  const bill = () => {
    const send = who.way === "delivery", day = ds.find((d) => d.id === who.day), s = f.elements.time; if (!day.times.includes(who.time)) who.time = day.times[0]; if (s.dataset.d !== day.id) { s.dataset.d = day.id; s.replaceChildren(...day.times.map((t) => new Option(t, t))); } s.value = who.time;
    radios($("#way"), cones ? [["pickup", "איסוף מהחנות"]] : [["pickup", "איסוף מהחנות"], ["delivery", "משלוח"]], who.way, (x) => { who.way = x; bill(); }); radios($("#day"), ds.map((d) => [d.id, d.name]), who.day, (x) => { who.day = x; bill(); });
    $("#wn").textContent = cones ? (boxes ? "יש בסל גביע, והוא לא שורד משלוח. לכן כל ההזמנה הזו באיסוף." : "גביע לא שורד משלוח, לכן אוספים. מכינים אותו כשמגיעים, כדי שלא יימס.") : send ? "המארז מגיע בקופסה מבודדת עם קרח." : "המארז מחכה לכם במקפיא.";
    $("#adr").hidden = !send; $("#bill").innerHTML = `<li><span>${plural(pieces())}</span><b>${nis(sum())}</b></li>` + (send ? `<li><span>משלוח</span><b>${nis(DELIVERY)}</b></li>` : ""); $("#total").textContent = nis(sum() + (send ? DELIVERY : 0));
  }; bill();
  f.onsubmit = (e) => { e.preventDefault(); const ask = [["name", who.name.trim().length > 1, "חסר שם"], ["phone", /^0\d{8,9}$/.test(who.phone.replace(/[\s-]/g, "")), "מספר הטלפון לא נראה שלם"], ["address", who.way === "pickup" || who.address.trim().length > 4, "חסרה כתובת למשלוח"]], bad = ask.find((m) => !m[1]); for (const [n, ok] of ask) { const q = f.elements[n]; if (ok) { q.removeAttribute("aria-invalid"); q.removeAttribute("aria-describedby"); } else { q.setAttribute("aria-invalid", "true"); q.setAttribute("aria-describedby", "err"); } }
    if (bad) { $("#err").textContent = bad[2]; f.elements[bad[0]].focus(); return; } const total = $("#total").textContent, d = ds.find((x) => x.id === who.day).name; v.innerHTML = `<h2 tabindex="-1">כאן עוברים לתשלום</h2><p style="margin-block-start:14px">${who.way === "pickup" ? "איסוף" : "משלוח"}: ${d} ב־${who.time}.</p><p style="margin-block-start:10px">בחנות אמיתית נפתח עכשיו עמוד התשלום המאובטח של חברת הסליקה, על סך ${total}. זו חנות הדגמה: לא חויבתם, ולא נשלחה הזמנה.</p><button class="go" type="button" id="again">חזרה לסל</button>`; $("#again").onclick = () => { drawBag(); $("#v-bag h2").focus(); }; v.scrollTop = 0; $("h2", v).focus(); };
}

$("#taste").replaceChildren(...FLAVOURS.map((f) => { const b = tile("t_" + f.id, f.name); b.setAttribute("aria-label", `${f.name}, לבנות גביע עם הטעם הזה`); b.onclick = () => { editing = -1; if (mine.balls.length >= 3) mine = make("cone", []); step = 1; scoop(f.id); go("cone"); }; return b; })); // on a phone the counter is too narrow for all eight

/* ---------- start ---------- */
addEventListener("resize", place); calm.addEventListener("change", () => { if (calm.matches) frozen = true; place(); cold(); }); ["cone", "block", "room_cone", "mask_cone", "straw_00", "pist_00"].forEach(pic); $("#ice").hidden = true; view = VIEWS.includes(location.hash.slice(1)) ? location.hash.slice(1) : "home"; place(); { const v = view; view = ""; show(v, false); } Object.assign(cam, aim()); hex(paint()).forEach((v, i) => (wall[i] = v));
setTimeout(() => { ["cupb", "cupf", "room_cup", "room_tub2", "room_tub4", "mask_tub2", "mask_tub4", "tub2", "rim2", "tub4", "rim4", ...TOPS.map((t) => t.id)].forEach(pic); }, 900);
window.__t = { get view() { return view; }, get cart() { return cart; }, get mine() { return mine; }, get hero() { return hero; }, get box() { return box; }, get step() { return step; }, get count() { return count; }, get frozen() { return frozen; }, get drops() { return drops.length; }, get pools() { return pools.length; }, sum, days, melt: () => Math.max(0, ...now().balls.map((b) => b.m)), idle: () => mix >= 1 && now().balls.every((b) => b.t >= 1) && Math.abs(aim().s - cam.s) < 1e-3, soak: (m) => { now().balls.forEach((b) => (b.m = m)); rest = 9; wake(); } };
