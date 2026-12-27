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
