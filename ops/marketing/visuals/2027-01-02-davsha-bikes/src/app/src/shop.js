// a bicycle is a frame and what goes on it. Four of our own, and any other you put together. Sample prices.
export const SHAPES = [["step", "שלדה נמוכה", "עולים בלי להרים רגל", 1520], ["classic", "שלדה ישרה", "קלה ומהירה יותר", 1450]];
export const COLS = [["cream", "שמנת"], ["green", "ירוק בקבוק"], ["blue", "כחול ים"], ["mustard", "חרדל"]];
export const TYRES = [["black", "שחור", 640], ["tan", "דופן חומה", 690], ["cream", "שמנת", 690]];
export const BARS = [["city", "עירוני", 190], ["flat", "ישר", 170], ["drop", "מירוץ", 290]];
export const SADS = [["brown", "עור חום", 240], ["black", "עור שחור", 240]];
export const EXTRAS = [["fen", "כנפות", "הבגדים נשארים נקיים", 160], ["rack", "סבל אחורי", "פלדה ועץ אלון", 190], ["basket", "סל נצרים", "מקדימה, על הכידון", 150], ["lamp", "פנס כרום", "נטען, מקדימה", 120]];
export const SIZES = [["s", "עד 1.65"], ["m", "1.65 עד 1.80"], ["l", "מעל 1.80"]];
export const READY = [
  { id: "shdera", name: "השדרה", line: "סל נצרים, סבל וכנפות", p: { shape: "step", col: "cream", tyre: "cream", bar: "city", sad: "brown", ex: ["fen", "rack", "basket"] } },
  { id: "namal", name: "הנמל", line: "שלדה ישרה, כידון ישר ופנס", p: { shape: "classic", col: "blue", tyre: "black", bar: "flat", sad: "black", ex: ["lamp"] } },
  { id: "pardes", name: "הפרדס", line: "כנפות, סבל ופנס", p: { shape: "step", col: "green", tyre: "tan", bar: "city", sad: "brown", ex: ["fen", "rack", "lamp"] } },
  { id: "maslul", name: "המסלול", line: "כידון מירוץ, בלי תוספות", p: { shape: "classic", col: "mustard", tyre: "tan", bar: "drop", sad: "brown", ex: [] } },
];
const OWN = { shape: "classic", col: "green", tyre: "tan", bar: "flat", sad: "brown", ex: [] };
export const MAX = 5, DELIVERY = 120;
export const of = (list, id) => list.find((x) => x[0] === id), cost = (list, id) => of(list, id).at(-1), readyOne = (id) => READY.find((r) => r.id === id);
export const fresh = (id) => ({ id, size: "m", n: 1, ...structuredClone(readyOne(id)?.p ?? OWN) });
const sig = (c) => [c.shape, c.col, c.tyre, c.bar, c.sad, ...[...c.ex].sort()].join();
export const same = (a, b) => sig(a) === sig(b) && a.size === b.size;
export const title = (c) => READY.find((r) => sig(r.p) === sig(c))?.name ?? "האופניים שלי";
export const price = (c) => cost(SHAPES, c.shape) + cost(TYRES, c.tyre) + cost(BARS, c.bar) + cost(SADS, c.sad) + c.ex.reduce((a, e) => a + cost(EXTRAS, e), 0);
export const list = (c) => `${of(SHAPES, c.shape)[1]} בצבע ${of(COLS, c.col)[1]}, צמיגים: ${of(TYRES, c.tyre)[1]}, כידון ${of(BARS, c.bar)[1]}, אוכף ${of(SADS, c.sad)[1]}${c.ex.length ? `, ${EXTRAS.filter((e) => c.ex.includes(e[0])).map((e) => e[1]).join(", ")}` : ""}`;
export const good = (c) => !!c && (c.id === null || !!readyOne(c.id)) && !!of(SHAPES, c.shape) && !!of(COLS, c.col) && !!of(TYRES, c.tyre) && !!of(BARS, c.bar) && !!of(SADS, c.sad) && !!of(SIZES, c.size) && Array.isArray(c.ex) && new Set(c.ex).size === c.ex.length && c.ex.every((e) => !!of(EXTRAS, e)) && Number.isInteger(c.n) && c.n > 0 && c.n <= MAX;
// the pictures of one bicycle, from the back to the front: [the place it fills, the picture]
export const layers = (c) => { const x = (e) => c.ex.includes(e); return [["fb", `f_${c.shape}_${c.col}_b`], ["wr", `w_${c.tyre}_r`], ["wf", `w_${c.tyre}_f`], x("fen") && ["fen", `fen_${c.col}`], ["ff", `f_${c.shape}_${c.col}_f`], ["drive", "drive"], x("rack") && ["rack", "rack"], ["sad", `sad_${c.sad}`], ["bar", `bar_${c.bar}`], x("lamp") && ["lamp", x("basket") ? "lamp_low" : "lamp"], x("basket") && ["basket", "basket"]].filter(Boolean); };
