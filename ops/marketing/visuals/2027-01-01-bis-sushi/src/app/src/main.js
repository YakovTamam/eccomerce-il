import { DELIVERY, KINDS, MAX, SETS, SIDES, SIZES, STICKS, count, days, fresh, good, kind, price } from "./menu.js";
import G from "./geo.json";
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), el = (h) => { const t = document.createElement("template"); t.innerHTML = h.trim(); return t.content.firstChild; };
const nis = (n) => `${n.toLocaleString("he-IL")} ₪`, calm = matchMedia("(prefers-reduced-motion: reduce)"), ease = (t) => t * t * (3 - 2 * t);
let small = false; const pic = (n) => `img/${small && !n.startsWith("c_") ? "s_" : ""}${n}.webp`;

/* ---------- one camera for everything: a point on the counter (cm) -> a point in the 2880 x 1800 picture ---------- */
const PW = 2880, PH = 1800, PX = 47, OX = 835, OY = 1090, D = 80, E = (39 * Math.PI) / 180, sE = Math.sin(E), cE = Math.cos(E);
const P = ([x, y, z]) => { const q = D + y * cE - z * sE; return [OX + (PX * D * x) / q, OY - (PX * D * (y * sE + z * cE)) / q, D / q]; };
const CW = 4.35, CD = 8.1, BACK = 8.6, cell = (n) => [(2 - (n % 5)) * CW, BACK - 0.65 - (Math.floor(n / 5) + 0.5) * CD, 0];
const RIM = P([0, BACK - 17.5 + 0.15, 0.62])[1] - 2; const scene = $("#w"), under = $("#under"), tray = $("#tray"), hits = $("#hits"), N = 15;
const put = (e, x, y, w, h) => Object.assign(e.style, { left: `${x}px`, top: `${y}px`, ...(w && { width: `${w}px`, height: `${h}px` }) });

/* ---------- the pictures: each place has the piece itself and its shadow on the lacquer ---------- */
const ready = {}, fetchPic = (n) => (ready[n] ||= (() => { const i = new Image(); i.src = pic(n); return i.decode().then(() => true, () => true); })());
const spot = Array.from({ length: N }, (_, n) => { const at = P(cell(n)), t = ["u", "p"].map((c) => { const e = el(`<div class="t ${c}"></div>`); put(e, at[0] - 145, at[1] - 235); e.style.backgroundPosition = `${-290 * (n % 5)}px ${-410 * Math.floor(n / 5)}px`; e.style.opacity = 0; return e; }); under.append(t[0]); return { n, u: t[0], p: t[1], k: null, at }; });
const chopA = el(`<img class="chop" alt="">`), chopB = el(`<img class="chop" alt="">`); tray.append(...spot.map((s) => s.p), chopA, chopB); chopA.style.zIndex = 1; chopB.style.zIndex = 3;
const dish = SIDES.map(([id], i) => { const [x0, y0, x1, y1] = G.dishes, cut = [y0, P([-14.5, 1, -0.75])[1], P([-14.5, -4.8, -0.75])[1], y1], e = el(`<div class="side"><img alt=""></div>`); put(e, x0, cut[i], x1 - x0, cut[i + 1] - cut[i]); Object.assign($("img", e).style, { left: 0, top: `${y0 - cut[i]}px`, width: `${x1 - x0}px`, height: `${y1 - y0}px` }); $("#sides").append(e); return [id, e]; });
put($("#more"), G.more[0], G.more[1], G.more[2] - G.more[0], G.more[3] - G.more[1]); for (const c of [chopA, chopB]) Object.assign(c.style, { width: `${G.chop[2] - G.chop[0]}px`, height: `${G.chop[3] - G.chop[1]}px` });

/* ---------- state ---------- */
let W = 0, H = 0, stackd = false, view = "", cfg = fresh(), editing = -1, cart = [], cam = null, raf = 0, last = 0, green = false, undo = null, jobs = [], busy = false, moving = 0;
const demo = { ...fresh(15), p: SETS[0][2][15] }, now = () => (window.__now ? new Date(window.__now) : new Date()), shown = () => (view === "home" || !view ? demo : cfg);

