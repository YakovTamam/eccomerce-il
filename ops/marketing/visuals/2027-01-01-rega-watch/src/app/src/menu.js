// the shop: what can be chosen, sample prices, opening hours
export const BASE = 2400, ENGRAVE = 120, DELIVERY = 0, LETTERS = 16, MAX = 5;
export const DIALS = [["sea", "ים", "טורקיז עמוק"], ["copper", "נחושת", "חום אדמדם"], ["night", "לילה", "שחור"], ["milk", "חלב", "שמנת בהירה"]];
export const METALS = [["steel", "פלדה", 0, "#c9ccd1", "blued"], ["gold", "פלדה בציפוי זהב ורוד", 400, "#dd9a66", "blued"], ["dark", "פלדה שחורה", 250, "#2b2c30", "gold"]];
export const STRAPS = [["cognac", "קוניאק", "#a9582a"], ["coal", "שחור", "#1d1c1b"], ["forest", "ירוק יער", "#2c4a37"], ["sand", "חול", "#b79a72"]];
export const LENGTHS = [["regular", "רגילה", "להיקף יד של 15 עד 19 ס״מ"], ["long", "ארוכה", "להיקף יד של 18 עד 22 ס״מ"]];
export const INSIDE = [
  ["glass", "זכוכית", "קמורה בעדינות, כמו טיפה. מחזיקה אותה טבעת מתכת אחת."],
  ["hands", "מחוגים", "שתי פאות לכל מחוג: צד אחד תופס את האור, והשני נשאר בצל. כך קוראים את השעה במבט."],
  ["dial", "לוח", "טיפה אחת נופלת בשעה שש, והגלים שלה ממלאים את כל הלוח. דרך החלון רואים את הגלגל פועם."],
  ["move", "מנגנון", "גלגלי שיניים, גשרי מתכת ואבני אודם. הגלגל עם הקפיץ הכחול הוא הלב: הוא קובע את הקצב."],
  ["case", "גוף", "קוטר 39 מ״מ, עובי 10 מ״מ. הצד חלול מעט, ולכן השעון נראה דק על היד."],
];
export const START = { dial: "sea", metal: "steel", strap: "cognac", length: "regular", text: "", n: 1 };
const has = (list, id) => list.some((q) => q[0] === id);
export const name = (list, id) => list.find((q) => q[0] === id)[1];
export const good = (l) => !!l && has(DIALS, l.dial) && has(METALS, l.metal) && has(STRAPS, l.strap) && has(LENGTHS, l.length) && typeof l.text === "string" && l.text.length <= LETTERS && Number.isInteger(l.n) && l.n > 0 && l.n <= MAX;
export const price = (l) => BASE + METALS.find((m) => m[0] === l.metal)[2] + (l.text.trim() ? ENGRAVE : 0);
export const title = (l) => `רגע, לוח ${name(DIALS, l.dial)}`;
const DAY = ["ראשון", "שני", "שלישי", "רביעי", "חמישי", "שישי"], OPEN = [[9, 18], [9, 18], [9, 18], [9, 18], [9, 18], [8, 14]];
export function days(now, ready = 3) { // put together by hand: the first open day is a few days ahead
  const out = [];
  for (let i = ready; out.length < 3; i++) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i); if (d.getDay() === 6) continue; const [a, b] = OPEN[d.getDay()], times = [];
    for (let h = a; h < b; h += 3) times.push(`${h}:00 עד ${Math.min(h + 3, b)}:00`);
    out.push({ id: `${d.getDate()}.${d.getMonth() + 1}`, name: `יום ${DAY[d.getDay()]}, ${d.getDate()}.${d.getMonth() + 1}`, times });
  }
  return out;
}
