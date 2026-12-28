/* eslint-disable @typescript-eslint/no-require-imports */
// run.cjs <entry.js> <expression using F> file...
const es = require("esbuild"),
  http = require("http"),
  fs = require("fs"),
  { chromium } = require("playwright");
exports.open = async (entry, W = 800, H = 500) => {
  const js = es.buildSync({
    entryPoints: [__dirname + "/" + entry],
    bundle: true,
    write: false,
    format: "iife",
  }).outputFiles[0].text;
  const s = http
    .createServer((q, r) => {
      const u = decodeURIComponent(q.url.split("?")[0]);
      if (u === "/") return r.end("<body style='margin:0'></body>");
      if (q.method === "POST") {
        const f = fs.createWriteStream(__dirname + u);
        q.pipe(f);
        f.on("finish", () => r.end("ok"));
        return;
      }
      const p = __dirname + u;
      if (!fs.existsSync(p)) {
        r.statusCode = 404;
        return r.end();
      }
      fs.createReadStream(p).pipe(r);
    })
    .listen(0);
  const br = await chromium.launch({
      args: [
        "--use-gl=angle",
        "--use-angle=swiftshader",
        "--enable-unsafe-swiftshader",
      ],
    }),
    page = async () => {
      const p = await br.newPage({ viewport: { width: W, height: H } });
      p.on("pageerror", (e) => console.log("ERR", e.message));
      p.on("console", (m) => m.type() !== "warning" && console.log(m.text()));
      await p.goto("http://localhost:" + s.address().port + "/");
      await p.addScriptTag({ content: js });
      return p;
    };
  return {
    page,
    close: async () => {
      await br.close();
      s.close();
    },
  };
};
