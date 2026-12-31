// The shop around the coffee: a counter where every product stands at one true scale (pixels per centimetre). A view only says where each product stands; they glide there.
const $ = (q) => document.querySelector(q), $$ = (q) => [...document.querySelectorAll(q)], cl = (x, a, b) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
export const money = (n) => `${n.toLocaleString("en-US")} ₪`;
const el = (t, c, ...k) => { const n = document.createElement(t); if (c) n.className = c; n.append(...k); return n; };
const button = (c, text, on) => { const b = el("button", c, text); b.type = "button"; b.onclick = on; return b; };
// picture, its width in cm, height / width, where the floor is and where the middle is (parts of the picture), the product itself inside the picture (left, top, right, bottom)
const PIC = {
  pro: ["", 58, 1, 0.866, 0.51, [0.154, 0.079, 0.866, 0.93]], home: ["", 50, 1, 0.856, 0.5, [0.226, 0.078, 0.775, 0.911]], auto: ["", 56, 1, 0.844, 0.49, [0.153, 0.108, 0.826, 0.915]],
  grinder: ["s_grinder.avif", 50, 1, 0.885, 0.5, [0.3, 0.089, 0.666, 0.918]], tamper: ["s_tamper.avif", 15, 1, 0.694, 0.5, [0.325, 0.35, 0.675, 0.74]], scale: ["s_scale.avif", 24, 0.6667, 0.69, 0.49, [0.065, 0.325, 0.905, 0.903]], jug: ["s_jug.avif", 19, 0.909, 0.83, 0.45, [0.133, 0.226, 0.78, 0.867]], cups: ["s_cups.avif", 22, 0.6667, 0.71, 0.5, [0.17, 0.25, 0.83, 0.85]],
  bag: ["bag.webp", 24, 1.3333, 0.885, 0.5, [0.144, 0.155, 0.857, 0.895]], cup: ["m_cappuccino.webp", 10.2, 1.25, 0.965, 0.5, [0.16, 0.27, 0.84, 0.98]], cup2: ["m_cappuccino.webp", 10.2, 1.25, 0.965, 0.5, [0.16, 0.27, 0.84, 0.98]], latte: ["m_latte.webp", 10.2, 1.25, 0.955, 0.5, [0.28, 0.28, 0.72, 0.97]], mine: ["m_cappuccino.webp", 10.2, 1.25, 0.965, 0.5, [0.16, 0.27, 0.84, 0.98]], hold: ["tamp.webp", 15, 0.846, 0.86, 0.75, [0.18, 0.3, 0.96, 0.92]],
};
for (let i = 0; i < 13; i++) PIC[`d${i}`] = ["m_double.webp", 6.4, 1.25, 0.965, 0.5, [0.16, 0.27, 0.84, 0.98]];
const COLOR = [["קרם", "#e4d8bf"], ["אדום", "#b8432b"], ["שחור", "#2b2522"]];
const MACHINE = {
  home: { name: "קומפקטית", full: "מכונה קומפקטית", how: "ידנית", price: 2400, w: 18, h: 33, color: 1, manual: true }, pro: { name: "מקצועית", full: "מכונה מקצועית", how: "ידנית", price: 6900, w: 30, h: 41, color: 0, manual: true }, auto: { name: "אוטומטית", full: "מכונה אוטומטית", how: "לחיצה אחת", price: 4200, w: 25, h: 41, color: 2 },
};
// every tool answers the one thing people are not sure about
const TOOL = {
  grinder: { name: "מטחנה", price: 1450, num: "17", unit: "cm", head: "תופסת 17 ס״מ על השיש", text: "מטחנת פולים, גובה 40 ס״מ.", s: 9.6 }, scale: { name: "משקל", price: 240, num: "0.1", unit: "g", head: "מדויק לעשירית הגרם", text: "משקל קפה, עד 2 ק״ג.", s: 21 }, tamper: { name: "מהדק", price: 180, num: "53", unit: "mm", head: "מתאים לשתי המכונות הידניות", text: "מהדק נירוסטה עם ידית אגוז, 53 מ״מ.", s: 26 },
  jug: { name: "קנקן", price: 120, num: "2", unit: "", head: "מספיק לשתי כוסות", text: "קנקן הקצפה מנירוסטה, 600 מ״ל.", s: 20.5 }, cups: { name: "כוסות", price: 90, num: "2", unit: "", head: "אספרסו כפול נכנס בדיוק", text: "זוג כוסות פורצלן, 80 מ״ל כל אחת.", s: 23 }, bag: { name: "פולים", price: 58, num: "13", unit: "", head: "מספיק ל־13 כוסות", text: "שקית פולים בקלייה כהה, 250 גרם. אספרסו כפול הוא 18 גרם.", s: 13 },
};
const PAGE = { home: [236, 198, 146], machines: [223, 224, 198], machine: [141, 51, 35], tools: [185, 196, 164], cart: [141, 51, 35] }, CHIPS = [["הכול", () => true], ["אני מכין לבד", (m) => m.manual], ["שתכין בשבילי", (m) => !m.manual], ["עד 20 ס״מ רוחב", (m) => m.w <= 20]];
const TITLE = { home: "קלוי", machines: "מכונות קפה", tools: "ציוד לקפה", cart: "הסל שלכם", coffee: "להזמין קפה" };

