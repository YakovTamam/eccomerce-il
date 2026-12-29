// Sample catalogue. Prices are whole agorot (1 shekel = 100).
const ITEMS = [
  { id: "sofa", name: "ספה מודולרית", mat: "צמר בוקלה, מילוי נוצות", dim: "330 × 186 ס״מ", agorot: 4200000, kind: "ישיבה", pic: "salon_sofa" },
  { id: "chair", name: "כורסה מסתובבת", mat: "קטיפת מוהר, בסיס ברונזה", dim: "86 × 84 ס״מ", agorot: 1280000, kind: "ישיבה", pic: "salon_chair" },
  { id: "table", name: "שולחן ויולה", mat: "שיש קלקטה ויולה מלא", dim: "130 × 86 ס״מ", agorot: 2450000, kind: "שולחנות", pic: "salon_table" },
  { id: "side", name: "שולחן תוף", mat: "ברונזה מוברשת", dim: "קוטר 54 ס״מ", agorot: 740000, kind: "שולחנות", pic: "salon_table" },
  { id: "lamp", name: "מנורת קריאה", mat: "ברונזה, פס אור מתכוונן", dim: "גובה 162 ס״מ", agorot: 690000, kind: "תאורה", pic: "salon_lamp" },
  { id: "dtable", name: "שולחן סעודה", mat: "אגוז מלא, רגלי שיש ויולה", dim: "360 × 116 ס״מ", agorot: 5800000, kind: "שולחנות", pic: "dining_dtable" },
  { id: "dchair", name: "כיסא סעודה", mat: "צמר, רגלי ברונזה", dim: "58 × 56 ס״מ", agorot: 420000, kind: "ישיבה", pic: "dining_dchair", many: "כיסאות" },
  { id: "pend", name: "טבעת אור", mat: "ברונזה, תלויה על ארבעה חוטים", dim: "270 × 92 ס״מ", agorot: 1650000, kind: "תאורה", pic: "dining_pend" },
  { id: "wine", name: "קיר יין", mat: "ברונזה ואגוז, מואר מבפנים", dim: "לפי מידת הקיר", agorot: 7400000, kind: "אחסון", pic: "dining_wine" },
  { id: "bed", name: "מיטה עם ראש רחב", mat: "צמר בוקלה, מדף שיש", dim: "למזרן 180 × 200 ס״מ", agorot: 4650000, kind: "חדר שינה", pic: "bedroom_bed" },
  { id: "bench", name: "ספסל לרגלי המיטה", mat: "קטיפה, רגלי שיש ויולה", dim: "155 × 46 ס״מ", agorot: 980000, kind: "ישיבה", pic: "bedroom_bench" },
  { id: "globes", name: "שלושה כדורי אור", mat: "זכוכית חלב, ברונזה", dim: "קוטר 21, 15 ו-12 ס״מ", agorot: 560000, kind: "תאורה", pic: "bedroom_globes", many: "קבוצות" },
  { id: "lounge", name: "כורסת קריאה", mat: "אגוז, כריות נוצות", dim: "86 × 92 ס״מ", agorot: 1590000, kind: "ישיבה", pic: "library_lounge", many: "כורסאות" },
  { id: "ottoman", name: "הדום", mat: "אגוז, כרית נוצות", dim: "62 × 50 ס״מ", agorot: 480000, kind: "ישיבה", pic: "library_lounge" },
  { id: "shelf", name: "ספריית קיר", mat: "אגוז וברונזה, אור בכל מדף", dim: "לפי מידת הקיר", agorot: 8900000, kind: "אחסון", pic: "library_shelf" },
  { id: "drum", name: "שולחן צד משיש", mat: "שיש קלקטה ויולה מלא", dim: "קוטר 48 ס״מ", agorot: 690000, kind: "שולחנות", pic: "library_drum" },
];
// css: the swatch on screen. tint: what the undyed cloth in the pictures is multiplied by.
// The cart remembers a cloth by its place in the list, so new ones go last.
const CLOTHS = {
  sofa: [
    { name: "שיבולת שועל", css: "#cdbb9d", tint: [0.82, 0.72, 0.585] },
    { name: "קקאו", css: "#5a4032", tint: [0.17, 0.092, 0.058] },
    { name: "בורדו", css: "#5c1f26", tint: [0.17, 0.028, 0.036] },
    { name: "זית עמוק", css: "#4a4c35", tint: [0.105, 0.112, 0.055] },
    { name: "פחם", css: "#36363a", tint: [0.052, 0.052, 0.058] },
  ],
  chair: [
    { name: "קקאו", css: "#5a4032", tint: [0.115, 0.058, 0.036] },
    { name: "בורדו", css: "#5c1f26", tint: [0.14, 0.022, 0.03] },
    { name: "זית עמוק", css: "#4a4c35", tint: [0.078, 0.08, 0.048] },
    { name: "דבש", css: "#a8743a", tint: [0.42, 0.19, 0.055] },
    { name: "שיבולת שועל", css: "#cdbb9d", tint: [0.76, 0.66, 0.53] },
  ],
  dchair: [
    { name: "קוניאק", css: "#8a5230", tint: [0.12, 0.062, 0.038] },
    { name: "שיבולת שועל", css: "#cdbb9d", tint: [0.76, 0.66, 0.53] },
    { name: "בורדו", css: "#5c1f26", tint: [0.14, 0.022, 0.03] },
    { name: "זית עמוק", css: "#4a4c35", tint: [0.078, 0.08, 0.048] },
    { name: "פחם", css: "#36363a", tint: [0.05, 0.05, 0.056] },
  ],
  bed: [
    { name: "שיבולת שועל", css: "#cdbb9d", tint: [0.78, 0.68, 0.55] },
    { name: "קקאו", css: "#5a4032", tint: [0.17, 0.092, 0.058] },
    { name: "בורדו", css: "#5c1f26", tint: [0.17, 0.028, 0.036] },
    { name: "פחם", css: "#36363a", tint: [0.052, 0.052, 0.058] },
  ],
  lounge: [
    { name: "בורדו", css: "#5c1f26", tint: [0.135, 0.024, 0.031] },
    { name: "קקאו", css: "#5a4032", tint: [0.115, 0.058, 0.036] },
    { name: "זית עמוק", css: "#4a4c35", tint: [0.078, 0.08, 0.048] },
    { name: "דבש", css: "#a8743a", tint: [0.42, 0.19, 0.055] },
    { name: "שיבולת שועל", css: "#cdbb9d", tint: [0.76, 0.66, 0.53] },
  ],
};
// Pieces woven from the same bolt share its colours. Where they share a number in the pictures, they change together.
CLOTHS.ottoman = CLOTHS.lounge;
CLOTHS.bench = CLOTHS.chair;
// A room is one main picture and a close view for each piece. cam: the close view; mask: the cloth's number in the pictures;
// n: how many stand in the room. stir: how much the flames and the sea move, 1 each when left out. steady: its lamps do not flicker like a fire.
const ROOMS = [
  {
    key: "salon",
    name: "הסלון",
    fire: "האח",
    pieces: [
      { item: "sofa", cam: "sofa", mask: 1, cloth: 0 },
      { item: "chair", cam: "chair", mask: 2, cloth: 0 },
      { item: "table", cam: "table" },
      { item: "side", cam: "table" },
      { item: "lamp", cam: "lamp" },
    ],
  },
  {
    key: "dining",
    name: "חדר האוכל",
    fire: "הנרות",
    stir: [0.1, 0.3],
    pieces: [
      { item: "dtable", cam: "dtable" },
      { item: "dchair", cam: "dchair", mask: 3, cloth: 0, n: 9 },
      { item: "pend", cam: "pend" },
      { item: "wine", cam: "wine" },
    ],
  },
  {
    key: "library",
    name: "הספרייה",
    fire: "האח",
    stir: [0.7, 0.3],
    pieces: [
      { item: "lounge", cam: "lounge", mask: 6, cloth: 0, n: 2 },
      { item: "ottoman", cam: "lounge", mask: 6, cloth: 0 },
      { item: "shelf", cam: "shelf" },
      { item: "drum", cam: "drum" },
    ],
  },
  {
    key: "bedroom",
    name: "חדר השינה",
    fire: "כדורי האור",
    stir: [0, 0.5],
    steady: true,
    pieces: [
      { item: "bed", cam: "bed", mask: 4, cloth: 0 },
      { item: "bench", cam: "bench", mask: 5, cloth: 2 },
      { item: "globes", cam: "globes", n: 2 },
      { item: "chair", cam: "seachair", mask: 5, cloth: 2 },
    ],
  },
];
// Hours of the evening: strength and colour of what comes from outside, strength of the lamps and of the fire.
const HOURS = [
  { key: "sunset", name: "שקיעה", out: [2.1, 1.75, 1.6], lamps: 0.5, fire: 0.85 },
  { key: "evening", name: "ערב", out: [1, 1, 1], lamps: 1, fire: 1 },
  { key: "night", name: "לילה", out: [0.07, 0.095, 0.17], lamps: 0.62, fire: 1.35 },
];
