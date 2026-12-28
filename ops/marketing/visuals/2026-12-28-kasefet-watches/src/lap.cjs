/* eslint-disable @typescript-eslint/no-require-imports */
// Films the laptop scene: node lap.cjs <from> <to> [step]. Reads rec/wide, writes rec/lap.
const { chromium } = require("playwright"),
  fs = require("fs"),
  http = require("http"),
  es = require("esbuild");
const [, , a, b, st = 1] = process.argv;
const js = es.buildSync({
  entryPoints: ["lap.js"],
  bundle: true,
  minify: true,
  write: false,
  format: "iife",
  target: "es2022",
}).outputFiles[0].text;
const F = "node_modules/@fontsource/miriam-libre/files/miriam-libre-";
const face = [400, 700]
  .flatMap((w) =>
    [
      ["hebrew", "U+0590-05FF"],
      ["latin", "U+0000-00FF"],
    ].map(
      ([s, r]) =>
        `@font-face{font-family:Mir;font-weight:${w};src:url(data:font/woff2;base64,${fs.readFileSync(`${F}${s}-${w}-normal.woff2`).toString("base64")});unicode-range:${r}}`,
    ),
  )
  .join("");
const html = `<!doctype html><style>${face}body{margin:0;font-family:Mir}canvas{display:block}</style><b>א A</b><canvas id="c" style="position:absolute;inset:0"></canvas><script>Promise.all(["400 40px Mir", "700 40px Mir"].map((f) => document.fonts.load(f, "אA1"))).then(() => {${js.replace(/<\/script/g, "<\\/script")}})</script>`;
const srv = http.createServer((q, r) => {
  if (q.url === "/") {
    r.setHeader("content-type", "text/html;charset=utf-8");
    return r.end(html);
  }
  fs.readFile("." + q.url, (e, d) => {
    if (e) r.statusCode = 404;
    r.end(d);
  });
});
srv.listen(0, "127.0.0.1", async () => {
  const br = await chromium.launch({
    args: [
      "--use-gl=angle",
      "--use-angle=swiftshader",
      "--enable-unsafe-swiftshader",
      "--ignore-gpu-blocklist",
    ],
  });
  const p = await br.newPage({ viewport: { width: 1080, height: 1920 } });
  p.on("pageerror", (e) => console.log("ERR", e.message));
  p.on(
    "console",
    (m) => m.type() === "error" && console.log(m.text().slice(0, 600)),
  );
  await p.goto(`http://127.0.0.1:${srv.address().port}/`);
  await p.waitForFunction(() => document.body.dataset.ready, null, {
    timeout: 60000,
  });
  fs.mkdirSync("rec/lap", { recursive: true });
  for (let f = +a; f < +b; f += +st) {
    const n = String(f).padStart(4, "0");
    await p.evaluate(([f, s]) => frame(f, s), [f, `/rec/wide/${n}.jpg`]);
    await p.screenshot({ path: `rec/lap/${n}.jpg`, type: "jpeg", quality: 95 });
  }
  await br.close();
  srv.close();
  console.log("done", a, b);
});
