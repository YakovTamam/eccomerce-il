/* eslint-disable @typescript-eslint/no-require-imports */
// Real-time check of the page: mouse, keyboard, touch, short and tablet screens.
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
    await p.goto("file://" + __dirname + "/shaot-public.html");
    await p.waitForFunction(() => document.body.dataset.ready);
    return p;
  };
  const det = (p) =>
    p.evaluate(() =>
      document.querySelector("#det").hidden
        ? ""
        : document.querySelector("#nm").textContent,
    );
  let p = await go({ viewport: { width: 1366, height: 768 } });
  await p.keyboard.press("Tab");
  await p.keyboard.press("Tab");
  await p.keyboard.press("ArrowLeft");
  await p.keyboard.press("Enter");
  await p.waitForTimeout(2500);
  ok("keyboard opens: " + (await det(p)), (await det(p)) === "שקיעה");
  await p.keyboard.press("ArrowLeft");
  ok("arrow goes on", (await det(p)) === "ערב");
  await p.click('[data-s="100"]');
  ok("price follows size", (await p.textContent("#price")).includes("499"));
  await p.click("#add");
  await p.click("#bag");
  ok("bag lists it", (await p.textContent("#bagl")).includes("ערב, 100"));
  await p.keyboard.press("Escape");
  ok("Escape in the bag keeps the bottle open", (await det(p)) === "ערב");
  await p.keyboard.press("Escape");
  await p.waitForTimeout(3500);
  ok("Escape closes", (await det(p)) === "");
  ok(
    "focus returns to the niche",
    await p.evaluate(() =>
      document.activeElement.getAttribute("aria-label")?.startsWith("ערב"),
    ),
  );
  p = await go({
    viewport: { width: 390, height: 664 },
    hasTouch: true,
    isMobile: true,
  });
  await p.tap('button[aria-label^="חצות"]');
  await p.waitForTimeout(3500);
  ok("phone tap opens", (await det(p)) === "חצות");
  await p.tap("#spray");
  await p.waitForTimeout(500);
  await p.screenshot({ path: "img/c1.png" });
  await p.tap("#x");
  await p.waitForTimeout(3500);
  ok("phone back", (await det(p)) === "");
  await p.screenshot({ path: "img/c2.png" });
  for (const [i, w, h] of [
    [3, 768, 1024],
    [4, 1024, 768],
    [5, 1920, 800],
    [6, 844, 390],
  ]) {
    p = await go({ viewport: { width: w, height: h } });
    await p.waitForTimeout(600);
    await p.screenshot({ path: `img/c${i}.png` });
    await p.click('button[aria-label^="שחר"]');
    await p.waitForTimeout(3500);
    await p.screenshot({ path: `img/c${i}d.png` });
    const o = await p.evaluate(() =>
      [...document.querySelectorAll("#det button,#det h2")].every((e) => {
        const r = e.getBoundingClientRect();
        return (
          r.top >= 0 &&
          r.bottom <= innerHeight &&
          r.left >= 0 &&
          r.right <= innerWidth
        );
      }),
    );
    ok(`fits ${w}x${h}`, o);
  }
  await br.close();
  console.log(bad.length ? "FAILED " + bad.length : "ALL OK");
})();
