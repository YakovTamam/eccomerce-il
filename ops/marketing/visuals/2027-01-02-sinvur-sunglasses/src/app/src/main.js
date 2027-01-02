import { CASES, COLS, DELIVERY, LENSES, LONG, MAX, POL, READY, SHAPES, SIZES, TINT, fresh, good, list, of, price, same, title } from "./shop.js";
import G from "./geo.json";
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), el = (h) => { const t = document.createElement("template"); t.innerHTML = h.trim(); return t.content.firstChild; };
const nis = (n) => `${n.toLocaleString("he-IL")} ₪`, esc = (s) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`), calm = matchMedia("(prefers-reduced-motion: reduce)"), wait = (ms) => new Promise((r) => setTimeout(r, ms));
let small = false; const pic = (n, d = "") => `img/${d}${small ? "s_" : ""}${n}.webp`;
const PW = 2880, PH = 1800;

/* ---------- state ---------- */
let W = 0, H = 0, stackd = false, view = "", cfg = null, editing = -1, cart = [], cam = null, raf = 0, last = 0;
const VIEWS = ["home", "frame", "lens", "case", "bag"], STEPS = [["frame", "המסגרת"], ["lens", "העדשה"], ["case", "הנרתיק"]], isStep = (v) => STEPS.some((s) => s[0] === v), say = (t) => { $("#say").textContent = ""; setTimeout(() => { $("#say").textContent = t; }, 60); };

/* ---------- the counter: four pairs, and the one under the hand comes out a little ---------- */
const room = $("#room"), peeps = {}; let nobody = 0;
for (const t of READY) {
  const g = G.home[t.id], [x0, y0] = g.up, [a, b, c, d] = g.box, o = el(`<button type="button" class="door" data-k="${t.id}" aria-label="${t.name}: ${t.line}, ${nis(price(t.p))}" style="left:${Math.max(8, a + 6)}px;top:${b + 10}px;width:${c - a - 12}px;height:${d - b - 10}px"></button>`), p = el(`<img class="peep" alt="" style="left:${x0}px;top:${y0}px;width:${g.up[2] - x0}px;height:${g.up[3] - y0}px">`);
  room.append(p); peeps[t.id] = p; room.append(o);
}
for (const t of READY) { const c = el(`<button type="button" data-k="${t.id}"><span>${t.name}</span><small>${nis(price(t.p))}</small></button>`); $("#names").append(c); for (const b of [$(`.door[data-k=${t.id}]`), c]) { b.onclick = () => take(t.id); b.onpointerenter = b.onfocus = () => { nobody = 99; peek(t.id); for (const n of parts(t.p)) art(n); }; b.onpointerleave = b.onblur = () => peek(null); } }
$("#own").onclick = () => take(null); const peek = (id) => { for (const k in peeps) peeps[k].classList.toggle("on", k === id); };
async function idle() { const o = ["dvash", "gal", "tzohar", "migdal"]; while (nobody < 4) { await wait(1900); if (nobody < 4 && view === "home") peek(o[nobody]); await wait(1200); if (nobody < 4) peek(null); nobody++; } } // each one turns once, and then it is quiet

function onto([[x0, y0], [x1, y1], [x2, y2], [x3, y3]], w = QW, h = QH) { // 0 top left, 1 top right, 2 bottom right, 3 bottom left
  const dx1 = x1 - x2, dx2 = x3 - x2, dx3 = x0 - x1 + x2 - x3, dy1 = y1 - y2, dy2 = y3 - y2, dy3 = y0 - y1 + y2 - y3, k = dx1 * dy2 - dx2 * dy1, g = (dx3 * dy2 - dx2 * dy3) / k, q = (dx1 * dy3 - dx3 * dy1) / k;
  return `matrix3d(${[(x1 - x0 + g * x1) / w, (y1 - y0 + g * y1) / w, 0, g / w, (x3 - x0 + q * x3) / h, (y3 - y0 + q * y3) / h, 0, q / h, 0, 0, 1, 0, x0, y0, 0, 1].join()})`;
}

/* ---------- one pair: behind every lens the same beach, sharp. Where the pair goes, the beach stays ---------- */
const pair = $("#pair"), pouch = $("#pouch"), tag = $("#tag"), grab = $("#grab"), arts = new Map();
const art = (n) => { if (!arts.has(n)) { const i = new Image(); i.src = pic(n); arts.set(n, i.decode().catch(() => arts.delete(n))); } return arts.get(n); };
const at = (n) => { const [a, b, x, y] = G.box[n]; return `left:${a}px;top:${b}px;width:${x - a}px;height:${y - b}px;`; }, lay = (n, k = "") => el(`<img alt="" data-n="${n}" class="${k}" src="${pic(n)}" style="${at(n)}">`);
const parts = (c) => [`sh_${c.shape}`, `t_${c.shape}_${c.col}`, `m_${c.shape}`, `f_${c.shape}_${c.col}`];
const through = (c, k, bg) => { const n = `m_${c.shape}`, [a, b] = G.box[n], e = el(`<i class="${k}" style="${at(n)}-webkit-mask-image:url(${pic(n)});mask-image:url(${pic(n)})"></i>`); if (bg) { e.style.backgroundImage = `url(${pic(bg)})`; e.dataset.x = a; e.dataset.y = b; } return e; };
function specs(c) { // from the back to the front: the beach in the lenses, the temples, the colour of the lenses, the front
  const e = el('<div class="specs"></div>'), t = through(c, "tint"), p = through(c, "see pol", "clear"); p.style.opacity = +c.pol; t.style.backgroundColor = TINT[c.lens]; e.append(through(c, "see", "sharp"), p, lay(`t_${c.shape}_${c.col}`), t, through(c, "sheen"), lay(`f_${c.shape}_${c.col}`, "front")); e.d = [0, 0]; shift(e, 0, 0); return e;
}
function shift(e, x, y) { e.d = [x, y]; e.style.transform = `translate(${x}px,${y}px)`; if (e === cur) grab.style.translate = `${x}px ${y}px`; for (const q of $$(".see", e)) q.style.backgroundPosition = `${-q.dataset.x - x}px ${-q.dataset.y - y}px`; }
const ease = { in: (x) => x ** 2.4, out: (x) => 1 - (1 - x) ** 2.6 };
function fly(e, to, ms, how) { const [x, y] = e.d, t0 = performance.now(); e.run = (e.run || 0) + 1; const me = e.run; if (calm.matches) { shift(e, ...to); return Promise.resolve(); } return new Promise((done) => { const step = (t) => { if (e.run !== me || !e.isConnected) return done(); const p = clamp((t - t0) / ms), k = ease[how](p); shift(e, x + (to[0] - x) * k, y + (to[1] - y) * k); if (p < 1) requestAnimationFrame(step); else done(); }; requestAnimationFrame(step); }); }
let run = 0, moving = false, worn = false, cur = null, sh = null, boxed = false, held = false;
const shadow = (on) => { if (on && sh?.dataset.n !== `sh_${cfg.shape}`) { sh?.remove(); sh = lay(`sh_${cfg.shape}`, "shade"); pair.before(sh); void sh.offsetWidth; } sh?.classList.toggle("on", on); };
async function set(first) { // the old pair goes up and away, the new one comes down to the wood
  const me = ++run, c = cfg; moving = true; await Promise.all([...parts(c), "sharp", "clear"].map(art)); if (me !== run) return; if (first && !calm.matches) await wait(380); if (me !== run) return; const old = $$(".specs", pair); shadow(false); for (const o of old) fly(o, [o.d[0] - 260, -1500], 420, "in").then(() => o.remove()); if (calm.matches) old.forEach((o) => o.remove()); cur = specs(c); shift(cur, 420, -1400); pair.append(cur); const now = cur; if (old.length && !calm.matches) await wait(190); if (me !== run) return; await fly(now, [0, 0], 980, "out"); if (me !== run) return; shadow(true); moving = false;
}
async function paint() { // the same pair in another colour
  const me = ++run, c = cfg; moving = true; await Promise.all(parts(c).map(art)); if (me !== run) return; const old = $$(".specs", pair), n = specs(c); n.run = 1; pair.append(n); cur = n; old.slice(0, -1).forEach((o) => o.remove()); const o = old.at(-1); if (o) { o.run = (o.run || 0) + 1; shift(o, 0, 0); } if (!calm.matches) await n.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 420 }).finished.catch(() => 0); old.forEach((x) => x.remove()); if (me !== run) return; shadow(true); moving = false;
}
function look() { if (!cur) return; for (const e of [cur, $("#eyes")]) { $(".tint", e).style.backgroundColor = TINT[cfg.lens]; $(".pol", e).style.opacity = +cfg.pol; } }
function wear(on) { // the pair comes to the eyes, and the whole beach is seen through it
  if (worn === on) return; worn = on; document.body.classList.toggle("worn", on); look(); const b = $("#wear"); if (b) { b.setAttribute("aria-pressed", on); b.textContent = on ? "להוריד" : "לשים על העיניים"; } grab.hidden = on || view === "case";
}
function box_(on) { boxed = on; pouch.classList.toggle("on", on); if (on) dress(); }
function dress() { const n = `c_${cfg.pouch}`, o = $("img.skin", pouch); if (o?.dataset.n !== n) { const i = lay(n, "skin"); (o || $(".shade", pouch)).after(i); if (o && !calm.matches) { i.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300 }).finished.then(() => o.remove(), () => o.remove()); } else o?.remove(); } write(); }
const write = () => { if (!cfg) return; tag.textContent = cfg.text; tag.classList.toggle("dark", cfg.pouch === "sand"); };
{ pouch.prepend(lay("sh_case", "shade")); tag.style.transform = onto(G.text, 1260, 112); }
// the pair in the hand: dragged over the beach, or moved with the arrows, and then back to its place
const hold = (x, y) => { if (cur) { cur.run = (cur.run || 0) + 1; shadow(false); shift(cur, clamp(x, -330, 620), clamp(y, -560, 60)); } }, drop = () => { if (!cur) return; const e = cur; held = false; grab.classList.remove("on"); fly(e, [0, 0], 620, "out").then(() => { if (cur === e && !held && !moving && !e.d[0] && !e.d[1]) shadow(true); }); };
grab.onpointerdown = (e) => { if (moving || !cur) return; grab.setPointerCapture(e.pointerId); held = [e.clientX, e.clientY, ...cur.d]; grab.classList.add("on"); }; grab.onpointermove = (e) => { if (held) hold(held[2] + (e.clientX - held[0]) / cam[0], held[3] + (e.clientY - held[1]) / cam[0]); }; grab.onpointerup = grab.onpointercancel = () => held && drop(); grab.onblur = () => { if (cur && !held && (cur.d[0] || cur.d[1]) && !moving) drop(); };
grab.onkeydown = (e) => { const d = { ArrowLeft: [-70, 0], ArrowRight: [70, 0], ArrowUp: [0, -70], ArrowDown: [0, 70] }[e.key]; if (d && cur && !moving) { e.preventDefault(); hold(cur.d[0] + d[0], cur.d[1] + d[1]); } else if (e.key === "Escape") drop(); };
const mini = (c) => { const m = el('<div class="mini" aria-hidden="true"><div></div></div>'); m.firstChild.append(el(`<img alt="" class="whole" src="${pic("stage")}">`), lay(`sh_${c.shape}`), specs(c)); return m; };

/* ---------- where the camera stands ---------- */
function target() {
  const home = view === "home" || !view; if (stackd) { const hh = $("#stage").clientHeight, [x0, x1, y0, y1] = home ? [0, 1830, 250, 1680] : [0, 1720, 300, 1700], s = Math.max(Math.min(W / (x1 - x0), hh / (y1 - y0)), W / PW, hh / PH); return [s, clamp(W / 2 - ((x0 + x1) / 2) * s, W - PW * s, 0), clamp(hh / 2 - ((y0 + y1) / 2) * s, hh - PH * s, 0)]; }
  if (W / H < 1.5) { const s = W / PW; return [s, 0, 0]; } const c = Math.max(W / PW, H / PH), s = Math.min(H / 1545, Math.max(c, Math.min(c * 1.06, (W * 0.575) / (home ? 2100 : 1720)))), low = H - PH * s; return [s, 0, clamp(H / 2 - (home ? 960 : 1000) * s, low, 0)];
}
const scene = $("#w"), wake = () => { raf ||= requestAnimationFrame(tick); };
function tick(t) { raf = 0; const dt = Math.min(0.05, (t - last) / 1000 || 0), q = target(); last = t; cam = cam ? cam.map((v, i) => (calm.matches || Math.abs(q[i] - v) < (i ? 0.1 : 0.0002) ? q[i] : v + (q[i] - v) * (1 - Math.exp(-dt * 5)))) : q; scene.style.transform = `translate(${cam[1]}px,${cam[2]}px) scale(${cam[0]})`; if (q.some((v, i) => v !== cam[i])) wake(); }
function place() { W = innerWidth; H = innerHeight; stackd = W <= 820 || W / H < 1.2; document.body.classList.toggle("stack", stackd); document.body.classList.toggle("low", !stackd && W / H < 1.5); document.body.classList.toggle("wide", !stackd && (H / 1545) * PW < W + 2); document.documentElement.style.setProperty("--top", Math.round(H * (H < 620 ? 0.36 : 0.40)) + "px"); cam = null; wake(); }

/* ---------- pages ---------- */
function take(id) { cfg = fresh(id); editing = -1; nobody = 99; go("frame"); }
function enter(id) { // the kiosk comes closer
  const [a, b, c, d] = id ? G.home[id].box : [500, 700, 1300, 1300], s = 1.7; room.style.transform = `translate(${850 - ((a + c) / 2) * s}px,${860 - ((b + d) / 2) * s}px) scale(${s})`; document.body.dataset.in = "stage"; set(true);
}
const leave = () => { run++; moving = false; wear(false); box_(false); pair.replaceChildren(); cur = null; shadow(false); peek(null); room.style.transform = ""; document.body.dataset.in = "room"; };
function show(v, focus = true) {
  if (!VIEWS.includes(v)) v = "home"; if (isStep(v) && !cfg) v = "home"; if (location.hash && location.hash !== "#" + v) history.replaceState(null, "", "#" + v); const was = view; view = v; document.body.dataset.v = v; if (v === "home") editing = -1; const id = isStep(v) ? "step" : v; $$(".v").forEach((s) => s.classList.toggle("on", s.id === "v-" + id));
  if (v === "home") leave(); if (isStep(v)) { drawStep(); if (document.body.dataset.in === "room") enter(cfg.id); if (v !== "lens") wear(false); box_(v === "case"); grab.hidden = worn || v === "case"; picture(); }
  if (v === "bag") { wear(false); drawBag(); } $("#stage").inert = v === "bag"; badge(); const n = $(".v.on"); n.scrollTop = 0; if (focus && was) $("h1,h2", n)?.focus({ preventScroll: true }); wake();
}
const go = (v) => { if (location.hash === "#" + v) show(v); else location.hash = v; }; addEventListener("hashchange", () => show(location.hash.slice(1) || "home"));
document.addEventListener("click", (e) => { const b = e.target.closest("[data-to]"); if (b) go(b.dataset.to); });
const radios = (bx, items, val, pick, make) => { // one tab stop, arrows move
  if (bx.childElementCount !== items.length) { bx.replaceChildren(...items.map((it) => { const b = el(make(it)); b.setAttribute("role", "radio"); b.onclick = () => pick(it[0]); return b; })); bx.onkeydown = (e) => { const d = { ArrowLeft: 1, ArrowDown: 1, ArrowRight: -1, ArrowUp: -1 }[e.key], a = $$("button", bx); if (!d) return; e.preventDefault(); const n = a[(a.indexOf(document.activeElement) + d + a.length) % a.length]; n.focus(); n.click(); }; }
  $$("button", bx).forEach((b, i) => { const on = items[i][0] === val; b.setAttribute("aria-checked", on); b.tabIndex = on ? 0 : -1; });
};
const picture = () => pair.setAttribute("aria-label", `${title(cfg)}: ${list(cfg)}`);
function drawStep() {
  const b = $("#body"), a = $("#acts"); $("#steps").replaceChildren(...STEPS.map(([id, n]) => el(`<li><button type="button" data-to="${id}"${id === view ? ' aria-current="step"' : ""}>${n}</button></li>`)));
  const money = () => { if (view !== "case") { const [to, s] = view === "frame" ? ["lens", "הלאה: העדשה"] : ["case", "הלאה: הנרתיק"]; a.innerHTML = `<span class="pr">${nis(price(cfg))}</span><button class="go" type="button" data-to="${to}">${s}</button>`; return; }
    a.innerHTML = `<span class="pr">${nis(price(cfg) * cfg.n)}</span><div class="step" role="group" aria-label="כמה זוגות"><button type="button" data-q="-1" aria-label="פחות">−</button><output>${cfg.n}</output><button type="button" data-q="1" aria-label="עוד">+</button></div><button type="button" class="go" id="add">${editing >= 0 ? "לשמור" : "להוסיף לסל"}</button>`; $$("[data-q]", a).forEach((q) => { q.disabled = cfg.n + +q.dataset.q < 1 || cfg.n + +q.dataset.q > MAX; q.onclick = () => { cfg.n += +q.dataset.q; money(); const f = $(`#acts [data-q="${q.dataset.q}"]`); (f.disabled ? $("#add") : f).focus(); say(`${cfg.n}, ${nis(price(cfg) * cfg.n)}`); }; }); $("#add").onclick = add; };
  const choose = (id, items, key, then, make) => { const bx = $(id), pick = (k) => { const was = cfg[key]; cfg[key] = k; radios(bx, items, k, pick, make); if (was === k) return; then?.(); money(); picture(); if (view === "frame") $("h2", b).textContent = title(cfg); say(`${of(items, k)[1]}. ${nis(price(cfg) * cfg.n)}`); }; radios(bx, items, cfg[key], pick, make); }, group = (id, t, c = "") => `<p class="lab" id="l_${id}">${t}</p><div class="row ${c}" id="${id}" role="radiogroup" aria-labelledby="l_${id}"></div>`, dot = (p) => (s) => `<button type="button"><i class="sw ${p}_${s[0]}"></i><span>${s[1]}</span></button>`;
  if (view === "frame") { b.innerHTML = `<h2 tabindex="-1">${title(cfg)}</h2><div class="opts" id="shape" role="radiogroup" aria-label="צורת המסגרת"></div>${group("col", "צבע")}${group("size", "הפנים שלכם")}`; choose("#shape", SHAPES, "shape", () => set(), (s) => `<button type="button"><span>${s[1]}<small>${s[2]}</small></span><b>${nis(s[3])}</b></button>`); choose("#col", COLS, "col", paint, dot("k")); choose("#size", SIZES, "size", null, (s) => `<button type="button">${s[1]}</button>`); for (const s of SHAPES) parts({ ...cfg, shape: s[0] }).map(art); }
  if (view === "lens") { b.innerHTML = `<h2 tabindex="-1">איך נראה החוף?</h2><p class="hint">גוררים את המשקפיים על החוף, או שמים על העיניים.</p>${group("tint", "צבע העדשה")}<p class="facts" id="why"></p><button type="button" class="tick" id="pol" aria-pressed="${cfg.pol}"><span>עדשה מקוטבת<small>הסנוור יורד מהמים</small></span><b>${nis(POL)}</b></button><button type="button" class="go sec" id="wear" aria-pressed="${worn}">${worn ? "להוריד" : "לשים על העיניים"}</button>`; const why = () => ($("#why").textContent = `${of(LENSES, cfg.lens)[2]}.`); why(); choose("#tint", LENSES, "lens", () => { look(); why(); }, dot("l")); $("#pol").onclick = () => { cfg.pol = !cfg.pol; $("#pol").setAttribute("aria-pressed", cfg.pol); look(); money(); picture(); say(`עדשה מקוטבת: ${cfg.pol ? "כן" : "לא"}. ${nis(price(cfg))}`); }; $("#wear").onclick = () => wear(!worn); }
  if (view === "case") { b.innerHTML = `<h2 tabindex="-1">ולתוך הנרתיק</h2>${group("hue", "צבע")}<label>מה כתוב עליו?<input id="text" maxlength="${LONG}" autocomplete="off"></label><p class="left">עד ${LONG} אותיות, אפשר גם בלי. הנרתיק והכיתוב כלולים במחיר.</p>`; choose("#hue", CASES, "pouch", dress, dot("c")); const t = $("#text"); t.value = cfg.text; t.oninput = () => { cfg.text = t.value.slice(0, LONG); write(); }; }
  money();
}
const keep = () => { try { localStorage.setItem("sinvur", JSON.stringify(cart)); } catch {} };
function add() { const l = { ...cfg, text: cfg.text.trim() }, at = editing; if (at >= 0) cart.splice(at, 1); const twin = cart.find((c) => same(c, l)); if (twin) twin.n = Math.min(MAX, twin.n + l.n); else cart.splice(at >= 0 ? at : cart.length, 0, l); editing = -1; cfg = null; keep(); say(`${title(l)} בסל. סך הכול ${nis(sum())}`); go("bag"); }
const many = () => cart.reduce((a, c) => a + c.n, 0), sum = () => cart.reduce((a, c) => a + c.n * price(c), 0), plural = (n) => (n === 1 ? "זוג אחד" : `${n} זוגות`);
const badge = () => { const n = many(); $("#bagb").textContent = n ? `הסל, ${nis(sum())}` : "הסל ריק"; $("#bagb").setAttribute("aria-label", n ? `הסל, ${plural(n)}, ${nis(sum())}` : "הסל ריק"); };

