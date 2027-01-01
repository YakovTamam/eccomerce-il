// What the shop sells. Money is in agorot. Prices are examples and the page says so.
export const FLAVOURS = [
  { id: "straw", name: "תות", line: "סורבה, בלי חלב", wall: "#8fd3ea" },
  { id: "pist", name: "פיסטוק", line: "עם אגוזים קלויים", wall: "#f6a9b8" },
  { id: "choco", name: "שוקולד מריר", line: "כהה ולא מתוק מדי", wall: "#f9b890" },
  { id: "vanil", name: "וניל", line: "עם גרגרים מהמקל", wall: "#8fd9b6" },
  { id: "lemon", name: "לימון", line: "סורבה, בלי חלב", wall: "#a9b9f5" },
  { id: "mango", name: "מנגו", line: "סורבה, בלי חלב", wall: "#c9b0f0" },
  { id: "coff", name: "קפה", line: "אספרסו וחלב", wall: "#f5d77c" },
  { id: "cookie", name: "עוגיות", line: "שמנת ושברי עוגייה", wall: "#ff9f8c" },
];
export const BASES = [["cone", "גביע ופל"], ["cup", "כוס"]];
export const TOPS = [{ id: "sauce", name: "רוטב שוקולד", price: 300 }, { id: "nuts", name: "פיסטוק קצוץ", price: 400 }, { id: "sprinkles", name: "סוכריות", price: 200 }, { id: "wafer", name: "גליל ופל", price: 300 }];
export const SCOOPS = [0, 1600, 2200, 2800];
export const SIZES = [{ id: "half", name: "חצי קילו", lanes: 2, price: 4900 }, { id: "kilo", name: "קילו", lanes: 4, price: 8900 }];
export const DELIVERY = 2500, MAX = 12;
export const flavour = (id) => FLAVOURS.find((f) => f.id === id), size = (id) => SIZES.find((s) => s.id === id), top = (id) => TOPS.find((t) => t.id === id);
export const nis = (a) => `${(a / 100).toLocaleString("he-IL", { maximumFractionDigits: 2 })} ₪`;
export const price = (l) => (l.kind === "box" ? size(l.size).price : SCOOPS[l.f.length] + l.tops.reduce((a, t) => a + top(t).price, 0));
export const good = (l) => !!l && Number.isInteger(l.n) && l.n > 0 && l.n <= MAX && Array.isArray(l.f) && l.f.every(flavour) && (l.kind === "box" ? !!size(l.size) && l.f.length === size(l.size).lanes : l.kind === "cone" && BASES.some((b) => b[0] === l.base) && l.f.length > 0 && l.f.length <= 3 && Array.isArray(l.tops) && l.tops.every(top));
export const title = (l) => (l.kind === "box" ? `מארז, ${size(l.size).name}` : `${l.base === "cup" ? "כוס" : "גביע"}, ${["", "כדור אחד", "שני כדורים", "שלושה כדורים"][l.f.length]}`);
export const describe = (l) => [...new Set(l.f)].map((f) => { const n = l.f.filter((x) => x === f).length; return flavour(f).name + (n > 1 ? ` ×${n}` : ""); }).concat((l.tops || []).map((t) => top(t).name)).join(", ");
const DAY = ["ראשון", "שני", "שלישי", "רביעי", "חמישי", "שישי", "שבת"], OPEN = [[11, 23], [11, 23], [11, 23], [11, 23], [11, 23], [10, 15], [20, 23.5]];
export function days(now) { // half hours from half an hour from now, the next three days with any left
  const out = [];
  for (let i = 0; out.length < 3; i++) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i), [a, b] = OPEN[d.getDay()], times = [];
    for (let h = a; h < b; h += 0.5) if (new Date(d).setHours(Math.floor(h), (h % 1) * 60) - now >= 18e5) times.push(`${Math.floor(h)}:${h % 1 ? "30" : "00"}`);
    if (times.length) out.push({ id: `${d.getDate()}.${d.getMonth() + 1}`, name: i === 0 ? "היום" : i === 1 ? "מחר" : `יום ${DAY[d.getDay()]}`, times });
  }
  return out;
}
