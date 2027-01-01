// What the shop sells and what every plant likes. Money is in agorot. Prices are examples and the page says so.
export const PLANTS = [
  { id: "monstera", name: "מונסטרה", size: "גובה 120 ס״מ", price: 24900, need: "bright", likes: "אור בהיר, עם מעט שמש ישירה", water: "פעם בשבוע בערך, כשהאדמה למעלה יבשה", pets: true },
  { id: "ficus", name: "פיקוס כינורי", size: "גובה 150 ס״מ", price: 28900, need: "bright", likes: "אור בהיר, עם מעט שמש ישירה", water: "פעם בשבוע בערך, כשהאדמה למעלה יבשה", pets: true },
  { id: "olive", name: "עץ זית", size: "גובה 140 ס״מ", price: 31900, need: "sun", likes: "כמה שעות של שמש ישירה בכל יום", water: "פעם בשבוע, ובקיץ קצת יותר", pets: false },
  { id: "cactus", name: "קקטוס עמוד", size: "גובה 110 ס״מ", price: 21900, need: "sun", likes: "כמה שעות של שמש ישירה בכל יום", water: "פעם בשלושה שבועות, ובחורף עוד פחות", pets: false },
  { id: "pothos", name: "פוטוס", size: "גובה 45 ס״מ", price: 8900, need: "medium", likes: "אור רך, גם במרחק מהחלון", water: "פעם בשבוע בערך, כשהאדמה למעלה יבשה", pets: true },
  { id: "lily", name: "ספתיפילום", size: "גובה 85 ס״מ", price: 10900, need: "medium", likes: "אור רך, בלי שמש ישירה ארוכה", water: "פעמיים בשבוע. כשהוא צמא העלים נשמטים", pets: true },
  { id: "sans", name: "סנסווריה", size: "גובה 95 ס״מ", price: 12900, need: "low", likes: "כמעט כל מקום, גם פינה חשוכה", water: "פעם בשבועיים עד שלושה", pets: true },
  { id: "zz", name: "זמיוקולקס", size: "גובה 100 ס״מ", price: 14900, need: "low", likes: "כמעט כל מקום, גם פינה חשוכה", water: "פעם בשבועיים עד שלושה", pets: true },
];
export const FACES = [["e", "בבוקר", "חלון למזרח"], ["s", "רוב היום", "חלון לדרום"], ["w", "אחר הצהריים", "חלון למערב"], ["n", "כמעט לא", "חלון לצפון"]];
export const SPOTS = [["window", "ליד החלון"], ["chair", "ליד הכורסה"], ["wall", "מול החלון"], ["corner", "בפינה הרחוקה"]];
export const POTS = [["white", "לבן", "#f1efe9", [1, 1, 1]], ["terra", "טרקוטה", "#b9603d", [0.60, 0.215, 0.115]], ["coal", "פחם", "#3b4143", [0.072, 0.083, 0.086]]];
export const DELIVERY = 3900, MAX = 12;
export const HOURS = { s: Array.from({ length: 10 }, (_, i) => 7.5 + i), e: Array.from({ length: 7 }, (_, i) => 6.75 + i * 0.75), w: Array.from({ length: 7 }, (_, i) => 12.75 + i * 0.75), n: [] };
export const plant = (id) => PLANTS.find((p) => p.id === id), pot = (id) => POTS.find((p) => p[0] === id), spotName = (id) => SPOTS.find((s) => s[0] === id)[1];
export const nis = (a) => `${(a / 100).toLocaleString("he-IL", { maximumFractionDigits: 2 })} ₪`;
export const good = (l) => !!l && !!plant(l.id) && !!pot(l.pot) && Number.isInteger(l.n) && l.n > 0 && l.n <= MAX;
export const clock = (h) => { const q = Math.round(h * 2) / 2; return `${Math.floor(q)}:${q % 1 ? "30" : "00"}`; };
const FAR = { window: 3, chair: 2, wall: 1, corner: 0 };
// lit: how much of the plant the sun reaches in each picture of the day -> the hours of direct sun
export function sun(lit, id, spot, face) {
  const h = HOURS[face], on = h.map((t, i) => [t, lit[id][spot][face + i] > 0.22]).filter((q) => q[1]).map((q) => q[0]), step = h.length ? h[1] - h[0] : 0;
  return { hours: on.length * step, from: on.length ? on[0] - step / 2 : 0, to: on.length ? on.at(-1) + step / 2 : 0 };
}
// 2 = feels at home, 1 = will manage, 0 = not here
export function fit(lit, id, spot, face) {
  const { hours } = sun(lit, id, spot, face), b = FAR[spot], need = plant(id).need;
  if (need === "sun") return hours >= 2 ? 2 : hours >= 1 && b >= 2 ? 1 : 0;
  if (need === "bright") return b >= 2 || hours >= 1 ? (hours > 4.5 ? 1 : 2) : b === 1 ? 1 : 0;
  if (need === "medium") return hours > 3 ? 0 : hours > 1.5 || (b === 0 && !hours) ? 1 : 2;
  return hours > 4 ? 1 : 2;
}
export const best = (lit, id, face) => SPOTS.map((s) => s[0]).sort((a, b) => fit(lit, id, b, face) - fit(lit, id, a, face))[0];
export function why(lit, id, spot, face) { // one honest sentence about this place
  const s = sun(lit, id, spot, face), f = fit(lit, id, spot, face), need = plant(id).need;
  const light = s.hours ? `כאן השמש מגיעה אליו בערך מ־${clock(s.from)} עד ${clock(s.to)}.` : { window: "כאן יש הרבה אור מהחלון, בלי שמש ישירה.", chair: "כאן יש אור רך מהחלון, בלי שמש ישירה.", wall: "כאן האור כבר חלש יותר, בלי שמש ישירה.", corner: "זאת הפינה הכי חשוכה בחדר." }[spot];
  const so = f === 2 ? "זה המקום שהוא אוהב." : f === 1 ? (need === "low" || (need === "bright" && s.hours > 4.5) ? "הוא יסתדר, אבל עדיף לו פחות שמש." : need === "medium" && s.hours > 1.5 ? "הוא יסתדר, אבל עדיף לו פחות שמש." : "הוא יסתדר, ויגדל לאט יותר.") : need === "medium" ? "יותר מדי שמש בשבילו, העלים יישרפו." : need === "sun" ? "חסרה לו כאן שמש." : "חשוך לו כאן.";
  return `${light} ${so}`;
}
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
