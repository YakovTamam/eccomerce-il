import { DELIVERY, GIFT, MAX, TOYS, cleanName, fresh, good, price, toy } from "./shop.js";
import G from "./geo.json";
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), el = (h) => { const t = document.createElement("template"); t.innerHTML = h.trim(); return t.content.firstChild; };
const nis = (n) => `${n.toLocaleString("he-IL")} ₪`, calm = matchMedia("(prefers-reduced-motion: reduce)"), esc = (s) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`), wait = (ms) => new Promise((r) => setTimeout(r, ms));
let small = false; const pic = (n, d = "") => `img/${d}${small ? "s_" : ""}${n}.webp`;
const PW = 2880, PH = 1800, OPEN = 28, ALL = 48, FPS = 14;

/* ---------- state ---------- */
let W = 0, H = 0, stackd = false, view = "", cfg = null, editing = -1, cart = [], cam = null, raf = 0, last = 0;
const VIEWS = ["home", "color", "name", "wrap", "bag"], STEPS = [["color", "צבע"], ["name", "שם"], ["wrap", "אריזה"]], isStep = (v) => STEPS.some((s) => s[0] === v), say = (t) => { $("#say").textContent = ""; setTimeout(() => { $("#say").textContent = t; }, 60); };

/* ---------- words on a box: four corners of its front -> a matrix ---------- */
const QW = 400, QH = 200;
function onto([[x0, y0], [x1, y1], [x2, y2], [x3, y3]], w = QW, h = QH) { // 0 top left, 1 top right, 2 bottom right, 3 bottom left
  const dx1 = x1 - x2, dx2 = x3 - x2, dx3 = x0 - x1 + x2 - x3, dy1 = y1 - y2, dy2 = y3 - y2, dy3 = y0 - y1 + y2 - y3, k = dx1 * dy2 - dx2 * dy1, g = (dx3 * dy2 - dx2 * dy3) / k, q = (dx1 * dy3 - dx3 * dy1) / k;
  return `matrix3d(${[(x1 - x0 + g * x1) / w, (y1 - y0 + g * y1) / w, 0, g / w, (x3 - x0 + q * x3) / h, (y3 - y0 + q * y3) / h, 0, q / h, 0, 0, 1, 0, x0, y0, 0, 1].join()})`;
}

/* ---------- the room: five open boxes, and who looks out of them ---------- */
const room = $("#room"), peeps = {}; let nobody = 0;
for (const t of TOYS) {
  const g = G.home[t.id], [x0, y0, x1, y1] = [g.box[0], ["bear", "whale"].includes(t.id) ? g.box[1] + 90 : g.box[1], g.box[2], g.f[0][1] + 40], p = el(`<div class="peep" style="left:${x0}px;top:${y0}px;width:${x1 - x0}px;height:${y1 - y0}px"><img alt="" style="position:absolute;width:${PW}px;height:${PH}px;left:${-x0}px;top:${-y0}px"></div>`), n = el(`<div class="onbox" aria-hidden="true">${t.box}</div>`), d = el(`<button type="button" class="door" data-k="${t.id}" aria-label="לפתוח את הקופסה: ${t.name}, ${nis(t.price)}" style="left:${g.f[0][0] - 20}px;top:${g.f[0][1] - 190}px;width:${g.f[1][0] - g.f[0][0] + 40}px;height:${g.f[2][1] - g.f[0][1] + 200}px"></button>`);
  n.style.transform = onto(g.f.map(([x, y]) => [x, y])); room.append(p, n, d); peeps[t.id] = p; const c = el(`<button type="button" data-k="${t.id}">${t.box}</button>`); $("#names").append(c);
  for (const b of [d, c]) { b.onclick = () => wakeUp(t.id); b.onpointerenter = b.onfocus = () => { nobody = 99; peek(t.id); load(t.id, 0); }; b.onpointerleave = b.onblur = () => peek(null); }
}
const peek = (id) => { for (const k in peeps) peeps[k].classList.toggle("on", k === id); };
async function idle() { const o = ["bear", "rabbit", "whale", "elephant", "robot"]; while (nobody < 5) { await wait(1900); if (nobody < 5 && view === "home") peek(o[nobody]); await wait(1300); if (nobody < 5) peek(null); nobody++; } } // each of them looks out once, and then it is quiet

/* ---------- the film: 28 frames to wake up, 20 of the trick ---------- */
const film = $("#film"), ctx = film.getContext("2d"), given = $("#given"), playb = $("#play"), [SX0, SY0, SX1, SY1] = G.stage; Object.assign(film.style, { left: `${SX0}px`, top: `${SY0}px`, width: `${SX1 - SX0}px`, height: `${SY1 - SY0}px` }); given.style.transform = onto(G.front);
let reel = { key: "", ready: null }, cur = 0, pose = "", run = 0, shown = "", moving = false;
function load(id, c) { // one file holds all the pictures of a toy in one colour: how many, how long each one is, and then the pictures
  const key = `${id}_${c}`; if (reel.key === key) return reel.ready; for (const q of reel.got?.values() || []) q.then((b) => b?.close(), () => 0); const r = (reel = { key, all: [], got: new Map() });
  r.ready = fetch(`img/${small ? "s_" : ""}${key}.bin`).then((x) => (x.ok ? x.arrayBuffer() : Promise.reject(x.status))).then((b) => { const d = new DataView(b), n = d.getUint32(0, true); let at = 4 + n * 4; for (let k = 0; k < n; k++) { const len = d.getUint32(4 + k * 4, true); r.all.push(new Blob([new Uint8Array(b, at, len)], { type: "image/webp" })); at += len; } return r; }); r.ready.catch(() => { if (reel === r) reel = { key: "", ready: null }; }); return r.ready;
}
const get = (r, i) => { if (!r.got.has(i)) r.got.set(i, createImageBitmap(r.all[i === "gift" ? ALL : i]).catch(() => null)); return r.got.get(i); };
async function paint(i, r, me) { const im = await get(r, i); if (!im || me !== run) return; if (film.width !== im.width) { film.width = im.width; film.height = im.height; } ctx.drawImage(im, 0, 0); cur = i; shown = `${r.key}_${i}`; for (const [k, q] of r.got) if (r.got.size > 12 && k !== i) { const far = (k - i + ALL) % ALL; if (!(far < 9)) { r.got.delete(k); q.then((b) => b?.close()); } } tell(); }
const tell = () => { given.textContent = cfg?.name || ""; given.style.fontSize = `${Math.min(92, 520 / Math.max(3, (cfg?.name || "").length))}px`; given.style.opacity = cur === 0 || cur === "gift" || cur > 8 ? 1 : 0; };
async function frames(r, list, me, fps = FPS) { let t = performance.now(), at = 0; for (const i of list) { if (me !== run) return false; for (const k of list.slice(at, at + 6)) get(r, k); at++; await paint(i, r, me); t = Math.max(t + 1000 / fps, performance.now() - 40); await wait(Math.max(0, t - performance.now())); } return me === run; }
const seq = (a, b) => Array.from({ length: Math.abs(b - a) + 1 }, (_, i) => a + Math.sign(b - a) * i), TRICK = seq(OPEN, ALL - 1);
async function follow(late = 0) { // the box does what the page says: open and playing, or closed and tied
  const me = ++run, inside = view === "wrap" || view === "bag", r = await load(cfg.id, cfg.color).catch(() => null); if (me !== run) return; if (!r) { moving = false; return say("התמונות לא נטענו. אפשר לבחור שוב"); } moving = true; if (late) { await paint(0, r, me); await wait(late); } if (me !== run) return; let good_ = true;
  if (inside) { const shut = pose === "in"; pose = ""; if (!shut && !calm.matches) good_ = await frames(r, [...seq(OPEN, 7).filter((i) => i % 4 !== 3), 0], me, 20); if (!good_) return; pose = "in"; await paint(cfg.gift ? "gift" : 0, r, me); if (me !== run) return; }
  else if (calm.matches) { pose = "out"; await paint(OPEN, r, me); }
  else { if (pose !== "out") { good_ = await frames(r, seq(pose === "in" && !late ? 6 : 0, OPEN - 1), me); if (!good_) return; pose = "out"; } good_ = await frames(r, [...TRICK, ...TRICK, ...TRICK, OPEN], me); if (!good_) return; }
  moving = false;
}
playb.onclick = () => { if (pose === "out") follow(); else if (view === "wrap") go("name"); }; film.setAttribute("aria-label", "");

/* ---------- where the camera stands ---------- */
function target() {
  const home = view === "home" || !view; if (stackd) { const hh = $("#stage").clientHeight, [x0, x1, y0, y1] = home ? [90, 1650, 150, 1450] : [0, 1590, 330, 1520], s = Math.max(Math.min(W / (x1 - x0), hh / (y1 - y0)), W / PW, hh / PH); return [s, clamp(W / 2 - ((x0 + x1) / 2) * s, W - PW * s, 0), clamp(hh / 2 - ((y0 + y1) / 2) * s, hh - PH * s, 0)]; }
  if (W / H < 1.5) { const s = W / PW; return [s, 0, 0]; } const c = Math.max(W / PW, H / PH), s = Math.max(c, Math.min(c * 1.06, (W * 0.565) / (home ? 1640 : 1560))); return [s, 0, clamp(H / 2 - (home ? 850 : 930) * s, H - PH * s, 0)];
}
const scene = $("#w"), wake = () => { raf ||= requestAnimationFrame(tick); };
function tick(t) { raf = 0; const dt = Math.min(0.05, (t - last) / 1000 || 0), q = target(); last = t; cam = cam ? cam.map((v, i) => (calm.matches || Math.abs(q[i] - v) < (i ? 0.1 : 0.0002) ? q[i] : v + (q[i] - v) * (1 - Math.exp(-dt * 5)))) : q; scene.style.transform = `translate(${cam[1]}px,${cam[2]}px) scale(${cam[0]})`; if (q.some((v, i) => v !== cam[i])) wake(); }
function place() { W = innerWidth; H = innerHeight; stackd = W <= 820 || W / H < 1.2; document.body.classList.toggle("stack", stackd); document.body.classList.toggle("low", !stackd && W / H < 1.5); document.documentElement.style.setProperty("--top", Math.round(H * (H < 620 ? 0.36 : 0.40)) + "px"); cam = null; wake(); }

/* ---------- pages ---------- */
function wakeUp(id) { cfg = fresh(id); editing = -1; nobody = 99; go("color"); }
function enter(id) { // the room comes closer to one box, and there it stands
  const f = G.home[id].f, s = (G.front[1][0] - G.front[0][0]) / 0.71 / (f[1][0] - f[0][0]); room.style.transform = `translate(${G.front[3][0] - f[3][0] * s}px,${G.front[3][1] - f[3][1] * s}px) scale(${s})`; document.body.dataset.in = "stage"; pose = ""; film.width = film.width; shown = ""; cur = 1; given.style.opacity = 0;
}
const leave = () => { run++; moving = false; pose = ""; peek(null); room.style.transform = ""; document.body.dataset.in = "room"; };
function show(v, focus = true) {
  if (!VIEWS.includes(v)) v = "home"; if (isStep(v) && !cfg) v = "home"; if (location.hash && location.hash !== "#" + v) history.replaceState(null, "", "#" + v); const was = view; view = v; document.body.dataset.v = v; if (v === "home") editing = -1; const id = isStep(v) ? "step" : v; $$(".v").forEach((s) => s.classList.toggle("on", s.id === "v-" + id));
  if (v === "home") leave(); if (isStep(v)) { drawStep(); const came = document.body.dataset.in === "room"; if (came) enter(cfg.id); if (came || (pose === "out") === (v === "wrap") || moving) follow(came ? (calm.matches ? 0 : 950) : 0); film.setAttribute("aria-label", v === "wrap" ? `קופסה סגורה${cfg.gift ? " עם סרט" : ""}` : `${toy(cfg.id).name} יצא מהקופסה`); playb.setAttribute("aria-label", v === "wrap" ? "לפתוח שוב את הקופסה" : "לראות שוב את התרגיל"); }
  if (v === "bag") { run++; moving = false; if (pose !== "out") pose = pose && "in"; drawBag(); } $("#stage").inert = v === "bag"; badge(); const n = $(".v.on"); n.scrollTop = 0; if (focus && was) $("h1,h2", n)?.focus({ preventScroll: true }); wake();
}
const go = (v) => { if (location.hash === "#" + v) show(v); else location.hash = v; }; addEventListener("hashchange", () => show(location.hash.slice(1) || "home"));
document.addEventListener("click", (e) => { const b = e.target.closest("[data-to]"); if (b) go(b.dataset.to); });
const radios = (bx, items, val, pick, make) => { // one tab stop, arrows move
  if (bx.childElementCount !== items.length) { bx.replaceChildren(...items.map((it) => { const b = el(make(it)); b.setAttribute("role", "radio"); b.onclick = () => pick(it[0]); return b; })); bx.onkeydown = (e) => { const d = { ArrowLeft: 1, ArrowDown: 1, ArrowRight: -1, ArrowUp: -1 }[e.key], a = $$("button", bx); if (!d) return; e.preventDefault(); const n = a[(a.indexOf(document.activeElement) + d + a.length) % a.length]; n.focus(); n.click(); }; }
  $$("button", bx).forEach((b, i) => { const on = items[i][0] === val; b.setAttribute("aria-checked", on); b.tabIndex = on ? 0 : -1; });
};
function drawStep() {
  const t = toy(cfg.id), b = $("#body"), a = $("#acts"); $("#steps").replaceChildren(...STEPS.map(([id, n]) => el(`<li><button type="button" data-to="${id}"${id === view ? ' aria-current="step"' : ""}>${n}</button></li>`))); const next = (to, s) => { a.innerHTML = `<span class="pr">${nis(price({ ...cfg, gift: false }))}</span><button class="go" type="button" data-to="${to}">${s}</button>`; };
  if (view === "color") {
    b.innerHTML = `<h2 tabindex="-1">${t.name}</h2><p>${t.line}</p><p class="lab" id="lc">באיזה צבע?</p><div class="cols3" role="radiogroup" aria-labelledby="lc"></div><p class="facts">עץ צבוע, גובה ${t.size}. מגיל 3.</p><button type="button" class="alt" data-to="home">להעיר מישהו אחר</button>`;
    const pick = (c) => { cfg.color = c; radios($(".cols3"), t.colors.map((x, i) => [i, ...x]), c, pick); if (pose === "out") follow(); else follow(1); say(t.colors[c][0]); }; radios($(".cols3"), t.colors.map((x, i) => [i, ...x]), cfg.color, pick, (x) => `<button type="button"><i style="background:${x[2]}"></i><span>${x[1]}</span></button>`); next("name", "הלאה: שם");
  }
  if (view === "name") {
    b.innerHTML = `<h2 tabindex="-1">של מי הצעצוע?</h2><p>השם נכתב על הקופסה, בלי תוספת מחיר. אפשר גם להשאיר ריק.</p><label>שם על הקופסה<input id="nm" maxlength="10" autocomplete="off" spellcheck="false"></label>`; const i = $("#nm"); i.value = cfg.name; i.oninput = () => { const c = cleanName(i.value); if (c !== i.value) i.value = c; cfg.name = c; tell(); }; i.onchange = () => { cfg.name = i.value = cfg.name.trim(); tell(); }; i.onkeydown = (e) => { if (e.key === "Enter") { e.preventDefault(); i.onchange(); go("wrap"); } }; next("wrap", "הלאה: אריזה");
  }
  if (view === "wrap") {
    b.innerHTML = `<h2 tabindex="-1">חוזרים לקופסה</h2><p>${t.name}, ${t.colors[cfg.color][0]}${cfg.name.trim() ? `, על שם ${esc(cfg.name.trim())}` : ""}.</p><div class="opts" role="radiogroup" aria-label="איך לארוז"></div><label id="crd">ברכה לכרטיס<textarea id="card" rows="2" maxlength="120"></textarea></label>`;
    const pack = (g) => { cfg.gift = g; radios($(".opts"), KINDS, g, pack); $("#crd").hidden = !g; money(); follow(); say(g ? "עם סרט וכרטיס" : "בלי סרט"); }, KINDS = [[true, "מתנה", `סרט אדום וכרטיס ברכה, ${nis(GIFT)}`], [false, "בלי עטיפה", "הקופסה סגורה, בלי סרט"]], money = () => { a.innerHTML = `<span class="pr">${nis(price(cfg) * cfg.n)}</span><div class="step" role="group" aria-label="כמה"><button type="button" data-q="-1" aria-label="פחות">−</button><output>${cfg.n}</output><button type="button" data-q="1" aria-label="עוד">+</button></div><button type="button" class="go" id="add">${editing >= 0 ? "לשמור" : "להוסיף לסל"}</button>`; $$("[data-q]", a).forEach((q) => { q.disabled = cfg.n + +q.dataset.q < 1 || cfg.n + +q.dataset.q > MAX; q.onclick = () => { cfg.n += +q.dataset.q; money(); const f = $(`#acts [data-q="${q.dataset.q}"]`); (f.disabled ? $("#add") : f).focus(); say(`${cfg.n}, ${nis(price(cfg) * cfg.n)}`); }; }); $("#add").onclick = add; };
    radios($(".opts"), KINDS, cfg.gift, pack, (s) => `<button type="button">${s[1]}<small>${s[2]}</small></button>`); $("#crd").hidden = !cfg.gift; $("#card").value = cfg.card; $("#card").oninput = () => { cfg.card = $("#card").value; }; money();
  }
}
const keep = () => { try { localStorage.setItem("tzatz", JSON.stringify(cart)); } catch {} }, key = (c) => JSON.stringify([c.id, c.color, c.name, c.gift, c.gift ? c.card : ""]);
function add() { const l = { ...cfg, name: cfg.name.trim(), card: cfg.gift ? cfg.card.trim() : "" }, at = editing; if (at >= 0) cart.splice(at, 1); const twin = cart.find((c) => key(c) === key(l)); if (twin) twin.n = Math.min(MAX, twin.n + l.n); else cart.splice(at >= 0 ? at : cart.length, 0, l); editing = -1; cfg = null; keep(); say(`${toy(l.id).name} בסל. סך הכול ${nis(sum())}`); go("bag"); }
const many = () => cart.reduce((a, c) => a + c.n, 0), sum = () => cart.reduce((a, c) => a + c.n * price(c), 0), plural = (n) => (n === 1 ? "צעצוע אחד" : `${n} צעצועים`);
const badge = () => { const n = many(); $("#bagb").textContent = n ? `הסל, ${nis(sum())}` : "הסל ריק"; $("#bagb").setAttribute("aria-label", n ? `הסל, ${plural(n)}, ${nis(sum())}` : "הסל ריק"); };