/* ---------- the bag ---------- */
const who = { way: "delivery", day: 0, name: "", phone: "", address: "", note: "" };
const DAYS = (() => { const a = [], d = new Date(); while (a.length < 3) { d.setDate(d.getDate() + 1); if (d.getDay() !== 6) a.push(`יום ${["ראשון", "שני", "שלישי", "רביעי", "חמישי", "שישי"][d.getDay()]}, ${d.getDate()}.${d.getMonth() + 1}`); } return a; })(); // the next three days, never on Saturday
function drawBag() {
  const v = $("#v-bag"); if (!cart.length) { v.innerHTML = '<h2 tabindex="-1">הסל עוד ריק</h2><div class="two"><button class="go" type="button" data-to="home">לבחור משקפיים</button></div>'; return; }
  v.innerHTML = '<h2 tabindex="-1">הסל שלכם</h2><div class="cols"><div><div id="items"></div><button class="alt" type="button" data-to="home" style="margin-block-start:10px">לבחור עוד זוג</button></div><form novalidate><p class="lab" id="lw">איך מקבלים?</p><div class="row" role="radiogroup" aria-labelledby="lw" id="way"></div><p class="lab" id="ld">באיזה יום?</p><div class="row" role="radiogroup" aria-labelledby="ld" id="day"></div><label>שם<input name="name" autocomplete="name"></label><label>טלפון<input name="phone" type="tel" inputmode="tel" autocomplete="tel" dir="ltr"></label><label id="adr">כתובת למשלוח<input name="address" autocomplete="street-address"></label><label>הערה<textarea name="note" rows="2"></textarea></label><ul class="bill" id="bill"></ul><p class="sum"><span>סך הכול</span><span id="total"></span></p><p class="err" id="err" role="alert"></p><button class="go wide" type="submit">להמשיך לתשלום</button></form></div>';
  const f = $("form", v); for (const n of ["name", "phone", "address", "note"]) { f.elements[n].value = who[n]; f.elements[n].oninput = () => (who[n] = f.elements[n].value); }
  $("#items").replaceChildren(...cart.map((c, i) => { const t = { name: title(c) }, l = el(`<div class="item"><div><h3>${t.name}</h3><p>${list(c)}.</p><p>לפנים ${of(SIZES, c.size)[1]}. נרתיק ${of(CASES, c.pouch)[1]}${c.text ? `, ועליו "${esc(c.text)}"` : ""}.</p><div class="links"><button type="button" class="less">${c.n === 1 ? "להוריד" : "פחות"}</button><span class="num">${c.n}</span><button type="button" class="plus">עוד</button><button type="button" class="edit">לשנות</button></div></div><b>${nis(c.n * price(c))}</b></div>`); l.prepend(mini(c));
    const on = (q, a, fn) => { const b = $(q, l); b.setAttribute("aria-label", `${a}: ${t.name}`); b.onclick = fn; }, redo = (q) => { keep(); badge(); drawBag(); ($$(q)[i] || $("#v-bag h2")).focus(); say(cart.length ? `סך הכול ${nis(sum())}` : "הסל ריק"); };
    on(".less", c.n === 1 ? "להוריד מהסל" : "אחד פחות", () => { if (--c.n < 1) cart.splice(i, 1); redo(".less"); }); on(".plus", "עוד אחד", () => { c.n = Math.min(MAX, c.n + 1); redo(".plus"); }); on(".edit", "לשנות", () => { leave(); cfg = { ...c }; editing = i; go("frame"); }); return l; }));
  const bill = () => { radios($("#day"), DAYS.map((d, i) => [i, d]), who.day, (x) => { who.day = x; bill(); }, (t) => `<button type="button">${t[1]}</button>`); const send = who.way === "delivery"; radios($("#way"), [["delivery", "משלוח"], ["pickup", "איסוף מהדוכן"]], who.way, (x) => { who.way = x; bill(); }, (t) => `<button type="button">${t[1]}</button>`); $("#adr").hidden = !send; $("#bill").innerHTML = `<li><span>${plural(many())}</span><b>${nis(sum())}</b></li>${send ? `<li><span>משלוח</span><b>${nis(DELIVERY)}</b></li>` : ""}`; $("#total").textContent = nis(sum() + (send ? DELIVERY : 0)); }; bill();
  f.onsubmit = (e) => { e.preventDefault(); const ask = [["name", who.name.trim().length > 1, "חסר שם"], ["phone", /^0\d{8,9}$/.test(who.phone.replace(/[\s-]/g, "")), "מספר הטלפון לא נראה שלם"], ["address", who.way === "pickup" || who.address.trim().length > 4, "חסרה כתובת למשלוח"]], bad = ask.find((m) => !m[1]); for (const [n, ok] of ask) { const q = f.elements[n]; if (ok) { q.removeAttribute("aria-invalid"); q.removeAttribute("aria-describedby"); } else { q.setAttribute("aria-invalid", "true"); q.setAttribute("aria-describedby", "err"); } }
    if (bad) { $("#err").textContent = bad[2]; f.elements[bad[0]].focus(); return; } const total = $("#total").textContent; v.innerHTML = `<h2 tabindex="-1">כאן עוברים לתשלום</h2><p style="margin-block-start:14px">${who.way === "pickup" ? "איסוף מהדוכן" : "משלוח"}, ${DAYS[who.day]}, ${plural(many())}.</p><p style="margin-block-start:10px">בחנות אמיתית נפתח עכשיו עמוד התשלום המאובטח של חברת הסליקה, על סך ${total}. זו חנות הדגמה: לא חויבתם, ולא נשלחה הזמנה.</p><button class="go" type="button" id="again" style="margin-block-start:20px">חזרה לסל</button>`; $("#again").onclick = () => { drawBag(); $("#v-bag h2").focus(); }; $("h2", v).focus(); v.scrollTop = 0; };
}

