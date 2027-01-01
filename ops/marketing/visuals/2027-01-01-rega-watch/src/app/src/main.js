import { BASE, DELIVERY, DIALS, ENGRAVE, INSIDE, LENGTHS, LETTERS, MAX, METALS, START, STRAPS, days, good, name, price, title } from "./menu.js";
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), el = (h) => { const t = document.createElement("template"); t.innerHTML = h.trim(); return t.content.firstChild; };
const nis = (n) => `${n.toLocaleString("he-IL")} ₪`, calm = matchMedia("(prefers-reduced-motion: reduce)"), esc = (s) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
let small = false; const src = (n) => (window.__SRC ? window.__SRC(`${n}.webp`) : `img/${n}.webp`), pic = (n) => src((small && !n.startsWith("c_") ? "s_" : "") + n);

/* ---------- one camera for everything: a point on the bench (cm) -> a point in the 2400 x 1500 picture ---------- */
const PW = 2400, PH = 1500, OX = 792, OY = 840, F = 116 * 25, D = 25, E = (48 * Math.PI) / 180, RZ = (-16 * Math.PI) / 180, sE = Math.sin(E), cE = Math.cos(E);
const P = (z) => { const q = D - z * sE; return [OX, OY - (F * z * cE) / q, D / q]; };
// a flat picture lying on the dial: u, v are its pixels, k cm each, (u0, v0) is the axis, a its turn
function flat(k, u0, v0, a, z) { const c = Math.cos(a) * k, s = Math.sin(a) * k, X = [c, s, -c * u0 - s * v0], Y = [s, -c, -s * u0 + c * v0], w = Y.map((y, i) => y * cE - (i === 2 ? z * sE - D : 0)), x = X.map((q, i) => OX * w[i] + F * q), y = Y.map((q, i) => OY * w[i] - F * (q * sE + (i === 2 ? z * cE : 0))), n = 1 / w[2]; return `matrix3d(${[x[0], y[0], 0, w[0], x[1], y[1], 0, w[1], 0, 0, 1, 0, x[2], y[2], 0, w[2]].map((q, i) => (i === 10 ? 1 : q * n).toFixed(9)).join()})`; }
const HEAD = [462, 540, 660, 570], LONG = [172, 0, 1180, 1500];
// name, box, height of its own place (cm), how far it rises when the watch is taken apart
const LAYERS = [["strap", LONG, 0, 0], ["buckle", LONG, 0, 0], ["case", HEAD, 0, 0], ["move", HEAD, 0.36, 1.2], ["bal", HEAD, 0.42, 1.2], ["dial", HEAD, 0.505, 2.4], ["marks", HEAD, 0.505, 2.4], ["h", 0, 0.56, 3.3], ["m", 0, 0.6, 3.38], ["s", 0, 0.64, 3.46], ["bezel", HEAD, 0.72, 4.5], ["glass", HEAD, 0.8, 4.5]];
const GROUP = { glass: ["bezel", "glass"], hands: ["h", "m", "s"], dial: ["dial", "marks"], move: ["move", "bal"], case: ["case"] };
const scene = $("#w"), front = $("#front"), back = $("#back"), L = {};
const box = (e, b) => Object.assign(e.style, { left: b[0] + "px", top: b[1] + "px", width: b[2] + "px", height: b[3] + "px" });
for (const [n, b, z, up] of LAYERS) { const e = el(`<div class="l" data-l="${n}"></div>`); if (b) { box(e, b); e.style.transformOrigin = `${P(z)[0] - b[0]}px ${P(z)[1] - b[1]}px`; } else e.classList.add("hand"); front.append(e); L[n] = { e, z, up, h: 0, lift: 0, src: "" }; }
for (const [n, b] of [["bstrap", LONG], ["bbuckle", LONG], ["bk", HEAD]]) { const e = el('<div class="l"></div>'); box(e, b); back.append(e); L[n] = { e, src: "" }; } const word = el('<div id="word" aria-hidden="true"></div>'); back.append(word); word.style.transform = flat(0.0036, 300, 75, RZ, 0.625);
const wheel = [P(0.4)[0] + 0.76 * Math.sin(RZ) * 116, OY - 0.76 * Math.cos(RZ) * sE * 116 * -1 - 0.4 * cE * 116]; // the balance sits under the window at six
L.bal.e.append(el('<div class="spin"></div>')); const spin = L.bal.e.firstChild; spin.style.transformOrigin = `${wheel[0] - HEAD[0]}px ${wheel[1] - HEAD[1]}px`;

