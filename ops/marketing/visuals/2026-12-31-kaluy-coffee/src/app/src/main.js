// An order for one coffee: which drink, how dark, made in front of you, which milk, how much sugar. The roast (0..1) decides the bean, the colour and the words.
import { scene, STEPS, GLASS } from "./scene.js"; import { shop } from "./shop.js";
const $ = (q) => document.querySelector(q), $$ = (q) => [...document.querySelectorAll(q)], root = document.documentElement, body = document.body, calm = matchMedia("(prefers-reduced-motion: reduce)").matches, BEANS = 58;
const mix = (a, b, t) => a + (b - a) * t, cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), sh = (n) => `${n} ₪`, src = window.__SRC || ((n) => `${/^[pd]_?\d|^d_/.test(n) ? "cup" : /^t_/.test(n) ? "turn" : "img"}/${n}`);
const BG = [[0, 169, 185, 133], [0.2, 226, 196, 120], [0.42, 228, 163, 88], [0.7, 210, 122, 58]], RED = [[0.68, 164, 64, 34], [1, 104, 32, 26]], TEMP = [[0, 25], [0.18, 150], [0.33, 197], [0.66, 214], [1, 238]];
const along = (T, x) => { let i = 1; while (i < T.length - 1 && x > T[i][0]) i++; const a = T[i - 1], b = T[i], t = cl((x - a[0]) / (b[0] - a[0])); return a.slice(1).map((v, k) => mix(v, b[k + 1], t)); };
const KIND = [[0.09, "פול ירוק", "עוד לא קפה. הזיזו את האש."], [0.33, "מתחמם", "ריח של דשא ולחם קלוי."], [0.5, "קלייה בהירה", "הדרים, יסמין, חמיצות עדינה."], [0.74, "קלייה בינונית", "שוקולד, אגוז לוז, קרמל."], [1.1, "קלייה כהה", "קקאו מריר, עשן, גוף מלא."]], kind = () => KIND.find((k) => st.r < k[0]);
// id, name, what is in it, price, group, page colour, what joins the coffee
const MENU = [
  ["espresso", "אספרסו", "מנה אחת, קצרה וחזקה.", 10, 0, [222, 164, 104]], ["double", "אספרסו כפול", "שתי מנות באותה כוס.", 12, 0, [214, 148, 88]], ["americano", "אמריקנו", "אספרסו עם מים חמים.", 13, 0, [214, 180, 138], "water"],
  ["macchiato", "מקיאטו", "אספרסו עם מעט קצף חלב.", 12, 1, [231, 197, 152], "milk"], ["cortado", "קורטדו", "אספרסו וחלב חם, בערך חצי־חצי.", 14, 1, [221, 176, 130], "milk"], ["flat", "פלאט וייט", "אספרסו כפול, חלב וקצף דק.", 16, 1, [228, 196, 160], "milk"], ["cappuccino", "קפוצ'ינו", "ההפוך של כולם: חלב חם והרבה קצף.", 15, 1, [231, 182, 134], "milk"], ["latte", "לאטה", "הרבה חלב, מעט קצף.", 17, 1, [238, 212, 176], "milk"], ["mocha", "מוקה", "אספרסו, שוקולד וחלב.", 18, 1, [211, 158, 128], "milk"],
  ["iceamericano", "אייס אמריקנו", "אספרסו, מים קרים וקרח.", 15, 2, [166, 195, 196], "water"], ["icelatte", "אייס לאטה", "אספרסו, חלב קר וקרח.", 18, 2, [184, 207, 198], "milk"], ["affogato", "אפוגטו", "כדור גלידת וניל, ומעליו אספרסו חם.", 22, 2, [239, 213, 148]],
].map(([id, name, taste, price, group, bg, join]) => ({ id, name, taste, price, group, bg, join })), GROUPS = ["בלי חלב", "עם חלב", "קרים וקינוח"];
const MILK = [["חלב רגיל", 0, [1, 1, 1]], ["שיבולת שועל", 3, [1, 0.945, 0.85]], ["שקדים", 3, [0.985, 0.955, 0.90]], ["סויה", 3, [1, 0.965, 0.88]]], SUGAR = ["בלי סוכר", "חצי כפית סוכר", "כפית סוכר", "כפית וחצי סוכר", "2 כפיות סוכר", "2.5 כפיות סוכר", "3 כפיות סוכר"], HALF = ["בלי", "½", "1", "\u200e1½\u200e", "2", "\u200e2½\u200e", "3"], FOAM = ["בלי קצף", "מעט קצף", "קצף רגיל", "הרבה קצף"], SHIP = [["איסוף", 0], ["משלוח", 15]];
// centimetres of foam in the glass: as usual for this drink, and the most there is room for. It is a slide, not four boxes
const CM = { macchiato: [1, 1.7], cortado: [0.3, 1.9], flat: [0.4, 2.5], cappuccino: [2.5, 3.8], latte: [1.3, 3.4], mocha: [1, 2.6] }, froth = () => { const [u, m] = CM[st.drink], f = st.foam; return (f <= 1 ? f * 0.45 * u : f <= 2 ? mix(0.45, 1, f - 1) * u : mix(u, m, f - 2)).toFixed(1); }, foamAt = () => (st.foam < 0.15 ? 0 : Math.max(1, Math.round(st.foam))), foamName = () => FOAM[foamAt()];
const st = { foam: 2, fo: 2, foamed: false, mode: "menu", t: 0, cur: 6, pos: 6, drink: "cappuccino", want: 0, r: 0, milkId: -1, milk: [1, 1, 1], pour: 0, sugar: 0, spoons: [], ship: 0, bag: false, bagged: 0, made: false, floor: -0.6, mx: 0, my: 0, tx: 0, ty: 0, jolt: 0, heat: 0, red: 0, bg: null };
const D = () => MENU.find((d) => d.id === st.drink), price = () => D().price + (st.milkId > 0 ? MILK[st.milkId][1] : 0) + (st.bag ? BEANS : 0) + (st.mode === "sum" ? SHIP[st.ship][1] : 0), has = { foam: () => st.drink in CM, milk: () => D().join === "milk", sugar: () => st.drink !== "affogato" };
// the steps that happen by themselves: how long, what the page says, the big number behind
const MAKE = {
  grind: { len: 2.75, name: "טוחנים", taste: "כל הפול הופך לקפה טחון, ישר לידית.", num: 18, unit: "g", from: 0.9, to: 2.6 },
  tamp: { len: 1.95, name: "מהדקים", taste: "לוחצים חזק, עד שהקפה חלק ואחיד.", num: 15, unit: "kg", from: 0.6, to: 1.1 },
  brew: { len: 3.95, name: "מוזגים", taste: "מים חמים בלחץ גבוה, בערך 25 שניות.", num: 25, unit: "s", from: 1.1, to: 3.1 },
  water: { len: 3.1, name: "מוסיפים מים", taste: "עד שזה בדיוק אמריקנו." },
};
let shown = "", said = "", S1 = null;
const say = (t) => { if (t !== said) $("#say").textContent = said = t; };
const next = () => { const m = st.mode; if (m === "menu") return "roast"; if (m === "roast") return "grind"; if (m === "grind") return "tamp"; if (m === "tamp") return "brew"; if (m === "brew" && D().join === "water") return "water"; if (["brew", "water"].includes(m) && has.milk()) return "milk"; if (m === "milk" && has.foam()) return "foam"; if (["brew", "water", "milk", "foam"].includes(m) && has.sugar()) return "sugar"; return "sum"; };
const UI = [["menu", "משקה"], ["roast", "קלייה"], ["grind", "הכנה"], ["milk", "חלב"], ["foam", "קצף"], ["sugar", "סוכר"], ["sum", "סיכום"]], ui = (m) => (["tamp", "brew", "water"].includes(m) ? "grind" : m);
const poured = () => st.milkId >= 0 && st.pour > 2.9;
function words() {
  const m = st.mode, d = D(), k = kind(), a = MAKE[m]; if (a) return { name: a.name, taste: a.taste, go: "" };
  if (m === "menu") return { name: d.name, taste: d.taste, go: "לבחור", num: d.price + "₪" };
  if (m === "roast") return { name: k[1], taste: k[2], go: "להכין לי", off: st.r < 0.33, num: Math.round(along(TEMP, st.r)[0]) + "°" };
  if (m === "milk") return { name: st.milkId < 0 ? "איזה חלב?" : MILK[st.milkId][0], taste: st.milkId < 0 ? "חלב צמחי: עוד 3 ₪." : st.milkId ? "עוד 3 ₪." : "בלי תוספת מחיר.", go: "להמשיך", off: !poured() };
  if (m === "foam") { const c = froth(); return { name: st.foamed ? foamName() : "כמה קצף?", taste: st.foam === 2 ? `${c} ס״מ. ככה עושים ${d.name}.` : +c ? `${c} ס״מ, בדיוק כמו בכוס שלפניכם.` : "רק חלב חם, חלק.", go: "להמשיך", num: +c ? c : "0", unit: "cm" }; }
  if (m === "sugar") return { name: st.sugar ? SUGAR[st.sugar] : "כמה סוכר?", taste: st.sugar ? "אפשר לדייק בחצאי כפית." : "אפשר גם בלי.", go: st.sugar ? "להמשיך" : "בלי סוכר", num: st.sugar ? HALF[st.sugar] : "" };
  return { name: d.name, taste: [k[1], has.milk() && MILK[Math.max(0, st.milkId)][0], has.foam() && foamName(), has.sugar() && SUGAR[st.sugar], st.bag && "שקית פולים"].filter(Boolean).join(", "), go: `להוסיף לסל, ${sh(price())}`, num: "" };
}
function paint(dt = 1) {
  const page = S1?.page(), o = along(BG, st.r), d = along(RED, st.r), aim = page ? page : st.mode === "menu" ? D().bg : o.map((v, i) => mix(v, d[i], st.red)), k = !page && st.mode === "roast" && st.t > 0.6 ? 1 : 1 - Math.exp(-dt * 7), light = page ? S1.light() : st.mode !== "menu" && st.red > 0.5;
  st.bg = st.bg && !calm ? st.bg.map((v, i) => mix(v, aim[i], k)) : aim.slice(); root.style.setProperty("--bg", `rgb(${st.bg.map(Math.round)})`); root.style.setProperty("--ink", light ? "#fff3e0" : "#1f120b"); root.style.setProperty("--flame", light ? FL[1] : FL[0]); root.style.setProperty("--foam", light ? FL[3] : FL[2]);
  const w = words(), a = MAKE[st.mode], n = a ? (a.num ? String(Math.round(a.num * cl((st.t - a.from) / (a.to - a.from)))) : "") : String(w.num ?? ""), unit = a?.unit || w.unit || (n.endsWith("₪") ? "₪" : ""); if ($("#deg").dataset.n !== n + unit) { $("#deg").dataset.n = n + unit; $("#deg span").textContent = n.replace("₪", ""); $("#deg small").textContent = unit; }
  const key = [st.mode, w.name, w.taste, w.go, w.off, w.num, st.milkId, st.sugar, st.ship, st.bag, st.made, price()].join("|"); if (key === shown) return; shown = key; const S = UI.findIndex((u) => u[0] === ui(st.mode)), kd = kind();
  body.dataset.mode = st.mode; body.classList.toggle("busy", !!a); $("#name").textContent = w.name; $("#taste").textContent = w.taste; $("#go").textContent = w.go; $("#go").setAttribute("aria-disabled", !!w.off); $("#total").textContent = sh(price());
  $("#r").setAttribute("aria-valuetext", `${kd[1]}, ${Math.round(along(TEMP, st.r)[0])} מעלות`); if (st.mode === "foam") $("#f").setAttribute("aria-valuetext", `${foamName()}, ${froth()} סנטימטר`); $$(".froth .ticks span").forEach((e, i) => e.classList.toggle("on", i === foamAt())); $$(".fire .ticks span").forEach((e, i) => e.classList.toggle("on", i === (st.r < 0.33 ? 0 : st.r < 0.5 ? 1 : st.r < 0.74 ? 2 : 3)));
  const val = [D().name, st.r >= 0.33 ? kd[1].replace("קלייה ", "") : "", st.made ? "מוכן" : "", st.milkId >= 0 ? MILK[st.milkId][0].replace("חלב ", "") : "", foamName().replace("קצף", "").trim(), st.mode === "sum" || st.sugar ? HALF[st.sugar] : "", ""];
  $$(".steps li").forEach((e, i) => { e.hidden = (i === 3 && !has.milk()) || (i === 4 && !has.foam()) || (i === 5 && !has.sugar()); const b = e.firstChild; b.className = i === S ? "on" : i < S ? "was" : ""; b.disabled = i >= S || i === 2; b.lastChild.textContent = i <= S && !(i === S && i > 1) ? val[i] : ""; if (i === S) b.setAttribute("aria-current", "step"); else b.removeAttribute("aria-current"); });
  const on = (q, i) => $$(q).forEach((e, j) => { e.setAttribute("aria-checked", i === j); e.tabIndex = j === Math.max(0, i) ? 0 : -1; }); on("#milk button", st.milkId); on("#sugar button", st.sugar); on("#ship button", st.ship); on("#shelf button", st.cur); $("#beans").setAttribute("aria-pressed", st.bag); $$("#groups button").forEach((e, i) => e.setAttribute("aria-pressed", i === D().group)); measure();
}
const flame = (c) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'><path fill='${c}' d='M13 1c1 4-5 6-5 12 0 1 .4 2 1 2.700C8.500 13 11 12 11.500 9.500 14 11.500 15 14 14 17c2-.6 2.700-2.500 2.500-4.500C19 15 19.500 17 19 18.500 18 21.500 15.500 23 12 23s-7-2.500-7-7C5 9 12 8 13 1z'/></svg>`)}")`, froths = (c) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='${c}'><circle cx='8' cy='14' r='5.500'/><circle cx='17' cy='12' r='4'/><circle cx='12' cy='5.500' r='3'/><circle cx='17' cy='19.500' r='2'/></svg>`)}")`, FL = [flame("#fff3e0"), flame("#7a2418"), froths("#fff3e0"), froths("#7a2418")];
// where things stand: on a wide page just above the controls, on a phone above the words
let floor = -0.6; const measure = () => { const tall = innerWidth / innerHeight < 0.8, e = tall || st.mode === "menu" ? $(".txt") : $(".foot"), y = e.getBoundingClientRect().top - (tall ? 14 : 10); floor = 1 - (2 * y) / innerHeight; }; addEventListener("resize", () => { measure(); st.floor = floor; });

