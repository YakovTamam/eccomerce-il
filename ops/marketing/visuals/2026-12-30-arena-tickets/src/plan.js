// The hall as numbers: an oval bowl around a stage in the middle. Metres, y up.
const SX = 6,
  SZ = 2,
  R = 18; // half straights and corner radius of the line where the lower tier starts
export const TIERS = [
  {
    id: "g",
    name: "גולדן רינג",
    label: "גולדן רינג",
    kind: "stand",
    blocks: 10,
    first: 1,
    rows: 5,
    d0: -12.85,
    pitch: 0.68,
    h0: 0.02,
    r0: 0,
    r1: 0,
    um: -11,
    w: 0.56,
  },
  {
    id: "v",
    name: "VIP",
    label: "לאונג׳ VIP",
    kind: "vip",
    blocks: 12,
    first: 51,
    rows: 3,
    d0: -3.0,
    pitch: 0.9,
    h0: 1.2,
    r0: 0,
    r1: 0,
    um: -2,
    w: 0.74,
    inset: 0.17,
  },
  {
    id: "r",
    name: "רחבה",
    label: "רחבה",
    kind: "stand",
    blocks: 14,
    first: 21,
    rows: 7,
    d0: -8.75,
    pitch: 0.7,
    h0: 0.02,
    r0: 0,
    r1: 0,
    um: -7,
    w: 0.58,
  },
  {
    id: "l",
    name: "יציע תחתון",
    label: "גוש",
    kind: "seat",
    blocks: 24,
    first: 101,
    rows: 17,
    d0: 1.3,
    pitch: 0.8,
    h0: 1.25,
    r0: 0.29,
    r1: 0.42,
    um: 8,
    w: 0.54,
  },
  {
    id: "u",
    name: "יציע עליון",
    label: "גוש",
    kind: "seat",
    blocks: 28,
    first: 201,
    rows: 12,
    d0: 14.4,
    pitch: 0.82,
    h0: 10.9,
    r0: 0.5,
    r1: 0.56,
    um: 19,
    w: 0.54,
  },
];
export const STAGE = { d: -14.4, h: 1.35 };
export const PRICE = {
  g: [89000],
  v: [149000],
  r: [39000],
  l: [52000, 43000, 36000],
  u: [28000, 21000],
}; // agorot, examples
// a point on the line that runs d metres outside the base line; t goes once around, equal steps on the line um
function pieces(um) {
  const a = ((R + um) * Math.PI) / 2,
    x = 2 * SX,
    z = 2 * SZ;
  // starts in the middle of the front straight (+z) and goes towards +x
  return [
    ["sx", x / 2, 0, 1],
    ["arc", a, 0, 0],
    ["sz", z, 0, 0],
    ["arc", a, 1, 0],
    ["sx2", x, 0, 0],
    ["arc", a, 2, 0],
    ["sz2", z, 0, 0],
    ["arc", a, 3, 0],
    ["sx", x / 2, 0, 0],
  ];
}
const cache = {};
export function at(um, t, d) {
  const P = (cache[um] ||= (() => {
    const p = pieces(um);
    return { p, L: p.reduce((s, q) => s + q[1], 0) };
  })());
  let s = (((t % 1) + 1) % 1) * P.L,
    i = 0;
  while (s > P.p[i][1] && i < P.p.length - 1) s -= P.p[i++][1];
  const [k, len, q, first] = P.p[i],
    f = s / len,
    r = R + d;
  if (k === "sx")
    return { x: first ? f * SX : -SX + f * SX, z: SZ + r, nx: 0, nz: 1 };
  if (k === "sx2") return { x: SX - f * 2 * SX, z: -SZ - r, nx: 0, nz: -1 };
  if (k === "sz") return { x: SX + r, z: SZ - f * 2 * SZ, nx: 1, nz: 0 };
  if (k === "sz2") return { x: -SX - r, z: -SZ + f * 2 * SZ, nx: -1, nz: 0 };
  const a = Math.PI / 2 - (q + f) * (Math.PI / 2),
    cx = q === 0 || q === 1 ? SX : -SX,
    cz = q === 0 || q === 3 ? SZ : -SZ;
  return {
    x: cx + Math.cos(a) * r,
    z: cz + Math.sin(a) * r,
    nx: Math.cos(a),
    nz: Math.sin(a),
  };
}
export const rowY = (T, r) => {
  let y = T.h0;
  for (let i = 0; i < r; i++)
    y += T.r0 + ((T.r1 - T.r0) * i) / Math.max(1, T.rows - 1);
  return y;
};
export function rng(s) {
  return () => {
    s |= 0;
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function build() {
  const blocks = [];
  for (const T of TIERS) {
    for (let b = 0; b < T.blocks; b++) {
      const t0 = (b - 0.5) / T.blocks,
        t1 = (b + 0.5) / T.blocks,
        tm = b / T.blocks,
        B = {
          tier: T,
          no: T.first + b,
          label: `${T.label} ${T.kind === "seat" ? T.first + b : b + 1}`,
          id: blocks.length,
          t0,
          t1,
          tm,
          seats: [],
          rows: [],
        },
        rnd = rng(B.no * 977);
      const left = 0.1 + 0.2 * rnd(); // share still free
      if (T.kind === "vip") {
        // a lounge: a sofa towards the stage, two at the sides
        const o = at(T.um, tm, -1.0),
          f = Math.atan2(-o.nx, -o.nz),
          tx = o.nz,
          tz = -o.nx,
          put = (row, u, out, a) => {
            const s = {
              b: B,
              r: row,
              c: B.seats.filter((q) => q.r === row).length + 1,
              x: o.x + tx * u - o.nx * out,
              y: T.h0,
              z: o.z + tz * u - o.nz * out,
              a: f + a,
              free: rnd() < 0.42,
              i: B.seats.length,
            };
            (B.rows[row - 1] ||= []).push(s);
            B.seats.push(s);
          };
        for (let i = 0; i < 4; i++) put(1, (i - 1.5) * T.w, 0, 0);
        for (let i = 0; i < 2; i++) put(2, 2.35, 0.55 + i * T.w, -1.05);
        for (let i = 0; i < 2; i++) put(3, -2.35, 0.55 + i * T.w, 1.05);
        B.o = { ...o, f };
      } else
        for (let r = 0; r < T.rows; r++) {
          const d = T.d0 + r * T.pitch,
            y = rowY(T, r),
            row = [];
          let L = 0,
            p = at(T.um, t0, d);
          const N = 40,
            S = [0];
          for (let i = 1; i <= N; i++) {
            const q = at(T.um, t0 + ((t1 - t0) * i) / N, d);
            L += Math.hypot(q.x - p.x, q.z - p.z);
            S.push(L);
            p = q;
          }
          const aisle = T.id === "g" ? 0.5 : 1.2,
            n = Math.floor((L - aisle) / T.w);
          if (n < 3) {
            B.rows.push(row);
            continue;
          }
          const from = (L - n * T.w) / 2;
          let run = rnd() < left ? 1 : 0,
            k = 0;
          for (let c = 0; c < n; c++) {
            const s = from + (c + 0.5) * T.w;
            let i = 1;
            while (S[i] < s) i++;
            const t =
                t0 +
                ((t1 - t0) * (i - 1 + (s - S[i - 1]) / (S[i] - S[i - 1]))) / N,
              q = at(T.um, t, d);
            if (k-- <= 0) {
              run = rnd() < left ? 1 : 0;
              k = 1 + Math.floor(rnd() * (run ? 4 : 7));
            }
            const j = T.kind === "stand" ? 0.2 : 0,
              k1 = (rnd() - 0.5) * 2 * j,
              k2 = (rnd() - 0.5) * 2 * j,
              seat = {
                b: B,
                r: r + 1,
                c: c + 1,
                x: q.x + k1,
                y,
                z: q.z + k2,
                a: Math.atan2(-q.nx, -q.nz),
                free: !!run,
                i: B.seats.length,
              };
            row.push(seat);
            B.seats.push(seat);
          }
          B.rows.push(row);
        }
      const cat = PRICE[T.id];
      B.price = (r) =>
        cat[
          Math.min(cat.length - 1, Math.floor(((r - 1) / T.rows) * cat.length))
        ];
      B.free = B.seats.filter((s) => s.free).length;
      B.min = Math.min(
        ...B.seats.filter((s) => s.free).map((s) => B.price(s.r)),
        Math.max(...cat),
      );
      const md = T.d0 + ((T.rows - 1) * T.pitch) / 2,
        c = at(T.um, tm, md);
      B.c = {
        x: c.x,
        y: rowY(T, (T.rows - 1) / 2) + 0.6,
        z: c.z,
        nx: c.nx,
        nz: c.nz,
      };
      blocks.push(B);
    }
  }
  return blocks;
}
