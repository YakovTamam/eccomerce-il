import { BARS, COLS, DELIVERY, EXTRAS, MAX, READY, SADS, SHAPES, SIZES, TYRES, fresh, good, layers, list, of, price, same, title } from "./shop.js";
import G from "./geo.json";
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), el = (h) => { const t = document.createElement("template"); t.innerHTML = h.trim(); return t.content.firstChild; };
const nis = (n) => `${n.toLocaleString("he-IL")} ₪`, calm = matchMedia("(prefers-reduced-motion: reduce)"), wait = (ms) => new Promise((r) => setTimeout(r, ms));
let small = false; const pic = (n, d = "") => `img/${d}${small ? "s_" : ""}${n}.webp`;
const PW = 2880, PH = 1800;

/* ---------- state ---------- */
let W = 0, H = 0, stackd = false, view = "", cfg = null, editing = -1, cart = [], cam = null, raf = 0, last = 0;
const VIEWS = ["home", "frame", "parts", "extras", "bag"], STEPS = [["frame", "השלדה"], ["parts", "החלקים"], ["extras", "תוספות"]], isStep = (v) => STEPS.some((s) => s[0] === v), say = (t) => { $("#say").textContent = ""; setTimeout(() => { $("#say").textContent = t; }, 60); };

/* ---------- the workshop: two bicycles on the shelf, two on the floor; the one under the hand turns a little ---------- */
const room = $("#room"), peeps = {}; let nobody = 0;
for (const t of READY) {
  const g = G.home[t.id], [x0, y0] = g.up, [a, b, c, d] = g.box, o = el(`<button type="button" class="door" data-k="${t.id}" aria-label="${t.name}: ${t.line}, ${nis(price(t.p))}" style="left:${Math.max(8, a + 6)}px;top:${b + 10}px;width:${c - a - 60}px;height:${d - b}px"></button>`), p = el(`<img class="peep" alt="" style="left:${x0}px;top:${y0}px;width:${g.up[2] - x0}px;height:${g.up[3] - y0}px">`);
  room.append(p); peeps[t.id] = p; room.append(o);
}
for (const t of READY) { const c = el(`<button type="button" data-k="${t.id}"><span>${t.name}</span><small>${nis(price(t.p))}</small></button>`); $("#names").append(c); for (const b of [$(`.door[data-k=${t.id}]`), c]) { b.onclick = () => take(t.id); b.onpointerenter = b.onfocus = () => { nobody = 99; peek(t.id); for (const q of layers(t.p)) art(q[1]); }; b.onpointerleave = b.onblur = () => peek(null); } }
$("#own").onclick = () => take(null); const peek = (id) => { for (const k in peeps) peeps[k].classList.toggle("on", k === id); };
async function idle() { const o = ["namal", "maslul", "pardes", "shdera"]; while (nobody < 4) { await wait(1900); if (nobody < 4 && view === "home") peek(o[nobody]); await wait(1200); if (nobody < 4) peek(null); nobody++; } } // each one turns once, and then it is quiet

