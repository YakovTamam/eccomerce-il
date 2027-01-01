// What the shop sells. Money is in agorot. Prices are examples and the page says so.
export const DECKS = [
  { id: "bread", name: "לחמים", line: "מחמצת, חלה ובאגט. שלמים או חצי, פרוסים או לא." },
  { id: "pastry", name: "מאפים", line: "בצק חמאה בשכבות, ושבלול עם הרבה קינמון." },
  { id: "cookies", name: "עוגיות", line: "קטנות, אז לוקחים כמה." },
];
const PART = { id: "part", name: "שלם או חצי?", of: [["1", "שלם"], ["h", "חצי"]] };
// tray = how many lie on the tray, pic = which picture shows these choices
export const ITEMS = [
  { id: "sour", deck: 0, name: "לחם מחמצת", text: "קמח, מים, מלח וזמן. קרום כהה, ובפנים לח עם חורים.", price: 3400, half: 1800, tray: 2, start: 1, unit: "כיכר", opts: [PART, { id: "cut", name: "איך לפרוס?", of: [["0", "לא לפרוס"], ["a", "פרוסות עבות"], ["b", "פרוסות דקות"]] }], pic: (o) => `sour_${o.part}_${o.cut}` },
  { id: "chal", deck: 0, name: "חלה קלועה", text: "רכה וקצת מתוקה, ביצה מעל ומה שתבחרו לפזר.", price: 2400, tray: 2, start: 1, unit: "חלה", opts: [{ id: "top", name: "מה מעל?", of: [["sesame", "שומשום"], ["poppy", "פרג"], ["plain", "בלי כלום"]] }], pic: (o) => `chal_${o.top}` },
  { id: "bgt", deck: 0, name: "באגט", text: "קרום דק שנשבר ביד. הכי טוב באותו יום.", price: 1400, half: 800, tray: 2, start: 1, unit: "באגט", opts: [PART], pic: (o) => `bag_${o.part}` },
  { id: "cro", deck: 1, name: "קרואסון חמאה", text: "פריך מבחוץ, אוורירי מבפנים. חמאה, לא מרגרינה.", price: 1400, tray: 6, start: 1, opts: [], pic: () => "cro" },
  { id: "cin", deck: 1, name: "שבלול קינמון", text: "בצק שמרים רך, קינמון וסוכר חום, וזיגוג לבן מעל.", price: 1800, tray: 6, start: 1, opts: [], pic: () => "cin" },
  { id: "pan", deck: 1, name: "מאפה שוקולד", text: "אותו בצק של הקרואסון, עם שני מקלות שוקולד מריר.", price: 1600, tray: 6, start: 1, opts: [], pic: () => "pan" },
  { id: "coo", deck: 2, name: "עוגיית שוקולד צ׳יפס", text: "רכה באמצע, פריכה בקצה, וקצת מלח גס.", price: 900, tray: 9, start: 3, opts: [], pic: () => "coo" },
  { id: "rug", deck: 2, name: "רוגלך שוקולד", text: "מגולגלים ביד ומבריקים מסירופ.", price: 500, tray: 9, start: 3, opts: [], pic: () => "rug" },
  { id: "tah", deck: 2, name: "עוגיית טחינה", text: "נמסה בפה, עם שקד אחד מעל.", price: 600, tray: 9, start: 3, opts: [], pic: () => "tah" },
];
export const ROUNDS = [["07:00", "הסבב הראשון"], ["11:00", "לפני הצהריים"], ["16:00", "אחר הצהריים"]];
export const DELIVERY = 2000, MAX = 24;
export const item = (id) => ITEMS.find((i) => i.id === id);
export const first = (it) => Object.fromEntries(it.opts.map((o) => [o.id, o.of[0][0]]));
export const good = (it, o) => it.opts.every((x) => x.of.some((v) => v[0] === o?.[x.id]));
export const price = (it, o) => (o.part === "h" ? it.half : it.price);
export const nis = (a) => (a % 100 ? (a / 100).toFixed(2) : String(a / 100)) + " ₪";
export const describe = (it, o) => it.opts.map((x) => x.of.find((v) => v[0] === o[x.id])[1]).join(", ");
const DAY = ["ראשון", "שני", "שלישי", "רביעי", "חמישי", "שישי"];
/** The next three days the bakery is open. Saturday is closed, Friday ends before the last round, and a round closes two hours ahead. */
export function days(now = new Date()) {
  const out = [];
  for (let i = 0; out.length < 3; i++) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i), w = d.getDay(); if (w === 6) continue;
    const rounds = ROUNDS.filter(([h]) => (w !== 5 || h !== "16:00") && new Date(d).setHours(+h.slice(0, 2)) - now > 72e5).map((r) => r[0]);
    if (rounds.length) out.push({ id: `${d.getDate()}.${d.getMonth() + 1}`, name: (i === 0 ? "היום" : i === 1 ? "מחר" : "יום " + DAY[w]) + `, ${d.getDate()}.${d.getMonth() + 1}`, rounds });
  }
  return out;
}
