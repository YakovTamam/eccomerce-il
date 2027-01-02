// seven flowers, thirteen places in a bouquet, four bouquets of our own. Sample prices.
export const FLOWERS = [
  { id: "rose", name: "ורד", price: 12 }, { id: "peony", name: "אדמונית", price: 24 }, { id: "tulip", name: "צבעוני", price: 11 }, { id: "anemone", name: "כלנית", price: 8 },
  { id: "chamo", name: "קמומיל", price: 9 }, { id: "delph", name: "דלפיניום", price: 18 }, { id: "euca", name: "אקליפטוס", price: 7 },
];
const ready = (t) => t.split(" ").map((q) => q.split(":")).map(([f, i]) => [f, +i]);
export const READY = [
  { id: "carmel", name: "בוקר בכרמל", line: "דלפיניום כחול, ורדים וקמומיל", s: ready("euca:0 delph:2 delph:3 euca:1 chamo:4 delph:6 chamo:5 rose:8 chamo:7 rose:9 chamo:11 rose:10 rose:12") },
  { id: "darom", name: "דרום אדום", line: "שבע כלניות עם קמומיל ואקליפטוס", s: ready("euca:0 euca:3 anemone:2 euca:1 anemone:4 chamo:5 anemone:6 anemone:7 chamo:8 anemone:10 chamo:9 anemone:11 anemone:12") },
  { id: "shabat", name: "שבת בבית", line: "אדמוניות, ורדים ואקליפטוס", s: ready("euca:0 euca:1 rose:2 rose:3 rose:4 euca:5 peony:8 rose:6 rose:7 peony:9 peony:10 rose:11 peony:12") },
  { id: "shuk", name: "יום בשוק", line: "צבעונים כתומים, דלפיניום ואדמונית אחת", s: ready("delph:0 euca:1 tulip:2 tulip:3 tulip:4 tulip:5 delph:8 tulip:6 tulip:7 chamo:9 peony:11 chamo:10 tulip:12") },
];
export const PAPERS = [["kraft", "נייר חום", "עם סרט אדום"], ["white", "נייר לבן", "עם סרט ירוק"], ["blush", "נייר ורדרד", "עם סרט שמנת"]];
export const PLACES = 13, LEAST = 5, MAX = 9, DELIVERY = 25, LONG = 90;
const TALL = [2, 0, 1, 3, 8, 6, 7, 4, 5, 9, 10, 11, 12], ROUND = [8, 11, 12, 6, 7, 9, 10, 2, 3, 4, 5, 0, 1], SMALL = [11, 9, 10, 4, 5, 12, 7, 6, 8, 3, 2, 0, 1];
export const flower = (id) => FLOWERS.find((f) => f.id === id), readyOne = (id) => READY.find((r) => r.id === id);
export const spot = (s, id) => { const full = new Set(s.map((q) => q[1])); return (id === "delph" || id === "euca" ? TALL : id === "chamo" ? SMALL : ROUND).find((i) => !full.has(i)); };
export const fresh = (id) => ({ id, s: id ? readyOne(id).s.map((q) => [...q]) : [], paper: "kraft", words: "", n: 1 });
const same = (a, b) => a.length === b.length && JSON.stringify([...a].sort()) === JSON.stringify([...b].sort());
export const title = (c) => { const r = readyOne(c.id); return r && same(r.s, c.s) ? r.name : "הזר שלי"; };
export const price = (c) => c.s.reduce((a, q) => a + flower(q[0]).price, 0);
export const tally = (c) => FLOWERS.map((f) => [f, c.s.filter((q) => q[0] === f.id).length]).filter((q) => q[1]);
export const cleanWords = (s) => s.replace(/[^\p{L}\p{M}\p{N}\p{P}\p{Zs}\n♥❤+]/gu, "").replace(/[^\S\n]+/g, " ").replace(/\n{2,}/g, "\n").split("\n").slice(0, 4).join("\n").slice(0, LONG);
export const good = (c) => !!c && (c.id === null || !!readyOne(c.id)) && Array.isArray(c.s) && c.s.length >= LEAST && c.s.length <= PLACES && c.s.every((q) => Array.isArray(q) && !!flower(q[0]) && Number.isInteger(q[1]) && q[1] >= 0 && q[1] < PLACES) && new Set(c.s.map((q) => q[1])).size === c.s.length && PAPERS.some((p) => p[0] === c.paper) && typeof c.words === "string" && cleanWords(c.words) === c.words && Number.isInteger(c.n) && c.n > 0 && c.n <= MAX;
