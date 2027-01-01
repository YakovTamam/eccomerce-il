import { BAGS, THINGS, COLOURS, DELIVERY, MAX, bag, thing, colour, nis, good, list, pack, smallest, days } from "./menu.js"; import data from "./data.json";
const $ = (q, e = document) => e.querySelector(q), $$ = (q, e = document) => [...e.querySelectorAll(q)], el = (h) => { const t = document.createElement("template"); t.innerHTML = h.trim(); return t.content.firstChild; };
const calm = matchMedia("(prefers-reduced-motion:reduce)"), VIEWS = ["home", "pack", "all", "bag", "cart"], KEY = "kis-cart";
let cart = []; try { cart = (JSON.parse(localStorage.getItem(KEY)) || []).filter(good); } catch { /* storage may be closed */ }
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(cart)); } catch { /* the cart then lives only on this page */ } };
const say = (t) => { $("#say").textContent = ""; setTimeout(() => ($("#say").textContent = t), 60); }, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = (u) => u * u * (3 - 2 * u);

/* ---------- pictures ---------- */
const cache = new Map(), src = (n) => (window.__SRC ? window.__SRC(n + ".webp") : `img/${n}.webp`);
function pic(n) { let p = cache.get(n); if (!p) { p = new Image(); p.decoding = "async"; p.src = src(n); p.onload = () => { p.ok = true; wake(); }; p.onerror = () => { if (!p.again) { p.again = 1; setTimeout(() => (p.src = src(n) + "?2"), 800); } else p.bad = true; }; cache.set(n, p); } return p; }

/* ---------- the stage ----------
   The bag was photographed by a camera without perspective, so one centimetre is the same length everywhere in the picture
   and every thing can be put at its true place in the bag just by moving its picture. */