// the shelf of drinks: the chosen one in the middle, large; the rest beside it, in their true sizes
MENU.forEach((d, i) => { const b = document.createElement("button"); b.type = "button"; b.setAttribute("role", "radio"); b.setAttribute("aria-label", `${d.name}, ${sh(d.price)}`); const m = new Image(); m.src = src(`m_${d.id}.webp`); m.alt = ""; m.draggable = false; const hit = document.createElement("i"), g = GLASS[d.id][0][0]; hit.style.width = `${(({ 2.55: 2, 3.15: 2.64, 4.7: 2.48, 3: 3 })[g] / (1.248 * g)) * 100}%`; b.append(m, hit); // only the glass itself takes the click, not the clear picture around it
  b.onclick = (e) => { if (!moved || !e.detail) choose(i); }; b.onfocus = () => { if (b.matches(":focus-visible")) choose(i); }; $("#shelf").append(b); });
GROUPS.forEach((n, i) => { const b = document.createElement("button"); b.type = "button"; b.textContent = n; b.onclick = () => choose(MENU.findIndex((d) => d.group === i)); $("#groups").append(b); });
const F = $("#f"); F.addEventListener("input", () => { st.foam = F.value / 100; st.foamed = true; paint(); }); F.addEventListener("change", () => say(`${foamName()}, ${froth()} סנטימטר`));
function choose(i, quiet) { i = cl(i, 0, MENU.length - 1); if (MENU[i].id !== st.drink) { st.milkId = -1; st.pour = 0; st.made = false; st.foam = st.fo = 2; st.foamed = false; F.value = 200; } st.cur = i; st.drink = MENU[i].id; paint(); if (!quiet) say(`${MENU[i].name}, ${sh(MENU[i].price)}. ${MENU[i].taste}`); }
function shelf(dt) {
  if (st.mode !== "menu" || S1.st.view !== "coffee") return; const W = innerWidth, H = innerHeight, tall = W / H < 0.8, U = Math.min(tall ? W * 0.175 : W * 0.075, ((1 - floor) / 2 * H - (tall ? 74 : 60)) / 5.1); if (!drag) st.pos += (st.cur - st.pos) * (calm ? 1 : 1 - Math.exp(-dt * 9)); const base = ((1 - floor) / 2) * H;
  $$("#shelf button").forEach((b, i) => { const d = i - st.pos, a = Math.abs(d), n = Math.min(1, a), s = mix(1, 0.52, n * n * (3 - 2 * n)), x = -Math.sign(d) * (n * 2.75 + Math.max(0, a - 1) * 1.72) * U, g = GLASS[MENU[i].id][0][0], h = 1.56 * g * U; b.style.cssText = `width:${h * 0.8}px;height:${h}px;transform:translate(${W / 2 + x - h * 0.4}px,${base - h * (1 - 0.10)}px) scale(${s});z-index:${20 - Math.round(a)}`; });
}
let drag = null, moved = false; const shelfEl = $("#shelf");
shelfEl.addEventListener("pointerdown", (e) => { drag = { x: e.clientX, p: st.pos }; moved = false; });
addEventListener("pointermove", (e) => { st.mx = (e.clientX / innerWidth) * 2 - 1; st.my = (e.clientY / innerHeight) * 2 - 1; if (!drag) return; const dx = e.clientX - drag.x; if (Math.abs(dx) > 8) moved = true; if (moved) { st.pos = cl(drag.p + dx / Math.max(90, innerWidth * 0.12), -0.3, MENU.length - 0.7); choose(Math.round(st.pos), true); } });
for (const n of ["pointerup", "pointercancel"]) addEventListener(n, () => { drag = null; });

