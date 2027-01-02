import { CAPS, DELIVERY, LONG, MAX, SCENTS, SIZES, WHEN, fresh, good, line, of, price, same, scent, title } from "./shop.js";
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), el = (h) => { const t = document.createElement("template"); t.innerHTML = h.trim(); return t.content.firstChild; };
const nis = (n) => `${n.toLocaleString("he-IL")} ₪`, esc = (s) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`), calm = matchMedia("(prefers-reduced-motion: reduce)"), wait = (ms) => new Promise((r) => setTimeout(r, ms));
let small = false; const pic = (n, d = "") => `img/${d}${small ? "s_" : ""}${n}.webp`;
const PW = 2880, PH = 1800;

/* ---------- state ---------- */
let W = 0, H = 0, stackd = false, view = "", cfg = null, editing = -1, cart = [], cam = null, raf = 0, last = 0;
const VIEWS = ["home", "scent", "bottle", "bag"], STEPS = [["scent", "הניחוח"], ["bottle", "הבקבוק"]], isStep = (v) => STEPS.some((s) => s[0] === v), say = (t) => { $("#say").textContent = ""; setTimeout(() => { $("#say").textContent = t; }, 60); };

function onto([[x0, y0], [x1, y1], [x2, y2], [x3, y3]], w, h) { // 0 top left, 1 top right, 2 bottom right, 3 bottom left
  const dx1 = x1 - x2, dx2 = x3 - x2, dx3 = x0 - x1 + x2 - x3, dy1 = y1 - y2, dy2 = y3 - y2, dy3 = y0 - y1 + y2 - y3, k = dx1 * dy2 - dx2 * dy1, g = (dx3 * dy2 - dx2 * dy3) / k, q = (dx1 * dy3 - dx3 * dy1) / k;
  return `matrix3d(${[(x1 - x0 + g * x1) / w, (y1 - y0 + g * y1) / w, 0, g / w, (x3 - x0 + q * x3) / h, (y3 - y0 + q * y3) / h, 0, q / h, 0, 0, 1, 0, x0, y0, 0, 1].join()})`;
}

/* ---------- the circle of rooms, and the bottle in the middle of it. One angle turns everything: 0 is the morning, 90 noon, 180 evening, 270 night ---------- */
const F = 3456, OX = 880, HY = 760, DIST = 48, EYE = 10, WID = (F * Math.PI) / 2, BOX = [0, 400, 2080, 1400], CBOX = [660, 440, 440, 430], STEP = 5, N = 360 / STEP, mod = (a, n) => ((a % n) + n) % n;
const back = $("#back"), walls = SCENTS.map(() => { const i = el(`<img alt="" style="width:${WID + 2}px;height:${PH}px">`); back.append(i); return i; }), bot = $("#bot"), cx = bot.getContext("2d"), tag = $("#tag"), grab = $("#grab");
let th = 0, goal = 0, hold = null, room = -1, drawn = "", lid = 0, lidGoal = 0, size = 0.62; // lid: 0 closed, 1 off
const store = new Map(), key = (a) => String(Math.round(mod(a, 360) * 10)).padStart(4, "0");
const get = (n) => { let o = store.get(n); if (!o) { const i = new Image(); o = { i, ok: false }; store.set(n, o); i.src = pic(n); o.p = i.decode().then(() => { o.ok = true; drawn = ""; wake(); }, () => store.delete(n)); } return o; };
const near = (pre, a) => { const k = Math.round(a / STEP); for (let d = 0; d <= N / 2; d++) for (const s of d ? [d, -d] : [0]) { const o = store.get(pre + key((k + s) * STEP)); if (o?.ok) return [o.i, (k + s) * STEP]; } return null; };
async function load(pre) { const a = []; for (const st of [90, 30, 10, 5]) for (let q = 0; q < 360; q += st) if (!a.includes(q)) a.push(q); await Promise.all(a.slice(0, 4).map((q) => get(pre + key(q)).p)); for (let i = 4; i < a.length; i += 6) await Promise.all(a.slice(i, i + 6).map((q) => get(pre + key(q)).p)); }
const point = (a, x, z) => { const r = (a * Math.PI) / 180, X = x * Math.cos(r) + 3.15 * Math.sin(r), Y = x * Math.sin(r) - 3.15 * Math.cos(r); return [OX + (F * X) / (Y + DIST), HY - (F * (z - EYE)) / (Y + DIST)]; };
const capOf = () => cfg?.cap ?? "nut";
function draw() {
  walls.forEach((w, k) => { const d = mod(90 * k - th + 180, 360) - 180, x = OX + (d * Math.PI / 180) * F - WID / 2; w.style.transform = `translate(${x}px,0)`; w.style.visibility = x > PW + 900 || x + WID < -900 ? "hidden" : ""; });
  const b = near("f_", th), c = near(`c_${capOf()}_`, th), sig = [b?.[1], c?.[1], capOf(), lid.toFixed(3)].join(); if (!b || sig === drawn) return; drawn = sig; cx.clearRect(0, 0, bot.width, bot.height); cx.drawImage(b[0], 0, 0, bot.width, bot.height);
  if (c && lid < 1) { const s = bot.width / BOX[2]; cx.globalAlpha = Math.min(1, (1 - lid) * 2.2); cx.drawImage(c[0], (CBOX[0] - BOX[0]) * s, (CBOX[1] - BOX[1] - lid * 190) * s, CBOX[2] * s, CBOX[3] * s); cx.globalAlpha = 1; }
  const off = mod(b[1] + 45, 90) - 45, mine = cfg && view === "bottle" && mod(Math.round(b[1] / 90), 4) === SCENTS.findIndex((s) => s.id === cfg.id); tag.hidden = !mine; if (mine) tag.style.transform = onto([point(off, -2.5, 1.74), point(off, 2.5, 1.74), point(off, 2.5, 0.84), point(off, -2.5, 0.84)], 1000, 180);
}
const index = () => mod(Math.round(th / 90), 4), to = (k) => { const d = mod(90 * k - goal + 180, 360) - 180; goal += d === -180 ? 180 : d; wake(); };
const busy = () => !!hold || Math.abs(goal - th) > 0.05 || Math.abs(lidGoal - lid) > 0.002;
let heard = 0; const hear = () => { clearTimeout(heard); heard = setTimeout(() => { const s = SCENTS[mod(Math.round(goal / 90), 4)]; grab.setAttribute("aria-valuenow", mod(Math.round(goal / 90), 4) + 1); grab.setAttribute("aria-valuetext", `${s.name}, ${s.hour}. ${s.room}`); }, 30); };
function arrive() { // another room is in front
  const k = index(); if (k === room) return; room = k; document.body.dataset.r = k; $$("#names button").forEach((b, i) => b.toggleAttribute("data-on", i === k)); $("#meet").textContent = `להכיר את "${SCENTS[k].name}"`;
  if (view === "scent" && cfg && cfg.id !== SCENTS[k].id) { cfg.id = SCENTS[k].id; tellScent(); }
}
let tour = 0; const quiet = () => { tour = 99; };
async function idle() { await wait(1700); for (; tour < 4; tour++) { if (view === "home" && !document.hidden) to(mod(Math.round(goal / 90) + 1, 4)); await wait(3000); } } // once around, until somebody touches

/* ---------- turning it by hand ---------- */
const sway = () => (stackd ? 0.34 : 0.2);
grab.onpointerdown = (e) => { if (e.button > 0) return; quiet(); grab.setPointerCapture(e.pointerId); hold = { x: e.clientX, a: th, v: 0, t: e.timeStamp, last: th, far: 0 }; goal = th; grab.classList.add("on"); };
grab.onpointermove = (e) => { if (!hold) return; const a = hold.a + (e.clientX - hold.x) * sway(), dt = Math.max(1, e.timeStamp - hold.t); hold.far = Math.max(hold.far, Math.abs(e.clientX - hold.x)); hold.v = hold.v * 0.6 + ((a - hold.last) / dt) * 0.4; hold.last = a; hold.t = e.timeStamp; th = goal = a; wake(); };
grab.onpointerup = grab.onpointercancel = (e) => { if (!hold) return; const h = hold; hold = null; grab.classList.remove("on"); const tap = h.far < 6 && e.type === "pointerup"; if (view === "bottle") { goal = th; to(SCENTS.findIndex((s) => s.id === cfg.id)); return; } const stale = e.timeStamp - h.t > 90; goal = Math.round((th + (stale ? 0 : Math.max(-60, Math.min(60, h.v * 170)))) / 90) * 90; if (tap && view === "scent") spray(); hear(); wake(); };
grab.onkeydown = (e) => { const d = { ArrowLeft: -1, ArrowRight: 1, ArrowDown: -1, ArrowUp: 1 }[e.key]; if (view === "scent" && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); spray(); return; } if (!d || view === "bottle") return; e.preventDefault(); quiet(); goal = (Math.round(goal / 90) + d) * 90; hear(); wake(); };

/* ---------- the mist ---------- */
const mist = $("#mist"), mx = mist.getContext("2d"), NOZ = [OX - 22, 672]; let drops = [], puffs = 0;
function spray() { puffs++; const s = scent(cfg.id); say(`${s.name}: ${s.notes[0]}`); if (calm.matches) return; const t = performance.now(); for (let i = 0; i < 150; i++) { const a = Math.PI + (Math.random() - 0.5) * 0.7 + 0.16, v = 200 + Math.random() * 520; drops.push({ t: t + i * 3.2, a, v, r: 20 + Math.random() * 60, l: 900 + Math.random() * 1500, c: s.mist }); if (i % 2) drops.push({ t: t + i * 3, a: a + (Math.random() - 0.5) * 0.25, v: v * 1.15, r: 0, l: 500 + Math.random() * 700, c: s.mist }); } wake(); }
function fog(t) { if (!drops.length) return; mx.clearRect(0, 0, mist.width, mist.height); const s = mist.width / 1300; drops = drops.filter((d) => t < d.t + d.l); for (const d of drops) { const q = (t - d.t) / d.l; if (q < 0) continue; const go = d.v * (1 - Math.exp(-q * 3.4)), x = (NOZ[0] + Math.cos(d.a) * go + 200) * s, y = (NOZ[1] + Math.sin(d.a) * go - q * (d.r ? 60 : -50)) * s; if (!d.r) { mx.fillStyle = `rgba(${d.c},${0.75 * (1 - q)})`; mx.beginPath(); mx.arc(x, y, 1.1 + (d.v % 1) * 1.3, 0, 7); mx.fill(); continue; } const r = (6 + d.r * 2.1 * Math.sqrt(q)) * s, g = mx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${d.c},${0.26 * (1 - q) * Math.min(1, q * 12)})`); g.addColorStop(1, `rgba(${d.c},0)`); mx.fillStyle = g; mx.fillRect(x - r, y - r, r * 2, r * 2); } }