/* ---------- one bicycle: a picture for every part, and the way each one comes ---------- */
const bike = $("#bike"), mir = $("#mir"), arts = new Map(), ORDER = ["fb", "wr", "wf", "fen", "ff", "drive", "rack", "sad", "bar", "lamp", "basket"];
const art = (n) => { if (!arts.has(n)) { const i = new Image(); i.src = pic(n); arts.set(n, i.decode().catch(() => arts.delete(n))); } return arts.get(n); };
const lay = (n, slot = "") => { const [a, b, x, y] = G.box[n]; return el(`<img alt="" data-n="${n}" data-p="${slot}" src="${pic(n)}" style="left:${a}px;top:${b}px;width:${x - a}px;height:${y - b}px;z-index:${ORDER.indexOf(slot)}">`); };
const spin = (e) => { const [c, x, z] = G.axle[e], A = [x[0] - c[0], x[1] - c[1], c[0] - z[0], c[1] - z[1]], k = Math.hypot(A[0], A[1]), m = A.map((v) => v / k), d = m[0] * m[3] - m[1] * m[2]; return { c, r: k, m: `matrix(${m.join()},0,0)`, w: `matrix(${[m[3] / d, -m[1] / d, -m[2] / d, m[0] / d].join()},0,0)` }; }, AXLE = { wr: spin("r"), wf: spin("f") }; // a wheel seen a little from the side still turns on its own axle
{ const g = ["r", "f"].map((e) => { const [c, , z] = G.axle[e]; return [2 * c[0] - z[0], 2 * c[1] - z[1]]; }), m = (g[1][1] - g[0][1]) / (g[1][0] - g[0][0]), b = g[0][1] - m * g[0][0]; mir.style.transform = `matrix(1,${2 * m},0,-1,0,${2 * b})`; } // the polished floor
const WAY = { fb: [0, -1150, 0], ff: [0, -1150, 0], fen: [-260, -900, -14], drive: [-420, 560, -120], rack: [-950, -420, -24], sad: [-120, -900, 30], bar: [620, -820, 46], lamp: [900, -260, 40], basket: [860, -620, -30] };
let run = 0, moving = false; const on = (slot) => $$("img", bike).filter((e) => !e.dataset.gone && (!slot || e.dataset.p === slot));
function come(e, slot, back) { // from far away to its place, or the other way
  if (calm.matches) return Promise.resolve(); let K; const w = AXLE[slot];
  if (w) { const [a, b] = G.box[e.dataset.n], far = -(w.c[0] + 420); e.style.transformOrigin = `${w.c[0] - a}px ${w.c[1] - b}px`; const at = (q) => `translate(${far * q}px,0) ${w.m} rotate(${((far * q) / w.r) * 57.296}deg) ${w.w}`; K = [{ transform: at(1) }, { transform: at(0) }]; }
  else { const [x, y, a] = WAY[slot]; K = [{ transform: `translate(${x}px,${y}px) rotate(${a}deg)`, opacity: 0 }, { transform: `translate(${x * 0.42}px,${y * 0.36}px) rotate(${a * 0.6}deg)`, opacity: 1, offset: 0.34 }, { transform: "none", opacity: 1 }]; }
  if (back) K = K.reverse().map((k) => ({ ...k, offset: k.offset === undefined ? undefined : 1 - k.offset })); return e.animate(K, { duration: back ? 380 : w ? 1050 : 820, easing: back ? "cubic-bezier(.5,0,.8,.4)" : w ? "cubic-bezier(.2,.7,.25,1)" : "cubic-bezier(.3,.75,.2,1)", fill: "both" }).finished.catch(() => 0);
}
const shade = () => { const big = cfg.ex.includes("basket") || cfg.ex.includes("fen"); $(".k_sh_0").classList.toggle("on", !big); $(".k_sh_1").classList.toggle("on", big); mir.replaceChildren(...layers(cfg).filter((q) => q[0] !== "fb").map(([p, n]) => lay(n, p))); mir.classList.add("on"); };
for (const n of ["sh_0", "sh_1"]) { const e = lay(n); e.className = "k_" + n; bike.before(e); }
const dark = () => { $$("#w > [class^=k_sh]").forEach((e) => e.classList.remove("on")); mir.classList.remove("on"); };
async function build() { // every part comes to its place, the frame first
  const me = ++run, L = layers(cfg); moving = true; bike.replaceChildren(); dark(); await Promise.all(L.map((q) => art(q[1]))); if (me !== run) return; if (!calm.matches) await wait(650); if (me !== run) return;
  const turn = ["fb", "ff", "wr", "wf", "drive", "fen", "sad", "bar", "rack", "basket", "lamp"], all = []; let t = 0; for (const s of turn) { const q = L.find((x) => x[0] === s); if (!q) continue; if (!calm.matches && s !== "ff" && t++) await wait(s === "wf" ? 160 : 330); if (me !== run) return; const e = lay(q[1], s); bike.append(e); all.push(come(e, s)); } await Promise.all(all); if (me !== run) return; shade(); moving = false;
}
async function change() { // only what was changed leaves, and the new one comes
  const me = ++run, L = layers(cfg), want = new Map(L.map((q) => [q[0], q[1]])); moving = true; await Promise.all(L.map((q) => art(q[1]))); if (me !== run) return; const all = []; let moved = false;
  for (const e of on()) { const n = want.get(e.dataset.p); if (n === e.dataset.n) { want.delete(e.dataset.p); continue; } const tint = n && /^f(en)?_/.test(n) && n.replace(/_(cream|green|blue|mustard)/, "") === e.dataset.n.replace(/_(cream|green|blue|mustard)/, ""); e.dataset.gone = 1; if (tint && !calm.matches) { const o = lay(n, e.dataset.p); want.delete(e.dataset.p); e.before(o); e.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 420, fill: "both" }).finished.then(() => e.remove(), () => e.remove()); continue; } moved = true; if (calm.matches) e.remove(); else come(e, e.dataset.p, true).then(() => e.remove()); }
  if (moved || want.size) dark(); if (moved && !calm.matches) await wait(200); if (me !== run) { $$("img[data-gone]", bike).forEach((e) => e.remove()); return; } for (const [p, n] of want) { const e = lay(n, p); bike.append(e); all.push(come(e, p)); } await Promise.all(all); if (me !== run) return; shade(); moving = false;
}
const mini = (c) => { const m = el('<div class="mini" aria-hidden="true"><div></div></div>'); m.firstChild.append(...layers(c).map(([p, n]) => lay(n, p))); return m; };

