// One bean, one flame. The roast (0..1) decides everything on the page: the bean, the colour, the words.
import { scene } from "./scene.js";
const $ = (q) => document.querySelector(q), root = document.documentElement, body = document.body, calm = matchMedia("(prefers-reduced-motion: reduce)").matches, PRICE = 58;
const mix = (a, b, t) => a + (b - a) * t, cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ss = (a, b, x) => ((x = cl((x - a) / (b - a))), x * x * (3 - 2 * x));
const BG = [[0, 169, 185, 133], [0.2, 226, 196, 120], [0.42, 228, 163, 88], [0.7, 210, 122, 58]], RED = [[0.68, 164, 64, 34], [1, 104, 32, 26]], TEMP = [[0, 25], [0.18, 150], [0.33, 197], [0.66, 214], [1, 238]];
const along = (T, x) => { let i = 1; while (i < T.length - 1 && x > T[i][0]) i++; const a = T[i - 1], b = T[i], t = cl((x - a[0]) / (b[0] - a[0])); return a.slice(1).map((v, k) => mix(v, b[k + 1], t)); };
const KIND = [[0.09, "פול ירוק", "עוד לא קפה. הזיזו את האש."], [0.33, "מתחמם", "ריח של דשא ולחם קלוי."], [0.5, "קלייה בהירה", "הדרים, יסמין, חמיצות עדינה."], [0.74, "קלייה בינונית", "שוקולד, אגוז לוז, קרמל."], [1.1, "קלייה כהה", "קקאו מריר, עשן, גוף מלא."]];
const st = { want: 0, r: 0, mode: "roast", t: 0, bag: 0, mx: 0, my: 0, tx: 0, ty: 0, jolt: 0, heat: 0, red: 0 };
let shown = "", said = "";
const say = (t) => { if (t !== said) $("#say").textContent = said = t; };
function paint() {
  const o = along(BG, st.r), d = along(RED, st.r), c = o.map((v, i) => Math.round(mix(v, d[i], st.red))), light = st.red > 0.5, // past the second crack the whole page turns red, quickly, so words stay readable at any roast
     [, name, taste] = KIND.find((k) => st.r < k[0]), deg = Math.round(along(TEMP, st.r)[0]), ready = st.r >= 0.33;
  root.style.setProperty("--bg", `rgb(${c})`); root.style.setProperty("--ink", light ? "#fff3e0" : "#1f120b"); root.style.setProperty("--flame", light ? FL[1] : FL[0]);
  $("#deg span").textContent = deg + "°"; const key = name + st.mode + ready;
  if (key !== shown) {
    shown = key; const done = st.mode === "done"; $("#name").textContent = done ? "הקפה שלכם מוכן" : name; $("#taste").textContent = done ? `${name}, 250 גרם פולים, ${PRICE} ₪` : taste;
    $("#go").textContent = done ? "להוסיף לסל" : "לטחון ולמזוג"; $("#go").setAttribute("aria-disabled", !done && !ready); [...document.querySelectorAll(".ticks span")].forEach((e, i) => e.classList.toggle("on", i === (st.r < 0.33 ? 0 : st.r < 0.5 ? 1 : st.r < 0.74 ? 2 : 3)));
    $("#r").setAttribute("aria-valuetext", `${name}, ${deg} מעלות`);
  }
}
const flame = (c) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'><path fill='${c}' d='M13 1c1 4-5 6-5 12 0 1 .4 2 1 2.700C8.500 13 11 12 11.500 9.500 14 11.500 15 14 14 17c2-.6 2.700-2.500 2.500-4.500C19 15 19.500 17 19 18.500 18 21.500 15.500 23 12 23s-7-2.500-7-7C5 9 12 8 13 1z'/></svg>`)}")`, FL = [flame("#fff3e0"), flame("#7a2418")];
const R = $("#r"); R.addEventListener("input", () => { st.want = R.value / 1000; say(""); });
R.addEventListener("change", () => say(`${$("#name").textContent}. ${$("#taste").textContent}`));
addEventListener("pointermove", (e) => { st.mx = (e.clientX / innerWidth) * 2 - 1; st.my = (e.clientY / innerHeight) * 2 - 1; });
function mode(m) { st.mode = m; st.t = 0; body.classList.toggle("busy", m === "pour"); body.classList.toggle("poured", m !== "roast"); shown = ""; paint(); flat(); }
const last = { at: null };
function add() { st.bag++; $("#bag span").textContent = st.bag; last.name = KIND.find((k) => st.r < k[0])[1]; const L = (last.all ||= new Map()); L.set(last.name, (L.get(last.name) || 0) + 1); open(); }
function open() { const L = [...(last.all || new Map())]; $("#lines").replaceChildren(); const el = (t, c, ...k) => { const n = document.createElement(t); if (c) n.className = c; n.append(...k); return n; }; if (!L.length) $("#lines").append(el("p", "note", "הסל עוד ריק.")); for (const [n, q] of L) $("#lines").append(el("div", "row", el("span", "", n, el("small", "", `250 גרם × ${q}`)), el("span", "", `${PRICE * q} ₪`))); if (L.length) $("#lines").append(el("div", "sum", el("span", "", "סה״כ"), el("span", "", `${PRICE * st.bag} ₪`))); $("#cart").showModal(); }
$("#go").onclick = () => { if (st.mode === "done") return add(); if (st.r < 0.33 || st.want < 0.33) return say("הפול עדיין ירוק. הזיזו את האש כדי לקלות."); st.want = st.r; mode(calm || !gl ? "done" : "pour"); if (st.mode === "done") say("הקפה מוכן"); };
$("#again").onclick = () => { st.want = 0; R.value = 0; mode("roast"); R.focus({ preventScroll: true }); };
$("#bag").onclick = open; $("#shut").onclick = () => $("#cart").close(); $("#cart").onclick = (e) => { if (e.target === $("#cart")) $("#cart").close(); };
const flat = () => { if (!body.classList.contains("nogl")) return; const f = $("#flat"), s = st.mode === "roast" ? `${Math.round(st.r * 8)}.webp` : "cup.webp"; if (f.dataset.s !== s) { f.dataset.s = s; f.src = window.__SRC ? __SRC(s) : `img/${s}`; f.alt = st.mode === "roast" ? "פול קפה" : "כוס אספרסו"; } };
let gl = null; try { gl = scene($("#gl"), window.__SRC || ((n) => `${n.startsWith("c") ? "cup" : "img"}/${n}`)); } catch (e) { console.warn(e.message); } if (!gl) body.classList.add("nogl");
let was = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - was) / 1000); was = now; const k = 1 - Math.exp(-dt * 9), r0 = st.r; st.r += (st.want - st.r) * (calm ? 1 : k); if (Math.abs(st.want - st.r) < 0.0004) st.r = st.want;
  for (const c of [0.4, 0.695]) if (r0 < c && st.r >= c && !calm) st.jolt = 1; st.jolt *= Math.exp(-dt * 6); st.red = calm ? +(st.r > 0.695) : cl(st.red + (st.r > 0.695 ? dt : -dt) * 4); st.heat += ((st.r > 0.3 ? 1 : 0) - st.heat) * dt * 2;
  st.tx += (st.mx - st.tx) * (1 - Math.exp(-dt * 4)); st.ty += (st.my - st.ty) * (1 - Math.exp(-dt * 4)); st.t += dt;
  if (st.mode === "pour" && st.t > 6.3) { mode("done"); say("הקפה מוכן"); st.t = 99; $("#go").focus({ preventScroll: true }); }
  paint(); flat(); if (gl && !window.__norender) gl.draw(st, now / 1000, calm); requestAnimationFrame(frame);
}
window.__st = st; paint(); requestAnimationFrame(frame);
void ss;
