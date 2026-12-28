import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
// The showroom: one bay per car. Light on the stone is painted into the pictures, so it costs a phone almost nothing.
export const TOP = 3.5,
  BACK = -4.6;
export const seed = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;
export const canvas = (w, h) => {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    return [c, c.getContext("2d")];
  },
  tex = (c, srgb = true) => {
    const t = new T.CanvasTexture(c);
    if (srgb) t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  };

export function stone(W) {
  // travertine slabs, washed by a hidden lamp above and a thin one at the foot
  const H = 820,
    [c, x] = canvas(2048, H),
    r = seed(7),
    px = 2048 / W;
  const cols = 5,
    rows = 3;
  for (let i = 0; i < cols; i++)
    for (let j = 0; j < rows; j++) {
      const sx = (i * 2048) / cols,
        sy = (j * H) / rows,
        sw = 2048 / cols,
        sh = H / rows,
        t = r();
      x.save();
      x.beginPath();
      x.rect(sx, sy, sw, sh);
      x.clip();
      x.fillStyle = `rgb(${190 + t * 12},${172 + t * 12},${146 + t * 13})`;
      x.fillRect(sx, sy, sw, sh);
      for (let k = 0; k < 85; k++) {
        const y = sy + r() * sh,
          a = 3 + r() * 9,
          f = 0.004 + r() * 0.006,
          p = r() * 9,
          dark = r() < 0.6;
        x.strokeStyle = dark
          ? `rgba(120,92,62,${0.03 + r() * 0.1})`
          : `rgba(255,244,222,${0.04 + r() * 0.1})`;
        x.lineWidth = 0.6 + r() * r() * 11;
        x.beginPath();
        for (let q = -10; q <= sw + 10; q += 14)
          x.lineTo(
            sx + q,
            y +
              Math.sin(q * f + p) * a +
              Math.sin(q * f * 3.1 + p * 2) * a * 0.3,
          );
        x.stroke();
      }
      for (let k = 0; k < 130; k++) {
        x.fillStyle = `rgba(84,62,40,${0.1 + r() * 0.28})`;
        const w = 2 + r() * 13;
        x.fillRect(sx + r() * sw, sy + r() * sh, w, 0.8 + r() * 1.8);
      }
      x.restore();
      x.fillStyle = "rgba(48,34,22,.62)";
      x.fillRect(sx, sy, 2, sh);
      x.fillRect(sx, sy, sw, 2);
      x.fillStyle = "rgba(255,244,225,.25)";
      x.fillRect(sx + 2, sy, 1.5, sh);
    }
  x.globalCompositeOperation = "multiply";
  let g = x.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, "#fff3df");
  g.addColorStop(0.16, "#dcc4a3");
  g.addColorStop(0.5, "#94785a");
  g.addColorStop(0.86, "#6c553f");
  g.addColorStop(1, "#8b6d50");
  x.fillStyle = g;
  x.fillRect(0, 0, 2048, H);
  g = x.createLinearGradient(0, 0, 2048, 0);
  g.addColorStop(0, "#8d8178");
  g.addColorStop(0.3, "#fff");
  g.addColorStop(0.7, "#fff");
  g.addColorStop(1, "#8d8178");
  x.fillStyle = g;
  x.fillRect(0, 0, 2048, H);
  x.globalCompositeOperation = "screen";
  g = x.createLinearGradient(0, H, 0, H - 90);
  g.addColorStop(0, "#8a5f34");
  g.addColorStop(1, "#000");
  x.fillStyle = g;
  x.fillRect(0, H - 90, 2048, 90);
  void px;
  return tex(c);
}

function lidTex(W, D) {
  // plaster ceiling, brightest round the floating frame and along the back wall
  const [c, x] = canvas(256, 740),
    px = 256 / W;
  x.fillStyle = "#2c221a";
  x.fillRect(0, 0, 256, 740);
  const at = (z) => ((z - BACK) / D) * 740;
  x.globalCompositeOperation = "lighter";
  for (const [z, a] of [
    [-2.6, 0.5],
    [0.8, 0.5],
    [-0.9, 0.35],
  ])
    for (const u of [-2.6, 0, 2.6]) {
      const X = 128 + u * px,
        Y = at(z),
        g = x.createRadialGradient(X, Y, 0, X, Y, 70);
      g.addColorStop(0, `rgba(150,108,66,${a})`);
      g.addColorStop(1, "rgba(0,0,0,0)");
      x.fillStyle = g;
      x.fillRect(0, 0, 256, 740);
    }
  const g = x.createLinearGradient(0, 0, 0, 60);
  g.addColorStop(0, "rgba(170,122,74,.8)");
  g.addColorStop(1, "rgba(0,0,0,0)");
  x.fillStyle = g;
  x.fillRect(0, 0, 256, 60);
  const t = tex(c);
  t.flipY = false;
  return t;
}

