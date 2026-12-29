// true: every camera frame exists (walk in, turn the stage). false: a soft zoom between the two finished pictures.
const WALK = false;
// Sample catalogue. Prices are whole agorot (1 shekel = 100).
const ITEMS = [
  {
    id: "sofa",
    name: "ספה תלת מושבית",
    mat: "קטיפה, רגלי אגוז",
    dim: "270 × 102 ס״מ",
    agorot: 980000,
    kind: "ספות וכורסאות",
    short: "ספה",
    size: "w",
  },
  {
    id: "armchair",
    name: "כורסת קריאה",
    mat: "אלון, בד בוקלה",
    dim: "74 × 90 ס״מ",
    agorot: 390000,
    kind: "ספות וכורסאות",
    short: "כורסה",
  },
  {
    id: "coffee",
    name: "שולחן סלון",
    mat: "טרוורטין",
    dim: "125 × 78 ס״מ",
    agorot: 420000,
    kind: "שולחנות",
    short: "שולחן",
  },
  {
    id: "sideboard",
    name: "מזנון פסים",
    mat: "אלון, ידיות פליז",
    dim: "190 × 44 ס״מ",
    agorot: 640000,
    kind: "אחסון",
  },
  {
    id: "shelf",
    name: "כוננית ספרים",
    mat: "אגוז",
    dim: "130 × 34 ס״מ",
    agorot: 590000,
    kind: "אחסון",
    size: "t",
  },
  {
    id: "dtable",
    name: "שולחן אוכל עגול",
    mat: "אלון",
    dim: "קוטר 136 ס״מ",
    agorot: 760000,
    kind: "שולחנות",
  },
  {
    id: "dchair",
    name: "כיסא אוכל",
    mat: "אגוז, מושב ארוג",
    dim: "44 × 50 ס״מ",
    agorot: 125000,
    kind: "כיסאות",
  },
  {
    id: "bed",
    name: "מיטה זוגית מרופדת",
    mat: "בד זית",
    dim: "למזרן 160 × 200 ס״מ",
    agorot: 870000,
    kind: "מיטות",
    size: "w",
  },
  {
    id: "lamp",
    name: "מנורת עמידה",
    mat: "פליז, בסיס אבן",
    dim: "גובה 170 ס״מ",
    agorot: 145000,
    kind: "תאורה",
    short: "מנורה",
  },
];
const ON_STAGE = ["sofa", "armchair", "coffee", "lamp"];
// css: the swatch on screen. tint: what the white-upholstered pictures are multiplied by.
const FABRICS = {
  sofa: [
    { name: "חמרה", css: "#b8481f", tint: [0.56, 0.135, 0.045] },
    { name: "שמנת", css: "#d8cbb8", tint: [0.8, 0.68, 0.52] },
    { name: "זית", css: "#5b6236", tint: [0.15, 0.17, 0.06] },
    { name: "כחול לילה", css: "#2b4258", tint: [0.045, 0.085, 0.145] },
    { name: "חרדל", css: "#c98a2c", tint: [0.66, 0.34, 0.065] },
  ],
  armchair: [
    { name: "שמנת", css: "#ded3c1", tint: [0.88, 0.78, 0.64] },
    { name: "זית", css: "#5b6236", tint: [0.15, 0.17, 0.06] },
    { name: "כחול לילה", css: "#2b4258", tint: [0.045, 0.085, 0.145] },
    { name: "חמרה", css: "#b8481f", tint: [0.56, 0.135, 0.045] },
  ],
};
const STAGES = [
  { id: "s0", name: "סלון ערב", open: true },
  { id: "s1", name: "פינת קריאה" },
  { id: "", name: "פינת אוכל" },
  { id: "s2", name: "סלון בהיר" },
  { id: "s4", name: "ספרייה" },
  { id: "s3", name: "פינת שיחה" },
  { id: "", name: "חדר שינה" },
];
