// A sheet of fabric: points joined by threads, falling on a solid given as a distance field.
export const NX = 118,
  NZ = 80,
  N = NX * NZ;
export const BOX = {
  x0: -3.12,
  y0: -0.06,
  z0: -1.62,
  c: 0.06,
  nx: 105,
  ny: 31,
  nz: 55,
  far: 0.24,
}; // the distance field: 6 cm cells
const GAP = 0.03,
  id = (i, j) => j * NX + i;

/** Reads the field and its slope; far away it answers "far". */
export function field(F) {
  const { x0, y0, z0, c, nx, ny, nz, far } = BOX,
    k = far / 127,
    sy = nx,
    sz = nx * ny,
    out = new Float32Array(4);
  return (x, y, z) => {
    const u = (x - x0) / c,
      v = (y - y0) / c,
      w = (z - z0) / c,
      i = Math.floor(u),
      j = Math.floor(v),
      l = Math.floor(w);
    if (i < 0 || j < 0 || l < 0 || i >= nx - 1 || j >= ny - 1 || l >= nz - 1) {
      out[0] = far;
      return out;
    }
    const a = u - i,
      b = v - j,
      d = w - l,
      o = l * sz + j * sy + i,
      f000 = F[o],
      f100 = F[o + 1],
      f010 = F[o + sy],
      f110 = F[o + sy + 1],
      f001 = F[o + sz],
      f101 = F[o + sz + 1],
      f011 = F[o + sz + sy],
      f111 = F[o + sz + sy + 1];
    const p00 = f000 + (f100 - f000) * a,
      p10 = f010 + (f110 - f010) * a,
      p01 = f001 + (f101 - f001) * a,
      p11 = f011 + (f111 - f011) * a,
      q0 = p00 + (p10 - p00) * b,
      q1 = p01 + (p11 - p01) * b;
    out[0] = (q0 + (q1 - q0) * d) * k;
    out[3] = q1 - q0;
    out[2] = (p10 - p00) * (1 - d) + (p11 - p01) * d;
    out[1] =
      ((f100 - f000) * (1 - b) + (f110 - f010) * b) * (1 - d) +
      ((f101 - f001) * (1 - b) + (f111 - f011) * b) * d;
    return out;
  };
}