export function floorTex() {
  // large polished slabs of dark stone with a few pale veins
  const [c, x] = canvas(1024, 1024),
    r = seed(23);
  x.fillStyle = "#6a625a";
  x.fillRect(0, 0, 1024, 1024);
  for (let k = 0; k < 340; k++) {
    const g = r() * 1024,
      h = r() * 1024,
      a = 20 + r() * 120,
      q = x.createRadialGradient(g, h, 0, g, h, a);
    const l = r() < 0.5;
    q.addColorStop(0, l ? "rgba(150,140,128,.1)" : "rgba(40,34,30,.12)");
    q.addColorStop(1, "rgba(0,0,0,0)");
    x.fillStyle = q;
    x.fillRect(g - a, h - a, a * 2, a * 2);
  }
  for (let k = 0; k < 15; k++) {
    let u = r() * 1024,
      v = r() * 1024,
      d = 0.5 + r() * 0.5;
    x.strokeStyle = `rgba(226,212,190,${0.08 + r() * 0.2})`;
    x.lineWidth = 0.6 + r() * 1.8;
    x.beginPath();
    x.moveTo(u, v);
    for (let i = 0; i < 40; i++) {
      d += (r() - 0.5) * 0.7;
      u += Math.cos(d) * 20;
      v += Math.sin(d) * 20;
      x.lineTo(u, v);
    }
    x.stroke();
  }
  x.fillStyle = "rgba(22,17,14,.75)";
  for (const p of [0, 512]) {
    x.fillRect(p, 0, 2, 1024);
    x.fillRect(0, p, 1024, 2);
  }
  const t = tex(c);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  return t;
}

export function wordTex(word, halo) {
  const [c, x] = canvas(1536, 640);
  x.font = '500 330px "Miriam Libre",sans-serif';
  x.textAlign = "center";
  x.textBaseline = "alphabetic";
  x.direction = "ltr";
  const k = Math.min(1, 1240 / x.measureText(word).width);
  x.setTransform(k, 0, 0, k, 768, 425);
  x.fillStyle = "#fff";
  if (halo) {
    for (const [b, a] of [
      [90, 0.75],
      [40, 0.8],
      [14, 0.9],
    ]) {
      x.shadowColor = `rgba(255,255,255,${a})`;
      x.shadowBlur = b;
      x.fillText(word, 0, 0);
    }
  } else x.fillText(word, 0, 0);
  return tex(c);
}

