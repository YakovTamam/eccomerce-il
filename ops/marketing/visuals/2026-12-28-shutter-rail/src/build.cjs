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
  L = "U+0000-00FF,U+2000-206F,U+2713";
const fonts =
  face("Kar", "karantina/files/karantina-hebrew-700-normal.woff2", 700, H) +
  face("Kar", "karantina/files/karantina-latin-700-normal.woff2", 700, L) +
  [500, 700, 800]
    .map(
      (w) =>
        face("Hee", `heebo/files/heebo-hebrew-${w}-normal.woff2`, w, H) +
        face("Hee", `heebo/files/heebo-latin-${w}-normal.woff2`, w, L),
    )
    .join("");
const as = {};
for (const f of fs.readdirSync("as"))
  as[f.replace(/\.\w+$/, "")] =
    `data:image/${f.endsWith("png") ? "png" : "webp"};base64,${b("as/" + f)}`;
let h = fs.readFileSync("page.html", "utf8");
h = h
  .replace("/*FONTS*/", () => fonts)
  .replace("/*ASSETS*/", () => JSON.stringify(as))
  .replace("/*APP*/", () => js);
fs.writeFileSync("darom.html", h);
console.log((h.length / 1e6).toFixed(1) + " MB");

// Public copy for <site>/darom: link preview, a line saying it is our concept, no filming keys button.
const O = "https://xn--4dbklvp7aj.xn--4dbrk0ce",
  D = "מרימים את התריס, נכנסים ובוחרים מהמתלה. קונספט של איקומרס.ישראל.";
const pub = h
  .replace(
    "</title>",
    () =>
      `</title><meta name="description" content="${D}"><link rel="canonical" href="${O}/darom"><link rel="icon" href="/favicon.ico"><meta property="og:type" content="website"><meta property="og:title" content="דרום. החנות סגורה, תרימו את התריס"><meta property="og:description" content="${D}"><meta property="og:url" content="${O}/darom"><meta property="og:image" content="${O}/demo/darom/og.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">`,
  )
  .replace(
    "</style></head>",
    () =>
      "#bh{display:none}#by{position:fixed;z-index:5;bottom:18px;inset-inline-start:clamp(20px,3.2vw,52px);padding:12px 0;color:#f4efe7;font-weight:700;font-size:16px;text-underline-offset:4px;text-shadow:0 1px 10px #000;visibility:hidden}.in:not(.detail) #by{visibility:visible}#by:focus-visible{outline:3px solid #ff5b14;outline-offset:3px}.narrow #by{inset-inline:0;bottom:6px;margin:auto;width:max-content}.narrow #cap{bottom:76px}</style></head>",
  )
  .replace(
    '<div id="toast"',
    () => '<a id="by" href="/">קונספט של איקומרס.ישראל</a><div id="toast"',
  );
fs.writeFileSync("darom-public.html", pub);
