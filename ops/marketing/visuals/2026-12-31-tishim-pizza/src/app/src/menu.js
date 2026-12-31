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
export const TOPPINGS = [
  { id: "cheese", name: "מוצרלה", price: 800, n: 15, gap: 0.42, w: 0.86, z: 0 },
  { id: "mushroom", name: "פטריות", price: 700, n: 13, gap: 0.4, w: 0.62, z: 2 },
  { id: "onion", name: "בצל סגול", price: 500, n: 10, gap: 0.46, w: 0.72, z: 1 },
  { id: "garlic", name: "שום", price: 300, n: 15, gap: 0.34, w: 0.34, z: 3 },
  { id: "tomato", name: "עגבניות שרי", price: 800, n: 11, gap: 0.42, w: 0.5, z: 4 },
  { id: "chili", name: "צ׳ילי טרי", price: 400, n: 14, gap: 0.34, w: 0.34, z: 5 },
  { id: "olive", name: "זיתי קלמטה", price: 600, n: 14, gap: 0.34, w: 0.36, z: 6 },
  { id: "burrata", name: "בוראטה", price: 1800, n: 1, gap: 0.9, w: 1.36, z: 7, after: true },
  { id: "parmesan", name: "פרמזן", price: 900, n: 12, gap: 0.36, w: 0.62, z: 8, after: true },
  { id: "rocket", name: "רוקט", price: 600, n: 13, gap: 0.34, w: 0.98, z: 9, after: true },
  { id: "basil", name: "בזיליקום", price: 300, n: 7, gap: 0.52, w: 0.78, z: 10, after: true },
];
const T = (...ids) => Object.fromEntries(ids.map((i) => [i, { half: false, twice: false }]));
export const PIZZAS = [
  { id: "margherita", name: "מרגריטה", text: "עגבניות, מוצרלה, בזיליקום", sauce: "sauce", top: T("cheese", "basil") },
  { id: "marinara", name: "מרינרה", text: "עגבניות, שום, בזיליקום. בלי גבינה", sauce: "sauce", top: T("garlic", "basil") },
  { id: "funghi", name: "פונגי", text: "שמנת, מוצרלה, פטריות, פרמזן", sauce: "cream", top: T("cheese", "mushroom", "parmesan") },
  { id: "verdura", name: "ורדורה", text: "עגבניות, עגבניות שרי, בצל סגול, זיתים, רוקט", sauce: "sauce", top: T("tomato", "onion", "olive", "rocket") },
  { id: "burrata", name: "בוראטה", text: "פסטו, עגבניות שרי, בוראטה", sauce: "pesto", top: T("tomato", "burrata") },
];
export const size = (cm) => SIZES.find((s) => s.cm === cm);
export const sauce = (id) => SAUCES.find((s) => s.id === id);
export const topping = (id) => TOPPINGS.find((t) => t.id === id);
export const toppingPrice = (id, o) => Math.round((topping(id).price * (o.twice ? 2 : 1) * (o.half ? 0.5 : 1)) / 100) * 100;
export const price = (p) => size(p.cm).price + sauce(p.sauce).price + Object.entries(p.top).reduce((a, [id, o]) => a + toppingPrice(id, o), 0);
export const nis = (a) => (a / 100).toLocaleString("he-IL", { minimumFractionDigits: a % 100 ? 2 : 0 }) + " ₪";
export const crust = (sec) => (sec < 70 ? "קצה בהיר" : sec < 97 ? "קצה מנומר" : "קצה שרוף");
export const list = (a) => (a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " ו" + a.at(-1));
