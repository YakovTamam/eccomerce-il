// one lipstick, and everything about it can be changed: the shade (a place on the mirror), the finish, the case. Sample prices.
import { shade } from "./smear.js";
export const FINS = [["matte", "מאט", "בלי ברק, נשאר יבש למראה"], ["satin", "סאטן", "ברק עדין"], ["gloss", "מבריק", "משקף את האור"]];
export const SHELLS = [["brass", "פליז", 20], ["black", "שחור", 0], ["ivory", "שנהב", 0]];
export const KNOWN = [["petal", "עלה ורד", 0.06, 0.06], ["peach", "אפרסק", 0.52, 0.06], ["sand", "חול", 0.97, 0.08], ["rose", "ורד", 0.1, 0.34], ["coral", "אלמוג", 0.5, 0.34], ["cinnamon", "קינמון", 0.95, 0.4], ["cherry", "דובדבן", 0.34, 0.64], ["brick", "לבנה", 0.74, 0.66], ["plum", "שזיף", 0.05, 0.9], ["wine", "יין", 0.42, 0.94], ["cocoa", "קקאו", 0.92, 0.92]];
export const READY = [
  { id: "odishn", name: "אודישן", p: { u: 0.1, v: 0.34, fin: "satin", shell: "ivory" } },
  { id: "zarkor", name: "זרקור", p: { u: 0.5, v: 0.34, fin: "matte", shell: "brass" } },
  { id: "hadran", name: "הדרן", p: { u: 0.34, v: 0.64, fin: "gloss", shell: "brass" } },
  { id: "hatzot", name: "חצות", p: { u: 0.05, v: 0.9, fin: "satin", shell: "black" } },
];
const OWN = { u: 0.52, v: 0.06, fin: "satin", shell: "black" };
export const PRICE = 119, MAX = 5, DELIVERY = 25, LONG = 12;
export const of = (list, id) => list.find((x) => x[0] === id), readyOne = (id) => READY.find((r) => r.id === id);
export const fresh = (id) => ({ id, n: 1, text: "", ...(readyOne(id)?.p ?? OWN) });
export const colour = (c) => shade(c.u, c.v);
export const near = (c) => KNOWN.map((k) => [k, Math.hypot((k[2] - c.u) * 1.1, k[3] - c.v)]).sort((a, b) => a[1] - b[1])[0]; // the closest shade that has a name
export const tone = (c) => { const [k, d] = near(c); return d < 0.02 ? k[1] : `קרוב ל${k[1]}`; };
export const code = (c) => `${Math.round(c.u * 99)}/${Math.round(c.v * 99)}`;
const sig = (c) => [Math.round(c.u * 99), Math.round(c.v * 99), c.fin, c.shell].join();
export const same = (a, b) => sig(a) === sig(b) && a.text === b.text;
export const title = (c) => READY.find((r) => sig(r.p) === sig(c))?.name ?? "הגוון שלי";
export const price = (c) => PRICE + of(SHELLS, c.shell)[2];
export const line = (c) => `${tone(c)}, ${of(FINS, c.fin)[1]}`;
const unit = (x) => typeof x === "number" && x >= 0 && x <= 1;
export const good = (c) => !!c && (c.id === null || !!readyOne(c.id)) && unit(c.u) && unit(c.v) && !!of(FINS, c.fin) && !!of(SHELLS, c.shell) && typeof c.text === "string" && c.text.length <= LONG && Number.isInteger(c.n) && c.n > 0 && c.n <= MAX;