/* ---------- where the camera stands ---------- */
function target() {
  const home = view === "home" || !view; if (stackd) { const hh = $("#stage").clientHeight, [x0, x1, y0, y1] = home ? [0, 1880, 170, 1600] : [20, 1720, 400, 1610], s = Math.max(Math.min(W / (x1 - x0), hh / (y1 - y0)), W / PW, hh / PH); return [s, clamp(W / 2 - ((x0 + x1) / 2) * s, W - PW * s, 0), clamp(hh / 2 - ((y0 + y1) / 2) * s, hh - PH * s, 0)]; }
  if (W / H < 1.5) { const s = W / PW; return [s, 0, 0]; } const c = Math.max(W / PW, H / PH), s = Math.min(H / 1545, Math.max(c, Math.min(c * 1.06, (W * 0.575) / (home ? 2120 : 1700)))), low = H - PH * s; return [s, 0, clamp(H / 2 - 960 * s, low, 0)];
}
const scene = $("#w"), wake = () => { raf ||= requestAnimationFrame(tick); };
function tick(t) { raf = 0; const dt = Math.min(0.05, (t - last) / 1000 || 0), q = target(); last = t; cam = cam ? cam.map((v, i) => (calm.matches || Math.abs(q[i] - v) < (i ? 0.1 : 0.0002) ? q[i] : v + (q[i] - v) * (1 - Math.exp(-dt * 5)))) : q; scene.style.transform = `translate(${cam[1]}px,${cam[2]}px) scale(${cam[0]})`; if (q.some((v, i) => v !== cam[i])) wake(); }
function place() { W = innerWidth; H = innerHeight; stackd = W <= 820 || W / H < 1.2; document.body.classList.toggle("stack", stackd); document.body.classList.toggle("low", !stackd && W / H < 1.5); document.body.classList.toggle("wide", !stackd && (H / 1545) * PW < W + 2); document.documentElement.style.setProperty("--top", Math.round(H * (H < 620 ? 0.36 : 0.40)) + "px"); cam = null; wake(); }

