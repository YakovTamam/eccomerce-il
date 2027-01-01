import { PLANTS, FACES, SPOTS, POTS, DELIVERY, MAX, HOURS, plant, pot, spotName, nis, good, clock, sun, fit, best, why, days } from "./menu.js"; import data from "./data.json";
const $ = (q, e = document) => e.querySelector(q), $$ = (q, e = document) => [...e.querySelectorAll(q)], el = (h) => { const t = document.createElement("template"); t.innerHTML = h.trim(); return t.content.firstChild; };
const calm = matchMedia("(prefers-reduced-motion:reduce)"), VIEWS = ["home", "light", "all", "plant", "bag"], KEY = "chalon-bag", lit = data.lit;
let cart = []; try { cart = (JSON.parse(localStorage.getItem(KEY)) || []).filter(good); } catch { /* storage may be closed */ }
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(cart)); } catch { /* the bag then lives only on this page */ } };
const say = (t) => { $("#say").textContent = ""; setTimeout(() => ($("#say").textContent = t), 60); }, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = (u) => u * u * (3 - 2 * u);

/* ---------- pictures ---------- */
const cache = new Map(), src = (n) => (window.__SRC ? window.__SRC(n + ".webp") : `img/${n}.webp`);
function pic(n) { let p = cache.get(n); if (!p) { p = new Image(); p.decoding = "async"; p.src = src(n); p.onload = () => { p.ok = true; wake(); }; p.onerror = () => { if (!p.again) { p.again = 1; setTimeout(() => (p.src = src(n) + "?2"), 800); } else p.bad = true; }; cache.set(n, p); } return p; }

