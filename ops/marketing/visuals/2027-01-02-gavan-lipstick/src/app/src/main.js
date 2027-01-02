import { DELIVERY, FINS, KNOWN, LONG, MAX, READY, SHELLS, code, colour, fresh, good, line, near, of, price, same, title, tone } from "./shop.js";
import { FINISH, Glass, css, shade } from "./smear.js";
import G from "./geo.json";
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), el = (h) => { const t = document.createElement("template"); t.innerHTML = h.trim(); return t.content.firstChild; };
const nis = (n) => `${n.toLocaleString("he-IL")} ₪`, esc = (s) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`), calm = matchMedia("(prefers-reduced-motion: reduce)"), wait = (ms) => new Promise((r) => setTimeout(r, ms));
let small = false; const pic = (n, d = "") => `img/${d}${small ? "s_" : ""}${n}.webp`;
const PW = 2880, PH = 1800;

/* ---------- state ---------- */
let W = 0, H = 0, stackd = false, view = "", cfg = null, editing = -1, cart = [], cam = null, raf = 0, last = 0;
const VIEWS = ["home", "shade", "finish", "case", "bag"], STEPS = [["shade", "הגוון"], ["finish", "הגימור"], ["case", "המארז"]], isStep = (v) => STEPS.some((s) => s[0] === v), say = (t) => { $("#say").textContent = ""; setTimeout(() => { $("#say").textContent = t; }, 60); };

/* ---------- the table: four lipsticks, and the one under the hand is lifted ---------- */
const room = $("#room"), peeps = {}; let nobody = 0;
for (const t of READY) {
  const g = G.home[t.id], [x0, y0] = g.up, [a, b, c, d] = g.box, o = el(`<button type="button" class="door" data-k="${t.id}" aria-label="${t.name}: ${t.line}, ${nis(price(t.p))}" style="left:${Math.max(8, a + 6)}px;top:${b + 10}px;width:${c - a - 12}px;height:${d - b - 10}px"></button>`), p = el(`<img class="peep" alt="" style="left:${x0}px;top:${y0}px;width:${g.up[2] - x0}px;height:${g.up[3] - y0}px">`);
  room.append(p); peeps[t.id] = p; room.append(o);
}
for (const t of READY) { const c = el(`<button type="button" data-k="${t.id}"><span>${t.name}</span><small>${nis(price(t.p))}</small></button>`); $("#names").append(c); for (const b of [$(`.door[data-k=${t.id}]`), c]) { b.onclick = () => take(t.id); b.onpointerenter = b.onfocus = () => { nobody = 99; peek(t.id); for (const n of parts(t.p)) art(n); }; b.onpointerleave = b.onblur = () => peek(null); } }
$("#own").onclick = () => take(null); const peek = (id) => { for (const k in peeps) peeps[k].classList.toggle("on", k === id); };
async function idle() { const o = ["hadran", "odishn", "hatzot", "zarkor"]; while (nobody < 4) { await wait(1900); if (nobody < 4 && view === "home") peek(o[nobody]); await wait(1200); if (nobody < 4) peek(null); nobody++; } } // each one turns once, and then it is quiet

function onto([[x0, y0], [x1, y1], [x2, y2], [x3, y3]], w, h) { // 0 top left, 1 top right, 2 bottom right, 3 bottom left
  const dx1 = x1 - x2, dx2 = x3 - x2, dx3 = x0 - x1 + x2 - x3, dy1 = y1 - y2, dy2 = y3 - y2, dy3 = y0 - y1 + y2 - y3, k = dx1 * dy2 - dx2 * dy1, g = (dx3 * dy2 - dx2 * dy3) / k, q = (dx1 * dy3 - dx3 * dy1) / k;
  return `matrix3d(${[(x1 - x0 + g * x1) / w, (y1 - y0 + g * y1) / w, 0, g / w, (x3 - x0 + q * x3) / h, (y3 - y0 + q * y3) / h, 0, q / h, 0, 0, 1, 0, x0, y0, 0, 1].join()})`;
}

/* ---------- the lipstick: its case, and the colour inside it, which is painted here ---------- */
const lip = $("#lip"), brush = $("#brush"), twin = $("#twin"), capw = $("#cap"), tag = $("#tag"), grab = $("#grab"), arts = new Map(), GLOW = { matte: 0.22, satin: 0.7, gloss: 1 };
const art = (n) => { if (!arts.has(n)) { const i = new Image(); i.src = pic(n); arts.set(n, i.decode().catch(() => arts.delete(n))); } return arts.get(n); };
const at = (n) => { const [a, b, x, y] = G.box[n]; return `left:${a}px;top:${b}px;width:${x - a}px;height:${y - b}px;`; }, lay = (n, k = "") => el(`<img alt="" data-n="${n}" class="${k}" src="${pic(n)}" style="${at(n)}">`);
const parts = (c) => [`body_${c.shell}`, "bulw", "bulg", `shl_${c.shell}`, "rbulw", "rbulg", `hbody_${c.shell}`, "hbulw", "hbulg"];
function stick(c, h = "") { const e = el('<div class="stick"></div>'), i = el('<div class="col"></div>'), n = `${h}bulw`, t = el(`<i style="${at(n)}-webkit-mask-image:url(${pic(n)});mask-image:url(${pic(n)})"></i>`); i.append(t, lay(n, "mul"), lay(`${h}bulg`, "scr")); e.append(lay(h === "r" ? `shl_${c.shell}` : `${h}body_${c.shell}`, "body"), i); dye(e, c); return e; }
function dye(e, c, rgb = colour(c)) { const t = $("i", e); if (t) { t.style.backgroundColor = css(rgb); $(".scr", e).style.opacity = GLOW[c.fin]; } }
const dress = () => { for (const [b, h] of [[lip, ""], [brush, "h"], [twin, "r"]]) b.replaceChildren(stick(cfg, h)); }, paint = (rgb) => { dye(lip, cfg, rgb); dye(brush, cfg, rgb); dye(twin, cfg, rgb); };

/* ---------- the mirror: every place on it is a shade, so the lipstick changes while it is pulled ---------- */
const AR = [545, 0, 1215, 1036], K = 0.75, X0 = 620, X1 = 1650, Y0 = 100, Y1 = 900, glass = new Glass($("#glass"), Math.round(AR[2] * K), Math.round(AR[3] * K), 112); Object.assign($("#glass").style, { left: AR[0] + "px", top: AR[1] + "px", width: AR[2] + "px", height: AR[3] + "px" });
const uv = (x, y) => [clamp((x - X0) / (X1 - X0)), clamp((y - Y0) / (Y1 - Y0))], spot = (c) => [X0 + c.u * (X1 - X0), Y0 + c.v * (Y1 - Y0)], put = (x, y) => { brush.style.transform = `translate(${x - G.tip[0]}px,${y - G.tip[1]}px)`; }, inGlass = (x, y) => [(x - AR[0]) * K, (y - AR[1]) * K];
let run = 0, moving = false, drawing = false, pos = null, rest = 0, capped = false; const lift = (on) => { clearTimeout(rest); brush.classList.toggle("on", on); lip.classList.toggle("away", on); twin.classList.toggle("away", on); };
function begin(x, y) { pos = [x, y]; glass.fin = FINISH[cfg.fin]; glass.start(...inGlass(x, y)); put(x, y); lift(true); }
function pull(x, y) { pos = [x, y]; const k = shade(...uv(x, y)); glass.to(...inGlass(x, y), k); put(x, y); paint(k); }
const settle = (ms = 260) => { clearTimeout(rest); rest = setTimeout(() => { lift(false); pos = null; }, calm.matches ? 0 : ms); };
async function show_(far = 0.6) { // the hand draws one line, and ends on the shade that was chosen
  const me = ++run, c = cfg, [x1, y1] = spot(c), left = c.u > 0.5, a = spot({ u: clamp(c.u + (left ? -far : far)), v: clamp(c.v + (c.v > 0.5 ? -0.3 : 0.3)) }), n = 64, P = (q) => [a[0] + (x1 - a[0]) * q, a[1] + (y1 - a[1]) * (q * q * (3 - 2 * q)) + Math.sin(q * Math.PI * 2) * 46]; moving = true; await Promise.all(parts(c).map(art)); if (me !== run) return;
  if (calm.matches) { begin(...a); for (let i = 1; i <= n; i++) pull(...P(i / n)); } else { begin(...a); paint(shade(...uv(...a))); await wait(240); const t0 = performance.now(), ms = 1500; let d = 0; while (d < n) { await new Promise(requestAnimationFrame); if (me !== run) return; const q = clamp((performance.now() - t0) / ms), to = Math.round((q < 0.5 ? 2 * q * q : 1 - 2 * (1 - q) ** 2) * n); while (d < to) pull(...P(++d / n)); } }
  paint(); moving = false; settle(420);
}
const stop = () => { run++; moving = false; };
const mark = (x, y) => { [cfg.u, cfg.v] = uv(x, y); tell(); }; let tell = () => {}, heard = 0; const hear = () => { clearTimeout(heard); heard = setTimeout(() => cfg && say(`${tone(cfg)}. ${nis(price(cfg) * cfg.n)}`), 500); };
const where = (e) => { const r = scene.getBoundingClientRect(), s = r.width / PW; return [clamp((e.clientX - r.left) / s, X0 - 30, X1 + 30), clamp((e.clientY - r.top) / s, 50, 950)]; };
grab.onpointerdown = (e) => { if (!cfg || e.button > 0) return; stop(); grab.setPointerCapture(e.pointerId); drawing = true; const p = where(e); begin(...p); paint(shade(...uv(...p))); }; grab.onpointermove = (e) => { if (!drawing) return; for (const q of e.getCoalescedEvents?.() ?? [e]) pull(...where(q)); mark(...pos); };
grab.onpointerup = grab.onpointercancel = () => { if (!drawing) return; drawing = false; if (pos) mark(...pos); paint(); settle(); picture(); hear(); };
grab.onkeydown = (e) => { const d = { ArrowLeft: [-52, 0], ArrowRight: [52, 0], ArrowUp: [0, -40], ArrowDown: [0, 40] }[e.key]; if (!d || !cfg) return; e.preventDefault(); stop(); if (!pos) begin(...spot(cfg)); const x = clamp(pos[0] + d[0], X0, X1), y = clamp(pos[1] + d[1], Y0, Y1); lift(true); pull(x, y); mark(x, y); paint(); settle(900); picture(); hear(); };
function close_(on) { capped = on; capw.classList.toggle("on", on); $("#rcap").classList.toggle("on", on); if (on) lid(); }
function lid() { for (const [b, n] of [[capw, "cap_"], [$("#rcap"), "shc_"]]) { const old = $$("img.skin", b), o = old.pop(), m = n + cfg.shell; old.forEach((x) => x.remove()); if (o?.dataset.n === m) continue; const i = lay(m, "skin"); if (o) o.after(i); else b.prepend(i); if (o && !calm.matches) i.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300 }).finished.then(() => o.remove(), () => o.remove()); else o?.remove(); } write(); }
const write = () => { if (!cfg) return; tag.textContent = cfg.text; tag.dataset.k = cfg.shell; };
{ tag.style.transform = onto(G.text, 1000, 380); }
const mini = (c) => { const m = el('<div class="mini" aria-hidden="true"><div></div></div>'); m.firstChild.append(el(`<img alt="" class="whole" src="${pic("stage")}">`), stick(c, "r"), stick(c)); return m; };

/* ---------- where the camera stands ---------- */
function target() {
  const home = view === "home" || !view; if (stackd) { const hh = $("#stage").clientHeight, [x0, x1, y0, y1] = home ? [40, 1740, 180, 1740] : view === "case" ? [400, 1760, 560, 1570] : [500, 1740, 30, 1330], s = Math.max(Math.min(W / (x1 - x0), hh / (y1 - y0)), W / PW, hh / PH); return [s, clamp(W / 2 - ((x0 + x1) / 2) * s, W - PW * s, 0), clamp(hh / 2 - ((y0 + y1) / 2) * s, hh - PH * s, 0)]; }
  if (W / H < 1.5) { const s = W / PW; return [s, 0, 0]; } const c = Math.max(W / PW, H / PH), s = Math.min(H / 1545, Math.max(c, Math.min(c * 1.06, (W * 0.575) / (home ? 2060 : 1720)))), low = H - PH * s; return [s, 0, clamp(H / 2 - (home ? 930 : view === "case" ? 1000 : 780) * s, low, 0)];
}
const scene = $("#w"), wake = () => { raf ||= requestAnimationFrame(tick); };
function tick(t) { raf = 0; const dt = Math.min(0.05, (t - last) / 1000 || 0), q = target(); last = t; cam = cam ? cam.map((v, i) => (calm.matches || Math.abs(q[i] - v) < (i ? 0.1 : 0.0002) ? q[i] : v + (q[i] - v) * (1 - Math.exp(-dt * 5)))) : q; scene.style.transform = `translate(${cam[1]}px,${cam[2]}px) scale(${cam[0]})`; if (q.some((v, i) => v !== cam[i])) wake(); }
function place() { W = innerWidth; H = innerHeight; stackd = W <= 820 || W / H < 1.2; document.body.classList.toggle("stack", stackd); document.body.classList.toggle("low", !stackd && W / H < 1.5); document.body.classList.toggle("wide", !stackd && (H / 1545) * PW < W + 2); document.documentElement.style.setProperty("--top", Math.round(H * (H < 620 ? 0.36 : 0.40)) + "px"); cam = null; wake(); }

/* ---------- pages ---------- */
function take(id) { cfg = fresh(id); editing = -1; nobody = 99; go("shade"); }
function enter(id) { // closer to the mirror
  const [a, b, c, d] = id ? G.home[id].box : [700, 900, 1060, 1500], s = 1.7; room.style.transform = `translate(${1400 - ((a + c) / 2) * s}px,${1050 - ((b + d) / 2) * s}px) scale(${s})`; document.body.dataset.in = "stage"; glass.clear(); dress(); moving = true; const me = ++run; setTimeout(() => me === run && show_(), calm.matches ? 0 : 620);
}
const leave = () => { stop(); drawing = false; pos = null; lift(false); close_(false); glass.clear(); lip.replaceChildren(); twin.replaceChildren(); brush.replaceChildren(); peek(null); room.style.transform = ""; document.body.dataset.in = "room"; };
function show(v, focus = true) {
  if (!VIEWS.includes(v)) v = "home"; if (isStep(v) && !cfg) v = "home"; if (location.hash && location.hash !== "#" + v) history.replaceState(null, "", "#" + v); const was = view; view = v; document.body.dataset.v = v; if (v === "home") editing = -1; const id = isStep(v) ? "step" : v; $$(".v").forEach((s) => s.classList.toggle("on", s.id === "v-" + id));
  if (v === "home") leave(); if (isStep(v)) { drawStep(); if (document.body.dataset.in === "room") enter(cfg.id); close_(v === "case"); grab.hidden = v === "case"; picture(); }
  if (v === "bag") { drawBag(); } $("#stage").inert = v === "bag"; badge(); const n = $(".v.on"); n.scrollTop = 0; if (focus && was) $("h1,h2", n)?.focus({ preventScroll: true }); wake();
}
const go = (v) => { if (location.hash === "#" + v) show(v); else location.hash = v; }; addEventListener("hashchange", () => show(location.hash.slice(1) || "home"));
document.addEventListener("click", (e) => { const b = e.target.closest("[data-to]"); if (b) go(b.dataset.to); });
const radios = (bx, items, val, pick, make) => { // one tab stop, arrows move
  if (bx.childElementCount !== items.length) { bx.replaceChildren(...items.map((it) => { const b = el(make(it)); b.setAttribute("role", "radio"); b.onclick = () => pick(it[0]); return b; })); bx.onkeydown = (e) => { const d = { ArrowLeft: 1, ArrowDown: 1, ArrowRight: -1, ArrowUp: -1 }[e.key], a = $$("button", bx); if (!d) return; e.preventDefault(); const n = a[(a.indexOf(document.activeElement) + d + a.length) % a.length]; n.focus(); n.click(); }; }
  const none = !items.some((t) => t[0] === val); $$("button", bx).forEach((b, i) => { const on = items[i][0] === val; b.setAttribute("aria-checked", on); b.tabIndex = on || (none && !i) ? 0 : -1; });
};
const picture = () => lip.setAttribute("aria-label", `${title(cfg)}: ${line(cfg)}, מארז ${of(SHELLS, cfg.shell)[1]}`);
function drawStep() {
  const b = $("#body"), a = $("#acts"); $("#steps").replaceChildren(...STEPS.map(([id, n]) => el(`<li><button type="button" data-to="${id}"${id === view ? ' aria-current="step"' : ""}>${n}</button></li>`))); tell = () => {};
  const money = () => { if (view !== "case") { const [to, s] = view === "shade" ? ["finish", "הלאה: הגימור"] : ["case", "הלאה: המארז"]; a.innerHTML = `<span class="pr">${nis(price(cfg))}</span><button class="go" type="button" data-to="${to}">${s}</button>`; return; }
    a.innerHTML = `<span class="pr">${nis(price(cfg) * cfg.n)}</span><div class="step" role="group" aria-label="כמה שפתונים"><button type="button" data-q="-1" aria-label="פחות">−</button><output>${cfg.n}</output><button type="button" data-q="1" aria-label="עוד">+</button></div><button type="button" class="go" id="add">${editing >= 0 ? "לשמור" : "להוסיף לסל"}</button>`; $$("[data-q]", a).forEach((q) => { q.disabled = cfg.n + +q.dataset.q < 1 || cfg.n + +q.dataset.q > MAX; q.onclick = () => { cfg.n += +q.dataset.q; money(); const f = $(`#acts [data-q="${q.dataset.q}"]`); (f.disabled ? $("#add") : f).focus(); say(`${cfg.n}, ${nis(price(cfg) * cfg.n)}`); }; }); $("#add").onclick = add; };
  const choose = (id, items, key, then, make) => { const bx = $(id), pick = (k) => { const was = cfg[key]; cfg[key] = k; radios(bx, items, k, pick, make); if (was === k) return; then?.(); money(); picture(); say(`${of(items, k)[1]}. ${nis(price(cfg) * cfg.n)}`); }; radios(bx, items, cfg[key], pick, make); };
  if (view === "shade") {
    b.innerHTML = `<h2 tabindex="-1"></h2><p class="hint">מורחים על הראי, והגוון משתנה תוך כדי: ימינה חם יותר, למטה עמוק יותר.</p><div class="now"><i id="chip"></i><p><b id="tone"></b><small>מספר הגוון <span dir="ltr" id="code"></span></small></p></div><p class="lab" id="l_known">או מתחילים מגוון עם שם</p><div class="chips" id="known" role="radiogroup" aria-labelledby="l_known"></div><button type="button" class="alt" id="wipe">לנקות את הראי</button>`;
    const make = (k) => `<button type="button" aria-label="${k[1]}" title="${k[1]}"><i style="background:${css(shade(k[2], k[3]))}"></i></button>`, pick = (id) => { const k = of(KNOWN, id); stop(); cfg.u = k[2]; cfg.v = k[3]; tell(); picture(); show_(0.3); hear(); }; tell = () => { $("h2", b).textContent = title(cfg); $("#chip").style.backgroundColor = css(colour(cfg)); $("#tone").textContent = tone(cfg); $("#code").textContent = code(cfg); const [k, d] = near(cfg); radios($("#known"), KNOWN, d < 0.02 ? k[0] : null, pick, make); }; tell(); $("#wipe").onclick = () => { stop(); paint(); lift(false); pos = null; glass.clear(); say("הראי נקי"); };
  }
  if (view === "finish") { b.innerHTML = `<h2 tabindex="-1">כמה ברק?</h2><p class="hint">מה שמרחתם על הראי משתנה יחד איתו.</p><div class="opts" id="fin" role="radiogroup" aria-label="הגימור"></div>`; choose("#fin", FINS, "fin", () => { stop(); paint(); lift(false); pos = null; glass.fin = FINISH[cfg.fin]; if (glass.ink) glass.paint(); else show_(); }, (s) => `<button type="button"><i class="fin ${s[0]}" style="--c:${css(colour(cfg))}"></i><span>${s[1]}<small>${s[2]}</small></span></button>`); }
  if (view === "case") { b.innerHTML = `<h2 tabindex="-1">ולסגור את המכסה</h2><div class="opts" id="shell" role="radiogroup" aria-label="המארז"></div><label>מה חרוט על המכסה?<input id="text" maxlength="${LONG}" autocomplete="off"></label><p class="left">עד ${LONG} אותיות, אפשר גם בלי. החריטה כלולה במחיר.</p>`; choose("#shell", SHELLS, "shell", () => { dress(); lid(); }, (s) => `<button type="button"><i class="sw c_${s[0]}"></i><span>${s[1]}</span><b>${s[2] ? `עוד ${nis(s[2])}` : "כלול"}</b></button>`); const t = $("#text"); t.value = cfg.text; t.oninput = () => { cfg.text = t.value.slice(0, LONG); write(); }; }
  money();
}
const keep = () => { try { localStorage.setItem("gavan", JSON.stringify(cart)); } catch {} };
function add() { stop(); const l = { ...cfg, text: cfg.text.trim() }, at = editing; if (at >= 0) cart.splice(at, 1); const twin = cart.find((c) => same(c, l)); if (twin) twin.n = Math.min(MAX, twin.n + l.n); else cart.splice(at >= 0 ? at : cart.length, 0, l); editing = -1; cfg = null; keep(); say(`${title(l)} בסל. סך הכול ${nis(sum())}`); go("bag"); }
const many = () => cart.reduce((a, c) => a + c.n, 0), sum = () => cart.reduce((a, c) => a + c.n * price(c), 0), plural = (n) => (n === 1 ? "שפתון אחד" : `${n} שפתונים`);
const badge = () => { const n = many(); $("#bagb").textContent = n ? `הסל, ${nis(sum())}` : "הסל ריק"; $("#bagb").setAttribute("aria-label", n ? `הסל, ${plural(n)}, ${nis(sum())}` : "הסל ריק"); };