const PX = 800, LAST = 11, SPAN = { side: [5.1, 1.75], tote: [6.1, 1.95], pack: [7.7, 2.75], mini: [4.0, 1.15] }, Y = (24 * Math.PI) / 180, E = (35 * Math.PI) / 180, R = [Math.cos(Y), Math.sin(Y), 0], UP = [-Math.sin(Y) * Math.sin(E), Math.cos(Y) * Math.sin(E), Math.cos(E)];
const cv = $("#cv"), cx = cv.getContext("2d"), old = $("#old"), ox = old.getContext("2d");
let W = 0, H = 0, D = 1, raf = 0, last = 0, dirty = true, view = "", kind = "side", hue = "cognac", items = [], auto = true, lidOpen = false, open = 0, seeIn = 0, inside = 0, slide = 1, count = 1, editing = -1, fresh = true, show0 = 0;
const put = new Map(); // thing -> where it is now, where it goes, how far it has dropped
const wake = () => { dirty = true; raf ||= requestAnimationFrame(tick); }, wantOpen = () => (view === "pack" || view === "all" ? true : view === "home" ? homeOpen : lidOpen), stacked = () => W <= 820 || W / H < 1.1;
let homeOpen = true;
const frameOf = () => Math.round(open * LAST), ready = (k, h) => (wantOpen() || open > 0.97 ? ["back", "front"] : ["0"]).every((f) => pic(`${k}_${h}_${f}`).ok);
function preload() { for (let i = 0; i < LAST; i++) pic(`${kind}_${hue}_${i}`); for (const f of ["back", "front"]) pic(`${kind}_${hue}_${f}`); for (const i of [0, 1]) { pic(`${kind}_shadow${i}`); pic(`rs_${kind}_${i}`); } }
function seat(now = false) { // give every thing its place in this bag
  const r = pack(items, kind), at = new Map(r.at.map((q) => [q.id, q])); let wait = 0;
  for (const [id, p] of put) if (!at.has(id)) p.gone = true;
  for (const [id, q] of at) { const p = put.get(id), to = { pic: q.pic, x: q.x / 10, y: q.y / 10, z: q.z / 10 + 0.04 }; if (p && !p.gone && p.pic === q.pic && !now) Object.assign(p, { to }); else put.set(id, { ...to, to, u: calm.matches ? 1 : 0, wait: calm.matches ? 0 : (wait++) * 0.11, pic: q.pic }); }
  for (const q of at.values()) pic("i_" + q.pic); wake(); return r;
}
function geo() { const s = Math.min(W0() * 1.06, H0() * (stacked() ? 0.98 : 0.8)) * D; return { s, x: (cv.width - s) / 2, y: (cv.height - s) * (stacked() ? 0.55 : 0.5) }; }
const W0 = () => cv.width / D, H0 = () => cv.height / D;
const spot = (g, k, p) => { const K = g.s / SPAN[k][0], z = p[2] - SPAN[k][1]; return [g.x + g.s / 2 + (R[0] * p[0] + R[1] * p[1]) * K, g.y + g.s / 2 - (UP[0] * p[0] + UP[1] * p[1] + UP[2] * z) * K, K]; };
function drawThing(c, g, p, a) { const d = data[p.pic], im = pic("i_" + p.pic); if (!im.ok || !d) return; const fall = p.gone ? 0.9 * (1 - p.u) : p.u < 1 ? (1 - p.u) ** 2 * 2.6 : 0, [x, y, K] = spot(g, kind, [p.x, p.y, p.z + d.cz + fall]), q = K / d.k; c.globalAlpha = a * clamp(p.u * 4); c.drawImage(im, x + d.x * q, y + d.y * q, d.w * q, d.h * q); }
// The hall behind was photographed by the same camera, 26 units wide. It is pinned to the spot where the bag stands.
const room = $("#room img"); const suns = $$("#room .sh"); let zoom = 0, spotY = 0;
function drawRoom(dt) {
  if (!cv.width) return false; const r = cv.getBoundingClientRect(), g = geo(), K = g.s / D / SPAN[kind][0], px = r.left + (g.x + g.s / 2) / D, py = r.top + (g.y + g.s / 2) / D + UP[2] * SPAN[kind][1] * K, low = UP[2] * 1.75; // the spot, on the page
  const cover = Math.max(px / 10, (W - px) / 10, py / (7 + low), (H - py) / (7 - low)), to = Math.max(cover, Math.min(K, 112)), y0 = spotY || py; const e = calm.matches || !zoom ? 1 : 1 - Math.exp(-dt * 5); zoom += (to - zoom) * e; spotY = y0 + (py - y0) * e; zoom = Math.max(zoom, cover); const busy = Math.abs(to - zoom) > 0.05 || Math.abs(py - spotY) > 0.3; if (!busy) { zoom = to; spotY = py; }
  room.style.transform = `translate(${px - 10 * zoom}px,${spotY - (7 + low) * zoom}px) scale(${zoom / 100})`; [0, 1].forEach((i) => { const q = pic(`rs_${kind}_${i}`), s = suns[i]; if (q.ok && s.dataset.k !== kind) { s.src = q.src; s.dataset.k = kind; } s.style.transform = `translate(${px - 10 * K}px,${py - (7 + low) * K}px) scale(${K / 100})`; s.style.opacity = q.ok && s.dataset.k === kind ? (i ? open : 1 - open) * clamp(slide * 3 - 2) : 0; }); // the bag's own shadow in the sun
  return busy;
}

