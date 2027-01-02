// four scents, one for every part of the day, and the bottle they come in. Sample prices.
export const SCENTS = [
  { id: "sadin", name: "סדין", hour: "07:00", room: "חדר שינה בבוקר", line: "כותנה נקייה ועלה תאנה", notes: ["עלה תאנה, אגס", "כותנה, אירוס", "מושק לבן, ארז"], mist: "255,246,236" },
  { id: "pardes", name: "פרדס", hour: "12:30", room: "קשת שנפתחת לעצי תפוז", line: "תפוז ופריחת הדר", notes: ["תפוז, עלי הדר", "פריחת הדר", "עץ אורן, ענבר"], mist: "255,240,205" },
  { id: "sifriya", name: "ספרייה", hour: "18:45", room: "ספרים, כורסה ואח", line: "עור, תה שחור וקינמון", notes: ["קינמון, הל", "עור, תה שחור", "ארז, וניל"], mist: "255,214,176" },
  { id: "gag", name: "גג", hour: "23:00", room: "מעל העיר בלילה", line: "יסמין ואוויר קריר", notes: ["ברגמוט, פלפל ורוד", "יסמין לילה", "ענבר, עץ אלמוג"], mist: "205,220,255" },
];
export const WHEN = [["now", "מיד אחרי ההתזה", "הפתיחה"], ["hour", "אחרי שעה", "הלב"], ["eve", "מה שנשאר בערב", "הבסיס"]];
export const SIZES = [["30", "30 מ״ל", 190, 0.72], ["50", "50 מ״ל", 270, 0.85], ["100", "100 מ״ל", 390, 1]];
export const CAPS = [["nut", "אגוז", 0], ["brass", "פליז", 40], ["stone", "אבן", 30]];
export const MAX = 5, DELIVERY = 25, LONG = 14;
export const of = (list, id) => list.find((x) => x[0] === id), scent = (id) => SCENTS.find((s) => s.id === id);
export const fresh = (id) => ({ id, n: 1, text: "", size: "50", cap: "nut" });
export const same = (a, b) => ["id", "text", "size", "cap"].every((k) => a[k] === b[k]);
export const title = (c) => scent(c.id).name;
export const price = (c) => of(SIZES, c.size)[2] + of(CAPS, c.cap)[2];
export const line = (c) => `${of(SIZES, c.size)[1]}, פקק ${of(CAPS, c.cap)[1]}`;
export const good = (c) => !!c && !!scent(c.id) && !!of(SIZES, c.size) && !!of(CAPS, c.cap) && typeof c.text === "string" && c.text.length <= LONG && Number.isInteger(c.n) && c.n > 0 && c.n <= MAX;
