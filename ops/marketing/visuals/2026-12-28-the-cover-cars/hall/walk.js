// Where one can stand and walk in the hall. No drawing here, so it can be tested on its own.
export const HX = 13,
  ZB = -14,
  ZF = 36.5,
  LOUNGE = [8.2, -8.6];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export function floorPlan(PLACES, KEEP) {
  const inRoom = (p, m = 0.55) => {
      p.x = clamp(p.x, -HX + m, HX - m);
      p.z = clamp(p.z, ZB + m, ZF - m);
      return p;
    },
    things = [
      ...PLACES.map(([x, z]) => [x, z, KEEP]),
      [LOUNGE[0] + 0.4, LOUNGE[1], 2.75],
      [-4.9, -14.2, 1.75],
      [4.9, -14.2, 1.75],
      [13.2, -4.2, 1.75],
    ];
  const free = (p, skip = -1) => {
    for (let k = 0; k < 3; k++) {
      things.forEach(([x, z, r], i) => {
        if (i === skip) return;
        const dx = p.x - x,
          dz = p.z - z,
          d = Math.hypot(dx, dz) || 0.001;
        if (d < r) {
          p.x = x + (dx / d) * r;
          p.z = z + (dz / d) * r;
        }
      });
      inRoom(p);
    }
    return p;
  };

  // how far back one may stand from a car in a given direction: not through a wall, not inside another car
  function reach(i, a, want) {
    const [x, z] = PLACES[i];
    let r = 3.2;
    for (; r < want; r += 0.15) {
      const u = x + Math.sin(a) * (r + 0.15),
        v = z + Math.cos(a) * (r + 0.15);
      if (Math.abs(u) > HX - 0.45 || v < ZB + 0.45 || v > ZF - 0.45) break;
      if (
        things.some(
          ([p, q, R], k) => k !== i && Math.hypot(u - p, v - q) < R + 0.05,
        )
      )
        break;
    }
    return r;
  }
  // The way round the cars: a grid search, then the corners pulled tight.
  const S = 0.4,
    GX = Math.floor((2 * HX - 1.2) / S) + 1,
    GZ = Math.floor((ZF - ZB - 1.2) / S) + 1,
    at = (i) => ({
      x: -HX + 0.6 + (i % GX) * S,
      z: ZB + 0.6 + ((i / GX) | 0) * S,
    }),
    open = Array.from({ length: GX * GZ }, (_, i) => {
      const p = at(i);
      return !things.some(
        ([x, z, r]) => Math.hypot(p.x - x, p.z - z) < r + 0.1,
      );
    });
  const clear = (a, b) => {
    const dx = b.x - a.x,
      dz = b.z - a.z,
      L = dx * dx + dz * dz || 1e-6;
    return !things.some(([x, z, r]) => {
      const t = clamp(((x - a.x) * dx + (z - a.z) * dz) / L, 0, 1),
        near = Math.hypot(a.x + dx * t - x, a.z + dz * t - z),
        ends = Math.min(
          Math.hypot(a.x - x, a.z - z),
          Math.hypot(b.x - x, b.z - z),
        );
      return near < Math.min(r + 0.02, ends - 0.001);
    });
  };
  const cell = (p, see) => {
    let best = -1,
      bd = 1e9;
    for (let i = 0; i < open.length; i++)
      if (open[i]) {
        const q = at(i),
          d = Math.hypot(q.x - p.x, q.z - p.z);
        if (d < bd && (d > 1.2 || !see || clear(p, q))) {
          bd = d;
          best = i;
        }
      }
    return best;
  };
  function route(a, b) {
    if (clear(a, b)) return [b];
    const from = cell(b, true),
      to = cell(a, true),
      cost = new Float32Array(open.length).fill(1e9),
      prev = new Int32Array(open.length).fill(-1),
      done = new Uint8Array(open.length),
      heap = [[0, from]];
    cost[from] = 0;
    while (heap.length) {
      let k = 0;
      for (let i = 1; i < heap.length; i++) if (heap[i][0] < heap[k][0]) k = i;
      const [c, i] = heap[k];
      heap[k] = heap[heap.length - 1];
      heap.pop();
      if (done[i]) continue;
      done[i] = 1;
      if (i === to) break;
      const u = i % GX,
        v = (i / GX) | 0;
      for (let q = -1; q <= 1; q++)
        for (let p = -1; p <= 1; p++) {
          const m = u + p,
            n = v + q,
            j = n * GX + m;
          if (
            (!p && !q) ||
            m < 0 ||
            n < 0 ||
            m >= GX ||
            n >= GZ ||
            !open[j] ||
            done[j]
          )
            continue;
          const w = c + (p && q ? 1.414 : 1);
          if (w < cost[j]) {
            cost[j] = w;
            prev[j] = i;
            heap.push([w, j]);
          }
        }
    }
    const all = [a];
    for (let i = to; i >= 0; i = prev[i]) all.push(at(i));
    all.push(b);
    const way = [];
    for (let i = 0; i < all.length - 1;) {
      let k = all.length - 1;
      while (k > i + 1 && !clear(all[i], all[k])) k--;
      way.push(all[k]);
      i = k;
    }
    return way;
  }
  function walk(me, to, dt, calm) {
    const gap = Math.hypot(to.x - me.x, to.z - me.z);
    if (calm) {
      me.x = to.x;
      me.z = to.z;
      return 0;
    }
    if (!me.way || Math.hypot(me.to.x - to.x, me.to.z - to.z) > 0.05) {
      me.way = route(me, to);
      me.to = { x: to.x, z: to.z };
    }
    const w = me.way;
    while (
      w.length > 1 &&
      (Math.hypot(w[0].x - me.x, w[0].z - me.z) < 0.25 || clear(me, w[1]))
    )
      w.shift();
    const g = Math.hypot(w[0].x - me.x, w[0].z - me.z) || 1e-6;
    let left = g;
    for (let i = 1; i < w.length; i++)
      left += Math.hypot(w[i].x - w[i - 1].x, w[i].z - w[i - 1].z);
    const v = Math.min(4.3, left * 2.6 + 0.15, g / dt),
      k = 1 - Math.exp(-7 * dt);
    me.vx += (((w[0].x - me.x) / g) * v - me.vx) * k;
    me.vz += (((w[0].z - me.z) / g) * v - me.vz) * k;
    me.x += me.vx * dt;
    me.z += me.vz * dt;
    free(me);
    return gap;
  }
  return { things, free, reach, walk, route };
}
