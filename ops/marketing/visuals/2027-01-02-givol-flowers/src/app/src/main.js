import { DELIVERY, FLOWERS, LEAST, LONG, MAX, PAPERS, PLACES, READY, cleanWords, flower, fresh, good, price, spot, tally, title } from "./shop.js";
import G from "./geo.json";
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), el = (h) => { const t = document.createElement("template"); t.innerHTML = h.trim(); return t.content.firstChild; };
const nis = (n) => `${n.toLocaleString("he-IL")} ₪`, calm = matchMedia("(prefers-reduced-motion: reduce)"), esc = (s) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`), wait = (ms) => new Promise((r) => setTimeout(r, ms));
let small = false; const pic = (n, d = "") => `img/${d}${small ? "s_" : ""}${n}.webp`;
const PW = 2880, PH = 1800;

/* ---------- state ---------- */
let W = 0, H = 0, stackd = false, view = "", cfg = null, editing = -1, cart = [], cam = null, raf = 0, last = 0;
const VIEWS = ["home", "stems", "paper", "card", "bag"], STEPS = [["stems", "הזר"], ["paper", "עטיפה"], ["card", "ברכה"]], isStep = (v) => STEPS.some((s) => s[0] === v), say = (t) => { $("#say").textContent = ""; setTimeout(() => { $("#say").textContent = t; }, 60); };

/* ---------- words on a card: four corners of it -> a matrix ---------- */
const QW = 900, QH = 600;
function onto([[x0, y0], [x1, y1], [x2, y2], [x3, y3]], w = QW, h = QH) { // 0 top left, 1 top right, 2 bottom right, 3 bottom left
  const dx1 = x1 - x2, dx2 = x3 - x2, dx3 = x0 - x1 + x2 - x3, dy1 = y1 - y2, dy2 = y3 - y2, dy3 = y0 - y1 + y2 - y3, k = dx1 * dy2 - dx2 * dy1, g = (dx3 * dy2 - dx2 * dy3) / k, q = (dx1 * dy3 - dx3 * dy1) / k;
  return `matrix3d(${[(x1 - x0 + g * x1) / w, (y1 - y0 + g * y1) / w, 0, g / w, (x3 - x0 + q * x3) / h, (y3 - y0 + q * y3) / h, 0, q / h, 0, 0, 1, 0, x0, y0, 0, 1].join()})`;
}

/* ---------- the workshop: four bouquets on the table, and the one under the hand lifts a little ---------- */
const room = $("#room"), peeps = {}; let nobody = 0;
for (const t of [...READY].sort((a, b) => G.home[a.id].box[3] - G.home[b.id].box[3])) { // the back row first
  const g = G.home[t.id], [x0, y0] = g.up, [a, b, c, d] = g.box, w = c - a, near = t.id === "darom", m = near ? 0.2 : 0.12, top = near ? 130 : 20, o = el(`<button type="button" class="door" data-k="${t.id}" aria-label="${t.name}: ${t.line}, ${nis(price(t))}" style="left:${Math.max(8, a + w * m)}px;top:${b + top}px;width:${w * (1 - 2 * m)}px;height:${d - b - top}px"></button>`), p = el(`<img class="peep" alt="" style="left:${x0}px;top:${y0}px;width:${g.up[2] - x0}px;height:${g.up[3] - y0}px">`);
  room.append(p); peeps[t.id] = p; room.append(o);
}
for (const t of READY) { const c = el(`<button type="button" data-k="${t.id}"><span>${t.name}</span><small>${nis(price(t))}</small></button>`); $("#names").append(c); for (const b of [$(`.door[data-k=${t.id}]`), c]) { b.onclick = () => take(t.id); b.onpointerenter = b.onfocus = () => { nobody = 99; peek(t.id); for (const q of t.s) art(`${q[0]}_${q[1]}`); }; b.onpointerleave = b.onblur = () => peek(null); } }
$("#own").onclick = () => take(null); const peek = (id) => { for (const k in peeps) peeps[k].classList.toggle("on", k === id); };
async function idle() { const o = ["shuk", "shabat", "darom", "carmel"]; while (nobody < 4) { await wait(1900); if (nobody < 4 && view === "home") peek(o[nobody]); await wait(1200); if (nobody < 4) peek(null); nobody++; } } // each one lifts once, and then it is quiet

/* ---------- one bouquet: a picture for every stem in every place, and the paper that goes round them ---------- */
const TIE = G.tie, bunch = $("#bunch"), given = $("#given"), arts = new Map(); given.style.transform = onto(G.quad);
const art = (n) => { if (!arts.has(n)) { const i = new Image(); i.src = pic(n); arts.set(n, i.decode().catch(() => arts.delete(n))); } return arts.get(n); };
const lay = (n, c = "") => { const [a, b, x, y] = G.box[n]; return el(`<img alt="" class="${c}" data-n="${n}" src="${pic(n)}" style="left:${a}px;top:${b}px;width:${x - a}px;height:${y - b}px;transform-origin:${TIE[0] - a}px ${TIE[1] - b}px">`); };
for (const n of ["sh_empty", "sh_jug", "sh_tied", "jug"]) bunch.before(lay(n, "k_" + n)); bunch.after(lay("jugf", "k_jugf")); given.before(lay("card", "k_card"));
let run = 0, moving = false, tied = false, kind = "", turn = 0; const stage = $("#w"), stems = () => $$(".stem:not(.gone)", bunch);
function put(f, i, still) { const e = lay(`${f}_${i}`, "stem"); e.dataset.f = f; e.dataset.i = i; e.style.zIndex = 10 + i; e.style.setProperty("--a", `${[-7, 7, -3, 3, -11, 11, -5, 5, 0, -9, 9, -3, 3][i]}deg`); bunch.append(e); if (!still && !calm.matches) { e.classList.add("in"); const t = ++turn; e.decode().catch(() => 0).then(() => requestAnimationFrame(() => requestAnimationFrame(() => { e.classList.remove("in"); if (t === turn) nudge(i); }))); } return e; }
const nudge = (i) => { for (const e of stems()) if (+e.dataset.i !== i) { e.getAnimations().forEach((a) => a.id === "n" && a.cancel()); const a = e.animate([{ rotate: "0deg" }, { rotate: `${(+e.dataset.i % 2 ? 1 : -1) * 1.1}deg`, offset: 0.4 }, { rotate: "0deg" }], { duration: 620, delay: 180, easing: "ease-in-out" }); a.id = "n"; } };
const mark = () => { stage.dataset.full = stems().length > 2 ? "1" : "0"; };
function out(e) { if (calm.matches) return e.remove(); e.classList.add("gone", "in"); setTimeout(() => e.remove(), 420); }
async function fill(s) { // the stems go in one after another
  const me = ++run; moving = true; $$(".stem", bunch).forEach((e) => e.remove()); mark(); if (calm.matches) { await Promise.all(s.map((q) => art(q.join("_")))); if (me !== run) return; s.forEach((q) => put(q[0], q[1], true)); mark(); moving = false; return; }
  await wait(700); for (const q of s) { if (me !== run) return; await art(q.join("_")); if (me !== run) return; put(q[0], q[1]); mark(); await wait(230); } await wait(500); if (me === run) moving = false;
}
const PF = 9, BF = 5, wraps = {};
function wrapOf(k) { // nine pictures of the sheet closing, behind the stems and before them, and five of the bow
  return (wraps[k] ||= (async () => { const a = []; for (let i = 0; i < PF; i++) a.push([`p_${k}_${i}_b`, `p_${k}_${i}_f`]); const b = Array.from({ length: BF }, (_, i) => `b_${k}_${i}`), all = [...a.flat(), ...b].filter((n) => G.box[n]); await Promise.all(all.map(art)); if (all.some((n) => !arts.has(n))) { delete wraps[k]; throw 0; } const d = {}; for (const n of all) { d[n] = lay(n, "wrap"); d[n].style.zIndex = n.endsWith("_b") ? 1 : n[0] === "b" ? 42 : 40; bunch.append(d[n]); } await Promise.all(Object.values(d).map((i) => i.decode().catch(() => 0))); return d; })());
}
let step = [-1, -1]; const wrapAt = (d, k, i, j) => { step = [i, j]; $$(".wrap.on", bunch).forEach((e) => e.classList.remove("on")); for (const n of [`p_${k}_${i}_b`, `p_${k}_${i}_f`, `b_${k}_${j}`]) d?.[n]?.classList.add("on"); };
const nap = (ms, me) => (calm.matches ? Promise.resolve(me === run) : wait(ms).then(() => me === run));
async function follow() { // in the jug while it grows; then lifted out, set on the table, wrapped and tied
  const me = ++run, want = view === "paper" || view === "card"; moving = true; stage.dataset.card = view === "card" ? "1" : "0";
  if (!want) { if (tied || kind) { if (kind) for (let j = step[1]; j >= 0; j--) { wrapAt(await wraps[kind], kind, step[0], j); if (!(await nap(40, me))) return; } if (kind) for (let i = step[0]; i >= 0; i--) { wrapAt(await wraps[kind], kind, i, -1); if (!(await nap(45, me))) return; } wrapAt(null); kind = ""; stage.dataset.at = "lift"; if (!(await nap(460, me))) return; tied = false; stage.dataset.at = "back"; if (!(await nap(520, me))) return; } stage.dataset.at = "jug"; if (me === run) moving = false; return; }
  const k = cfg.paper, d = await wrapOf(k).catch(() => null); if (me !== run) return; if (!d) { moving = false; return say("התמונות לא נטענו. אפשר לבחור שוב"); }
  if (!tied) { stage.dataset.at = "up"; if (!(await nap(520, me))) return; stage.dataset.at = "off"; if (!(await nap(420, me))) return; stage.dataset.at = "down"; if (!(await nap(520, me))) return; tied = true; } stage.dataset.at = "tied";
  if (kind !== k || step[1] < BF - 1) { const from = kind === k ? step : [-1, -1]; if (kind && kind !== k) { const o = await wraps[kind]; for (let i = Math.max(step[0], 0); i >= 0; i -= 2) { wrapAt(o, kind, i, -1); if (!(await nap(40, me))) return; } } kind = k; if (!calm.matches) { for (let i = from[0] + 1; i < PF; i++) { wrapAt(d, k, i, -1); if (!(await nap(85, me))) return; } for (let j = Math.max(0, from[1]); j < BF; j++) { wrapAt(d, k, PF - 1, j); if (!(await nap(80, me))) return; } } wrapAt(d, k, PF - 1, BF - 1); }
  if (me === run) moving = false;
}
const tell = () => { const t = cfg?.words || "", n = Math.max(t.length, ...t.split("\n").map((l) => l.length * 2.6), t.split("\n").length * 14); given.textContent = t; given.style.fontSize = `${n < 16 ? 150 : n < 32 ? 122 : n < 56 ? 98 : 82}px`; };
const mini = (c) => { const m = el('<div class="mini" aria-hidden="true"><div></div></div>'), d = m.firstChild, a = (n, z) => { if (!G.box[n]) return; const e = lay(n); e.style.zIndex = z; d.append(e); }; a(`p_${c.paper}_${PF - 1}_b`, 1); c.s.forEach((q) => a(q.join("_"), 10 + q[1])); a(`p_${c.paper}_${PF - 1}_f`, 40); a(`b_${c.paper}_${BF - 1}`, 42); return m; };

/* ---------- where the camera stands ---------- */
function target() {
  const home = view === "home" || !view; if (stackd) { const hh = $("#stage").clientHeight, [x0, x1, y0, y1] = home ? [20, 1770, 300, 1540] : view === "card" ? [330, 1660, 420, 1610] : [200, 1500, 80, 1580], s = Math.max(Math.min(W / (x1 - x0), hh / (y1 - y0)), W / PW, hh / PH); return [s, clamp(W / 2 - ((x0 + x1) / 2) * s, W - PW * s, 0), clamp(hh / 2 - ((y0 + y1) / 2) * s, hh - PH * s, 0)]; }
  if (W / H < 1.5) { const s = W / PW; return [s, 0, 0]; } const c = Math.max(W / PW, H / PH), s = Math.min(H / 1545, Math.max(c, Math.min(c * 1.06, (W * 0.575) / (home ? 1760 : 1640)))), low = H - PH * s; return [s, 0, home ? clamp(H / 2 - 930 * s, low, 0) : Math.max(low, -28 * s)];
}
const scene = $("#w"), wake = () => { raf ||= requestAnimationFrame(tick); };
function tick(t) { raf = 0; const dt = Math.min(0.05, (t - last) / 1000 || 0), q = target(); last = t; cam = cam ? cam.map((v, i) => (calm.matches || Math.abs(q[i] - v) < (i ? 0.1 : 0.0002) ? q[i] : v + (q[i] - v) * (1 - Math.exp(-dt * 5)))) : q; scene.style.transform = `translate(${cam[1]}px,${cam[2]}px) scale(${cam[0]})`; if (q.some((v, i) => v !== cam[i])) wake(); }
function place() { W = innerWidth; H = innerHeight; stackd = W <= 820 || W / H < 1.2; document.body.classList.toggle("stack", stackd); document.body.classList.toggle("low", !stackd && W / H < 1.5); document.body.classList.toggle("wide", !stackd && (H / 1545) * PW < W + 2); document.documentElement.style.setProperty("--top", Math.round(H * (H < 620 ? 0.36 : 0.40)) + "px"); cam = null; wake(); }

/* ---------- pages ---------- */
function take(id) { cfg = fresh(id); editing = -1; nobody = 99; run++; tied = false; kind = ""; wrapAt(null); stage.dataset.at = "jug"; $$(".stem", bunch).forEach((e) => e.remove()); mark(); go("stems"); }
function enter(id) { // the workshop comes closer to one place on the table
  const [a, b, c, d] = id ? G.home[id].box : [600, 400, 1100, 1400], s = 1.3; room.style.transform = `translate(${850 - ((a + c) / 2) * s}px,${1500 - d * s}px) scale(${s})`; void b; document.body.dataset.in = "stage"; step = [-1, -1]; fill(cfg.s);
}
const leave = () => { run++; moving = false; tied = false; kind = ""; wrapAt(null); peek(null); room.style.transform = ""; document.body.dataset.in = "room"; };
function show(v, focus = true) {
  if (!VIEWS.includes(v)) v = "home"; if (isStep(v) && !cfg) v = "home"; if (location.hash && location.hash !== "#" + v) history.replaceState(null, "", "#" + v); const was = view; view = v; document.body.dataset.v = v; if (v === "home") editing = -1; const id = isStep(v) ? "step" : v; $$(".v").forEach((s) => s.classList.toggle("on", s.id === "v-" + id));
  if (v === "home") leave(); if (isStep(v)) { if (v !== "stems" && cfg.s.length < LEAST) return go("stems"); tell(); drawStep(); if (document.body.dataset.in === "room") { enter(cfg.id); if (v !== "stems") { run++; $$(".stem", bunch).forEach((e) => e.remove()); cfg.s.forEach((q) => put(q[0], q[1], true)); mark(); follow(); } } else if (v === "stems" ? tied || kind || stage.dataset.at !== "jug" : true) { if (moving && !tied) { const have = new Set(stems().map((e) => e.dataset.n)); cfg.s.forEach((q) => have.has(q.join("_")) || put(q[0], q[1])); mark(); } follow(); } picture(); }
  if (v === "bag") { run++; moving = false; drawBag(); } $("#stage").inert = v === "bag"; badge(); const n = $(".v.on"); n.scrollTop = 0; if (focus && was) $("h1,h2", n)?.focus({ preventScroll: true }); wake();
}
const go = (v) => { if (location.hash === "#" + v) show(v); else location.hash = v; }; addEventListener("hashchange", () => show(location.hash.slice(1) || "home"));
document.addEventListener("click", (e) => { const b = e.target.closest("[data-to]"); if (b) go(b.dataset.to); });
const radios = (bx, items, val, pick, make) => { // one tab stop, arrows move
  if (bx.childElementCount !== items.length) { bx.replaceChildren(...items.map((it) => { const b = el(make(it)); b.setAttribute("role", "radio"); b.onclick = () => pick(it[0]); return b; })); bx.onkeydown = (e) => { const d = { ArrowLeft: 1, ArrowDown: 1, ArrowRight: -1, ArrowUp: -1 }[e.key], a = $$("button", bx); if (!d) return; e.preventDefault(); const n = a[(a.indexOf(document.activeElement) + d + a.length) % a.length]; n.focus(); n.click(); }; }
  $$("button", bx).forEach((b, i) => { const on = items[i][0] === val; b.setAttribute("aria-checked", on); b.tabIndex = on ? 0 : -1; });
};
const picture = () => $("#bunch").setAttribute("aria-label", `${title(cfg)}${tied || view !== "stems" ? `, עטוף ב${PAPERS.find((p) => p[0] === cfg.paper)[1]} וקשור בסרט` : " בכד"}: ${tally(cfg).map(([f, n]) => `${f.name} ${n}`).join(", ") || "עוד אין גבעולים"}`);
function drawStep() {
  const b = $("#body"), a = $("#acts"); $("#steps").replaceChildren(...STEPS.map(([id, n]) => el(`<li><button type="button" data-to="${id}"${id === view ? ' aria-current="step"' : ""}>${n}</button></li>`)));
  if (view === "stems") {
    b.innerHTML = `<h2 tabindex="-1"></h2><p id="cn"></p><ul class="pick">${FLOWERS.map((f) => `<li data-f="${f.id}"><img src="${pic("i_" + f.id)}" alt=""><span>${f.name}<small>${nis(f.price)}</small></span><div class="step" role="group" aria-label="${f.name}"><button type="button" data-q="-1" aria-label="להוציא ${f.name}">−</button><output>0</output><button type="button" data-q="1" aria-label="להוסיף ${f.name}">+</button></div></li>`).join("")}</ul>`;
    const draw = () => { const n = cfg.s.length, left = LEAST - n; $("h2", b).textContent = title(cfg); $("#cn").textContent = n ? (n === PLACES ? "הזר מלא, 13 גבעולים" : `${n === 1 ? "גבעול אחד" : `${n} גבעולים`}. יש מקום לעוד ${PLACES - n}`) : "בוחרים גבעול אחרי גבעול, והזר גדל בכד"; for (const li of $$(".pick li", b)) { const c = cfg.s.filter((q) => q[0] === li.dataset.f).length, [m, p] = $$("button", li); $("output", li).textContent = c; m.disabled = !c; p.disabled = n >= PLACES; } a.innerHTML = `<span class="pr">${nis(price(cfg))}</span><button class="go" type="button"${left > 0 ? " disabled" : ' data-to="paper"'}>${left > 0 ? (left === 1 ? "עוד גבעול אחד" : `עוד ${left} גבעולים`) : "הלאה: עטיפה"}</button>`; picture(); };
    for (const li of $$(".pick li", b)) { const f = li.dataset.f; li.onpointerenter = () => cfg && cfg.s.length < PLACES && art(`${f}_${spot(cfg.s, f)}`); for (const q of $$("button", li)) q.onclick = () => { finish(); if (+q.dataset.q > 0) { const i = spot(cfg.s, f); if (i === undefined) return; cfg.s.push([f, i]); put(f, i); } else { const at = cfg.s.findLastIndex((x) => x[0] === f); if (at < 0) return; const [[, i]] = cfg.s.splice(at, 1); stems().filter((e) => +e.dataset.i === i).forEach(out); } mark(); draw(); if (q.disabled) $$("button", li).find((x) => !x.disabled)?.focus(); say(`${flower(f).name}: ${$("output", li).textContent}. ${nis(price(cfg))}`); }; }
    draw();
  }
  if (view === "paper") {
    b.innerHTML = `<h2 tabindex="-1">במה עוטפים?</h2><p>העטיפה והסרט כלולים במחיר.</p><div class="opts" role="radiogroup" aria-label="נייר העטיפה"></div>`; const pick = (k) => { cfg.paper = k; radios($(".opts"), PAPERS, k, pick); follow(); picture(); say(PAPERS.find((p) => p[0] === k)[1]); }; radios($(".opts"), PAPERS, cfg.paper, pick, (s) => `<button type="button"><i class="sw ${s[0]}"></i><span>${s[1]}<small>${s[2]}</small></span></button>`); a.innerHTML = `<span class="pr">${nis(price(cfg))}</span><button class="go" type="button" data-to="card">הלאה: ברכה</button>`; for (const p of PAPERS) wrapOf(p[0]).catch(() => 0);
  }
  if (view === "card") {
    b.innerHTML = `<h2 tabindex="-1">מה כותבים?</h2><p>הברכה נכתבת על כרטיס ומגיעה עם הזר. אפשר גם בלי.</p><label>הברכה<textarea id="ws" rows="3" maxlength="${LONG}" spellcheck="false"></textarea></label><p class="left" id="lf"></p>`; const i = $("#ws"), left = () => { $("#lf").textContent = `נשארו ${LONG - cfg.words.length} תווים`; }; i.value = cfg.words; left(); i.oninput = () => { const c = cleanWords(i.value); if (c !== i.value) i.value = c; cfg.words = c; left(); tell(); }; i.onchange = () => { cfg.words = i.value = cleanWords(cfg.words.trim()); left(); tell(); };
    const money = () => { a.innerHTML = `<span class="pr">${nis(price(cfg) * cfg.n)}</span><div class="step" role="group" aria-label="כמה זרים"><button type="button" data-q="-1" aria-label="פחות">−</button><output>${cfg.n}</output><button type="button" data-q="1" aria-label="עוד">+</button></div><button type="button" class="go" id="add">${editing >= 0 ? "לשמור" : "להוסיף לסל"}</button>`; $$("[data-q]", a).forEach((q) => { q.disabled = cfg.n + +q.dataset.q < 1 || cfg.n + +q.dataset.q > MAX; q.onclick = () => { cfg.n += +q.dataset.q; money(); const f = $(`#acts [data-q="${q.dataset.q}"]`); (f.disabled ? $("#add") : f).focus(); say(`${cfg.n}, ${nis(price(cfg) * cfg.n)}`); }; }); $("#add").onclick = add; }; money();
  }
}
function finish() { if (!moving) return; run++; moving = false; const have = new Set(stems().map((e) => e.dataset.n)); cfg.s.forEach((q) => have.has(q.join("_")) || put(q[0], q[1], true)); mark(); } // a hand on the buttons does not wait for the rest
const keep = () => { try { localStorage.setItem("givol", JSON.stringify(cart)); } catch {} }, key = (c) => JSON.stringify([[...c.s].sort(), c.paper, c.words]);
function add() { const l = { ...cfg, words: cleanWords(cfg.words.trim()) }, at = editing; if (at >= 0) cart.splice(at, 1); const twin = cart.find((c) => key(c) === key(l)); if (twin) twin.n = Math.min(MAX, twin.n + l.n); else cart.splice(at >= 0 ? at : cart.length, 0, l); editing = -1; cfg = null; keep(); say(`${title(l)} בסל. סך הכול ${nis(sum())}`); go("bag"); }
const many = () => cart.reduce((a, c) => a + c.n, 0), sum = () => cart.reduce((a, c) => a + c.n * price(c), 0), plural = (n) => (n === 1 ? "זר אחד" : `${n} זרים`);
const badge = () => { const n = many(); $("#bagb").textContent = n ? `הסל, ${nis(sum())}` : "הסל ריק"; $("#bagb").setAttribute("aria-label", n ? `הסל, ${plural(n)}, ${nis(sum())}` : "הסל ריק"); };

