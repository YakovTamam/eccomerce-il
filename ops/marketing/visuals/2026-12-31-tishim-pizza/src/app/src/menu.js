// What the shop sells. Money is in agorot. Prices are examples and the page says so.
export const SIZES = [
  { cm: 24, name: "אישית", people: "לאדם אחד", price: 4200, area: 0.64 },
  { cm: 30, name: "זוגית", people: "לשני אנשים", price: 5400, area: 1 },
  { cm: 36, name: "משפחתית", people: "לשלושה עד ארבעה", price: 6800, area: 1.44 },
];
export const SAUCES = [
  { id: "sauce", name: "עגבניות", text: "עגבניות מרוסקות ומלח. זה הכול.", price: 0 },
  { id: "cream", name: "שמנת", text: "שמנת סמיכה ופלפל שחור.", price: 400 },
  { id: "pesto", name: "פסטו", text: "בזיליקום, שמן זית וצנוברים.", price: 600 },
];
// n = pieces on a 30 cm pizza, gap = how far apart they like to be, w = how much of the table the picture shows
// extra = has a bowl only when the pizza came with it; pour = a thread over the whole pizza
export const TOPPINGS = [
  { id: "cheese", name: "מוצרלה", price: 800, n: 15, gap: 0.42, w: 0.86, z: 0 },
  { id: "potato", name: "תפוח אדמה", price: 600, n: 12, gap: 0.44, w: 0.86, z: 1, extra: true },
  { id: "sweet", name: "בטטה", price: 600, n: 11, gap: 0.46, w: 0.84, z: 2, extra: true },
  { id: "eggplant", name: "חציל מטוגן", price: 900, n: 7, gap: 0.64, w: 1.06, z: 3 },
  { id: "mushroom", name: "פטריות", price: 700, n: 13, gap: 0.4, w: 0.62, z: 4 },
  { id: "onion", name: "בצל סגול", price: 500, n: 10, gap: 0.46, w: 0.72, z: 5 },
  { id: "garlic", name: "שום", price: 300, n: 15, gap: 0.34, w: 0.34, z: 6 },
  { id: "gorgonzola", name: "גורגונזולה", price: 900, n: 10, gap: 0.44, w: 0.56, z: 7, extra: true },
  { id: "tomato", name: "עגבניות שרי", price: 800, n: 11, gap: 0.42, w: 0.5, z: 8 },
  { id: "chili", name: "צ׳ילי טרי", price: 400, n: 14, gap: 0.34, w: 0.34, z: 9 },
  { id: "olive", name: "זיתי קלמטה", price: 600, n: 14, gap: 0.34, w: 0.36, z: 10 },
  { id: "egg", name: "ביצה קשה", price: 700, n: 6, gap: 0.66, w: 0.86, z: 11, after: true },
  { id: "burrata", name: "בוראטה", price: 1800, n: 1, gap: 0.9, w: 1.36, z: 12, after: true },
  { id: "goat", name: "גבינת עיזים", price: 900, n: 11, gap: 0.42, w: 0.5, z: 13, after: true, extra: true },
  { id: "parmesan", name: "פרמזן", price: 900, n: 12, gap: 0.36, w: 0.62, z: 14, after: true },
  { id: "walnut", name: "אגוזי מלך", price: 700, n: 11, gap: 0.42, w: 0.52, z: 15, after: true, extra: true },
  { id: "rocket", name: "רוקט", price: 600, n: 13, gap: 0.34, w: 0.98, z: 16, after: true },
  { id: "basil", name: "בזיליקום", price: 300, n: 7, gap: 0.52, w: 0.78, z: 17, after: true },
  { id: "scallion", name: "בצל ירוק", price: 300, n: 26, gap: 0.24, w: 0.26, z: 18, after: true, extra: true },
  { id: "rosemary", name: "רוזמרין", price: 300, n: 7, gap: 0.56, w: 0.74, z: 19, after: true, extra: true },
  { id: "pistachio", name: "פיסטוקים", price: 900, n: 20, gap: 0.28, w: 0.38, z: 20, after: true },
  { id: "parsley", name: "פטרוזיליה", price: 300, n: 13, gap: 0.34, w: 0.5, z: 21, after: true, extra: true },
  { id: "tahini", name: "טחינה", price: 500, n: 1, gap: 0, w: 3, z: 22, after: true, pour: true },
  { id: "amba", name: "עמבה", price: 400, n: 1, gap: 0, w: 3, z: 23, after: true, pour: true, extra: true },
  { id: "silan", name: "סילאן", price: 400, n: 1, gap: 0, w: 3, z: 24, after: true, pour: true, extra: true },
  { id: "honey", name: "דבש חריף", price: 400, n: 1, gap: 0, w: 3, z: 25, after: true, pour: true },
];
const T = (...ids) => Object.fromEntries(ids.map((i) => [i, { half: false, twice: false }]));
export const PIZZAS = [
  { id: "margherita", name: "מרגריטה", text: "עגבניות, מוצרלה, בזיליקום", sauce: "sauce", top: T("cheese", "basil") },
  { id: "marinara", name: "מרינרה", text: "עגבניות, שום, בזיליקום. בלי גבינה", sauce: "sauce", top: T("garlic", "basil") },
  { id: "funghi", name: "פונגי", text: "שמנת, מוצרלה, פטריות, פרמזן", sauce: "cream", top: T("cheese", "mushroom", "parmesan") },
  { id: "verdura", name: "ורדורה", text: "עגבניות, עגבניות שרי, בצל סגול, זיתים, רוקט", sauce: "sauce", top: T("tomato", "onion", "olive", "rocket") },
  { id: "burrata", name: "בוראטה", text: "פסטו, עגבניות שרי, בוראטה", sauce: "pesto", top: T("tomato", "burrata") },
  // Combinations that real pizzerias serve; the names are ours
  { id: "sabich", name: "סביח", text: "חציל מטוגן, ביצה קשה, עגבניות שרי, טחינה, עמבה, פטרוזיליה", sauce: "sauce", top: T("eggplant", "tomato", "egg", "parsley", "tahini", "amba") },
  { id: "medura", name: "מדורה", text: "שמנת, תפוחי אדמה, מוצרלה, בצל ירוק, רוזמרין", sauce: "cream", top: T("cheese", "potato", "scallion", "rosemary") },
  { id: "boker", name: "קיבוץ", text: "שמנת, בטטה, גבינת עיזים, בצל ירוק, סילאן", sauce: "cream", top: T("sweet", "goat", "scallion", "silan") },
  { id: "rosa", name: "רוזה", text: "שמנת, בצל סגול, פרמזן, פיסטוקים, רוזמרין", sauce: "cream", top: T("onion", "parmesan", "pistachio", "rosemary") },
  { id: "dvash", name: "חורף", text: "שמנת, מוצרלה, גורגונזולה, אגוזי מלך, דבש חריף", sauce: "cream", top: T("cheese", "gorgonzola", "walnut", "honey") },
];
export const size = (cm) => SIZES.find((s) => s.cm === cm);
export const sauce = (id) => SAUCES.find((s) => s.id === id);
export const topping = (id) => TOPPINGS.find((t) => t.id === id);
export const toppingPrice = (id, o) => Math.round((topping(id).price * (o.twice ? 2 : 1) * (o.half ? 0.5 : 1)) / 100) * 100;
export const price = (p) => size(p.cm).price + sauce(p.sauce).price + Object.entries(p.top).reduce((a, [id, o]) => a + toppingPrice(id, o), 0);
export const nis = (a) => (a / 100).toLocaleString("he-IL", { minimumFractionDigits: a % 100 ? 2 : 0 }) + " ₪";
export const crust = (sec) => (sec < 70 ? "קצה בהיר" : sec < 97 ? "קצה מנומר" : "קצה שרוף");
export const list = (a) => (a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " ו" + a.at(-1));
