// What the shop sells and what people carry. Sizes in cm, money in agorot. Prices are examples and the page says so.
export const BAGS = [ // in: the room inside, wide x deep x high
  { id: "mini", name: "תיק ערב", size: "20 על 13 ס״מ, עומק 8", price: 39000, in: [18.9, 7.2, 12], line: "תיק קשיח וקטן עם ידית קצרה." },
  { id: "side", name: "תיק צד", size: "25 על 17.5 ס״מ, עומק 8.5", price: 49000, in: [24.3, 7.8, 17], line: "תיק לכל יום, עם רצועה דקה וסגר מסתובב." },
  { id: "pack", name: "תיק גב", size: "29 על 39 ס״מ, עומק 13", price: 69000, in: [25.4, 12.2, 37], line: "תיק גב עם כיס קדמי ודש שנסגר." },
  { id: "tote", name: "תיק גדול", size: "37 על 31 ס״מ, עומק 13.5", price: 59000, in: [36.3, 12.8, 30], line: "תיק פתוח עם שתי ידיות, נכנס בו כמעט הכול." },
];
export const THINGS = [ // size standing in the bag; lay: another way to stand it
  { id: "phone", name: "טלפון", s: [15, 0.9, 7.5], lay: ["phone2", [7.5, 0.9, 15]] }, { id: "wallet", name: "ארנק", s: [11, 2.4, 9] }, { id: "keys", name: "מפתחות", s: [5, 1.6, 8.7], lay: ["keys2", [8.7, 1.6, 5.2]] }, { id: "glasses", name: "משקפי שמש", s: [14.5, 3, 5] },
  { id: "pouch", name: "תיק איפור", s: [19, 5.3, 12] }, { id: "camera", name: "מצלמה", s: [12.5, 6.4, 8.6] }, { id: "book", name: "ספר", s: [13.5, 2.4, 20] }, { id: "bottle", name: "בקבוק מים", s: [7, 7, 24] },
  { id: "phones", name: "אוזניות", s: [16.5, 7.4, 19] }, { id: "umbrella", name: "מטרייה", s: [5.6, 5.6, 26] }, { id: "laptop", name: "מחשב נייד", s: [30.5, 1.6, 21.5], lay: ["laptop2", [21.5, 1.6, 30.5]] },
];
export const COLOURS = [["cognac", "קוניאק", "#a5683b"], ["black", "שחור", "#26262a"], ["wine", "בורדו", "#7c2233"], ["cream", "שמנת", "#dccbaa"]];
export const DELIVERY = 3500, MAX = 6;
export const bag = (id) => BAGS.find((b) => b.id === id), thing = (id) => THINGS.find((t) => t.id === id), colour = (id) => COLOURS.find((c) => c[0] === id);
export const nis = (a) => `${(a / 100).toLocaleString("he-IL", { maximumFractionDigits: 2 })} ₪`;
export const good = (l) => !!l && !!bag(l.id) && !!colour(l.colour) && Number.isInteger(l.n) && l.n > 0 && l.n <= MAX;
export const list = (a) => (a.length < 2 ? a.join("") : `${a.slice(0, -1).join(", ")} ו${a.at(-1)}`);