export function bays(SLOT) {
  const basic = (o) => new T.MeshBasicMaterial({ fog: false, ...o }),
    wall = new T.Mesh(
      new T.PlaneGeometry(SLOT, TOP),
      basic({ map: stone(SLOT) }),
    );
  wall.position.set(0, TOP / 2, BACK);
  const bronze = new T.MeshStandardMaterial({
      color: "#5a4029",
      metalness: 0.75,
      roughness: 0.42,
      envMapIntensity: 0.9,
    }),
    fins = [];
  for (const s of [-1, 1])
    for (let i = 0; i < 9; i++) {
      const g = new T.BoxGeometry(0.045, TOP, 0.26);
      g.translate(s * (SLOT / 2 - 0.07 - i * 0.135), TOP / 2, BACK + 0.13);
      fins.push(g);
    }
  const finM = new T.Mesh(mergeGeometries(fins), bronze);
  const glow = basic({
      color: new T.Color("#ffcf90").multiplyScalar(1.25),
      toneMapped: true,
    }),
    strips = [],
    strip = (w, h, d, x, y, z) => {
      const g = new T.BoxGeometry(w, h, d);
      g.translate(x, y, z);
      strips.push(g);
    };
  strip(SLOT, 0.02, 0.03, 0, 0.02, BACK + 0.3); // foot of the wall
  // the ceiling: dark, with a floating frame of light over each car
  const lid = new T.Mesh(
    new T.PlaneGeometry(SLOT, 34),
    basic({ map: lidTex(SLOT, 34) }),
  );
  lid.rotation.x = Math.PI / 2;
  lid.position.set(0, TOP, BACK + 17);
  const fw = 6.2,
    fd = 3.4,
    t = 0.13;
  for (const [w, d, x, z] of [
    [fw, t, 0, -fd / 2],
    [fw, t, 0, fd / 2],
    [t, fd, -fw / 2, 0],
    [t, fd, fw / 2, 0],
    [fw - 1.5, t * 0.6, 0, 0],
  ])
    strip(w, 0.05, d, x, TOP - 0.16, z - 0.9);
  strip(SLOT, 0.03, 0.09, 0, TOP - 0.03, BACK + 0.36);
  const light = new T.Mesh(mergeGeometries(strips), glow);
  // a corner to sit in
  const leather = new T.MeshStandardMaterial({
      color: "#5f3e20",
      roughness: 0.42,
      envMapIntensity: 1,
    }),
    wood = new T.MeshStandardMaterial({
      color: "#241710",
      roughness: 0.35,
      envMapIntensity: 0.8,
    }),
    soft = (w, h, d, x, y, z, r = 0.07) => {
      const g = new RoundedBoxGeometry(w, h, d, 3, r);
      g.translate(x, y, z);
      return g;
    },
    chair = (x, z, a) => {
      const g = mergeGeometries([
        soft(0.78, 0.2, 0.72, 0, 0.36, 0.02),
        soft(0.78, 0.52, 0.2, 0, 0.56, -0.33, 0.09),
        soft(0.17, 0.36, 0.78, -0.42, 0.42, 0, 0.08),
        soft(0.17, 0.36, 0.78, 0.42, 0.42, 0, 0.08),
      ]);
      g.rotateY(a);
      g.translate(x, 0, z);
      return g;
    },
    seat = new T.Mesh(
      mergeGeometries([
        chair(-3.8, -3.3, 0.5).scale(1.08, 1.12, 1.08),
        chair(-2.3, -3.45, -0.35).scale(1.08, 1.12, 1.08),
      ]),
      leather,
    ),
    top = new T.CylinderGeometry(0.3, 0.3, 0.035, 40);
  top.translate(-3.0, 0.42, -3.1);
  const leg = new T.CylinderGeometry(0.035, 0.16, 0.42, 24);
  leg.translate(-3.0, 0.21, -3.1);
  const table = new T.Mesh(mergeGeometries([top, leg]), wood);
  const vase = new T.Mesh(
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
    new T.MeshStandardMaterial({ color: "#a08c72", roughness: 0.75, side: 2 }),
  );
  const plinth = new T.BoxGeometry(0.62, 0.72, 0.62);
  plinth.translate(3.15, 0.36, -3.75);
  const pl = new T.Mesh(
    plinth,
    new T.MeshStandardMaterial({ color: "#8b7863", roughness: 0.6 }),
  );
  vase.position.set(3.15, 0.72, -3.75);
  // contact shade under the furniture
  const [sc, sx] = canvas(128, 128),
    sg = sx.createRadialGradient(64, 64, 0, 64, 64, 64);
  sg.addColorStop(0, "rgba(0,0,0,.8)");
  sg.addColorStop(1, "rgba(0,0,0,0)");
  sx.fillStyle = sg;
  sx.fillRect(0, 0, 128, 128);
  const sm = basic({ map: tex(sc), transparent: true, depthWrite: false }),
    shades = [
      [-3.0, -3.3, 3, 1.6],
      [3.15, -3.75, 1.2, 1.2],
    ].map(([x, z, w, d]) => {
      const m = new T.Mesh(new T.PlaneGeometry(w, d), sm);
      m.rotation.x = -Math.PI / 2;
      m.position.set(x, 0.006, z);
      m.renderOrder = 2;
      return m;
    });
  const solid = [wall, finM, light, lid, seat, table, vase, pl];
  return () => {
    const g = new T.Group(),
      low = new T.Group();
    low.scale.y = -1;
    for (const m of solid) {
      g.add(m.clone());
      low.add(m.clone());
    }
    for (const m of shades) g.add(m.clone());
    g.add(low);
    g.furniture = [seat, table, vase, pl];
    return g;
  };
}

export function stage() {
  // a round turntable set flush into the floor, with a brass edge and a line of light
  const g = new T.Group(),
    ring = (a, b, m, y) => {
      const r = new T.Mesh(new T.RingGeometry(a, b, 128), m);
      r.rotation.x = -Math.PI / 2;
      r.position.y = y;
      r.renderOrder = 2;
      g.add(r);
      return r;
    },
    R = 3.36;
  const disc = new T.Mesh(
    new T.CircleGeometry(R, 128),
    new T.MeshStandardMaterial({
      color: "#151210",
      roughness: 0.42,
      metalness: 0.2,
      envMapIntensity: 0.35,
      transparent: true,
      opacity: 0.74,
    }),
  );
  disc.rotation.x = -Math.PI / 2;
  disc.position.y = 0.002;
  disc.receiveShadow = true;
  disc.renderOrder = 2;
  g.add(disc);
  ring(
    R,
    R + 0.05,
    new T.MeshStandardMaterial({
      color: "#b98a4c",
      metalness: 1,
      roughness: 0.28,
    }),
    0.003,
  );
  ring(
    R + 0.075,
    R + 0.1,
    new T.MeshBasicMaterial({
      color: new T.Color("#ffd6a0").multiplyScalar(1.8),
    }),
    0.003,
  );
  return g;
}

// A maker's emblem as a back-lit sign. Each one is a path in a 24 by 24 box.
export function emblemTex(d, halo, k = 1) {
  const [c, x] = canvas(1536, 640),
    p = new Path2D(),
    m = new DOMMatrix()
      .translate(768, 320)
      .scale(23 * k)
      .translate(-12, -12);
  p.addPath(new Path2D(d), m);
  x.fillStyle = "#fff";
  if (halo)
    for (const [b, a] of [
      [90, 0.75],
      [40, 0.8],
      [14, 0.9],
    ]) {
      x.shadowColor = `rgba(255,255,255,${a})`;
      x.shadowBlur = b;
      x.fill(p, "evenodd");
    }
  else x.fill(p, "evenodd");
  return tex(c);
}
