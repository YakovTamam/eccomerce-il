/* eslint-disable @typescript-eslint/no-require-imports */
// Thins the frozen cars and writes one small file each: 16-bit positions, 8-bit normals, delta-coded indices, then Brotli.
const fs = require("fs"),
  zlib = require("zlib"),
  C = require("./cars.cjs"),
  only = process.argv[2],
  LITE = process.argv[3] === "lite";
const MS = require("./tools/node_modules/meshoptimizer"),
  S = MS.MeshoptSimplifier,
  E = MS.MeshoptEncoder;
const BUDGET = {
  paint: 62000,
  paint2: 15000,
  glass: 9000,
  gloss: 7000,
  trim: 4500,
  tire: 3600,
  rim: 7000,
  rim2: 1500,
  chrome: 6000,
  metal: 6000,
  caliper: 1200,
  lamp: 1500,
  tail: 1500,
  cover: 1500,
  redcover: 1500,
  dash: 2500,
  black: 24000,
};
if (LITE)
  for (const k in BUDGET)
    BUDGET[k] = Math.round(BUDGET[k] * (k === "paint" ? 0.24 : 0.17)); // for cars across the hall and for reflections
(async () => {
  await S.ready;
  await E.ready;
  for (const [id, c] of Object.entries(C)) {
    if (only && only !== id) continue;
    const { meta, doors } = JSON.parse(fs.readFileSync(`raw/${id}.json`)),
      raw = fs.readFileSync(`raw/${id}.bin`),
      all = new Float32Array(raw.buffer, raw.byteOffset, raw.length / 4),
      G = {},
      tyre = [[], []];
    for (const m of meta) {
      let [part, mat] = m.key.split("|");
      const role =
          Object.entries(c.roles).find(([, r]) => r.test(mat))?.[0] ?? "black",
        a = all.subarray(m.at, m.at + m.n * 6);
      for (let t = 0; t < m.n; t += 3) {
        let P = part;
        if (part === "wheel") {
          const cx = (a[t * 6] + a[t * 6 + 6] + a[t * 6 + 12]) / 3,
            cz = (a[t * 6 + 2] + a[t * 6 + 8] + a[t * 6 + 14]) / 3;
          if (cz > 0) continue;
          P = cx > 0 ? "wheelF" : "wheelR";
          if (role === "tire")
            for (let k = 0; k < 3; k++)
              tyre[+(cx <= 0)].push([
                a[(t + k) * 6],
                a[(t + k) * 6 + 1],
                a[(t + k) * 6 + 2],
              ]);
        }
        const L = (G[P + "|" + role] ??= []);
        for (let k = 0; k < 18; k++) L.push(a[t * 6 + k]);
      }
    }
    const hub = tyre.map((L) =>
      [0, 1, 2].map((k) => {
        let a = 1e9,
          b = -1e9;
        for (const p of L) {
          a = Math.min(a, p[k]);
          b = Math.max(b, p[k]);
        }
        return (a + b) / 2;
      }),
    );
    const parts = [],
      chunks = [];
    let off = 0,
      total = 0;
    const put = (u8) => {
      const o = off;
      chunks.push(Buffer.from(u8.buffer, u8.byteOffset, u8.byteLength));
      off += u8.byteLength;
      return o;
    };
    const roleTri = {};
    for (const [k, L] of Object.entries(G)) {
      const r = k.split("|")[1];
      roleTri[r] = (roleTri[r] ?? 0) + L.length / 18;
    }
    for (const [key, L] of Object.entries(G)) {
      const [part, role] = key.split("|"),
        wheel = part.startsWith("wheel"),
        F = new Float32Array(L),
        n = F.length / 6;
      const map = new Map(),
        idx = new Uint32Array(n),
        P = [],
        N = [];
      for (let i = 0; i < n; i++) {
        const k = `${Math.round(F[i * 6] * 2e4)},${Math.round(F[i * 6 + 1] * 2e4)},${Math.round(F[i * 6 + 2] * 2e4)},${Math.round(F[i * 6 + 3] * 24)},${Math.round(F[i * 6 + 4] * 24)},${Math.round(F[i * 6 + 5] * 24)}`;
        let j = map.get(k);
        if (j === undefined) {
          j = P.length / 3;
          map.set(k, j);
          P.push(F[i * 6], F[i * 6 + 1], F[i * 6 + 2]);
          N.push(F[i * 6 + 3], F[i * 6 + 4], F[i * 6 + 5]);
        }
        idx[i] = j;
      }
      let pos = new Float32Array(P),
        nor = new Float32Array(N),
        ix = idx;
      const cap = wheel
          ? BUDGET[role]
          : Math.max(LITE ? 60 : 200, BUDGET[role] * (n / 3 / roleTri[role])),
        target = Math.min(n, Math.round(cap) * 3);
      if (target < n)
        [ix] = S.simplifyWithAttributes(
          ix,
          pos,
          3,
          nor,
          3,
          [0.35, 0.35, 0.35],
          null,
          target,
          (role === "paint" ? 0.004 : 0.03) * (LITE ? 6 : 1),
          wheel ? [] : ["LockBorder"].slice(role === "paint" ? 0 : 1),
        );
      ix = new Uint32Array(ix);
      const [re, uniq] = E.reorderMesh(ix, true, true),
        V = uniq,
        q = new Int16Array(V * 3),
        nn = new Int8Array(V * 3);
      const b0 = [1e9, 1e9, 1e9],
        b1 = [-1e9, -1e9, -1e9];
      for (let i = 0; i < re.length; i++)
        if (re[i] !== 0xffffffff)
          for (let k = 0; k < 3; k++) {
            b0[k] = Math.min(b0[k], pos[i * 3 + k]);
            b1[k] = Math.max(b1[k], pos[i * 3 + k]);
          }
      const mid = b0.map((a, k) => (a + b1[k]) / 2),
        half = Math.max(...b0.map((a, k) => (b1[k] - a) / 2), 1e-4);
      for (let i = 0; i < re.length; i++)
        if (re[i] !== 0xffffffff)
          for (let k = 0; k < 3; k++) {
            q[re[i] * 3 + k] = Math.round(
              ((pos[i * 3 + k] - mid[k]) / half) * 32767,
            );
            nn[re[i] * 3 + k] = Math.round(nor[i * 3 + k] * 127);
          }
      // planes of deltas compress far better than the raw numbers
      const pl = new Uint8Array(V * 9);
      for (let k = 0; k < 3; k++) {
        let p = 0,
          pn = 0;
        for (let i = 0; i < V; i++) {
          const d = (q[i * 3 + k] - p) & 0xffff,
            z = ((d << 1) ^ (d & 0x8000 ? 0xffff : 0)) & 0xffff;
          p = q[i * 3 + k];
          pl[k * V + i] = z & 255;
          pl[(k + 3) * V + i] = z >> 8;
          pl[(k + 6) * V + i] = (nn[i * 3 + k] - pn) & 255;
          pn = nn[i * 3 + k];
        }
      }
      const M = ix.length,
        il = new Uint8Array(M * 3);
      {
        let hi = 0;
        for (let i = 0; i < M; i++) {
          const d = hi - ix[i];
          if (d === 0) hi++;
          il[i] = d & 255;
          il[M + i] = (d >> 8) & 255;
          il[2 * M + i] = d >> 16;
        }
      }
      parts.push({
        part,
        role,
        v: V,
        i: M,
        mid: mid.map((a) => +a.toFixed(5)),
        half: +half.toFixed(6),
        at: put(pl),
        ix: put(il),
      });
      total += (M / 3) * (wheel ? 2 : 1);
      if (role === "paint" || role === "black")
        console.log(" ", key, n / 3, "→", M / 3);
    }
    const head = Buffer.from(JSON.stringify({ parts, doors, hub })),
      len = Buffer.alloc(4);
    len.writeUInt32LE(head.length);
    const bin = Buffer.concat([len, head, ...chunks]),
      br = zlib.brotliCompressSync(bin, {
        params: {
          [zlib.constants.BROTLI_PARAM_QUALITY]: 11,
          [zlib.constants.BROTLI_PARAM_LGWIN]: 22,
        },
      });
    fs.writeFileSync(`out/${id}${LITE ? "-lite" : ""}.bin`, bin);
    fs.writeFileSync(`out/${id}${LITE ? "-lite" : ""}.bin.br`, br);
    console.log(
      id,
      "triangles",
      total,
      "parts",
      parts.length,
      "bin",
      (bin.length / 1e6).toFixed(2),
      "br",
      (br.length / 1e6).toFixed(2),
      "hub",
      JSON.stringify(hub.map((h) => h.map((x) => +x.toFixed(2)))),
    );
  }
})();