function draw() {
  const c = cx, g = geo(), n = `${kind}_${hue}_`, f = frameOf(); if (f >= LAST ? !(pic(n + "back").ok && pic(n + "front").ok) : !pic(n + f).ok) { if (!(pic(n + "0").ok || pic(n + "back").ok)) return false; }
  c.clearRect(0, 0, cv.width, cv.height); const dx = slide < 1 ? (1 - ease(slide)) * cv.width * 0.5 : 0; g.x += dx; c.globalAlpha = clamp(slide * 1.6); const sh = (i, a) => { const s = pic(`${kind}_shadow${i}`); if (s.ok && a > 0) { c.globalAlpha = a * clamp(slide * 1.6); c.drawImage(s, g.x, g.y, g.s, g.s); } }; sh(0, 1 - open); sh(1, open); const A = clamp(slide * 1.6); c.globalAlpha = A;
  const layer = (k, a = 1) => { const i = pic(n + k); if (i.ok) { c.globalAlpha = a * A; c.drawImage(i, g.x, g.y, g.s, g.s); } return i.ok; };
  if (f >= LAST) layer("back"); else if (!layer(String(f))) layer(pic(n + "0").ok ? "0" : "back");
  if (inside > 0 && f > 4 && put.size) { for (const p of [...put.values()].sort((a, b) => b.y - a.y || a.z - b.z)) drawThing(c, g, p, inside * A); if (f < LAST) layer("front", inside); }
  if (f >= LAST) layer("front", 1 - 0.64 * seeIn); c.globalAlpha = 1; return true;
}
const snap = () => { if (calm.matches || !cv.width || fresh) return; old.width = cv.width; old.height = cv.height; ox.drawImage(cv, 0, 0); old.getAnimations().forEach((a) => a.cancel()); old.animate([{ transform: "none", opacity: 1 }, { transform: "translateX(-45%)", opacity: 0 }], { duration: 420, easing: "ease-in", fill: "forwards" }); };
function turnTo(k, h = hue) { if (k === kind && h === hue) return; const other = k !== kind; if (other) { snap(); slide = calm.matches ? 1 : 0; put.clear(); } kind = k; hue = h; preload(); if (other) { if (wantOpen() && !calm.matches) open = 0; seat(true); } wake(); }
const near = (a, b, s, dt) => (Math.abs(b - a) < 0.002 ? b : calm.matches ? b : a + clamp(b - a, -s * dt, s * dt));
function tick(now) {
  raf = 0; const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now; let more = false; const step = (v, to, s) => { const n = near(v, to, s, dt); if (n !== to) more = true; return n; };
  if (view && view !== "cart") {
    if (view === "home" && !calm.matches) { demo(dt); more = true; }
    const w = wantOpen() ? 1 : 0, can = ready(kind, hue); if (can) { fresh = false; if (slide < 1) slide = step(slide, 1, 2.4); if (w || kind !== "tote" || inside === 0) open = step(open, w, 1.55); }
    inside = step(inside, (kind === "tote" ? open === 1 : open > 0.6) && (w || (kind !== "tote" && open > 0.72)) ? 1 : 0, 6); seeIn = step(seeIn, w && open === 1 && put.size && view !== "all" ? 1 : 0, 2.2);
    for (const [id, p] of put) { const t = p.to, e = calm.matches ? 1 : 1 - Math.exp(-dt * 9); for (const a of ["x", "y", "z"]) { if (Math.abs(t[a] - p[a]) > 0.002) { p[a] += (t[a] - p[a]) * e; more = true; } else p[a] = t[a]; } if (p.gone) { p.u = calm.matches ? 0 : Math.max(0, p.u - dt * 4); more = true; if (!p.u) put.delete(id); } else if (p.u < 1 && inside > 0.5) { if (p.wait > 0) p.wait -= dt; else p.u = Math.min(1, p.u + dt * 2.1); more = true; } else if (p.u < 1) more = true; }
  }
  if (view !== "cart" && !window.__norender && drawRoom(dt)) more = true;
  if ((dirty || more) && !window.__norender && view !== "cart") draw(); dirty = !!window.__norender; if ((more || dirty) && !document.hidden) raf ||= requestAnimationFrame(tick);
}
document.addEventListener("visibilitychange", () => { last = performance.now(); wake(); });
const TOUR = [["side", ["phone", "wallet", "keys", "pouch", "glasses"]], ["pack", ["laptop", "book", "bottle", "phone", "keys"]], ["mini", ["phone", "wallet", "keys"]]]; let clock = 0, leg = 0;
function demo(dt) { // on the first page a bag packs itself, shuts, and the next one comes
  clock += dt; const [, a] = TOUR[leg]; if (clock < 6.6) { const n = clamp(Math.floor((clock - 1.1) / 0.62) + 1, 0, a.length); if (n > items.length) { items = a.slice(0, n); seat(); } homeOpen = clock < 5.6; } else if (clock > 7.6) { clock = 0; leg = (leg + 1) % TOUR.length; items = []; homeOpen = true; turnTo(TOUR[leg][0], ["cognac", "wine", "black"][leg]); }
}
function place() { zoom = W === innerWidth ? zoom : 0; W = innerWidth; H = innerHeight; D = Math.min(2, devicePixelRatio || 1); document.body.classList.toggle("stack", stacked()); document.documentElement.style.setProperty("--top", Math.round(H * (H < 620 ? 0.34 : view === "pack" ? 0.33 : 0.42)) + "px"); const b = $("#stage").getBoundingClientRect(), w = Math.round(b.width * D), h = Math.round(b.height * D); if (w && (cv.width !== w || cv.height !== h)) { cv.width = w; cv.height = h; } wake(); }