/* ---------- the bag ---------- */
const who = { way: "delivery", name: "", phone: "", address: "", note: "" };
function drawBag() {
  const v = $("#v-bag"); if (!cart.length) { v.innerHTML = '<h2 tabindex="-1">הסל עוד ריק</h2><div class="two"><button class="go" type="button" data-to="home">להעיר צעצוע</button></div>'; return; }
  v.innerHTML = '<h2 tabindex="-1">הסל שלכם</h2><div class="cols"><div><div id="items"></div><button class="alt" type="button" data-to="home" style="margin-block-start:10px">להעיר עוד צעצוע</button></div><form novalidate><p class="lab" id="lw">איך מקבלים?</p><div class="row" role="radiogroup" aria-labelledby="lw" id="way"></div><label>שם<input name="name" autocomplete="name"></label><label>טלפון<input name="phone" type="tel" inputmode="tel" autocomplete="tel" dir="ltr"></label><label id="adr">כתובת למשלוח<input name="address" autocomplete="street-address"></label><label>הערה<textarea name="note" rows="2"></textarea></label><ul class="bill" id="bill"></ul><p class="sum"><span>סך הכול</span><span id="total"></span></p><p class="err" id="err" role="alert"></p><button class="go wide" type="submit">להמשיך לתשלום</button></form></div>';
  const f = $("form", v); for (const n of ["name", "phone", "address", "note"]) { f.elements[n].value = who[n]; f.elements[n].oninput = () => (who[n] = f.elements[n].value); }
  $("#items").replaceChildren(...cart.map((c, i) => { const t = toy(c.id), l = el(`<div class="item"><img src="img/c_${c.id}_${c.color}.webp" alt=""><div><h3>${t.name}</h3><p>${t.colors[c.color][0]}${c.name ? `, על הקופסה: ${esc(c.name)}` : ""}</p><p>${c.gift ? `עטיפת מתנה${c.card ? `: ״${esc(c.card)}״` : ""}` : "בלי עטיפה"}</p><div class="links"><button type="button" class="less">${c.n === 1 ? "להוריד" : "פחות"}</button><span class="num">${c.n}</span><button type="button" class="plus">עוד</button><button type="button" class="edit">לשנות</button></div></div><b>${nis(c.n * price(c))}</b></div>`);
    const on = (q, a, fn) => { const b = $(q, l); b.setAttribute("aria-label", `${a}: ${t.name}`); b.onclick = fn; }, redo = (q) => { keep(); badge(); drawBag(); ($$(q)[i] || $("#v-bag h2")).focus(); say(cart.length ? `סך הכול ${nis(sum())}` : "הסל ריק"); };
    on(".less", c.n === 1 ? "להוריד מהסל" : "אחד פחות", () => { if (--c.n < 1) cart.splice(i, 1); redo(".less"); }); on(".plus", "עוד אחד", () => { c.n = Math.min(MAX, c.n + 1); redo(".plus"); }); on(".edit", "לשנות", () => { leave(); cfg = { ...c }; editing = i; go("color"); }); return l; }));
  const bill = () => { const send = who.way === "delivery"; radios($("#way"), [["delivery", "שליח עד הבית"], ["pickup", "איסוף מהחנות"]], who.way, (x) => { who.way = x; bill(); }, (t) => `<button type="button">${t[1]}</button>`); $("#adr").hidden = !send; $("#bill").innerHTML = `<li><span>${plural(many())}</span><b>${nis(sum())}</b></li>${send ? `<li><span>שליח</span><b>${nis(DELIVERY)}</b></li>` : ""}`; $("#total").textContent = nis(sum() + (send ? DELIVERY : 0)); }; bill();
  f.onsubmit = (e) => { e.preventDefault(); const ask = [["name", who.name.trim().length > 1, "חסר שם"], ["phone", /^0\d{8,9}$/.test(who.phone.replace(/[\s-]/g, "")), "מספר הטלפון לא נראה שלם"], ["address", who.way === "pickup" || who.address.trim().length > 4, "חסרה כתובת למשלוח"]], bad = ask.find((m) => !m[1]); for (const [n, ok] of ask) { const q = f.elements[n]; if (ok) { q.removeAttribute("aria-invalid"); q.removeAttribute("aria-describedby"); } else { q.setAttribute("aria-invalid", "true"); q.setAttribute("aria-describedby", "err"); } }
    if (bad) { $("#err").textContent = bad[2]; f.elements[bad[0]].focus(); return; } const total = $("#total").textContent; v.innerHTML = `<h2 tabindex="-1">כאן עוברים לתשלום</h2><p style="margin-block-start:14px">${who.way === "pickup" ? "איסוף מהחנות" : "שליח עד הבית"}, ${plural(many())}.</p><p style="margin-block-start:10px">בחנות אמיתית נפתח עכשיו עמוד התשלום המאובטח של חברת הסליקה, על סך ${total}. זו חנות הדגמה: לא חויבתם, ולא נשלחה הזמנה.</p><button class="go" type="button" id="again" style="margin-block-start:20px">חזרה לסל</button>`; $("#again").onclick = () => { drawBag(); $("#v-bag h2").focus(); }; $("h2", v).focus(); v.scrollTop = 0; };
}

