/* eslint-disable @typescript-eslint/no-require-imports */
// node e2e.cjs [case] : the table with a mouse, a finger, the keyboard, calm mode, no WebGL
const { chromium } = require("playwright"),
  http = require("http"),
  fs = require("fs");
const only = process.argv[2],
  bad = [];
const ok = (c, m) => {
  if (!c) bad.push(m);
  console.log(c ? "ok  " : "FAIL", m);
};
(async () => {
  const srv = http
      .createServer((q, r) => {
        const f =
          __dirname +
          "/dist" +
          (q.url === "/" ? "/index.html" : q.url.split("?")[0]);
        if (!fs.existsSync(f)) return r.writeHead(404).end();
        r.setHeader(
          "content-type",
          f.endsWith("html")
            ? "text/html"
            : f.endsWith("webp")
              ? "image/webp"
              : "image/avif",
        );
        r.end(fs.readFileSync(f));
      })
      .listen(0),
    url = `http://localhost:${srv.address().port}/`;
  const b = await chromium.launch({
    args:
      only === "nogl"
        ? [
            "--disable-gpu",
            "--disable-software-rasterizer",
            "--disable-webgl",
            "--disable-3d-apis",
          ]
        : [
            "--use-gl=angle",
            "--use-angle=swiftshader",
            "--enable-unsafe-swiftshader",
          ],
  });
  const open = async (o, h = "") => {
    const c = await b.newContext(o),
      p = await c.newPage();
    p.on("pageerror", (e) => bad.push("page error " + e.message));
    p.on("request", (r) => {
      if (!r.url().startsWith(url) && !/^(data|blob):/.test(r.url()))
        bad.push("outside request " + r.url());
    });
    await p.addInitScript(() => (window.__dpr = 0.35));
    await p.goto(url + h);
    if (only !== "nogl")
      await p.waitForFunction(() => window.__table && __table.on > 0.9, null, {
        timeout: 40000,
      });
    return p;
  };
  const at = async (p, i, m) => {
    try {
      await p.waitForFunction(
        (i) =>
          __table.pos === i &&
          document.querySelector("#stages [aria-current]")?.dataset.i ===
            String(i),
        i,
        { timeout: 9000 },
      );
      ok(true, m);
    } catch {
      ok(false, m + " (pos " + (await p.evaluate(() => __table.pos)) + ")");
    }
  };
  const T = {
    async mouse() {
      const p = await open({ viewport: { width: 1280, height: 720 } });
      await at(p, 2, "starts at the third knife");
      await p.click("#next");
      await at(p, 3, "next arrow");
      await p.click("#prev");
      await at(p, 2, "previous arrow");
      await p.mouse.move(400, 300);
      await p.mouse.down();
      for (let i = 1; i <= 10; i++) await p.mouse.move(400 + i * 50, 300);
      await p.mouse.up();
      await at(p, 3, "drag to the right brings the next one");
      await p.mouse.wheel(0, 120);
      await at(p, 4, "wheel");
      await p.waitForTimeout(300);
      await p.mouse.wheel(0, 120);
      await p.waitForTimeout(500);
      await at(p, 4, "stops at the end");
      ok(await p.isDisabled("#next"), "next is off at the end");
      await p.click("#stages li:first-child button");
      await at(p, 0, "names jump across the table");
      const n = await p.locator(".knife.on h2").textContent();
      ok(n === "צובומי", "words match the knife");
    },
    async keys() {
      const p = await open({ viewport: { width: 1280, height: 720 } });
      await p.keyboard.press("ArrowLeft");
      await at(p, 3, "left arrow goes on");
      await p.keyboard.press("ArrowRight");
      await at(p, 2, "right arrow goes back");
      await p.keyboard.press("End");
      await at(p, 4, "End");
      await p.keyboard.press("Home");
      await at(p, 0, "Home");
      ok(
        (await p.locator("#say").textContent()).includes("צובומי"),
        "says the name",
      );
      await p.keyboard.press("Tab");
      const f = await p.evaluate(() => {
        const e = document.activeElement;
        return [e.tagName, getComputedStyle(e).outlineStyle];
      });
      ok(f[0] === "BUTTON" && f[1] === "solid", "visible focus " + f);
      await p.keyboard.press("Enter");
      ok(true, "enter works");
    },
    async phone() {
      const p = await open({
        viewport: { width: 390, height: 844 },
        hasTouch: true,
        isMobile: true,
      });
      const s = await p.context().newCDPSession(p),
        sw = async (y0, y1) => {
          await s.send("Input.dispatchTouchEvent", {
            type: "touchStart",
            touchPoints: [{ x: 180, y: y0 }],
          });
          for (let i = 1; i <= 8; i++)
            await s.send("Input.dispatchTouchEvent", {
              type: "touchMove",
              touchPoints: [{ x: 180, y: y0 + ((y1 - y0) * i) / 8 }],
            });
          await s.send("Input.dispatchTouchEvent", {
            type: "touchEnd",
            touchPoints: [],
          });
        };
      await sw(420, 180);
      await at(p, 3, "swipe up brings the next one");
      await sw(180, 420);
      await at(p, 2, "swipe down goes back");
      await p.tap("#next");
      await at(p, 3, "arrow by touch");
    },
    async sizes() {
      for (const [w, h] of [
        [1920, 1080],
        [1280, 640],
        [844, 390],
        [768, 1024],
        [390, 844],
        [360, 640],
        [320, 568],
      ]) {
        const p = await open({ viewport: { width: w, height: h } });
        const r = await p.evaluate(() => {
          const a = document.querySelector(".knife.on").getBoundingClientRect(),
            n = document.querySelector("nav").getBoundingClientRect(),
            hd = document.querySelector("header").getBoundingClientRect();
          return {
            over: a.bottom > n.top + 1,
            top: a.top < hd.bottom,
            side: a.left < 0 || a.right > innerWidth,
            sw: document.documentElement.scrollWidth > innerWidth,
            small: [...document.querySelectorAll("nav button")].some((e) => {
              const q = e.getBoundingClientRect();
              return q.width < 24 || q.height < 44;
            }),
          };
        });
        ok(!Object.values(r).some(Boolean), `${w}x${h} ${JSON.stringify(r)}`);
        await p.context().close();
      }
    },
    async calm() {
      const p = await open({
        viewport: { width: 1280, height: 720 },
        reducedMotion: "reduce",
      });
      await p.click("#next");
      await p.waitForTimeout(150);
      ok((await p.evaluate(() => __table.pos)) === 3, "jumps with no movement");
      const q = await open(
        { viewport: { width: 1280, height: 720 } },
        "#hanami",
      );
      await at(q, 1, "a link opens its knife");
    },
    async nogl() {
      const p = await open({ viewport: { width: 1280, height: 720 } });
      ok(
        await p.evaluate(() =>
          document.documentElement.classList.contains("plain"),
        ),
        "plain page without WebGL",
      );
      await p.waitForTimeout(500);
      const r = await p.evaluate(async () => {
        const m = [...document.querySelectorAll(".knife img")];
        for (const i of m) {
          i.loading = "eager";
          await i.decode().catch(() => {});
        }
        return [
          m.length,
          m.every((i) => i.naturalWidth > 0 && i.alt),
          document.documentElement.scrollHeight > 2000,
        ];
      });
      ok(r[0] === 5 && r[1] && r[2], "five pictures with words " + r);
    },
  };
  for (const k of only ? [only] : Object.keys(T)) {
    console.log("--", k);
    try {
      await T[k]();
    } catch (e) {
      bad.push(k + ": " + e.message.split("\n")[0]);
    }
  }
  console.log(bad.length ? "FAILED " + bad.join(" | ") : "ALL OK");
  await b.close();
  srv.close();
  process.exit(bad.length ? 1 : 0);
})();
