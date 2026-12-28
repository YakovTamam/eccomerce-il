// Builds 3D studies of well-known watches out of real geometry (no logos, names in plain type), in separate layers that can be pulled apart.
import * as T from "three";
import { toCreasedNormals } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
const PI = Math.PI,
  V = (x, y) => new T.Vector2(x, y);
const canvas = (w, h, f) => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  f(c.getContext("2d"), w, h);
  return c;
};
const texOf = (c, srgb = true) => {
  const t = new T.CanvasTexture(c);
  if (srgb) t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
};
let seed = 5;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

/** Lathe around z. Every corner of the profile gets a small fillet so edges catch the light. */
function lathe(pts, r = 0.008, seg = 96) {
  const o = [];
  pts.forEach((p, i) => {
    const a = pts[i - 1],
      b = pts[i + 1];
    if (!a || !b) return o.push(V(...p));
    const P = V(...p),
      A = V(...a).sub(P),
      B = V(...b).sub(P),
      k = Math.min(r, A.length() / 2.1, B.length() / 2.1),
      s = P.clone().add(A.setLength(k)),
      e = P.clone().add(B.setLength(k));
    for (const t of [0, 0.33, 0.67, 1])
      o.push(
        V(
          (1 - t) ** 2 * s.x + 2 * t * (1 - t) * P.x + t * t * e.x,
          (1 - t) ** 2 * s.y + 2 * t * (1 - t) * P.y + t * t * e.y,
        ),
      );
  });
  const g = new T.LatheGeometry(o, seg);
  g.rotateX(PI / 2);
  return g; // y -> z
}
const ext = (s, d, b = 0.008, cs = 24) => {
  const g = new T.ExtrudeGeometry(s, {
    depth: d,
    bevelEnabled: b > 0,
    bevelSize: b,
    bevelThickness: b,
    bevelSegments: 2,
    curveSegments: cs,
  });
  return g;
};
const poly = (p) => {
  const s = new T.Shape();
  p.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  s.closePath();
  return s;
};
const gear = (r, n, d, hole = 0.02, spokes = 0) => {
  const p = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 2 * PI,
      w = (2 * PI) / n;
    for (const [f, q] of [
      [0, r - d],
      [0.25, r - d],
      [0.4, r],
      [0.6, r],
      [0.75, r - d],
    ])
      p.push([Math.cos(a + f * w) * q, Math.sin(a + f * w) * q]);
  }
  const s = poly(p);
  if (spokes)
    for (let i = 0; i < spokes; i++) {
      const h = new T.Path(),
        a0 = (i / spokes) * 2 * PI + 0.16,
        a1 = ((i + 1) / spokes) * 2 * PI - 0.16;
      h.absarc(0, 0, r - d - 0.035, a0, a1, false);
      h.absarc(0, 0, hole + 0.05, a1, a0, true);
      s.holes.push(h);
    }
  return s;
};

/** Ring swept around z whose outline moves from a circle to an octagon. Points: [radius, z, octagon share]. */
function octo(pts, soft = 0, seg = 192) {
  const v = [],
    ix = [],
    n = pts.length;
  for (let i = 0; i <= seg; i++) {
    const a = (i / seg) * 2 * PI,
      m = ((a + PI / 8) % (PI / 4)) - PI / 8,
      o = 1 / Math.cos(m),
      k = soft ? 1 + 0.03 * (0.5 - 0.5 * Math.cos(8 * a)) : o;
    for (const [q, z, w] of pts) {
      const R = q * (1 + (k - 1) * w);
      v.push(Math.cos(a) * R, Math.sin(a) * R, z);
    }
    if (i)
      for (let j = 0; j < n - 1; j++) {
        const A = (i - 1) * n + j,
          B = i * n + j;
        ix.push(A, B, A + 1, B, B + 1, A + 1);
      }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(v, 3));
  g.setIndex(ix);
  return toCreasedNormals(g, 0.32);
}
const flip = (g) => {
  const x = g.index ? g.toNonIndexed() : g,
    p = x.attributes.position;
  for (let i = 0; i < p.count; i += 3) {
    const t = [p.getX(i), p.getY(i), p.getZ(i)];
    p.setXYZ(i, p.getX(i + 1), p.getY(i + 1), p.getZ(i + 1));
    p.setXYZ(i + 1, ...t);
  }
  x.computeVertexNormals();
  return x;
};
const stick = (w, a, b) => {
  const s = new T.Shape(),
    h = w / 2;
  s.moveTo(-h, a + h);
  s.absarc(0, a + h, h, PI, 2 * PI, false);
  s.lineTo(h, b - h);
  s.absarc(0, b - h, h, 0, PI, false);
  s.closePath();
  return s;
};
/** Barrel case that runs straight into the bracelet; ears = the two "hinges" of a porthole. */
const barrel = (ears) => {
  const s = new T.Shape(),
    H = 1.2,
    w = 0.66;
  s.moveTo(-w, H);
  s.lineTo(w, H);
  s.quadraticCurveTo(0.95, 0.86, 1.02, ears ? 0.36 : 0);
  if (ears) {
    s.lineTo(1.09, 0.33);
    s.lineTo(1.09, -0.33);
    s.lineTo(1.02, -0.36);
  }
  s.quadraticCurveTo(ears ? 0.95 : 1.02, ears ? -0.86 : -0.7, w, -H);
  s.lineTo(-w, -H);
  s.quadraticCurveTo(-0.95, -0.86, -1.02, ears ? -0.36 : 0);
  if (ears) {
    s.lineTo(-1.09, -0.33);
    s.lineTo(-1.09, 0.33);
    s.lineTo(-1.02, 0.36);
  }
  s.quadraticCurveTo(ears ? -0.95 : -1.02, ears ? 0.86 : 0.7, -w, H);
  const h = new T.Path();
  h.absarc(0, 0, 0.84, 0, 2 * PI, true);
  s.holes.push(h);
  const g = ext(s, 0.2, 0.03, 48);
  g.translate(0, 0, -0.12);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = Math.abs(p.getY(i));
    if (y > 0.7) p.setZ(i, p.getZ(i) - ((y - 0.7) / 0.5) ** 2 * 0.1);
  }
  return toCreasedNormals(g, 0.5);
};

const noise = (w, h, f) => {
  const c = canvas(w, h, (g) => {
    const im = g.createImageData(w, h);
    for (let i = 0; i < w * h; i++) {
      const v = f(i % w, (i / w) | 0);
      im.data.set([v, v, v, 255], i * 4);
    }
    g.putImageData(im, 0, 0);
  });
  const t = texOf(c, false);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  return t;
};
export function kit() {
  const brush = noise(
    256,
    256,
    (() => {
      const row = Array.from({ length: 256 }, () => 110 + rnd() * 120);
      return (x, y) => row[y] * 0.85 + rnd() * 30;
    })(),
  );
  // leather grain: overlapping soft cells
  const leather = texOf(
    canvas(512, 512, (g) => {
      g.fillStyle = "#888";
      g.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 9000; i++) {
        const x = rnd() * 512,
          y = rnd() * 512,
          r = 3 + rnd() * 5,
          d = g.createRadialGradient(x, y, 0, x, y, r);
        const v = rnd() > 0.45 ? 200 : 40;
        d.addColorStop(0, `rgba(${v},${v},${v},.4)`);
        d.addColorStop(1, `rgba(${v},${v},${v},0)`);
        g.fillStyle = d;
        g.fillRect(x - r, y - r, 2 * r, 2 * r);
      }
    }),
    false,
  );
  leather.wrapS = leather.wrapT = T.RepeatWrapping;
  // direction map: brushed in circles / sunray
  const dir = (rad) => {
    const c = canvas(256, 256, (g) => {
      const im = g.createImageData(256, 256);
      for (let y = 0; y < 256; y++)
        for (let x = 0; x < 256; x++) {
          const a = Math.atan2(128 - y, x - 128) + (rad ? 0 : PI / 2);
          im.data.set(
            [Math.cos(a) * 127 + 128, Math.sin(a) * 127 + 128, 255, 255],
            (y * 256 + x) * 4,
          );
        }
      g.putImageData(im, 0, 0);
    });
    return texOf(c, false);
  };
  const perl = texOf(
    canvas(1024, 1024, (g) => {
      g.fillStyle = "#777";
      g.fillRect(0, 0, 1024, 1024);
      for (let y = 0; y < 34; y++)
        for (let x = 0; x < 34; x++) {
          const cx = x * 31 + (y % 2) * 15,
            cy = y * 31,
            d = g.createConicGradient(rnd() * 6, cx, cy);
          for (let k = 0; k <= 8; k++)
            d.addColorStop(k / 8, k % 2 ? "#a8a8a8" : "#4c4c4c");
          g.fillStyle = d;
          g.beginPath();
          g.arc(cx, cy, 20, 0, 7);
          g.fill();
        }
    }),
    false,
  );
  const shade = texOf(
    canvas(128, 256, (g) => {
      const im = g.createImageData(128, 256);
      for (let y = 0; y < 256; y++)
        for (let x = 0; x < 128; x++) {
          const u = (x - 64) / 64,
            v = (y - 128) / 128,
            a = Math.max(0, 1 - Math.hypot(u * 1.05, v)) ** 1.8,
            b = Math.max(0, 1 - Math.hypot(u, v * 1.7)) ** 1.6;
          im.data.set(
            [0, 0, 0, 105 * Math.min(1, a + b * 0.7)],
            (y * 128 + x) * 4,
          );
        }
      g.putImageData(im, 0, 0);
    }),
  );
  return { shade, brush, leather, ray: dir(true), circ: dir(false), perl };
}

