// four pairs of ours, and every one of them can be changed: the shape, the colour, the lens, the case. Sample prices.
export const SHAPES = [["round", "עגול", "קל ורך על הפנים", 320], ["square", "מרובע", "מסגרת עבה וישרה", 290], ["cat", "חתולי", "פינות שעולות למעלה", 340], ["drop", "טיפה", "עם גשר כפול", 330]];
export const COLS = [["black", "שחור"], ["tort", "צב"], ["honey", "דבש"], ["green", "ירוק בקבוק"]];
export const SIZES = [["s", "צרות"], ["m", "בינוניות"], ["l", "רחבות"]];
export const LENSES = [["grey", "אפור", "הצבעים נשארים כמו שהם"], ["brown", "חום", "חם, עם יותר ניגודיות"], ["green", "ירוק", "רגוע לעין"], ["rose", "ורוד", "בהיר, לשעות אחר הצהריים"], ["blue", "כחול", "קריר כמו המים"]];
export const TINT = { grey: "#8d9397", brown: "#c48f5c", green: "#7fb08a", rose: "#f5a698", blue: "#7fabda" };
export const CASES = [["sand", "חול"], ["coral", "אלמוג"], ["navy", "ים בלילה"]];
export const READY = [
  { id: "tzohar", name: "צוהר", line: "עגול, צב, עדשה חומה", p: { shape: "round", col: "tort", lens: "brown", pol: true, pouch: "sand" } },
  { id: "gal", name: "גל", line: "חתולי, שחור, עדשה אפורה", p: { shape: "cat", col: "black", lens: "grey", pol: true, pouch: "coral" } },
  { id: "migdal", name: "מגדל", line: "מרובע, ירוק בקבוק, עדשה ירוקה", p: { shape: "square", col: "green", lens: "green", pol: true, pouch: "navy" } },
  { id: "dvash", name: "דבש", line: "טיפה, דבש, עדשה ורודה", p: { shape: "drop", col: "honey", lens: "rose", pol: true, pouch: "coral" } },
];
const OWN = { shape: "round", col: "black", lens: "green", pol: false, pouch: "sand" };
export const POL = 70, MAX = 5, DELIVERY = 25, LONG = 12;
export const of = (list, id) => list.find((x) => x[0] === id), readyOne = (id) => READY.find((r) => r.id === id);
export const fresh = (id) => ({ id, n: 1, text: "", size: "m", ...(readyOne(id)?.p ?? OWN) });
const sig = (c) => [c.shape, c.col, c.lens, c.pol].join();
export const same = (a, b) => sig(a) === sig(b) && a.size === b.size && a.pouch === b.pouch && a.text === b.text;
export const title = (c) => READY.find((r) => sig(r.p) === sig(c))?.name ?? "הזוג שלי";
export const price = (c) => of(SHAPES, c.shape)[3] + (c.pol ? POL : 0);
export const list = (c) => `מסגרת: ${of(SHAPES, c.shape)[1]}, ${of(COLS, c.col)[1]}. עדשה: ${of(LENSES, c.lens)[1]}${c.pol ? ", מקוטבת" : ""}`;
export const good = (c) => !!c && (c.id === null || !!readyOne(c.id)) && !!of(SHAPES, c.shape) && !!of(COLS, c.col) && !!of(SIZES, c.size) && !!of(LENSES, c.lens) && typeof c.pol === "boolean" && !!of(CASES, c.pouch) && typeof c.text === "string" && c.text.length <= LONG && Number.isInteger(c.n) && c.n > 0 && c.n <= MAX;
