// what the counter serves; the prices are samples, for one place in the tray
// id, name, what it is, price, without fish, what it contains
export const KINDS = [
  ["salmon", "סלמון", "ניגירי", 16, false, ["דגים"]],
  ["tuna", "טונה", "ניגירי", 18, false, ["דגים"]],
  ["yellow", "ילוטייל", "ניגירי", 18, false, ["דגים"]],
  ["egg", "טמגו", "חביתה מתוקה", 12, true, ["ביצים", "סויה"]],
  ["roe", "ביצי סלמון", "עטוף באצה", 24, false, ["דגים"]],
  ["rsalmon", "סלמון אבוקדו", "שני רולים", 14, false, ["דגים", "שומשום"]],
  ["rtuna", "מאקי טונה", "שני רולים", 12, false, ["דגים"]],
  ["rcuke", "מאקי מלפפון", "שני רולים", 8, true, []],
  ["ravo", "מאקי אבוקדו", "שני רולים", 9, true, []],
  ["rsweet", "בטטה פריכה", "שני רולים", 11, true, ["גלוטן", "שומשום"]],
];
export const kind = (id) => KINDS.find((k) => k[0] === id);
export const SIZES = [[10, "עשרה מקומות", "מספיק לאחד רעב, או לשניים כמנה ראשונה"], [15, "חמישה עשר מקומות", "ארוחה לשניים"]];
const two = (...a) => a.flatMap(([id, n]) => Array(n).fill(id));
export const SETS = [
  ["taste", "לטעום מהכול", { 10: KINDS.map((k) => k[0]), 15: [...KINDS.map((k) => k[0]), "salmon", "tuna", "rsalmon", "ravo", "egg"] }],
  ["salmon", "הכול סלמון", { 10: two(["salmon", 5], ["rsalmon", 5]), 15: two(["salmon", 5], ["roe", 5], ["rsalmon", 5]) }],
  ["green", "בלי דגים", { 10: ["egg", "rcuke", "ravo", "rsweet", "egg", "rsweet", "egg", "rcuke", "ravo", "rsweet"], 15: ["egg", "rcuke", "ravo", "rsweet", "egg", "rsweet", "egg", "rcuke", "ravo", "rsweet", "ravo", "rsweet", "egg", "rcuke", "ravo"] }],
];
export const SIDES = [["soy", "רוטב סויה", ["סויה", "גלוטן"]], ["ginger", "ג׳ינג׳ר כבוש", []], ["wasabi", "וואסאבי", []]];
export const STICKS = 6, MAX = 9, DELIVERY = 20;
export const fresh = (size = 10) => ({ size, p: Array(size).fill(null), soy: true, ginger: true, wasabi: true, sticks: size === 10 ? 1 : 2, n: 1 });
export const count = (c) => c.p.filter(Boolean).length;
export const price = (c) => c.p.reduce((a, k) => a + (k ? kind(k)[3] : 0), 0);
export const good = (c) => !!c && [10, 15].includes(c.size) && Array.isArray(c.p) && c.p.length === c.size && c.p.every((k) => k === null || !!kind(k)) && count(c) > 0 && SIDES.every((s) => typeof c[s[0]] === "boolean") && Number.isInteger(c.sticks) && c.sticks >= 0 && c.sticks <= STICKS && Number.isInteger(c.n) && c.n > 0 && c.n <= MAX;
const DAY = ["ראשון", "שני", "שלישי", "רביעי", "חמישי", "שישי", "שבת"], OPEN = [[12, 22], [12, 22], [12, 22], [12, 22], [12, 23], [11, 15], null], hm = (m) => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}`;
export function days(now) { // rolled after the order: 40 minutes at least; closed on Saturday
  const out = [];
  for (let i = 0; out.length < 3; i++) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i), o = OPEN[d.getDay()]; if (!o) continue; const from = i ? o[0] * 60 : Math.max(o[0] * 60, Math.ceil((now.getHours() * 60 + now.getMinutes() + 40) / 30) * 30), times = [];
    for (let m = from; m < o[1] * 60; m += 30) times.push(hm(m)); if (!times.length) continue;
    out.push({ id: `${d.getDate()}.${d.getMonth() + 1}`, name: i === 0 ? "היום" : i === 1 ? "מחר" : `יום ${DAY[d.getDay()]}, ${d.getDate()}.${d.getMonth() + 1}`, times });
  }
  return out;
}
