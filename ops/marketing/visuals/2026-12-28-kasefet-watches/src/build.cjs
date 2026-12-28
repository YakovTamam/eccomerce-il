/* eslint-disable @typescript-eslint/no-require-imports */
const fs = require("fs"),
  es = require("esbuild");
const F =
  "../fr/node_modules/@fontsource/frank-ruhl-libre/files/frank-ruhl-libre-";
const size = (f) => fs.statSync("ar/" + f).size,
  hash = require("crypto").createHash("sha256");
for (const f of [
  "vision_bundle.mjs",
  "vision_wasm_internal.js",
  "vision_wasm_internal.wasm",
  "hand_landmarker.task",
])
  hash.update(fs.readFileSync("ar/" + f));
const __TRACKER__ = JSON.stringify({
  v: hash.digest("hex").slice(0, 10),
  wasm: size("vision_wasm_internal.wasm"),
  task: size("hand_landmarker.task"),
});
const js = es
  .buildSync({
    entryPoints: ["app.js"],
    bundle: true,
    minify: true,
    write: false,
    format: "iife",
    target: "es2022",
    define: { __TRACKER__ },
  })
  .outputFiles[0].text.replace(/<\/script/g, "<\\/script");
const fonts = [300, 400, 500]
  .flatMap((w) =>
    [
      ["hebrew", "U+0590-05FF,U+20AA,U+FB1D-FB4F"],
      ["latin", "U+0000-00FF,U+2000-206F"],
    ].map(
      ([s, r]) =>
        `@font-face{font-family:Frk;font-weight:${w};src:url(data:font/woff2;base64,${fs.readFileSync(`${F}${s}-${w}-normal.woff2`).toString("base64")}) format("woff2");unicode-range:${r}}`,
    ),
  )
  .join("");
const h = fs
  .readFileSync("page.html", "utf8")
  .replace("/*FONTS*/", () => fonts)
  .replace("/*APP*/", () => js);
fs.writeFileSync("kasefet.html", h);

// Public copy for <site>/the-safe, with a link preview.
const O = "https://xn--4dbklvp7aj.xn--4dbrk0ce",
  D =
    "שישה שעוני יוקרה בתלת־ממד, מקרוב ועד המנגנון. הדמיה, בלי קשר למותגים המוצגים.";
const pub = h.replace(
  "</title>",
  () =>
    `</title><meta name="description" content="${D}"><link rel="canonical" href="${O}/the-safe"><link rel="icon" href="/favicon.ico"><meta property="og:type" content="website"><meta property="og:title" content="The-Safe. שעוני יוקרה"><meta property="og:description" content="${D}"><meta property="og:url" content="${O}/the-safe"><meta property="og:image" content="${O}/demo/the-safe/og.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">`,
);
fs.writeFileSync("kasefet-public.html", pub);
console.log((h.length / 1e6).toFixed(2) + " MB");
