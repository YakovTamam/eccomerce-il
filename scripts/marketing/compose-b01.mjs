// Composes brand post b01 ("מי אנחנו"): a real-looking hero photo with a blank phone
// screen, a designed Hebrew chat composited onto that screen (masked by the screen's own
// white pixels so fingers over the edge stay in front), and the headline above.
// Usage: node scripts/marketing/compose-b01.mjs <photo.png> <outDir> [variant]
import { createRequire } from "node:module";
import { readFileSync, mkdirSync } from "node:fs";
import path from "node:path";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const sharp = require("sharp");

const [photo, outDir, variant = "a"] = process.argv.slice(2);
if (!photo || !outDir)
  throw new Error("usage: compose-b01.mjs <photo> <outDir> [variant]");
mkdirSync(outDir, { recursive: true });

const W = 1080;
const H = 1350;
const b64 = (p) => readFileSync(p).toString("base64");

// 1. Upscale the photo to the post size.
const base = await sharp(photo)
  .resize(W, H, { kernel: "lanczos3" })
  .removeAlpha()
  .png()
  .toBuffer();

// 2. Screen mask: near-white, unsaturated pixels; soften the edge by a pixel.
const { data } = await sharp(base).raw().toBuffer({ resolveWithObject: true });
const white = (i) => {
  const r = data[i * 3],
    g = data[i * 3 + 1],
    b = data[i * 3 + 2];
  return Math.min(r, g, b) > 228 && Math.max(r, g, b) - Math.min(r, g, b) < 14;
};
// Flood-fill from the white pixel nearest the image centre, so flour on a hand or a
// white wall elsewhere never joins the screen.
let seed = -1;
for (let d = 0; d < 400 && seed < 0; d += 4) {
  for (const [dx, dy] of [
    [0, d],
    [0, -d],
    [d, 0],
    [-d, 0],
  ]) {
    const i = (H / 2 + dy) * W + (W / 2 + dx);
    if (white(i)) {
      seed = i;
      break;
    }
  }
}
if (seed < 0) throw new Error("no blank screen found near the centre");
const alpha = Buffer.alloc(W * H);
let x0 = W,
  x1 = 0,
  y0 = H,
  y1 = 0;
