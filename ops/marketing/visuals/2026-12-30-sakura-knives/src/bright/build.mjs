// node build.mjs [imgdir] [inline] -> dist/index.html (and dist/img)
import { buildSync } from "esbuild"; import fs from "node:fs";
const dir = process.argv[2] || "img", inline = process.argv[3] === "inline", b = (f) => fs.readFileSync(f).toString("base64"), F = "node_modules/@fontsource/"; let css = "";
for (const [n, f, w] of [["Frank Ruhl Libre", "frank-ruhl-libre", 300], ["Frank Ruhl Libre", "frank-ruhl-libre", 400], ["Assistant", "assistant", 400], ["Assistant", "assistant", 600]]) for (const [s, r] of [["hebrew", "U+0307-0308,U+0590-05FF,U+200C-2010,U+20AA,U+25CC,U+FB1D-FB4F"], ["latin", "U+0000-00FF,U+2013-2014,U+2018-201E,U+2026"]]) css += `@font-face{font-family:"${n}";font-weight:${w};font-display:swap;unicode-range:${r};src:url(data:font/woff2;base64,${b(`${F}${f}/files/${f}-${s}-${w}-normal.woff2`)}) format("woff2")}`;
css += `@font-face{font-family:Yuji;font-display:swap;src:url(data:font/woff2;base64,${b("kanji.woff2")}) format("woff2")}`;
let js = buildSync({ entryPoints: ["src/main.js"], bundle: true, minify: true, write: false, format: "iife", target: "es2022" }).outputFiles[0].text.replace(/<\/script/g, "<\\/script");
const pics = fs.readdirSync(dir).filter((f) => /\.(avif|webp)$/.test(f)); fs.rmSync("dist", { recursive: true, force: true }); fs.mkdirSync("dist/img", { recursive: true });
if (inline) js = `const P=${JSON.stringify(Object.fromEntries(pics.map((f) => [f, b(`${dir}/${f}`)])))};window.__IMG=(n,i)=>"data:image/avif;base64,"+P[n+"-"+i+".avif"];window.__STILL=(n)=>"data:image/webp;base64,"+P[n+".webp"];` + js; else for (const f of pics) fs.copyFileSync(`${dir}/${f}`, `dist/img/${f}`);
if (!inline) fs.cpSync(process.env.FILM || "film", "dist/film", { recursive: true });
const h = fs.readFileSync("src/page.html", "utf8").replace("/*FONTS*/", () => css).replace("/*APP*/", () => js); fs.writeFileSync("dist/index.html", h); console.log((h.length / 1e3).toFixed(0), "KB");