/* ---------- the watch on the bench ---------- */
let W = 0, H = 0, stackd = false, view = "", cfg = { ...START }, editing = -1, cart = [], open = 0, want = 0, hot = "", cam = null, raf = 0, last = 0, swap = null, side = 0, sideWant = 0;
const names = (c) => ({ strap: `strap_${c.strap}`, buckle: `buckle_${c.metal}`, case: `case_${c.metal}`, move: "move", bal: "bal", dial: `dial_${c.dial}`, marks: `marks_${c.metal}`, h: `hand_h_${c.metal}`, m: `hand_m_${c.metal}`, s: `hand_s_${METALS.find((m) => m[0] === c.metal)[4]}`, bezel: `bezel_${c.metal}`, glass: "glass", bstrap: `bstrap_${c.strap}`, bbuckle: `bbuckle_${c.metal}`, bk: `back_${c.metal}` });
const ready = {}, fetchPic = (n) => (ready[n] ||= (() => { const i = new Image(); i.src = pic(n); return (i.decode ? i.decode() : Promise.resolve()).then(() => true, () => true); })());
function put(n, file) { const l = L[n]; if (l.src === file) return; l.src = file; const at = n === "bal" ? spin : l.e, old = [...at.children], i = new Image(); i.alt = ""; i.draggable = false; i.src = pic(file); at.append(i); if (!old.length || calm.matches) return old.forEach((o) => o.remove()); i.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 240 }); setTimeout(() => old.forEach((o) => o.remove()), 250); }
function dress() { for (const [n, f] of Object.entries(names(cfg))) put(n, f); word.textContent = cfg.text.trim(); word.dataset.m = cfg.metal; const q = cfg.text.trim().length; word.style.fontSize = `${q > 12 ? 62 : q > 8 ? 78 : 104}px`; }
const LIFT = { dial: { dial: 0.7, marks: 0.7, h: 1.7, m: 1.7, s: 1.7, bezel: 2.7, glass: 2.7 }, metal: { marks: 0.5, h: 1, m: 1, s: 1, bezel: 1.9, glass: 1.9 }, strap: {} };
async function change(kind, to) { // the parts above it rise, the new one comes in, everything settles
  if (cfg[kind] === to) return; cfg[kind] = to; await Promise.all(Object.entries(names(cfg)).filter(([n, f]) => L[n].src !== f).map(([, f]) => fetchPic(f))); if (calm.matches || view === "inside") { dress(); return wake(); } swap = { kind, t: swap ? Math.min(swap.t, 0.45) : 0 }; wake();
}
const ease = (t) => t * t * (3 - 2 * t), now = () => (window.__now ? new Date(window.__now) : new Date());
function target() { // where the camera stands for each page
  const c = Math.max(W / PW, H / PH), set = stackd ? { home: [0.46, 0.5, 0.6], inside: [0.44, 0.5, 0.9], dial: [0.66, 0.5, 0.56], case: [0.66, 0.5, 0.54], strap: [0.34, 0.5, 0.62], back: [0.66, 0.5, 0.56], sum: [0.44, 0.5, 0.6], bag: [0.44, 0.5, 0.6] }[view] : { home: [c, 0.33, 0.56], inside: [c, 0.31, 0.62], dial: [c * 1.85, 0.31, 0.55], case: [c * 1.75, 0.3, 0.52], strap: [c * 1.05, 0.31, 0.56], back: [c * 1.8, 0.31, 0.56], sum: [c * 1.2, 0.31, 0.58], bag: [c, 0.33, 0.56] }[view], hh = stackd ? $("#stage").clientHeight : H;
  const s = Math.max(set[0] * (stackd ? clamp(Math.min(W / 390, hh / 410), 0.75, 2.2) : 1), W / PW, hh / PH); return [s, clamp(W * set[1] - OX * s, W - PW * s, 0), clamp(hh * set[2] - OY * s, hh - PH * s, 0)];
}
const wake = () => { raf ||= requestAnimationFrame(tick); };
function tick(t) {
  raf = 0; const dt = Math.min(0.05, (t - last) / 1000 || 0), still = calm.matches, go = (a, b, k) => (still || Math.abs(b - a) < 0.0004 ? b : a + (b - a) * (1 - Math.exp(-dt * k))); last = t;
  if (view !== "bag" || !cam) {
    const q = target(); cam = cam ? cam.map((v, i) => (still || Math.abs(q[i] - v) < (i ? 0.1 : 0.0002) ? q[i] : v + (q[i] - v) * (1 - Math.exp(-dt * 5)))) : q; scene.style.transform = `translate(${cam[1]}px,${cam[2]}px) scale(${cam[0]})`; open = go(open, want, 6);
    if (swap) { const a = swap.t; swap.t = still ? 1 : swap.t + dt / 1.05; if (a < 0.5 && swap.t >= 0.5) dress(); if (swap.t >= 1) swap = null; }
    const up = swap ? Math.sin(Math.PI * clamp(ease(swap.t))) : 0, lift = swap ? LIFT[swap.kind] || {} : {};
    for (const n in L) { const l = L[n]; if (!("z" in l)) continue; const h = l.up * ease(open) + (lift[n] || 0) * up; l.h = h; if (l.e.classList.contains("hand")) continue; if (l.was === h) continue; l.was = h; const a = P(l.z), b = P(l.z + h); l.e.style.transform = h ? `translateY(${(b[1] - a[1]).toFixed(2)}px) scale(${(b[2] / a[2]).toFixed(5)})` : ""; }
    front.style.setProperty("--slide", swap?.kind === "strap" ? up.toFixed(3) : 0);
    const d = now(), s = d.getSeconds() + (still ? 0 : Math.floor(d.getMilliseconds() / 166) / 6), m = d.getMinutes() + s / 60, h = (d.getHours() % 12) + m / 60; for (const [n, a] of [["h", h / 12], ["m", m / 60], ["s", s / 60]]) L[n].e.style.transform = flat(0.003, 100, 1.7 / 0.003, RZ - a * 2 * Math.PI, L[n].z + L[n].h);
    spin.style.transform = still ? "" : `scale(1,${sE}) rotate(${(Math.sin(t / 53) * 130).toFixed(1)}deg) scale(1,${1 / sE})`;
    side = still || Math.abs(sideWant - side) < 0.002 ? sideWant : side + Math.sign(sideWant - side) * Math.min(Math.abs(sideWant - side), dt / 0.7); const e = ease(side), c = Math.abs(Math.cos(e * Math.PI)); front.style.visibility = e < 0.5 ? "" : "hidden"; back.style.visibility = e >= 0.5 ? "visible" : "hidden"; const f = side > 0 && side < 1 ? `rotate(12.5deg) scaleX(${Math.max(0.03, c).toFixed(3)}) rotate(-12.5deg)` : ""; front.style.transform = back.style.transform = f;
    if (view === "inside") tags();
  }
  if (!document.hidden && !window.__stop && (view !== "bag" || swap) && (!still || swap)) wake();
}
document.addEventListener("visibilitychange", () => { last = performance.now(); wake(); }); setInterval(() => calm.matches && wake(), 1000);
function place() { W = innerWidth; H = innerHeight; stackd = W <= 820 || W / H < 1.1; document.body.classList.toggle("stack", stackd); document.documentElement.style.setProperty("--top", Math.round(H * (H < 620 ? 0.4 : 0.46)) + "px"); cam = null; wake(); }