/* ---------- the room: one picture of the sky's light, one of the sun's light for every hour, added up like real light ---------- */
const SW = 2340, SH = 1300, KW = 1404, KH = 780, cv = $("#cv"), old = $("#old"), oc = old.getContext("2d"), gl = cv.getContext("webgl", { alpha: false, antialias: false, preserveDrawingBuffer: true });
const layer = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; }, sky = layer(SW, SH), mask = layer(SW / 2, SH / 2), sA = layer(KW, KH), sB = layer(KW, KH); let U = null;
if (gl) {
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; }, pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, "attribute vec2 p;varying vec2 v;uniform vec4 c;void main(){v=c.xy+(vec2(p.x,-p.y)*.5+.5)*c.zw;gl_Position=vec4(p,0.,1.);}"));
  gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, `precision highp float;varying vec2 v;uniform sampler2D s,a,b,m;uniform float f,g,k;uniform vec3 t,w;
vec3 lin(vec3 c){return pow(c,vec3(2.2));}vec3 film(vec3 x){return clamp(x*(2.2*x+.05)/(x*(2.05*x+.62)+.12),0.,1.);}
void main(){vec3 o=texture2D(s,v).rgb;float z=smoothstep(.975,1.,min(o.r,min(o.g,o.b)));vec3 c=lin(o)*1.6*k*(1.+2.5*z)+(lin(mix(texture2D(a,v).rgb,texture2D(b,v).rgb,f)))*1.9*g*w;float q=texture2D(m,v).r;c*=mix(vec3(1.),t,q);gl_FragColor=vec4(pow(film(c),vec3(1./2.2)),1.);}`));
  gl.bindAttribLocation(pr, 0, "p"); gl.linkProgram(pr); gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  U = Object.fromEntries(["c", "s", "a", "b", "m", "f", "g", "k", "t", "w"].map((n) => [n, gl.getUniformLocation(pr, n)])); [sky, sA, sB, mask].forEach((c, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); for (const [q, x] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, q, x); gl.uniform1i(U[["s", "a", "b", "m"][i]], i); });
}
const load = (i, c) => { if (!gl) return; gl.activeTexture(gl.TEXTURE0 + i); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, c); };
const PAD = 0.15, wantX = () => { const w = crop[2], mid = (1 - w) / 2, s = view === "home" ? "window" : view === "light" || view === "plant" ? spot : ""; if (!s) return mid; const x = data.spots[s][0]; return clamp(mid, Math.max(0, x + PAD - w), Math.max(0, Math.min(1 - w, x - PAD))); };
let W = 0, H = 0, D = 1, crop = [0, 0, 1, 1], raf = 0, last = 0, dirty = true, view = "", time = 0, playing = !calm.matches, mix = 1;
let face = "s", spot = "window", id = "monstera", colour = "white", count = 1, told = false, editing = -1, seen = "", seenSun = ["", ""];
const wake = () => { dirty = true; raf ||= requestAnimationFrame(tick); }, N = () => HOURS[face].length, room = () => view !== "bag" && !!view;
const shown = () => (view === "light" || view === "all" ? "" : id), need = (i) => [pic(`sun_${face}${i}`), ...(shown() ? [pic(`${id}_${spot}_${face}${i}`)] : [])];
function paintSky() { // the still part: the room, the plant, the pot's shape
  const p = shown(), key = p ? `${p}_${spot}` : "-"; if (seen === key) return true; const a = pic("sky"), b = p && pic(`${key}_sky`), m = p && pic(`${key}_pot`); if (!a.ok || (p && (!b.ok || !m.ok))) return false;
  if (seen) snap(); const c = sky.getContext("2d"); c.drawImage(a, 0, 0, SW, SH); const k = mask.getContext("2d"); k.fillStyle = "#000"; k.fillRect(0, 0, SW, SH); if (p) { const r = data.sky[key]; c.drawImage(b, ...r); k.drawImage(m, ...r.map((v) => v / 2)); } load(0, sky); load(3, mask); seen = key; seenSun = ["", ""]; if (!gl) flat(); return true;
}
function paintSun(slot, i) { const p = shown(), key = `${p ? `${p}_${spot}` : "-"}_${face}${i}`; if (seenSun[slot] === key) return true; const q = need(i); if (!q.every((x) => x.ok)) return false; const s = [sA, sB][slot], c = s.getContext("2d"); c.drawImage(q[0], 0, 0, KW, KH); if (p) c.drawImage(q[1], ...data.sun[`${p}_${spot}_${face}${i}`]); load(1 + slot, s); seenSun[slot] = key; return true; }
function flat() { const c = layer(SW, SH); c.getContext("2d").drawImage(sky, 0, 0); cv.replaceWith(Object.assign(c, { id: "cv" })); c.style.objectFit = "cover"; } // no WebGL: the room without the moving sun
const snap = () => { if (calm.matches || !gl || !cv.width) return; old.width = cv.width; old.height = cv.height; oc.drawImage(cv, 0, 0); old.style.opacity = 1; mix = 0; };
function draw() {
  if (!gl || !paintSky()) return false; const n = N(), t = clamp(time, 0, Math.max(0, n - 1)), i = Math.min(Math.floor(t), Math.max(0, n - 2)); let ok = true, g = 0, low = 0.4;
  if (n) { const a = i % 2, x = paintSun(a, i), y = paintSun(1 - a, i + 1); ok = x && y; const u = t - i; gl.uniform1f(U.f, a ? 1 - u : u); g = ok ? clamp(1 + Math.min(time, n - 1 - time) / 0.8, 0, 1) : 0; const h = HOURS[face][i] + u * (HOURS[face][1] - HOURS[face][0]); low = clamp(Math.abs(h - 12) / 5); } else gl.uniform1f(U.f, 0);
  gl.viewport(0, 0, cv.width, cv.height); gl.uniform4f(U.c, ...crop); gl.uniform1f(U.g, 1.25 * g); gl.uniform1f(U.k, n ? 0.72 - 0.2 * low * low - 0.12 * (1 - g) : 0.74); gl.uniform3f(U.w, 1.06, 1 - 0.16 * low * low, 0.94 - 0.42 * low * low); gl.uniform3f(U.t, ...pot(colour)[3]); gl.drawArrays(gl.TRIANGLES, 0, 3); return ok;
}
function tick(now) {
  raf = 0; const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now; let more = false;
  if (mix < 1) { mix = Math.min(1, mix + dt / 0.45); old.style.opacity = 1 - ease(mix); more = true; } if (playing && N() && room() && seen && !dragging) { time += dt * (N() / 15); if (time > N() - 1 + 0.9) time = -0.9; clockNow(); more = true; }
  if (W && room()) { const d = wantX() - crop[0]; if (Math.abs(d) > 0.0005) { crop[0] += calm.matches ? d : d * Math.min(1, dt * 7); more = true; dotsAt(); } } if ((dirty || more) && !window.__norender && (room() || !seen)) { draw(); if (N()) { const i = Math.floor(clamp(time, 0, N() - 1)); need((i + 2) % N()); } } dirty = !!window.__norender; if ((more || dirty) && !document.hidden) raf ||= requestAnimationFrame(tick);
}
document.addEventListener("visibilitychange", () => { last = performance.now(); wake(); });
const stacked = () => W <= 820 || W / H < 1.1;
function place() {
  W = innerWidth; H = innerHeight; D = Math.min(2, devicePixelRatio || 1); document.body.classList.toggle("stack", stacked()); document.documentElement.style.setProperty("--top", Math.round(H * (H < 620 ? 0.38 : 0.42)) + "px"); const b = $("#stage").getBoundingClientRect(), k = Math.max(b.width / SW, b.height / SH), w = b.width / k / SW, h = b.height / k / SH; crop = [0, (1 - h) * 0.66, w, h]; crop[0] = wantX();
  const cw = Math.round(Math.min(b.width * D, 1800)), ch = Math.round((cw * b.height) / b.width); if (gl && (cv.width !== cw || cv.height !== ch)) { cv.width = cw; cv.height = ch; } mix = 1; old.style.opacity = 0; dotsAt(); wake();
}
function dotsAt() { // each name by its place; neighbours that would touch are pushed apart
  const all = $$("#dots button"), s = $("#stage").getBoundingClientRect(); if (!all.length || $("#dots").hidden) return; const at = (b) => data.spots[b.dataset.s], q = all.map((b) => ({ b, r: b.offsetWidth / 2, x: ((at(b)[0] - crop[0]) / crop[2]) * s.width, y: s.top + Math.min(((at(b)[1] + 0.055 - crop[1]) / crop[3]) * s.height, s.height - (stacked() ? 88 : 110)) })).sort((a, b) => at(a.b)[0] - at(b.b)[0]);
  let min = 6, max = s.width - 6; for (const o of q) { o.x = Math.max(o.x, min + o.r); min = o.x + o.r + 5; } for (const o of q.slice().reverse()) { o.x = Math.min(o.x, max - o.r); max = o.x - o.r - 5; } for (const o of q) { o.b.style.left = o.x + "px"; o.b.style.top = o.y + "px"; }
}