const GEO = {};
const once = (k, f) => (GEO[k] ??= f());
const geo = {
  mid: () =>
    once("mid", () =>
      lathe(
        [
          [0.84, -0.15],
          [0.95, -0.15],
          [1.0, -0.1],
          [1.0, 0.09],
          [0.955, 0.125],
          [0.84, 0.125],
          [0.84, -0.15],
        ],
        0.014,
      ),
    ),
  lug: () =>
    once("lug", () => {
      const s = new T.Shape();
      s.moveTo(0.62, 0.115);
      s.bezierCurveTo(0.95, 0.115, 1.16, 0.05, 1.33, -0.13);
      s.lineTo(1.31, -0.2);
      s.lineTo(1.2, -0.21);
      s.bezierCurveTo(1.08, -0.12, 0.9, -0.14, 0.62, -0.14);
      s.closePath();
      const g = ext(s, 0.15, 0.014, 20);
      g.applyMatrix4(
        new T.Matrix4().set(
          0,
          0,
          1,
          -0.075,
          1,
          0,
          0,
          0,
          0,
          1,
          0,
          0,
          0,
          0,
          0,
          1,
        ),
      );
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const u = (p.getX(i) + 0.09) / 0.18,
          y = p.getY(i),
          k = Math.min(1, Math.max(0, (y - 0.62) / 0.66));
        p.setXY(
          i,
          0.51 + u * (0.33 - 0.19 * k ** 0.8),
          0.62 + (y - 0.62) * 0.86,
        );
      }
      return toCreasedNormals(g, 0.55);
    }),
  lugM: () =>
    once("lugM", () => {
      const g = geo.lug().clone(),
        p = g.attributes.position,
        n = g.attributes.normal;
      for (let i = 0; i < p.count; i++) {
        p.setX(i, -p.getX(i));
        n.setX(i, -n.getX(i));
      }
      for (let i = 0; i < p.count; i += 3)
        for (const a of [p, n]) {
          const t = [a.getX(i), a.getY(i), a.getZ(i)];
          a.setXYZ(i, a.getX(i + 1), a.getY(i + 1), a.getZ(i + 1));
          a.setXYZ(i + 1, ...t);
        }
      return g;
    }),
  crown: () =>
    once("crown", () => {
      const g = ext(gear(0.115, 26, 0.011, 0), 0.12, 0.01, 4);
      g.rotateY(PI / 2);
      return g;
    }),
  crownCap: () =>
    once("cc", () => {
      const g = lathe(
        [
          [0, 0.012],
          [0.09, 0.008],
          [0.1, 0],
          [0.1, -0.02],
        ],
        0.004,
        48,
      );
      g.rotateY(PI / 2);
      return g;
    }),
  smooth: () =>
    once("smooth", () =>
      lathe(
        [
          [0.965, 0.0],
          [0.965, 0.03],
          [0.9, 0.1],
          [0.845, 0.112],
          [0.835, 0.1],
          [0.835, 0.0],
        ],
        0.014,
      ),
    ),
  coin: () =>
    once("coin", () => {
      const s = gear(0.985, 96, 0.022, 0);
      const h = new T.Path();
      h.absarc(0, 0, 0.86, 0, 2 * PI, true);
      s.holes.push(h);
      return ext(s, 0.055, 0.012, 8);
    }),
  insert: () =>
    once("insert", () => {
      const g = lathe(
        [
          [0.93, 0.0],
          [0.93, 0.012],
          [0.845, 0.04],
          [0.835, 0.03],
        ],
        0.004,
      );
      const p = g.attributes.position,
        u = g.attributes.uv;
      for (let i = 0; i < p.count; i++)
        u.setXY(i, 0.5 + p.getX(i) / 1.9, 0.5 + p.getY(i) / 1.9);
      return g;
    }),
  flute: () =>
    once("flute", () => {
      const n = 72,
        v = [],
        ix = [];
      for (let i = 0; i <= n * 2; i++) {
        const a = (i / (n * 2)) * 2 * PI,
          up = i % 2;
        for (const [r, z] of [
          [up ? 0.972 : 0.95, 0.0],
          [up ? 0.968 : 0.945, 0.035],
          [0.86, up ? 0.128 : 0.104],
          [0.838, 0.108],
          [0.836, 0],
        ])
          v.push(Math.cos(a) * r, Math.sin(a) * r, z);
      }
      for (let i = 0; i < n * 2; i++)
        for (let k = 0; k < 4; k++) {
          const a = i * 5 + k,
            b = a + 5;
          ix.push(a, b, a + 1, b, b + 1, a + 1);
        }
      let g = new T.BufferGeometry();
      g.setAttribute("position", new T.Float32BufferAttribute(v, 3));
      g.setIndex(ix);
      g = g.toNonIndexed();
      g.computeVertexNormals();
      return g;
    }),
  glass: () =>
    once("glass", () => {
      const p = [[0, 0.055]];
      for (let i = 1; i <= 14; i++) {
        const r = (i / 14) * 0.81;
        p.push([r, 0.055 - 0.02 * (r / 0.81) ** 2]);
      }
      p.push([0.834, 0.02], [0.834, -0.03]);
      return lathe(p, 0.004, 96);
    }),
  shade: () => once("shade", () => new T.PlaneGeometry(1, 1)),
  dial: () =>
    once("dial", () => {
      const g = new T.CircleGeometry(0.815, 96);
      return g;
    }),
  dialEdge: () =>
    once("dialEdge", () =>
      lathe(
        [
          [0.815, 0],
          [0.815, -0.03],
          [0, -0.03],
        ],
        0.004,
      ),
    ),
  rehaut: () =>
    once("rehaut", () =>
      lathe(
        [
          [0.8, 0.0],
          [0.838, 0.105],
        ],
        0,
      ),
    ),
  back: () =>
    once("back", () =>
      lathe(
        [
          [0, -0.045],
          [0.55, -0.045],
          [0.56, -0.036],
          [0.62, -0.036],
          [0.63, -0.045],
          [0.78, -0.03],
          [0.83, 0.0],
          [0.83, 0.03],
          [0, 0.03],
        ],
        0.006,
      ),
    ),
  hour: () =>
    once("hour", () =>
      ext(
        poly([
          [-0.032, -0.1],
          [0.032, -0.1],
          [0.036, 0.4],
          [0, 0.46],
          [-0.036, 0.4],
        ]),
        0.012,
        0.008,
      ),
    ),
  min: () =>
    once("min", () =>
      ext(
        poly([
          [-0.024, -0.13],
          [0.024, -0.13],
          [0.028, 0.63],
          [0, 0.69],
          [-0.028, 0.63],
        ]),
        0.012,
        0.007,
      ),
    ),
  hl: () =>
    once("hl", () =>
      ext(
        poly([
          [-0.016, 0.12],
          [0.016, 0.12],
          [0.018, 0.375],
          [-0.018, 0.375],
        ]),
        0.004,
        0,
      ),
    ),
  ml: () =>
    once("ml", () =>
      ext(
        poly([
          [-0.012, 0.14],
          [0.012, 0.14],
          [0.013, 0.6],
          [-0.013, 0.6],
        ]),
        0.004,
        0,
      ),
    ),
  sec: () =>
    once("sec", () => {
      const s = poly([
        [-0.006, 0],
        [-0.004, 0.74],
        [0.004, 0.74],
        [0.006, 0],
        [0.013, -0.02],
        [0.013, -0.2],
        [-0.013, -0.2],
        [-0.013, -0.02],
      ]);
      return ext(s, 0.006, 0.002);
    }),
  small: () =>
    once("small", () =>
      ext(
        poly([
          [-0.006, -0.035],
          [0.006, -0.035],
          [0.003, 0.145],
          [-0.003, 0.145],
        ]),
        0.005,
        0.002,
      ),
    ),
  cap: () =>
    once("cap", () =>
      lathe(
        [
          [0, 0.03],
          [0.03, 0.026],
          [0.04, 0.012],
          [0.04, -0.02],
        ],
        0.005,
        40,
      ),
    ),
  sub: () =>
    once("sub", () =>
      lathe(
        [
          [0.19, 0],
          [0.19, 0.008],
          [0.178, 0.008],
          [0.176, 0],
        ],
        0.002,
        64,
      ),
    ),
};
Object.assign(geo, {
  oak: () =>
    once("oak", () =>
      octo([
        [1.0, -0.01, 1],
        [1.0, 0.045, 1],
        [0.955, 0.085, 1],
        [0.845, 0.09, 0],
        [0.835, 0.08, 0],
        [0.835, 0, 0],
      ]),
    ),
  naut: () =>
    once("naut", () =>
      octo(
        [
          [0.985, -0.01, 1],
          [0.985, 0.03, 1],
          [0.955, 0.07, 1],
          [0.865, 0.095, 0.55],
          [0.84, 0.09, 0],
          [0.835, 0, 0],
        ],
        1,
      ),
    ),
  barrel: () => once("barrel", () => barrel(false)),
  ears: () => once("ears", () => barrel(true)),
  hex: () =>
    once("hex", () => {
      const s = poly(
        [0, 1, 2, 3, 4, 5].map((i) => [
          Math.cos((i * PI) / 3) * 0.052,
          Math.sin((i * PI) / 3) * 0.052,
        ]),
      );
      return ext(s, 0.014, 0.004, 4);
    }),
  guard: () =>
    once("guard", () => {
      const s = new T.Shape();
      s.moveTo(0.93, 0.36);
      s.quadraticCurveTo(1.09, 0.31, 1.1, 0.15);
      s.lineTo(0.95, 0.13);
      s.closePath();
      const g = ext(s, 0.13, 0.02, 12);
      g.translate(0, 0, -0.08);
      return g;
    }),
  tach: () =>
    once("tach", () => {
      const g = lathe(
        [
          [0.985, 0.0],
          [0.985, 0.03],
          [0.965, 0.055],
          [0.845, 0.085],
          [0.835, 0.07],
          [0.835, 0],
        ],
        0.008,
      );
      const p = g.attributes.position,
        u = g.attributes.uv;
      for (let i = 0; i < p.count; i++)
        u.setXY(i, 0.5 + p.getX(i) / 1.9, 0.5 + p.getY(i) / 1.9);
      return g;
    }),
  dot: () =>
    once("dot", () =>
      lathe(
        [
          [0, 0.018],
          [0.05, 0.018],
          [0.062, 0.02],
          [0.066, 0.008],
          [0.066, -0.01],
        ],
        0.003,
        32,
      ),
    ),
  dotL: () =>
    once("dotL", () => {
      const g = new T.CircleGeometry(0.052, 32);
      return g;
    }),
  tri: () =>
    once("tri", () =>
      ext(
        poly([
          [-0.095, 0.08],
          [0.095, 0.08],
          [0, -0.085],
        ]),
        0.014,
        0.006,
      ),
    ),
  triL: () =>
    once("triL", () =>
      ext(
        poly([
          [-0.07, 0.066],
          [0.07, 0.066],
          [0, -0.056],
        ]),
        0.003,
        0,
      ),
    ),
  sh: () => once("sh", () => ext(stick(0.075, -0.1, 0.45), 0.012, 0.007)),
  shL: () => once("shL", () => ext(stick(0.04, 0.1, 0.425), 0.003, 0)),
  sm: () => once("sm", () => ext(stick(0.058, -0.13, 0.69), 0.012, 0.006)),
  smL: () => once("smL", () => ext(stick(0.03, 0.12, 0.665), 0.003, 0)),
  mh: () =>
    once("mh", () => {
      const s = poly([
        [-0.03, -0.1],
        [0.03, -0.1],
        [0.032, 0.21],
        [-0.032, 0.21],
      ]);
      return ext(s, 0.012, 0.007);
    }),
  mr: () =>
    once("mr", () =>
      ext(new T.Shape().absarc(0, 0.285, 0.092, 0, 7, false), 0.012, 0.006),
    ),
  mt: () =>
    once("mt", () =>
      ext(
        poly([
          [-0.036, 0.36],
          [0.036, 0.36],
          [0, 0.475],
        ]),
        0.012,
        0.006,
      ),
    ),
  ml3: () =>
    once("ml3", () => {
      const a = [0, 1, 2].map((i) => {
        const s = new T.Shape(),
          c = PI / 2 + (i * 2 * PI) / 3;
        const f = c + 0.13,
          t = c + (2 * PI) / 3 - 0.13;
        s.moveTo(
          Math.cos((f + t) / 2) * 0.014,
          0.285 + Math.sin((f + t) / 2) * 0.014,
        );
        s.absarc(0, 0.285, 0.078, f, t, false);
        s.closePath();
        return s;
      });
      return new T.ExtrudeGeometry(
        [
          ...a,
          poly([
            [-0.017, 0.06],
            [0.017, 0.06],
            [0.018, 0.18],
            [-0.018, 0.18],
          ]),
        ],
        { depth: 0.003, bevelEnabled: false, curveSegments: 12 },
      );
    }),
  domeg: () =>
    once("domeg", () => {
      const p = [];
      for (let i = 0; i <= 16; i++) {
        const a = (i / 16) * (PI / 2);
        p.push([Math.sin(a) ** 0.8 * 0.86, 0.12 + Math.cos(a) ** 0.72 * 0.5]);
      }
      p.push([0.86, 0]);
      return lathe(p, 0.002, 96);
    }),
  wall: () =>
    once("wall", () =>
      lathe(
        [
          [0.9, -0.16],
          [1.0, -0.13],
          [1.02, 0.0],
          [0.97, 0.14],
          [0.87, 0.14],
          [0.87, -0.16],
        ],
        0.02,
      ),
    ),
});
const inst = (g, m, list) => {
  const x = new T.InstancedMesh(g, m, list.length);
  list.forEach((q, i) => x.setMatrixAt(i, q));
  x.instanceMatrix.needsUpdate = true;
  x.computeBoundingSphere();
  return x;
};
const M4 = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) =>
  new T.Matrix4().compose(
    new T.Vector3(x, y, z),
    new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)),
    new T.Vector3(sx, sy, sz),
  );