/* ---------- the bag ---------- */
const who = { way: "delivery", day: 0, name: "", phone: "", address: "", note: "" };
const DAYS = (() => { const a = [], d = new Date(); while (a.length < 3) { d.setDate(d.getDate() + 1); if (d.getDay() !== 6) a.push(`יום ${["ראשון", "שני", "שלישי", "רביעי", "חמישי", "שישי"][d.getDay()]}, ${d.getDate()}.${d.getMonth() + 1}`); } return a; })(); // the next three days, never on Saturday
function drawBag() {
  const v = $("#v-bag"); if (!cart.length) { v.innerHTML = '<h2 tabindex="-1">הסל עוד ריק</h2><div class="two"><button class="go" type="button" data-to="home">לבחור שפתון</button></div>'; return; }
  v.innerHTML = '<h2 tabindex="-1">הסל שלכם</h2><div class="cols"><div><div id="items"></div><button class="alt" type="button" data-to="home" style="margin-block-start:10px">לבחור עוד שפתון</button></div><form novalidate><p class="lab" id="lw">איך מקבלים?</p><div class="row" role="radiogroup" aria-labelledby="lw" id="way"></div><p class="lab" id="ld">באיזה יום?</p><div class="row" role="radiogroup" aria-labelledby="ld" id="day"></div><label>שם<input name="name" autocomplete="name"></label><label>טלפון<input name="phone" type="tel" inputmode="tel" autocomplete="tel" dir="ltr"></label><label id="adr">כתובת למשלוח<input name="address" autocomplete="street-address"></label><label>הערה<textarea name="note" rows="2"></textarea></label><ul class="bill" id="bill"></ul><p class="sum"><span>סך הכול</span><span id="total"></span></p><p class="err" id="err" role="alert"></p><button class="go wide" type="submit">להמשיך לתשלום</button></form></div>';
  const f = $("form", v); for (const n of ["name", "phone", "address", "note"]) { f.elements[n].value = who[n]; f.elements[n].oninput = () => (who[n] = f.elements[n].value); }
  $("#items").replaceChildren(...cart.map((c, i) => { const t = { name: title(c) }, l = el(`<div class="item"><div><h3>${t.name}</h3><p>${line(c)}. <span dir="ltr">${code(c)}</span></p><p>מארז ${of(SHELLS, c.shell)[1]}${c.text ? `, ועליו "${esc(c.text)}"` : ""}.</p><div class="links"><button type="button" class="less">${c.n === 1 ? "להוריד" : "פחות"}</button><span class="num">${c.n}</span><button type="button" class="plus">עוד</button><button type="button" class="edit">לשנות</button></div></div><b>${nis(c.n * price(c))}</b></div>`); l.prepend(mini(c));
    const on = (q, a, fn) => { const b = $(q, l); b.setAttribute("aria-label", `${a}: ${t.name}`); b.onclick = fn; }, redo = (q) => { keep(); badge(); drawBag(); ($$(q)[i] || $("#v-bag h2")).focus(); say(cart.length ? `סך הכול ${nis(sum())}` : "הסל ריק"); };
    on(".less", c.n === 1 ? "להוריד מהסל" : "אחד פחות", () => { if (--c.n < 1) cart.splice(i, 1); redo(".less"); }); on(".plus", "עוד אחד", () => { c.n = Math.min(MAX, c.n + 1); redo(".plus"); }); on(".edit", "לשנות", () => { leave(); cfg = { ...c }; editing = i; go("shade"); }); return l; }));
  const bill = () => { radios($("#day"), DAYS.map((d, i) => [i, d]), who.day, (x) => { who.day = x; bill(); }, (t) => `<button type="button">${t[1]}</button>`); const send = who.way === "delivery"; radios($("#way"), [["delivery", "משלוח"], ["pickup", "איסוף מהחנות"]], who.way, (x) => { who.way = x; bill(); }, (t) => `<button type="button">${t[1]}</button>`); $("#adr").hidden = !send; $("#bill").innerHTML = `<li><span>${plural(many())}</span><b>${nis(sum())}</b></li>${send ? `<li><span>משלוח</span><b>${nis(DELIVERY)}</b></li>` : ""}`; $("#total").textContent = nis(sum() + (send ? DELIVERY : 0)); }; bill();
  f.onsubmit = (e) => { e.preventDefault(); const ask = [["name", who.name.trim().length > 1, "חסר שם"], ["phone", /^0\d{8,9}$/.test(who.phone.replace(/[\s-]/g, "")), "מספר הטלפון לא נראה שלם"], ["address", who.way === "pickup" || who.address.trim().length > 4, "חסרה כתובת למשלוח"]], bad = ask.find((m) => !m[1]); for (const [n, ok] of ask) { const q = f.elements[n]; if (ok) { q.removeAttribute("aria-invalid"); q.removeAttribute("aria-describedby"); } else { q.setAttribute("aria-invalid", "true"); q.setAttribute("aria-describedby", "err"); } }
    if (bad) { $("#err").textContent = bad[2]; f.elements[bad[0]].focus(); return; } const total = $("#total").textContent; v.innerHTML = `<h2 tabindex="-1">כאן עוברים לתשלום</h2><p style="margin-block-start:14px">${who.way === "pickup" ? "איסוף מהחנות" : "משלוח"}, ${DAYS[who.day]}, ${plural(many())}.</p><p style="margin-block-start:10px">בחנות אמיתית נפתח עכשיו עמוד התשלום המאובטח של חברת הסליקה, על סך ${total}. זו חנות הדגמה: לא חויבתם, ולא נשלחה הזמנה.</p><button class="go" type="button" id="again" style="margin-block-start:20px">חזרה לסל</button>`; $("#again").onclick = () => { drawBag(); $("#v-bag h2").focus(); }; $("h2", v).focus(); v.scrollTop = 0; };
}

