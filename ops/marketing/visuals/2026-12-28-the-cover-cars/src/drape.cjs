/* eslint-disable @typescript-eslint/no-require-imports */
// Works out, once and at leisure, each car's solid shape and how its cover hangs. Both ship as small files.
const fs = require("fs"),
  zlib = require("zlib"),
  es = require("esbuild"),
  C = require("./cars.cjs"),
  id = process.argv[2];
fs.writeFileSync(
  "out/cloth.cjs",
  es.buildSync({
    entryPoints: ["cloth.js"],
    bundle: true,
    write: false,
    format: "cjs",
  }).outputFiles[0].text,
);
const { Cloth, BOX, N, NX } = require("./out/cloth.cjs");
const raw = fs.readFileSync(`raw/${id}.bin`),
  { meta } = JSON.parse(fs.readFileSync(`raw/${id}.json`)),
  A = new Float32Array(raw.buffer, raw.byteOffset, raw.length / 4),
  f = 2,
  h = BOX.c / f,
  nx = BOX.nx * f,
  ny = BOX.ny * f,
  nz = BOX.nz * f,
  H = new Float32Array(nx * nz).fill(-1),
  len = C[id].len;
for (const m of meta)
  for (let t = m.at; t < m.at + m.n * 6; t += 18) {
    const p = [0, 6, 12].map((o) => [
        (A[t + o] - BOX.x0) / h,
        A[t + o + 1],
        (A[t + o + 2] - BOX.z0) / h,
      ]),
      e =
        Math.ceil(
          Math.max(
            Math.hypot(p[0][0] - p[1][0], p[0][2] - p[1][2]),
            Math.hypot(p[2][0] - p[1][0], p[2][2] - p[1][2]),
            Math.hypot(p[0][0] - p[2][0], p[0][2] - p[2][2]),
          ) * 1.5,
        ) + 1;
    for (let a = 0; a <= e; a++)
      for (let b = 0; b <= e - a; b++) {
        const u = a / e,
          v = b / e,
          w = 1 - u - v,
          x = Math.round(p[0][0] * u + p[1][0] * v + p[2][0] * w),
          z = Math.round(p[0][2] * u + p[1][2] * v + p[2][2] * w),
          y = p[0][1] * u + p[1][1] * v + p[2][1] * w;
        if (x >= 0 && z >= 0 && x < nx && z < nz)
          H[z * nx + x] = Math.max(H[z * nx + x], y);
      }
  }
{
  const S = H.slice(),
    r = 2;
  for (let z = 0; z < nz; z++)
    for (let x = 0; x < nx; x++) {
      let m = -1;
      for (let j = -r; j <= r; j++)
        for (let i = -r; i <= r; i++)
          if (
            i * i + j * j <= r * r + 1 &&
            z + j >= 0 &&
            z + j < nz &&
            x + i >= 0 &&
            x + i < nx
          )
            m = Math.max(m, S[(z + j) * nx + x + i]);
      H[z * nx + x] = m > 0 ? m + 0.015 : m;
    }
} // a little wider than the car: thin mirrors must not poke through
const edt = (g) => {
  const line = (n, get, set) => {
    const v = new Int32Array(n),
      z = new Float64Array(n + 1),
      F = Float64Array.from({ length: n }, (_, i) => get(i));
    let k = 0;
    z[0] = -1e20;
    z[1] = 1e20;
    for (let q = 1; q < n; q++) {
      let s;
      do {
        s = (F[q] + q * q - F[v[k]] - v[k] * v[k]) / (2 * q - 2 * v[k]);
      } while (s <= z[k] && k-- > 0);
      k = Math.max(k, -1) + 1;
      v[k] = q;
      z[k] = k ? s : -1e20;
      z[k + 1] = 1e20;
    }
    k = 0;
    for (let q = 0; q < n; q++) {
      while (z[k + 1] < q) k++;
      set(q, (q - v[k]) ** 2 + F[v[k]]);
    }
  };
  const I = (x, y, z) => z * nx * ny + y * nx + x;
  for (let z = 0; z < nz; z++)
    for (let y = 0; y < ny; y++)
      line(
        nx,
        (i) => g[I(i, y, z)],
        (i, v) => (g[I(i, y, z)] = v),
      );
  for (let z = 0; z < nz; z++)
    for (let x = 0; x < nx; x++)
      line(
        ny,
        (i) => g[I(x, i, z)],
        (i, v) => (g[I(x, i, z)] = v),
      );
  for (let y = 0; y < ny; y++)
    for (let x = 0; x < nx; x++)
      line(
        nz,
        (i) => g[I(x, y, i)],
        (i, v) => (g[I(x, y, i)] = v),
      );
  return g;
};
const inn = new Float64Array(nx * ny * nz),
  out = new Float64Array(nx * ny * nz);
for (let z = 0, o = 0; z < nz; z++)
  for (let y = 0; y < ny; y++)
    for (let x = 0; x < nx; x++, o++) {
      const s = BOX.y0 + y * h <= H[z * nx + x];
      out[o] = s ? 0 : 1e9;
      inn[o] = s ? 1e9 : 0;
    }
edt(out);
edt(inn);
const F = new Int8Array(BOX.nx * BOX.ny * BOX.nz);
for (let z = 0, o = 0; z < BOX.nz; z++)
  for (let y = 0; y < BOX.ny; y++)
    for (let x = 0; x < BOX.nx; x++, o++) {
      const i = z * f * nx * ny + y * f * nx + x * f,
        d = (Math.sqrt(out[i]) - Math.sqrt(inn[i])) * h;
      F[o] = Math.round(
        (Math.max(-BOX.far, Math.min(BOX.far, d)) / BOX.far) * 127,
      );
    }
const c = new Cloth(F, len + 1.9, 4.5),
  t0 = Date.now();
c.flat(1.75, id.length + id.charCodeAt(1));
for (let i = 0; i < 700; i++) c.step(10);
const per = (Date.now() - t0) / 700;
c.fr = 0.7;
for (let i = 0; i < 200; i++) c.step(10);
let inside = 0;
for (let i = 0; i < N; i++)
  if (c.d(c.P[i * 3], c.P[i * 3 + 1], c.P[i * 3 + 2])[0] < 0.01) inside++;
const D = new Uint8Array(N * 6);
for (let k = 0; k < 3; k++) {
  let p = 0;
  for (let i = 0; i < N; i++) {
    const q = Math.round(c.P[i * 3 + k] * 5000),
      d = (q - p) & 0xffff,
      z = ((d << 1) ^ (d & 0x8000 ? 0xffff : 0)) & 0xffff;
    p = q;
    D[k * N + i] = z & 255;
    D[(k + 3) * N + i] = z >> 8;
  }
}
const dF = new Uint8Array(F.length);
let p = 0;
for (let i = 0; i < F.length; i++) {
  dF[i] = (F[i] - p) & 255;
  p = F[i];
}
const bin = Buffer.concat([Buffer.from(D), Buffer.from(dF)]);
fs.writeFileSync(`out/${id}-cover.bin`, bin);
const br = zlib.brotliCompressSync(bin);
fs.writeFileSync(`out/${id}-cover.bin.br`, br);
console.log(
  id,
  "step(10) ms",
  per.toFixed(1),
  "inside",
  inside,
  "br KB",
  (br.length / 1e3).toFixed(0),
  "top",
  Math.max(...H).toFixed(2),
);