/* ---------- the day ---------- */
let dragging = false; const range = $("#time"), play = $("#play");
function clockNow() { if (!N()) return; const t = clamp(time, 0, N() - 1), h = HOURS[face][0] + t * (HOURS[face][1] - HOURS[face][0]); if (!dragging) range.value = t; const c = clock(h); if ($("#hour").textContent !== c) { $("#hour").textContent = c; range.setAttribute("aria-valuetext", c); } }
function bar() { const n = N(); range.max = Math.max(1, n - 1); range.hidden = play.hidden = $("#hour").hidden = !n; $("#soft").hidden = !!n; play.innerHTML = playing ? '<svg viewBox="0 0 18 18" aria-hidden="true"><path d="M3 2h4v14H3zM11 2h4v14h-4z"/></svg>' : '<svg viewBox="0 0 18 18" aria-hidden="true"><path d="M4 2l12 7-12 7z"/></svg>'; play.setAttribute("aria-label", playing ? "לעצור את השמש" : "להזיז את השמש לאורך היום"); clockNow(); }
play.onclick = () => { playing = !playing; if (playing && time >= N() - 1) time = 0; bar(); wake(); }; range.oninput = () => { playing = false; time = +range.value; bar(); wake(); }; range.onpointerdown = () => { dragging = true; }; addEventListener("pointerup", () => { dragging = false; });
function noon() { // the hour with the most sun on this plant here, for a still picture
  const q = shown() && N() ? HOURS[face].map((_, i) => lit[id][spot][face + i]) : []; const m = Math.max(0, ...q); return m > 0.05 ? q.indexOf(m) : Math.floor(N() / 2); }
const still = () => { if (!playing) time = noon(); clockNow(); };

