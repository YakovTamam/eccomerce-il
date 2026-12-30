/* eslint-disable @typescript-eslint/no-require-imports */
const fs = require("fs"),
  es = require("esbuild");
const b = (p) => fs.readFileSync(p).toString("base64"),
  F = "node_modules/@fontsource/";
const js = es
  .buildSync({
    entryPoints: ["app.js"],
    bundle: true,
    minify: true,
    write: false,
    format: "iife",
    target: "es2022",
  })
  .outputFiles[0].text.replace(/<\/script/g, "<\\/script");
const face = (n, f, w, r) =>
  `@font-face{font-family:${n};font-weight:${w};src:url(data:font/woff2;base64,${b(F + f)}) format("woff2");unicode-range:${r}}`;
const H = "U+0590-05FF,U+20AA,U+FB1D-FB4F",
  L = "U+0000-00FF,U+2000-206F";
const fonts =
  face("Bel", "bellefair/files/bellefair-hebrew-400-normal.woff2", 400, H) +
  face("Bel", "bellefair/files/bellefair-latin-400-normal.woff2", 400, L) +
  [400, 700]
    .map(
      (w) =>
        face(
          "Asi",
          `assistant/files/assistant-hebrew-${w}-normal.woff2`,
          w,
          H,
        ) +
        face("Asi", `assistant/files/assistant-latin-${w}-normal.woff2`, w, L),
    )
    .join("");
const as = {};
for (const f of fs.readdirSync("as"))
  as[f.replace(/\.\w+$/, "")] = `data:image/webp;base64,${b("as/" + f)}`;
const h = fs
  .readFileSync("page.html", "utf8")
  .replace("/*FONTS*/", () => fonts)
  .replace("/*ASSETS*/", () => JSON.stringify(as))
  .replace("/*APP*/", () => js);
fs.writeFileSync("shaot.html", h);

// Public copy for <site>/shaot: link preview and a line saying it is our concept.
const O = "https://xn--4dbklvp7aj.xn--4dbrk0ce",
  D =
    "חמש שעות ביממה, חמישה בשמים. נוגעים בבקבוק והאור נדלק. קונספט של איקומרס.ישראל.";
const pub = h
  .replace(
    "</title>",
    () =>
      `</title><meta name="description" content="${D}"><link rel="canonical" href="${O}/shaot"><link rel="icon" href="/favicon.ico"><meta property="og:type" content="website"><meta property="og:title" content="Sense. בושם לכל שעה ביממה"><meta property="og:description" content="${D}"><meta property="og:url" content="${O}/shaot"><meta property="og:image" content="${O}/demo/shaot/og.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">`,
  )
  .replace(
    "<!--BY-->",
    () => '<a id="by" href="/">קונספט של איקומרס.ישראל</a>',
  );
fs.writeFileSync("shaot-public.html", pub);
console.log((h.length / 1e6).toFixed(1) + " MB");
