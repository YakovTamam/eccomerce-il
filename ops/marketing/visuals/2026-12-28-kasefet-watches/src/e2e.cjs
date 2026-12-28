/* eslint-disable @typescript-eslint/no-require-imports */
// Real-time check of the page: keyboard, mouse, touch, screen sizes.
const { chromium } = require("playwright");
(async () => {
  const br = await chromium.launch({
    args: [
      "--use-gl=angle",
      "--use-angle=swiftshader",
      "--enable-unsafe-swiftshader",
      "--ignore-gpu-blocklist",
    ],
  });
  const bad = [],
    ok = (n, v) => {
      console.log(v ? "ok  " : "FAIL", n);
      if (!v) bad.push(n);
    };
  const go = async (o) => {
    const c = await br.newContext(o),
      p = await c.newPage();
    p.on("pageerror", (e) => ok("page error " + e.message, false));
    await p.goto("file://" + __dirname + "/kasefet-public.html");
    await p.waitForFunction(() => document.body.dataset.ready, null, {
      timeout: 60000,
    });
    return p;
  };
  const vis = (p, s) =>
      p.evaluate(
        (s) =>
          getComputedStyle(document.querySelector(s)).visibility === "visible",
        s,
      ),
    name = (p) => p.textContent("#gn"),
    T = (p, t = 2500) => p.waitForTimeout(t);
  if (process.argv[2] === "ui")
    await Promise.all([
      (async () => {
        const p = await go({ viewport: { width: 1000, height: 600 } });
        await p.keyboard.press("ArrowLeft");
        ok("arrow left is the next watch", (await name(p)) === "Nautilus");
        await p.keyboard.press("ArrowRight");
        ok("arrow right goes back", (await name(p)) === "GMT-Master II");
        await p.focus("#op");
        await p.keyboard.press("Enter");
        await p.waitForFunction(
          () => getComputedStyle(document.querySelector("#x")).opacity > 0.9,
          null,
          { timeout: 20000 },
        );
        ok(
          "opens, focus moves in",
          (await vis(p, "#det")) &&
            (await p.evaluate(() => document.activeElement.id === "pt")),
        );
        await p.click("#dn");
        ok(
          "next watch without leaving",
          (await p.textContent("#nm")) === "Nautilus" &&
            (await p.evaluate(() => __api.S.open)),
        );
        await p.waitForTimeout(3000);
        ok(
          "text is back",
          await p.evaluate(
            () =>
              +getComputedStyle(document.querySelector("#det")).opacity > 0.95,
          ),
        );
        await p.click("#dp");
        ok("and back", (await p.textContent("#nm")) === "GMT-Master II");
        await p.waitForTimeout(2500);
        await p.click("#pt");
        await p.waitForFunction(
          () => +document.querySelector("#ex").value > 90,
          null,
          { timeout: 20000 },
        );
        ok("takes apart, labels show", await vis(p, "#labs"));
        await p.focus("#ex");
        await p.keyboard.press("Home");
        await p.waitForFunction(
          () => __api.wt[0].L.glass.position.z < 0.2,
          null,
          { timeout: 20000 },
        );
        ok("slider closes the watch", true);
        await p.click("#add");
        ok(
          "price request names the watch",
          (await p.textContent("#bm")).includes("ROLEX GMT-Master II"),
        );
        await p.keyboard.press("Escape");
        ok(
          "Escape closes only the dialog",
          await p.evaluate(() => __api.S.open),
        );
        await p.keyboard.press("Escape");
        await p.waitForFunction(
          () => !__api.S.open && document.activeElement.id === "op",
          null,
          { timeout: 15000 },
        );
        ok("Escape closes the watch, focus returns", true);
      })(),
      (async () => {
        const p = await go({
          viewport: { width: 390, height: 664 },
          hasTouch: true,
          isMobile: true,
        });
        await p.tap("#nx");
        ok("phone next", (await name(p)) === "Nautilus");
        await p.tap("#op");
        await p.waitForFunction(
          () => getComputedStyle(document.querySelector("#x")).opacity > 0.9,
          null,
          { timeout: 25000 },
        );
        await p.tap("#dn");
        ok(
          "phone next inside the watch",
          (await p.textContent("#nm")) === "Royal Oak",
        );
        await p.waitForTimeout(2500);
        await p.tap("#pt");
        await p.waitForFunction(
          () => +document.querySelector("#ex").value > 95,
          null,
          { timeout: 25000 },
        );
        await p.screenshot({ path: "img/c1.png" });
        ok("phone takes apart", true);
      })(),
    ]);
  if (process.argv[2] !== "ui") {
    const [w, h] = process.argv.slice(2).map(Number);
    const p = await go({ viewport: { width: w, height: h } });
    await T(p, 900);
    await p.screenshot({ path: `img/c${w}.png` });
    await p.click("#op");
    await p.waitForFunction(
      () => getComputedStyle(document.querySelector("#x")).opacity > 0.95,
      null,
      { timeout: 30000 },
    );
    await p.screenshot({ path: `img/c${w}d.png` });
    ok(
      `fits ${w}x${h}`,
      await p.evaluate(() =>
        [...document.querySelectorAll("#det button,#det h2")].every((e) => {
          const r = e.getBoundingClientRect();
          return (
            r.top >= 0 &&
            r.bottom <= innerHeight &&
            r.left >= 0 &&
            r.right <= innerWidth
          );
        }),
      ),
    );
    await p.close();
  }
  await br.close();
  console.log(bad.length ? "FAILED " + bad.length : "ALL OK");
})();
