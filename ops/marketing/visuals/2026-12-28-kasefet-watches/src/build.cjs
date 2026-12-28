/* eslint-disable @typescript-eslint/no-require-imports */
const fs = require("fs"),
  es = require("esbuild");
const F = "node_modules/@fontsource/frank-ruhl-libre/files/frank-ruhl-libre-";
const js = es
  .buildSync({
    entryPoints: ["app.js"],
    bundle: true,
    minify: true,
    write: false,
    format: "iife",
    target: "es2022",
  })
  .outputFiles[0].text.replace(/<\/script/g, "<\\/script");
const fonts = [300, 400, 500]
  .flatMap((w) =>
    [
      ["hebrew", "U+0590-05FF,U+20AA,U+FB1D-FB4F"],
      ["latin", "U+0000-00FF,U+2000-206F"],
    ].map(
      ([s, r]) =>
        `@font-face{font-family:Frk;font-weight:${w};src:url(data:font/woff2;base64,${fs.readFileSync(`${F}${s}-${w}-normal.woff2`).toString("base64")}) format("woff2");unicode-range:${r}}`,
    ),
  )
  .join("");
const h = fs
  .readFileSync("page.html", "utf8")
  .replace("/*FONTS*/", () => fonts)
  .replace("/*APP*/", () => js);
fs.writeFileSync("kasefet.html", h);

// Public copy for <site>/kasefet: link preview and a line saying it is our concept.
const O = "https://xn--4dbklvp7aj.xn--4dbrk0ce",
  D =
    "חנות קונספט לסוחרי שעוני יוקרה: חמישה שעונים בתלת־ממד, מקרוב ועד המנגנון. נבנה על ידי איקומרס.ישראל.";
const pub = h
  .replace(
    "</title>",
    () =>
      `</title><meta name="description" content="${D}"><link rel="canonical" href="${O}/kasefet"><link rel="icon" href="/favicon.ico"><meta property="og:type" content="website"><meta property="og:title" content="כספת. חנות קונספט לשעוני יוקרה"><meta property="og:description" content="${D}"><meta property="og:url" content="${O}/kasefet"><meta property="og:image" content="${O}/demo/kasefet/og.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">`,
  )
  .replace(
    "<!--BY-->",
    () => '<a id="by" href="/">קונספט של איקומרס.ישראל</a>',
  );
fs.writeFileSync("kasefet-public.html", pub);
console.log((h.length / 1e6).toFixed(2) + " MB");
