import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { stone, canvas, tex, seed } from "./room.js";
// One hall to walk in. Light on walls and ceiling is painted into the pictures; the floor mirrors a second copy below it.
import { HX, ZB, ZF, LOUNGE } from "./walk.js";
export const TOP = 4.4;
const L = ZF - ZB,
  MZ = (ZF + ZB) / 2;
const basic = (o) => new T.MeshBasicMaterial({ fog: false, ...o });

function lid(cars) {
  const [c, x] = canvas(768, 768),
    X = (v) => ((v + HX) / (2 * HX)) * 768,
    Z = (v) => ((v - ZB) / L) * 768;
  x.fillStyle = "#2a2019";
  x.fillRect(0, 0, 768, 768);
  x.globalCompositeOperation = "lighter";
  const pool = (u, v, r, a) => {
    const g = x.createRadialGradient(X(u), Z(v), 0, X(u), Z(v), r);
    g.addColorStop(0, `rgba(150,108,66,${a})`);
    g.addColorStop(1, "rgba(0,0,0,0)");
    x.fillStyle = g;
    x.fillRect(0, 0, 768, 768);
  };
  for (const [u, v] of cars)
    for (const [a, b] of [
      [-2.6, -1.4],
      [2.6, -1.4],
      [-2.6, 1.4],
      [2.6, 1.4],
    ])
      pool(u + a, v + b, 80, 0.42);
  for (let z = -4; z < ZF - 1; z += 3) pool(0, z, 90, 0.25);
  for (const [a, b, w, h, p] of [
    [0, 0, 768, 34, "y"],
    [0, 0, 34, 768, "x"],
    [734, 0, 34, 768, "-x"],
  ]) {
    const g =
      p === "y"
        ? x.createLinearGradient(0, 0, 0, 34)
        : p === "x"
          ? x.createLinearGradient(0, 0, 34, 0)
          : x.createLinearGradient(768, 0, 734, 0);
    g.addColorStop(0, "rgba(170,122,74,.8)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    x.fillStyle = g;
    x.fillRect(a, b, w, h);
  }
  const t = tex(c);
  t.flipY = false;
  return t;
}

function dusk() {
  // the street outside at dusk, out of focus
  const [c, x] = canvas(2048, 360),
    r = seed(41);
  let g = x.createLinearGradient(0, 0, 0, 360);
  g.addColorStop(0, "#0b1426");
  g.addColorStop(0.45, "#2b3550");
  g.addColorStop(0.68, "#8a5a45");
  g.addColorStop(0.76, "#4a3230");
  g.addColorStop(1, "#15100f");
  x.fillStyle = g;
  x.fillRect(0, 0, 2048, 360);
  x.filter = "blur(5px)";
  for (let u = -40; u < 2080;) {
    const w = 50 + r() * 130,
      h = 50 + r() * 150;
    x.fillStyle = `rgba(${16 + r() * 10},${17 + r() * 10},${26 + r() * 12},.94)`;
    x.fillRect(u, 270 - h, w, h + 20);
    for (let k = 0; k < (w * h) / 900; k++) {
      x.fillStyle = `rgba(255,${190 + r() * 40},${120 + r() * 60},${0.15 + r() * 0.5})`;
      x.fillRect(u + 6 + r() * (w - 14), 276 - h + r() * (h - 14), 5, 7);
    }
    u += w + r() * 24;
  }
  x.filter = "blur(2px)";
  x.globalCompositeOperation = "lighter";
  for (let k = 0; k < 90; k++) {
    const u = r() * 2048,
      v = 262 + r() * 60,
      a = 4 + r() * 13;
    x.fillStyle = [
      "rgba(255,170,90,.32)",
      "rgba(255,90,60,.26)",
      "rgba(255,235,200,.3)",
    ][(r() * 3) | 0];
    x.beginPath();
    x.arc(u, v, a, 0, 7);
    x.fill();
  }
  return tex(c);
}

export function hall(cars) {
  const G = new T.Group(),
    low = new T.Group();
  low.scale.y = -1;
  const both = (m) => {
      G.add(m);
      low.add(m.clone());
      return m;
    },
    box = (w, h, d, x, y, z, ry = 0) => {
      const g = new T.BoxGeometry(w, h, d);
      if (ry) g.rotateY(ry);
      g.translate(x, y, z);
      return g;
    },
    merged = (l, m) => both(new T.Mesh(mergeGeometries(l), m));
  const slab = basic({ map: stone(9) }),
    panel = (w, x, z, ry) => {
      const g = new T.PlaneGeometry(w, TOP);
      g.rotateY(ry);
      g.translate(x, TOP / 2, z);
      return g;
    };
  // stone behind every car, walnut everywhere else
  const stones = [panel(11, 0, ZB + 0.12, 0)],
    backs = [
      panel(2 * HX, 0, ZB, 0),
      panel(L, -HX, MZ, Math.PI / 2),
      panel(L, HX, MZ, -Math.PI / 2),
    ],
    fins = [],
    strips = [],
    gaps = { "-1": [], 1: [] };
  for (const [x, z] of cars)
    if (Math.abs(x) > 3) {
      const s = Math.sign(x);
      stones.push(panel(7.4, s * (HX - 0.12), z, (-s * Math.PI) / 2));
      gaps[s].push(z);
    }
  stones.push(panel(6.4, HX - 0.12, LOUNGE[1], -Math.PI / 2));
  gaps[1].push(LOUNGE[1]);
  merged(stones, slab);
  {
    const [c, x] = canvas(16, 256),
      g = x.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, "#7a5431");
    g.addColorStop(0.3, "#2f2015");
    g.addColorStop(0.8, "#1c130d");
    g.addColorStop(1, "#5e3f24");
    x.fillStyle = g;
    x.fillRect(0, 0, 16, 256);
    merged(backs, basic({ map: tex(c) }));
  }
  for (let x = -HX + 0.2; x < HX; x += 0.2)
    if (Math.abs(x) > 5.55)
      fins.push(box(0.05, TOP, 0.2, x, TOP / 2, ZB + 0.1));
  for (const s of [-1, 1])
    for (let z = ZB + 0.2; z < ZF; z += 0.2)
      if (
        !gaps[s].some(
          (q) => Math.abs(q - z) < (q === LOUNGE[1] && s > 0 ? 3.25 : 3.75),
        )
      )
        fins.push(box(0.2, TOP, 0.05, s * (HX - 0.1), TOP / 2, z));
  merged(
    fins,
    new T.MeshStandardMaterial({
      color: "#5a4029",
      metalness: 0.55,
      roughness: 0.45,
      envMapIntensity: 0.8,
    }),
  );
  // light: the foot and head of the walls, a frame above each car, a line down the aisle
  for (const y of [0.02, TOP - 0.02]) {
    strips.push(box(2 * HX, 0.02, 0.03, 0, y, ZB + 0.24));
    for (const s of [-1, 1])
      strips.push(box(0.03, 0.02, L, s * (HX - 0.24), y, MZ));
  }
  const w = 6,
    d = 3.6,
    t = 0.12;
  for (const [x, z] of cars)
    for (const [a, b, u, v] of [
      [w, t, 0, -d / 2],
      [w, t, 0, d / 2],
      [t, d, -w / 2, 0],
      [t, d, w / 2, 0],
    ])
      strips.push(box(a, 0.05, b, x + u, TOP - 0.22, z + v));
  strips.push(
    box(0.1, 0.05, ZF - 8, 0, TOP - 0.22, (ZF - 4) / 2),
    box(3.6, 0.05, 0.08, LOUNGE[0], TOP - 0.22, LOUNGE[1]),
  );
  merged(strips, basic({ color: new T.Color("#ffcf90").multiplyScalar(1.25) }));
  const top = new T.PlaneGeometry(2 * HX, L);
  top.rotateX(Math.PI / 2);
  top.translate(0, TOP, MZ);
  both(new T.Mesh(top, basic({ map: lid(cars) })));
  // the street side
  both(new T.Mesh(panel(2 * HX, 0, ZF, Math.PI), basic({ map: dusk() })));
  const bars = [];
  for (let x = -HX; x <= HX + 0.1; x += 3.25)
    bars.push(box(0.09, TOP, 0.16, x, TOP / 2, ZF - 0.08));
  bars.push(
    box(2 * HX, 0.14, 0.18, 0, 0.07, ZF - 0.08),
    box(2 * HX, 0.2, 0.2, 0, TOP - 0.1, ZF - 0.08),
    box(2 * HX, 0.07, 0.14, 0, 3.1, ZF - 0.08),
  );
  merged(
    bars,
    new T.MeshStandardMaterial({
      color: "#17120e",
      metalness: 0.7,
      roughness: 0.4,
    }),
  );
  // the lounge
  const [lx, lz] = LOUNGE,
    soft = (w, h, d, x, y, z, r = 0.07) => {
      const g = new RoundedBoxGeometry(w, h, d, 3, r);
      g.translate(x, y, z);
      return g;
    },
    chair = (x, z, a) => {
      const g = mergeGeometries([
        soft(0.84, 0.22, 0.8, 0, 0.38, 0.02),
        soft(0.84, 0.56, 0.2, 0, 0.6, -0.36, 0.09),
        soft(0.17, 0.38, 0.86, -0.47, 0.45, 0, 0.08),
        soft(0.17, 0.38, 0.86, 0.47, 0.45, 0, 0.08),
      ]);
      g.rotateY(a);
      g.translate(x, 0, z);
      return g;
    },
    sofa = mergeGeometries([
      soft(2.5, 0.24, 0.9, 0, 0.38, 0),
      soft(2.5, 0.56, 0.22, 0, 0.62, -0.4, 0.09),
      soft(0.2, 0.42, 0.95, -1.3, 0.46, 0, 0.08),
      soft(0.2, 0.42, 0.95, 1.3, 0.46, 0, 0.08),
    ]);
  sofa.rotateY(-Math.PI / 2);
  sofa.translate(lx + 2.3, 0, lz);
  const cast = (m) => {
    m.castShadow = m.receiveShadow = true;
    return m;
  };
  cast(
    merged(
      [
        sofa,
        chair(lx - 1.0, lz - 1.35, 0.9),
        chair(lx - 1.0, lz + 1.35, Math.PI - 0.9),
      ],
      new T.MeshStandardMaterial({
        color: "#6a4524",
        roughness: 0.42,
        side: 2,
      }),
    ),
  );
  const tt = new T.CylinderGeometry(0.62, 0.62, 0.05, 48);
  tt.translate(lx + 0.6, 0.38, lz);
  const tl = new T.CylinderGeometry(0.06, 0.3, 0.36, 32);
  tl.translate(lx + 0.6, 0.18, lz);
  cast(
    merged(
      [tt, tl],
      new T.MeshStandardMaterial({ color: "#241710", roughness: 0.3 }),
    ),
  );
  const rug = new T.Mesh(
    new T.CircleGeometry(2.75, 72),
    new T.MeshStandardMaterial({
      color: "#5d4d3f",
      roughness: 0.95,
      envMapIntensity: 0.3,
    }),
  );
  rug.rotation.x = -Math.PI / 2;
  rug.position.set(lx + 0.5, 0.008, lz);
  rug.receiveShadow = true;
  rug.renderOrder = 2;
  rug.material.transparent = true;
  G.add(rug);
  const vg = () =>
      new T.LatheGeometry(
        [
          [0, 0],
          [0.16, 0],
          [0.24, 0.16],
          [0.25, 0.36],
          [0.17, 0.62],
          [0.09, 0.76],
          [0.11, 0.84],
        ].map(([a, b]) => new T.Vector2(a, b)),
        40,
      ),
    vases = [],
    pl = [];
  for (const [x, z] of [
    [-4.9, -13.1],
    [4.9, -13.1],
    [12.1, -4.2],
  ]) {
    const g = vg();
    g.translate(x, 0.8, z);
    vases.push(g);
    pl.push(box(0.62, 0.8, 0.62, x, 0.4, z));
  }
  cast(
    merged(
      vases,
      new T.MeshStandardMaterial({
        color: "#a08c72",
        roughness: 0.75,
        side: 2,
      }),
    ),
  );
  cast(
    merged(
      pl,
      new T.MeshStandardMaterial({ color: "#8b7863", roughness: 0.6 }),
    ),
  );
  G.add(low);
  return G;
}
