/* eslint-disable @typescript-eslint/no-require-imports */
const fs = require("fs"),
  js = require("esbuild")
    .buildSync({
      entryPoints: ["app.js"],
      bundle: true,
      minify: true,
      write: false,
      format: "iife",
    })
    .outputFiles[0].text.replace(/<\/script/g, "<\\/script");
fs.writeFileSync(
  "bolide.html",
  `<!doctype html><html lang="he" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Bolide, כניסה לרכב</title><style>html,body{margin:0;height:100%;background:#15161a;overflow:hidden;font-family:system-ui,sans-serif;color:#eee}canvas{display:block;touch-action:none}p{position:fixed;inset-inline:0;bottom:22px;margin:0;text-align:center;font-size:15px;pointer-events:none}#w{bottom:50%}#go{position:fixed;inset-inline:0;margin-inline:auto;bottom:62px;width:max-content;min-height:52px;padding:0 28px;border:0;border-radius:6px;background:#f2f4f6;color:#101216;font:600 18px system-ui,sans-serif;cursor:pointer}#go[hidden]{display:none}#go:disabled{opacity:0}#go:focus-visible{outline:3px solid #36a8f5;outline-offset:3px}</style><body><p id="w">טוען את הדגם</p><button id="go" type="button" hidden>כניסה לרכב</button><p id="hint" aria-live="polite">גוררים כדי לסובב, צובטים כדי להתקרב</p><script type="text/plain" id="m">${fs.readFileSync("b.glb").toString("base64")}</script><script>${js}</script></body></html>`,
);
console.log((fs.statSync("bolide.html").size / 1e6).toFixed(2) + " MB");
