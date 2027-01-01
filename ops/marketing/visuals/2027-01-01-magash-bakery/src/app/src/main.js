import { DECKS, ITEMS, DELIVERY, MAX, item, first, good, price, nis, describe, days } from "./menu.js";
const $ = (q, e = document) => e.querySelector(q), $$ = (q, e = document) => [...e.querySelectorAll(q)], el = (h) => { const t = document.createElement("template"); t.innerHTML = h.trim(); return t.content.firstChild; };
const calm = matchMedia("(prefers-reduced-motion:reduce)"), LAST = 40, IW = 1600, IH = 900, VIEWS = ["home", ...DECKS.map((d) => d.id), ...ITEMS.map((i) => i.id), "bag"];
let cart = []; try { cart = (JSON.parse(localStorage.getItem("magash-bag")) || []).filter((c) => item(c.id) && good(item(c.id), c.o) && Number.isInteger(c.n) && c.n > 0 && c.n <= MAX); } catch { /* storage may be closed */ }
const keep = () => { try { localStorage.setItem("magash-bag", JSON.stringify(cart)); } catch { /* the bag then lives only on this page */ } };
const say = (t) => { $("#say").textContent = ""; setTimeout(() => ($("#say").textContent = t), 60); };
const plural = (n, one, many) => (n === 1 ? one : `${n} ${many}`);

/* ---------- pictures: the oven is a short film, one picture per frame ---------- */
const cache = new Map(), src = (n) => (window.__SRC ? window.__SRC(n + ".webp") : `img/${n}.webp`);
function pic(n) { let p = cache.get(n); if (!p) { p = new Image(); p.decoding = "async"; p.src = src(n); p.onload = () => { p.ok = true; wake(); }; p.onerror = () => { if (!p.again) { p.again = 1; setTimeout(() => (p.src = src(n) + "?2"), 800); } else p.bad = true; }; cache.set(n, p); } return p; }
const name = (d, f) => (f < 1 ? "home" : `o${d}_${String(f).padStart(2, "0")}`);
const film = (d) => { for (let f = 1; f <= LAST; f++) pic(name(d, f)); };
const taken = (id, more = 0) => { const it = item(id); return Math.min(it.tray, Math.ceil(cart.filter((c) => c.id === id).reduce((a, c) => a + c.n * (c.o.part === "h" ? 0.5 : 1), more))); };

