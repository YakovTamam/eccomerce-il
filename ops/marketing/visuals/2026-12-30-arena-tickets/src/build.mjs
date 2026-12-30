import { buildSync } from "esbuild";
import fs from "node:fs";
const b = (f) => fs.readFileSync(f).toString("base64"),
  F = "node_modules/@fontsource/";
let css = "";
for (const [n, w] of [
  ["karantina", 700],
  ["heebo", 400],
  ["heebo", 600],
])
  for (const [s, r] of [
    ["hebrew", "U+0307-0308,U+0590-05FF,U+200C-2010,U+20AA,U+25CC,U+FB1D-FB4F"],
    ["latin", "U+0000-00FF,U+2013-2014,U+2018-201E,U+2026"],
  ])
    css += `@font-face{font-family:${n === "heebo" ? "Heebo" : "Karantina"};font-weight:${w};font-display:swap;unicode-range:${r};src:url(data:font/woff2;base64,${b(`${F}${n}/files/${n}-${s}-${w}-normal.woff2`)}) format("woff2")}`;
const js = buildSync({
  entryPoints: ["src/main.js"],
  bundle: true,
  minify: true,
  write: false,
  format: "iife",
  target: "es2022",
}).outputFiles[0].text.replace(/<\/script/g, "<\\/script");
const h = fs
  .readFileSync("src/page.html", "utf8")
  .replace("/*FONTS*/", () => css)
  .replace("/*APP*/", () => js);
fs.mkdirSync("dist", { recursive: true });
fs.writeFileSync("dist/index.html", h);
console.log((h.length / 1e3).toFixed(0), "KB");
