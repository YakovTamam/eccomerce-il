/* eslint-disable @typescript-eslint/no-require-imports */
const site = require("./site.cjs"),
  ok = (n, v) => {
    console.log(v ? "ok  " : "FAIL", n);
    if (!v) process.exitCode = 1;
  };
const st = (p) => p.evaluate(() => document.body.dataset.state);
const A = async () => {
  const p = await site({ width: 640, height: 400 });
  await p.until(() => !document.querySelector("#go").disabled);
  await p.waitForTimeout(800); // a small tug falls back
  await p.mouse.move(400, 235);
  await p.mouse.down();
  ok(
    "cloth taken",
    await p.evaluate(() => document.body.classList.contains("hold")),
  );
  await p.mouse.move(385, 225);
  await p.waitForTimeout(500);
  await p.mouse.up();
  await p.waitForTimeout(600);
  ok("small tug leaves it covered", (await st(p)) === "covered");
  await p.mouse.move(420, 235);
  await p.mouse.down();
  for (let i = 1; i <= 10; i++) {
    await p.mouse.move(420 - i * 22, 235 - i * 9);
    await p.waitForTimeout(90);
    if (i === 6) await p.screenshot({ path: "img/hand.png" });
  }
  await p.mouse.up();
  await p.until(() => document.body.dataset.state === "open", 60000);
  ok(
    "a real pull drags the drawn cloth off",
    (await p.evaluate(() => document.body.dataset.bare)) === "1",
  );
  const b = await p.locator("#start").boundingBox();
  await p.mouse.move(b.x + 20, b.y + 20);
  await p.mouse.down();
  await p.waitForTimeout(80);
  await p.mouse.up();
  await p.waitForTimeout(100);
  ok(
    "a tap does not start",
    (await p.locator("#start").getAttribute("aria-pressed")) === "false",
  );
  await p.mouse.down();
  await p.waitForTimeout(1300);
  await p.mouse.up();
  await p.waitForTimeout(200);
  ok(
    "a long press starts",
    (await p.locator("#start").getAttribute("aria-pressed")) === "true",
  );
  await p.locator("#start").click();
  ok(
    "a tap stops",
    (await p.locator("#start").getAttribute("aria-pressed")) === "false",
  );
  ok(
    "all buttons on the screen",
    await p.evaluate(() =>
      [...document.querySelectorAll("button")].every((b) => {
        const r = b.getBoundingClientRect();
        return !r.width || (r.left >= 0 && r.right <= innerWidth);
      }),
    ),
  );
  await p.screenshot({ path: "img/land.png" });
  await p.locator("#visit").click();
  ok(
    "viewing sheet",
    (await p.locator("#vt").textContent()) === "גחלת, אדום גחלת",
  );
  await p.keyboard.press("Escape");
  ok("escape closes the sheet only", (await st(p)) === "open");
  await p.locator("#back").click();
  await p.waitForTimeout(6000);
  await p.screenshot({ path: "img/again.png" });
  ok("covered again", (await st(p)) === "covered");
  console.log(p.bad);
  ok("no errors", !p.bad.length);
  await p.end();
};
const B = async () => {
  let broken = true;
  const p = await site(
    { width: 390, height: 700 },
    {
      break: (u) => broken && /gahelet\.bin/.test(u),
      ctx: { reducedMotion: "reduce", hasTouch: true, isMobile: true },
    },
  );
  await p.until(() => !document.querySelector("#err").hidden);
  ok("says it did not load", true);
  broken = false;
  await p.locator("#again").click();
  await p.until(() => !document.querySelector("#go").disabled);
  ok("retry works", await p.locator("#err").isHidden());
  await p.keyboard.press("ArrowRight");
  await p.waitForTimeout(400);
  ok("previous wraps round", (await p.locator("#nm").textContent()) === "דממה");
  await p.until(() => !document.querySelector("#go").disabled);
  await p.locator("#go").click();
  await p.until(() => document.body.dataset.state === "open");
  ok(
    "focus moves to start",
    await p.evaluate(() => document.activeElement.id === "start"),
  );
  await p.locator("#sw button").first().focus();
  await p.keyboard.press("ArrowLeft");
  ok(
    "arrows pick a colour, not a car",
    (await p.locator("#pn").textContent()) === "יין" &&
      (await p.locator("#nm").textContent()) === "דממה",
  );
  const over = await p.evaluate(() =>
    [...document.querySelectorAll("button")]
      .filter(
        (b) =>
          b.offsetParent &&
          (b.getBoundingClientRect().right > innerWidth + 1 ||
            b.getBoundingClientRect().left < -1),
      )
      .map((b) => b.id),
  );
  ok("nothing off the screen " + over, !over.length);
  await p.screenshot({ path: "img/small.png" });
  await p.locator("#cr").click();
  await p.screenshot({ path: "img/credits.png" });
  await p.keyboard.press("Escape");
  await p.keyboard.press("ArrowLeft");
  await p.keyboard.press("ArrowRight");
  await p.waitForTimeout(800);
  ok("back to a covered car", (await st(p)) === "covered");
  await p.end();
};
Promise.all([A(), B()]).catch((e) => {
  console.log("FAIL", e.message);
  process.exit(1);
});