// groups of choices share one keyboard behaviour: arrows move, right to left
const arrows = (box, pick) => $(box).addEventListener("keydown", (e) => { const B = $$(`${box} [role=radio]`), i = B.indexOf(document.activeElement), s = { ArrowLeft: 1, ArrowDown: 1, ArrowRight: -1, ArrowUp: -1 }[e.key]; const to = e.key === "Home" ? 0 : e.key === "End" ? B.length - 1 : s && i >= 0 ? cl(i + s, 0, B.length - 1) : -1; if (to < 0) return; e.preventDefault(); pick(to); B[to].focus({ preventScroll: true }); });
const pills = (box, list, pick) => { list.forEach((t, i) => { const b = document.createElement("button"); b.type = "button"; b.setAttribute("role", "radio"); b.textContent = t; b.onclick = () => pick(i); $(box).append(b); }); arrows(box, pick); };
const setMilk = (i) => { const first = st.milkId < 0; st.milkId = i; if (first) st.pour = calm || !gl ? 99 : 0.0001; paint(); say(`${MILK[i][0]}${MILK[i][1] ? ", עוד 3 ₪" : ""}`); };
const setSugar = (i) => { const now = performance.now() / 1000; st.spoons = []; for (let k = i - st.sugar; k > 0; k -= 2) st.spoons.push([now + st.spoons.length * 0.95, k === 1]); st.sugar = i; paint(); say(SUGAR[i]); };
pills("#milk", MILK.map((m) => m[0]), setMilk); pills("#sugar", HALF, setSugar); $$("#sugar button").forEach((b, i) => b.setAttribute("aria-label", SUGAR[i])); pills("#ship", ["איסוף מהחנות", "משלוח, 15 ₪"], (i) => { st.ship = i; paint(); }); arrows("#shelf", choose);
$("#beans").onclick = () => { st.bag = !st.bag; paint(); say(st.bag ? "שקית פולים נוספה" : "שקית הפולים הוסרה"); };
const R = $("#r"); R.addEventListener("input", () => { st.want = R.value / 1000; say(""); }); R.addEventListener("change", () => say(`${$("#name").textContent}. ${$("#taste").textContent}`));