/* ---------- start ---------- */
small = innerWidth <= 820; try { const c = JSON.parse(localStorage.getItem("gavan") || "[]"); if (Array.isArray(c)) cart = c.filter(good).slice(0, 20); } catch {}
$("#rooms").src = pic("low"); for (const k in peeps) peeps[k].src = `img/up_${k}.webp`; $("#floor").src = pic("stage");
addEventListener("resize", place); calm.addEventListener("change", place); document.body.classList.add("quick"); W = innerWidth; show(VIEWS.includes(location.hash.slice(1)) ? location.hash.slice(1) : "home", false); place(); requestAnimationFrame(() => document.body.classList.remove("quick"));
Promise.all([$("#rooms"), $(".peep"), $("#floor")].map((i) => i.decode().catch(() => 0))).then(() => { document.body.classList.add("lit"); window.__lit = true; if (!calm.matches) idle(); });
window.__t = { get view() { return view; }, get cart() { return cart; }, get cfg() { return cfg; }, get state() { return { moving, drawing, editing, cam, capped, up: brush.classList.contains("on"), ink: glass.ink, dye: $("i", lip)?.style.backgroundColor, parts: $$("img", lip).map((e) => e.dataset.n) }; }, colour: () => css(colour(cfg)), lid: () => $$("img.skin", capw).map((e) => e.dataset.n).join(), peek: () => READY.map((t) => t.id).find((k) => peeps[k].classList.contains("on")), still: () => !!cam && target().every((v, i) => Math.abs(v - cam[i]) < 1), sum, price };