/* ---------- pages ---------- */
function take(id) { cfg = fresh(id); editing = -1; nobody = 99; go("frame"); }
function enter(id) { // the workshop comes closer to one place on the floor
  const [a, , c, d] = id ? G.home[id].box : [500, 900, 1400, 1532], s = 1.35; room.style.transform = `translate(${860 - ((a + c) / 2) * s}px,${1490 - d * s}px) scale(${s})`; document.body.dataset.in = "stage"; build();
}
const leave = () => { run++; moving = false; peek(null); room.style.transform = ""; document.body.dataset.in = "room"; };
function show(v, focus = true) {
  if (!VIEWS.includes(v)) v = "home"; if (isStep(v) && !cfg) v = "home"; if (location.hash && location.hash !== "#" + v) history.replaceState(null, "", "#" + v); const was = view; view = v; document.body.dataset.v = v; if (v === "home") editing = -1; const id = isStep(v) ? "step" : v; $$(".v").forEach((s) => s.classList.toggle("on", s.id === "v-" + id));
  if (v === "home") leave(); if (isStep(v)) { drawStep(); if (document.body.dataset.in === "room") enter(cfg.id); picture(); }
  if (v === "bag") { run++; moving = false; drawBag(); } $("#stage").inert = v === "bag"; badge(); const n = $(".v.on"); n.scrollTop = 0; if (focus && was) $("h1,h2", n)?.focus({ preventScroll: true }); wake();
}
const go = (v) => { if (location.hash === "#" + v) show(v); else location.hash = v; }; addEventListener("hashchange", () => show(location.hash.slice(1) || "home"));
document.addEventListener("click", (e) => { const b = e.target.closest("[data-to]"); if (b) go(b.dataset.to); });
const radios = (bx, items, val, pick, make) => { // one tab stop, arrows move
  if (bx.childElementCount !== items.length) { bx.replaceChildren(...items.map((it) => { const b = el(make(it)); b.setAttribute("role", "radio"); b.onclick = () => pick(it[0]); return b; })); bx.onkeydown = (e) => { const d = { ArrowLeft: 1, ArrowDown: 1, ArrowRight: -1, ArrowUp: -1 }[e.key], a = $$("button", bx); if (!d) return; e.preventDefault(); const n = a[(a.indexOf(document.activeElement) + d + a.length) % a.length]; n.focus(); n.click(); }; }
  $$("button", bx).forEach((b, i) => { const on = items[i][0] === val; b.setAttribute("aria-checked", on); b.tabIndex = on ? 0 : -1; });
};
const picture = () => bike.setAttribute("aria-label", `${title(cfg)}: ${list(cfg)}`);
function drawStep() {
  const b = $("#body"), a = $("#acts"); $("#steps").replaceChildren(...STEPS.map(([id, n]) => el(`<li><button type="button" data-to="${id}"${id === view ? ' aria-current="step"' : ""}>${n}</button></li>`)));
  const money = () => { if (view !== "extras") { const [to, s] = view === "frame" ? ["parts", "הלאה: חלקים"] : ["extras", "הלאה: תוספות"]; a.innerHTML = `<span class="pr">${nis(price(cfg))}</span><button class="go" type="button" data-to="${to}">${s}</button>`; return; }
    a.innerHTML = `<span class="pr">${nis(price(cfg) * cfg.n)}</span><div class="step" role="group" aria-label="כמה זוגות"><button type="button" data-q="-1" aria-label="פחות">−</button><output>${cfg.n}</output><button type="button" data-q="1" aria-label="עוד">+</button></div><button type="button" class="go" id="add">${editing >= 0 ? "לשמור" : "להוסיף לסל"}</button>`; $$("[data-q]", a).forEach((q) => { q.disabled = cfg.n + +q.dataset.q < 1 || cfg.n + +q.dataset.q > MAX; q.onclick = () => { cfg.n += +q.dataset.q; money(); const f = $(`#acts [data-q="${q.dataset.q}"]`); (f.disabled ? $("#add") : f).focus(); say(`${cfg.n}, ${nis(price(cfg) * cfg.n)}`); }; }); $("#add").onclick = add; };
  const after = (t) => { money(); picture(); if (view === "frame") $("h2", b).textContent = title(cfg); change(); say(`${t}. ${nis(price(cfg) * cfg.n)}`); };
  const choose = (id, key, items, make) => { const bx = $(id), pick = (k) => { radios(bx, items, k, pick, make); if (cfg[key] === k) return; cfg[key] = k; if (key === "size") say(of(items, k)[1]); else after(of(items, k)[1]); }; radios(bx, items, cfg[key], pick, make); }, plain = (s) => `<button type="button">${s[1]}</button>`, paid = (s) => `<button type="button">${s[1]}<small>${nis(s.at(-1))}</small></button>`, group = (id, t, c = "") => `<p class="lab" id="l_${id}">${t}</p><div class="row ${c}" id="${id}" role="radiogroup" aria-labelledby="l_${id}"></div>`;
  if (view === "frame") { b.innerHTML = `<h2 tabindex="-1">${title(cfg)}</h2><div class="opts" id="shape" role="radiogroup" aria-label="צורת השלדה"></div>${group("col", "צבע", "cols")}${group("size", "הגובה שלכם, במטרים")}`; choose("#shape", "shape", SHAPES, (s) => `<button type="button"><span>${s[1]}<small>${s[2]}</small></span><b>${nis(s[3])}</b></button>`); choose("#col", "col", COLS, (s) => `<button type="button"><i class="sw ${s[0]}"></i><span>${s[1]}</span></button>`); choose("#size", "size", SIZES, plain); }
  if (view === "parts") { b.innerHTML = `<h2 tabindex="-1">מה עולה על השלדה?</h2>${group("tyre", "גלגלים וצמיגים")}${group("bar", "כידון")}${group("sad", "אוכף")}`; choose("#tyre", "tyre", TYRES, paid); choose("#bar", "bar", BARS, paid); choose("#sad", "sad", SADS, paid); for (const n of [...TYRES.flatMap((t) => [`w_${t[0]}_r`, `w_${t[0]}_f`]), ...BARS.map((t) => `bar_${t[0]}`), ...SADS.map((t) => `sad_${t[0]}`)]) art(n); }
  if (view === "extras") { b.innerHTML = `<h2 tabindex="-1">מוסיפים משהו?</h2><div class="opts">${EXTRAS.map((e) => `<button type="button" data-e="${e[0]}" aria-pressed="${cfg.ex.includes(e[0])}"><span>${e[1]}<small>${e[2]}</small></span><b>${nis(e[3])}</b></button>`).join("")}</div><p class="facts">ההרכבה והכיוון בסדנה כלולים במחיר.</p>`; for (const q of $$("[data-e]", b)) q.onclick = () => { const e = q.dataset.e, has = cfg.ex.includes(e); cfg.ex = has ? cfg.ex.filter((x) => x !== e) : [...cfg.ex, e]; q.setAttribute("aria-pressed", !has); after(`${of(EXTRAS, e)[1]}: ${has ? "ירד" : "נוסף"}`); }; }
  money();
}
const keep = () => { try { localStorage.setItem("davsha", JSON.stringify(cart)); } catch {} };
function add() { const l = { ...cfg, ex: [...cfg.ex] }, at = editing; if (at >= 0) cart.splice(at, 1); const twin = cart.find((c) => same(c, l)); if (twin) twin.n = Math.min(MAX, twin.n + l.n); else cart.splice(at >= 0 ? at : cart.length, 0, l); editing = -1; cfg = null; keep(); say(`${title(l)} בסל. סך הכול ${nis(sum())}`); go("bag"); }
const many = () => cart.reduce((a, c) => a + c.n, 0), sum = () => cart.reduce((a, c) => a + c.n * price(c), 0), plural = (n) => (n === 1 ? "זוג אחד" : `${n} זוגות`);
const badge = () => { const n = many(); $("#bagb").textContent = n ? `הסל, ${nis(sum())}` : "הסל ריק"; $("#bagb").setAttribute("aria-label", n ? `הסל, ${plural(n)}, ${nis(sum())}` : "הסל ריק"); };