/* ---------- taken apart ---------- */
function tags() { // each part's name stands beside it
  const k = cam[0], w = stackd ? W : W * 0.57, hh = $("#stage").clientHeight, top = stackd ? 78 : 26, gapY = clamp((hh - top - 24) / 4, 44, 50); let low = -1e9; for (const [i, [id]] of INSIDE.entries()) { const n = GROUP[id][0], l = L[n], q = P(l.z + l.h), b = $(`#tags [data-p="${id}"]`), x = cam[1] + (OX + 250 * q[2]) * k + (stackd ? 0 : 26); let y = cam[2] + q[1] * k; y = Math.min(Math.max(y, low + gapY, top), hh - 24 - gapY * (INSIDE.length - 1 - i)); low = y; b.style.transform = `translate(${Math.min(x, w - b.offsetWidth - 8).toFixed(1)}px,${y.toFixed(1)}px) translateY(-50%)`; b.style.opacity = clamp(open * 2 - 0.6); }
}
function look(id) { hot = hot === id ? "" : id; for (const n in L) if ("z" in L[n]) L[n].e.classList.toggle("dim", !!hot && !GROUP[hot].includes(n)); drawInside(); }
function drawInside() { $$("#tags button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.p === hot)); const q = INSIDE.find((i) => i[0] === hot); $("#about").innerHTML = q ? `<h3>${q[1]}</h3><p>${q[2]}</p>` : `<p>${stackd ? "נוגעים" : "לוחצים"} על שם של חלק כדי להכיר אותו.</p>`; }
$("#tags").replaceChildren(...INSIDE.map(([id, n]) => { const b = el(`<button type="button" data-p="${id}">${n}</button>`); b.onclick = () => look(id); return b; }));
const gap = $("#gap"); gap.oninput = () => { want = open = +gap.value / 100; gapText(); wake(); }; const gapText = () => gap.setAttribute("aria-valuetext", +gap.value < 5 ? "מורכב" : +gap.value > 95 ? "מפורק" : "מפורק בחלקו");

/* ---------- pages ---------- */
const STEPS = [["dial", "לוח"], ["case", "גוף"], ["strap", "רצועה"], ["back", "חריטה"]], VIEWS = ["home", "inside", "dial", "case", "strap", "back", "sum", "bag"], isStep = (v) => STEPS.some((s) => s[0] === v), say = (t) => { $("#say").textContent = ""; setTimeout(() => { $("#say").textContent = t; }, 60); };
function show(v, focus = true) {
  if (!VIEWS.includes(v)) v = "home"; const was = view; view = v; document.body.dataset.v = v; if (v === "home") editing = -1; const id = isStep(v) ? "step" : v; $$(".v").forEach((s) => s.classList.toggle("on", s.id === "v-" + id)); if (was === "inside" && v !== "inside" && hot) look(hot); want = v === "inside" ? 1 : 0; gap.value = 100; gapText(); sideWant = v === "back" ? 1 : 0; $("#tags").hidden = v !== "inside"; if (v === "inside") drawInside(); if (isStep(v)) drawStep(); if (v === "sum") drawSum(); if (v === "bag") drawBag(); badge(); const n = $(".v.on"); n.scrollTop = 0; if (focus && was) $("h1,h2", n)?.focus({ preventScroll: true }); wake();
}
const go = (v) => { if (location.hash === "#" + v) show(v); else location.hash = v; }; addEventListener("hashchange", () => show(location.hash.slice(1) || "home"));
document.addEventListener("click", (e) => { const b = e.target.closest("[data-to]"); if (b) { if (b.dataset.new !== undefined) { cfg = { ...START }; editing = -1; dress(); } go(b.dataset.to); } });
const radios = (bx, items, val, pick, make) => { // one tab stop, arrows move
  if (bx.childElementCount !== items.length) { bx.replaceChildren(...items.map((it) => { const b = el(make(it)); b.setAttribute("role", "radio"); b.onclick = () => pick(it[0]); return b; })); bx.onkeydown = (e) => { const d = { ArrowLeft: 1, ArrowDown: 1, ArrowRight: -1, ArrowUp: -1 }[e.key], a = $$("button", bx); if (!d) return; e.preventDefault(); const n = a[(a.indexOf(document.activeElement) + d + a.length) % a.length]; n.focus(); n.click(); }; }
  $$("button", bx).forEach((b, i) => { const on = items[i][0] === val; b.setAttribute("aria-checked", on); b.tabIndex = on ? 0 : -1; });
};
const plain = (t) => `<button type="button">${t[1]}</button>`;
function drawStep() {
  const i = STEPS.findIndex((s) => s[0] === view), v = $("#v-step"), total = () => { $("#tot").textContent = nis(price(cfg)); };
  $("#steps").replaceChildren(...STEPS.map(([id, n], j) => el(`<li><button type="button" data-to="${id}"${j === i ? ' aria-current="step"' : ""}>${n}</button></li>`))); const b = $("#body"), pick = (kind, list, extra) => (x) => { change(kind, x); drawStep(); say(`${name(list, x)}${extra || ""}`); };
  if (b.dataset.s !== view) {
    b.dataset.s = view; b.innerHTML = { dial: '<h2 tabindex="-1">איזה לוח?</h2><p>טיפה נופלת בשעה שש, והגלים ממלאים את הלוח.</p><div class="dials" role="radiogroup" aria-label="לוח"></div>', case: '<h2 tabindex="-1">מאיזו מתכת?</h2><p>הגוף, הטבעת, המחוגים והאבזם מגיעים באותו גוון.</p><div class="opts" role="radiogroup" aria-label="מתכת"></div>', strap: '<h2 tabindex="-1">איזו רצועה?</h2><p>עור עם תפר ביד.</p><div class="opts two2" role="radiogroup" aria-label="רצועה"></div><p class="lab" id="ll">אורך</p><div class="opts len" role="radiogroup" aria-labelledby="ll"></div>', back: `<h2 tabindex="-1">מילה על הגב?</h2><p>שם, תאריך או מילה שרק אתם יודעים. אפשר גם להשאיר חלק.</p><label>עד ${LETTERS} תווים<input id="text" maxlength="${LETTERS}" autocomplete="off"></label><p class="sub">חריטה: ${nis(ENGRAVE)}</p>` }[view];
    if (view === "back") { const t = $("#text"); t.value = cfg.text; t.oninput = () => { cfg.text = t.value; dress(); total(); }; }
  }
  if (view === "dial") radios($(".dials"), DIALS, cfg.dial, pick("dial", DIALS), (d) => `<button type="button"><img src="${src(`c_${d[0]}`)}" alt="" draggable="false"><span>${d[1]}<small>${d[2]}</small></span></button>`);
  if (view === "case") radios($(".opts"), METALS, cfg.metal, pick("metal", METALS), (m) => `<button type="button"><i style="background:${m[3]}"></i><span>${m[1]}<small>${m[2] ? `עוד ${nis(m[2])}` : "כלול במחיר"}</small></span></button>`);
  if (view === "strap") { radios($(".two2"), STRAPS, cfg.strap, pick("strap", STRAPS), (s) => `<button type="button"><i style="background:${s[2]}"></i><span>${s[1]}</span></button>`); radios($(".len"), LENGTHS, cfg.length, (x) => { cfg.length = x; drawStep(); }, (s) => `<button type="button"><span>${s[1]}<small>${s[2]}</small></span></button>`); }
  const n = STEPS[i + 1]; $("#next").textContent = n ? `הלאה: ${n[1]}` : "לראות את השעון"; $("#next").dataset.to = n ? n[0] : "sum"; total();
}
const facts = (c) => [`גוף: ${name(METALS, c.metal)}`, `רצועה: ${name(STRAPS, c.strap)}, ${name(LENGTHS, c.length)}`, c.text.trim() ? `חריטה: ${esc(c.text.trim())}` : "בלי חריטה"];
function drawSum() {
  const v = $("#v-sum"), rows = [["dial", "לוח", name(DIALS, cfg.dial)], ["case", "גוף", name(METALS, cfg.metal)], ["strap", "רצועה", `${name(STRAPS, cfg.strap)}, ${name(LENGTHS, cfg.length)}`], ["back", "חריטה", cfg.text.trim() || "בלי"]];
  v.innerHTML = `<h2 tabindex="-1">זה השעון שלכם</h2><dl class="rows">${rows.map((r) => `<div><dt>${r[1]}</dt><dd>${esc(r[2])}</dd><button type="button" class="alt" data-to="${r[0]}" aria-label="לשנות ${r[1]}">לשנות</button></div>`).join("")}</dl><p class="sub">39 מ״מ, מנגנון מכני. מרכיבים אותו ביד אחרי ההזמנה, תוך שלושה ימים בערך.</p><div class="buy"><span class="pr">${nis(price(cfg) * cfg.n)}</span><div class="step"><button type="button" data-q="-1" aria-label="פחות">−</button><output>${cfg.n}</output><button type="button" data-q="1" aria-label="עוד">+</button></div><button type="button" class="go" id="add">${editing >= 0 ? "לשמור" : "להוסיף לסל"}</button></div>`;
  $$("[data-q]", v).forEach((b) => { b.disabled = cfg.n + +b.dataset.q < 1 || cfg.n + +b.dataset.q > MAX; b.onclick = () => { cfg.n += +b.dataset.q; drawSum(); const f = $(`[data-q="${b.dataset.q}"]`); (f.disabled ? $("#add") : f).focus(); say(`${cfg.n}, ${nis(price(cfg) * cfg.n)}`); }; }); $("#add").onclick = add;
}
const keep = () => { try { localStorage.setItem("rega", JSON.stringify(cart)); } catch {} }, same = (a, b) => ["dial", "metal", "strap", "length", "text"].every((k) => a[k] === b[k]);
function add() { const l = { ...cfg, text: cfg.text.trim() }; const at = editing; if (at >= 0) cart.splice(at, 1); const twin = cart.find((c) => same(c, l)); if (twin) twin.n = Math.min(MAX, twin.n + l.n); else cart.splice(at >= 0 ? at : cart.length, 0, l); editing = -1; cfg = { ...START }; keep(); dress(); say(`${title(l)} בסל. סך הכול ${nis(sum())}`); go("bag"); }
const pieces = () => cart.reduce((a, c) => a + c.n, 0), sum = () => cart.reduce((a, c) => a + c.n * price(c), 0), plural = (n) => (n === 1 ? "שעון אחד" : `${n} שעונים`);
const badge = () => { const n = pieces(); $("#bagb").textContent = n ? `הסל, ${nis(sum())}` : "הסל ריק"; $("#bagb").setAttribute("aria-label", n ? `הסל, ${plural(n)}, ${nis(sum())}` : "הסל ריק"); };
const mini = (c) => { const f = names(c), at = [["strap", LONG], ["case", HEAD], ["move", HEAD], ["bal", HEAD], ["dial", HEAD], ["marks", HEAD], ["bezel", HEAD]]; return `<span class="pic"><span>${at.map(([n, b]) => `<img src="${src("s_" + f[n])}" alt="" style="left:${b[0] - 430}px;top:${b[1] - 480}px;width:${b[2]}px;height:${b[3]}px">`).join("")}</span></span>`; };

/* ---------- the bag ---------- */
const who = { way: "delivery", day: "", time: "", name: "", phone: "", address: "", note: "" };
function drawBag() {
  const v = $("#v-bag"); if (!cart.length) { v.innerHTML = '<h2 tabindex="-1">הסל עוד ריק</h2><div class="two"><button class="go" type="button" data-to="dial" data-new>להרכיב שעון</button><button class="go sec" type="button" data-to="inside">לראות מה בפנים</button></div>'; return; }
  const ds = days(now()); if (!ds.some((d) => d.id === who.day)) who.day = ds[0].id;
  v.innerHTML = '<h2 tabindex="-1">הסל שלכם</h2><div class="cols"><div><div id="items"></div><button class="alt" type="button" data-to="dial" data-new style="margin-block-start:10px">להרכיב עוד שעון</button></div><form novalidate><p class="lab" id="lw">איך מקבלים?</p><div class="row" role="radiogroup" aria-labelledby="lw" id="way"></div><p id="wn"></p><p class="lab" id="ld">מתי?</p><div class="row" role="radiogroup" aria-labelledby="ld" id="when"></div><label>שעה<select name="time"></select></label><label>שם<input name="name" autocomplete="name"></label><label>טלפון<input name="phone" type="tel" inputmode="tel" autocomplete="tel" dir="ltr"></label><label id="adr">כתובת למשלוח<input name="address" autocomplete="street-address"></label><label>הערה, אם צריך<textarea name="note" rows="2"></textarea></label><ul class="bill" id="bill"></ul><p class="sum"><span>סך הכול</span><span id="total"></span></p><p class="err" id="err" role="alert"></p><button class="go wide" type="submit">להמשיך לתשלום</button></form></div>';
  const f = $("form", v); for (const n of ["name", "phone", "address", "note"]) { f.elements[n].value = who[n]; f.elements[n].oninput = () => (who[n] = f.elements[n].value); } f.elements.time.onchange = () => { who.time = f.elements.time.value; };
  $("#items").replaceChildren(...cart.map((c, i) => { const l = el(`<div class="item">${mini(c)}<div><h3>${title(c)}</h3><p>${facts(c).join("<br>")}</p><div class="links"><button type="button" class="less">${c.n === 1 ? "להוריד" : "פחות"}</button><span class="num">${c.n}</span><button type="button" class="plus">עוד</button><button type="button" class="edit">לשנות</button></div></div><b>${nis(c.n * price(c))}</b></div>`);
    const on = (q, a, fn) => { const b = $(q, l); b.setAttribute("aria-label", `${a}: ${title(c)}`); b.onclick = fn; }, redo = (q) => { keep(); badge(); drawBag(); ($$(q)[i] || $("#v-bag h2")).focus(); say(cart.length ? `סך הכול ${nis(sum())}` : "הסל ריק"); };
    on(".less", c.n === 1 ? "להוריד מהסל" : "אחד פחות", () => { if (--c.n < 1) cart.splice(i, 1); redo(".less"); }); on(".plus", "עוד אחד", () => { c.n = Math.min(MAX, c.n + 1); redo(".plus"); }); on(".edit", "לשנות", () => { editing = i; cfg = { ...c }; dress(); $("#body").dataset.s = ""; go("sum"); }); return l; }));
  const bill = () => {
    const send = who.way === "delivery", day = ds.find((d) => d.id === who.day), s = f.elements.time; if (!day.times.includes(who.time)) who.time = day.times[0]; if (s.dataset.d !== day.id) { s.dataset.d = day.id; s.replaceChildren(...day.times.map((t) => new Option(t, t))); } s.value = who.time;
    radios($("#way"), [["delivery", "שליח עד הבית"], ["pickup", "איסוף מהסדנה"]], who.way, (x) => { who.way = x; bill(); }, plain); radios($("#when"), ds.map((d) => [d.id, d.name]), who.day, (x) => { who.day = x; bill(); }, plain);
    $("#wn").textContent = send ? "השליח מוסר ביד, בקופסה סגורה." : "מכוונים איתכם את השעה ומתאימים את הרצועה ליד."; $("#adr").hidden = !send; $("#bill").innerHTML = `<li><span>${plural(pieces())}</span><b>${nis(sum())}</b></li>${send ? `<li><span>שליח</span><b>${DELIVERY ? nis(DELIVERY) : "כלול"}</b></li>` : ""}`; $("#total").textContent = nis(sum() + (send ? DELIVERY : 0));
  }; bill();
  f.onsubmit = (e) => { e.preventDefault(); const ask = [["name", who.name.trim().length > 1, "חסר שם"], ["phone", /^0\d{8,9}$/.test(who.phone.replace(/[\s-]/g, "")), "מספר הטלפון לא נראה שלם"], ["address", who.way === "pickup" || who.address.trim().length > 4, "חסרה כתובת למשלוח"]], bad = ask.find((m) => !m[1]); for (const [n, ok] of ask) { const q = f.elements[n]; if (ok) { q.removeAttribute("aria-invalid"); q.removeAttribute("aria-describedby"); } else { q.setAttribute("aria-invalid", "true"); q.setAttribute("aria-describedby", "err"); } }
    if (bad) { $("#err").textContent = bad[2]; f.elements[bad[0]].focus(); return; } const total = $("#total").textContent, d = ds.find((x) => x.id === who.day).name; v.innerHTML = `<h2 tabindex="-1">כאן עוברים לתשלום</h2><p style="margin-block-start:14px">${who.way === "pickup" ? "איסוף מהסדנה" : "שליח"}: ${d}, ${who.time}.</p><p style="margin-block-start:10px">בחנות אמיתית נפתח עכשיו עמוד התשלום המאובטח של חברת הסליקה, על סך ${total}. זו חנות הדגמה: לא חויבתם, ולא נשלחה הזמנה.</p><button class="go" type="button" id="again" style="margin-block-start:20px">חזרה לסל</button>`; $("#again").onclick = () => { drawBag(); $("#v-bag h2").focus(); }; $("h2", v).focus(); v.scrollTop = 0; };
}

/* ---------- start ---------- */
small = innerWidth <= 820 && innerWidth * devicePixelRatio < 1300; try { const c = JSON.parse(localStorage.getItem("rega") || "[]"); if (Array.isArray(c)) cart = c.filter(good).slice(0, 20); } catch {}
$("#world").src = pic("world"); $("#shade").src = pic("shadow"); dress(); addEventListener("resize", place); calm.addEventListener("change", place); document.body.classList.add("quick"); place(); show(VIEWS.includes(location.hash.slice(1)) ? location.hash.slice(1) : "home", false); cam = null; side = sideWant; open = want; wake(); requestAnimationFrame(() => document.body.classList.remove("quick"));
Promise.all([$("#world"), ...$$("#front img")].map((i) => i.decode().catch(() => 0))).then(() => { document.body.classList.add("lit"); const rest = [...DIALS.map((d) => `dial_${d[0]}`), ...STRAPS.flatMap((s) => [`strap_${s[0]}`, `bstrap_${s[0]}`]), ...METALS.flatMap((m) => ["case", "bezel", "marks", "buckle", "hand_h", "hand_m", "back", "bbuckle"].map((n) => `${n}_${m[0]}`))]; (async () => { for (const n of rest) await fetchPic(n); window.__all = true; })(); });
window.__t = { get view() { return view; }, get cart() { return cart; }, get cfg() { return cfg; }, get state() { return { open, side, swap: !!swap, hot, editing, cam }; }, idle: () => !swap && Math.abs(open - want) < 0.001 && side === sideWant && !!cam && target().every((v, i) => Math.abs(v - cam[i]) < 1), sum, price, days, src: (n) => L[n].src, BASE };