/* ---------- the tray: what stands in it follows what was chosen ---------- */
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const dressed = (s, k) => { for (const [e, c] of [[s.u, "u_"], [s.p, "p_"]]) e.style.backgroundImage = `url(${pic(c + k)})`; };
const play = (e, frames, o) => { moving++; const a = e.animate(frames, { fill: "none", easing: "linear", ...o }); return a.finished.catch(() => 0).finally(() => moving--); };
function away(s) { s.p.getAnimations().forEach((a) => a.cancel()); s.u.style.opacity = s.p.style.opacity = 0; if (!calm.matches) play(s.p, [{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateY(-46px)" }], { duration: 230, easing: "ease-in" }); }
async function drop(s, k, late) { // ready-made: every piece comes down into its place, one after the other
  await Promise.all([fetchPic("p_" + k), fetchPic("u_" + k), wait(late)]); if (s.k !== k || s.on) return; s.on = true; dressed(s, k); s.p.style.opacity = s.u.style.opacity = 1; if (calm.matches) return; const c = cell(s.n); await play(s.p, Array.from({ length: 13 }, (_, i) => { const t = i / 12, q = P([c[0], c[1], 7 * (1 - t) ** 2]); return { transform: `translate(${q[0] - s.at[0]}px,${q[1] - s.at[1]}px) scale(${q[2] / s.at[2]})`, opacity: clamp(t * 3) }; }), { duration: 430 });
}
const DR = [0.66, -0.42, 0.6].map((v, _, a) => v / Math.hypot(...a)), SD = [DR[1], -DR[0], 0].map((v, _, a) => v / Math.hypot(...a)), TIP0 = [0, 0, 9], add3 = (a, b, k = 1) => a.map((v, i) => v + b[i] * k), T0 = P(TIP0), HAND = (at, k) => P(add3(add3(at, DR, 23), SD, k * 1.25));
function stick(tip, k, gap) { // one chopstick, from its tip to the hand
  const a = P(add3(tip, SD, k * gap)), b = HAND(tip, k), H0 = HAND(TIP0, k), o = [H0[0] - T0[0], H0[1] - T0[1]], n = [b[0] - a[0], b[1] - a[1]], l = o[0] ** 2 + o[1] ** 2, c = (o[0] * n[0] + o[1] * n[1]) / l, s = (o[0] * n[1] - o[1] * n[0]) / l, x = T0[0] - G.chop[0], y = T0[1] - G.chop[1]; return `matrix(${c},${s},${-s},${c},${a[0] - c * x + s * y},${a[1] - s * x - c * y})`;
}
async function carry(s, k, fast) { // the chopsticks take it from its plate and lay it down
  await Promise.all([fetchPic("p_" + k), fetchPic("u_" + k), fetchPic("chop_a"), fetchPic("chop_b")]); if (s.k !== k || s.on) return; s.on = true; dressed(s, k); const from = G.plates.find((p) => p[0] === k).slice(1), to = cell(s.n), dur = fast ? 720 : 1150, lay = 0.76, F = [], A = [], B = [], mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  for (let i = 0; i <= 46; i++) {
    const t = i / 46, go = ease(clamp((t - 0.26) / (lay - 0.26))), w = mix(from, to, go); w[2] += Math.sin(Math.PI * go) * 7.5; const q = P(w), sc = (q[2] / s.at[2]) * (0.94 + 0.06 * go), come = 1 - ease(clamp(t / 0.17)), leave = ease(clamp((t - 0.85) / 0.15)), gap = 3.1 - 1.15 * ease(clamp((t - 0.14) / 0.12)) + 1.3 * ease(clamp((t - lay) / 0.1)), tip = add3(add3(w, [0, 0, 1.5]), [5, -1, 8], come + leave), op = clamp(1.5 - 1.5 * Math.max(come, leave) ** 2);
    F.push({ transform: `translate(${q[0] - s.at[0]}px,${q[1] - s.at[1]}px) scale(${sc})`, opacity: clamp((t - 0.12) / 0.1) }); A.push({ transform: stick(tip, -1, gap), opacity: op }); B.push({ transform: stick(tip, 1, gap), opacity: op });
  }
  s.p.style.zIndex = 2; s.p.style.opacity = 1; setTimeout(() => { if (s.k === k) s.u.style.opacity = 1; }, dur * (lay - 0.1));
  await Promise.all([play(s.p, F, { duration: dur }), play(chopA, A, { duration: dur }), play(chopB, B, { duration: dur })]); s.p.style.zIndex = "";
}
async function work() { if (busy) return; busy = true; while (jobs.length) { if (calm.matches || jobs.length > 3) { const all = jobs.splice(0); all.forEach(([s, k], i) => drop(s, k, calm.matches ? 0 : i * 75)); await wait(calm.matches ? 0 : 300); } else { const [s, k] = jobs.shift(); if (s.k === k) await carry(s, k, jobs.length > 0); } } busy = false; }
function sync(quiet) { // compare what was chosen with what is standing in the tray
  const c = shown(), add = []; for (const s of spot) { const k = c.p[s.n] || null; if (s.k === k) continue; if (s.k && s.on) away(s); s.k = k; s.on = false; if (k) add.push([s, k]); }
  if (add.length === 1 && !quiet && view === "fill") jobs.push(add[0]); else add.forEach(([s, k], i) => drop(s, k, quiet || calm.matches ? 0 : 200 + i * 75)); work();
  for (const t of spot.slice(5, 10)) t.u.style.clipPath = c.size === 10 ? `inset(0 0 ${(t.at[1] + 175 - RIM).toFixed(1)}px)` : ""; // the small tray ends here, and so does what it mirrors
  $("#more").style.opacity = c.size === 15 ? 1 : 0; for (const [id, e] of dish) e.style.opacity = c[id] ? 1 : 0; for (const b of $$(".h", hits)) { const k = cfg.p[b.dataset.n]; b.hidden = !k; if (k) b.setAttribute("aria-label", `להוציא מהמגש: ${kind(k)[1]}, מקום ${+b.dataset.n + 1}`); }
}
hits.append(...spot.map((s) => { const b = el(`<button type="button" class="h" data-n="${s.n}" hidden></button>`), w = 205 * s.at[2]; put(b, s.at[0] - w / 2, s.at[1] - 165, w, 270); b.onclick = () => { take(s.n); const r = $$(".h:not([hidden])", hits); (r.find((x) => +x.dataset.n > s.n) || r.at(-1) || $("#body h2")).focus({ preventScroll: true }); }; return b; }), ...G.plates.map(([k, ...at]) => { const q = P(at), b = el(`<button type="button" class="pl" tabindex="-1" aria-hidden="true" data-k="${k}"></button>`); put(b, q[0] - 92, q[1] - 125, 184, 230); b.onclick = () => lay(k); return b; }));

/* ---------- where the camera stands ---------- */
function target() {
  const c = Math.max(W / PW, H / PH), hh = stackd ? $("#stage").clientHeight : H; if (stackd) { const [x0, x1, y0, y1] = { home: [110, 1600, 330, 1790], size: [110, 1570, 850, 1790], fill: [130, 1540, 195, cfg.size === 10 ? 1450 : 1730], extras: [0, 1500, 640, 1790], sum: [0, 1540, 640, 1790], bag: [0, 1540, 640, 1790] }[view], s = Math.max(Math.min(W / (x1 - x0), hh / (y1 - y0)), view === "fill" ? W / 1900 : 0, W / PW, hh / PH); return [s, clamp(W / 2 - ((x0 + x1) / 2) * s, W - PW * s, 0), clamp(view === "fill" ? hh - y1 * s : hh / 2 - ((y0 + y1) / 2) * s, hh - PH * s, 0)]; }
  const k = { home: 1, size: 1.1, fill: 1, extras: 1.1, sum: 1, bag: 1 }[view], x = view === "extras" ? 0 : 110, s = Math.max(c, Math.min(c * k, (W * 0.56) / (1510 - x))); return [s, clamp(-x * s, W - PW * s, 0), clamp(H - (view === "home" ? 1745 : 1795) * s, H - PH * s, 0)];
}
const wake = () => { raf ||= requestAnimationFrame(tick); };
function tick(t) { raf = 0; const dt = Math.min(0.05, (t - last) / 1000 || 0), q = target(); last = t; cam = cam ? cam.map((v, i) => (calm.matches || Math.abs(q[i] - v) < (i ? 0.1 : 0.0002) ? q[i] : v + (q[i] - v) * (1 - Math.exp(-dt * 5)))) : q; scene.style.transform = `translate(${cam[1]}px,${cam[2]}px) scale(${cam[0]})`; if (q.some((v, i) => v !== cam[i])) wake(); }
function place() { W = innerWidth; H = innerHeight; stackd = W <= 820 || W / H < 1.2; document.body.classList.toggle("stack", stackd); document.documentElement.style.setProperty("--top", Math.round(H * (H < 620 ? 0.36 : 0.43)) + "px"); cam = null; wake(); }

/* ---------- pages ---------- */
const STEPS = [["size", "גודל"], ["fill", "מילוי"], ["extras", "לצד"]], VIEWS = ["home", "size", "fill", "extras", "sum", "bag"], isStep = (v) => STEPS.some((s) => s[0] === v), say = (t) => { $("#say").textContent = ""; setTimeout(() => { $("#say").textContent = t; }, 60); };
const places = (n) => (n === 1 ? "מקום אחד" : `${n} מקומות`), pieces = (c) => { const m = new Map(); c.p.forEach((k) => k && m.set(k, (m.get(k) || 0) + 1)); return KINDS.filter((k) => m.has(k[0])).map((k) => [k, m.get(k[0])]); };
function show(v, focus = true) {
  if (!VIEWS.includes(v)) v = "home"; if (v === "sum" && !count(cfg)) v = "fill"; if (v === "extras" && !count(cfg)) v = "fill"; const was = view; view = v; document.body.dataset.v = v; if (v === "home") editing = -1; const id = isStep(v) ? "step" : v; $$(".v").forEach((s) => s.classList.toggle("on", s.id === "v-" + id)); if (isStep(v)) drawStep(); if (v === "sum") drawSum(); if (v === "bag") drawBag(); badge(); const n = $(".v.on"); n.scrollTop = 0; if (focus && was) $("h1,h2", n)?.focus({ preventScroll: true }); sync(!was); wake();
}
const go = (v) => { if (location.hash === "#" + v) show(v); else location.hash = v; }; addEventListener("hashchange", () => show(location.hash.slice(1) || "home"));
document.addEventListener("click", (e) => { const b = e.target.closest("[data-to]"); if (b) { if (b.dataset.new !== undefined) { cfg = fresh(); editing = -1; undo = null; green = false; } go(b.dataset.to); } });
$("#ready").onclick = () => { cfg = { ...fresh(), p: [...SETS[0][2][10]] }; editing = -1; undo = null; green = false; go("fill"); };
const radios = (bx, items, val, pick, make) => { // one tab stop, arrows move
  if (bx.childElementCount !== items.length) { bx.replaceChildren(...items.map((it) => { const b = el(make(it)); b.setAttribute("role", "radio"); b.onclick = () => pick(it[0]); return b; })); bx.onkeydown = (e) => { const d = { ArrowLeft: 1, ArrowDown: 1, ArrowRight: -1, ArrowUp: -1 }[e.key], a = $$("button", bx); if (!d) return; e.preventDefault(); const n = a[(a.indexOf(document.activeElement) + d + a.length) % a.length]; n.focus(); n.click(); }; }
  $$("button", bx).forEach((b, i) => { const on = items[i][0] === val; b.setAttribute("aria-checked", on); b.tabIndex = on ? 0 : -1; });
};
const plain = (t) => `<button type="button">${t[1]}</button>`;
function lay(k) { const n = cfg.p.indexOf(null); undo = null; if (n < 0) { drawFill(true); return say("המגש מלא"); } cfg.p[n] = k; sync(); drawFill(); say(`${kind(k)[1]} במגש. ${count(cfg) === cfg.size ? "המגש מלא" : `נשארו ${places(cfg.size - count(cfg))}`}`); }
function take(n) { const k = cfg.p[n]; if (!k) return; undo = null; cfg.p[n] = null; sync(); drawFill(); say(`${kind(k)[1]} יצא מהמגש`); }
function fill(p, t) { undo = count(cfg) ? [...cfg.p] : null; cfg.p = [...p]; sync(); drawFill(); say(t); }
const resize = (n) => { const all = cfg.p.filter(Boolean); cfg.p = Array.from({ length: n }, (_, i) => (cfg.size === n ? cfg.p[i] : cfg.p[i] || null)); const lost = all.length - count(cfg); if (lost > 0) { const rest = all.slice(-lost); cfg.p = cfg.p.map((k) => k || rest.shift() || null); } if (cfg.size !== n && [1, 2].includes(cfg.sticks)) cfg.sticks = n === 10 ? 1 : 2; cfg.size = n; undo = null; sync(); };
function drawFill(full) {
  const free = cfg.size - count(cfg), have = (k) => cfg.p.filter((x) => x === k).length; for (const e of $$(".k")) { const n = have(e.dataset.k); e.hidden = green && !kind(e.dataset.k)[4]; e.classList.toggle("none", !n); $("output", e).textContent = n; $(".add", e).setAttribute("aria-disabled", !free); }
  const l = $("#left"); l.innerHTML = `<span>${free === cfg.size ? `${places(free)} במגש` : free > 1 ? `נשארו ${places(free)}` : free ? "נשאר מקום אחד" : full ? `המגש מלא. ${stackd ? "נוגעים" : "לוחצים"} על חתיכה כדי להוציא` : "המגש מלא"}</span>`;
  const act = (t, fn) => { const b = el(`<button type="button" class="alt">${t}</button>`); b.onclick = fn; l.append(b); }; if (undo) act("להחזיר את מה שהיה", () => { const p = undo; fill(p, "המגש הקודם חזר"); undo = null; drawFill(); $("#body h2").focus({ preventScroll: true }); }); else if (!free && cfg.size === 10) act("לעבור למגש גדול", () => { resize(15); drawFill(); say("המגש גדל, נשארו 5 מקומות"); $("#body h2").focus({ preventScroll: true }); }); if (count(cfg) && !undo) act("לרוקן", () => { fill(Array(cfg.size).fill(null), "המגש ריק"); $("#body h2").focus({ preventScroll: true }); }); total();
}
function total() { const empty = !count(cfg); $("#tot").textContent = empty && view !== "size" ? "" : empty ? "" : nis(price(cfg)); $("#next").setAttribute("aria-disabled", view === "fill" && empty); }
function drawStep() {
  const i = STEPS.findIndex((s) => s[0] === view), b = $("#body"); $("#steps").replaceChildren(...STEPS.map(([id, n], j) => el(`<li><button type="button" data-to="${id}"${j === i ? ' aria-current="step"' : ""}>${n}</button></li>`)));
  if (view === "size") { if (b.dataset.s !== view) b.innerHTML = '<h2 tabindex="-1">כמה רעבים?</h2><p>במקום אחד נכנסים ניגירי אחד או שני רולים. משלמים רק על מה ששמים במגש.</p><div class="opts" role="radiogroup" aria-label="גודל המגש"></div>'; radios($(".opts"), SIZES, cfg.size, (n) => { resize(n); drawStep(); say(SIZES.find((s) => s[0] === n)[1]); }, (s) => `<button type="button">${s[1]}<small>${s[2]}</small></button>`); }
  if (view === "fill") {
    if (b.dataset.s !== view) {
      b.innerHTML = '<h2 tabindex="-1">מה שמים במגש?</h2><div class="row" id="sets" role="group" aria-label="מגשים מוכנים"></div><div id="left"></div><div id="kinds"></div>';
      $("#sets").append(...SETS.map(([, n, p]) => { const x = el(`<button type="button">${n}</button>`); x.onclick = () => fill(p[cfg.size], `${n}: המגש מלא`); return x; }), (() => { const x = el('<button type="button" aria-pressed="false">רק צמחוני</button>'); x.onclick = () => { green = !green; x.setAttribute("aria-pressed", green); drawFill(); }; return x; })());
      $("#kinds").append(...KINDS.map(([id, n, what, pr]) => { const e = el(`<div class="k" data-k="${id}"><button type="button" class="add" aria-label="להוסיף ${n}, ${what}, ${nis(pr)}"><img src="img/c_${id}.webp" alt="" width="100" height="100" draggable="false"><span><b>${n}</b><small><i>${nis(pr)}</i>, ${what}</small></span></button><button type="button" class="m less" aria-label="להוריד ${n}">−</button><output>0</output><button type="button" class="m more" aria-label="עוד ${n}">+</button></div>`); $(".add", e).onclick = $(".more", e).onclick = () => lay(id); $(".less", e).onclick = () => { take(cfg.p.lastIndexOf(id)); if (!cfg.p.includes(id)) $(".add", e).focus(); }; return e; }));
    } $("#sets [aria-pressed]").setAttribute("aria-pressed", green); drawFill();
  }
  if (view === "extras") {
    if (b.dataset.s !== view) { b.innerHTML = `<h2 tabindex="-1">מה שמים לצד?</h2><p>הכול כלול במחיר. מה שלא צריך, לא שולחים.</p><div class="togs">${SIDES.map(([id, n]) => `<button type="button" class="tog" data-x="${id}"><span>${n}</span><span></span></button>`).join("")}</div><div class="sticks"><span id="ls">זוגות מקלות</span><div class="step" role="group" aria-labelledby="ls"><button type="button" data-q="-1" aria-label="פחות">−</button><output></output><button type="button" data-q="1" aria-label="עוד">+</button></div></div>`; $$(".tog").forEach((t) => (t.onclick = () => { cfg[t.dataset.x] = !cfg[t.dataset.x]; sync(); drawStep(); })); $$("[data-q]", b).forEach((t) => (t.onclick = () => { cfg.sticks += +t.dataset.q; drawStep(); if (t.disabled) $(`[data-q="${-t.dataset.q}"]`, b).focus(); say(`${cfg.sticks} זוגות מקלות`); })); }
    $$(".tog").forEach((t) => { const on = cfg[t.dataset.x]; t.setAttribute("aria-pressed", on); t.lastChild.textContent = on ? "בפנים" : "בלי"; }); $(".sticks output").textContent = cfg.sticks; $$("[data-q]", b).forEach((t) => { const n = cfg.sticks + +t.dataset.q; t.disabled = n < 0 || n > STICKS; });
  }
  b.dataset.s = view; const n = STEPS[i + 1], x = $("#next"); x.textContent = n ? `הלאה: ${n[1]}` : "לראות את המגש"; x.onclick = () => { if (view === "fill" && !count(cfg)) { say("המגש עוד ריק"); return $("#kinds .k:not([hidden]) .add").focus(); } go(n ? n[0] : "sum"); }; total();
}
const sides = (c) => [...SIDES.filter((s) => c[s[0]]).map((s) => s[1]), c.sticks === 0 ? "בלי מקלות" : c.sticks === 1 ? "זוג מקלות" : `${c.sticks} זוגות מקלות`].join(", ");
const has = (c) => [...new Set([...pieces(c).flatMap(([k]) => k[5]), ...SIDES.filter((s) => c[s[0]]).flatMap((s) => s[2])])].join(", ");
function drawSum() {
  const v = $("#v-sum"), free = cfg.size - count(cfg), h = has(cfg);
  v.innerHTML = `<h2 tabindex="-1">זה המגש שלכם</h2><ul class="list">${pieces(cfg).map(([k, n]) => `<li><span>${n > 1 ? `${n} × ` : ""}${k[1]}</span><b>${nis(n * k[3])}</b></li>`).join("")}</ul><div class="two"><button type="button" class="alt" data-to="fill">${free ? `לשנות, יש עוד ${places(free)}` : "לשנות את המגש"}</button></div><p>לצד: ${sides(cfg)}. <button type="button" class="alt" data-to="extras" aria-label="לשנות מה לצד">לשנות</button></p>${h ? `<p class="has">מכיל: ${h}.</p>` : ""}<p class="has">מגלגלים את המגש רק אחרי ההזמנה.</p><div class="buy"><span class="pr">${nis(price(cfg) * cfg.n)}</span><div class="step" role="group" aria-label="כמה מגשים"><button type="button" data-q="-1" aria-label="פחות">−</button><output>${cfg.n}</output><button type="button" data-q="1" aria-label="עוד">+</button></div><button type="button" class="go" id="add">${editing >= 0 ? "לשמור" : "להוסיף לסל"}</button></div>`;
  $$("[data-q]", v).forEach((b) => { b.disabled = cfg.n + +b.dataset.q < 1 || cfg.n + +b.dataset.q > MAX; b.onclick = () => { cfg.n += +b.dataset.q; drawSum(); const f = $(`#v-sum [data-q="${b.dataset.q}"]`); (f.disabled ? $("#add") : f).focus(); say(`${cfg.n}, ${nis(price(cfg) * cfg.n)}`); }; }); $("#add").onclick = add;
}
const keep = () => { try { localStorage.setItem("bis", JSON.stringify(cart)); } catch {} }, key = (c) => JSON.stringify([c.size, [...c.p].map(String).sort(), c.soy, c.ginger, c.wasabi, c.sticks]), same = (a, b) => key(a) === key(b), title = (c) => `מגש של ${count(c)}`;
function add() { const l = { ...cfg, p: [...cfg.p] }, at = editing; if (at >= 0) cart.splice(at, 1); const twin = cart.find((c) => same(c, l)); if (twin) twin.n = Math.min(MAX, twin.n + l.n); else cart.splice(at >= 0 ? at : cart.length, 0, l); editing = -1; cfg = fresh(); keep(); say(`המגש בסל. סך הכול ${nis(sum())}`); go("bag"); }
const trays = () => cart.reduce((a, c) => a + c.n, 0), sum = () => cart.reduce((a, c) => a + c.n * price(c), 0), plural = (n) => (n === 1 ? "מגש אחד" : `${n} מגשים`);
const badge = () => { const n = trays(); $("#bagb").textContent = n ? `הסל, ${nis(sum())}` : "הסל ריק"; $("#bagb").setAttribute("aria-label", n ? `הסל, ${plural(n)}, ${nis(sum())}` : "הסל ריק"); };
const mini = (c) => `<span class="pic">${c.p.map((k) => `<i>${k ? `<img src="img/c_${k}.webp" alt="">` : ""}</i>`).join("")}</span>`;

/* ---------- the bag ---------- */
const who = { way: "delivery", day: "", time: "", name: "", phone: "", address: "", note: "" };
function drawBag() {
  const v = $("#v-bag"); if (!cart.length) { v.innerHTML = '<h2 tabindex="-1">הסל עוד ריק</h2><div class="two"><button class="go" type="button" data-to="size" data-new>למלא מגש</button></div>'; return; }
  const ds = days(now()); if (!ds.some((d) => d.id === who.day)) who.day = ds[0].id;
  v.innerHTML = '<h2 tabindex="-1">הסל שלכם</h2><div class="cols"><div><div id="items"></div><button class="alt" type="button" data-to="size" data-new style="margin-block-start:10px">למלא עוד מגש</button></div><form novalidate><p class="lab" id="lw">איך מקבלים?</p><div class="row" role="radiogroup" aria-labelledby="lw" id="way"></div><p class="lab" id="ld">מתי?</p><div class="row" role="radiogroup" aria-labelledby="ld" id="when"></div><label>שעה<select name="time"></select></label><label>שם<input name="name" autocomplete="name"></label><label>טלפון<input name="phone" type="tel" inputmode="tel" autocomplete="tel" dir="ltr"></label><label id="adr">כתובת למשלוח<input name="address" autocomplete="street-address"></label><label>הערה, למשל רגישות לאוכל<textarea name="note" rows="2"></textarea></label><ul class="bill" id="bill"></ul><p class="sum"><span>סך הכול</span><span id="total"></span></p><p class="err" id="err" role="alert"></p><button class="go wide" type="submit">להמשיך לתשלום</button></form></div>';
  const f = $("form", v); for (const n of ["name", "phone", "address", "note"]) { f.elements[n].value = who[n]; f.elements[n].oninput = () => (who[n] = f.elements[n].value); } f.elements.time.onchange = () => { who.time = f.elements.time.value; };
  $("#items").replaceChildren(...cart.map((c, i) => { const l = el(`<div class="item">${mini(c)}<div><h3>${title(c)}</h3><p>${pieces(c).map(([k, n]) => `${n > 1 ? `${n} × ` : ""}${k[1]}`).join(", ")}</p><p>${sides(c)}</p><div class="links"><button type="button" class="less">${c.n === 1 ? "להוריד" : "פחות"}</button><span class="num">${c.n}</span><button type="button" class="plus">עוד</button><button type="button" class="edit">לשנות</button></div></div><b>${nis(c.n * price(c))}</b></div>`);
    const on = (q, a, fn) => { const b = $(q, l); b.setAttribute("aria-label", `${a}: ${title(c)}`); b.onclick = fn; }, redo = (q) => { keep(); badge(); drawBag(); ($$(q)[i] || $("#v-bag h2")).focus(); say(cart.length ? `סך הכול ${nis(sum())}` : "הסל ריק"); };
    on(".less", c.n === 1 ? "להוריד מהסל" : "אחד פחות", () => { if (--c.n < 1) cart.splice(i, 1); redo(".less"); }); on(".plus", "עוד אחד", () => { c.n = Math.min(MAX, c.n + 1); redo(".plus"); }); on(".edit", "לשנות", () => { editing = i; cfg = { ...c, p: [...c.p] }; undo = null; go("sum"); }); return l; }));
  const bill = () => {
    const send = who.way === "delivery", day = ds.find((d) => d.id === who.day), s = f.elements.time; if (!day.times.includes(who.time)) who.time = day.times[0]; if (s.dataset.d !== day.id) { s.dataset.d = day.id; s.replaceChildren(...day.times.map((t) => new Option(t, t))); } s.value = who.time;
    radios($("#way"), [["delivery", "שליח עד הבית"], ["pickup", "איסוף מהדלפק"]], who.way, (x) => { who.way = x; bill(); }, plain); radios($("#when"), ds.map((d) => [d.id, d.name]), who.day, (x) => { who.day = x; bill(); }, plain);
    $("#adr").hidden = !send; $("#bill").innerHTML = `<li><span>${plural(trays())}</span><b>${nis(sum())}</b></li>${send ? `<li><span>שליח</span><b>${nis(DELIVERY)}</b></li>` : ""}`; $("#total").textContent = nis(sum() + (send ? DELIVERY : 0));
  }; bill();
  f.onsubmit = (e) => { e.preventDefault(); const ask = [["name", who.name.trim().length > 1, "חסר שם"], ["phone", /^0\d{8,9}$/.test(who.phone.replace(/[\s-]/g, "")), "מספר הטלפון לא נראה שלם"], ["address", who.way === "pickup" || who.address.trim().length > 4, "חסרה כתובת למשלוח"]], bad = ask.find((m) => !m[1]); for (const [n, ok] of ask) { const q = f.elements[n]; if (ok) { q.removeAttribute("aria-invalid"); q.removeAttribute("aria-describedby"); } else { q.setAttribute("aria-invalid", "true"); q.setAttribute("aria-describedby", "err"); } }
    if (bad) { $("#err").textContent = bad[2]; f.elements[bad[0]].focus(); return; } const total = $("#total").textContent, d = ds.find((x) => x.id === who.day).name; v.innerHTML = `<h2 tabindex="-1">כאן עוברים לתשלום</h2><p style="margin-block-start:14px">${who.way === "pickup" ? "איסוף מהדלפק" : "שליח"}: ${d}, ${who.time}.</p><p style="margin-block-start:10px">בחנות אמיתית נפתח עכשיו עמוד התשלום המאובטח של חברת הסליקה, על סך ${total}. זו חנות הדגמה: לא חויבתם, ולא נשלחה הזמנה.</p><button class="go" type="button" id="again" style="margin-block-start:20px">חזרה לסל</button>`; $("#again").onclick = () => { drawBag(); $("#v-bag h2").focus(); }; $("h2", v).focus(); v.scrollTop = 0; };
}

/* ---------- start ---------- */
small = innerWidth <= 820 && innerWidth * devicePixelRatio < 1300; try { const c = JSON.parse(localStorage.getItem("bis") || "[]"); if (Array.isArray(c)) cart = c.filter(good).slice(0, 20); } catch {}
$("#world").src = pic("world"); $("#more").src = pic("more"); dish.forEach(([, e]) => ($("img", e).src = pic("dish"))); chopA.src = pic("chop_a"); chopB.src = pic("chop_b");
addEventListener("resize", place); calm.addEventListener("change", place); document.body.classList.add("quick"); W = innerWidth; view = ""; show(VIEWS.includes(location.hash.slice(1)) ? location.hash.slice(1) : "home", false); place(); requestAnimationFrame(() => document.body.classList.remove("quick"));
Promise.all([$("#world"), $("#more")].map((i) => i.decode().catch(() => 0)).concat(fetchPic("p_salmon"))).then(async () => { document.body.classList.add("lit"); for (const k of KINDS) await Promise.all([fetchPic("p_" + k[0]), fetchPic("u_" + k[0])]); window.__all = true; });
window.__t = { get view() { return view; }, get cart() { return cart; }, get cfg() { return cfg; }, get tray() { return spot.map((s) => (s.on ? s.k : null)); }, get state() { return { editing, cam, green, busy, moving }; }, idle: () => !busy && !jobs.length && !moving && spot.every((s) => !s.k || s.on) && !!cam && target().every((v, i) => Math.abs(v - cam[i]) < 1), sum, price, days };