/* ---------- the bag ---------- */
const who = { way: "delivery", day: 0, name: "", phone: "", address: "", note: "" };
const DAYS = (() => { const a = [], d = new Date(); while (a.length < 3) { d.setDate(d.getDate() + 1); if (d.getDay() !== 6) a.push(`יום ${["ראשון", "שני", "שלישי", "רביעי", "חמישי", "שישי"][d.getDay()]}, ${d.getDate()}.${d.getMonth() + 1}`); } return a; })(); // the next three days, never on Saturday
function drawBag() {
  const v = $("#v-bag"); if (!cart.length) { v.innerHTML = '<h2 tabindex="-1">הסל עוד ריק</h2><div class="two"><button class="go" type="button" data-to="home">לבחור זר</button></div>'; return; }
  v.innerHTML = '<h2 tabindex="-1">הסל שלכם</h2><div class="cols"><div><div id="items"></div><button class="alt" type="button" data-to="home" style="margin-block-start:10px">לבחור עוד זר</button></div><form novalidate><p class="lab" id="lw">איך מקבלים?</p><div class="row" role="radiogroup" aria-labelledby="lw" id="way"></div><p class="lab" id="ld">באיזה יום?</p><div class="row" role="radiogroup" aria-labelledby="ld" id="day"></div><label>שם<input name="name" autocomplete="name"></label><label>טלפון<input name="phone" type="tel" inputmode="tel" autocomplete="tel" dir="ltr"></label><label id="adr">כתובת למשלוח<input name="address" autocomplete="street-address"></label><label>הערה<textarea name="note" rows="2"></textarea></label><ul class="bill" id="bill"></ul><p class="sum"><span>סך הכול</span><span id="total"></span></p><p class="err" id="err" role="alert"></p><button class="go wide" type="submit">להמשיך לתשלום</button></form></div>';
  const f = $("form", v); for (const n of ["name", "phone", "address", "note"]) { f.elements[n].value = who[n]; f.elements[n].oninput = () => (who[n] = f.elements[n].value); }
  $("#items").replaceChildren(...cart.map((c, i) => { const t = { name: title(c) }, l = el(`<div class="item"><div><h3>${t.name}</h3><p>${tally(c).map(([f, n]) => `${f.name} ${n}`).join(", ")}</p><p>${PAPERS.find((p) => p[0] === c.paper)[1]}. ${c.words ? `ברכה: ״${esc(c.words)}״` : "בלי ברכה"}</p><div class="links"><button type="button" class="less">${c.n === 1 ? "להוריד" : "פחות"}</button><span class="num">${c.n}</span><button type="button" class="plus">עוד</button><button type="button" class="edit">לשנות</button></div></div><b>${nis(c.n * price(c))}</b></div>`); l.prepend(mini(c));
    const on = (q, a, fn) => { const b = $(q, l); b.setAttribute("aria-label", `${a}: ${t.name}`); b.onclick = fn; }, redo = (q) => { keep(); badge(); drawBag(); ($$(q)[i] || $("#v-bag h2")).focus(); say(cart.length ? `סך הכול ${nis(sum())}` : "הסל ריק"); };
    on(".less", c.n === 1 ? "להוריד מהסל" : "אחד פחות", () => { if (--c.n < 1) cart.splice(i, 1); redo(".less"); }); on(".plus", "עוד אחד", () => { c.n = Math.min(MAX, c.n + 1); redo(".plus"); }); on(".edit", "לשנות", () => { leave(); cfg = { ...c, s: c.s.map((q) => [...q]) }; editing = i; stage.dataset.at = "jug"; go("stems"); }); return l; }));
  const bill = () => { radios($("#day"), DAYS.map((d, i) => [i, d]), who.day, (x) => { who.day = x; bill(); }, (t) => `<button type="button">${t[1]}</button>`); const send = who.way === "delivery"; radios($("#way"), [["delivery", "שליח עד הבית"], ["pickup", "איסוף מהחנות"]], who.way, (x) => { who.way = x; bill(); }, (t) => `<button type="button">${t[1]}</button>`); $("#adr").hidden = !send; $("#bill").innerHTML = `<li><span>${plural(many())}</span><b>${nis(sum())}</b></li>${send ? `<li><span>שליח</span><b>${nis(DELIVERY)}</b></li>` : ""}`; $("#total").textContent = nis(sum() + (send ? DELIVERY : 0)); }; bill();
  f.onsubmit = (e) => { e.preventDefault(); const ask = [["name", who.name.trim().length > 1, "חסר שם"], ["phone", /^0\d{8,9}$/.test(who.phone.replace(/[\s-]/g, "")), "מספר הטלפון לא נראה שלם"], ["address", who.way === "pickup" || who.address.trim().length > 4, "חסרה כתובת למשלוח"]], bad = ask.find((m) => !m[1]); for (const [n, ok] of ask) { const q = f.elements[n]; if (ok) { q.removeAttribute("aria-invalid"); q.removeAttribute("aria-describedby"); } else { q.setAttribute("aria-invalid", "true"); q.setAttribute("aria-describedby", "err"); } }
    if (bad) { $("#err").textContent = bad[2]; f.elements[bad[0]].focus(); return; } const total = $("#total").textContent; v.innerHTML = `<h2 tabindex="-1">כאן עוברים לתשלום</h2><p style="margin-block-start:14px">${who.way === "pickup" ? "איסוף מהחנות" : "שליח עד הבית"}, ${DAYS[who.day]}, ${plural(many())}.</p><p style="margin-block-start:10px">בחנות אמיתית נפתח עכשיו עמוד התשלום המאובטח של חברת הסליקה, על סך ${total}. זו חנות הדגמה: לא חויבתם, ולא נשלחה הזמנה.</p><button class="go" type="button" id="again" style="margin-block-start:20px">חזרה לסל</button>`; $("#again").onclick = () => { drawBag(); $("#v-bag h2").focus(); }; $("h2", v).focus(); v.scrollTop = 0; };
}

