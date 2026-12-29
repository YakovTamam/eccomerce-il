// node k.mjs d|m|t|s [calm] [nogl] [room dining|bedroom] : the model picker. Prints problems, writes out/k*.png
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const D = import.meta.dirname;
const S = path.join(D, process.env.SITE || "site");
const T = {
  html: "text/html",
  js: "text/javascript",
  css: "text/css",
  webp: "image/webp",
  jpg: "image/jpeg",
  woff2: "font/woff2",
};
const srv = http
  .createServer((q, r) => {
    let p = path.join(S, decodeURI(q.url.split("?")[0]));
    if (p.endsWith("/")) p += "index.html";
    if (!fs.existsSync(p)) {
      r.writeHead(404);
      return r.end();
    }
    r.writeHead(200, { "content-type": T[p.split(".").pop()] || "text/plain" });
    fs.createReadStream(p).pipe(r);
  })
  .listen(0);
const A = process.argv,
  m = A[2],
  calm = A.includes("calm"),
  nogl = A.includes("nogl"),
  room = A.includes("bedroom") ? "bedroom" : "dining";
const V = { d: [1440, 810], t: [820, 1180], m: [390, 844], s: [844, 390] }[m];
const tag = `${m}${calm ? "c" : ""}${nogl ? "n" : ""}_${room}`;
fs.mkdirSync(D + "/out", { recursive: true });
const b = await chromium.launch({
  args: nogl
    ? ["--disable-gpu", "--disable-software-rasterizer", "--disable-3d-apis"]
    : [
        "--use-gl=angle",
        "--use-angle=swiftshader",
        "--enable-unsafe-swiftshader",
      ],
});
const p = await (
  await b.newContext({
    viewport: { width: V[0], height: V[1] },
    hasTouch: m !== "d",
    reducedMotion: calm ? "reduce" : "no-preference",
  })
).newPage();
p.setDefaultTimeout(60000);
const err = [];
p.on("pageerror", (e) => err.push(e.message));
p.on(
  "console",
  (x) =>
    ["error", "warning"].includes(x.type()) &&
    !/GPU stall|swiftshader/i.test(x.text()) &&
    err.push(x.text() + " " + x.location().url),
);
const asked = new Set();
p.on(
  "request",
  (r) => /\/[ri]\//.test(r.url()) && asked.add(r.url().split("/").pop()),
);
const shot = (n) => p.screenshot({ path: `${D}/out/k${tag}_${n}.png` });
const free = (k) => p.waitForFunction((k) => document.body.className === k, k);
const wait = (n) => p.waitForTimeout(n);
const on = (box) =>
  p.evaluate(
    (box) =>
      [...document.querySelectorAll(box + ' [aria-pressed="true"]')]
        .map((x) => x.textContent)
        .join(" + "),
    box,
  );
const fits = (box) =>
  p.evaluate((box) => {
    const bad = [...document.querySelectorAll(box)]
      .filter(
        (e) =>
          e.offsetWidth &&
          !(
            (innerWidth < innerHeight || innerHeight < 560) &&
            e.closest(".names")
          ),
      )
      .filter((e) => {
        const r = e.getBoundingClientRect();
        return (
          r.left < -1 ||
          r.right > innerWidth + 1 ||
          r.bottom > innerHeight + 1 ||
          r.top < 0
        );
      })
      .map((e) => e.textContent.slice(0, 20));
    return bad.length ? "OUT: " + bad.join("|") : "fits";
  }, box);
await p.goto(`http://localhost:${srv.address().port}/#${room}`);
await free("");
await wait(400);
console.log("first:", await on("#sets"), await fits("#foot button"));
await shot("main");
if (!calm && !nogl) {
  await p.waitForFunction(
    (a) =>
      [...document.querySelectorAll('#sets [aria-pressed="true"]')]
        .map((x) => x.textContent)
        .join(" + ") !== a,
    await on("#sets"),
  );
  console.log("by itself:", await on("#sets"));
}
const pick = async (at, box = "#sets") => {
  await p.click(`${box} [data-at="${at}"]`);
  await wait(calm || nogl ? 300 : 3200);
};
await pick("0.1");
if (room === "dining") await pick("1.2");
console.log(
  "chosen:",
  await on("#sets"),
  "focus",
  await p.evaluate(() => document.activeElement.dataset.at),
);
await shot("main2");
const before = await on("#sets");
await wait(7000);
console.log("still mine:", before === (await on("#sets")));
if (m !== "d" && !nogl) {
  // a swipe
  await p.evaluate(() => {
    const c = document.querySelector("#view");
    const f = (t, x) =>
      (t === "pointerdown" ? c : c).dispatchEvent(
        new PointerEvent(t, {
          bubbles: true,
          pointerType: "touch",
          clientX: x,
          clientY: 200,
        }),
      );
    f("pointerdown", 100);
    f("pointermove", 180);
    f("pointerup", 220);
  });
  await wait(2500);
  console.log("swiped:", await on("#sets"));
}
await p.evaluate(() =>
  [...document.querySelectorAll("#dots button")]
    .find((b) => ["dtable", "bed"].includes(b.dataset.id))
    .click(),
);
await free("piece");
await wait(700);
console.log(
  "open:",
  await p.textContent("#name"),
  "|",
  await p.textContent("#price"),
  "|",
  await on("#kinds"),
  "|",
  await p.textContent("#whole"),
  "|",
  await fits("#panel button, #name"),
);
await shot("open");
await pick("0.2", "#kinds");
if (room === "dining") await pick("1.1", "#kinds");
console.log(
  "in the close view:",
  await p.textContent("#name"),
  "|",
  await on("#kinds"),
  "|",
  await p.evaluate(() => location.hash),
);
await shot("open2");
if (room === "dining") {
  await p.click("#whole");
  await wait(300);
  console.log("toast:", await p.textContent("#toast"));
  await p.click("#next");
  await free("piece");
  await wait(600);
  console.log(
    "next:",
    await p.textContent("#name"),
    "|",
    await p.textContent("#info"),
    "|",
    await fits("#panel button, #name"),
  );
  await shot("chair");
  await p.click("#next");
  await free("piece");
  await wait(500);
  await shot("pend");
}
await p.keyboard.press("Escape");
await free("");
await wait(600);
console.log("back:", await on("#sets"));
await shot("back");
await p.click("#cartOpen");
await wait(300);
console.log(
  "cart:",
  await p.textContent("#lines"),
  await p.textContent("#sum"),
);
await shot("cart");
await p.keyboard.press("Escape");
await p.click("#all");
await wait(300);
await p.click('[aria-label="לראות בבית: מיטה מעוגלת"]');
await free("piece");
await wait(400);
console.log(
  "from the collection:",
  await p.textContent("#name"),
  "|",
  await on("#kinds"),
  "| articles",
  await p.locator("#grid article").count(),
);
console.log(
  "errors",
  [...new Set(err)].slice(0, 6),
  "pictures asked",
  asked.size,
);
await b.close();
srv.close();