const relief = (kind) =>
  once("rel" + kind, () =>
    texOf(
      canvas(1536, 1536, (g, w) => {
        // waffle or horizontal ribs
        g.fillStyle = "#666";
        g.fillRect(0, 0, w, w);
        if (kind === "waffle") {
          const n = 30,
            q = w / n;
          for (let y = 0; y < n; y++)
            for (let x = 0; x < n; x++) {
              const X = x * q,
                Y = y * q;
              g.fillStyle = "#111";
              g.fillRect(X, Y, q, q);
              const d = g.createLinearGradient(X, Y, X + q, Y + q);
              d.addColorStop(0, "#fff");
              d.addColorStop(1, "#b5b5b5");
              g.fillStyle = d;
              g.fillRect(X + 5, Y + 5, q - 10, q - 10);
            }
        } else {
          const n = 24,
            q = w / n;
          for (let y = 0; y < n; y++) {
            const d = g.createLinearGradient(0, y * q, 0, (y + 1) * q);
            d.addColorStop(0, "#fff");
            d.addColorStop(0.78, "#c8c8c8");
            d.addColorStop(0.86, "#111");
            d.addColorStop(1, "#111");
            g.fillStyle = d;
            g.fillRect(0, y * q, w, q + 1);
          }
        }
      }),
      false,
    ),
  );