export class Cloth {
  constructor(F, LX, LZ) {
    this.d = field(F);
    this.P = new Float32Array(N * 3);
    this.Q = new Float32Array(N * 3);
    this.rx = LX / (NX - 1);
    this.rz = LZ / (NZ - 1);
    this.LX = LX;
    this.LZ = LZ;
    this.grab = null;
    this.fr = 0.3;
    const A = [],
      L = [],
      S = [],
      link = (a, b, r, k) => {
        A.push(a * 3, b * 3);
        L.push(r);
        S.push(k);
      },
      dg = Math.hypot(this.rx, this.rz);
    for (let j = 0; j < NZ; j++)
      for (let i = 0; i < NX; i++) {
        if (i + 1 < NX) link(id(i, j), id(i + 1, j), this.rx, 0.5);
        if (j + 1 < NZ) link(id(i, j), id(i, j + 1), this.rz, 0.5);
        if (i + 1 < NX && j + 1 < NZ) {
          link(id(i, j), id(i + 1, j + 1), dg, 0.16);
          link(id(i + 1, j), id(i, j + 1), dg, 0.16);
        }
        if (i + 2 < NX) link(id(i, j), id(i + 2, j), this.rx * 2, -0.09);
        if (j + 2 < NZ) link(id(i, j), id(i, j + 2), this.rz * 2, -0.09);
      } // the long ones only resist folding
    this.A = new Uint32Array(A);
    this.L = new Float32Array(L);
    this.S = new Float32Array(S);
  }
  flat(y, seed = 1) {
    const { P } = this;
    for (let j = 0; j < NZ; j++)
      for (let i = 0; i < NX; i++) {
        const k = id(i, j) * 3,
          x = (i / (NX - 1) - 0.5) * this.LX,
          z = (j / (NZ - 1) - 0.5) * this.LZ;
        P[k] = x;
        P[k + 2] = z;
        P[k + 1] =
          y +
          0.05 * Math.sin(x * 2.3 + seed) * Math.cos(z * 2.9 + seed * 2) +
          0.03 * Math.sin(x * 5 - z * 4 + seed);
      }
    this.Q.set(P);
  }
  set(P) {
    this.P.set(P);
    this.Q.set(P);
    this.grab = null;
  }
  /** Takes hold of the fabric round a point; `to` is where the hand is, and moves. */
  take(p, r = 0.3) {
    const { P } = this,
      n = [];
    for (let i = 0; i < N; i++) {
      const k = i * 3,
        d = Math.hypot(P[k] - p[0], P[k + 1] - p[1], P[k + 2] - p[2]);
      if (d < r)
        n.push([
          k,
          P[k] - p[0],
          P[k + 1] - p[1],
          P[k + 2] - p[2],
          1 - (d / r) ** 2,
        ]);
    }
    this.grab = { n, to: [...p], at: [...p] };
    return n.length;
  }
  step(it = 6, dt = 1 / 120) {
    const { P, Q, A, L, S, d } = this,
      g = -9.8 * dt * dt,
      V = 0.09 * dt * 120;
    for (let k = 0; k < P.length; k += 3) {
      let vx = (P[k] - Q[k]) * 0.985,
        vy = (P[k + 1] - Q[k + 1]) * 0.985,
        vz = (P[k + 2] - Q[k + 2]) * 0.985;
      const s = Math.hypot(vx, vy, vz);
      if (s > V) {
        vx *= V / s;
        vy *= V / s;
        vz *= V / s;
      }
      Q[k] = P[k];
      Q[k + 1] = P[k + 1];
      Q[k + 2] = P[k + 2];
      P[k] += vx;
      P[k + 1] += vy + g;
      P[k + 2] += vz;
    }
    const G = this.grab;
    if (G)
      for (let a = 0; a < 3; a++) {
        const m = G.to[a] - G.at[a],
          c = 6 * dt;
        G.at[a] += Math.max(-c, Math.min(c, m));
      }
    for (let t = 0; t < it; t++) {
      for (let l = 0; l < L.length; l++) {
        const a = A[l * 2],
          b = A[l * 2 + 1],
          dx = P[b] - P[a],
          dy = P[b + 1] - P[a + 1],
          dz = P[b + 2] - P[a + 2],
          q = dx * dx + dy * dy + dz * dz;
        let s = S[l];
        if (s < 0) {
          if (q >= L[l] * L[l]) continue;
          s = -s;
        }
        const e = Math.sqrt(q) || 1e-6,
          f = ((e - L[l]) / e) * s,
          x = dx * f,
          y = dy * f,
          z = dz * f;
        P[a] += x;
        P[a + 1] += y;
        P[a + 2] += z;
        P[b] -= x;
        P[b + 1] -= y;
        P[b + 2] -= z;
      }
      if (G)
        for (const [k, x, y, z, w] of G.n) {
          P[k] += (G.at[0] + x * 0.6 - P[k]) * w;
          P[k + 1] += (G.at[1] + y * 0.6 - P[k + 1]) * w;
          P[k + 2] += (G.at[2] + z * 0.6 - P[k + 2]) * w;
        }
      if (t % 2 || t === it - 1)
        for (let k = 0; k < P.length; k += 3) {
          let hit = 0;
          const f = d(P[k], P[k + 1], P[k + 2]);
          if (f[0] < GAP) {
            const m = Math.hypot(f[1], f[2], f[3]) || 1,
              w = (GAP - f[0]) / m;
            P[k] += f[1] * w;
            P[k + 1] += f[2] * w;
            P[k + 2] += f[3] * w;
            hit = this.fr;
          }
          if (P[k + 1] < 0.012) {
            P[k + 1] = 0.012;
            hit = 0.5;
          }
          if (hit && t === it - 1) {
            Q[k] += (P[k] - Q[k]) * hit;
            Q[k + 1] += (P[k + 1] - Q[k + 1]) * hit;
            Q[k + 2] += (P[k + 2] - Q[k + 2]) * hit;
          }
        }
    }
  }
}
