/* eslint-disable @typescript-eslint/no-require-imports */
const fs = require("fs"),
  es = require("esbuild"),
  F = "tools/node_modules/@fontsource/miriam-libre/files/miriam-libre-",
  hash = require("crypto").createHash("sha256");
for (const f of fs
  .readdirSync("out")
  .filter((f) => f.endsWith(".bin"))
  .sort())
  hash.update(fs.readFileSync("out/" + f));
const js = es
  .buildSync({
    entryPoints: [process.argv[2] === "tour" ? "tour.js" : "app.js"],
    bundle: true,
    minify: true,
    write: false,
    format: "iife",
    target: "es2022",
    define: { __V__: JSON.stringify(hash.digest("hex").slice(0, 10)) },
  })
  .outputFiles[0].text.replace(/<\/script/g, "<\\/script");
const fonts = [400, 500, 700]
  .flatMap((w) =>
    [
      ["hebrew", "U+0590-05FF,U+20AA,U+FB1D-FB4F"],
      ["latin", "U+0000-00FF,U+2000-206F"],
    ].map(
      ([s, r]) =>
        `@font-face{font-family:Mrm;font-weight:${w};src:url(data:font/woff2;base64,${fs.readFileSync(`${F}${s}-${w}-normal.woff2`).toString("base64")}) format("woff2");unicode-range:${r}}`,
    ),
  )
  .join("");
const O = "https://xn--4dbklvp7aj.xn--4dbrk0ce",
  D = "ארבעה רכבי קונספט מתחת לכיסוי בד. מושכים את הבד, והרכב נחשף.";
const h = fs
  .readFileSync(process.argv[2] === "tour" ? "tour.html" : "page.html", "utf8")
  .replace("/*FONTS*/", () => fonts)
  .replace("/*APP*/", () => js)
  .replace(
    "</title>",
    () =>
      `</title><meta name="description" content="${D}"><link rel="canonical" href="${O}/the-cover"><link rel="icon" href="/favicon.ico"><link rel="preload" as="fetch" crossorigin href="/demo/the-cover/cars/gahelet-cover.bin.br?v=${js.match(/\?v=\$\{"?([0-9a-f]{10})/)?.[1] ?? ""}"><meta property="og:type" content="website"><meta property="og:title" content="The-Cover. רכבי קונספט"><meta property="og:description" content="${D}"><meta property="og:url" content="${O}/the-cover"><meta property="og:image" content="${O}/demo/the-cover/og.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">`,
  )
  .replace(/<link rel="preload"[^>]*\?v="?>/, "");
fs.writeFileSync("the-cover.html", h);
console.log((h.length / 1e6).toFixed(2) + " MB");