function dialTex(c) {
  return texOf(
    canvas(1536, 1536, (g, w) => {
      const R = w / 2,
        U = R / 0.815;
      g.translate(R, R);
      g.fillStyle = c.dial;
      g.fillRect(-R, -R, w, w);
      if (c.relief) {
        g.globalCompositeOperation = "multiply";
        g.globalAlpha = c.relief === "waffle" ? 0.55 : 0.42;
        g.drawImage(relief(c.relief).image, -R, -R);
        g.globalAlpha = 1;
        g.globalCompositeOperation = "source-over";
      }
      const v = g.createRadialGradient(0, 0, R * 0.25, 0, 0, R);
      v.addColorStop(0, "rgba(255,255,255,.06)");
      v.addColorStop(0.6, "rgba(0,0,0,.04)");
      v.addColorStop(1, `rgba(0,0,0,${c.vig ?? 0.4})`);
      g.fillStyle = v;
      g.fillRect(-R, -R, w, w);
      if (!c.relief && !c.stars && !c.flat) {
        g.globalAlpha = 0.05;
        for (let i = 0; i < 1500; i++) {
          const a = rnd() * 7;
          g.strokeStyle = rnd() > 0.5 ? "#fff" : "#000";
          g.lineWidth = 1 + rnd() * 2;
          g.beginPath();
          g.moveTo(0, 0);
          g.lineTo(Math.cos(a) * R, Math.sin(a) * R);
          g.stroke();
        }
        g.globalAlpha = 1;
      }
      if (c.stars) {
        for (let i = 0; i < 2600; i++) {
          const a = rnd() * 7,
            q = Math.sqrt(rnd()) * R,
            k = rnd();
          g.fillStyle = k > 0.8 ? "#ffd9a0" : k > 0.4 ? "#9fc0ff" : "#fff";
          g.globalAlpha = 0.25 + rnd() * 0.75;
          const z = 0.8 + rnd() ** 6 * 5;
          g.beginPath();
          g.arc(Math.cos(a) * q, Math.sin(a) * q, z, 0, 7);
          g.fill();
        }
        g.globalAlpha = 1;
        return;
      }
      if (c.subs)
        for (const [x, y, n] of [
          [-0.37, 0, 12],
          [0.37, 0, 6],
          [0, -0.37, 6],
        ]) {
          g.save();
          g.translate(x * U, -y * U);
          g.lineWidth = 0.052 * U;
          g.strokeStyle = c.subs;
          g.beginPath();
          g.arc(0, 0, 0.152 * U, 0, 7);
          g.stroke();
          g.strokeStyle = "rgba(0,0,0,.08)";
          g.lineWidth = 1.5;
          for (let r = 8; r < 0.12 * U; r += 7) {
            g.beginPath();
            g.arc(0, 0, r, 0, 7);
            g.stroke();
          }
          g.fillStyle = c.subInk;
          for (let i = 0; i < 60; i++) {
            g.save();
            g.rotate((i / 60) * 2 * PI);
            if (i % (60 / n)) g.fillRect(-1.2, -0.175 * U, 2.4, 14);
            else g.fillRect(-2.5, -0.177 * U, 5, 34);
            g.restore();
          }
          g.restore();
        }
      g.fillStyle = c.ink;
      for (let i = 0; i < 60; i++) {
        g.save();
        g.rotate((i / 60) * 2 * PI);
        const h = i % 5 === 0;
        g.fillRect(-(h ? 4 : 2), -0.795 * U, h ? 8 : 4, h ? 34 : 26);
        g.restore();
      }
      g.textAlign = "center";
      g.textBaseline = "alphabetic";
      const tx = (t, y, px, sp = 0, w = 500, col = c.ink) => {
        g.fillStyle = col;
        g.font = `${w} ${px}px Frk`;
        g.letterSpacing = sp + "px";
        g.fillText(t, sp / 2, y * U);
      };
      for (const l of c.text) tx(...l);
      if (c.arc) {
        g.fillStyle = c.arc[1];
        g.font = "500 40px Frk";
        g.letterSpacing = "0px";
        const t = c.arc[0],
          q = 0.225 * U;
        [...t].forEach((ch, i) => {
          g.save();
          g.translate(0, 0.37 * U);
          g.rotate((i - (t.length - 1) / 2) * 0.17);
          g.fillText(ch, 0, -q);
          g.restore();
        });
      }
      if (c.date) {
        const x = 0.585 * U,
          a = 0.075 * U,
          b = 0.06 * U;
        g.fillStyle = "#e9e9e6";
        g.fillRect(x - a - 7, -b - 7, 2 * a + 14, 2 * b + 14);
        g.fillStyle = c.date;
        g.fillRect(x - a, -b, 2 * a, 2 * b);
        g.fillStyle = c.date === "#fff" ? "#111" : "#fff";
        g.font = "500 104px Frk";
        g.letterSpacing = "-4px";
        g.textBaseline = "middle";
        g.fillText(
          String(window.__manual ? 28 : new Date().getDate()),
          x - 2,
          5,
        );
      }
    }),
  );
}
function tachTex() {
  return texOf(
    canvas(1536, 1536, (g, w) => {
      const R = w / 2,
        U = w / 1.9;
      g.fillStyle = "#08080a";
      g.fillRect(0, 0, w, w);
      g.translate(R, R);
      g.fillStyle = "#e6e8ea";
      g.textAlign = "center";
      g.textBaseline = "middle";
      for (const v of [
        60, 65, 70, 75, 80, 90, 100, 110, 120, 130, 140, 150, 160, 180, 200,
        220, 240, 300, 400,
      ]) {
        g.save();
        g.rotate((60 / v) * 2 * PI);
        g.translate(0, -0.9 * U);
        g.font = "500 42px Frk";
        g.fillText(String(v), 0, 4);
        g.fillRect(-2, 27, 4, 14);
        g.restore();
      }
      g.font = "500 30px Frk";
      [..."UNITS PER HOUR"].forEach((ch, i) => {
        g.save();
        g.rotate(0.115 + i * 0.0355);
        g.fillText(ch, 0, -0.9 * U);
        g.restore();
      });
    }),
  );
}
function earth() {
  return texOf(
    canvas(512, 256, (g) => {
      g.fillStyle = "#123f86";
      g.fillRect(0, 0, 512, 256);
      g.fillStyle = "#4e8a4a";
      for (const [x, y, a, b, t] of [
        [120, 80, 48, 30, 0.3],
        [150, 160, 20, 44, 0.2],
        [265, 75, 40, 22, 0],
        [275, 140, 28, 44, 0],
        [370, 75, 72, 36, 0],
        [420, 170, 26, 16, 0],
        [150, 38, 40, 10, 0],
      ]) {
        g.beginPath();
        g.ellipse(x, y, a, b, t, 0, 7);
        g.fill();
      }
      g.fillStyle = "#fff9";
      g.fillRect(0, 0, 512, 9);
      g.fillRect(0, 244, 512, 12);
    }),
  );
}
function insertTex(c) {
  return texOf(
    canvas(1536, 1536, (g, w) => {
      const R = w / 2,
        U = w / 1.9;
      g.fillStyle = c.insert;
      g.fillRect(0, 0, w, w);
      g.translate(R, R);
      g.fillStyle = "#e9edf0";
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.font = "500 66px Frk";
      for (let i = 0; i < 60; i++) {
        g.save();
        g.rotate((i / 60) * 2 * PI);
        g.translate(0, -0.887 * U);
        if (i === 0) {
          g.beginPath();
          g.moveTo(-36, -30);
          g.lineTo(36, -30);
          g.lineTo(0, 32);
          g.fill();
          g.fillStyle = "#0a0a0c";
          g.beginPath();
          g.arc(0, -8, 14, 0, 7);
          g.fill();
          g.fillStyle = "#e9edf0";
          g.beginPath();
          g.arc(0, -8, 10, 0, 7);
          g.fill();
        } else if (i % 10 === 0) g.fillText(String(i), 0, 2);
        else if (i % 5 === 0) g.fillRect(-6, -26, 12, 52);
        else if (i < 15) g.fillRect(-2.5, -26, 5, 26);
        g.restore();
      }
    }),
  );
}