/* ---------- views ---------- */
function show(v, focus = true) {
  if (!VIEWS.includes(v)) v = "home"; const was = view; if (v !== "plant" && v !== "bag") editing = -1; if (v === "home") { id = "monstera"; spot = "window"; colour = "white"; if (!told) face = "s"; } view = v; document.body.dataset.v = v; $$(".v").forEach((s) => s.classList.toggle("on", s.id === "v-" + v));
  if (v === "light") drawLight(); if (v === "all") drawAll(); if (v === "plant") drawPlant(); if (v === "bag") drawBag(); cv.setAttribute("aria-label", shown() ? `${plant(id).name} ${spotName(spot)}, בחדר עם חלון` : "חדר ריק עם חלון"); still(); bar(); dots(); badge(); wake(); if (focus && was) $(".v.on h1, .v.on h2")?.focus({ preventScroll: true }); $(".v.on").scrollTop = 0;
}
const go = (v) => { if (location.hash === "#" + v) show(v); else location.hash = v; };
addEventListener("hashchange", () => show(location.hash.slice(1) || "home"));
document.addEventListener("click", (e) => { const b = e.target.closest("[data-to]"); if (b) { if (b.dataset.to === "all" && view === "home") told = false; go(b.dataset.to); } });
const radios = (box, items, val, pick, make) => { // one tab stop, arrows move
  if (box.childElementCount !== items.length) { box.replaceChildren(...items.map((it) => { const b = el(make(it)); b.setAttribute("role", "radio"); b.onclick = () => pick(it[0]); return b; })); box.onkeydown = (e) => { const d = { ArrowLeft: 1, ArrowDown: 1, ArrowRight: -1, ArrowUp: -1 }[e.key], a = $$("button", box); if (!d) return; e.preventDefault(); const n = a[(a.indexOf(document.activeElement) + d + a.length) % a.length]; n.focus(); n.click(); }; }
  $$("button", box).forEach((b, i) => { const on = items[i][0] === val; b.setAttribute("aria-checked", on); b.tabIndex = on ? 0 : -1; });
}, plainR = (t) => `<button type="button">${t[1]}</button>`, two = (t) => `<button type="button">${t[1]}<small>${t[2]}</small></button>`;
const WORD = ["לא כאן", "יסתדר", "יאהב"];
function dots() { const box = $("#dots"); box.hidden = view !== "light" && view !== "plant"; if (box.hidden) return; if (!box.childElementCount) box.replaceChildren(...SPOTS.map(([s]) => { const b = el(`<button type="button" data-s="${s}"></button>`); b.onclick = () => move(s); return b; })); $$("button", box).forEach((b) => { const s = b.dataset.s, f = view === "plant" ? fit(lit, id, s, face) : -1; b.innerHTML = view === "plant" ? `${WORD[f]}<small>${spotName(s)}</small>` : spotName(s); b.setAttribute("aria-label", view === "plant" ? `${spotName(s)}: ${WORD[f]}` : spotName(s)); b.classList.toggle("love", f === 2); b.setAttribute("aria-pressed", s === spot); }); dotsAt(); }
function move(s) { spot = s; if (view === "plant") { const k = document.activeElement?.id; drawPlant(); if (k === "better") $("#v-plant h2").focus({ preventScroll: true }); say(why(lit, id, spot, face)); } else { drawLight(); say(spotName(s)); } still(); dots(); wake(); }
const turnTo = (f) => { if (f !== face) { snap(); face = f; time = 0; seenSun = ["", ""]; } still(); bar(); wake(); };
function drawLight() { told = true; radios($("#face"), FACES, face, (f) => { turnTo(f); drawLight(); }, two); radios($("#spot"), SPOTS, spot, (s) => move(s), plainR); }
$("#match").onclick = () => go("all");
function drawAll() {
  const card = (p) => { const l = el(`<li><button type="button"><img src="${src("c_" + p.id + "_white")}" alt="" loading="lazy" draggable="false"><span>${p.name}</span><small>${nis(p.price)}</small></button></li>`); l.firstChild.onclick = () => choose(p.id); return l; }, g = $("#groups"); g.replaceChildren();
  $("#at").textContent = told ? `מה יאהב ${spotName(spot)}?` : "כל הצמחים"; $("#ap").textContent = told ? `${{ e: "שמש בבוקר", s: "שמש רוב היום", w: "שמש אחר הצהריים", n: "כמעט בלי שמש" }[face]}, ${spotName(spot)}.` : "בוחרים צמח, ורואים בחדר איפה הוא יאהב לעמוד.";
  const sets = told ? [[2, "ירגישו כאן בבית"], [1, "יסתדרו"], [0, "עדיף להם מקום אחר"]].map(([f, t]) => [t, PLANTS.filter((p) => fit(lit, p.id, spot, face) === f), f]) : [["", PLANTS, 2]];
  for (const [t, list, f] of sets) if (list.length) { const d = el(`<div class="group">${t ? `<h3>${t}</h3>` : ""}<ul class="list${f ? "" : " dim"}"></ul></div>`); $("ul", d).append(...list.map(card)); g.append(d); }
  if (told) { const b = el('<div class="group"><button class="alt" type="button" data-to="light">לשנות את המקום</button></div>'); g.append(b); }
}
function choose(p) { id = p; count = 1; colour = "white"; editing = -1; if (!told) spot = best(lit, id, face); go("plant"); }
function drawPlant() {
  const p = plant(id), f = fit(lit, id, spot, face), b = best(lit, id, face), v = $("#v-plant"), better = f < 2 && fit(lit, id, b, face) > f;
  if (v.dataset.p !== id) { v.dataset.p = id; v.innerHTML = `<h2 tabindex="-1">${p.name}</h2><p class="meta">${p.size}, כולל עציץ</p><div class="fit" id="fit"></div><dl class="care"><dt>אור</dt><dd>${p.likes}</dd><dt>השקיה</dt><dd>${p.water}</dd>${p.pets ? "<dt>בעלי חיים</dt><dd>רעיל לחתולים ולכלבים אם אוכלים אותו</dd>" : ""}</dl><p class="lab" id="lp" style="margin-block:16px 0">עציץ</p><div class="pots" role="radiogroup" aria-labelledby="lp" id="pots"></div><div class="buy"><span class="pr" id="pp"></span><div class="step"><button type="button" data-q="-1" aria-label="פחות">−</button><output></output><button type="button" data-q="1" aria-label="עוד">+</button></div><button class="go" id="add" type="button"></button></div><div class="group"><button class="alt" type="button" data-to="all">לצמחים אחרים</button></div>`; $$("[data-q]", v).forEach((q) => (q.onclick = () => { count = clamp(count + +q.dataset.q, 1, MAX); drawPlant(); say(`${count}, ${$("#pp").textContent}`); })); $("#add").onclick = add; }
  const box = $("#fit"); box.dataset.f = f; box.innerHTML = `<div><b>${spotName(spot)}${told ? "" : `, ${{ e: "חלון למזרח", s: "חלון לדרום", w: "חלון למערב", n: "חלון לצפון" }[face]}`}</b>${why(lit, id, spot, face)}${better ? `<br><button type="button" class="alt" id="better">להעביר אותו: ${spotName(b)}</button>` : f < 2 && !better ? `<br><button type="button" class="alt" data-to="light">לבחור מקום אחר</button>` : ""}</div>`; if (better) $("#better").onclick = () => move(b);
  radios($("#pots"), POTS, colour, (c) => { if (c !== colour) { snap(); colour = c; } drawPlant(); wake(); say(`עציץ ${pot(c)[1]}`); }, (t) => `<button type="button"><i style="background:${t[2]}"></i>${t[1]}</button>`); $("#pp").textContent = nis(p.price * count); $("output", v).textContent = count; $("[data-q='-1']", v).disabled = count <= 1; $("[data-q='1']", v).disabled = count >= MAX; $("#add").textContent = editing >= 0 ? "לשמור" : "להוסיף לסל";
}
function add() {
  const l = { id, pot: colour, n: count }, was = editing; if (was >= 0) cart.splice(was, 1); const twin = cart.find((c) => c.id === l.id && c.pot === l.pot); if (twin) twin.n = Math.min(MAX, twin.n + l.n); else cart.splice(was >= 0 ? was : cart.length, 0, l); editing = -1; keep(); fly(); count = 1; say(`${plant(id).name} בסל. סך הכול ${nis(sum())}`); go("bag");
}
function fly() { // from its place in the room into the bag
  if (calm.matches) return; const s = $("#stage").getBoundingClientRect(), [x0] = data.spots[spot], r = data.sky[`${id}_${spot}`], k = s.width / (crop[2] * SW), h = r[3] * k, w = h * 0.77, x = s.left + (x0 - crop[0]) / crop[2] * s.width, y = s.top + ((r[1] + r[3] / 2) / SH - crop[1]) / crop[3] * s.height, e = el(`<img class="fly" src="${src(`c_${id}_${colour}`)}" alt="" style="width:${w}px;height:${h}px;left:${x - w / 2}px;top:${y - h / 2}px">`), b = $("#bagb").getBoundingClientRect(), dx = b.x + b.width / 2 - x, dy = b.y + b.height / 2 - y; document.body.append(e);
  e.animate([{ transform: "none", opacity: 1 }, { transform: `translate(${dx * 0.5}px,${dy * 0.8 - 30}px) scale(.5)`, opacity: 1, offset: 0.55 }, { transform: `translate(${dx}px,${dy}px) scale(.08)`, opacity: 0 }], { duration: 950, fill: "forwards", easing: "cubic-bezier(.45,.05,.3,1)" }); setTimeout(() => e.remove(), 950);
}
const pieces = () => cart.reduce((a, c) => a + c.n, 0), sum = () => cart.reduce((a, c) => a + c.n * plant(c.id).price, 0), plural = (n) => (n === 1 ? "צמח אחד" : `${n} צמחים`);
const badge = () => { const n = pieces(); $("#bagb").textContent = n ? `הסל, ${nis(sum())}` : "הסל ריק"; $("#bagb").setAttribute("aria-label", n ? `הסל, ${plural(n)}, ${nis(sum())}` : "הסל ריק"); };

