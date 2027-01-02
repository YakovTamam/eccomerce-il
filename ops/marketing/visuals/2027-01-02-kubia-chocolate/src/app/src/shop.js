// a bar is twelve squares in four columns, and every column has its own filling. Four of ours, and any other you put together. Sample prices.
export const CHOCS = [["dark", "מריר", "70% קקאו", 42], ["milk", "חלב", "רך וקרמי", 39], ["white", "לבן", "חמאת קקאו ווניל", 39]];
export const FILLS = [["cara", "קרמל מלוח", 4], ["pist", "פיסטוק", 6], ["hazel", "אגוזי לוז", 4], ["rasp", "פטל", 5], ["orange", "תפוז", 4], ["coffee", "קפה", 4]];
export const TOPS = [["none", "בלי", 0], ["salt", "מלח ים", 3], ["pist", "פיסטוקים", 6], ["rasp", "פטל מיובש", 6], ["nibs", "פולי קקאו", 4]];
export const PAPERS = [["gold", "חרדל"], ["cream", "שמנת"], ["pink", "ורוד"], ["red", "אדום"]];
export const READY = [
  { id: "laila", name: "לילה", line: "מריר, קרמל מלוח ואגוזי לוז, מלח ים", p: { choc: "dark", fills: ["hazel", "cara", "hazel", "cara"], top: "salt", paper: "gold" } },
  { id: "bustan", name: "בוסתן", line: "חלב, פיסטוק ותפוז, פיסטוקים מלמעלה", p: { choc: "milk", fills: ["orange", "pist", "orange", "pist"], top: "pist", paper: "cream" } },
  { id: "shkia", name: "שקיעה", line: "לבן, פטל ופיסטוק, פטל מיובש", p: { choc: "white", fills: ["pist", "rasp", "pist", "rasp"], top: "rasp", paper: "pink" } },
  { id: "kafe", name: "קפה ראשון", line: "חלב, אגוזי לוז וקפה, פולי קקאו", p: { choc: "milk", fills: ["coffee", "hazel", "coffee", "hazel"], top: "nibs", paper: "red" } },
];
const OWN = { choc: "dark", fills: ["orange", "rasp", "pist", "cara"], top: "none", paper: "pink" };
export const MAX = 10, DELIVERY = 25, LONG = 14;
export const of = (list, id) => list.find((x) => x[0] === id), cost = (list, id) => of(list, id).at(-1), readyOne = (id) => READY.find((r) => r.id === id);
export const fresh = (id) => ({ id, n: 1, text: "", ...structuredClone(readyOne(id)?.p ?? OWN) });
const sig = (c) => [c.choc, ...c.fills, c.top].join();
export const same = (a, b) => sig(a) === sig(b) && a.paper === b.paper && a.text === b.text;
export const title = (c) => READY.find((r) => sig(r.p) === sig(c))?.name ?? "השוקולד שלי";
export const label = (c) => c.text.trim() || title(c);
export const price = (c) => cost(CHOCS, c.choc) + cost(TOPS, c.top) + c.fills.reduce((a, f) => a + cost(FILLS, f), 0);
export const list = (c) => { const f = [...new Set([...c.fills].reverse())].map((x) => [of(FILLS, x)[1], c.fills.filter((y) => y === x).length]); return `שוקולד ${of(CHOCS, c.choc)[1]}. מילוי: ${f.length === 1 ? f[0][0] : f.map(([n, k]) => (k > 1 ? `${n} (${k} טורים)` : n)).join(", ")}${c.top === "none" ? "" : `. מלמעלה: ${of(TOPS, c.top)[1]}`}`; };
export const contains = (c) => { const milk = c.choc !== "dark" || c.fills.some((f) => ["cara", "pist", "hazel", "coffee"].includes(f)), nuts = c.top === "pist" || c.fills.some((f) => f === "pist" || f === "hazel"); return milk || nuts ? `מכיל: ${[milk && "חלב", nuts && "אגוזים"].filter(Boolean).join(", ")}.` : ""; };
export const good = (c) => !!c && (c.id === null || !!readyOne(c.id)) && !!of(CHOCS, c.choc) && Array.isArray(c.fills) && c.fills.length === 4 && c.fills.every((f) => !!of(FILLS, f)) && !!of(TOPS, c.top) && !!of(PAPERS, c.paper) && typeof c.text === "string" && c.text.length <= LONG && Number.isInteger(c.n) && c.n > 0 && c.n <= MAX;
// the pictures of one bar, from the back to the front: [the place it fills, the picture]
export const layers = (c) => [["b", `b_${c.choc}`], ...(c.top === "none" ? [] : [["tb", `t_${c.top}_b`]]), ...[0, 1, 2, 3].flatMap((i) => [[`q${i}`, `q_${c.choc}_${i}`], ...(c.top === "none" ? [] : [[`t${i}`, `t_${c.top}_${i}`]])])];
