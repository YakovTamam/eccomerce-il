/* eslint-disable @typescript-eslint/no-require-imports */
// The whole order, by mouse, by keyboard, by touch, from the list, and without WebGL. node e2e.cjs <case>
const { chromium } = require("playwright"),
  C = process.argv[2];
let bad = 0;
const ok = (n, v, x = "") => {
  if (!v) bad++;
  console.log(v ? "ok  " : "FAIL", C, n, x);
};
(async () => {
  const b = await chromium.launch({
    args:
      C === "nogl"
        ? ["--disable-gpu", "--disable-3d-apis"]
        : [
            "--use-gl=angle",
            "--use-angle=swiftshader",
            "--enable-unsafe-swiftshader",
          ],
  });
  const S = {
      mouse: [1280, 720],
      keys: [1280, 720],
      phone: [390, 844],
      tablet: [820, 1180],
      land: [844, 390],
      calm: [1000, 640],
      nogl: [1000, 700],
      zones: [1280, 720],
      zonesm: [390, 844],
      views: [1280, 720],
      viewsm: [390, 844],
      viewsl: [844, 390],
    }[C],
    touch = ["phone", "tablet", "land", "zonesm", "viewsm", "viewsl"].includes(
      C,
    );
  const c = await b.newContext({
      viewport: { width: S[0], height: S[1] },
      hasTouch: touch,
      isMobile: touch,
      reducedMotion: C === "calm" ? "reduce" : "no-preference",
    }),
    p = await c.newPage();
  p.setDefaultTimeout(15000);
  const errs = [],
    net = [];
  p.on("pageerror", (e) => errs.push(e.message));
  p.on("request", (r) => /^http/.test(r.url()) && net.push(r.url()));
  // the page's own clock is driven by the test, so slow software drawing does not matter
  await p.addInitScript(() => {
    window.__dpr = 0.5;
    window.__stop = 1;
    window.__n = 0;
    window.__t = 0;
    window.__run = (ms) => {
      const H = __hall;
      if (H.nogl) return;
      window.__norender = true;
      for (let i = 0; i < ms / 40; i++) {
        __n += 40;
        window.__t = __n;
        H.frame(__n);
      }
      window.__norender = false;
      __n += 40;
      H.frame(__n);
    };
  });
  await p.goto("file://" + __dirname + "/dist/index.html");
  await p.waitForFunction(() => window.__hall);
  const run = (ms) =>
      p.evaluate(
        (m) => document.body.classList.contains("nogl") || __run(m),
        ms,
      ),
    mode = () => p.evaluate(() => __hall.mode),
    n = () => p.evaluate(() => __hall.picked.length),
    shot = (k) => p.screenshot({ path: `img/${C}-${k}.png` });
  const spot = (kind, no) =>
    p.evaluate(
      ([kind, no]) => {
        const H = __hall,
          B = H.blocks.find((q) => q.no === no);
        return H.where2d(
          kind === "b"
            ? { x: B.c.x, y: B.c.y + 0.6, z: B.c.z }
            : {
                x: B.freeL[no % B.freeL.length].x,
                y: B.freeL[no % B.freeL.length].y + 0.6,
                z: B.freeL[no % B.freeL.length].z,
              },
        );
      },
      [kind, no],
    );
  const press = async (q) =>
    touch ? p.touchscreen.tap(q[0], q[1]) : p.mouse.click(q[0], q[1]);
  await run(9000);
  ok("opens on the hall", (await mode()) === "home");
  if (C === "nogl") {
    ok("list opens by itself", await p.locator("#list").isVisible());
    await p.locator("#ls button").first().click();
    await p.locator("#lg").click();
    ok("order from the list", (await p.locator("#rows li").count()) === 1);
    await p.click("#pay");
    ok("ticket", (await p.locator(".tk").count()) === 1);
    await shot("ticket");
  } else if (C.startsWith("views")) {
    const st = () =>
      p.evaluate(() => {
        const H = __hall,
          on = (q) =>
            [...document.querySelectorAll(q + " [aria-pressed=true]")]
              .map((b) => b.dataset.view || b.dataset.angle)
              .join();
        return {
          z: H.cur?.tier.id,
          id: H.cur?.id,
          view: on("#views"),
          angle: on("#angle"),
          n: +document.querySelector("#free b")?.textContent,
          free: H.cur?.free,
          busy: H.busy,
          fit: [
            ...document.querySelectorAll(
              "#views button,#angle button,#back,#take,#go,#next",
            ),
          ]
            .filter((q) => q.offsetParent)
            .every((q) => {
              const r = q.getBoundingClientRect();
              return (
                r.left >= 0 &&
                r.right <= innerWidth &&
                r.bottom <= innerHeight &&
                r.height >= 44 &&
                q.contains(
                  document.elementFromPoint(
                    r.x + r.width / 2,
                    r.y + r.height / 2,
                  ),
                )
              );
            }),
        };
      });
    await p.click("#tour");
    await run(2500);
    const seen = [];
    for (const z of ["g", "v", "r", "l", "u", "u"]) {
      if (z !== "g") {
        await p.click(`#views [data-view=${z}]`);
        if (z === "l") {
          await run(500);
          await p.click("#views [data-view=l]");
        }
        await run(2300);
      }
      let s = await st();
      ok(
        z + " places first",
        (await mode()) === "block" &&
          s.z === z &&
          s.view === z &&
          s.angle === "seats" &&
          s.n === s.free &&
          s.n > 5 &&
          !s.busy &&
          s.fit,
        JSON.stringify(s),
      );
      ok(z + " new area", !seen.includes(s.id));
      seen.push(s.id);
      await shot(z + "1");
      await p.click("#angle [data-angle=show]");
      await run(2800);
      s = await st();
      ok(
        z + " then the show",
        (await mode()) === "seat" && s.angle === "show" && !s.busy && s.fit,
        JSON.stringify(s),
      );
      ok(
        z + " price",
        await p.evaluate(
          () =>
            +document
              .querySelector("#sum")
              .textContent.replace(/[^\d]/g, "") ===
            __hall.seat.b.price(__hall.seat.r) / 100,
        ),
      );
      await shot(z + "2");
      if (z === "v") {
        await p.click("#angle [data-angle=seats]");
        await run(2200);
        ok(
          "back to the places",
          (await mode()) === "block" && (await st()).id === seen.at(-1),
        );
      }
    }
    ok("nothing picked yet", (await n()) === 0);
    await p.click("#take");
    ok(
      "picked",
      (await n()) === 1 &&
        (await p.locator("#go").isVisible()) &&
        !(await p.locator("#take").isVisible()),
    );
    await shot("taken");
    await p.click("#views [data-view=g]");
    await run(2300);
    const w = await p.evaluate(() => {
      const H = __hall;
      for (const s of H.cur.freeL) {
        const a = H.where2d({ x: s.x, y: s.y + 1.3, z: s.z });
        if (document.elementFromPoint(...a)?.tagName === "CANVAS") return a;
      }
    });
    await press(w);
    await run(2800);
    ok("two areas", (await n()) === 2 && (await mode()) === "seat");
    ok("both fit", (await st()).fit);
    await p.click("#go");
    await p.click("#pay");
    ok("tickets", (await p.locator(".tk").count()) === 2);
    ok("pictures", (await p.locator(".tk img").count()) === 2);
    await p.click("#again");
    await run(2500);
    ok("home again", (await mode()) === "home" && (await n()) === 0);
    await p.focus("#tour");
    await p.keyboard.press("Enter");
    await run(2500);
    ok(
      "keyboard",
      await p.evaluate(() => document.activeElement.dataset.view === "g"),
    );
    await p.keyboard.press("Escape");
    await run(2500);
    ok("back to hall", (await mode()) === "home");
  } else if (C.startsWith("zones")) {
    await shot("home");
    for (const [z, name, sub] of [
      ["g", "גולדן רינג", "עמידה"],
      ["v", "VIP", "מקום"],
      ["r", "רחבה", "עמידה"],
      ["u", "גוש 2", "שורה"],
    ]) {
      const btn = p.locator(`#home [data-tier=${z}]`);
      await btn.click();
      ok(z + " filter on", (await btn.getAttribute("aria-pressed")) === "true");
      await run(900);
      if (z === "v") await shot("filter");
      const q = await p.evaluate((z) => {
        const H = __hall;
        for (const b of H.blocks)
          if (b.tier.id === z) {
            const a = H.where2d({ x: b.c.x, y: b.c.y + 0.6, z: b.c.z });
            if (
              a[0] > 20 &&
              a[0] < innerWidth - 20 &&
              document.elementFromPoint(...a)?.tagName === "CANVAS" &&
              H.at(...a) === b
            )
              return a;
          }
      }, z);
      ok(z + " area in reach", !!q);
      if (!q) continue;
      await press(q);
      await run(2500);
      ok(
        z + " opens",
        (await mode()) === "block" &&
          (await p.locator("#info").innerText()).includes(name),
        (await p.locator("#info").innerText()).replace(/\n/g, " "),
      );
      await shot(z + "-block");
      const w = await p.evaluate(() => {
        const H = __hall;
        for (const s of H.cur.freeL) {
          const a = H.where2d({
            x: s.x,
            y: s.y + (H.cur.tier.kind === "stand" ? 1.3 : 0.6),
            z: s.z,
          });
          if (
            a[0] > 30 &&
            a[0] < innerWidth - 30 &&
            a[1] > 110 &&
            a[1] < innerHeight - 170
          )
            return a;
        }
      });
      ok(z + " place in reach", !!w);
      await press(w);
      await run(4200);
      ok(
        z + " view",
        (await mode()) === "seat" &&
          (await p.locator("#info").innerText()).includes(sub),
      );
      await shot(z + "-seat");
      if (await p.locator("#next").isVisible()) {
        await p.click("#next");
        await run(1800);
        ok(z + " two", (await n()) === 2);
      }
      await p.click("#go");
      const t = await p.evaluate(() => [
        +document.querySelector("#tot").textContent.replace(/[^\d]/g, ""),
        __hall.picked.reduce((a, s) => a + s.b.price(s.r), 0) / 100,
      ]);
      ok(z + " total", t[0] === t[1], t.join());
      await p.click("#pay");
      const tk = (await p.locator(".tk").first().innerText()).replace(
        /\n+/g,
        " ",
      );
      ok(z + " ticket", tk.includes(z === "u" ? "כיסא" : name), tk);
      await shot(z + "-ticket");
      await p.click("#again");
      await run(2500);
      await btn.click();
      if (z !== "u") {
        await p.click("#tolist");
        const v = await p.evaluate(
          (z) => String(__hall.blocks.find((b) => b.tier.id === z).id),
          z,
        );
        await p.locator("#lb").selectOption(v);
        await p.locator("#ls button").first().click();
        ok(z + " from the list", (await n()) === 1);
        await p.locator("#ls button").first().click();
        ok(z + " list undo", (await n()) === 0);
        await p.keyboard.press("Escape");
      }
    }
    for (const z of ["g", "v", "r"]) {
      await p.locator(`#home [data-tier=${z}]`).click();
      await p.locator("#find button").click();
      await run(4500);
      ok(
        z + " two together",
        await p.evaluate(
          (z) =>
            __hall.picked.length === 2 &&
            __hall.picked.every((s) => s.free && s.b.tier.id === z),
          z,
        ),
      );
      await p.keyboard.press("Escape");
      await run(2000);
      await p.keyboard.press("Escape");
      await run(2000);
      await p.locator(`#home [data-tier=${z}]`).click();
      await p.evaluate(() => __hall.clear());
    }
  } else {
    ok(
      "no side scroll",
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await shot("home");
    const far = await p.evaluate(() => {
      const H = __hall;
      return H.blocks
        .filter((q) => q.tier.id === "l")
        .map((q) => [q.no, H.where2d({ x: q.c.x, y: q.c.y + 0.6, z: q.c.z })])
        .filter(
          ([, a]) =>
            a[0] > 60 &&
            a[0] < innerWidth - 60 &&
            a[1] > 120 &&
            a[1] < innerHeight * 0.5,
        )
        .map((q) => q[0])[1];
    });
    if (C === "keys") {
      await p.focus("#hall");
      await p.keyboard.press("ArrowRight");
      await p.keyboard.press("ArrowRight");
      await run(400);
      ok(
        "label by keyboard",
        (await p.locator("#label.on").count()) === 1,
        await p
          .locator("#label")
          .innerText()
          .then((t) => t.replace(/\n/g, " ")),
      );
      await p.keyboard.press("Enter");
    } else {
      const q = await spot("b", far);
      if (!touch) {
        await p.mouse.move(q[0], q[1]);
        await run(500);
        ok(
          "hover label",
          (await p.locator("#label.on").count()) === 1,
          (await p.locator("#label").innerText()).replace(/\n/g, " "),
        );
        await shot("hover");
      }
      await press(q);
    }
    await run(2500);
    ok("in the block", (await mode()) === "block");
    const no = await p.evaluate(
      () => +document.querySelector("#info b").textContent.replace(/\D/g, ""),
    );
    if (C === "keys") {
      await p.keyboard.press("ArrowRight");
      await p.keyboard.press("ArrowUp");
      await run(200);
      await p.keyboard.press("Enter");
    } else {
      const q = await p.evaluate((no) => {
        const H = __hall,
          B = H.blocks.find((q) => q.no === no);
        for (const s of B.freeL) {
          const a = H.where2d({ x: s.x, y: s.y + 0.6, z: s.z });
          if (
            a[0] > 30 &&
            a[0] < innerWidth - 30 &&
            a[1] > 110 &&
            a[1] < innerHeight - 100 &&
            document.elementFromPoint(...a)?.tagName === "CANVAS"
          )
            return a;
        }
      }, no);
      if (!touch) {
        await p.mouse.move(q[0], q[1]);
        await run(300);
        ok("seat label", (await p.locator("#label.on").count()) === 1);
      }
      await shot("block");
      await press(q);
    }
    await run(4000);
    ok("at the seat", (await mode()) === "seat");
    ok("one picked", (await n()) === 1);
    await run(1500);
    await shot("seat");
    const y0 = await p.evaluate(() => __hall.yaw);
    if (C === "keys") await p.keyboard.press("ArrowLeft");
    else if (!touch) {
      await p.mouse.move(600, 300);
      await p.mouse.down();
      await p.mouse.move(760, 320, { steps: 4 });
      await p.mouse.up();
    }
    if (!touch) ok("look around", (await p.evaluate(() => __hall.yaw)) !== y0);
    if (await p.locator("#next").isVisible()) {
      await p.click("#next");
      await run(2000);
      ok("seat next to it", (await n()) === 2);
    }
    await p.keyboard.press("Escape");
    await run(2500);
    ok("back to block", (await mode()) === "block");
    await p.click("#back");
    await run(2500);
    ok("back to hall", (await mode()) === "home");
    await p.locator("#n").selectOption("3");
    await p.locator("#find button").click();
    await run(4500);
    ok("three together", (await n()) === 3);
    ok(
      "in one row",
      await p.evaluate(() => {
        const q = __hall.picked;
        return (
          q.every((s) => s.r === q[0].r && s.b === q[0].b && s.free) &&
          q[2].c - q[0].c === 2
        );
      }),
    );
    await p.click("#go");
    await shot("order");
    const sum = await p.evaluate(() => ({
      t: document.querySelector("#tot").textContent,
      v: __hall.picked.reduce((a, s) => a + s.b.price(s.r), 0) / 100,
    }));
    ok(
      "total is right",
      +sum.t.replace(/[^\d]/g, "") === sum.v,
      JSON.stringify(sum),
    );
    await p.locator("#rows button").first().click();
    ok("remove one", (await n()) === 2);
    await p.click("#pay");
    ok("two tickets", (await p.locator(".tk").count()) === 2);
    ok("picture on ticket", (await p.locator(".tk img").count()) === 2);
    ok(
      "marked as demo",
      (await p.locator(".st").first().innerText()).includes("הדגמה"),
    );
    await shot("ticket");
    await p.click("#again");
    await run(2500);
    ok("fresh start", (await n()) === 0 && (await mode()) === "home");
    await p.click("#tolist");
    await p.locator("#lb").selectOption({ index: 12 });
    await p.locator("#ls button").first().click();
    await shot("list");
    await p.click("#lv");
    await run(4500);
    ok("list to seat view", (await mode()) === "seat" && (await n()) === 1);
    const small = await p.evaluate(() =>
      [...document.querySelectorAll("button,select")]
        .filter((e) => e.offsetParent && e.getBoundingClientRect().height < 32)
        .map((e) => e.textContent.slice(0, 20)),
    );
    ok("touch sizes", !small.length, small.join());
  }
  ok("no form asks for details", (await p.locator("input").count()) === 0);
  ok("no errors", !errs.length, errs.join(" | "));
  ok("no outside requests", !net.length);
  await b.close();
  console.log(C, bad ? bad + " BAD" : "ALL OK");
  process.exit(bad ? 1 : 0);
})().catch((e) => {
  console.log("CRASH", C, e.message.slice(0, 400));
  process.exit(1);
});
