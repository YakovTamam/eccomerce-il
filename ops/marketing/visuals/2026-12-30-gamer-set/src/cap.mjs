// node cap.mjs out.png "text" : the caption, 1080x1920, transparent
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
const fs = await import("node:fs");
const f = process.argv[4];
await p.setContent(
  `<style>@font-face{font-family:H;src:url(data:font/ttf;base64,${fs.readFileSync(f).toString("base64")});font-weight:100 900}body{margin:0;background:transparent}p{position:absolute;top:398px;left:0;right:0;margin:0;text-align:center;direction:rtl;font:800 68px/1.1 H;color:#fff;-webkit-text-stroke:11px #0a0a0c;paint-order:stroke fill;letter-spacing:-.5px}</style><p></p>`,
);
await p.evaluate((t) => {
  document.querySelector("p").textContent = t;
}, process.argv[3]);
await p.evaluate(() => document.fonts.ready);
await p.screenshot({ path: process.argv[2], omitBackground: true });
await b.close();