/* ---------- start ---------- */
small = innerWidth <= 820; try { const c = JSON.parse(localStorage.getItem("tzatz") || "[]"); if (Array.isArray(c)) cart = c.filter(good).slice(0, 20); } catch {}
Object.assign(playb.style, { left: `${G.front[1][0] + 330}px`, top: "700px", width: "560px", height: "720px" }); $("#rooms").src = pic("low"); $$(".peep img").forEach((i) => (i.src = pic("up"))); $("#floor").src = pic("stage");
addEventListener("resize", place); calm.addEventListener("change", place); document.body.classList.add("quick"); W = innerWidth; show(VIEWS.includes(location.hash.slice(1)) ? location.hash.slice(1) : "home", false); place(); requestAnimationFrame(() => document.body.classList.remove("quick"));
Promise.all([$("#rooms"), $(".peep img"), $("#floor")].map((i) => i.decode().catch(() => 0))).then(() => { document.body.classList.add("lit"); window.__lit = true; if (!calm.matches) idle(); });
window.__t = { get view() { return view; }, get cart() { return cart; }, get cfg() { return cfg; }, get state() { return { cur, pose, moving, editing, cam, shown }; }, peek: () => TOYS.map((t) => t.id).find((k) => peeps[k].classList.contains("on")), still: () => !!cam && target().every((v, i) => Math.abs(v - cam[i]) < 1), sum, price };
