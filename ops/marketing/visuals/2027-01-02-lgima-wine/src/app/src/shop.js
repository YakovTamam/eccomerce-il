// five wines, and a crate that holds six. Our own names, sample prices. The flavours are the ones each grape is known for.
export const WINES = [
  { id: "bazelet", name: "בזלת", grape: "קברנה סוביניון", kind: "אדום מלא", price: 119, with: "בשר על האש, תבשיל ארוך", serve: "16 עד 18 מעלות", notes: [["plum", "שזיף"], ["pepper", "פלפל שחור"], ["vanilla", "וניל"]] },
  { id: "shvil", name: "שביל", grape: "גרנאש", kind: "אדום קל", price: 89, with: "פסטה, עוף בתנור", serve: "14 עד 16 מעלות", notes: [["cherry", "דובדבן"], ["strawberry", "תות"], ["rose", "ורדים"]] },
  { id: "shkia", name: "שקיעה", grape: "גרנאש וסירה", kind: "רוזה יבש", price: 79, with: "סלט קיץ, דגים", serve: "8 עד 10 מעלות", notes: [["peach", "אפרסק"], ["grapefruit", "אשכולית"], ["raspberry", "פטל"]] },
  { id: "tal", name: "טל", grape: "סוביניון בלאן", kind: "לבן רענן", price: 84, with: "גבינת עיזים, ירקות על הגריל", serve: "8 עד 10 מעלות", notes: [["lemon", "לימון"], ["apple", "תפוח ירוק"], ["mint", "נענע"]] },
  { id: "inbar", name: "ענבר", grape: "מוסקט", kind: "יין כתום", price: 104, with: "חומוס, גבינות קשות", serve: "12 עד 14 מעלות", notes: [["orange", "תפוז"], ["apricot", "משמש"], ["almond", "שקדים"]] },
];
export const SETS = [["fire", "על האש", { bazelet: 3, shvil: 2, shkia: 1 }], ["summer", "שולחן קיץ", { shkia: 2, tal: 2, inbar: 2 }], ["meet", "להכיר את כולם", { bazelet: 2, shvil: 1, shkia: 1, tal: 1, inbar: 1 }]];
export const SLOTS = 6, MAX = 5, DELIVERY = 35, LONG = 18;
export const wine = (id) => WINES.find((w) => w.id === id), fresh = () => ({ in: {}, n: 1, text: "" });
export const count = (c) => WINES.reduce((a, w) => a + (c.in[w.id] ?? 0), 0), price = (c) => WINES.reduce((a, w) => a + (c.in[w.id] ?? 0) * w.price, 0), slots = (c) => WINES.flatMap((w) => Array(c.in[w.id] ?? 0).fill(w.id));
const sig = (c) => JSON.stringify([slots(c), c.text]);
export const same = (a, b) => sig(a) === sig(b);
export const bottles = (n) => (n === 1 ? "בקבוק אחד" : `${n} בקבוקים`);
export const setOf = (c) => SETS.find((s) => WINES.every((w) => (c.in[w.id] ?? 0) === (s[2][w.id] ?? 0)));
export const title = (c) => setOf(c)?.[1] ?? `ארגז של ${bottles(count(c))}`;
export const line = (c) => WINES.filter((w) => c.in[w.id]).map((w) => (c.in[w.id] === 1 ? w.name : `${c.in[w.id]} ${w.name}`)).join(", ");
const int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
export const good = (c) => !!c && !!c.in && typeof c.in === "object" && !Array.isArray(c.in) && Object.entries(c.in).every(([k, v]) => !!wine(k) && int(v, 1, SLOTS)) && int(count(c), 1, SLOTS) && typeof c.text === "string" && c.text.length <= LONG && int(c.n, 1, MAX);
