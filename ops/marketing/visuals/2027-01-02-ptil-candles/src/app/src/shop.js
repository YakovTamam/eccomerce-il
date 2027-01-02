// seven candles. What is burning on the table is what is in the order. Sample prices and hours.
export const CANDLES = [
  { id: "taper", name: "זוג נרות ארוכים", price: 58, hours: 9 },
  { id: "tall", name: "עמוד גבוה", price: 89, hours: 90 },
  { id: "short", name: "עמוד נמוך", price: 64, hours: 45 },
  { id: "jar", name: "צנצנת", price: 98, hours: 50 },
  { id: "bowl", name: "קערה עם שלוש פתילות", price: 129, hours: 35 },
  { id: "lantern", name: "פנס לחלון", price: 169, hours: 40 },
  { id: "niche", name: "חמש כוסיות", price: 39, hours: 5 },
];
export const SETS = [["solo", "ערב לבד", ["jar", "niche"]], ["two", "ארוחה לשניים", ["taper", "bowl"]], ["friday", "ליל שישי", ["taper", "short", "niche"]], ["all", "כל הבית", CANDLES.map((c) => c.id)]];
export const SCENTS = [["plain", "שעווה טבעית", "בלי ריח", [1, 1, 1]], ["honey", "דבש", "דבש ווניל", [1, 0.64, 0.2]], ["fig", "תאנה", "תאנה ועץ ארז", [0.2, 0.045, 0.075]], ["sage", "מרווה", "מרווה ולימון", [0.27, 0.42, 0.31]]]; // the last one: how the wax takes the light
export const PAPERS = [["raw", "טבעי", [1, 1, 1]], ["wine", "יין", [0.42, 0.11, 0.1]], ["olive", "זית", [0.36, 0.42, 0.24]]];
export const MAX = 5, DELIVERY = 25, LONG = 22;
export const of = (list, id) => list.find((x) => x[0] === id), candle = (id) => CANDLES.find((c) => c.id === id);
export const fresh = () => ({ lit: {}, n: 1, paper: "raw", text: "" });
export const lit = (c) => CANDLES.filter((k) => c.lit[k.id]), price = (c) => lit(c).reduce((a, k) => a + k.price, 0), hours = (c) => lit(c).reduce((a, k) => a + k.hours, 0);
const sig = (c) => JSON.stringify([lit(c).map((k) => [k.id, c.lit[k.id]]), c.paper, c.text]);
export const same = (a, b) => sig(a) === sig(b);
export const title = (c) => { const l = lit(c), s = SETS.find((x) => x[2].length === l.length && x[2].every((i) => c.lit[i])); return s ? s[1] : l.length === 1 ? l[0].name : `${l.length} סוגי נרות`; };
export const line = (c) => { const by = new Map(); for (const k of lit(c)) { const s = c.lit[k.id]; by.set(s, [...(by.get(s) ?? []), k.name]); } return [...by].map(([s, l]) => `${of(SCENTS, s)[1]}: ${l.join(", ")}`); };
export const good = (c) => !!c && !!c.lit && typeof c.lit === "object" && !Array.isArray(c.lit) && Object.keys(c.lit).length > 0 && Object.entries(c.lit).every(([k, s]) => !!candle(k) && !!of(SCENTS, s)) && !!of(PAPERS, c.paper) && typeof c.text === "string" && c.text.length <= LONG && Number.isInteger(c.n) && c.n > 0 && c.n <= MAX;