/* ---------- the bag ---------- */
const who = { way: "delivery", day: 0, name: "", phone: "", address: "", note: "" };
const DAYS = (() => { const a = [], d = new Date(); while (a.length < 3) { d.setDate(d.getDate() + 1); if (d.getDay() !== 6) a.push(`יום ${["ראשון", "שני", "שלישי", "רביעי", "חמישי", "שישי"][d.getDay()]}, ${d.getDate()}.${d.getMonth() + 1}`); } return a; })(); // the next three days, never on Saturday
function drawBag() {
  const v = $("#v-bag"); if (!cart.length) { v.innerHTML = '<h2 tabindex="-1">הסל עוד ריק</h2><div class="two"><button class="go" type="button" data-to="home">לבחור אופניים</button></div>'; return; }
  v.innerHTML = '<h2 tabindex="-1">הסל שלכם</h2><div class="cols"><div><div id="items"></div><button class="alt" type="button" data-to="home" style="margin-block-start:10px">לבחור עוד זוג</button></div><form novalidate><p class="lab" id="lw">איך מקבלים?</p><div class="row" role="radiogroup" aria-labelledby="lw" id="way"></div><p class="lab" id="ld">באיזה יום?</p><div class="row" role="radiogroup" aria-labelledby="ld" id="day"></div><label>שם<input name="name" autocomplete="name"></label><label>טלפון<input name="phone" type="tel" inputmode="tel" autocomplete="tel" dir="ltr"></label><label id="adr">כתובת למשלוח<input name="address" autocomplete="street-address"></label><label>הערה<textarea name="note" rows="2"></textarea></label><ul class="bill" id="bill"></ul><p class="sum"><span>סך הכול</span><span id="total"></span></p><p class="err" id="err" role="alert"></p><button class="go wide" type="submit">להמשיך לתשלום</button></form></div>';
  const f = $("form", v); for (const n of ["name", "phone", "address", "note"]) { f.elements[n].value = who[n]; f.elements[n].oninput = () => (who[n] = f.elements[n].value); }
  $("#items").replaceChildren(...cart.map((c, i) => { const t = { name: title(c) }, l = el(`<div class="item"><div><h3>${t.name}</h3><p>${list(c)}.</p><p>גובה ${of(SIZES, c.size)[1]}</p><div class="links"><button type="button" class="less">${c.n === 1 ? "להוריד" : "פחות"}</button><span class="num">${c.n}</span><button type="button" class="plus">עוד</button><button type="button" class="edit">לשנות</button></div></div><b>${nis(c.n * price(c))}</b></div>`); l.prepend(mini(c));
    const on = (q, a, fn) => { const b = $(q, l); b.setAttribute("aria-label", `${a}: ${t.name}`); b.onclick = fn; }, redo = (q) => { keep(); badge(); drawBag(); ($$(q)[i] || $("#v-bag h2")).focus(); say(cart.length ? `סך הכול ${nis(sum())}` : "הסל ריק"); };
    on(".less", c.n === 1 ? "להוריד מהסל" : "אחד פחות", () => { if (--c.n < 1) cart.splice(i, 1); redo(".less"); }); on(".plus", "עוד אחד", () => { c.n = Math.min(MAX, c.n + 1); redo(".plus"); }); on(".edit", "לשנות", () => { leave(); cfg = { ...c, ex: [...c.ex] }; editing = i; go("frame"); }); return l; }));
  const bill = () => { radios($("#day"), DAYS.map((d, i) => [i, d]), who.day, (x) => { who.day = x; bill(); }, (t) => `<button type="button">${t[1]}</button>`); const send = who.way === "delivery"; radios($("#way"), [["delivery", "משלוח, מורכבים"], ["pickup", "איסוף מהסדנה"]], who.way, (x) => { who.way = x; bill(); }, (t) => `<button type="button">${t[1]}</button>`); $("#adr").hidden = !send; $("#bill").innerHTML = `<li><span>${plural(many())}</span><b>${nis(sum())}</b></li>${send ? `<li><span>משלוח</span><b>${nis(DELIVERY)}</b></li>` : ""}`; $("#total").textContent = nis(sum() + (send ? DELIVERY : 0)); }; bill();
  f.onsubmit = (e) => { e.preventDefault(); const ask = [["name", who.name.trim().length > 1, "חסר שם"], ["phone", /^0\d{8,9}$/.test(who.phone.replace(/[\s-]/g, "")), "מספר הטלפון לא נראה שלם"], ["address", who.way === "pickup" || who.address.trim().length > 4, "חסרה כתובת למשלוח"]], bad = ask.find((m) => !m[1]); for (const [n, ok] of ask) { const q = f.elements[n]; if (ok) { q.removeAttribute("aria-invalid"); q.removeAttribute("aria-describedby"); } else { q.setAttribute("aria-invalid", "true"); q.setAttribute("aria-describedby", "err"); } }
    if (bad) { $("#err").textContent = bad[2]; f.elements[bad[0]].focus(); return; } const total = $("#total").textContent; v.innerHTML = `<h2 tabindex="-1">כאן עוברים לתשלום</h2><p style="margin-block-start:14px">${who.way === "pickup" ? "איסוף מהסדנה" : "משלוח, מורכבים"}, ${DAYS[who.day]}, ${plural(many())}.</p><p style="margin-block-start:10px">בחנות אמיתית נפתח עכשיו עמוד התשלום המאובטח של חברת הסליקה, על סך ${total}. זו חנות הדגמה: לא חויבתם, ולא נשלחה הזמנה.</p><button class="go" type="button" id="again" style="margin-block-start:20px">חזרה לסל</button>`; $("#again").onclick = () => { drawBag(); $("#v-bag h2").focus(); }; $("h2", v).focus(); v.scrollTop = 0; };
}

/* ---------- start ---------- */
small = innerWidth <= 820; try { const c = JSON.parse(localStorage.getItem("davsha") || "[]"); if (Array.isArray(c)) cart = c.filter(good).slice(0, 20); } catch {}
$("#rooms").src = pic("low"); for (const k in peeps) peeps[k].src = `img/up_${k}.webp`; $("#floor").src = pic("stage");
addEventListener("resize", place); calm.addEventListener("change", place); document.body.classList.add("quick"); W = innerWidth; show(VIEWS.includes(location.hash.slice(1)) ? location.hash.slice(1) : "home", false); place(); requestAnimationFrame(() => document.body.classList.remove("quick"));
Promise.all([$("#rooms"), $(".peep"), $("#floor")].map((i) => i.decode().catch(() => 0))).then(() => { document.body.classList.add("lit"); window.__lit = true; if (!calm.matches) idle(); });
window.__t = { get view() { return view; }, get cart() { return cart; }, get cfg() { return cfg; }, get state() { return { moving, editing, cam, parts: on().map((e) => e.dataset.n) }; }, peek: () => READY.map((t) => t.id).find((k) => peeps[k].classList.contains("on")), still: () => !!cam && target().every((v, i) => Math.abs(v - cam[i]) < 1), sum, price };
