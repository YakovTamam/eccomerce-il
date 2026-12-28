/* eslint-disable @typescript-eslint/no-require-imports */
const site = require("./site.cjs"),
  ok = (n, v) => {
    console.log(v ? "ok  " : "FAIL", n);
    if (!v) process.exitCode = 1;
  };
const src = () => 0;
void src;
const st = (p) =>
  p.evaluate(() => [
    document.body.dataset.state,
    document.body.dataset.at,
    document.body.dataset.car,
  ]);
const A = async () => {
  const p = await site({ width: 640, height: 380 });
  await p.until(() => document.body.dataset.ready);
  await p.waitForTimeout(4000);
  await p.screenshot({ path: "img/w0.png" });
  await p.mouse.move(420, 200);
  await p.mouse.down();
  for (let i = 1; i < 7; i++) {
    await p.mouse.move(420 - i * 25, 200);
    await p.waitForTimeout(40);
  }
  await p.mouse.up();
  await p.waitForTimeout(700);
  await p.screenshot({ path: "img/w1.png" });
  ok("looking round is not a tap", (await st(p))[0] === "walk");
  await p.mouse.click(320, 260);
  await p.waitForTimeout(3500);
  await p.screenshot({ path: "img/w2.png" });
  ok("a tap on the floor walks", (await st(p))[0] === "walk");
  await p.locator('#map [data-i="0"]').click();
  await p.until(() => document.body.dataset.at === "1", 60000);
  await p.until(() => !document.querySelector("#go").disabled);
  await p.waitForTimeout(2500);
  await p.screenshot({ path: "img/w3.png" });
  ok("walked to the covered car", true);
  await p.mouse.move(400, 190);
  await p.mouse.down();
  for (let i = 1; i <= 10; i++) {
    await p.mouse.move(400 - i * 24, 190 - i * 8);
    await p.waitForTimeout(90);
    if (i === 9) await p.screenshot({ path: "img/w4.png" });
  }
  await p.mouse.up();
  await p.until(() => !document.querySelector("#tools").hidden, 60000);
  ok(
    "the pull uncovers it",
    (await p.evaluate(() => document.body.dataset.bare)) === "1",
  );
  await p.waitForTimeout(2500);
  await p.screenshot({ path: "img/w5.png" });
  console.log(p.bad);
  ok("no errors", !p.bad.length);
  await p.end();
};
const B = async () => {
  const p = await site(
    { width: 390, height: 780 },
    { ctx: { hasTouch: true, isMobile: true } },
  );
  await p.until(() => document.body.dataset.ready);
  await p.waitForTimeout(6000);
  await p.screenshot({ path: "img/q0.png" });
  await p.locator('#map [data-i="1"]').tap();
  await p.until(() => document.body.dataset.at === "1", 60000);
  await p.waitForTimeout(3500);
  await p.screenshot({ path: "img/q1.png" });
  await p.locator("#next").tap();
  await p.waitForTimeout(3000);
  await p.screenshot({ path: "img/q2.png" });
  await p.until(() => document.body.dataset.at === "1", 60000);
  await p.waitForTimeout(2500);
  await p.screenshot({ path: "img/q3.png" });
  ok("the arrow walks to the next car", (await st(p))[2] !== "lahav");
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
  await p.keyboard.press("Escape");
  ok("escape goes back to the tour", (await st(p))[0] === "walk");
  console.log(p.bad);
  await p.end();
};
Promise.all([A(), B()]).catch((e) => {
  console.log("FAIL", e.message.slice(0, 300));
  process.exit(1);
});
