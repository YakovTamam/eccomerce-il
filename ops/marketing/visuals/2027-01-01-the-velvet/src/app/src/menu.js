// The four boxes and the sixteen pieces. Money is in agorot. Prices and details are examples and the page says so.
export const SETS = [["d", "יהלומים"], ["r", "רובינים"], ["g", "זהב"], ["p", "פנינים"]];
export const KINDS = [["ring", "טבעות"], ["ear", "עגילים"], ["neck", "שרשראות"], ["brac", "צמידים"]];
export const METALS = [["white", "זהב לבן", "#e3e4e6", null], ["yellow", "זהב צהוב", "#e2b565", [255, 215, 144]], ["rose", "זהב ורוד", "#dba48c", [255, 204, 179]]];
const P = (id, name, price, line, metal, sizes) => ({ id, set: id[0], kind: id.slice(2), name, price: price * 100, line, metal, sizes });
const RING = [["48", "48"], ["50", "50"], ["52", "52"], ["54", "54"], ["56", "56"], ["58", "58"], ["60", "60"], ["ask", "לא בטוחים"]], CHAIN = [["40", "40 ס״מ"], ["45", "45 ס״מ"], ["50", "50 ס״מ"]];
export const PIECES = [
  P("d_neck", "שרשרת הילה", 14900, "יהלום עגול בתוך טבעת של יהלומים קטנים, על שרשרת עדינה.", "white", CHAIN),
  P("d_ring", "טבעת סוליטר", 18500, "יהלום עגול אחד במרכז, ויהלומים קטנים לאורך הטבעת.", "white", RING),
  P("d_ear", "עגילי יהלומים תלויים", 17200, "יהלום עגול למעלה, יהלום אובלי למטה, והם זזים יחד איתכם.", "white"),
  P("d_brac", "צמיד טניס", 24500, "שורה אחת של יהלומים, בלי הפסקה, מסביב לכל היד.", "white"),
  P("r_neck", "שרשרת רובין", 15800, "רובין אובלי בתוך טבעת של יהלומים קטנים.", "yellow", CHAIN),
  P("r_ring", "טבעת רובין", 21000, "רובין אובלי גדול, וסביבו יהלומים קטנים.", "yellow", RING),
  P("r_ear", "עגילי רובין תלויים", 18900, "יהלום עגול למעלה ורובין אובלי למטה.", "yellow"),
  P("r_brac", "צמיד רובינים ויהלומים", 23000, "רובין, יהלום, רובין, יהלום, מסביב לכל היד.", "yellow"),
  P("g_neck", "שרשרת חוליות", 8900, "חוליות פתוחות, קלות על הצוואר.", "yellow", CHAIN),
  P("g_ring", "טבעת חלקה", 3200, "טבעת רחבה ומעוגלת, בלי אבנים.", "yellow", RING),
  P("g_ear", "עגילי חישוק", 3900, "חישוק שמתעבה לקראת המרכז.", "yellow"),
  P("g_brac", "צמיד חוליות", 12400, "חוליות עבות ומלאות, שנסגרות זו על זו.", "yellow"),
  P("p_neck", "מחרוזת פנינים", 7800, "הפנינה הגדולה במרכז, והן הולכות וקטנות לשני הצדדים.", "", [["42", "42 ס״מ"], ["45", "45 ס״מ"], ["50", "50 ס״מ"]]),
  P("p_ring", "טבעת פנינה", 4900, "פנינה אחת, ויהלומים קטנים לאורך הטבעת.", "yellow", RING),
  P("p_ear", "עגילי פנינה", 6400, "יהלום למעלה, ופנינה שתלויה מתחתיו.", "yellow"),
  P("p_brac", "צמיד פנינים", 5200, "פנינים שוות בגודלן, וסוגר זהב עם יהלומים.", "yellow"),
];
export const MAX = 5, LETTERS = 16;
export const piece = (id) => PIECES.find((p) => p.id === id), metal = (m) => METALS.find((x) => x[0] === m), setName = (s) => SETS.find((x) => x[0] === s)[1];
export const nis = (a) => `${(a / 100).toLocaleString("he-IL", { maximumFractionDigits: 2 })} ₪`;
export const sizeText = (p, s) => (!p.sizes ? "" : p.kind === "ring" ? (s === "ask" ? "נתאים את המידה יחד" : `מידה ${s}`) : `${s} ס״מ`);
export const good = (l) => { const p = l && piece(l.id); return !!p && (p.metal ? !!metal(l.metal) : l.metal === "") && (p.sizes ? p.sizes.some((s) => s[0] === l.size) : l.size === "") && typeof l.text === "string" && l.text.length <= LETTERS && (p.kind === "ring" || !l.text) && Number.isInteger(l.n) && l.n > 0 && l.n <= MAX; };
const DAY = ["ראשון", "שני", "שלישי", "רביעי", "חמישי", "שישי"], OPEN = [[9, 18], [9, 18], [9, 18], [9, 18], [9, 18], [8, 14]];
export function days(now) { // two hour windows, the next three open days with any left
  const out = [];
  for (let i = 0; out.length < 3; i++) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i); if (d.getDay() === 6) continue; const [a, b] = OPEN[d.getDay()], times = [];
    for (let h = a; h < b; h += 3) if (new Date(d).setHours(h) - now >= 2 * 36e5) times.push(`${h}:00 עד ${Math.min(h + 3, b)}:00`);
    if (times.length) out.push({ id: `${d.getDate()}.${d.getMonth() + 1}`, name: i === 0 ? "היום" : i === 1 ? "מחר" : `יום ${DAY[d.getDay()]}`, times });
  }
  return out;
}