/* ---------- where the camera stands ---------- */
function target() {
  const home = view === "home" || !view; if (stackd) { const hh = $("#stage").clientHeight, [x0, x1, y0, y1] = home ? [180, 1580, 330, 1760] : [330, 1430, 330, 1600], s = Math.max(Math.min(W / (x1 - x0), hh / (y1 - y0)), hh / PH); return [s, W / 2 - ((x0 + x1) / 2) * s, clamp(hh / 2 - ((y0 + y1) / 2) * s, hh - PH * s, 0)]; }
  if (W / H < 1.5) { const s = W / PW; return [s, 0, 0]; } const c = Math.max(W / PW, H / PH), s = home ? c : Math.max(c, Math.min(c * 1.13, H / 1150)), low = H - PH * s; return [s, (home ? 0 : -OX * 0.1) * c, clamp(H / 2 - (home ? 1000 : 960) * s, low, 0)];
}
const scene = $("#w"), wake = () => { raf ||= requestAnimationFrame(tick); };
function tick(t) {
  raf = 0; const dt = Math.min(0.05, (t - last) / 1000 || 0.016), q = target(); last = t; cam = cam ? cam.map((v, i) => (calm.matches || Math.abs(q[i] - v) < (i ? 0.1 : 0.0002) ? q[i] : v + (q[i] - v) * (1 - Math.exp(-dt * 4)))) : q; scene.style.transform = `translate(${cam[1]}px,${cam[2]}px) scale(${cam[0]})`;
  if (!hold) { const d = goal - th, most = 150 * dt; th = calm.matches || Math.abs(d) < 0.05 ? goal : th + Math.max(-most, Math.min(most, d * (1 - Math.exp(-dt * 4.2)))); } const l = lidGoal - lid; lid = calm.matches || Math.abs(l) < 0.004 ? lidGoal : lid + l * (1 - Math.exp(-dt * 6)); arrive(); draw(); fog(t); if (q.some((v, i) => v !== cam[i]) || (!hold && goal !== th) || lid !== lidGoal || drops.length) wake();
}
function place() { W = innerWidth; H = innerHeight; stackd = W <= 820 || W / H < 1.2; document.body.classList.toggle("stack", stackd); document.body.classList.toggle("low", !stackd && W / H < 1.5); document.documentElement.style.setProperty("--top", Math.round(H * (H < 620 ? 0.36 : 0.42)) + "px"); cam = null; wake(); }