// Packing by real sizes: things stand in rows, small ones may sit on top of wider ones.
const TOPS = new Set(["wallet", "pouch", "camera", "book", "laptop", "laptop2"]), GAP = 0.3;
function tryOrder(ids, [W, D, H], turn = 0) {
  const rows = [], out = [];
  for (const id of ids) {
    const t = thing(id), ways = [[id, t.s], ...(t.lay ? [t.lay] : [])].filter(([, s]) => s[0] <= W && s[1] <= D && s[2] <= H); if (turn && id !== "laptop" && (turn === 1 || turn === (id === "phone" ? 2 : 3))) ways.reverse(); let done = false;
    for (const [pic, [w, d, h]] of ways) {
      const spots = []; for (const r of rows) { for (const c of r.cells) if (TOPS.has(c.top) && w <= c.tw && d <= Math.max(c.td + 1, 2.5) && d <= r.d && c.h + h <= H) spots.push(() => { c.list.push({ id, pic, z: c.h, w, d, h }); c.h += h; c.top = pic; c.tw = w; c.td = d; }); const used = r.cells.reduce((a, c) => a + c.w + GAP, 0), all = rows.reduce((a, q) => a + (q === r ? Math.max(r.d, d) : q.d), 0); if (used + w <= W && all <= D) spots.unshift(() => { r.cells.push({ w, h, top: pic, tw: w, td: d, list: [{ id, pic, z: 0, w, d, h }] }); r.d = Math.max(r.d, d); }); }
      if (!spots.length && rows.reduce((a, r) => a + r.d, 0) + d <= D) spots.push(() => rows.push({ d, cells: [{ w, h, top: pic, tw: w, td: d, list: [{ id, pic, z: 0, w, d, h }] }] })); if (spots.length) { spots[0](); done = true; break; }
    }
    if (!done) out.push(id);
  }
  return { rows, out };
}
const memo = new Map();
export function pack(ids, bagId) { // -> { out: what stays outside, at: where everything stands, in cm from the middle of the floor }
  const key = `${bagId}:${[...ids].sort()}`; if (memo.has(key)) return memo.get(key);
  const room = bag(bagId).in, by = (f) => [...ids].sort((a, b) => f(thing(b).s) - f(thing(a).s) || (a < b ? -1 : 1)), starts = [by((s) => s[0] * s[1] * s[2]), by((s) => s[1]), by((s) => s[2]), by((s) => s[0]), by((s) => s[0] * s[1])]; let best = null, seed = 7;
  const score = (r) => r.out.length * 100 + r.out.reduce((a, i) => a + thing(i).s[0] * 0.1, 0);
  for (let k = 0; k < 400 && !(best && !best.out.length); k++) { let o = starts[k]; if (!o) { o = [...ids]; for (let i = o.length - 1; i > 0; i--) { seed = (seed * 16807) % 2147483647; const j = seed % (i + 1); [o[i], o[j]] = [o[j], o[i]]; } } const r = tryOrder(o, room, k < starts.length ? 0 : k % 4); if (!best || score(r) < score(best)) best = r; }
  const [W, D] = room, rows = best.rows.sort((a, b) => Math.max(...b.cells.map((c) => c.h)) - Math.max(...a.cells.map((c) => c.h))), free = (D - rows.reduce((a, r) => a + r.d, 0)) / (rows.length + 1), at = []; let y = D / 2;
  for (const r of rows) { y -= free + r.d; const wide = r.cells.reduce((a, c) => a + c.w, 0), g = (W - wide) / (r.cells.length + 1); let x = -W / 2; for (const c of r.cells) { x += g; for (const q of c.list) at.push({ id: q.id, pic: q.pic, x: x + c.w / 2, y: y + r.d / 2, z: q.z, h: q.h }); x += c.w + g * 0; } }
  const res = { out: best.out, at }; memo.set(key, res); return res;
}
export const smallest = (ids) => BAGS.find((b) => !pack(ids, b.id).out.length)?.id || null; // BAGS goes from small to large
const DAY = ["ראשון", "שני", "שלישי", "רביעי", "חמישי", "שישי"], OPEN = [[9, 18], [9, 18], [9, 18], [9, 18], [9, 18], [8, 14]];
export function days(now) { // two hour windows, the next three open days with any left
  const out = [];
  for (let i = 0; out.length < 3; i++) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i); if (d.getDay() === 6) continue; const [a, b] = OPEN[d.getDay()], times = [];
    for (let h = a; h < b; h += 3) if (new Date(d).setHours(h) - now >= 2 * 36e5) times.push(`${h}:00 עד ${Math.min(h + 3, b)}:00`);
    if (times.length) out.push({ id: `${d.getDate()}.${d.getMonth() + 1}`, name: i === 0 ? "היום" : i === 1 ? "מחר" : `יום ${DAY[d.getDay()]}`, times });
  }
  return out;
}
