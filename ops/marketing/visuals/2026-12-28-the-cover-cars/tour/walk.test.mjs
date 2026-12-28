import { floorPlan, HX, ZB, ZF } from "./walk.mjs";
const P = [
    [0, -8.6, -0.75],
    [6.7, 1.7, -2.54],
    [-6.7, 1.7, -0.6],
    [-6.9, -5.4, -0.6],
  ],
  { things, free, reach, walk } = floorPlan(P, 3.05);
let runs = 0,
  bad = 0,
  worst = 0;
const go = (from, to, skip, name) => {
  const me = { ...from, vx: 0, vz: 0 };
  let t = 0,
    inside = 0;
  for (; t < 14; t += 1 / 60) {
    const g = walk(me, to, 1 / 60, false);
    things.forEach(([x, z, r], i) => {
      if (Math.hypot(me.x - x, me.z - z) < (i === skip ? 2.4 : r - 0.06))
        inside++;
    });
    if (g < 0.2) break;
  }
  runs++;
  worst = Math.max(worst, t);
  if (t >= 14 || inside) {
    bad++;
    if (bad < 12)
      console.log(
        "bad",
        name,
        t >= 14
          ? "stuck at " + me.x.toFixed(1) + "," + me.z.toFixed(1)
          : "too close " + inside,
        "to",
        to.x.toFixed(1),
        to.z.toFixed(1),
      );
  }
  return me;
};
for (const want of [7.4, 5.7])
  for (let i = 0; i < 4; i++)
    for (let a = 0; a < 6.28; a += 0.35) {
      const r = reach(i, a, want),
        to = { x: P[i][0] + Math.sin(a) * r, z: P[i][1] + Math.cos(a) * r };
      for (let x = -HX + 1; x < HX; x += 4.8)
        for (let z = ZB + 1; z < ZF; z += 4.8)
          go(
            free({ x, z }),
            to,
            i,
            `car ${i} from ${x.toFixed(1)},${z.toFixed(1)}`,
          );
    }
for (let k = 0; k < 9000; k++) {
  const q = () =>
    free({
      x: (Math.random() * 2 - 1) * HX,
      z: ZB + Math.random() * (ZF - ZB),
    });
  go(q(), q(), -1, "floor");
}
console.log({ runs, bad, worst: +worst.toFixed(1) });
process.exitCode = bad ? 1 : 0;