/* ---------- pages ---------- */
function take(k) { cfg = fresh(SCENTS[k].id); editing = -1; quiet(); to(k); go("scent"); }
function show(v, focus = true) {
  if (!VIEWS.includes(v)) v = "home"; if (isStep(v) && !cfg) v = "home"; if (location.hash && location.hash !== "#" + v) history.replaceState(null, "", "#" + v); const was = view; view = v; document.body.dataset.v = v; if (v === "home") { editing = -1; cfg = null; } const id = isStep(v) ? "step" : v; $$(".v").forEach((s) => s.classList.toggle("on", s.id === "v-" + id));
  lidGoal = v === "scent" ? 1 : 0; if (v !== "scent") { drops = []; mx.clearRect(0, 0, mist.width, mist.height); } if (v !== "home") quiet(); if (isStep(v)) { to(SCENTS.findIndex((s) => s.id === cfg.id)); drawStep(); load(`c_${capOf()}_`); }
  grab.setAttribute("aria-label", v === "scent" ? "הבקבוק: מסובבים עם החצים, ולוחצים כדי להתיז" : v === "bottle" ? "הבקבוק שלכם" : "הבקבוק: מסובבים עם העכבר, האצבע או החצים, והחדר משתנה"); hear();
  if (v === "bag") drawBag(); $("#stage").inert = v === "bag"; badge(); const n = $(".v.on"); n.scrollTop = 0; if (focus && was) $("h1,h2", n)?.focus({ preventScroll: true }); drawn = ""; wake();
}
const go = (v) => { if (location.hash === "#" + v) show(v); else location.hash = v; }; addEventListener("hashchange", () => show(location.hash.slice(1) || "home"));
document.addEventListener("click", (e) => { const b = e.target.closest("[data-to]"); if (b) go(b.dataset.to); });
const radios = (bx, items, val, pick, make) => { // one tab stop, arrows move
  if (bx.childElementCount !== items.length) { bx.replaceChildren(...items.map((it) => { const b = el(make(it)); b.setAttribute("role", "radio"); b.onclick = () => pick(it[0]); return b; })); bx.onkeydown = (e) => { const d = { ArrowLeft: 1, ArrowDown: 1, ArrowRight: -1, ArrowUp: -1 }[e.key], a = $$("button", bx); if (!d) return; e.preventDefault(); const n = a[(a.indexOf(document.activeElement) + d + a.length) % a.length]; n.focus(); n.click(); }; }
  const none = !items.some((t) => t[0] === val); $$("button", bx).forEach((b, i) => { const on = items[i][0] === val; b.setAttribute("aria-checked", on); b.tabIndex = on || (none && !i) ? 0 : -1; });
};
let tellScent = () => {}, stage_ = "now";
function drawStep() {
  const b = $("#body"), a = $("#acts"); $("#steps").replaceChildren(...STEPS.map(([id, n]) => el(`<li><button type="button" data-to="${id}"${id === view ? ' aria-current="step"' : ""}>${n}</button></li>`))); tellScent = () => {};
  const money = () => { if (view === "scent") { a.innerHTML = `<span class="pr"><small>מ־</small>${nis(SIZES[0][2])}</span><button class="go" type="button" data-to="bottle">הלאה: הבקבוק</button>`; return; }
    a.innerHTML = `<span class="pr">${nis(price(cfg) * cfg.n)}</span><div class="step" role="group" aria-label="כמה בקבוקים"><button type="button" data-q="-1" aria-label="פחות">−</button><output>${cfg.n}</output><button type="button" data-q="1" aria-label="עוד">+</button></div><button type="button" class="go" id="add">${editing >= 0 ? "לשמור" : "להוסיף לסל"}</button>`; $$("[data-q]", a).forEach((q) => { q.disabled = cfg.n + +q.dataset.q < 1 || cfg.n + +q.dataset.q > MAX; q.onclick = () => { cfg.n += +q.dataset.q; money(); const f = $(`#acts [data-q="${q.dataset.q}"]`); (f.disabled ? $("#add") : f).focus(); say(`${cfg.n}, ${nis(price(cfg) * cfg.n)}`); }; }); $("#add").onclick = add; };
  const choose = (id, items, key, then, make) => { const bx = $(id), pick = (k) => { const was = cfg[key]; cfg[key] = k; radios(bx, items, k, pick, make); if (was === k) return; then?.(); money(); say(`${of(items, k)[1]}. ${nis(price(cfg) * cfg.n)}`); }; radios(bx, items, cfg[key], pick, make); };
  if (view === "scent") {
    b.innerHTML = `<h2 tabindex="-1"></h2><p class="where"></p><p id="line"></p><button type="button" class="go sec" id="puff">להתיז ולהריח</button><div class="opts" id="when" role="radiogroup" aria-label="איך הריח משתנה עם הזמן"></div>`;
    const pick = (k) => { stage_ = k; fill(); const s = scent(cfg.id), i = WHEN.findIndex((w) => w[0] === k); say(`${WHEN[i][1]}: ${s.notes[i]}`); }, make = (w) => `<button type="button"><span><small>${w[1]}</small><b class="note_"></b></span><i class="lev"></i></button>`, fill = () => { radios($("#when"), WHEN, stage_, pick, make); const s = scent(cfg.id); $$("#when .note_").forEach((n, i) => { n.textContent = s.notes[i]; }); };
    tellScent = () => { const s = scent(cfg.id); $("h2", b).textContent = s.name; $(".where", b).innerHTML = `<b>${s.hour}</b> ${s.room}`; $("#line").textContent = `${s.line}.`; stage_ = "now"; fill(); badge(); }; tellScent(); $("#puff").onclick = spray;
  }
  if (view === "bottle") {
    b.innerHTML = `<h2 tabindex="-1">הבקבוק של "${title(cfg)}"</h2><p class="lab" id="l_size">גודל</p><div class="sizes" id="size" role="radiogroup" aria-labelledby="l_size"></div><p class="lab" id="l_cap">פקק</p><div class="row" id="cap" role="radiogroup" aria-labelledby="l_cap"></div><label>חריטה על הזכוכית, אם רוצים<input id="text" maxlength="${LONG}" autocomplete="off"></label><p class="left">מצורפת דוגמית של 2 מ״ל. מריחים לפני שפותחים, ואם לא אהבתם מחזירים את הבקבוק סגור.</p>`;
    choose("#size", SIZES, "size", null, (s) => `<button type="button"><svg viewBox="0 0 40 56" aria-hidden="true" style="height:${Math.round(56 * s[3])}px"><circle cx="20" cy="9" r="8"/><rect x="4" y="19" width="32" height="36" rx="4"/><path d="M12 48V35a8 8 0 0 1 16 0v13z"/></svg><span>${s[1]}</span><b>${nis(s[2])}</b></button>`);
    choose("#cap", CAPS, "cap", () => { load(`c_${cfg.cap}_`); drawn = ""; wake(); }, (s) => `<button type="button"><i class="sw c_${s[0]}"></i><span>${s[1]}${s[2] ? `<small>עוד ${nis(s[2])}</small>` : "<small>כלול</small>"}</span></button>`);
    const t = $("#text"); t.value = cfg.text; write(); t.oninput = () => { cfg.text = t.value.slice(0, LONG); write(); };
  }
  money();
}
const write = () => { tag.textContent = cfg?.text ?? ""; };
const mini = (c) => el(`<img class="mini" alt="" src="img/card_${c.id}_${c.cap}.webp">`);
const keep = () => { try { localStorage.setItem("sens20", JSON.stringify(cart)); } catch {} };
function add() { const l = { ...cfg, text: cfg.text.trim() }, at = editing; if (at >= 0) cart.splice(at, 1); const twin = cart.find((c) => same(c, l)); if (twin) twin.n = Math.min(MAX, twin.n + l.n); else cart.splice(at >= 0 ? at : cart.length, 0, l); editing = -1; cfg = null; keep(); say(`${title(l)} בסל. סך הכול ${nis(sum())}`); go("bag"); }
const many = () => cart.reduce((a, c) => a + c.n, 0), sum = () => cart.reduce((a, c) => a + c.n * price(c), 0), plural = (n) => (n === 1 ? "בקבוק אחד" : `${n} בקבוקים`);
const badge = () => { const n = many(); $("#bagb").textContent = n ? `הסל, ${nis(sum())}` : "הסל ריק"; $("#bagb").setAttribute("aria-label", n ? `הסל, ${plural(n)}, ${nis(sum())}` : "הסל ריק"); };