/* ---------- the stage ---------- */
const cv = $("#cv"), cx = cv.getContext("2d"), old = document.createElement("canvas"), air = $("#air"), ax = air.getContext("2d");
let W = 0, H = 0, D = 1, view = "", deck = 0, frame = 0, goal = 0, next = -1, mix = 1, dirty = true, raf = 0, last = 0, shown = null, gone = {}, puffs = [];
const fit = { s: 1, x: 0, y: 0, w: 0, h: 0 }, stacked = () => W <= 820 || W / H < 1.4;
const wake = () => { dirty = true; raf ||= requestAnimationFrame(tick); };
// What was taken: every state of the breads is a picture of its own (they throw shadows on each other),
// the small things are a soft-edged piece per column laid over the full tray.
const over = (d, n) => (!n.some(Boolean) ? [] : d === 0 ? ["t0_" + n.join("")] : n.map((k, j) => k && `t${d}_${j}_${k}`).filter(Boolean)), left = (d) => ITEMS.filter((i) => i.deck === d).map((i) => gone[i.id] || 0);
function scene() { // what should be on the stage now
  if (item(view)) return item(view).pic(opt);
  return view === "bag" ? shown || "home" : name(deck, Math.round(frame));
}
function paint(n) {
  const p = pic(n); if (!p.ok) return false; cx.drawImage(p, 0, 0, IW, IH);
  if (n.endsWith("_" + LAST)) for (const k of over(deck, left(deck))) { const q = pic(k); if (q.ok) cx.drawImage(q, 0, 0, IW, IH); }
  return true;
}
function tick(t) {
  raf = 0; const dt = Math.min(0.05, (t - last) / 1000 || 0); last = t; let more = false;
  if (frame !== goal) {
    if (calm.matches) frame = goal; else { const dir = Math.sign(goal - frame), to = frame + dir * dt * (dir > 0 ? 24 : 42), f = dir > 0 ? Math.min(goal, to) : Math.max(goal, to), p = pic(name(deck, Math.round(f))); if (p.ok || p.bad) frame = f; }
    more = true; if (frame === goal) { if (next >= 0) { deck = next; next = -1; goal = LAST; } else settled(); }
  }
  if (mix < 1) { mix = Math.min(1, mix + dt / 0.38); more = true; }
  if (steam(t, dt)) more = true;
  if ((dirty || more) && !window.__norender) { dirty = false; draw(); }
  if (more || dirty) { dirty = more || !!window.__norender; raf ||= requestAnimationFrame(tick); }
}
// the film shows full trays, so a tray that something was taken from fades instead of sliding
const some = (d) => ITEMS.some((i) => i.deck === d && gone[i.id]), cut = () => { if (calm.matches || !shown) return; old.width = cv.width; old.height = cv.height; old.getContext("2d").drawImage(cv, 0, 0); mix = 0; };
function draw() {
  const n = scene(); if (n !== shown && shown && (item(view) || !/^(o\d|home)/.test(shown)) && pic(n).ok) { old.width = cv.width; old.height = cv.height; old.getContext("2d").drawImage(cv, 0, 0); mix = calm.matches ? 1 : 0; }
  cx.setTransform(D * fit.s, 0, 0, D * fit.s, D * fit.x, D * fit.y); if (paint(n)) shown = n; else if (shown) paint(shown);
  if (mix < 1 && old.width === cv.width) { cx.setTransform(1, 0, 0, 1, 0, 0); cx.globalAlpha = 1 - mix * mix * (3 - 2 * mix); cx.drawImage(old, 0, 0); cx.globalAlpha = 1; if (!raf) wake(); }
}
const puff = (() => { const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d"), r = g.createRadialGradient(64, 64, 2, 64, 64, 64); r.addColorStop(0, "#fff9"); r.addColorStop(0.5, "#fff3"); r.addColorStop(1, "#fff0"); g.fillStyle = r; g.fillRect(0, 0, 128, 128); return c; })();
let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
function steam(t, dt) { // it is still hot for a few seconds after the door opens
  const on = DECKS.some((d) => d.id === view) && !calm.matches && frame > 18; if (on && hot > 0) { hot -= dt; if (rnd() < dt * 9) puffs.push({ x: 120 + rnd() * 860, y: 300 + rnd() * 300 * (frame / LAST), a: 0, r: 60 + rnd() * 70, v: 70 + rnd() * 60, l: 2.2 + rnd(), w: rnd() * 6 }); }
  if (!puffs.length) return false; ax.setTransform(1, 0, 0, 1, 0, 0); ax.clearRect(0, 0, air.width, air.height); ax.setTransform(D * fit.s, 0, 0, D * fit.s, D * fit.x, D * fit.y);
  puffs = puffs.filter((p) => (p.a += dt) < p.l && (on || p.a < 0.01)); for (const p of puffs) { const u = p.a / p.l, r = p.r * (1 + 1.5 * u); ax.globalAlpha = 0.3 * Math.sin(Math.PI * u); ax.drawImage(puff, p.x + 26 * Math.sin(p.w + 2 * p.a) - r, p.y - p.v * p.a - r * 1.4, 2 * r, 2.8 * r); } ax.globalAlpha = 1; return true;
}
let hot = 0;
function settled() { spots(); if (frame === 0) { const d = DECKS.findIndex((x) => x.id === view); if (d >= 0) play(d); } }
function play(d) { hot = 3.2; if (frame > 0 && deck !== d && some(deck)) { cut(); frame = 0; } if (frame > 0 && deck !== d) { next = d; goal = 0; } else { deck = d; next = -1; goal = LAST; } film(d); for (const it of ITEMS.filter((i) => i.deck === d)) gone[it.id] = taken(it.id); over(d, left(d)).forEach(pic); if (frame === 0 && next < 0 && some(d)) { cut(); frame = LAST; } if (calm.matches) { deck = d; next = -1; frame = goal = LAST; } spots(); wake(); }
function place() {
  W = innerWidth; H = innerHeight; D = Math.min(2, devicePixelRatio || 1); const box = $("#stage"), st = stacked(); document.body.classList.toggle("stack", st); let h = H;
  if (st) { const s = Math.max(W / IW, Math.min(W / 1150, ((H - 64) * 0.5) / 800)); h = Math.min(Math.round(s * 800), Math.round((H - 64) * 0.54)); fit.s = s; fit.x = Math.min(0, W / 2 - 580 * s); if (W / s >= 1150) fit.x = Math.max(fit.x, W - IW * s); fit.y = (h - IH * s) * 0.55; }
  else { fit.s = Math.max(W / IW, H / IH); fit.x = 0; fit.y = (H - IH * fit.s) * 0.5; }
  box.style.height = h + "px"; document.documentElement.style.setProperty("--top", h + (st ? 64 : 0) + "px"); fit.w = W; fit.h = h;
  for (const c of [cv, air]) { const w = Math.round(W * D), k = Math.round(h * D); if (c.width !== w || c.height !== k) { c.width = w; c.height = k; } } mix = 1; spots(); wake();
}
// places on the picture that can be pressed; the same choices stand as ordinary buttons beside it
const DOORS = [[150, 108, 645, 142], [160, 356, 635, 137], [170, 596, 625, 134]], LANES = [[10, 190, 385, 560], [410, 190, 320, 560], [725, 190, 400, 560]];
function spots() {
  const box = $("#spots"), d = DECKS.findIndex((x) => x.id === view), list = view === "home" && frame === 0 ? DECKS.map((x, i) => [x.id, x.name, DOORS[i], "door"]) : d >= 0 && frame === LAST ? ITEMS.filter((i) => i.deck === d).map((x, j) => [x.id, x.name, LANES[j], "lane"]) : [];
  box.replaceChildren(...list.map(([to, n, [x, y, w, h], c]) => { const b = el(`<button type="button" tabindex="-1" class="${c}" data-to="${to}"><span>${n}</span></button>`); b.style.cssText = `left:${fit.x + x * fit.s}px;top:${fit.y + y * fit.s}px;width:${w * fit.s}px;height:${h * fit.s}px`; return b; }));
}

/* ---------- views ---------- */
let opt = {}, count = 1, editing = -1;
function show(v, focus = true) {
  if (!VIEWS.includes(v)) v = "home"; const was = view, it = item(v), d = DECKS.findIndex((x) => x.id === v); view = v; document.body.dataset.v = it ? "item" : d >= 0 ? "deck" : v; $$(".v").forEach((s) => s.classList.toggle("on", s.id === "v-" + document.body.dataset.v));
  if (v === "home") { if (calm.matches || !was) frame = 0; else if (frame > 0 && some(deck)) { cut(); frame = 0; } goal = 0; next = -1; drawHome(); }
  if (d >= 0) { drawDeck(d); if (!was) { deck = d; frame = 0; } if (was === "bag" && shown && !/^o/.test(shown)) frame = 0; play(d); }
  if (it) { if (editing < 0) { opt = first(it); count = it.start; } deck = it.deck; frame = goal = LAST; next = -1; drawItem(it); for (const x of pics(it)) pic(x); film(deck); }
  if (v === "bag") drawBag(); if (!it) editing = -1;
  badge(); spots(); wake(); if (focus && was) { const h = $(".v.on h1, .v.on h2"); h?.focus({ preventScroll: true }); } $(".v.on").scrollTop = 0;
}
const pics = (it) => { let a = [{}]; for (const o of it.opts) a = a.flatMap((x) => o.of.map(([k]) => ({ ...x, [o.id]: k }))); return [...new Set(a.map((o) => it.pic(o)))]; };
const go = (v) => { if (location.hash === "#" + v) show(v); else location.hash = v; };
addEventListener("hashchange", () => show(location.hash.slice(1) || "home"));
document.addEventListener("click", (e) => { const b = e.target.closest("[data-to]"); if (b) go(b.dataset.to); });
const radios = (box, items, val, pick) => { // one tab stop, arrows move
  if (box.childElementCount !== items.length) { box.replaceChildren(...items.map(([v, t]) => { const b = el('<button type="button" role="radio"></button>'); b.textContent = t; b.onclick = () => pick(v); return b; })); box.onkeydown = (e) => { const d = { ArrowLeft: 1, ArrowDown: 1, ArrowRight: -1, ArrowUp: -1 }[e.key], a = $$("button", box); if (!d) return; e.preventDefault(); const n = a[(a.indexOf(document.activeElement) + d + a.length) % a.length]; n.focus(); n.click(); }; }
  $$("button", box).forEach((b, i) => { const on = items[i][0] === val; b.setAttribute("aria-checked", on); b.tabIndex = on ? 0 : -1; });
};
function drawHome() { const ul = $("#decks"); if (!ul.childElementCount) ul.replaceChildren(...DECKS.map((d, i) => { const l = el(`<li><button type="button" class="pick" data-to="${d.id}"><b>${d.name}</b><span>${ITEMS.filter((x) => x.deck === i).map((x) => x.name.replace("עוגיית ", "")).join(", ")}</span></button></li>`); l.firstChild.onpointerenter = l.firstChild.onfocus = () => film(i); return l; })); }
function drawDeck(d) {
  $("#dname").textContent = DECKS[d].name; $("#dline").textContent = DECKS[d].line;
  $("#things").replaceChildren(...ITEMS.filter((x) => x.deck === d).map((x) => { const n = cart.filter((c) => c.id === x.id).reduce((a, c) => a + c.n, 0), l = el(`<li><button type="button" class="pick" data-to="${x.id}"><b>${x.name}</b><span>${nis(x.price)}${x.half ? `, חצי ב־${nis(x.half)}` : ""}${n ? ` · ${n} בשקית` : ""}</span></button></li>`); l.firstChild.onpointerenter = l.firstChild.onfocus = () => pic(x.pic(first(x))); return l; }));
  const o = DECKS.filter((_, i) => i !== d); $("#others").replaceChildren(...o.map((x) => el(`<button type="button" class="alt" data-to="${x.id}">ל${x.name}</button>`)));
}
function drawItem(it) {
  $("#iname").textContent = it.name; $("#itext").textContent = it.text; const box = $("#opts"); if (box.dataset.id !== it.id) { box.dataset.id = it.id; box.replaceChildren(...it.opts.map((o) => el(`<div class="set"><p class="lab" id="l-${o.id}">${o.name}</p><div class="row" role="radiogroup" aria-labelledby="l-${o.id}" data-o="${o.id}"></div></div>`))); }
  for (const o of it.opts) radios($(`[data-o=${o.id}]`, box), o.of, opt[o.id], (v) => { opt[o.id] = v; drawItem(it); wake(); });
  const q = $("#many"); q.hidden = it.start < 3; if (!q.hidden) radios($("#packs"), [3, 6, 9, 12].map((n) => [n, String(n)]), count, (n) => { count = n; drawItem(it); }); if (!q.hidden && ![3, 6, 9, 12].includes(count)) $("#packs button").tabIndex = 0;
  $("#n").textContent = count; over(it.deck, ITEMS.filter((i) => i.deck === it.deck).map((i) => taken(i.id, i === it ? count * (opt.part === "h" ? 0.5 : 1) : 0))).forEach(pic); $("#less").disabled = count <= 1; $("#plus").disabled = count >= MAX; $("#ipr").textContent = nis(price(it, opt) * count); $("#add").textContent = editing >= 0 ? "לשמור" : "לשים בשקית"; $("#back").dataset.to = editing >= 0 ? "bag" : DECKS[it.deck].id; $("#back").textContent = editing >= 0 ? "חזרה לשקית" : "חזרה למגש";
}
for (const [id, d] of [["less", -1], ["plus", 1]]) $("#" + id).onclick = () => { count = Math.max(1, Math.min(MAX, count + d)); drawItem(item(view)); say(`${count}, ${$("#ipr").textContent}`); };
$("#add").onclick = () => {
  const it = item(view), line = { id: it.id, o: { ...opt }, n: count }; if (editing >= 0 && cart[editing]) cart.splice(editing, 1); const twin = cart.find((c) => c.id === line.id && JSON.stringify(c.o) === JSON.stringify(line.o)); if (twin) twin.n = Math.min(MAX, twin.n + line.n); else if (editing >= 0) cart.splice(editing, 0, line); else cart.push(line);
  const was = editing; editing = -1; keep(); fly(it.pic(opt)); say(`${it.name} בשקית. סך הכול ${nis(sum())}`); go(was >= 0 ? "bag" : DECKS[it.deck].id);
};
function fly(n) { // from the table into the bag
  if (calm.matches) return; const b = $("#bagb").getBoundingClientRect(), s = 560 * fit.s, x = fit.x + 590 * fit.s, y = fit.y + (stacked() ? 64 : 0) + 455 * fit.s, e = el(`<canvas class="fly" width="400" height="400" aria-hidden="true"></canvas>`), p = pic(n); if (!p.ok) return; e.getContext("2d").drawImage(p, 310, 175, 560, 560, 0, 0, 400, 400); e.style.cssText = `width:${s}px;height:${s}px;left:${x - s / 2}px;top:${y - s / 2}px`; document.body.append(e);
  const dx = b.x + b.width / 2 - x, dy = b.y + b.height / 2 - y; e.animate([{ transform: "none", opacity: 1 }, { transform: `translate(${dx * 0.45}px,${dy * 0.75 - 30}px) scale(.42)`, opacity: 1, offset: 0.55 }, { transform: `translate(${dx}px,${dy}px) scale(.08)`, opacity: 0 }], { duration: 900, fill: "forwards", easing: "cubic-bezier(.45,.05,.3,1)" }); setTimeout(() => { e.remove(); $("#bagb").animate([{ transform: "scale(1)" }, { transform: "scale(1.12)" }, { transform: "scale(1)" }], 320); }, 900);
}
const pieces = () => cart.reduce((a, c) => a + c.n, 0), sum = () => cart.reduce((a, c) => a + c.n * price(item(c.id), c.o), 0);
const badge = () => { const n = pieces(); $("#bagb").textContent = n ? `השקית, ${nis(sum())}` : "השקית ריקה"; $("#bagb").setAttribute("aria-label", n ? `השקית, ${plural(n, "פריט אחד", "פריטים")}, ${nis(sum())}` : "השקית ריקה"); $("#pay").hidden = !n; };

/* ---------- the bag ---------- */
const who = { way: "pickup", day: "", round: "", name: "", phone: "", address: "", note: "" };
function drawBag() {
  const v = $("#v-bag"); if (!cart.length) { v.innerHTML = `<h2 tabindex="-1">השקית עוד ריקה</h2><p>פותחים קומה בתנור ובוחרים מהמגש.</p><button class="go" type="button" data-to="home">לתנור</button>`; return; }
  const ds = days(window.__now ? new Date(window.__now) : new Date()); if (!ds.some((d) => d.id === who.day)) who.day = ds[0].id;
  v.innerHTML = `<h2 tabindex="-1">השקית שלכם</h2><div class="cols"><div><div id="items"></div><button class="alt" type="button" data-to="home">להוסיף עוד משהו</button></div><form novalidate><p class="lab" id="lw">איך מקבלים?</p><div class="row" role="radiogroup" aria-labelledby="lw" id="way"></div><p class="lab" id="ld">לאיזה יום?</p><div class="row" role="radiogroup" aria-labelledby="ld" id="day"></div><p class="lab" id="lr">מאיזה סבב אפייה?</p><div class="row" role="radiogroup" aria-labelledby="lr" id="round"></div><p id="when"></p><label>שם<input name="name" autocomplete="name"></label><label>טלפון<input name="phone" type="tel" inputmode="tel" autocomplete="tel" dir="ltr"></label><label id="adr">כתובת<input name="address" autocomplete="street-address"></label><label>הערה, לא חובה<textarea name="note" rows="2"></textarea></label><ul class="bill" id="bill"></ul><p class="sum"><span>סה״כ</span><span id="total"></span></p><p class="err" id="err" role="alert"></p><button class="go" type="submit">לתשלום</button></form></div>`;
  const f = $("form", v); for (const n of ["name", "phone", "address", "note"]) { f.elements[n].value = who[n]; f.elements[n].oninput = () => (who[n] = f.elements[n].value); }
  $("#items").replaceChildren(...cart.map((c, i) => { const it = item(c.id), d = describe(it, c.o), l = el(`<div class="item"><canvas width="300" height="300" aria-hidden="true"></canvas><div><h3></h3><p></p><div class="links"><button type="button" class="less">פחות</button><span class="num">${c.n}</span><button type="button" class="plus">עוד</button>${it.opts.length ? '<button type="button" class="edit">לשנות</button>' : ""}</div></div><b>${nis(c.n * price(it, c.o))}</b></div>`), t = it.name + (d ? ", " + d : "");
    $("h3", l).textContent = it.name; $("p", l).textContent = d; const p = pic(it.pic(c.o)), g = $("canvas", l).getContext("2d"), put = () => g.drawImage(p, 290, 150, 600, 600, 0, 0, 300, 300); if (p.ok) put(); else p.addEventListener("load", put);
    const on = (q, a, fn) => { const b = $(q, l); if (b) { b.setAttribute("aria-label", `${a}: ${t}`); b.onclick = fn; } }, redo = (q) => { keep(); badge(); drawBag(); ($$(q)[i] || $("#v-bag h2")).focus(); say(cart.length ? `סך הכול ${nis(sum())}` : "השקית ריקה"); }; if (c.n === 1) $(".less", l).textContent = "להוריד";
    on(".less", c.n === 1 ? "להוריד מהשקית" : "אחד פחות", () => { if (--c.n < 1) cart.splice(i, 1); redo(".less"); }); on(".plus", "עוד אחד", () => { c.n = Math.min(MAX, c.n + 1); redo(".plus"); }); on(".edit", "לשנות", () => { editing = i; opt = { ...c.o }; count = c.n; go(c.id); }); return l; }));
  const bill = () => {
    const send = who.way === "delivery", day = ds.find((d) => d.id === who.day); if (!day.rounds.includes(who.round)) { who.round = day.rounds[0]; $("#round").replaceChildren(); } if ($$("#round button").length !== day.rounds.length) $("#round").replaceChildren();
    radios($("#way"), [["pickup", "איסוף מהמאפייה"], ["delivery", "משלוח"]], who.way, (x) => { who.way = x; bill(); }); radios($("#day"), ds.map((d) => [d.id, d.name]), who.day, (x) => { who.day = x; bill(); }); radios($("#round"), day.rounds.map((r) => [r, r]), who.round, (x) => { who.round = x; bill(); });
    $("#adr").hidden = !send; $("#when").textContent = send ? `יוצא מהתנור ב־${who.round}, ומגיע אליכם תוך שעה. הזמנים לדוגמה.` : `יוצא מהתנור ב־${who.round}. רבע שעה אחר כך הוא עוד חם, וארוז על שמכם. הזמנים לדוגמה.`;
    $("#bill").innerHTML = `<li><span>${plural(pieces(), "פריט אחד", "פריטים")}</span><b>${nis(sum())}</b></li>` + (send ? `<li><span>משלוח</span><b>${nis(DELIVERY)}</b></li>` : ""); $("#total").textContent = nis(sum() + (send ? DELIVERY : 0));
  }; bill();
  f.onsubmit = (e) => { e.preventDefault(); const ask = [["name", who.name.trim().length > 1, "חסר שם"], ["phone", /^0\d{8,9}$/.test(who.phone.replace(/[\s-]/g, "")), "מספר הטלפון לא נראה שלם"], ["address", who.way === "pickup" || who.address.trim().length > 4, "חסרה כתובת למשלוח"]], bad = ask.find((m) => !m[1]); for (const [n, ok] of ask) { const q = f.elements[n]; if (ok) { q.removeAttribute("aria-invalid"); q.removeAttribute("aria-describedby"); } else { q.setAttribute("aria-invalid", "true"); q.setAttribute("aria-describedby", "err"); } }
    if (bad) { $("#err").textContent = bad[2]; f.elements[bad[0]].focus(); return; } const total = $("#total").textContent, d = ds.find((x) => x.id === who.day).name; v.innerHTML = `<h2 tabindex="-1">כאן עוברים לתשלום</h2><p>${who.way === "pickup" ? "איסוף" : "משלוח"}: ${d}, מהסבב של ${who.round}.</p><p>בחנות אמיתית נפתח עכשיו עמוד התשלום המאובטח של חברת הסליקה, על סך ${total}. זו חנות הדגמה: לא חויבתם, ולא נשלחה הזמנה.</p><button class="go" type="button" id="again">חזרה לשקית</button>`; $("#again").onclick = () => { drawBag(); $("#v-bag h2").focus(); }; v.scrollTop = 0; $("h2", v).focus(); };
}

/* ---------- start ---------- */
addEventListener("resize", place); calm.addEventListener("change", place); pic("home"); place(); show(location.hash.slice(1) || "home", false); document.fonts?.ready.then(place);
setTimeout(() => { let i = 0; const one = () => { if (i < 3) { film(i++); setTimeout(one, 2500); } }; one(); }, 1200);
window.__t = { get view() { return view; }, get frame() { return frame; }, get deck() { return deck; }, get cart() { return cart; }, get opt() { return opt; }, get count() { return count; }, get shown() { return shown; }, get gone() { return gone; }, fit, sum, days, loaded: () => [...cache.values()].every((p) => p.ok || p.bad), idle: () => frame === goal && next < 0 && mix >= 1 && shown === scene() };