/* ---------- views ---------- */
let mine = []; // what the visitor picked; the first page plays with things of its own
function show(v, focus = true) {
  if (!VIEWS.includes(v)) v = "home"; const was = view; if (v !== "bag" && v !== "cart") { if (v !== "pack") editing = -1; } view = v; document.body.dataset.v = v; $$(".v").forEach((s) => s.classList.toggle("on", s.id === "v-" + v)); place();
  if (v === "home") { put.clear(); items = calm.matches ? TOUR[0][1] : []; clock = 0; leg = 0; homeOpen = true; turnTo("side", "cognac"); seat(true); } else { if (was === "home" || !was) { put.clear(); items = mine; seat(true); } }
  if (v === "pack") { if (auto) { const k = smallest(mine); if (k) turnTo(k); } drawPack(); } if (v === "all") drawAll(); if (v === "bag") { if (was !== "bag") lidOpen = false; drawBag(); } if (v === "cart") drawCart(); label(); badge(); under(); wake(); if (focus && was) $(".v.on h1, .v.on h2")?.focus({ preventScroll: true }); $(".v.on").scrollTop = 0;
}
const label = () => cv.setAttribute("aria-label", `${bag(kind).name}, ${colour(hue)[1]}${wantOpen() && items.length && view !== "home" ? `, פתוח, ובתוכו ${list(pack(items, kind).at.map((q) => thing(q.id).name))}` : ""}`);
const under = () => { const b = $("#lid"), on = view === "bag"; $("#under").hidden = !on; if (on) b.textContent = lidOpen ? "לסגור את התיק" : mine.length ? "לראות מה בפנים" : "לפתוח את התיק"; };
$("#lid").onclick = () => { lidOpen = !lidOpen; under(); label(); wake(); say(lidOpen ? "התיק פתוח" : "התיק סגור"); };
const go = (v) => { if (location.hash === "#" + v) show(v); else location.hash = v; };
addEventListener("hashchange", () => show(location.hash.slice(1) || "home"));
document.addEventListener("click", (e) => { const b = e.target.closest("[data-to]"); if (b) { if (b.dataset.to === "pack" && !b.dataset.stay) auto = true; go(b.dataset.to); } });
const radios = (box, its, val, choose, make) => { // one tab stop, arrows move
  if (box.childElementCount !== its.length) { box.replaceChildren(...its.map((it) => { const b = el(make(it)); b.setAttribute("role", "radio"); b.onclick = () => choose(it[0]); return b; })); box.onkeydown = (e) => { const d = { ArrowLeft: 1, ArrowDown: 1, ArrowRight: -1, ArrowUp: -1 }[e.key], a = $$("button", box); if (!d) return; e.preventDefault(); const n = a[(a.indexOf(document.activeElement) + d + a.length) % a.length]; n.focus(); n.click(); }; }
  $$("button", box).forEach((b, i) => { const on = its[i][0] === val; b.setAttribute("aria-checked", on); b.tabIndex = on ? 0 : -1; });
}, plainR = (t) => `<button type="button">${t[1]}</button>`;
const names = (ids) => list(ids.map((i) => thing(i).name)), verb = (n, a, b) => (n === 1 ? a : b);
function drawPack() {
  const box = $("#things"); if (!box.childElementCount) box.replaceChildren(...THINGS.map((t) => { const b = el(`<button type="button" data-i="${t.id}"><img src="${src("i_" + t.id)}" alt="" draggable="false">${t.name}</button>`); b.onclick = () => toggle(t.id); return b; })); $$("button", box).forEach((b) => b.setAttribute("aria-pressed", mine.includes(b.dataset.i)));
  const r = pack(mine, kind), b = bag(kind), v = $("#verdict"), k = smallest(mine), acts = []; let t;
  if (!mine.length) t = ["סמנו מה אתם לוקחים", "נמצא לכם את התיק הכי קטן שהכול נכנס בו."]; else if (!r.out.length) t = [`הכול נכנס ב${b.name}`, auto && kind !== "mini" && k === kind ? "זה התיק הכי קטן שמתאים." : `${b.size}.`]; else t = [`לא ${verb(r.out.length, "נכנס", "נכנסים")}: ${names(r.out)}`, k ? `ב${bag(k).name} הכול נכנס.` : `זה התיק שנכנס בו הכי הרבה. משהו אחד תצטרכו לקחת ביד.`];
  if (r.out.length > 1 && !k) t[1] = "זה התיק שנכנס בו הכי הרבה. את השאר תצטרכו לקחת ביד."; v.innerHTML = `<b>${t[0]}</b>${t[1]}`;
  if (mine.length) { acts.push(`<button class="go" type="button" data-to="bag">ל${b.name}, ${nis(b.price)}</button>`); if (r.out.length && k) acts.push(`<button class="alt" type="button" id="swap">לעבור ל${bag(k).name}</button>`); else acts.push('<button class="alt" type="button" id="empty">להתחיל מחדש</button>'); } $("#acts").innerHTML = acts.join(""); $("#acts").hidden = !acts.length;
  if ($("#swap")) $("#swap").onclick = () => { auto = true; settle(); $("#pt").focus({ preventScroll: true }); }; if ($("#empty")) $("#empty").onclick = () => { mine = []; items = mine; auto = true; settle(); $("#things button").focus(); };
}
function settle() { // after every change: the smallest bag that holds it all, and if none does, the one that holds most
  if (auto && mine.length) { const k = smallest(mine) || [...BAGS].sort((a, b) => pack(mine, a.id).out.length - pack(mine, b.id).out.length)[0].id; if (k !== kind) turnTo(k); } items = mine; seat(); drawPack(); label(); say($("#verdict").innerText.replace(/\n/g, ". "));
}
function toggle(i) { mine = mine.includes(i) ? mine.filter((q) => q !== i) : [...mine, i]; settle(); }
function drawAll() {
  $("#ap").textContent = mine.length ? `מה שסימנתם: ${names(mine)}.` : "ארבעה תיקים, כל אחד בארבעה צבעים.";
  $("#bags").replaceChildren(...BAGS.map((b) => { const o = pack(mine, b.id).out, l = el(`<li><button type="button"${mine.length && !o.length ? ' class="yes"' : ""}><img src="${src(`c_${b.id}_${hue}`)}" alt="" draggable="false"><span>${b.name}</span><small>${nis(b.price)}</small>${mine.length ? `<small>${o.length ? `לא ${verb(o.length, "נכנס", "נכנסים")}: ${names(o)}` : "הכול נכנס"}</small>` : ""}</button></li>`); l.firstChild.onclick = () => { editing = -1; count = 1; turnTo(b.id); go("bag"); }; return l; }));
}
function drawBag() {
  const b = bag(kind), v = $("#v-bag"), r = pack(mine, kind), key = `${kind}|${mine}`;
  if (v.dataset.k !== key) { v.dataset.k = key; v.innerHTML = `<h2 tabindex="-1">${b.name}</h2><p class="meta">${b.line}<br>${b.size}.</p><div class="holds">${mine.length ? (r.at.length ? `<b>נכנס בו:</b>${names(mine.filter((i) => !r.out.includes(i)))}.` : "") + (r.out.length ? `<b>לא ${verb(r.out.length, "נכנס", "נכנסים")}:</b>${names(r.out)}.` : "") + "<br>" : "<b>רוצים לדעת מה נכנס בו?</b>"}<button class="alt" type="button" data-to="pack" data-stay="1" id="try">${mine.length ? "לשנות מה לוקחים" : "לסמן מה אתם לוקחים"}</button></div><p class="lab" id="lc">צבע</p><div class="cols4" role="radiogroup" aria-labelledby="lc" id="hues"></div><div class="buy"><span class="pr" id="pp"></span><div class="step"><button type="button" data-q="-1" aria-label="פחות">−</button><output></output><button type="button" data-q="1" aria-label="עוד">+</button></div><button class="go" id="add" type="button"></button></div><button class="alt" type="button" data-to="all" style="margin-block-start:14px">לתיקים אחרים</button>`; $("#try").addEventListener("click", () => (auto = false)); $$("[data-q]", v).forEach((q) => (q.onclick = () => { count = clamp(count + +q.dataset.q, 1, MAX); drawBag(); say(`${count}, ${$("#pp").textContent}`); })); $("#add").onclick = add; }
  radios($("#hues"), COLOURS, hue, (c) => { turnTo(kind, c); drawBag(); label(); say(`צבע ${colour(c)[1]}`); }, (t) => `<button type="button"><i style="background:${t[2]}"></i>${t[1]}</button>`); $("#pp").textContent = nis(b.price * count); $("output", v).textContent = count; $("[data-q='-1']", v).disabled = count <= 1; $("[data-q='1']", v).disabled = count >= MAX; $("#add").textContent = editing >= 0 ? "לשמור" : "להוסיף לסל";
}
function add() {
  const l = { id: kind, colour: hue, n: count }, was = editing; if (was >= 0) cart.splice(was, 1); const twin = cart.find((c) => c.id === l.id && c.colour === l.colour); if (twin) twin.n = Math.min(MAX, twin.n + l.n); else cart.splice(was >= 0 ? was : cart.length, 0, l); editing = -1; keep(); fly(); count = 1; say(`${bag(kind).name} בסל. סך הכול ${nis(sum())}`); go("cart");
}
function fly() { // from the stage into the cart
  if (calm.matches) return; const s = $("#stage").getBoundingClientRect(), g = geo(), w = (g.s / D) * 0.6, x = s.left + s.width / 2, y = s.top + s.height / 2, e = el(`<img class="fly" src="${src(`c_${kind}_${hue}`)}" alt="" style="width:${w}px;height:${w}px;left:${x - w / 2}px;top:${y - w / 2}px">`), b = $("#cartb").getBoundingClientRect(), dx = b.x + b.width / 2 - x, dy = b.y + b.height / 2 - y; document.body.append(e);
  e.animate([{ transform: "none", opacity: 1 }, { transform: `translate(${dx * 0.5}px,${dy * 0.8 - 30}px) scale(.5)`, opacity: 1, offset: 0.55 }, { transform: `translate(${dx}px,${dy}px) scale(.08)`, opacity: 0 }], { duration: 950, fill: "forwards", easing: "cubic-bezier(.45,.05,.3,1)" }); setTimeout(() => e.remove(), 950);
}
const pieces = () => cart.reduce((a, c) => a + c.n, 0), sum = () => cart.reduce((a, c) => a + c.n * bag(c.id).price, 0), plural = (n) => (n === 1 ? "תיק אחד" : `${n} תיקים`);
const badge = () => { const n = pieces(); $("#cartb").textContent = n ? `הסל, ${nis(sum())}` : "הסל ריק"; $("#cartb").setAttribute("aria-label", n ? `הסל, ${plural(n)}, ${nis(sum())}` : "הסל ריק"); };