function mode(m) {
  if (STEPS.indexOf(m) < STEPS.indexOf("milk")) { st.made = false; if (m !== "water") st.pour = 0; } else st.made = true;
  st.mode = m; st.t = calm || !gl ? 99 : 0; if (m === "roast" || m === "grind") gl?.drink(st.drink); if (m === "water") st.pour = calm || !gl ? 99 : 0.0001; if (m === "milk" && st.milkId >= 0 && !st.pour) st.pour = calm || !gl ? 99 : 0.0001; if (st.made && D().join === "water") st.pour = 99;
  if (m === "sum" && gl) { const o = along(BG, st.r), d = along(RED, st.r); gl.print(kind()[1], Math.round(along(TEMP, st.r)[0]), `rgb(${(st.r > 0.695 ? d : o.map((v) => v * 0.62)).map(Math.round)})`); }
  shown = ""; paint(0); flat(); const w = words(); say(`${w.name}. ${w.taste}`); if (!MAKE[m] && document.activeElement === body) $("#go").focus({ preventScroll: true });
}
const auto = () => { while (MAKE[st.mode] && st.t >= MAKE[st.mode].len) mode(next()); };
$("#go").onclick = () => { const w = words(); if (MAKE[st.mode]) return; if (st.mode === "roast") { if (st.r < 0.33 || st.want < 0.33) return say("הפול עדיין ירוק. הזיזו את האש כדי לקלות."); st.want = st.r; } if (st.mode === "milk" && w.off) return say(st.milkId < 0 ? "בחרו חלב כדי להמשיך." : "רגע, החלב עוד נמזג."); if (st.mode === "sum") return order(); mode(next()); auto(); };
$("#skip").onclick = () => { while (MAKE[st.mode]) mode(next()); $("#go").focus({ preventScroll: true }); };
UI.forEach(([m, n]) => { const li = document.createElement("li"), b = document.createElement("button"), s = document.createElement("span"), v = document.createElement("strong"); s.textContent = n; b.type = "button"; b.append(s, v); b.onclick = () => { mode(m); $("#go").focus({ preventScroll: true }); }; li.append(b); $(".steps").append(li); });
// the cup that was made goes into the cart of the shop, with everything that was chosen for it
function order() {
  const d = D(), l = [{ name: d.name, pic: "mine", note: [kind()[1], has.milk() && MILK[st.milkId][0], has.foam() && `${foamName()}${+froth() ? ` ${froth()} ס״מ` : ""}`, has.sugar() && SUGAR[st.sugar]].filter(Boolean).join(", "), price: d.price + (st.milkId > 0 ? MILK[st.milkId][1] : 0) }];
  if (st.bag) l.push({ name: "שקית פולים", pic: "bag", note: `${kind()[1]}, 250 גרם`, price: BEANS }); if (st.ship) l.push({ name: "משלוח הקפה", fee: true, price: SHIP[1][1] }); S1.coffee(l, `m_${st.drink}.webp`); clean();
}
function clean() { Object.assign(st, { want: 0, r: 0, red: 0, milkId: -1, pour: 0, foam: 2, fo: 2, foamed: false, sugar: 0, spoons: [], bag: false, ship: 0, made: false }); F.value = 200; R.value = 0; mode("menu"); }
const flat = () => { if (!body.classList.contains("nogl")) return; const f = $("#flat"), s = st.mode === "menu" ? "" : st.mode === "roast" ? `${Math.round(st.r * 8)}.webp` : st.mode === "grind" ? "grind.webp" : st.mode === "tamp" ? "tamp.webp" : `m_${st.drink}.webp`; f.hidden = !s; if (s && f.dataset.s !== s) { f.dataset.s = s; f.src = src(s); f.alt = st.mode === "roast" ? "פול קפה" : D().name; } };
let gl = null; try { gl = scene($("#gl"), src); } catch (e) { console.warn(e.message); } if (!gl) body.classList.add("nogl");
S1 = shop({ src, calm, say, reset: clean, enter: () => { shown = ""; paint(0); measure(); st.floor = floor; } });
let was = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - was) / 1000); was = now; const k = 1 - Math.exp(-dt * 9), r0 = st.r, e = 1 - Math.exp(-dt * 5); st.r += (st.want - st.r) * (calm ? 1 : k); if (Math.abs(st.want - st.r) < 0.0004) st.r = st.want;
  for (const c of [0.4, 0.695]) if (r0 < c && st.r >= c && !calm) st.jolt = 1; st.jolt *= Math.exp(-dt * 6); st.red = calm ? +(st.r > 0.695) : cl(st.red + (st.r > 0.695 ? dt : -dt) * 4); st.heat += ((st.r > 0.3 ? 1 : 0) - st.heat) * dt * 2;
  st.tx += (st.mx - st.tx) * (1 - Math.exp(-dt * 4)); st.ty += (st.my - st.ty) * (1 - Math.exp(-dt * 4)); const fast = window.__speed || 1; st.t += dt * fast; if (st.pour > 0) st.pour += dt * fast; const m = MILK[Math.max(0, st.milkId)][2]; st.milk = st.milk.map((v, i) => mix(v, m[i], calm ? 1 : e)); st.fo = calm ? st.foam : mix(st.fo, st.foam, 1 - Math.exp(-dt * 11)); st.floor = calm ? floor : mix(st.floor, floor, e); st.bagged = calm ? +st.bag : mix(st.bagged, +st.bag, 1 - Math.exp(-dt * 8)); 
  auto(); paint(dt); flat(); shelf(dt); S1.tick(dt); if (gl && S1.st.view === "coffee" && !window.__norender) gl.draw(st, now / 1000, calm); requestAnimationFrame(frame);
}
S1.read(); window.__shop = S1; window.__st = st; window.__go = mode; window.__choose = choose; paint(); st.floor = floor; document.fonts?.ready.then(measure); requestAnimationFrame(frame);