/* ---------- the bag ---------- */
const who = { way: "delivery", day: 0, name: "", phone: "", address: "", note: "" };
const DAYS = (() => { const a = [], d = new Date(); while (a.length < 3) { d.setDate(d.getDate() + 1); if (d.getDay() !== 6) a.push(`יום ${["ראשון", "שני", "שלישי", "רביעי", "חמישי", "שישי"][d.getDay()]}, ${d.getDate()}.${d.getMonth() + 1}`); } return a; })(); // the next three days, never on Saturday
function drawBag() {
  const v = $("#v-bag"); if (!cart.length) { v.innerHTML = '<h2 tabindex="-1">הסל עוד ריק</h2><div class="two"><button class="go" type="button" data-to="home">לבחור ניחוח</button></div>'; return; }
  v.innerHTML = '<h2 tabindex="-1">הסל שלכם</h2><div class="cols"><div><div id="items"></div><button class="alt" type="button" data-to="home" style="margin-block-start:10px">לבחור עוד ניחוח</button></div><form novalidate><p class="lab" id="lw">איך מקבלים?</p><div class="row" role="radiogroup" aria-labelledby="lw" id="way"></div><p class="lab" id="ld">באיזה יום?</p><div class="row" role="radiogroup" aria-labelledby="ld" id="day"></div><label>שם<input name="name" autocomplete="name"></label><label>טלפון<input name="phone" type="tel" inputmode="tel" autocomplete="tel" dir="ltr"></label><label id="adr">כתובת למשלוח<input name="address" autocomplete="street-address"></label><label>הערה<textarea name="note" rows="2"></textarea></label><ul class="bill" id="bill"></ul><p class="sum"><span>סך הכול</span><span id="total"></span></p><p class="err" id="err" role="alert"></p><button class="go wide" type="submit">להמשיך לתשלום</button></form></div>';
  const f = $("form", v); for (const n of ["name", "phone", "address", "note"]) { f.elements[n].value = who[n]; f.elements[n].oninput = () => (who[n] = f.elements[n].value); }
  $("#items").replaceChildren(...cart.map((c, i) => { const t = { name: title(c) }, l = el(`<div class="item"><div><h3>${t.name}</h3><p>${line(c)}.</p><p>${c.text ? `חריטה: "${esc(c.text)}". ` : ""}עם דוגמית של 2 מ״ל.</p><div class="links"><button type="button" class="less">${c.n === 1 ? "להוריד" : "פחות"}</button><span class="num">${c.n}</span><button type="button" class="plus">עוד</button><button type="button" class="edit">לשנות</button></div></div><b>${nis(c.n * price(c))}</b></div>`); l.prepend(mini(c));
    const on = (q, a, fn) => { const b = $(q, l); b.setAttribute("aria-label", `${a}: ${t.name}`); b.onclick = fn; }, redo = (q) => { keep(); badge(); drawBag(); ($$(q)[i] || $("#v-bag h2")).focus(); say(cart.length ? `סך הכול ${nis(sum())}` : "הסל ריק"); };
    on(".less", c.n === 1 ? "להוריד מהסל" : "אחד פחות", () => { if (--c.n < 1) cart.splice(i, 1); redo(".less"); }); on(".plus", "עוד אחד", () => { c.n = Math.min(MAX, c.n + 1); redo(".plus"); }); on(".edit", "לשנות", () => { cfg = { ...c }; editing = i; go("bottle"); }); return l; }));
  const bill = () => { radios($("#day"), DAYS.map((d, i) => [i, d]), who.day, (x) => { who.day = x; bill(); }, (t) => `<button type="button">${t[1]}</button>`); const send = who.way === "delivery"; radios($("#way"), [["delivery", "משלוח"], ["pickup", "איסוף מהחנות"]], who.way, (x) => { who.way = x; bill(); }, (t) => `<button type="button">${t[1]}</button>`); $("#adr").hidden = !send; $("#bill").innerHTML = `<li><span>${plural(many())}</span><b>${nis(sum())}</b></li>${send ? `<li><span>משלוח</span><b>${nis(DELIVERY)}</b></li>` : ""}`; $("#total").textContent = nis(sum() + (send ? DELIVERY : 0)); }; bill();
  f.onsubmit = (e) => { e.preventDefault(); const ask = [["name", who.name.trim().length > 1, "חסר שם"], ["phone", /^0\d{8,9}$/.test(who.phone.replace(/[\s-]/g, "")), "מספר הטלפון לא נראה שלם"], ["address", who.way === "pickup" || who.address.trim().length > 4, "חסרה כתובת למשלוח"]], bad = ask.find((m) => !m[1]); for (const [n, ok] of ask) { const q = f.elements[n]; if (ok) { q.removeAttribute("aria-invalid"); q.removeAttribute("aria-describedby"); } else { q.setAttribute("aria-invalid", "true"); q.setAttribute("aria-describedby", "err"); } }
    if (bad) { $("#err").textContent = bad[2]; f.elements[bad[0]].focus(); return; } const total = $("#total").textContent; v.innerHTML = `<h2 tabindex="-1">כאן עוברים לתשלום</h2><p style="margin-block-start:14px">${who.way === "pickup" ? "איסוף מהחנות" : "משלוח"}, ${DAYS[who.day]}, ${plural(many())}.</p><p style="margin-block-start:10px">בחנות אמיתית נפתח עכשיו עמוד התשלום המאובטח של חברת הסליקה, על סך ${total}. זו חנות הדגמה: לא חויבתם, ולא נשלחה הזמנה.</p><button class="go" type="button" id="again" style="margin-block-start:20px">חזרה לסל</button>`; $("#again").onclick = () => { drawBag(); $("#v-bag h2").focus(); }; $("h2", v).focus(); v.scrollTop = 0; };
}

