/* eslint-disable @typescript-eslint/no-require-imports */
const { chromium } = require("playwright");
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1080, height: 2280 } });
  await p.goto("file://" + process.cwd() + "/chat2.html");
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(300);
  const st = async (n, on, sc, pay) => {
    await p.evaluate(
      ([on, sc, pay]) => {
        for (const i of ["t", "a", "y", "o", "pay"]) {
          const e = document.getElementById(i);
          e.style.display = on.includes(i) ? "" : "none";
        }
        document.querySelector(".w").style.transform = `translateY(${-sc}px)`;
        const q = document.getElementById("pay");
        q.textContent = pay ? "שולם ✓" : "לתשלום";
        q.style.background = pay ? "#8fd6a8" : "";
      },
      [on, sc, pay],
    );
    await p.screenshot({ path: n + ".png" });
  };
  await st("c1", ["t"], 0);
  await st("c2", ["a"], 0);
  await st("c3", ["a", "y"], 200);
  await st("c4", ["a", "y", "o"], 760);
  await st("c5", ["a", "y", "o", "pay"], 760);
  await st("c6", ["a", "y", "o", "pay"], 760, 1);
  await b.close();
})();
