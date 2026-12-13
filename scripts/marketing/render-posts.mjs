// Renders ready-to-post brand images (1080×1350) with Hebrew overlays, from the slides spec.
// Usage: node scripts/marketing/render-posts.mjs [specFile] [outDir] [onlyIds,comma]
// Default spec: ops/marketing/calendar/brand-2026-12.slides.json → public/marketing/brand/ready/<id>/NN.jpg + caption.txt
// Uses Chromium (Playwright) so Hebrew shaping/RTL and the brand font (Heebo) render correctly.
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
// Playwright is preinstalled globally in dev/CI images; resolve it through require (honours NODE_PATH).
const { chromium } = createRequire(import.meta.url)("playwright");

const [
  specFile = "ops/marketing/calendar/brand-2026-12.slides.json",
  outDir = "public/marketing/brand/ready",
  only,
] = process.argv.slice(2);
const root = process.cwd();
const spec = JSON.parse(fs.readFileSync(specFile, "utf8"));
const posts = (spec.posts ?? spec).filter(
  (p) => !only || only.split(",").includes(p.id),
);

const b64 = (f) => fs.readFileSync(path.join(root, f)).toString("base64");
const font800 = b64("assets/fonts/Heebo-ExtraBold.ttf");
const font500 = b64("assets/fonts/Heebo-Medium.ttf");
const mark = `data:image/svg+xml;base64,${b64("public/brand/mark.svg")}`;
const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"]/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c],
  );

function imgSrc(name) {
  const f = path.join(root, "public/marketing/brand/posts", `${name}.webp`);
  return fs.existsSync(f)
    ? `data:image/webp;base64,${fs.readFileSync(f).toString("base64")}`
    : null;
}

function html(slide, idx, total) {
  const src = slide.image ? imgSrc(slide.image) : null;
  const brand = !src;
  const counter =
    total > 1 ? `<div class="count">${idx + 1}/${total}</div>` : "";
  return `<!doctype html><html dir="rtl" lang="he"><head><meta charset="utf-8"><style>
@font-face{font-family:H;font-weight:800;src:url(data:font/ttf;base64,${font800})}
@font-face{font-family:H;font-weight:500;src:url(data:font/ttf;base64,${font500})}
*{margin:0;box-sizing:border-box}
body{width:1080px;height:1350px;font-family:H,sans-serif;overflow:hidden;position:relative;
 background:${brand ? "radial-gradient(120% 80% at 85% 10%,#3b1d7a 0%,#140d33 45%,#06050f 100%)" : "#f5f3ef"}}
.bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.shade{position:absolute;inset:auto 0 0 0;height:58%;background:linear-gradient(to top,rgba(10,8,24,.88) 0%,rgba(10,8,24,.55) 45%,rgba(10,8,24,0) 100%)}
.box{position:absolute;inset-inline:72px;${brand ? "top:50%;transform:translateY(-50%)" : "bottom:120px"};color:#fff}
.kicker{font-weight:500;font-size:34px;color:${brand ? "#c4b5fd" : "#e9e4ff"};margin-bottom:18px}
h1{font-weight:800;font-size:${brand ? 88 : 76}px;line-height:1.12;letter-spacing:-.5px;text-wrap:balance}
.sub{font-weight:500;font-size:38px;line-height:1.4;margin-top:26px;color:${brand ? "#d8d2f5" : "#f1eefc"};text-wrap:pretty}
.price{display:inline-block;margin-top:28px;font-weight:800;font-size:52px;background:#fff;color:#1a1033;padding:6px 26px;border-radius:18px}
.cta{display:inline-block;margin-top:44px;font-weight:800;font-size:40px;padding:22px 44px;border-radius:999px;color:#fff;
 background:linear-gradient(135deg,#6d28d9,#9333ea 55%,#c026d3)}
.tag{position:absolute;top:56px;inset-inline-start:56px;font-weight:500;font-size:28px;padding:10px 24px;border-radius:999px;
 background:rgba(255,255,255,.92);color:#2a1d55}
.logo{position:absolute;bottom:44px;inset-inline-end:56px;display:flex;align-items:center;gap:14px;font-weight:800;font-size:30px;color:#fff;opacity:.95}
.logo img{width:52px;height:52px}
.count{position:absolute;top:60px;inset-inline-end:60px;font-weight:500;font-size:28px;color:#fff;background:rgba(10,8,24,.55);padding:8px 18px;border-radius:999px}
</style></head><body>
${src ? `<img class="bg" src="${src}" alt=""><div class="shade"></div>` : ""}
${slide.tag ? `<div class="tag">${esc(slide.tag)}</div>` : ""}${counter}
<div class="box">
${slide.kicker ? `<div class="kicker">${esc(slide.kicker)}</div>` : ""}
<h1>${esc(slide.title)}</h1>
${slide.sub ? `<div class="sub">${esc(slide.sub)}</div>` : ""}
${slide.price ? `<div class="price">${esc(slide.price)}</div>` : ""}
${slide.cta ? `<div class="cta">${esc(slide.cta)}</div>` : ""}
</div>
<div class="logo"><img src="${mark}" alt=""><span>איקומרס.ישראל</span></div>
</body></html>`;
}

const browser = await chromium.launch();
const page = await browser.newPage({
  viewport: { width: 1080, height: 1350 },
  deviceScaleFactor: 1,
});
let n = 0;
const missing = [];
for (const post of posts) {
  const dir = path.join(outDir, post.id);
  fs.mkdirSync(dir, { recursive: true });
  const slides =
    post.format === "reel" ? (post.cover ? [post.cover] : []) : post.slides;
  for (let i = 0; i < slides.length; i++) {
    const s = slides[i];
    if (s.image && !imgSrc(s.image)) missing.push(s.image);
    await page.setContent(html(s, i, slides.length), { waitUntil: "load" });
    await page.evaluate(() => document.fonts.ready);
    const name =
      post.format === "reel"
        ? "cover.jpg"
        : `${String(i + 1).padStart(2, "0")}.jpg`;
    await page.screenshot({
      path: path.join(dir, name),
      type: "jpeg",
      quality: 88,
    });
    n++;
  }
  if (post.caption)
    fs.writeFileSync(path.join(dir, "caption.txt"), post.caption + "\n");
  if (post.format === "reel")
    fs.writeFileSync(
      path.join(dir, "reel-text.txt"),
      (post.slides ?? [])
        .map((s, i) => `${i + 1}. ${s.title}${s.sub ? " — " + s.sub : ""}`)
        .join("\n") + "\n",
    );
}
await browser.close();
console.log(
  `rendered ${n} images for ${posts.length} posts${missing.length ? `; missing images: ${[...new Set(missing)].join(", ")}` : ""}`,
);
