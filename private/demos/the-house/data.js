// Sample catalogue. Prices are whole agorot (1 shekel = 100).
const ITEMS = [
  { id: "sofa", name: "ספה מודולרית", mat: "צמר בוקלה, מילוי נוצות", dim: "330 × 186 ס״מ", agorot: 4200000, kind: "ישיבה", pic: "salon_sofa" },
  { id: "chair", name: "כורסה מסתובבת", mat: "קטיפת מוהר, בסיס ברונזה", dim: "86 × 84 ס״מ", agorot: 1280000, kind: "ישיבה", pic: "salon_chair" },
  { id: "table", name: "שולחן ויולה", mat: "שיש קלקטה ויולה מלא", dim: "130 × 86 ס״מ", agorot: 2450000, kind: "שולחנות", pic: "salon_table" },
  { id: "side", name: "שולחן תוף", mat: "ברונזה מוברשת", dim: "קוטר 54 ס״מ", agorot: 740000, kind: "שולחנות", pic: "salon_table" },
  { id: "lamp", name: "מנורת קריאה", mat: "ברונזה, פס אור מתכוונן", dim: "גובה 162 ס״מ", agorot: 690000, kind: "תאורה", pic: "salon_lamp" },
  { id: "dtable", name: "שולחן סעודה", mat: "אגוז מלא, רגלי שיש ויולה", dim: "360 × 116 ס״מ", agorot: 5800000, kind: "שולחנות", pic: "dining_dtable" },
  {
    id: "dtable2",
    name: "שולחן סעודה עגול",
    mat: "שיש ויולה מלא, בסיס אגוז מחורץ",
    dim: "קוטר 210 ס״מ",
    agorot: 6400000,
    kind: "שולחנות",
    pic: "dining_dtable-22",
  },
  {
    id: "dtable3",
    name: "שולחן זכוכית מעושנת",
    mat: "זכוכית מעושנת, שתי קשתות ברונזה",
    dim: "350 × 114 ס״מ",
    agorot: 5200000,
    kind: "שולחנות",
    pic: "dining_dtable-33",
  },
  {
    id: "dtable4",
    name: "שולחן אובלי נטוי",
    mat: "קרמיקה בהירה, עמוד ברונזה אלכסוני",
    dim: "352 × 128 ס״מ",
    agorot: 4900000,
    kind: "שולחנות",
    pic: "dining_dtable-42",
  },
  {
    id: "dtable5",
    name: "שולחן נפתח",
    mat: "קרמיקה בהירה, להבי ברונזה מוצלבים",
    dim: "350 × 112 ס״מ כשהוא פתוח",
    agorot: 4600000,
    kind: "שולחנות",
    pic: "dining_dtable-53",
  },
  {
    id: "dtable6",
    name: "שולחן מפוסל",
    mat: "קרמיקה בגוון פחם, שתי רגליים חצובות",
    dim: "340 × 114 ס״מ",
    agorot: 4400000,
    kind: "שולחנות",
    pic: "dining_dtable-61",
  },
  { id: "dchair", name: "כיסא סעודה", mat: "צמר, רגלי ברונזה", dim: "58 × 56 ס״מ", agorot: 420000, kind: "ישיבה", pic: "dining_dchair" },
  { id: "dchair2", name: "כיסא ענן", mat: "צמר בוקלה, שלד אגוז", dim: "66 × 60 ס״מ", agorot: 480000, kind: "ישיבה", pic: "dining_dchair-12" },
  { id: "dchair3", name: "כיסא עור", mat: "עור מלא, קו ברונזה אחד", dim: "47 × 56 ס״מ", agorot: 540000, kind: "ישיבה", pic: "dining_dchair-33" },
  {
    id: "pend",
    name: "טבעת אור",
    mat: "ברונזה, תלויה על ארבעה חוטים",
    dim: "270 × 92 ס״מ, או עיגול בקוטר 144 ס״מ",
    agorot: 1650000,
    kind: "תאורה",
    pic: "dining_pend",
  },
  { id: "wine", name: "קיר יין", mat: "ברונזה ואגוז, מואר מבפנים", dim: "לפי מידת הקיר", agorot: 7400000, kind: "אחסון", pic: "dining_wine" },
  { id: "bed", name: "מיטה עם ראש רחב", mat: "צמר בוקלה, מדף שיש", dim: "למזרן 180 × 200 ס״מ", agorot: 4650000, kind: "חדר שינה", pic: "bedroom_bed" },
  { id: "bed2", name: "מיטת אפיריון", mat: "אגוז וברונזה, וילון שקוף", dim: "למזרן 180 × 200 ס״מ", agorot: 7200000, kind: "חדר שינה", pic: "bedroom_bed-2" },
  { id: "bed3", name: "מיטה מעוגלת", mat: "כולה צמר בוקלה", dim: "למזרן 180 × 200 ס״מ", agorot: 5900000, kind: "חדר שינה", pic: "bedroom_bed-3" },
  {
    id: "bed4",
    name: "מיטה עם גב עור",
    mat: "אריג פשתן על גב עור, רגליים שחורות",
    dim: "למזרן 180 × 200 ס״מ",
    agorot: 3900000,
    kind: "חדר שינה",
    pic: "bedroom_bed-4",
  },
  {
    id: "bed5",
    name: "מיטה מוארת",
    mat: "אריג פשתן, שלוש כריות גב ואור ביניהן",
    dim: "למזרן 180 × 200 ס״מ",
    agorot: 4800000,
    kind: "חדר שינה",
    pic: "bedroom_bed-5",
  },
  { id: "bench", name: "ספסל לרגלי המיטה", mat: "קטיפה, רגלי שיש ויולה", dim: "155 × 46 ס״מ", agorot: 980000, kind: "ישיבה", pic: "bedroom_bench" },
  {
    id: "globes",
    name: "שלושה כדורי אור",
    mat: "זכוכית חלב, ברונזה",
    dim: "קוטר 21, 15 ו-12 ס״מ",
    agorot: 560000,
    kind: "תאורה",
    pic: "bedroom_globes",
    many: "קבוצות",
  },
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
  dchair2: [
    { name: "שיבולת שועל", css: "#cdbb9d", tint: [0.76, 0.66, 0.53] },
    { name: "קקאו", css: "#5a4032", tint: [0.17, 0.092, 0.058] },
    { name: "בורדו", css: "#5c1f26", tint: [0.17, 0.028, 0.036] },
    { name: "זית עמוק", css: "#4a4c35", tint: [0.105, 0.112, 0.055] },
    { name: "פחם", css: "#36363a", tint: [0.052, 0.052, 0.058] },
  ],
  dchair3: [
    { name: "אספרסו", css: "#3d2820", tint: [0.165, 0.086, 0.056] },
    { name: "קוניאק", css: "#8a5230", tint: [0.42, 0.18, 0.078] },
    { name: "בורדו", css: "#5c1f26", tint: [0.27, 0.046, 0.058] },
    { name: "שחור", css: "#222124", tint: [0.07, 0.07, 0.078] },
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
CLOTHS.bed2 = CLOTHS.bed3 = CLOTHS.bed4 = CLOTHS.bed5 = CLOTHS.bed;
// A room is one main picture and a close view for each piece. cam: the close view; mask: the cloth's number in the pictures;
// n: how many stand in the room. stir: how much the flames and the sea move, 1 each when left out. steady: its lamps do not flicker like a fire.
// sets: pieces that come in several models, each chosen by itself. A piece with set: 0 is whichever model stands there now.
// look: the ending of a picture's name for the chosen models (counted from 0). "" is the first of each.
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
    sets: [
      {
        name: "שולחן",
        models: [
          { item: "dtable", short: "אגוז", seats: 9 },
          { item: "dtable2", short: "עגול", seats: 8 },
          { item: "dtable3", short: "זכוכית", seats: 9 },
          { item: "dtable4", short: "אובלי", seats: 9 },
          { item: "dtable5", short: "נפתח", seats: 9 },
          { item: "dtable6", short: "מפוסל", seats: 9 },
        ],
      },
      {
        name: "כיסאות",
        models: [
          { item: "dchair", short: "צמר", mask: 3, cloth: 0 },
          { item: "dchair2", short: "בוקלה", mask: 7, cloth: 0 },
          { item: "dchair3", short: "עור", mask: 8, cloth: 0 },
        ],
      },
    ],
    look: (cam, [table, chair]) => (cam === "wine" ? "" : cam === "pend" ? (table === 1 ? "-2" : "") : table || chair ? `-${table + 1}${chair + 1}` : ""),
    pieces: [
      { set: 0, cam: "dtable" },
      { set: 1, cam: "dchair" },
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
    sets: [
      {
        name: "מיטה",
        models: [
          { item: "bed", short: "ראש רחב", mask: 4, cloth: 0 },
          { item: "bed2", short: "אפיריון", mask: 9, cloth: 1 },
          { item: "bed3", short: "מעוגלת", mask: 10, cloth: 0 },
          { item: "bed4", short: "גב עור", mask: 11, cloth: 0 },
          { item: "bed5", short: "מוארת", mask: 4, cloth: 0 },
        ],
      },
    ],
    look: (cam, [bed]) => (bed ? `-${bed + 1}` : ""),
    pieces: [
      { set: 0, cam: "bed" },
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