/* ---------- start ---------- */
small = innerWidth <= 820; try { const c = JSON.parse(localStorage.getItem("sens20") || "[]"); if (Array.isArray(c)) cart = c.filter(good).slice(0, 20); } catch {}
SCENTS.forEach((s, k) => { const b = el(`<button type="button" data-k="${s.id}"><b>${s.hour}</b><span>${s.name}</span><small>${s.line}</small></button>`); b.onclick = () => take(k); b.onpointerenter = (e) => { if (e.pointerType === "mouse") { quiet(); to(k); } }; b.onfocus = () => { if (b.matches(":focus-visible")) { quiet(); to(k); } }; $("#names").append(b); });
$("#meet").onclick = () => take(mod(Math.round(goal / 90), 4)); bot.width = Math.round(BOX[2] * (small ? 0.4 : size)); bot.height = Math.round(BOX[3] * (small ? 0.4 : size)); mist.width = 650; mist.height = 550; walls.forEach((w, k) => { w.src = pic(`back${k}`); });
addEventListener("resize", place); calm.addEventListener("change", place); document.body.classList.add("quick"); W = innerWidth; show(VIEWS.includes(location.hash.slice(1)) ? location.hash.slice(1) : "home", false); place(); requestAnimationFrame(() => document.body.classList.remove("quick"));
Promise.all([...walls.map((i) => i.decode().catch(() => 0)), get("f_0000").p, get("c_nut_0000").p]).then(() => { document.body.classList.add("lit"); window.__lit = true; drawn = ""; wake(); load("f_").then(() => { window.__all = true; }); load("c_nut_"); if (!calm.matches) idle(); });
window.__t = { get view() { return view; }, get cart() { return cart; }, get cfg() { return cfg; }, get state() { return { th, goal, room, lid, busy: busy(), drawn, puffs, drops: drops.length, editing, cam }; }, still: () => !!cam && !busy() && target().every((v, i) => Math.abs(v - cam[i]) < 1), sum, price };
