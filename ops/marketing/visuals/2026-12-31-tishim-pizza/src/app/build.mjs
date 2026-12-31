// node build.mjs [inline] -> dist
import { buildSync } from "esbuild"; import fs from "node:fs";
const b = (f) => fs.readFileSync(f).toString("base64"), inline = process.argv[2] === "inline"; let css = "";
for (const [n, f, w] of [["Karantina", "karantina", 700], ["Karantina", "karantina", 400], ["Assistant", "assistant", 400], ["Assistant", "assistant", 600]]) for (const [s, r] of [["hebrew", "U+0307-0308,U+0590-05FF,U+200C-2010,U+20AA,U+25CC,U+FB1D-FB4F"], ["latin", "U+0000-00FF,U+2013-2014,U+2018-201E,U+2026"]]) css += `@font-face{font-family:"${n}";font-weight:${w};font-display:swap;unicode-range:${r};src:url(data:font/woff2;base64,${b(`node_modules/@fontsource/${f}/files/${f}-${s}-${w}-normal.woff2`)}) format("woff2")}`;
let js = buildSync({ entryPoints: ["src/main.js"], bundle: true, minify: true, write: false, format: "iife", target: "es2022" }).outputFiles[0].text.replace(/<\/script/g, "<\\/script");
fs.rmSync("dist", { recursive: true, force: true }); fs.mkdirSync("dist", { recursive: true });
if (inline) { const all = Object.fromEntries(["img"].flatMap((d) => fs.readdirSync(d).map((f) => [f, b(`${d}/${f}`)]))); js = `const V=${JSON.stringify(all)};window.__SRC=(n)=>"data:image/"+n.split(".")[1]+";base64,"+V[n];${js}`; } else for (const d of ["img"]) fs.cpSync(d, `dist/${d}`, { recursive: true });
fs.writeFileSync("dist/index.html", fs.readFileSync("src/page.html", "utf8").replace("/*FONTS*/", () => css).replace("/*APP*/", () => js)); console.log("KB", Math.round(fs.statSync("dist/index.html").size / 1000));