const stack = [seed];
alpha[seed] = 255;
while (stack.length) {
  const i = stack.pop();
  const x = i % W,
    y = (i / W) | 0;
  if (x < x0) x0 = x;
  if (x > x1) x1 = x;
  if (y < y0) y0 = y;
  if (y > y1) y1 = y;
  for (const n of [i - 1, i + 1, i - W, i + W]) {
    if (n >= 0 && n < W * H && !alpha[n] && white(n)) {
      alpha[n] = 255;
      stack.push(n);
    }
  }
}
const box = { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
console.log("screen box", box);

const f800 = b64("assets/fonts/Heebo-ExtraBold.ttf");
const f500 = b64("assets/fonts/Heebo-Medium.ttf");
const mark = readFileSync("public/brand/mark.svg", "utf8");

const headline = "חנות שמנהלים<br>בשיחה.";
// Product thumbnail: a real challah cropped from the same photo, so the card matches the scene.
const thumb = (
  await sharp(base)
    .extract({ left: 40, top: 520, width: 190, height: 190 })
    .resize(120, 120)
    .jpeg({ quality: 90 })
    .toBuffer()
).toString("base64");

const fonts = `@font-face{font-family:H;font-weight:800;src:url(data:font/ttf;base64,${f800})}
@font-face{font-family:H;font-weight:500;src:url(data:font/ttf;base64,${f500})}
*{box-sizing:border-box;margin:0;padding:0}
body{width:${W}px;height:${H}px;position:relative;overflow:hidden;font-family:H,sans-serif}`;

// In a Hebrew (RTL) chat the owner's outgoing messages sit on the left, replies on the right.
const s = box.w / 360; // design the screen at 360 css px wide, then scale to the real box
const screenHtml = `<!doctype html><html dir="rtl"><head><meta charset="utf-8"><style>${fonts}
body{background:transparent}
.screen{position:absolute;left:${box.x}px;top:${box.y}px;width:360px;height:${box.h / s}px;transform-origin:0 0;transform:scale(${s});
  background:#efe9df;display:flex;flex-direction:column;overflow:hidden}
.head{flex:none;display:flex;align-items:center;gap:10px;padding:40px 16px 12px;background:#fbf8f3;border-bottom:1px solid #e4dccf}
.av{width:40px;height:40px;border-radius:50%;background:#f3efe8;display:grid;place-items:center;border:1px solid #e4dccf}
.av svg{width:26px;height:26px}
.nm{font-weight:800;font-size:18px;color:#1d1530;line-height:1.15}
.st{font-weight:500;font-size:13px;color:#5f8a52}
.chat{flex:1;display:flex;flex-direction:column;justify-content:flex-end;gap:12px;padding:14px 12px 40px}
.b{max-width:86%;padding:10px 14px 6px;border-radius:18px;font-size:24px;line-height:1.28;color:#1d1530;font-weight:500;box-shadow:0 1px 1.5px rgba(60,40,20,.14)}
.tm{display:block;font-size:11px;color:#8a8170;margin-top:2px;text-align:end}
.me{align-self:flex-end;background:#e6defc;border-end-end-radius:6px}
.bot{align-self:flex-start;background:#fff;border-end-start-radius:6px}
.card{display:flex;align-items:center;gap:10px;margin-top:9px;padding:8px;border-radius:12px;background:#f6f2ea}
.thumb{width:50px;height:50px;border-radius:10px;flex:none;object-fit:cover}
.pn{font-size:17px;font-weight:800;color:#1d1530;line-height:1.2}
.pp{display:flex;gap:8px;align-items:baseline;font-size:17px;font-weight:500;color:#1d1530}
.pp s{color:#9b917f;font-size:15px}
.pp b{font-weight:800;color:#6d28d9}
.done{align-self:center;font-size:15px;font-weight:800;color:#3f6b33;background:#e3efd9;padding:6px 14px;border-radius:999px}
.glare{position:absolute;inset:0;pointer-events:none;background:linear-gradient(118deg,rgba(255,255,255,.16) 0%,rgba(255,255,255,0) 34%),linear-gradient(0deg,rgba(40,25,10,.06),rgba(0,0,0,0) 28%)}
</style></head><body><div class="screen">
  <div class="head"><div class="av">${mark}</div><div><div class="nm">החנות שלי</div><div class="st">מחובר</div></div></div>
  <div class="chat">
    <div class="b me">תעלה מבצע 20% על החלות לשישי<span class="tm">07:42</span></div>
    <div class="b bot">הכנתי. 12 מוצרים, 20% הנחה עד שישי. לאשר?
      <div class="card"><img class="thumb" alt="חלה" src="data:image/jpeg;base64,${thumb}"><div><div class="pn">חלה מתוקה</div><div class="pp"><b>₪16</b><s>₪20</s></div></div></div>
      <span class="tm">07:42</span></div>
    <div class="b me">מאשר ✓<span class="tm">07:43</span></div>
    <div class="done">✓ המבצע באוויר</div>
  </div>
  <div class="glare"></div>
</div></body></html>`;

const textHtml = (
  bg,
) => `<!doctype html><html dir="rtl"><head><meta charset="utf-8"><style>${fonts}
body{background:url(data:image/png;base64,${bg}) 0 0/100% 100%}
.hl{position:absolute;top:${variant === "b" ? 150 : 118}px;inset-inline:0;text-align:center;font-weight:800;font-size:104px;line-height:1.02;letter-spacing:-1.5px;color:#24170f}
.brand{position:absolute;top:44px;inset-inline-end:52px;display:flex;align-items:center;gap:10px;font-weight:800;font-size:26px;color:#24170f;opacity:.85}
.brand svg{width:30px;height:30px}
</style></head><body>
<div class="hl">${headline}</div>
${variant === "b" ? "" : `<div class="brand">${mark}<span>איקומרס.ישראל</span></div>`}
</body></html>`;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: W, height: H } });
const shot = async (html, opts) => {
  await page.setContent(html);
  await page.evaluate(() => document.fonts.ready);
  return page.screenshot(opts);
};

// Pass 1: the chat screen alone, then clip it to the photo's own screen pixels.
const layer = await shot(screenHtml, { type: "png", omitBackground: true });
const softMask = await sharp(alpha, {
  raw: { width: W, height: H, channels: 1 },
})
  .blur(0.7)
  .extractChannel(0)
  .raw()
  .toBuffer();
const rgba = await sharp(layer).ensureAlpha().raw().toBuffer();
for (let i = 0; i < W * H; i++)
  rgba[i * 4 + 3] = Math.round((rgba[i * 4 + 3] * softMask[i]) / 255);
const composed = await sharp(base)
  .composite([{ input: rgba, raw: { width: W, height: H, channels: 4 } }])
  .png()
  .toBuffer();

// Pass 2: headline and wordmark over the composed photo.
const out = path.join(outDir, `b01-${variant}.jpg`);
await shot(textHtml(composed.toString("base64")), {
  path: out,
  type: "jpeg",
  quality: 92,
});
await browser.close();
console.log("wrote", out);