/** Strap centre line: leaves the lugs and wraps back around a wrist. */
const PATH = (() => {
  const p = [];
  let y = 1.17,
    z = -0.1;
  const L = 2.35,
    n = 120;
  for (let i = 0; i <= n; i++) {
    const s = (i / n) * L,
      a = 0.2 + s * 0.5;
    p.push({ s, y, z, a });
    y += (Math.cos(a) * L) / n;
    z -= (Math.sin(a) * L) / n;
  }
  return p;
})();
const at = (s) =>
  PATH[Math.min(PATH.length - 1, Math.max(0, Math.round((s / 2.35) * 120)))];
const width = (s) => 1.0 - 0.17 * Math.min(1, s / 1.9);
function ribbon(th, pad) {
  // cross-section swept along PATH
  const sec = [];
  const N = 28;
  for (let i = 0; i < N; i++) {
    const a = (i / N) * 2 * PI,
      c = Math.cos(a),
      s = Math.sin(a);
    sec.push([
      Math.sign(c) * Math.abs(c) ** 0.22 * 0.5,
      Math.sign(s) * Math.abs(s) ** 0.5 * (s > 0 ? 1 : 0.5),
    ]);
  }
  const v = [],
    uv = [],
    ix = [];
  PATH.forEach((p, i) => {
    const w = width(p.s),
      end = Math.min(1, p.s / 0.05 + 0.4),
      t = (th + pad * Math.max(0, 1 - p.s / 1.1)) * end;
    sec.forEach(([x, h]) => {
      const e = h * t;
      v.push(x * w, p.y + Math.sin(p.a) * e, p.z + Math.cos(p.a) * e);
      uv.push(x * w * 0.9, p.s * 0.9);
    });
    if (i)
      for (let k = 0; k < N; k++) {
        const a = (i - 1) * N + k,
          b = (i - 1) * N + ((k + 1) % N);
        ix.push(a, a + N, b, b, a + N, b + N);
      }
  });
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(v, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.setIndex(ix);
  g.computeVertexNormals();
  return g;
}
const linkGeo = () => {
  const q = new T.Shape();
  q.moveTo(-0.5, -0.055);
  q.lineTo(-0.5, 0.012);
  q.quadraticCurveTo(-0.49, 0.03, -0.44, 0.036);
  q.quadraticCurveTo(0, 0.085, 0.44, 0.036);
  q.quadraticCurveTo(0.49, 0.03, 0.5, 0.012);
  q.lineTo(0.5, -0.055);
  q.closePath();
  const x = new T.ExtrudeGeometry(q, {
    depth: 0.94,
    bevelEnabled: true,
    bevelSize: 0.012,
    bevelThickness: 0.03,
    bevelSegments: 2,
    curveSegments: 10,
  });
  x.translate(0, 0, -0.47);
  x.applyMatrix4(
    new T.Matrix4().set(0, 0, 1, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1),
  );
  return x;
};
function strap(c, m, K) {
  const half = new T.Group();
  if (c.strap === "oak" || c.strap === "naut") {
    const oak = c.strap === "oak",
      pitch = oak ? 0.2 : 0.16,
      n = Math.floor(2.3 / pitch),
      A = [],
      B = [],
      wd = (s) => 1.27 - 0.4 * Math.min(1, s / 1.9),
      z0 = -0.03;
    for (let i = 0; i < n; i++) {
      const s = (i + 0.5) * pitch - 0.02,
        p = at(s),
        w = wd(s),
        put = (l, x, ww, h, dz = 0) =>
          l.push(
            M4(
              x * w,
              p.y + 0.03,
              p.z + z0 + dz,
              -p.a,
              0,
              0,
              ww * w,
              h * pitch,
              1,
            ),
          );
      if (oak) {
        const p2 = at(s + pitch / 2),
          y = (l, x) =>
            l.push(
              M4(
                x * w,
                p2.y + 0.03,
                p2.z + z0 - 0.006,
                -p2.a,
                0,
                0,
                0.2 * w,
                pitch * 0.42,
                1,
              ),
            );
        put(A, 0, 0.98, 0.66);
        y(B, -0.125);
        y(B, 0.125);
      } else {
        for (const k of [-1, 1]) put(A, k * 0.34, 0.3, 0.95);
        put(B, 0, 0.36, 0.86, 0.006);
      }
    }
    const g = once("lk", linkGeo);
    half.add(inst(g, m.link, A), inst(g, m.polish, B));
  } else if (c.strap === "steel") {
    const pitch = 0.205,
      n = 11,
      C = [],
      O = [];
    for (let i = 0; i < n; i++) {
      const s = 0.02 + (i + 0.5) * pitch,
        p = at(s),
        w = width(s);
      C.push(M4(0, p.y, p.z, -p.a, 0, 0, w * 0.4, pitch * 0.95, 1));
      for (const k of [-1, 1])
        O.push(
          M4(
            k * w * 0.355,
            p.y,
            p.z - 0.004,
            -p.a,
            0,
            0,
            w * 0.28,
            pitch * 0.95,
            1,
          ),
        );
    }
    const g = once("link", () => linkGeo());
    half.add(inst(g, c.flatmid ? m.link : m.polish, C), inst(g, m.link, O));
    const e = new T.Mesh(
      once("end", () => {
        const s = new T.Shape();
        s.moveTo(-0.485, 1.24);
        s.lineTo(0.485, 1.24);
        s.lineTo(0.485, 0.93);
        s.absarc(0, 0, 1.0, Math.acos(0.485), PI - Math.acos(0.485), false);
        s.closePath();
        return ext(s, 0.12, 0.012, 24);
      }),
      m.brushed,
    );
    e.position.z = -0.11;
    half.add(e);
  } else {
    const lm = new T.MeshPhysicalMaterial({
      color: c.leather,
      roughness: c.strap === "rubber" ? 0.62 : 0.5,
      bumpMap: c.strap === "rubber" ? null : K.leather,
      bumpScale: 1.6,
      clearcoat: c.strap === "rubber" ? 0 : 0.25,
      clearcoatRoughness: 0.45,
      sheen: 0.4,
      sheenRoughness: 0.5,
      sheenColor: c.leather,
    });
    m.all.push(lm);
    half.add(
      new T.Mesh(
        once("rib" + c.strap, () =>
          ribbon(c.strap === "rubber" ? 0.075 : 0.06, 0.05),
        ),
        lm,
      ),
    );
    if (c.strap === "rubber") {
      const L = [];
      for (let i = 0; i < 9; i++) {
        const p = at(0.35 + i * 0.16),
          h = 0.075 + 0.05 * Math.max(0, 1 - p.s / 1.1);
        L.push(
          M4(
            0,
            p.y + Math.sin(p.a) * h,
            p.z + Math.cos(p.a) * h,
            -p.a,
            0,
            0,
            width(p.s) * 0.62,
            0.05,
            1,
          ),
        );
      }
      const gm = new T.MeshStandardMaterial({
        color: new T.Color(c.leather).multiplyScalar(0.25),
        roughness: 0.9,
      });
      m.all.push(gm);
      half.add(
        inst(
          once("groove", () => new RoundedBoxGeometry(1, 1, 0.012, 2, 0.006)),
          gm,
          L,
        ),
      );
    } else {
      const L = [];
      for (let s = 0.16; s < 2.3; s += 0.062)
        for (const k of [-1, 1]) {
          const p = at(s),
            w = width(s),
            h = (0.06 + 0.05 * Math.max(0, 1 - s / 1.1)) * 0.9;
          L.push(
            M4(
              k * w * 0.445,
              p.y + Math.sin(p.a) * h,
              p.z + Math.cos(p.a) * h,
              -p.a,
              0,
              0.12 * k,
            ),
          );
        }
      const sm = new T.MeshStandardMaterial({
        color: c.stitch,
        roughness: 0.8,
      });
      m.all.push(sm);
      half.add(
        inst(
          once("st", () => new T.CapsuleGeometry(0.0085, 0.032, 3, 6)),
          sm,
          L,
        ),
      );
    }
  }
  const g = new T.Group(),
    b = half.clone();
  b.rotation.z = PI;
  g.add(half, b);
  g.userData = { a: half, b };
  return g;
}

function movement(m, K) {
  const g = new T.Group(),
    spin = [];
  const plate = new T.Mesh(
    once("plate", () => {
      const x = lathe(
        [
          [0, 0],
          [0.79, 0],
          [0.8, -0.01],
          [0.8, -0.07],
          [0, -0.07],
        ],
        0.006,
      );
      const p = x.attributes.position,
        u = x.attributes.uv;
      for (let i = 0; i < p.count; i++)
        u.setXY(i, 0.5 + p.getX(i) / 1.6, 0.5 + p.getY(i) / 1.6);
      return x;
    }),
    m.plate,
  );
  g.add(plate);
  const put = (r, n, x, y, z, sp, mat, w) => {
    const o = new T.Mesh(
      once(`g${r}${n}`, () =>
        ext(gear(r, n, 0.022, 0.03, sp), 0.02, 0.003, 10),
      ),
      mat,
    );
    o.position.set(x, y, z);
    o.userData.w = w;
    g.add(o);
    spin.push(o);
    const p = new T.Mesh(
      once("pin", () =>
        lathe(
          [
            [0, 0.05],
            [0.018, 0.045],
            [0.02, 0],
            [0.02, -0.03],
          ],
          0.003,
          20,
        ),
      ),
      m.polish,
    );
    p.position.set(x, y, z + 0.015);
    g.add(p);
  };
  put(0.3, 60, 0.0, 0.02, 0.03, 5, m.gold, 0.12);
  put(0.21, 42, 0.36, 0.3, 0.055, 4, m.gold, -0.35);
  put(0.16, 32, 0.02, 0.5, 0.03, 4, m.gold, 0.6);
  put(0.26, 52, -0.42, 0.27, 0.02, 5, m.gold, -0.2);
  put(0.12, 15, 0.5, -0.06, 0.05, 3, m.polish, 1.6);
  // bridge with stripes
  const bs = new T.Shape();
  bs.absarc(0, 0, 0.77, PI * 1.02, PI * 1.55, false);
  bs.bezierCurveTo(0.05, -0.45, 0.02, -0.33, -0.1, -0.3);
  bs.bezierCurveTo(-0.35, -0.24, -0.5, -0.1, -0.768, -0.05);
  const br = new T.Mesh(
    once("bridge", () => ext(bs, 0.055, 0.012, 40)),
    m.stripe,
  );
  br.position.z = 0.02;
  g.add(br);
  const b2 = new T.Shape();
  b2.absarc(0, 0, 0.77, PI * 0.16, PI * 0.44, false);
  b2.bezierCurveTo(0.1, 0.62, 0.2, 0.66, 0.3, 0.52);
  b2.bezierCurveTo(0.45, 0.42, 0.6, 0.42, 0.68, 0.36);
  const br2 = new T.Mesh(
    once("bridge2", () => ext(b2, 0.05, 0.012, 40)),
    m.stripe,
  );
  br2.position.z = 0.06;
  g.add(br2);
  // balance
  const bal = new T.Group();
  const rim = new T.Shape();
  rim.absarc(0, 0, 0.2, 0, 7, false);
  for (const k of [0, PI]) {
    const h = new T.Path();
    h.absarc(0, 0, 0.172, 0.12 + k, PI - 0.12 + k, false);
    h.lineTo(-Math.cos(k) * 0.02, Math.sin(k + 0.6) * 0.02);
    rim.holes.push(h);
  }
  bal.add(
    new T.Mesh(
      once("bal", () => ext(rim, 0.028, 0.004, 48)),
      m.gold,
    ),
  );
  const sp = [];
  for (let i = 0; i <= 220; i++) {
    const a = (i / 220) * 7 * 2 * PI,
      r = 0.025 + (i / 220) * 0.105;
    sp.push(new T.Vector3(Math.cos(a) * r, Math.sin(a) * r, 0.05));
  }
  bal.add(
    new T.Mesh(
      once(
        "spring",
        () => new T.TubeGeometry(new T.CatmullRomCurve3(sp), 420, 0.0028, 5),
      ),
      m.blue,
    ),
  );
  bal.position.set(0.3, -0.42, 0.05);
  g.add(bal);
  const ruby = [],
    scr = [];
  for (const [x, y, z] of [
    [0, 0.02, 0.075],
    [0.36, 0.3, 0.1],
    [0.02, 0.5, 0.075],
    [-0.42, 0.27, 0.07],
    [0.3, -0.42, 0.11],
    [-0.35, -0.42, 0.095],
    [0.5, -0.06, 0.09],
  ])
    ruby.push(M4(x, y, z));
  for (const [x, y, z] of [
    [-0.62, -0.25, 0.09],
    [-0.15, -0.62, 0.09],
    [-0.2, -0.42, 0.09],
    [0.12, 0.7, 0.125],
    [0.58, 0.45, 0.125],
    [0.66, -0.3, 0.005],
    [-0.66, 0.0, 0.005],
    [-0.2, 0.7, 0.005],
  ])
    scr.push(M4(x, y, z, 0, 0, rnd() * 3));
  g.add(
    inst(
      once("ruby", () =>
        lathe(
          [
            [0, 0.012],
            [0.028, 0.01],
            [0.034, 0],
            [0.034, -0.01],
          ],
          0.003,
          24,
        ),
      ),
      m.ruby,
      ruby,
    ),
    inst(
      once("ring", () =>
        lathe(
          [
            [0.034, 0.012],
            [0.052, 0.01],
            [0.054, -0.01],
          ],
          0.003,
          24,
        ),
      ),
      m.gold,
      ruby,
    ),
  );
  g.add(
    inst(
      once("screw", () =>
        lathe(
          [
            [0, 0.014],
            [0.03, 0.013],
            [0.036, 0.004],
            [0.036, -0.01],
          ],
          0.004,
          24,
        ),
      ),
      m.blue,
      scr,
    ),
    inst(
      once("slot", () => {
        const b = new T.BoxGeometry(0.058, 0.008, 0.004);
        b.translate(0, 0, 0.0135);
        return b;
      }),
      m.dark,
      scr,
    ),
  );
  g.userData = { spin, bal };
  return g;
}

export function makeWatch(c, env, K) {
  const E = { envMap: env, envMapIntensity: 1 },
    P = (o) => {
      const x = new T.MeshPhysicalMaterial({ ...E, ...o });
      m.all.push(x);
      return x;
    },
    m = { all: [] };
  const sc = c.metal ?? "#d9dcdf",
    gc = "#e2b265";
  m.polish = P({ color: sc, metalness: 1, roughness: 0.13 });
  m.brushed = P({
    color: sc,
    metalness: 1,
    roughness: 0.36,
    roughnessMap: K.brush,
    bumpMap: K.brush,
    bumpScale: 0.25,
    anisotropy: 0.6,
  });
  m.satin = P({ color: sc, metalness: 1, roughness: 0.27 });
  m.link = P({ color: sc, metalness: 1, roughness: 0.3 });
  m.gold = P({ color: gc, metalness: 1, roughness: 0.16 });
  m.plate = P({
    color: "#c9c6bf",
    metalness: 1,
    roughness: 0.38,
    bumpMap: K.perl,
    bumpScale: 0.12,
  });
  m.stripe = P({ color: "#d6d3cc", metalness: 1, roughness: 0.24 });
  m.stripe.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vP;")
      .replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nvP=position;",
      );
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vP;")
      .replace(
        "#include <normal_fragment_maps>",
        "#include <normal_fragment_maps>\nfloat gs=fract((vP.x*.8+vP.y*.6)/.085);normal=normalize(normal+vec3(.8,.6,0.)*(gs-.5)*.32);",
      );
  };
  m.ruby = P({
    color: "#b3002d",
    roughness: 0.05,
    clearcoat: 1,
    emissive: "#40000c",
  });
  m.blue = P({ color: "#1c3fb0", metalness: 1, roughness: 0.18 });
  m.dark = P({ color: "#0a0a0c", roughness: 0.6 });
  m.lume = P({
    color: "#f3f6ee",
    roughness: 0.6,
    emissive: "#dfe8d8",
    emissiveIntensity: 0.12,
  });
  m.idx = c.gold ? m.gold : m.polish;
  m.acc = P({ color: c.acc ?? "#ffffff", roughness: 0.3, clearcoat: 0.6 });
  const W = new T.Group(),
    L = {};
  const layer = (n) => {
      const g = new T.Group();
      W.add(g);
      return (L[n] = g);
    },
    add = (g, geom, mat, z = 0) => {
      const x = new T.Mesh(geom, mat);
      x.position.z = z;
      g.add(x);
      return x;
    };
  L.strap = strap(c, m, K);
  W.add(L.strap);
  let g = layer("back");
  add(g, geo.back(), m.brushed, -0.2);
  L.move = movement(m, K);
  W.add(L.move);
  L.move.userData.z = -0.125;
  g = layer("case");
  const shp = c.shape ?? "oyster";
  if (shp === "oyster" || shp === "astro") {
    add(g, shp === "astro" ? geo.wall() : geo.mid(), m.polish);
    for (const k of ["lug", "lugM"])
      for (const a of [0, PI])
        add(g, geo[k](), shp === "astro" ? m.polish : m.satin).rotation.z = a;
  } else add(g, shp === "oak" ? geo.barrel() : geo.ears(), m.satin);
  const ear = shp === "naut" ? 0.07 : 0,
    cr = add(g, geo.crown(), m.polish);
  cr.position.set(1.02 + ear, 0, -0.01);
  const cc = add(g, geo.crownCap(), m.polish);
  cc.position.set(1.155 + ear, 0, -0.01);
  if (c.guard) {
    add(g, geo.guard(), m.satin);
    add(
      g,
      once("guard2", () => flip(geo.guard().clone().scale(1, -1, 1))),
      m.satin,
    );
  }
  if (c.subs)
    for (const y of [0.45, -0.45]) {
      const p = add(
        g,
        once("push", () => {
          const q = lathe(
            [
              [0, 0.1],
              [0.06, 0.1],
              [0.07, 0.09],
              [0.07, 0.03],
              [0.045, 0.03],
              [0.045, -0.06],
            ],
            0.006,
            32,
          );
          q.rotateY(PI / 2);
          return q;
        }),
        m.polish,
      );
      p.position.set(0.98 * Math.cos(Math.asin(0.45)) + 0.05, y, -0.01);
      p.rotation.z = Math.asin(y);
    }
  g = layer("dial");
  const dt = dialTex(c);
  const plain = c.matte || c.relief || c.stars,
    dm = P({
      map: dt,
      metalness: c.matte ? 0 : c.stars ? 0.2 : c.relief ? 0.6 : 0.7,
      roughness: c.matte ? 0.5 : c.relief ? 0.36 : 0.34,
      anisotropy: plain ? 0 : 0.85,
      anisotropyMap: plain ? null : K.circ,
      bumpMap: c.relief ? relief(c.relief) : null,
      bumpScale: c.relief ? 1.1 : 0,
      clearcoat: 0.35,
      clearcoatRoughness: 0.12,
    });
  add(g, geo.dial(), dm, 0.05);
  add(g, geo.dialEdge(), m.brushed, 0.05);
  if (shp !== "astro") add(g, geo.rehaut(), m.brushed, 0.05);
  m.brushed.side = T.DoubleSide;
  const H = new T.Group(),
    Mi = new T.Group(),
    S = new T.Group();
  let orbit = null;
  if (shp === "astro") {
    g = layer("hands");
    orbit = new T.Group();
    orbit.position.z = 0.12;
    g.add(orbit);
    g.userData.z = 0;
    add(
      orbit,
      once("hub", () =>
        lathe(
          [
            [0, 0.2],
            [0.05, 0.19],
            [0.07, 0.13],
            [0.13, 0.1],
            [0.15, 0.0],
            [0.15, -0.06],
          ],
          0.01,
          64,
        ),
      ),
      m.polish,
    );
    add(
      orbit,
      once("hubg", () => ext(gear(0.27, 54, 0.02, 0.03, 6), 0.02, 0.003, 10)),
      m.gold,
      0.0,
    );
    const arm = once("arm", () => {
      const q = poly([
        [-0.03, 0.05],
        [0.03, 0.05],
        [0.018, 0.42],
        [-0.018, 0.42],
      ]);
      return ext(q, 0.03, 0.01);
    });
    const seat = [0, 1, 2, 3].map((k) => {
      const a = new T.Group();
      a.rotation.z = (k * PI) / 2 + 0.5;
      orbit.add(a);
      add(a, arm, m.polish, 0.05);
      const t = new T.Group();
      t.position.set(0, 0.52, 0.13);
      a.add(t);
      return t;
    });
    // 1 the time
    const cl = new T.Group();
    seat[0].add(cl);
    add(
      cl,
      once("ad", () => new T.CircleGeometry(0.255, 64)),
      P({
        map: texOf(
          canvas(512, 512, (x) => {
            x.fillStyle = "#f4efe6";
            x.fillRect(0, 0, 512, 512);
            x.translate(256, 256);
            x.fillStyle = "#15110d";
            x.textAlign = "center";
            x.textBaseline = "middle";
            x.font = "500 66px Frk";
            ["XII", "III", "VI", "IX"].forEach((t, i) => {
              const a = (i * PI) / 2;
              x.fillText(t, Math.sin(a) * 178, -Math.cos(a) * 178);
            });
            for (let i = 0; i < 60; i++) {
              x.save();
              x.rotate((i / 60) * 2 * PI);
              x.fillRect(-(i % 5 ? 1 : 3), -244, i % 5 ? 2 : 6, 18);
              x.restore();
            }
          }),
        ),
        roughness: 0.4,
        clearcoat: 0.5,
      }),
      0.012,
    );
    add(
      cl,
      once("ar", () =>
        lathe(
          [
            [0.255, 0],
            [0.285, 0],
            [0.285, 0.03],
            [0.265, 0.045],
            [0.25, 0.03],
            [0.25, 0],
          ],
          0.006,
          72,
        ),
      ),
      m.polish,
    );
    H.add(
      new T.Mesh(
        once("ah", () =>
          ext(
            poly([
              [-0.013, -0.04],
              [0.013, -0.04],
              [0.011, 0.11],
              [0, 0.135],
              [-0.011, 0.11],
            ]),
            0.006,
            0.002,
          ),
        ),
        m.blue,
      ),
    );
    Mi.add(
      new T.Mesh(
        once("am", () =>
          ext(
            poly([
              [-0.009, -0.05],
              [0.009, -0.05],
              [0.007, 0.18],
              [0, 0.205],
              [-0.007, 0.18],
            ]),
            0.006,
            0.002,
          ),
        ),
        m.blue,
      ),
    );
    H.position.z = 0.02;
    Mi.position.z = 0.032;
    cl.add(H, Mi, S);
    // 2 globe, 3 tourbillon, 4 stone
    const gl = add(
      seat[1],
      once("glb", () => new T.SphereGeometry(0.15, 48, 32)),
      P({ map: earth(), roughness: 0.25, clearcoat: 1 }),
      0.04,
    );
    const tb = new T.Group();
    seat[2].add(tb);
    tb.position.z = 0.05;
    const ring = once("tor", () => new T.TorusGeometry(0.2, 0.011, 12, 72));
    const r1 = add(tb, ring, m.polish),
      r2 = add(tb, ring, m.polish);
    r2.rotation.x = PI / 2;
    r1.scale.setScalar(1.06);
    add(
      tb,
      once("tba", () => ext(gear(0.14, 28, 0.016, 0.02, 3), 0.018, 0.003, 8)),
      m.gold,
    );
    const bw = add(
      tb,
      once("tbb", () => new T.TorusGeometry(0.105, 0.012, 10, 48)),
      m.blue,
      0.05,
    );
    void bw;
    add(
      tb,
      once("tbp", () => new T.CylinderGeometry(0.01, 0.01, 0.4, 10)),
      m.polish,
    );
    const st = add(
      seat[3],
      once("gem", () => new T.IcosahedronGeometry(0.145, 2)),
      P({
        color: "#ffffff",
        metalness: 0.9,
        roughness: 0.02,
        flatShading: true,
        iridescence: 1,
        iridescenceIOR: 2,
        envMapIntensity: 1.5,
      }),
      0.05,
    );
    orbit.userData = { cl, gl, tb, st, seat };
    for (const o of [gl, st])
      add(
        o.parent,
        once("cup", () =>
          lathe(
            [
              [0.03, 0.0],
              [0.1, 0.03],
              [0.11, 0.05],
              [0.1, 0.05],
              [0.03, 0.02],
            ],
            0.004,
            40,
          ),
        ),
        m.polish,
        -0.1,
      );
    g = layer("bezel");
    add(
      g,
      once("abz", () =>
        lathe(
          [
            [0.985, 0],
            [0.985, 0.03],
            [0.93, 0.07],
            [0.87, 0.07],
            [0.865, 0],
          ],
          0.012,
        ),
      ),
      m.polish,
      0.135,
    );
  } else {
    const I = [],
      N = [],
      D = [];
    for (let i = 0; i < 12; i++) {
      const a = -(i / 12) * 2 * PI + PI / 2,
        q = i % 3 === 0;
      if ((c.subs && q && i) || (c.date && i === 3)) continue;
      if (c.dots && i % 3) {
        D.push(M4(Math.cos(a) * 0.63, Math.sin(a) * 0.63, 0.052));
        continue;
      }
      if (c.dots && !i) {
        add(g, geo.tri(), m.idx, 0.052).position.y = 0.61;
        add(g, geo.triL(), m.lume, 0.0735).position.y = 0.61;
        continue;
      }
      const l = c.dots ? 0.19 : c.subs ? 0.12 : 0.17,
        r = 0.715 - l / 2,
        ww = c.dots ? 0.075 : c.subs ? 0.04 : 0.056,
        dbl = i === 0 && c.dbl ? [-0.036, 0.036] : [0];
      for (const d of dbl) {
        const x = Math.cos(a) * r - Math.sin(a) * d,
          y = Math.sin(a) * r + Math.cos(a) * d;
        I.push(M4(x, y, 0.068, 0, 0, a - PI / 2, ww, l, 1));
        N.push(M4(x, y, 0.0855, 0, 0, a - PI / 2, ww * 0.55, l * 0.84, 1));
      }
    }
    g.add(
      inst(
        once("ix", () => new RoundedBoxGeometry(1, 1, 0.034, 2, 0.012)),
        m.idx,
        I,
      ),
      inst(
        once("ixl", () => new T.BoxGeometry(1, 1, 0.003)),
        m.lume,
        N,
      ),
    );
    if (D.length)
      g.add(
        inst(geo.dot(), m.idx, D),
        inst(
          geo.dotL(),
          m.lume,
          D.map((q) => q.clone().multiply(M4(0, 0, 0.0205))),
        ),
      );
    if (c.subs)
      for (const [x, y, k] of [
        [-0.37, 0, 0],
        [0.37, 0, 1],
        [0, -0.37, 2],
      ]) {
        add(g, geo.sub(), m.polish, 0.05).position.set(x, y, 0.05);
        const h = add(g, geo.small(), m.dark);
        h.position.set(x, y, 0.064);
        (g.userData.sub ??= [])[k] = h;
        add(g, geo.cap(), m.idx).position.set(x, y, 0.068);
        g.children.at(-1).scale.setScalar(0.45);
      }
    g = layer("hands");
    if (c.dots) {
      for (const k of ["mh", "mr", "mt"]) H.add(new T.Mesh(geo[k](), m.idx));
      add(H, geo.ml3(), m.lume, 0.0185);
      Mi.add(new T.Mesh(geo.min(), m.idx));
      add(Mi, geo.ml(), m.lume, 0.0185);
    } else {
      H.add(new T.Mesh(geo.sh(), m.idx));
      add(H, geo.shL(), m.lume, 0.0185);
      Mi.add(new T.Mesh(geo.sm(), m.idx));
      add(Mi, geo.smL(), m.lume, 0.0175);
    }
    S.add(new T.Mesh(geo.sec(), m.idx));
    if (c.dots) {
      const q = add(S, geo.dot(), m.idx, 0.002);
      q.position.y = 0.52;
      q.scale.set(0.62, 0.62, 0.5);
      const l = add(S, geo.dotL(), m.lume, 0.013);
      l.position.y = 0.52;
      l.scale.setScalar(0.62);
    }
    H.position.z = 0.1;
    Mi.position.z = 0.132;
    S.position.z = 0.16;
    add(g, geo.cap(), m.idx, 0.158);
    g.add(H, Mi, S);
    g = layer("bezel");
    if (shp === "oak") {
      add(g, geo.oak(), m.satin, 0.105);
      const q = [];
      for (let i = 0; i < 8; i++) {
        const a = ((i + 0.5) * PI) / 4;
        q.push(M4(Math.cos(a) * 0.945, Math.sin(a) * 0.945, 0.186, 0, 0, a));
      }
      g.add(
        inst(geo.hex(), m.polish, q),
        inst(
          once("hs", () => {
            const b = new T.BoxGeometry(0.012, 0.07, 0.003);
            b.translate(0, 0, 0.0185);
            return b;
          }),
          m.dark,
          q,
        ),
      );
    } else if (shp === "naut") add(g, geo.naut(), m.satin, 0.105);
    else if (c.subs)
      add(
        g,
        geo.tach(),
        P({
          map: tachTex(),
          roughness: 0.14,
          clearcoat: 1,
          clearcoatRoughness: 0.03,
        }),
        0.125,
      );
    else {
      add(g, geo.coin(), m.polish, 0.13);
      add(
        g,
        geo.insert(),
        P({
          map: insertTex(c),
          roughness: 0.16,
          clearcoat: 1,
          clearcoatRoughness: 0.03,
        }),
        0.197,
      );
    }
  }
  g = layer("glass");
  const gm = P({
    color: "#ffffff",
    metalness: 0,
    roughness: 0.015,
    transparent: true,
    opacity: 0.07,
    specularIntensity: 1,
    ior: 1.5,
    envMapIntensity: 0.75,
    depthWrite: false,
  });
  add(
    g,
    shp === "astro" ? geo.domeg() : geo.glass(),
    gm,
    shp === "astro" ? 0.1 : 0.21,
  ).renderOrder = 5;
  L.glassMat = gm;
  if (c.dots)
    add(
      g,
      once("cyc", () => {
        const s = new T.Shape(),
          a = 0.115,
          b = 0.085,
          q = 0.03;
        s.moveTo(-a + q, -b);
        s.lineTo(a - q, -b);
        s.quadraticCurveTo(a, -b, a, -b + q);
        s.lineTo(a, b - q);
        s.quadraticCurveTo(a, b, a - q, b);
        s.lineTo(-a + q, b);
        s.quadraticCurveTo(-a, b, -a, b - q);
        s.lineTo(-a, -b + q);
        s.quadraticCurveTo(-a, -b, -a + q, -b);
        return ext(s, 0.012, 0.012);
      }),
      gm,
      0.25,
    ).position.x = 0.585;
  for (const x of m.all) {
    x.envMap = env;
  }
  const sh = new T.Mesh(
    geo.shade(),
    new T.MeshBasicMaterial({
      map: K.shade,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    }),
  );
  sh.position.set(0.28, -0.35, -1.5);
  sh.scale.set(4.4, 6.6, 1);
  sh.renderOrder = -1;
  return {
    shade: sh,
    g: W,
    L,
    m,
    H,
    M: Mi,
    S,
    sub: L.dial.userData.sub,
    orbit: orbit?.userData && orbit,
    move: L.move.userData,
    c,
  };
}
