// Measures the forearm in a small copy of the picture: cuts across it just behind the wrist and finds both edges of the skin.
const cl = (v, a, b) => Math.min(b, Math.max(a, v)),
  med = (l) => [...l].sort((a, b) => a - b)[l.length >> 1];
const AT = 0.028,
  CUTS = [0.012, 0.02, 0.028, 0.036, 0.044, 0.052],
  NORM = 0.029; // metres behind the wrist point; where the watch sits; half of an average wrist

export function armScan() {
  let skin = null,
    last = null,
    n = 0;
  /** Colour without brightness, so a shaded side of the arm still counts as skin. */
  const tone = (d, i) => {
    const s = d[i] + d[i + 1] + d[i + 2] + 24;
    return [(d[i] + 8) / s, (d[i + 1] + 8) / s, s / 789];
  };
  function learn({ data: d, width: w, height: h }, pts, rate) {
    const T = [];
    for (const [x, y] of pts)
      if (x >= 1 && y >= 1 && x < w - 1 && y < h - 1)
        T.push(tone(d, ((y | 0) * w + (x | 0)) * 4));
    if (T.length < 6) return;
    const m = [0, 1, 2].map((k) => med(T.map((t) => t[k]))),
      v = [0, 1, 2].map((k) => med(T.map((t) => Math.abs(t[k] - m[k]))) * 1.5);
    if (!skin) skin = { m, v };
    else
      for (let k = 0; k < 3; k++) {
        skin.m[k] += (m[k] - skin.m[k]) * rate;
        skin.v[k] += (v[k] - skin.v[k]) * rate;
      }
  }
  const like = (t) => {
    const a = (t[0] - skin.m[0]) / Math.max(0.016, skin.v[0]),
      b = (t[1] - skin.m[1]) / Math.max(0.012, skin.v[1]),
      c = (t[2] - skin.m[2]) / Math.max(0.2, skin.v[2] * 2.2);
    return Math.exp(-(a * a + b * b + c * c * 0.6) / 7);
  };

  function measure(img, hand, good, dt) {
    const { data: d, width: w, height: h } = img,
      m = hand.ppm,
      P = (i) => [hand.lm[i].x * w, hand.lm[i].y * h];
    if (good) {
      const A = P(0),
        B = P(5),
        C = P(17),
        pts = [];
      for (let i = 1; i < 6; i++)
        for (let j = 1; j < 6; j++) {
          const s = 0.12 + i * 0.1,
            t = 0.15 + j * 0.115;
          pts.push([
            A[0] + (B[0] + (C[0] - B[0]) * t - A[0]) * s,
            A[1] + (B[1] + (C[1] - B[1]) * t - A[1]) * s,
          ]);
        }
      learn(img, pts, skin ? 0.08 : 1);
    }
    // start from the hand (or, when it left the picture, from the last measure)
    const u0 = last && last.age < 0.5 ? last.u : { x: hand.u.x, y: hand.u.y },
      bend = good ? u0.x * hand.u.x + u0.y * hand.u.y : 1,
      u = bend > 0.45 ? u0 : { x: hand.u.x, y: hand.u.y },
      nx = -u.y,
      ny = u.x,
      r0 = last ? last.half : NORM * m,
      back = good
        ? (z) => [hand.x - u.x * z * m, hand.y - u.y * z * m]
        : (z) => [last.x - u.x * (z - AT) * m, last.y - u.y * (z - AT) * m];
    const S = [];
    let off = 0,
      lum = [];
    if (skin)
      for (const z of CUTS) {
        const [cx0, cy0] = back(z),
          cx = cx0 + nx * off,
          cy = cy0 + ny * off,
          R = Math.ceil(0.058 * m),
          row = [],
          rgb = [];
        let inside = 0;
        for (let r = -R; r <= R; r++) {
          let s = 0,
            n = 0,
            L = 0,
            q = [0, 0, 0];
          for (let e = -1; e <= 1; e++) {
            const x = (cx + nx * r + u.x * e * 1.5) | 0,
              y = (cy + ny * r + u.y * e * 1.5) | 0;
            if (x < 0 || y < 0 || x >= w || y >= h) continue;
            const i = (y * w + x) * 4,
              t = tone(d, i);
            s += like(t);
            L += t[2];
            q[0] += d[i];
            q[1] += d[i + 1];
            q[2] += d[i + 2];
            n++;
          }
          row.push(n ? s / n : -1);
          rgb.push(n ? [q[0] / n, q[1] / n, q[2] / n, L / n] : null);
          inside += n ? 1 : 0;
        }
        if (inside < row.length * 0.55) continue;
        const sum = [0];
        row.forEach((v) => sum.push(sum[sum.length - 1] + Math.max(0, v)));
        const avg = (a, b) =>
            (sum[cl(b + R + 1, 0, row.length)] -
              sum[cl(a + R, 0, row.length)]) /
            Math.max(1, b - a + 1),
          win = Math.max(3, Math.round(0.007 * m));
        const side = (k) => {
          let best = -9,
            at = null;
          for (let r = Math.round(0.013 * m); r <= R - 2; r++) {
            if (row[k * r + R] < 0) break;
            const o = k > 0 ? avg(r + 1, r + win) : avg(-r - win, -r - 1),
              i = k > 0 ? avg(r - win, r) : avg(-r, -r + win),
              all = k > 0 ? avg(0, r) : avg(-r, 0),
              p = rgb[k * cl(r + 2, 0, R) + R],
              q = rgb[k * (r - 2) + R],
              g =
                p && q
                  ? Math.min(
                      1,
                      (Math.abs(p[0] - q[0]) +
                        Math.abs(p[1] - q[1]) +
                        Math.abs(p[2] - q[2])) /
                        160,
                    )
                  : 0,
              v =
                i -
                o +
                all * 0.7 +
                g * 0.55 -
                ((r - r0) / (0.02 * m)) ** 2 * 0.16;
            if (v > best) {
              best = v;
              at = r;
            }
          }
          return at === null ? null : { r: at, v: best };
        };
        const a = side(-1),
          b = side(1);
        if (!a || !b || a.v < 0.75 || b.v < 0.75) continue;
        const c = (b.r - a.r) / 2,
          hw = (a.r + b.r) / 2;
        if (hw < 0.017 * m || hw > 0.05 * m) continue;
        off += c;
        S.push({ z, x: cx + nx * c, y: cy + ny * c, hw, v: a.v + b.v });
        const g = (f) => rgb[Math.round(c + f * hw) + R];
        if (g(-0.6) && g(0.6) && g(0)) lum.push([g(-0.6), g(0.6), g(0)]);
      }
    n = S.length;
    const ok = n >= 3;
    let out;
    if (ok) {
      // a straight line through the middles of the cuts; medians, because one cut can catch a table edge
      const G = S.filter(
          (q) => Math.abs(q.hw / med(S.map((p) => p.hw)) - 1) < 0.2,
        ),
        L = G.length >= 3 ? G : S,
        sx = [],
        sy = [];
      for (let i = 0; i < L.length; i++)
        for (let j = i + 1; j < L.length; j++)
          if (L[j].z - L[i].z > 0.012) {
            sx.push((L[j].x - L[i].x) / (L[j].z - L[i].z));
            sy.push((L[j].y - L[i].y) / (L[j].z - L[i].z));
          }
      const gx = sx.length ? med(sx) : -u.x * m,
        gy = sy.length ? med(sy) : -u.y * m,
        hx = hand.u.x,
        hy = hand.u.y,
        pull = good ? 0.35 + (6 - L.length) * 0.25 : 0,
        D = Math.hypot(gx, gy) || 1;
      let vx = -gx / D + hx * pull,
        vy = -gy / D + hy * pull;
      const q = Math.hypot(vx, vy) || 1;
      vx /= q;
      vy /= q;
      n = L.length; // the hand has a say too: a wrist bends only so far
      const near = [...L]
        .sort((p, q) => Math.abs(p.z - AT) - Math.abs(q.z - AT))
        .slice(0, 3);
      out = {
        x: med(L.map((q) => q.x - vx * (AT - q.z) * m)),
        y: med(L.map((q) => q.y - vy * (AT - q.z) * m)),
        u: { x: vx, y: vy },
        half: med(near.map((q) => q.hw)),
      };
    } else {
      const [x, y] = back(AT);
      out = { x, y, u, half: last ? last.half : NORM * m };
    }
    if (last && last.age < 0.5) {
      const k = 1 - Math.exp(-dt * (ok ? 14 : 4)),
        x = last.u.x + (out.u.x - last.u.x) * k,
        y = last.u.y + (out.u.y - last.u.y) * k,
        L = Math.hypot(x, y) || 1;
      out.u = { x: x / L, y: y / L };
      out.half = last.half + (out.half - last.half) * (1 - Math.exp(-dt * 6));
    }
    last = { ...out, age: ok ? 0 : (last?.age ?? 0) + dt };
    let light = null;
    if (lum.length) {
      const c = (k, i) => med(lum.map((l) => l[k][i])),
        A = c(0, 3),
        B = c(1, 3),
        M = [0, 1, 2].map((i) => c(2, i)),
        t = (M[0] + M[1] + M[2]) / 3 || 1;
      light = {
        mean: (A + B + c(2, 3)) / 3,
        diff: (B - A) / Math.max(0.1, A + B),
        rgb: [
          cl(M[0] / t / 1.28, 0.85, 1.12),
          cl(M[1] / t / 0.95, 0.85, 1.12),
          cl(M[2] / t / 0.77, 0.85, 1.12),
        ],
      };
    }
    return { ...out, ok, cuts: S, light };
  }
  return {
    measure,
    reset: () => {
      skin = last = null;
    },
    get last() {
      return last;
    },
    get cuts() {
      return n;
    },
  };
}
