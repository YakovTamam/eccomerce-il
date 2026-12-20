#!/usr/bin/env node
/**
 * Our own "design reference" extractor (instead of a paid library): opens a real website in a headless
 * browser, measures what it actually uses (colors by area, type, radius, shadows, buttons, content width)
 * and writes docs/design-references/<host>/DESIGN.md + desktop/phone screenshots.
 *
 *   pnpm design:ref https://example.com [more urls...]
 *
 * Study the patterns; never copy a site's logo, photos or copy. The host must be reachable from this
 * environment (cloud sessions: add it to the network allowlist first).
 */
import { createRequire } from "node:module";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// @playwright/test is a devDependency; it re-exports the browser launcher.
const { chromium } = createRequire(import.meta.url)("@playwright/test");
const executablePath = process.env.PW_CHROMIUM_PATH || undefined;

const urls = process.argv.slice(2);
if (!urls.length) {
  console.error("usage: pnpm design:ref <url> [url...]");
  process.exit(1);
}

/** Runs in the page: collects computed styles of visible elements, weighted by area / text length. */
function measure() {
  const toHex = (c) => {
    const m = c.match(/rgba?\(([^)]+)\)/);
    if (!m) return null;
    const [r, g, b, a = "1"] = m[1].split(/[,\s/]+/).filter(Boolean);
    if (Number(a) < 0.5) return null;
    return (
      "#" +
      [r, g, b]
        .map((x) => Math.round(Number(x)).toString(16).padStart(2, "0"))
        .join("")
    );
  };
  const bump = (map, key, w) => key && map.set(key, (map.get(key) ?? 0) + w);
  const bg = new Map(),
    text = new Map(),
    accent = new Map(),
    radius = new Map(),
    shadow = new Map(),
    family = new Map(),
    sizes = new Map();
  const vw = innerWidth;
  const els = [...document.body.querySelectorAll("*")].slice(0, 6000);
  let widest = 0;
  for (const el of els) {
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) continue;
    const s = getComputedStyle(el);
    if (
      s.visibility === "hidden" ||
      s.display === "none" ||
      Number(s.opacity) < 0.1
    )
      continue;
    const area = Math.min(r.width, vw) * Math.min(r.height, 2000);
    const b = toHex(s.backgroundColor);
    if (b) bump(bg, b, area);
    const own = [...el.childNodes]
      .filter((n) => n.nodeType === 3)
      .map((n) => n.textContent.trim())
      .join("");
    if (own.length > 1) {
      bump(text, toHex(s.color), own.length);
      bump(
        family,
        s.fontFamily.split(",")[0].replace(/["']/g, "").trim(),
        own.length,
      );
      bump(
        sizes,
        `${Math.round(parseFloat(s.fontSize))}px/${s.fontWeight}`,
        own.length,
      );
    }
    const isAction = el.matches("a, button, [role=button], input[type=submit]");
    if (isAction && b && area < 60000) bump(accent, b, 1);
    if (isAction && !b) bump(accent, toHex(s.color), 0.3);
    if (s.borderRadius !== "0px" && area > 400) {
      const rad = parseFloat(s.borderRadius);
      bump(radius, rad >= 999 ? "pill" : s.borderRadius.split(" ")[0], 1);
    }
    if (s.boxShadow !== "none") {
      const visible = s.boxShadow
        .split(/,(?![^(]*\))/)
        .map((x) => x.trim())
        .filter((x) => !/^rgba\([^)]*,\s*0\)/.test(x));
      if (visible.length) bump(shadow, visible.join(", "), 1);
    }
    const ml = parseFloat(s.marginLeft),
      mr = parseFloat(s.marginRight);
    if (r.width < vw - 40 && r.width > 600 && Math.abs(ml - mr) < 2 && ml > 20)
      widest = Math.max(widest, Math.round(r.width));
  }
  const top = (m, n) =>
    [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, n);
  const pick = (sel) =>
    [...document.querySelectorAll(sel)].slice(0, 3).map((e) => {
      const s = getComputedStyle(e);
      return {
        text: e.textContent.trim().replace(/\s+/g, " ").slice(0, 40),
        size: s.fontSize,
        weight: s.fontWeight,
        lineHeight: s.lineHeight,
        family: s.fontFamily.split(",")[0].replace(/["']/g, ""),
        letterSpacing: s.letterSpacing,
        color: toHex(s.color),
      };
    });
  const buttons = [];
  const seen = new Set();
  for (const e of document.querySelectorAll("a, button")) {
    const s = getComputedStyle(e);
    const r = e.getBoundingClientRect();
    if (r.width < 40 || r.height < 28 || r.height > 90) continue;
    const b = toHex(s.backgroundColor);
    const border = s.borderStyle !== "none" && parseFloat(s.borderWidth) > 0;
    if (!b && !border) continue;
    const key = `${b}|${s.borderRadius}|${toHex(s.color)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    buttons.push({
      label: e.textContent.trim().replace(/\s+/g, " ").slice(0, 30),
      bg: b ?? "transparent",
      color: toHex(s.color),
      border: border ? `${s.borderWidth} ${toHex(s.borderColor)}` : "none",
      radius: parseFloat(s.borderRadius) >= 999 ? "pill" : s.borderRadius,
      height: Math.round(r.height),
      padding: s.padding,
      weight: s.fontWeight,
    });
    if (buttons.length >= 6) break;
  }
  return {
    title: document.title,
    lang: document.documentElement.lang,
    dir:
      document.documentElement.dir || getComputedStyle(document.body).direction,
    bg: top(bg, 6),
    text: top(text, 5),
    accent: top(accent, 5),
    radius: top(radius, 6),
    shadow: top(shadow, 3),
    family: top(family, 4),
    sizes: top(sizes, 10),
    h1: pick("h1"),
    h2: pick("h2"),
    body: pick("main p, p"),
    buttons,
    contentWidth: widest || null,
    sections: document.querySelectorAll("section").length,
  };
}

const lum = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return ((x + 0.05) / (y + 0.05)).toFixed(1);
};
const pct = (list) => {
  const sum = list.reduce((s, [, w]) => s + w, 0) || 1;
  return list.map(([k, w]) => [k, Math.round((w / sum) * 100)]);
};

const browser = await chromium.launch(executablePath ? { executablePath } : {});
for (const url of urls) {
  const host = new URL(url).hostname.replace(/^www\./, "");
  const dir = join("docs", "design-references", host);
  mkdirSync(dir, { recursive: true });
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
  });
  try {
    await page.goto(url, { waitUntil: "networkidle", timeout: 45_000 });
  } catch {
    await page.goto(url, { waitUntil: "load", timeout: 45_000 });
  }
  await page.waitForTimeout(1500);
  const m = await page.evaluate(measure);
  await page.screenshot({
    path: join(dir, "desktop.jpg"),
    quality: 70,
    type: "jpeg",
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(800);
  await page.screenshot({
    path: join(dir, "phone.jpg"),
    quality: 70,
    type: "jpeg",
  });
  await page.close();

  const bgP = pct(m.bg),
    textP = pct(m.text);
  const mainBg = bgP[0]?.[0] ?? "#ffffff",
    mainText = textP[0]?.[0] ?? "#000000";
  const row = (cells) => `| ${cells.join(" | ")} |`;
  const md = [
    `# Design reference — ${host}`,
    "",
    `Measured from ${url} on ${new Date().toISOString().slice(0, 10)} (desktop 1440px). Title: "${m.title}".`,
    `Language: ${m.lang || "?"}, direction: ${m.dir}. Screenshots: \`desktop.jpg\`, \`phone.jpg\`.`,
    "Study the pattern; never copy this site's logo, photos or copy.",
    "",
    "## Color",
    "",
    row(["Role (guess)", "Hex", "Share"]),
    row(["---", "---", "---"]),
    ...bgP.map(([c, p], i) =>
      row([i === 0 ? "page background" : "surface", c, `${p}% of area`]),
    ),
    ...textP.map(([c, p], i) =>
      row([i === 0 ? "body text" : "text", c, `${p}% of text`]),
    ),
    ...m.accent.map(([c]) => row(["action / link", c, ""])),
    "",
    `Body text on background: contrast ${contrast(mainText, mainBg)}:1.`,
    `Distinct colors in use (bg + text + actions): ${new Set([...m.bg, ...m.text, ...m.accent].map(([c]) => c)).size}.`,
    "",
    "## Typography",
    "",
    `Families by share of text: ${m.family.map(([f]) => f).join(", ")}.`,
    "",
    row([
      "Element",
      "Sample",
      "Size",
      "Weight",
      "Line height",
      "Letter spacing",
      "Family",
    ]),
    row(["---", "---", "---", "---", "---", "---", "---"]),
    ...[
      ...m.h1.map((x) => ["H1", x]),
      ...m.h2.map((x) => ["H2", x]),
      ...m.body.slice(0, 2).map((x) => ["Body", x]),
    ].map(([t, x]) =>
      row([
        t,
        x.text.replace(/\|/g, "/"),
        x.size,
        x.weight,
        x.lineHeight,
        x.letterSpacing,
        x.family,
      ]),
    ),
    "",
    `Most used size/weight pairs: ${m.sizes.map(([s]) => s).join(" · ")}.`,
    "",
    "## Shape, depth, layout",
    "",
    `Radius in use (most common first): ${m.radius.map(([r]) => r).join(", ") || "none"}.`,
    `Shadows: ${m.shadow.length ? m.shadow.map(([s]) => `\`${s}\``).join("; ") : "none"}.`,
    `Content width: ${m.contentWidth ? `${m.contentWidth}px` : "full width / not detected"}. Sections: ${m.sections}.`,
    "",
    "## Buttons",
    "",
    row([
      "Label",
      "Background",
      "Text",
      "Border",
      "Radius",
      "Height",
      "Padding",
      "Weight",
    ]),
    row(["---", "---", "---", "---", "---", "---", "---", "---"]),
    ...m.buttons.map((b) =>
      row([
        b.label.replace(/\|/g, "/"),
        b.bg,
        b.color,
        b.border,
        b.radius,
        `${b.height}px`,
        b.padding,
        b.weight,
      ]),
    ),
    "",
  ].join("\n");
  writeFileSync(join(dir, "DESIGN.md"), md);
  console.log(`✓ ${host} → ${dir}/DESIGN.md`);
}
await browser.close();
