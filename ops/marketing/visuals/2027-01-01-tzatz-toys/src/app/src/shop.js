// five wooden toys of our own. Sample prices.
export const TOYS = [
  { id: "robot", box: "הרובוט", name: "הרובוט הצועד", price: 179, line: "צועד במקום, מסובב את הראש, והמפתח בגב מסתובב איתו.", size: "15 ס״מ", colors: [["ירוק ים", "#2f8f8a"], ["אדום", "#c8442f"], ["חרדל", "#dca23a"]] },
  { id: "elephant", box: "הפיל", name: "הפיל המברך", price: 159, line: "מרים את החדק לשלום ומנפנף באוזניים.", size: "11 ס״מ", colors: [["כחול", "#5f8fbd"], ["אפור", "#9a9a97"], ["ורוד עתיק", "#c98a87"]] },
  { id: "rabbit", box: "הארנבת", name: "הארנבת הקופצת", price: 129, line: "קופצת על המקום, והאוזניים עפות אחריה.", size: "18 ס״מ", colors: [["ורוד", "#dba497"], ["תכלת אפור", "#9ba6b8"], ["שמנת", "#e6d3b0"]] },
  { id: "bear", box: "הדוב", name: "הדוב המתופף", price: 149, line: "יש לו תוף, שני מקלות ושום כוונה לישון.", size: "14 ס״מ", colors: [["כתום", "#d0662b"], ["חום", "#7b4c31"], ["דבש", "#e4c692"]] },
  { id: "whale", box: "הלווייתן", name: "הלווייתן המתגלגל", price: 139, line: "נוסע קדימה ואחורה, והמים קופצים לו מהראש.", size: "10 ס״מ", colors: [["חרדל", "#dca23a"], ["כחול עמוק", "#2f6f96"], ["ירוק", "#6fa58d"]] },
];
export const toy = (id) => TOYS.find((t) => t.id === id), GIFT = 12, DELIVERY = 25, MAX = 9, LONG = 10;
export const fresh = (id) => ({ id, color: 0, name: "", gift: true, card: "", n: 1 });
export const price = (c) => toy(c.id).price + (c.gift ? GIFT : 0);
export const cleanName = (s) => s.replace(/[^\p{L}\p{M}\d '׳״"-]/gu, "").replace(/\s+/g, " ").slice(0, LONG);
export const good = (c) => !!c && !!toy(c.id) && [0, 1, 2].includes(c.color) && typeof c.name === "string" && cleanName(c.name) === c.name && typeof c.gift === "boolean" && typeof c.card === "string" && c.card.length <= 120 && Number.isInteger(c.n) && c.n > 0 && c.n <= MAX;