/* ---------- the bag ---------- */
const who = { way: "delivery", day: "", time: "", name: "", phone: "", address: "", note: "" };
function drawBag() {
  const v = $("#v-bag"); if (!cart.length) { v.innerHTML = '<h2 tabindex="-1">הסל עוד ריק</h2><div class="two"><button class="go" type="button" data-to="light">למצוא צמח למקום</button><button class="go sec" type="button" data-to="all">כל הצמחים</button></div>'; return; }
  const ds = days(window.__now ? new Date(window.__now) : new Date()); if (!ds.some((d) => d.id === who.day)) who.day = ds[0].id;
  v.innerHTML = `<h2 tabindex="-1">הסל שלכם</h2><div class="cols"><div><div id="items"></div><div class="links" style="gap:24px;margin-block-start:8px"><button class="alt" type="button" data-to="all">עוד צמח</button></div></div><form novalidate><p class="lab" id="lw">איך מקבלים?</p><div class="row" role="radiogroup" aria-labelledby="lw" id="way"></div><p id="wn"></p><p class="lab" id="ld">מתי?</p><div class="row" role="radiogroup" aria-labelledby="ld" id="when"></div><label>שעה<select name="time"></select></label><label>שם<input name="name" autocomplete="name"></label><label>טלפון<input name="phone" type="tel" inputmode="tel" autocomplete="tel" dir="ltr"></label><label id="adr">כתובת<input name="address" autocomplete="street-address"></label><label>הערה, לא חובה<textarea name="note" rows="2"></textarea></label><ul class="bill" id="bill"></ul><p class="sum"><span>סה״כ</span><span id="total"></span></p><p class="err" id="err" role="alert"></p><button class="go" type="submit">לתשלום</button></form></div>`;
  const f = $("form", v); for (const n of ["name", "phone", "address", "note"]) { f.elements[n].value = who[n]; f.elements[n].oninput = () => (who[n] = f.elements[n].value); } f.elements.time.onchange = () => { who.time = f.elements.time.value; };
  $("#items").replaceChildren(...cart.map((c, i) => { const p = plant(c.id), l = el(`<div class="item"><span class="pic"><img src="${src(`c_${c.id}_${c.pot}`)}" alt=""></span><div><h3>${p.name}</h3><p>עציץ ${pot(c.pot)[1]}</p><div class="links"><button type="button" class="less">${c.n === 1 ? "להוריד" : "פחות"}</button><span class="num">${c.n}</span><button type="button" class="plus">עוד</button><button type="button" class="edit">לשנות</button></div></div><b>${nis(c.n * p.price)}</b></div>`);
    const on = (q, a, fn) => { const b = $(q, l); b.setAttribute("aria-label", `${a}: ${p.name}, עציץ ${pot(c.pot)[1]}`); b.onclick = fn; }, redo = (q) => { keep(); badge(); drawBag(); ($$(q)[i] || $("#v-bag h2")).focus(); say(cart.length ? `סך הכול ${nis(sum())}` : "הסל ריק"); };
    on(".less", c.n === 1 ? "להוריד מהסל" : "אחד פחות", () => { if (--c.n < 1) cart.splice(i, 1); redo(".less"); }); on(".plus", "עוד אחד", () => { c.n = Math.min(MAX, c.n + 1); redo(".plus"); }); on(".edit", "לשנות", () => { editing = i; id = c.id; colour = c.pot; count = c.n; if (fit(lit, id, spot, face) < 2) spot = best(lit, id, face); go("plant"); }); return l; }));
  const bill = () => {
    const send = who.way === "delivery", day = ds.find((d) => d.id === who.day), s = f.elements.time; if (!day.times.includes(who.time)) who.time = day.times[0]; if (s.dataset.d !== day.id) { s.dataset.d = day.id; s.replaceChildren(...day.times.map((t) => new Option(t, t))); } s.value = who.time;
    radios($("#way"), [["delivery", "משלוח"], ["pickup", "איסוף מהמשתלה"]], who.way, (x) => { who.way = x; bill(); }, plainR); radios($("#when"), ds.map((d) => [d.id, d.name]), who.day, (x) => { who.day = x; bill(); }, plainR);
    $("#wn").textContent = send ? "הצמח מגיע עומד, עטוף, וכבר שתול בעציץ." : "הצמח מחכה לכם שתול ומושקה."; $("#adr").hidden = !send; $("#bill").innerHTML = `<li><span>${plural(pieces())}</span><b>${nis(sum())}</b></li>` + (send ? `<li><span>משלוח</span><b>${nis(DELIVERY)}</b></li>` : ""); $("#total").textContent = nis(sum() + (send ? DELIVERY : 0));
  }; bill();
  f.onsubmit = (e) => { e.preventDefault(); const ask = [["name", who.name.trim().length > 1, "חסר שם"], ["phone", /^0\d{8,9}$/.test(who.phone.replace(/[\s-]/g, "")), "מספר הטלפון לא נראה שלם"], ["address", who.way === "pickup" || who.address.trim().length > 4, "חסרה כתובת למשלוח"]], bad = ask.find((m) => !m[1]); for (const [n, ok] of ask) { const q = f.elements[n]; if (ok) { q.removeAttribute("aria-invalid"); q.removeAttribute("aria-describedby"); } else { q.setAttribute("aria-invalid", "true"); q.setAttribute("aria-describedby", "err"); } }
    if (bad) { $("#err").textContent = bad[2]; f.elements[bad[0]].focus(); return; } const total = $("#total").textContent, d = ds.find((x) => x.id === who.day).name; v.innerHTML = `<h2 tabindex="-1">כאן עוברים לתשלום</h2><p style="margin-block-start:14px">${who.way === "pickup" ? "איסוף" : "משלוח"}: ${d}, ${who.time}.</p><p style="margin-block-start:10px">בחנות אמיתית נפתח עכשיו עמוד התשלום המאובטח של חברת הסליקה, על סך ${total}. זו חנות הדגמה: לא חויבתם, ולא נשלחה הזמנה.</p><button class="go" type="button" id="again" style="margin-block-start:20px">חזרה לסל</button>`; $("#again").onclick = () => { drawBag(); $("#v-bag h2").focus(); }; v.scrollTop = 0; $("h2", v).focus(); };
}

/* ---------- start ---------- */
addEventListener("resize", place); calm.addEventListener("change", () => { if (calm.matches) playing = false; bar(); place(); }); show(VIEWS.includes(location.hash.slice(1)) ? location.hash.slice(1) : "home", false); if (playing) time = 2.2; place(); dots();
window.__t = { get view() { return view; }, get cart() { return cart; }, get state() { return { face, spot, id, colour, count, told, time, playing, seen, sun: seenSun.join("|") }; }, set time(t) { playing = false; time = t; bar(); wake(); }, fit: (i, s, f) => fit(lit, i, s, f), best: (i, f) => best(lit, i, f), sunOf: (i, s, f) => sun(lit, i, s, f), sum, days, idle: () => mix >= 1 && !!seen };
