// node cap2.mjs out.png "line one|line two" ["small line"] : two-line caption, 1080x1920, transparent
import { createRequire } from "node:module";
import fs from "node:fs";
const { chromium } = createRequire(import.meta.url)("playwright");
const b = await chromium.launch(),
  p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
const D = process.env.FONTS,
  face = (s, r) =>
    `@font-face{font-family:H;font-weight:800;src:url(data:font/woff2;base64,${fs.readFileSync(`${D}/heebo-${s}-800-normal.woff2`).toString("base64")});unicode-range:${r}}`;
await p.setContent(
  `<style>${face("latin", "U+0-FF")}${face("hebrew", "U+590-5FF")}body{margin:0;background:transparent}p{position:absolute;top:366px;left:0;right:0;margin:0;text-align:center;white-space:pre-line;direction:rtl;font:800 66px/1.04 H;color:#fff;-webkit-text-stroke:11px #0a0a0c;paint-order:stroke fill}p+p{top:1436px;font-size:38px;-webkit-text-stroke-width:7px}</style><p></p><p></p>`,
);
await p.evaluate(
  ([a, c]) => {
    const q = document.querySelectorAll("p");
    q[0].textContent = a;
    q[1].textContent = c;
  },
  [process.argv[3].replace("|", "\n"), process.argv[4] || ""],
);
await p.evaluate(() => document.fonts.ready);
await p.screenshot({ path: process.argv[2], omitBackground: true });
await b.close();
