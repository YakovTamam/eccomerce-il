/* eslint-disable @typescript-eslint/no-require-imports */
// Serves the page like production does: same addresses, same content rules.
const http = require("http"),
  fs = require("fs"),
  { chromium } = require("playwright");
const CSP =
  "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; object-src 'none'; base-uri 'self'";
module.exports = async (vp, opt = {}) => {
  const s = http
    .createServer((q, r) => {
      const u = q.url.split("?")[0],
        f =
          u === "/the-cover"
            ? "the-cover.html"
            : u.startsWith("/demo/the-cover/cars/")
              ? "out/" + u.slice(21)
              : null;
      if (opt.break?.(u) || !f || !fs.existsSync(__dirname + "/" + f)) {
        r.statusCode = 404;
        return r.end();
      }
      r.setHeader(
        "content-type",
        f.endsWith("html")
          ? "text/html;charset=utf-8"
          : "application/octet-stream",
      );
      if (f.endsWith(".br")) r.setHeader("content-encoding", "br");
      r.setHeader("content-security-policy", CSP);
      fs.createReadStream(__dirname + "/" + f).pipe(r);
    })
    .listen(0, "127.0.0.1");
  await new Promise((o) => s.on("listening", o));
  const br = await chromium.launch({
      args: [
        "--use-gl=angle",
        "--use-angle=swiftshader",
        "--enable-unsafe-swiftshader",
      ],
    }),
    ctx = await br.newContext({ viewport: vp, ...opt.ctx }),
    p = await ctx.newPage();
  p.bad = [];
  p.on("pageerror", (e) => p.bad.push(e.message));
  p.on("console", (m) => m.type() === "error" && p.bad.push(m.text()));
  await p.goto(`http://127.0.0.1:${s.address().port}/the-cover`);
  p.end = async () => {
    await br.close();
    s.close();
  };
  p.until = async (f, t = 40000) => {
    const e = Date.now() + t;
    while (Date.now() < e) {
      if (await p.evaluate(f)) return true;
      await p.waitForTimeout(120);
    }
    throw Error("timeout: " + f);
  };
  return p;
};