export function shop({ src, calm, enter, reset, say }) {
  const sh = { view: "", id: "pro", tool: "jug", gap: 52, chip: 0, cart: [], color: Object.fromEntries(Object.entries(MACHINE).map(([k, m]) => [k, m.color])), ang: { pro: 0, home: 0, auto: 0 }, aim: { pro: 0, home: 0, auto: 0 } }, stage = $("#stage"), item = {}; let W = 0, H = 0, tall = false, q = 1, L = {};
  // ---- products
  const films = {}, film = (id, c, i) => { const n = `t_${id}_${c}${String(i).padStart(2, "0")}.avif`; if (!films[n]) { const m = (films[n] = new Image()); m.decoding = "async"; m.onload = () => { m.ok = true; item[id].drawn = ""; }; m.src = src(n); } return films[n]; };
  for (const [id, [file, w, h, , , box]] of Object.entries(PIC)) {
    const n = el("div", "p"), art = id in MACHINE ? el("canvas") : new Image(), hit = el("i"); if (id in MACHINE) art.width = art.height = 1000; else { art.alt = ""; art.draggable = false; art.src = src(file); if (/^(cup|cup2|latte|mine|d\d+|bag|hold)$/.test(id)) n.classList.add("flat"); }
    if (id === "bag") n.append(el("div", "lab", el("b", "", "קלוי"), el("em", "", "227°"), el("span", "", "קלייה כהה"))); if (id === "bag") n.style.setProperty("--m", `url(${src(file)})`);
    n.style.setProperty("--fl", `${(1 - PIC[id][3]) * 100}%`); n.style.width = `${w * 10}px`; n.style.height = `${w * h * 10}px`; hit.style.cssText = `left:${box[0] * 100}%;top:${box[1] * 100}%;right:${(1 - box[2]) * 100}%;bottom:${(1 - box[3]) * 100}%`; n.prepend(art); n.append(hit); hit.onclick = () => press(id); stage.append(n); item[id] = { n, art, hit, x: 0, y: 0, s: 1, o: 0, drawn: "" };
  }
  const press = (id) => { const v = sh.view; if (dragged) return; if (v === "home") go(id in MACHINE ? "machines" : ["cup", "latte", "bag"].includes(id) ? "coffee" : "tools"); else if (v === "machines") go("machine", id); else if (v === "tools" && id in TOOL) go("tools", id); };
  function turn(id) {   // the machine from the nearest of its 36 sides, mixed with the next one only for a moment
    const it = item[id], c = "abc"[sh.color[id]], a = (((-sh.ang[id] / 10) % 36) + 36) % 36, i = Math.floor(a) % 36, f = cl((a - Math.floor(a) - 0.3) / 0.4, 0, 1), A = film(id, c, i), B = f > 0 ? film(id, c, (i + 1) % 36) : A, near = f < 0.5 ? A : B, key = `${c}${i}${A.ok}${B.ok}${f.toFixed(2)}`; if (it.drawn === key || !(A.ok || B.ok)) return; it.drawn = key;
    const g = it.art.getContext("2d"); g.globalCompositeOperation = "copy"; g.globalAlpha = 1; if (!(A.ok && B.ok) || f === 0 || f === 1) return g.drawImage(near.ok ? near : A.ok ? A : B, 0, 0, 1000, 1000); g.globalAlpha = 1 - f; g.drawImage(A, 0, 0, 1000, 1000); g.globalCompositeOperation = "lighter"; g.globalAlpha = f; g.drawImage(B, 0, 0, 1000, 1000);
  }
  const all = (id) => { const c = "abc"[sh.color[id]], a = Math.round(-sh.ang[id] / 10); for (let k = 0; k <= 18; k++) for (const d of [k, -k]) film(id, c, (((a + d) % 36) + 36) % 36); };
  // ---- where things stand. Wide pages are drawn on 1440 x 810, phones on 390 x 844
  const at = (x, y, s, z = 1, o = 1) => ({ x: tall ? W / 2 + (x - 195) * q : W / 2 + (x - 720) * q, y: tall ? y * (H / 844) : H - (810 - y) * q, s: s * q, z, o });
  function layout() {
    W = innerWidth; H = innerHeight; tall = W / H < 0.8; q = tall ? Math.min(W / 390, H / 844) : Math.min(W / 1440, H / 810); document.documentElement.style.setProperty("--q", q); document.body.classList.toggle("tall", tall); const v = sh.view; L = {};
    if (v === "home" || v === "coffee") {
      const l = tall ? { pro: at(115, 262, 3.5, 2), home: at(295, 260, 3.5), grinder: at(95, 492, 3.4), jug: at(180, 498, 3.4, 3), scale: at(258, 496, 3.4, 2), tamper: at(325, 494, 3.4), bag: at(265, 716, 5), latte: at(165, 720, 5, 2), cup: at(95, 722, 5, 3) } : { home: at(1290, 592, 9.2), pro: at(1000, 596, 9.2, 2), grinder: at(757, 590, 9.2), jug: at(636, 610, 9.2, 3), scale: at(520, 602, 9.2, 2), bag: at(326, 592, 9.2), latte: at(210, 602, 9.2, 2), cup: at(110, 608, 9.2, 3) };
      if (v === "coffee") { const c = l.cup, k = 4.2; for (const i in l) l[i] = { ...l[i], x: W / 2 + (l[i].x - c.x) * k, y: H * 0.72 + (l[i].y - c.y) * k, s: l[i].s * k, o: 0 }; } L = l; // the counter comes closer, up to the cup
    }
    if (v === "machines") { const ok = (id) => (CHIPS[sh.chip][1](MACHINE[id]) ? 1 : 0.18); L = tall ? { home: at(95, 280, 3.7, 1, ok("home")), pro: at(95, 475, 3.7, 1, ok("pro")), auto: at(95, 670, 3.7, 1, ok("auto")) } : { home: at(1170, 560, 9.6, 1, ok("home")), pro: at(720, 560, 9.6, 1, ok("pro")), auto: at(265, 560, 9.6, 1, ok("auto")) }; }
    if (v === "machine") L = { [sh.id]: tall ? at(165, 480, 5.8) : at(720, 596, 9.6) };
    if (v === "tools") {
      const t = sh.tool, s = TOOL[t].s; if (tall) { const k = t === "grinder" ? 0.62 : t === "bag" ? 0.72 : 0.5; L[t] = at(t === "bag" ? 285 : t === "scale" || t === "cups" ? 195 : 265, 470, s * k, 2); if (t === "jug") { L.cup = at(130, 474, s * k, 2); L.cup2 = at(62, 474, s * k); } if (t === "tamper") L.hold = at(150, 474, s * k); if (t === "bag") for (let i = 0; i < 13; i++) L[`d${i}`] = at(42 + (i % 4) * 40, 478 - Math.floor(i / 4) * 52, 6.4); }
      else { L[t] = at(t === "bag" ? 800 : 745, 566, s, 2); if (t === "jug") { L.cup = at(500, 572, s, 2); L.cup2 = at(325, 572, s, 2); } if (t === "tamper") L.hold = at(560, 572, s); if (t === "bag") for (let i = 0; i < 13; i++) L[`d${i}`] = at(620 - (i % 7) * 72 - (i > 6 ? 36 : 0), i > 6 ? 520 : 574, 11.5, i > 6 ? 1 : 2);
        const wide = { grinder: 22, scale: 21, tamper: 7, jug: 13, cups: 15, bag: 18 }; let x = 1388; for (const k of ["grinder", "scale", "tamper", "jug", "cups", "bag"]) if (k !== t) { const w = wide[k] * 4.6; L[k] = at(x - w / 2, 540, 4.6); x -= w + 12; } }
    }
    if (v === "cart") { const ids = [...new Set(sh.cart.map((c) => c.pic))], wide = { pro: 44, home: 34, auto: 40, grinder: 24, scale: 22, tamper: 8, jug: 15, cups: 17, bag: 20, mine: 9 }, sum = ids.reduce((a, i) => a + wide[i] + 3, 0), room = tall ? 350 : 850, big = ids.some((i) => i in MACHINE || i === "grinder") ? 46 : 26, s = Math.min(room / sum, tall ? 150 / big : 400 / big, tall ? 6 : 14); let x = (tall ? 195 : 950) + (sum * s) / 2; for (const i of ids.sort((a, b) => wide[b] - wide[a])) { L[i] = at(x - (wide[i] / 2) * s, tall ? 268 : 640, s, wide[i] < 20 ? 3 : 1); x -= (wide[i] + 3) * s; } }
    const band = $$("#stage .band"), edge = { home: 520, machines: 478, machine: 520, tools: 470, cart: 560 }[v], rows = { home: [250, 482, 706], machines: [262, 457, 652], machine: [440], tools: [430], cart: [240] }[v];
    band.forEach((b, i) => { const on = v !== "coffee" && (tall ? i < rows.length : i === 0); b.style.opacity = +on; if (on) { const y = tall ? rows[i] * (H / 844) : at(0, edge, 1).y; b.style.transform = `translateY(${y}px)`; b.style.height = tall && rows.length > 1 ? `${34 * q}px` : "100vh"; } });
    if (v === "home") for (const [k, x, y] of tall ? [["machines", 195, 290], ["tools", 195, 522], ["coffee", 195, 746]] : [["machines", 1155, 664], ["tools", 655, 664], ["coffee", 215, 664]]) place($(`#v-home [data-z=${k}]`), x, y);
    if (v === "machines") for (const id in MACHINE) { const [x, y] = tall ? [285, { home: 170, pro: 365, auto: 560 }[id]] : [{ home: 1170, pro: 720, auto: 265 }[id], 600], b = $(`#v-machines [data-m=${id}]`); place(b, x, y); b.style.opacity = L[id].o < 1 ? 0.35 : ""; }
    fit(); draw(calm ? 1 : 0);
  }
  const place = (n, x, y) => { const p = at(x, y, 1); n.style.transform = `translate(${p.x}px,${p.y}px) translateX(-50%)`; };
  // will it fit: the cupboard comes down to where the customer says it is
  function fit() {
    if (sh.view !== "machine") return; const m = MACHINE[sh.id], p = L[sh.id], left = sh.gap - m.h, top = p.y - sh.gap * p.s, g = $("#left"); $("#cab").style.transform = `translateY(${top}px)`; g.style.cssText = `left:${p.x + (tall ? 132 : 290) * q}px;top:${top}px;height:${Math.max(0, left) * p.s}px`; g.hidden = left < 1 || top < -40; g.firstChild.textContent = tall ? `${left} ס״מ` : `${left === 1 ? "נשאר" : "נשארים"} ${left} ס״מ`;
    $("#mh").textContent = left < 0 ? "לא נכנסת כאן" : left < 3 ? "נכנסת בדיוק" : "נכנסת."; $("#mt").textContent = left < 0 ? `${m.full}, גובה ${m.h} ס״מ. ${sh.gap >= 33 ? "הקומפקטית כן תיכנס." : "חסרים כמה סנטימטרים."}` : `${m.full}, ${m.w} על ${m.h} ס״מ.`; $("#g").setAttribute("aria-valuetext", `${sh.gap} סנטימטר מהשיש עד הארון, ${$("#mh").textContent}`); $("#gv").textContent = `${sh.gap} ס״מ מהשיש עד הארון`; $("#mn").firstChild.textContent = m.h;
  }
  function draw(k) {
    for (const [id, it] of Object.entries(item)) {
      const t = L[id], [, w, h, fy, mx] = PIC[id]; if (t && it.o < 0.01) { it.x = t.x; it.y = t.y + (k < 1 ? 26 * q : 0); it.s = t.s; } const to = t || { x: it.x, y: it.y, s: it.s, o: 0 }; for (const p of ["x", "y", "s", "o"]) { it[p] = mix(it[p], to[p], k); if (Math.abs(to[p] - it[p]) < 0.0015) it[p] = to[p]; }
      const vis = it.o > 0.005, S = it.s / 10; if (it.vis !== vis) { it.n.style.visibility = vis ? "visible" : "hidden"; it.vis = vis; } if (!vis) continue; if (t) it.n.style.zIndex = t.z; it.n.style.opacity = it.o; it.hit.style.pointerEvents = t && t.o > 0.5 && sh.view !== "coffee" ? "auto" : "none"; it.n.style.transform = `translate(${it.x - w * 10 * S * mx}px,${it.y - w * h * 10 * S * fy}px) scale(${S})`; if (id in MACHINE) turn(id);
    }
  }
  // ---- turning a machine by hand
  let grab = null, dragged = false, spin = 0; stage.addEventListener("pointerdown", (e) => { dragged = false; if (sh.view === "machine" && !e.target.closest("button")) grab = { x: e.clientX, a: sh.aim[sh.id] }; });
  addEventListener("pointermove", (e) => { if (!grab) return; const d = e.clientX - grab.x; if (Math.abs(d) > 5) dragged = true; spin = 9; sh.aim[sh.id] = grab.a + d * (tall ? 1 : 0.6); }); for (const n of ["pointerup", "pointercancel"]) addEventListener(n, () => { grab = null; setTimeout(() => (dragged = false), 0); });
  $("#turn").addEventListener("keydown", (e) => { const d = { ArrowLeft: -10, ArrowRight: 10, ArrowUp: 10, ArrowDown: -10, Home: "home" }[e.key]; if (!d) return; e.preventDefault(); spin = 9; sh.aim[sh.id] = d === "home" ? 0 : sh.aim[sh.id] + d; const a = ((Math.round(sh.aim[sh.id]) % 360) + 360) % 360; $("#turn").setAttribute("aria-valuenow", a); $("#turn").setAttribute("aria-valuetext", `${a} מעלות`); });
  // ---- the cart
  const add = (c) => { const e = sh.cart.find((k) => k.key === c.key && k.note === c.note); if (e && c.many !== false) e.n++; else sh.cart.push({ n: 1, ...c }); bill(); say(`${c.name} נוסף לסל`); const b = $("#cart"); b.classList.remove("hop"); void b.offsetWidth; b.classList.add("hop"); };
  const total = () => sh.cart.reduce((a, c) => a + c.price * c.n, 0);
  function bill() {
    const n = sh.cart.reduce((a, c) => a + (c.fee ? 0 : c.n), 0); $("#cart").replaceChildren(el("span", "", n ? `בסל: ${n}` : "הסל ריק"), ...(n ? [el("b", "", money(total()))] : [])); $("#cart").setAttribute("aria-label", n ? `הסל: ${n} פריטים, ${money(total())}` : "הסל ריק");
    $("#rows").replaceChildren(...sh.cart.map((c) => { const set = (d) => { c.n += d; if (c.n < 1) { sh.cart.splice(sh.cart.indexOf(c), 1); if (c.group) sh.cart = sh.cart.filter((k) => k.group !== c.group); } bill(); layout(); say(c.n < 1 ? `${c.name} הוסר מהסל` : `${c.name}, ${c.n}`); ($("#rows button") || $("#pay")).focus({ preventScroll: true }); }; const less = button("", "−", () => set(-1)), more = button("", "+", () => set(1)); if (c.many === false) { less.textContent = "להסיר"; less.className = "out"; } less.setAttribute("aria-label", c.n > 1 ? `פחות ${c.name}` : `להסיר ${c.name}`); more.setAttribute("aria-label", `עוד ${c.name}`); return el("li", "", el("b", "", c.name), el("b", "", money(c.price * c.n)), el("p", "", c.note || ""), c.fee ? "" : el("span", "qty", ...(c.many === false ? [less] : [less, el("span", "", String(c.n)), more]))); }));
    const far = sh.cart.some((c) => c.pic in MACHINE || (c.pic in TOOL && !c.group)), near = sh.cart.some((c) => c.group); $("#all").textContent = money(total()); $("#v-cart").classList.toggle("empty", !n); $("#ch").textContent = n ? "הכול יחד" : "הסל עוד ריק"; $("#cp").textContent = n ? "מה שעל השיש, זה מה שמגיע." : "אפשר להתחיל ממכונה, מציוד או מכוס קפה."; $("#ship2").textContent = [near && "הקפה מוכן כשתגיעו לדלפק, או אצלכם במשלוח.", far && "מכונות וציוד מגיעים במשלוח חינם."].filter(Boolean).join(" ");
  }
  // ---- moving between views; the address follows, so Back works
  const path = () => ({ home: "", machine: `#/machine/${sh.id}`, tools: `#/tools/${sh.tool}` })[sh.view] ?? `#/${sh.view}`;
  function go(view, id, quiet) {
    const was = sh.view; if (view === "machine") { sh.id = id in MACHINE ? id : "pro"; if (was !== "machine") { spin = calm ? 9 : 0; sh.aim[sh.id] = 0; if (!calm) sh.ang[sh.id] = 0; } $("#mn").firstChild.textContent = MACHINE[sh.id].h; all(sh.id); } else for (const k in MACHINE) { sh.ang[k] = ((((sh.ang[k] + 180) % 360) + 360) % 360) - 180; sh.aim[k] = 0; } if (view === "tools" && id in TOOL) sh.tool = id;
    sh.view = view; document.body.dataset.view = view; $$(".v").forEach((n) => (n.inert = n.id !== `v-${view}`)); $$("nav button").forEach((b) => { if (b.dataset.to === (view === "machine" ? "machines" : view)) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current"); });
    if (view === "machine") { const m = MACHINE[sh.id]; $("#buy").textContent = `להוסיף לסל, ${money(m.price)}`; $$("#colors button").forEach((b, i) => { b.setAttribute("aria-checked", i === sh.color[sh.id]); b.tabIndex = i === sh.color[sh.id] ? 0 : -1; }); }
    if (view === "tools") { const t = TOOL[sh.tool]; $("#th").textContent = t.head; $("#tt").textContent = t.text; $("#tn").replaceChildren(t.num, el("small", "", t.unit)); $("#take").textContent = `להוסיף לסל, ${money(t.price)}`; $$("#kinds button").forEach((b) => { const on = b.dataset.t === sh.tool; b.setAttribute("aria-checked", on); b.tabIndex = on ? 0 : -1; }); }
    if (view === "cart") bill(); document.title = `${view === "machine" ? MACHINE[sh.id].full : TITLE[view]} · קלוי`; layout(); if (view === "coffee") enter(); if (!quiet) { if (location.hash !== path()) history.pushState(null, "", path() || location.pathname); if (was !== view) { say(view === "machine" ? MACHINE[sh.id].full : TITLE[view]); const h = $(view === "coffee" ? "#go" : `#v-${view} h1`); h?.focus({ preventScroll: true }); } else if (view === "tools") say(TOOL[sh.tool].head); }
  }
  const read = () => { const [, v, id] = location.hash.split("/"); go(v in TITLE || (v === "machine" && id in MACHINE) ? v : "home", id, true); }; addEventListener("popstate", read); addEventListener("resize", () => { layout(); draw(1); });
  // ---- the words of each view
  const radios = (box, pick) => $(box).addEventListener("keydown", (e) => { const B = $$(`${box} [role=radio]`), i = B.indexOf(document.activeElement), s = { ArrowLeft: 1, ArrowDown: 1, ArrowRight: -1, ArrowUp: -1 }[e.key]; if (!s || i < 0) return; e.preventDefault(); const to = cl(i + s, 0, B.length - 1); pick(to); $$(`${box} [role=radio]`)[to].focus({ preventScroll: true }); });
  const radio = (b, on, label) => { b.setAttribute("role", "radio"); b.setAttribute("aria-checked", on); b.tabIndex = on ? 0 : -1; if (label) b.setAttribute("aria-label", label); return b; };
  for (const [k, a, b] of [["machines", "מכונות", "איזו נכנסת אצלכם במטבח"], ["tools", "ציוד", "מה שצריך ליד המכונה"], ["coffee", "להזמין קפה", "מהפול ועד הכוס, איך שאתם אוהבים"]]) { const n = button("say", "", () => go(k)); n.dataset.z = k; n.append(el("strong", "", a), el("span", "", b)); $("#v-home").append(n); }
  for (const [id, m] of Object.entries(MACHINE)) { const n = button("say", "", () => go("machine", id)); n.dataset.m = id; n.append(el("strong", "", m.name), el("span", "", `רוחב ${m.w} ס״מ, ${m.how}`), el("b", "", money(m.price))); $("#v-machines").append(n); }
  const chip = (i) => { sh.chip = i; $$("#chips button").forEach((b, j) => { b.setAttribute("aria-checked", j === i); b.tabIndex = j === i ? 0 : -1; }); layout(); say(`${CHIPS[i][0]}: ${Object.values(MACHINE).filter(CHIPS[i][1]).map((m) => m.name).join(", ")}`); }; CHIPS.forEach(([t], i) => $("#chips").append(radio(button("", t, () => chip(i)), !i))); radios("#chips", chip);
  const paintIt = (i) => { sh.color[sh.id] = i; all(sh.id); item[sh.id].drawn = ""; $$("#colors button").forEach((b, j) => { b.setAttribute("aria-checked", j === i); b.tabIndex = j === i ? 0 : -1; }); say(COLOR[i][0]); }; COLOR.forEach(([n, c], i) => { const b = radio(button("", "", () => paintIt(i)), !i, n); b.style.setProperty("--c", c); $("#colors").append(b); }); radios("#colors", paintIt);
  const kinds = Object.keys(TOOL); kinds.forEach((k) => { const b = radio(button("", TOOL[k].name, () => go("tools", k)), false); b.dataset.t = k; $("#kinds").append(b); }); radios("#kinds", (i) => go("tools", kinds[i]));
  $("#g").addEventListener("input", (e) => { sh.gap = +e.target.value; fit(); }); $("#g").addEventListener("change", () => say(`${$("#mh").textContent} ${$("#left").hidden ? "" : $("#left").textContent}`));
  $("#buy").onclick = () => { const m = MACHINE[sh.id], left = sh.gap - m.h; add({ key: `${sh.id}${sh.color[sh.id]}`, pic: sh.id, name: `${m.full}, ${COLOR[sh.color[sh.id]][0]}`, note: left >= 0 ? `נכנסת אצלכם: ${left} ס״מ עד הארון` : `גובה ${m.h} ס״מ`, price: m.price }); };
  $("#take").onclick = () => { const t = TOOL[sh.tool]; add({ key: sh.tool, pic: sh.tool, name: t.text.split(/[,.]/)[0], note: t.head, price: t.price }); };
  $$("[data-to]").forEach((b) => (b.onclick = () => go(b.dataset.to))); $("#pay").onclick = () => (sh.cart.length ? $("#done").showModal() : go("home")); $("#shut").onclick = () => $("#done").close(); $("#new").onclick = () => { $("#done").close(); sh.cart = []; bill(); reset(); go("home"); };
  bill();
  return { st: sh, go, read, add, layout, coffee: (lines, pic) => { const g = `c${Date.now()}`; if (pic) { item.mine.art.src = src(pic); } for (const c of lines) sh.cart.push({ n: 1, many: false, group: g, ...c }); bill(); go("cart"); }, page: () => PAGE[sh.view], light: () => ["machine", "cart"].includes(sh.view),
    tick(dt) { const id = sh.id; if (sh.view === "machine") { spin += dt; if (spin < 2.2 && !grab) sh.aim[id] = -26 * Math.sin(cl((spin - 0.5) / 1.7, 0, 1) * Math.PI * 2) * 0.8; } for (const k in MACHINE) sh.ang[k] = calm ? sh.aim[k] : mix(sh.ang[k], sh.aim[k], 1 - Math.exp(-dt * 12)); draw(calm ? 1 : 1 - Math.exp(-dt * 5.5)); } };
}
