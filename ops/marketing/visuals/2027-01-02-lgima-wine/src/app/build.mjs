// node build.mjs -> dist
import { buildSync } from "esbuild"; import fs from "node:fs";
const b = (f) => fs.readFileSync(f).toString("base64"), R = { hebrew: "U+0307-0308,U+0590-05FF,U+200C-2010,U+20AA,U+25CC,U+FB1D-FB4F", latin: "U+0000-00FF,U+2013-2014,U+2018-201E,U+2026" }; let css = "";
for (const [n, d, w] of [["Hed", "frank-ruhl-libre", 500], ["Hed", "frank-ruhl-libre", 800], ["Ast", "assistant", 400], ["Ast", "assistant", 600]]) for (const s in R) css += `@font-face{font-family:"${n}";font-weight:${w};font-display:swap;unicode-range:${R[s]};src:url(data:font/woff2;base64,${b(`node_modules/@fontsource/${d}/files/${d}-${s}-${w}-normal.woff2`)}) format("woff2")}`;
const js = buildSync({ entryPoints: ["src/main.js"], bundle: true, minify: true, write: false, format: "iife", target: "es2022" }).outputFiles[0].text.replace(/<\/script/g, "<\\/script");
fs.mkdirSync("dist", { recursive: true }); fs.cpSync("img", "dist/img", { recursive: true });
fs.writeFileSync("dist/index.html", fs.readFileSync("src/page.html", "utf8").replace("/*FONTS*/", () => css).replace("/*APP*/", () => js)); console.log("KB", Math.round(fs.statSync("dist/index.html").size / 1000));
