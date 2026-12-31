// node cap3.mjs out.png "series line" "headline" ["small line at the bottom"] : the title of the 30 sites series, 1080x1920, transparent
import { createRequire } from "node:module";
import fs from "node:fs";
const { chromium } = createRequire(import.meta.url)("playwright");
const D = process.env.FONTS, b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
const face = (s, w, r) => `@font-face{font-family:H;font-weight:${w};src:url(data:font/woff2;base64,${fs.readFileSync(`${D}/heebo-${s}-${w}-normal.woff2`).toString("base64")});unicode-range:${r}}`;
await p.setContent(`<style>${[700, 800].map((w) => face("latin", w, "U+0-FF") + face("hebrew", w, "U+590-5FF")).join("")}body{margin:0;background:transparent}p{position:absolute;left:0;right:0;margin:0;text-align:center;direction:rtl;color:#fff;-webkit-text-stroke:#0a0a0c;paint-order:stroke fill;font-family:H}#a{top:338px;font-weight:700;font-size:44px;line-height:1.1;-webkit-text-stroke-width:9px;color:#ffe08a}#b{top:390px;font-weight:800;font-size:84px;line-height:1.1;-webkit-text-stroke-width:13px}#c{top:1436px;font-weight:800;font-size:38px;-webkit-text-stroke-width:7px}</style><p id=a></p><p id=b></p><p id=c></p>`);
await p.evaluate((t) => ["a", "b", "c"].forEach((k, i) => (document.getElementById(k).textContent = t[i] || "")), process.argv.slice(3));
await p.evaluate(() => document.fonts.ready); await p.screenshot({ path: process.argv[2], omitBackground: true }); await b.close();