/* ---------- start ---------- */
small = innerWidth <= 820; try { const c = JSON.parse(localStorage.getItem("givol") || "[]"); if (Array.isArray(c)) cart = c.filter(good).slice(0, 20); } catch {}
stage.dataset.at = "jug"; $("#rooms").src = pic("low"); for (const k in peeps) peeps[k].src = `img/up_${k}.webp`; $("#floor").src = pic("stage");
addEventListener("resize", place); calm.addEventListener("change", place); document.body.classList.add("quick"); W = innerWidth; show(VIEWS.includes(location.hash.slice(1)) ? location.hash.slice(1) : "home", false); place(); requestAnimationFrame(() => document.body.classList.remove("quick"));
Promise.all([$("#rooms"), $(".peep"), $("#floor")].map((i) => i.decode().catch(() => 0))).then(() => { document.body.classList.add("lit"); window.__lit = true; if (!calm.matches) idle(); });
window.__t = { get view() { return view; }, get cart() { return cart; }, get cfg() { return cfg; }, get state() { return { moving, tied, kind, step, editing, cam, at: stage.dataset.at, stems: stems().map((e) => e.dataset.n) }; }, peek: () => READY.map((t) => t.id).find((k) => peeps[k].classList.contains("on")), still: () => !!cam && target().every((v, i) => Math.abs(v - cam[i]) < 1), sum, price };