/* ---------- the cart ---------- */
const who = { way: "delivery", day: "", time: "", name: "", phone: "", address: "", note: "" };
function drawCart() {
  const v = $("#v-cart"); if (!cart.length) { v.innerHTML = '<h2 tabindex="-1">הסל עוד ריק</h2><div class="two"><button class="go" type="button" data-to="pack">לארוז תיק</button><button class="go sec" type="button" data-to="all">כל התיקים</button></div>'; return; }
  const ds = days(window.__now ? new Date(window.__now) : new Date()); if (!ds.some((d) => d.id === who.day)) who.day = ds[0].id;
  v.innerHTML = `<h2 tabindex="-1">הסל שלכם</h2><div class="cols"><div><div id="items"></div><div class="links" style="gap:24px;margin-block-start:8px"><button class="alt" type="button" data-to="all">עוד תיק</button></div></div><form novalidate><p class="lab" id="lw">איך מקבלים?</p><div class="row" role="radiogroup" aria-labelledby="lw" id="way"></div><p id="wn"></p><p class="lab" id="ld">מתי?</p><div class="row" role="radiogroup" aria-labelledby="ld" id="when"></div><label>שעה<select name="time"></select></label><label>שם<input name="name" autocomplete="name"></label><label>טלפון<input name="phone" type="tel" inputmode="tel" autocomplete="tel" dir="ltr"></label><label id="adr">כתובת<input name="address" autocomplete="street-address"></label><label>הערה, לא חובה<textarea name="note" rows="2"></textarea></label><ul class="bill" id="bill"></ul><p class="sum"><span>סה״כ</span><span id="total"></span></p><p class="err" id="err" role="alert"></p><button class="go" type="submit">לתשלום</button></form></div>`;
  const f = $("form", v); for (const n of ["name", "phone", "address", "note"]) { f.elements[n].value = who[n]; f.elements[n].oninput = () => (who[n] = f.elements[n].value); } f.elements.time.onchange = () => { who.time = f.elements.time.value; };
  $("#items").replaceChildren(...cart.map((c, i) => { const p = bag(c.id), l = el(`<div class="item"><span class="pic"><img src="${src(`c_${c.id}_${c.colour}`)}" alt=""></span><div><h3>${p.name}</h3><p>${colour(c.colour)[1]}</p><div class="links"><button type="button" class="less">${c.n === 1 ? "להוריד" : "פחות"}</button><span class="num">${c.n}</span><button type="button" class="plus">עוד</button><button type="button" class="edit">לשנות</button></div></div><b>${nis(c.n * p.price)}</b></div>`);
    const on = (q, a, fn) => { const b = $(q, l); b.setAttribute("aria-label", `${a}: ${p.name}, ${colour(c.colour)[1]}`); b.onclick = fn; }, redo = (q) => { keep(); badge(); drawCart(); ($$(q)[i] || $("#v-cart h2")).focus(); say(cart.length ? `סך הכול ${nis(sum())}` : "הסל ריק"); };
    on(".less", c.n === 1 ? "להוריד מהסל" : "אחד פחות", () => { if (--c.n < 1) cart.splice(i, 1); redo(".less"); }); on(".plus", "עוד אחד", () => { c.n = Math.min(MAX, c.n + 1); redo(".plus"); }); on(".edit", "לשנות", () => { turnTo(c.id, c.colour); editing = i; count = c.n; go("bag"); }); return l; }));
  const bill = () => {
    const send = who.way === "delivery", day = ds.find((d) => d.id === who.day), s = f.elements.time; if (!day.times.includes(who.time)) who.time = day.times[0]; if (s.dataset.d !== day.id) { s.dataset.d = day.id; s.replaceChildren(...day.times.map((t) => new Option(t, t))); } s.value = who.time;
    radios($("#way"), [["delivery", "משלוח"], ["pickup", "איסוף מהחנות"]], who.way, (x) => { who.way = x; bill(); }, plainR); radios($("#when"), ds.map((d) => [d.id, d.name]), who.day, (x) => { who.day = x; bill(); }, plainR);
    $("#wn").textContent = send ? "התיק מגיע ארוז בשקית בד." : "התיק מחכה לכם בחנות, ארוז בשקית בד."; $("#adr").hidden = !send; $("#bill").innerHTML = `<li><span>${plural(pieces())}</span><b>${nis(sum())}</b></li>` + (send ? `<li><span>משלוח</span><b>${nis(DELIVERY)}</b></li>` : ""); $("#total").textContent = nis(sum() + (send ? DELIVERY : 0));
  }; bill();
  f.onsubmit = (e) => { e.preventDefault(); const ask = [["name", who.name.trim().length > 1, "חסר שם"], ["phone", /^0\d{8,9}$/.test(who.phone.replace(/[\s-]/g, "")), "מספר הטלפון לא נראה שלם"], ["address", who.way === "pickup" || who.address.trim().length > 4, "חסרה כתובת למשלוח"]], bad = ask.find((m) => !m[1]); for (const [n, ok] of ask) { const q = f.elements[n]; if (ok) { q.removeAttribute("aria-invalid"); q.removeAttribute("aria-describedby"); } else { q.setAttribute("aria-invalid", "true"); q.setAttribute("aria-describedby", "err"); } }
    if (bad) { $("#err").textContent = bad[2]; f.elements[bad[0]].focus(); return; } const total = $("#total").textContent, d = ds.find((x) => x.id === who.day).name; v.innerHTML = `<h2 tabindex="-1">כאן עוברים לתשלום</h2><p style="margin-block-start:14px">${who.way === "pickup" ? "איסוף" : "משלוח"}: ${d}, ${who.time}.</p><p style="margin-block-start:10px">בחנות אמיתית נפתח עכשיו עמוד התשלום המאובטח של חברת הסליקה, על סך ${total}. זו חנות הדגמה: לא חויבתם, ולא נשלחה הזמנה.</p><button class="go" type="button" id="again" style="margin-block-start:20px">חזרה לסל</button>`; $("#again").onclick = () => { drawCart(); $("#v-cart h2").focus(); }; v.scrollTop = 0; $("h2", v).focus(); };
}

/* ---------- start ---------- */
addEventListener("resize", place); calm.addEventListener("change", () => { place(); show(view, false); }); preload(); place(); show(VIEWS.includes(location.hash.slice(1)) ? location.hash.slice(1) : "home", false);
window.__t = { get view() { return view; }, get cart() { return cart; }, get state() { return { kind, hue, mine, items, auto, open, inside, seeIn, slide, count, lidOpen, put: [...put].map(([k, p]) => [k, +p.u.toFixed(2)]) }; }, pack, smallest, sum, days, idle: () => slide === 1 && open === (wantOpen() ? 1 : 0) && [...put.values()].every((p) => p.u === 1) };