/* ---------- start ---------- */
small = innerWidth <= 820; try { const c = JSON.parse(localStorage.getItem("sinvur") || "[]"); if (Array.isArray(c)) cart = c.filter(good).slice(0, 20); } catch {}
$("#rooms").src = pic("low"); for (const k in peeps) peeps[k].src = `img/up_${k}.webp`; $("#floor").src = pic("stage"); $("#eyes").append(el(`<i class="see" style="background-image:url(${pic("eyes")})"></i>`), el(`<i class="see pol" style="background-image:url(${pic("eyesp")})"></i>`), el('<i class="tint"></i>'), el('<i class="rim"></i>'));
addEventListener("resize", place); calm.addEventListener("change", place); document.body.classList.add("quick"); W = innerWidth; show(VIEWS.includes(location.hash.slice(1)) ? location.hash.slice(1) : "home", false); place(); requestAnimationFrame(() => document.body.classList.remove("quick"));
Promise.all([$("#rooms"), $(".peep"), $("#floor")].map((i) => i.decode().catch(() => 0))).then(() => { document.body.classList.add("lit"); window.__lit = true; if (!calm.matches) idle(); });
window.__t = { get view() { return view; }, get cart() { return cart; }, get cfg() { return cfg; }, get state() { return { moving, editing, cam, worn, boxed, d: cur?.d, n: $$(".specs", pair).length, pol: cur && $(".pol", cur).style.opacity, parts: $$("img", pair).map((e) => e.dataset.n) }; }, peek: () => READY.map((t) => t.id).find((k) => peeps[k].classList.contains("on")), still: () => !!cam && target().every((v, i) => Math.abs(v - cam[i]) < 1), sum, price };
