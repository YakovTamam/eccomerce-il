// node t.mjs d|m|t [calm] [nogl] [rooms 0,1] : walks the house, prints problems, writes out/*.png
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
const load = createRequire(import.meta.url);
const { chromium } = load("playwright");
const __dirname = import.meta.dirname;
const T = {
  html: "text/html",
  js: "text/javascript",
  css: "text/css",
  webp: "image/webp",
  jpg: "image/jpeg",
  png: "image/png",
  woff2: "font/woff2",
};
const S = path.join(__dirname, process.env.SITE || "site");
fs.mkdirSync(__dirname + "/out", { recursive: true });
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
  m = A[2] || "d",
  list = (A.slice(3).find((x) => /^\d(,\d)*$/.test(x)) || "0,1,2,3")
    .split(",")
    .map(Number),
  nogl = A.includes("nogl"),
  calm = A.includes("calm");
(async () => {
  const b = await chromium.launch({
    args: nogl
      ? ["--disable-gpu", "--disable-software-rasterizer", "--disable-3d-apis"]
      : [
          "--use-gl=angle",
          "--use-angle=swiftshader",
          "--enable-unsafe-swiftshader",
        ],
  });
  const c = await b.newContext({
    viewport:
      m == "d"
        ? { width: 1440, height: 810 }
        : m == "t"
          ? { width: 820, height: 1180 }
          : m == "s"
            ? { width: 844, height: 390 }
            : { width: 390, height: 844 },
    hasTouch: m != "d",
    reducedMotion: calm ? "reduce" : "no-preference",
  });
  const p = await c.newPage();
  p.setDefaultTimeout(45000);
  const err = [];
  p.on("pageerror", (e) => err.push(e.message));
  p.on(
    "console",
    (x) =>
      ["error", "warning"].includes(x.type()) &&
      !/GPU stall|swiftshader/i.test(x.text()) &&
      err.push(x.text() + " " + x.location().url),
  );
  const tag = m + (nogl ? "n" : "") + (calm ? "c" : "");
  const shot = (n) =>
    p.screenshot({ path: `${__dirname}/out/${tag}_${n}.png` });
  const free = (k) =>
    p.waitForFunction((k) => document.body.className === k, k);
  const wait = (n) => p.waitForTimeout(n);
  await p.goto(`http://localhost:${srv.address().port}/`);
  if (A.includes("open"))
    for (let i = 0; i < 6; i++) {
      await wait(650);
      await shot("o" + i);
    }
  await free("");
  await wait(1500);
  for (const i of list) {
    if (i) {
      await p.locator("#rooms button").nth(i).click();
      await wait(100);
      await free("");
      await wait(1800);
    }
    await shot("r" + i);
    const fit = await p.evaluate(() => ({
      over: document.documentElement.scrollWidth - innerWidth,
      foot: [...document.querySelectorAll("#foot button")]
        .filter((e) => e.offsetWidth && !e.closest("#rooms"))
        .filter((e) => {
          const r = e.getBoundingClientRect();
          return r.left < 0 || r.right > innerWidth;
        }).length,
      dots: [...document.querySelectorAll("#dots button")]
        .map((e) => {
          const r = e.getBoundingClientRect();
          return (
            e.dataset.id +
            (e.style.visibility === "hidden" ? "(off)" : "") +
            ":" +
            ((r.x + 22) | 0) +
            "," +
            ((r.y + 22) | 0)
          );
        })
        .join(" "),
    }));
    console.log(i, JSON.stringify(fit));
    if (!i && !nogl)
      for (const h of [0, 2]) {
        await p.locator("#hours button").nth(h).click();
        await wait(calm ? 200 : 2600);
        await shot("h" + h);
      }
    if (!i && !nogl) {
      await p.click("#fire");
      await wait(calm ? 200 : 2200);
      await shot("nofire");
      await p.click("#fire");
      await p.locator("#hours button").nth(1).click();
    }
    const n = await p.locator("#dots button").count();
    await p.evaluate(() =>
      [...document.querySelectorAll("#dots button")]
        .find((b) => b.style.visibility !== "hidden")
        .click(),
    );
    await wait(100);
    for (let j = 0; j < n; j++) {
      await free("piece");
      await wait(500);
      const o = await p.evaluate(() => {
        const r = document.querySelector("#panel").getBoundingClientRect();
        return [
          document.querySelector("#name").textContent,
          document.querySelector("#clothName").offsetWidth
            ? document.querySelector("#clothName").textContent
            : "-",
          r.top | 0,
          (innerHeight - r.bottom) | 0,
          document.activeElement.id,
        ].join("|");
      });
      console.log("  ", o);
      await shot(`p${i}_${j}`);
      if (j < n - 1) {
        await p.click("#next");
        await wait(100);
      }
    }
    if ((await p.locator("#sw button").count()) && (await p.isVisible("#sw"))) {
      await p.locator("#sw button").nth(1).click();
      await wait(900);
      await shot(`c${i}`);
    }
    await p.click("#add");
    await p.keyboard.press("Escape");
    await free("");
  }
  await p.click("#cartOpen");
  await wait(400);
  await shot("cart");
  console.log(
    "cart",
    await p.textContent("#lines"),
    await p.textContent("#sum"),
  );
  await p.keyboard.press("Escape");
  await p.click("#all");
  await wait(700);
  await shot("cat");
  console.log("articles", await p.locator("#grid article").count());
  console.log("errors", [...new Set(err)].slice(0, 8));
  await b.close();
  srv.close();
})().catch((e) => {
  console.log("FAIL", e.message.slice(0, 600));
  process.exit(1);
});
