// The-Cover, the hall: walk among eleven real cars, read the facts, get in.
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { hall } from "./hall.js";
import {
  stage,
  floorTex,
  emblemTex,
  wordTex,
  canvas,
  tex as picture,
} from "./room.js";
import { floorPlan, HX, ZB, ZF } from "./walk.js";

const $ = (id) => document.getElementById(id),
  body = document.body;
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const v3 = (x, y, z) => new T.Vector3(x, y, z),
  clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const cars = await (await fetch("cars.json")).json();
// [x, z, turn]: the Bolide waits at the far end, the others line both sides, noses to the entrance
const SPOT = { bolide: [0, -8.6, 0.95] };
[
  "one11",
  "terzo",
  "sp3",
  "missionx",
  "speedtail",
  "maybach6",
  "boattail",
  "jesko",
  "huayra",
  "valkyrie",
].forEach((id, i) => {
  const right = i % 2 === 0;
  SPOT[id] = [right ? 6.7 : -6.7, 31 - 8 * (i >> 1), right ? 0.6 : 2.54];
});
const PLACES = cars.map((c) => SPOT[c.id]),
  EYE = 1.52;
const { free, reach, walk } = floorPlan(PLACES, 3.05);

const r = new T.WebGLRenderer({
  canvas: $("c"),
  antialias: true,
  powerPreference: "high-performance",
});
r.toneMapping = T.ACESFilmicToneMapping;
r.toneMappingExposure = 1.05;
let ratio = Math.min(devicePixelRatio, 2);
const s = new T.Scene();
s.background = new T.Color("#17120e");
const cam = new T.PerspectiveCamera(50, 1, 0.1, 80);
// light
{
  const e = new T.Scene(),
    box = (x, y, z, w, h, i, c = "#fff2e2") => {
      const m = new T.Mesh(
        new T.PlaneGeometry(w, h),
        new T.MeshBasicMaterial({
          color: new T.Color(c).multiplyScalar(i),
          side: 2,
        }),
      );
      m.position.set(x, y, z);
      m.lookAt(0, 0, 0);
      e.add(m);
    };
  e.background = new T.Color("#1a130e");
  for (const z of [-3.4, 0, 3.4]) box(0, 7, z, 15, 0.6, 13);
  box(0, 3.2, -9, 18, 5.5, 0.42, "#d8b68c");
  box(0, 3, 14, 26, 3, 0.16, "#c9a882");
  box(0, -6, 0, 30, 30, 0.05, "#a08a72");
  box(-10, 3, 3, 1.1, 9, 5);
  box(10, 2.6, 5, 1.2, 8, 3.4, "#dfe8ff");
  box(0, 1.6, -12, 16, 0.5, 2);
  const p = new T.PMREMGenerator(r);
  s.environment = p.fromScene(e, 0.006).texture;
  p.dispose();
}

const MZ = (ZF + ZB) / 2,
  floor = new T.Mesh(
    new T.PlaneGeometry(2 * HX, ZF - ZB),
    new T.MeshStandardMaterial({
      map: floorTex(),
      roughness: 0.5,
      metalness: 0.15,
      envMapIntensity: 0.4,
      transparent: true,
      opacity: 0.72,
    }),
  );
floor.material.map.repeat.set((2 * HX) / 3, (ZF - ZB) / 3);
floor.rotation.x = -Math.PI / 2;
floor.position.z = MZ;
floor.renderOrder = 1;
const sun = new T.DirectionalLight("#fff0dc", 2);
sun.position.set(2.6, 14, 4.5);
const lamp = new T.PointLight(0xfff0dd, 0, 1.8, 1.6);
s.add(
  floor,
  hall(PLACES),
  sun,
  lamp,
  new T.HemisphereLight("#fff1df", "#54483c", 0.6),
);

const P = (o) => new T.MeshPhysicalMaterial({ side: T.DoubleSide, ...o });
const BASE = {
  alc: P({
    color: 0x1b55a8,
    roughness: 0.95,
    envMapIntensity: 0.55,
    sheen: 0.5,
    sheenColor: new T.Color(0x4a86d8),
    sheenRoughness: 0.6,
  }),
  alcb: P({
    color: 0x17171a,
    roughness: 0.95,
    envMapIntensity: 0.55,
    sheen: 0.3,
    sheenColor: new T.Color(0x55555c),
    sheenRoughness: 0.6,
  }),
  stitch: P({ color: 0x2f9dee, roughness: 0.5, envMapIntensity: 0.8 }),
  cabin: P({
    color: 0x1b1b1e,
    metalness: 0.2,
    roughness: 0.42,
    clearcoat: 0.6,
    clearcoatRoughness: 0.15,
    envMapIntensity: 0.6,
  }),
  screen: P({ color: 0x050608, roughness: 0.3 }),
  piano: P({
    color: 0x050506,
    roughness: 0.14,
    clearcoat: 1,
    clearcoatRoughness: 0.03,
  }),
  matte: P({
    color: 0x17171a,
    metalness: 0.15,
    roughness: 0.5,
    clearcoat: 0.2,
    clearcoatRoughness: 0.4,
  }),
  darkm: P({ color: 0x2c2c30, metalness: 0.95, roughness: 0.25 }),
  blue2: P({ color: 0x0b2fa0, roughness: 0.4 }),
  paint: P({
    color: 0x0a86dc,
    metalness: 0.25,
    roughness: 0.32,
    clearcoat: 1,
    clearcoatRoughness: 0.03,
  }),
  carbon: P({
    color: 0x17171a,
    metalness: 0.2,
    roughness: 0.4,
    clearcoat: 1,
    clearcoatRoughness: 0.05,
  }),
  black: P({ color: 0x060607, roughness: 0.8, envMapIntensity: 0.3 }),
  gloss: P({ color: 0x050506, roughness: 0.1 }),
  glass: P({
    color: 0x0a0d11,
    roughness: 0.02,
    transparent: true,
    opacity: 0.55,
    clearcoat: 1,
    depthWrite: false,
  }),
  tire: P({ color: 0x0f0f10, roughness: 0.85, envMapIntensity: 0.6 }),
  rim: P({ color: 0x35363a, metalness: 0.9, roughness: 0.3 }),
  metal: P({ color: 0xb8b8bd, metalness: 1, roughness: 0.25 }),
  titan: P({ color: 0xc2ac94, metalness: 1, roughness: 0.25 }),
  disc: P({ color: 0x4a4a4e, metalness: 0.8, roughness: 0.4 }),
  lamp: P({ color: 0xffffff, emissive: 0xfff6ea, emissiveIntensity: 2.4 }),
  tail: P({ color: 0x5a0000, emissive: 0xff0400, emissiveIntensity: 1.1 }),
  red: P({ color: 0xb3060c, roughness: 0.3, clearcoat: 0.6 }),
  white: P({ color: 0xf2f2f2, roughness: 0.4 }),
  blue: P({ color: 0x1150c8, roughness: 0.4 }),
  seat: P({ color: 0x1d4f9e, roughness: 0.85 }),
};
Object.assign(BASE, {
  trim: P({ color: 0x121214, roughness: 0.42, clearcoat: 0.3 }),
  paint2: P({
    color: 0x0c1530,
    metalness: 0.4,
    roughness: 0.28,
    clearcoat: 1,
    clearcoatRoughness: 0.03,
  }),
  wood: P({
    color: 0x5b4a3c,
    roughness: 0.4,
    clearcoat: 0.8,
    clearcoatRoughness: 0.1,
  }),
  veneer: P({
    color: 0x5a4030,
    roughness: 0.3,
    clearcoat: 0.8,
    clearcoatRoughness: 0.06,
  }),
  leather: P({ color: 0x8a5a30, roughness: 0.7 }),
});
// carbon: a 2x2 twill drawn in space, 7 mm tows, faded out before it can shimmer
const weave = (m) => {
  m.onBeforeCompile = (h) => {
    h.vertexShader = h.vertexShader
      .replace(
        "#include <common>",
        "#include <common>\nvarying vec3 vW; varying vec3 vN;",
      )
      .replace(
        "#include <project_vertex>",
        "#include <project_vertex>\nvW = (modelMatrix * vec4(transformed, 1.)).xyz; vN = mat3(modelMatrix) * objectNormal;",
      );
    h.fragmentShader = h.fragmentShader
      .replace(
        "#include <common>",
        "#include <common>\nvarying vec3 vW; varying vec3 vN;",
      )
      .replace(
        "#include <roughnessmap_fragment>",
        `#include <roughnessmap_fragment>
    vec3 aN = abs(vN); vec2 tw = (aN.y > aN.x && aN.y > aN.z ? vW.xz : aN.z > aN.x ? vW.xy : vW.zy) / .007;
    float wv = step(2., mod(floor(tw.x) + floor(tw.y), 4.)), fd = 1. - smoothstep(.25, .9, max(fwidth(tw.x), fwidth(tw.y)));
    wv = mix(.5, wv, fd); diffuseColor.rgb *= mix(.45, 1.9, wv); roughnessFactor *= mix(.75, 1.25, wv);`,
      );
  };
};
function materials(car) {
  const M = {};
  for (const k in BASE) {
    M[k] = BASE[k].clone();
    const o = car.mats[k];
    if (o) {
      M[k].color.setRGB(...o.c, T.LinearSRGBColorSpace);
      if (o.m !== undefined) M[k].metalness = Math.min(o.m, 0.6);
      if (o.r !== undefined) M[k].roughness = o.r;
      if (k === "alc") {
        M[k].sheenColor.copy(M[k].color);
        M[k].sheen = 0.25;
      }
      if (k === "tail") M[k].emissive.setRGB(...o.c, T.LinearSRGBColorSpace);
    }
  }
  for (const k of ["carbon", "matte", "cabin"]) weave(M[k]);
  return M;
}

// the light version seen from afar and in the floor
const L = (o) =>
  new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, ...o });
const FAR = {
  shell: P({
    vertexColors: true,
    metalness: 0.3,
    roughness: 0.3,
    clearcoat: 1,
    clearcoatRoughness: 0.03,
  }),
  metal: L({ metalness: 0.9, roughness: 0.3 }),
  dull: L({ roughness: 0.6 }),
  glass: L({
    roughness: 0.03,
    metalness: 0.2,
    transparent: true,
    opacity: 0.82,
    vertexColors: false,
    color: 0x07090c,
  }),
  lamp: new T.MeshBasicMaterial({ color: new T.Color(2, 1.95, 1.85) }),
  tail: new T.MeshBasicMaterial({ color: new T.Color(1.3, 0.02, 0) }),
};
for (const k of ["shell", "metal", "dull"])
  FAR[k].onBeforeCompile = (h) => {
    h.vertexShader = h.vertexShader.replace(
      "#include <color_vertex>",
      "#include <color_vertex>\nvColor.rgb *= vColor.rgb;",
    );
  };

// steering wheel screen
const cs = document.createElement("canvas");
cs.width = 768;
cs.height = 464;
const cx = cs.getContext("2d"),
  tex = new T.CanvasTexture(cs);
tex.colorSpace = T.SRGBColorSpace;
tex.anisotropy = 8;
let dashAt = -1;
function dash(k) {
  if (k === dashAt) return;
  dashAt = k;
  cx.fillStyle = "#04060a";
  cx.fillRect(0, 0, 768, 464);
  if (k > 0) {
    cx.globalAlpha = Math.min(1, k * 1.4);
    for (let i = 0; i < 24; i++) {
      cx.fillStyle = i / 24 > k ? "#1d2024" : i > 19 ? "#ff3a2a" : "#e9edf0";
      cx.fillRect(36 + i * 29, 36, 22, 58);
    }
    cx.textAlign = "center";
    cx.fillStyle = "#f4f7fa";
    cx.font = "700 230px system-ui,sans-serif";
    cx.fillText("0", 250, 330);
    cx.fillText("N", 560, 330);
    cx.fillStyle = "#a9b0b6";
    cx.font = "500 44px system-ui,sans-serif";
    cx.fillText("km/h", 250, 400);
    cx.globalAlpha = 1;
  }
  tex.needsUpdate = true;
}
const N = v3(0.933, 0.36, 0),
  W3 = v3(-0.36, 0.933, 0);
const scr = new T.Mesh(
  new T.PlaneGeometry(0.095, 0.0574),
  new T.MeshBasicMaterial({ map: tex, toneMapped: false }),
);
scr.quaternion.setFromRotationMatrix(
  new T.Matrix4().makeBasis(v3(0, 0, -1), W3, N),
);
s.add(scr);

scr.visible = false;

// in the floor one sees the car from below: undersides stay dark
const LOW = Object.fromEntries(
  Object.entries(FAR).map(([k, m]) => {
    const c = m.clone();
    if (["shell", "metal", "dull"].includes(k))
      c.onBeforeCompile = (h) => {
        h.vertexShader = h.vertexShader.replace(
          "#include <color_vertex>",
          "#include <color_vertex>\nvColor.rgb *= vColor.rgb * mix(1., .06, smoothstep(.2, .7, -normal.y));",
        );
      };
    c.customProgramCacheKey = () => "low-" + k;
    return [k, c];
  }),
);

// contact shade
const [sc, sx] = canvas(512, 256),
  sg = sx.createRadialGradient(256, 128, 20, 256, 128, 128);
sg.addColorStop(0, "rgba(0,0,0,.96)");
sg.addColorStop(0.6, "rgba(0,0,0,.85)");
sg.addColorStop(1, "rgba(0,0,0,0)");
sx.setTransform(2, 0, 0, 1, -256, 0);
sx.fillStyle = sg;
sx.fillRect(0, 0, 512, 256);
const shade = new T.MeshBasicMaterial({
  map: picture(sc),
  transparent: true,
  depthWrite: false,
});

// a stand by every car with its name and one number
const post = new T.MeshStandardMaterial({
  color: "#17120e",
  metalness: 0.7,
  roughness: 0.35,
});
function plate(c) {
  const [k, x] = canvas(768, 512);
  x.fillStyle = "#efe8dc";
  x.fillRect(0, 0, 768, 512);
  x.fillStyle = "#1a1512";
  const line = (t, y, px, w, dir) => {
    x.font = `${w} ${px}px "Miriam Libre",sans-serif`;
    x.direction = dir;
    x.textAlign = "right";
    const q = Math.min(1, 660 / x.measureText(t).width);
    x.save();
    x.translate(714, y);
    x.scale(q, q);
    x.fillText(t, 0, 0);
    x.restore();
  };
  line(c.maker, 84, 58, 500, "ltr");
  line(c.model, 184, 100, 700, "ltr");
  x.fillRect(54, 222, 660, 3);
  line(c.big[0], 378, 160, 700, "ltr");
  line(c.big[1], 466, 76, 500, "rtl");
  return picture(k);
}
function stand(c, i) {
  const [x, z] = PLACES[i],
    side = Math.sign(x) || -1,
    g = new T.Group();
  g.position.set(x - side * 2.2, 0, z + (x ? -1.6 : 1.6));
  const face = x ? (-side * Math.PI) / 2 + side * 0.35 : 0;
  g.rotation.y = face;
  const leg = new T.Mesh(new T.BoxGeometry(0.05, 0.92, 0.05), post),
    foot = new T.Mesh(new T.CylinderGeometry(0.17, 0.17, 0.02, 32), post),
    top = new T.Mesh(new T.BoxGeometry(0.6, 0.41, 0.02), post),
    card = new T.Mesh(
      new T.PlaneGeometry(0.57, 0.38),
      new T.MeshBasicMaterial({ map: plate(c) }),
    );
  leg.position.y = 0.46;
  foot.position.y = 0.01;
  top.position.set(0, 0.98, 0.02);
  card.position.set(0, 0, 0.012);
  top.add(card);
  top.rotation.x = -0.6;
  g.add(leg, foot, top);
  s.add(g);
  return g;
}

const slots = cars.map((c, i) => {
  const [x, z, a] = PLACES[i],
    turn = new T.Group(),
    side = Math.sign(x);
  turn.position.set(x, 0, z);
  turn.rotation.y = a;
  const under = new T.Mesh(new T.PlaneGeometry(c.len * 1.22, 2.7), shade),
    hit = new T.Mesh(new T.BoxGeometry(c.len, 1.4, 2.1));
  under.rotation.x = -Math.PI / 2;
  under.position.y = 0.006;
  under.renderOrder = 3;
  hit.position.y = 0.7;
  hit.visible = false;
  hit.userData.i = i;
  for (const ax of c.axles)
    for (const w of [-0.84, 0.84]) {
      const m = new T.Mesh(new T.PlaneGeometry(0.95, 0.5), shade);
      m.rotation.x = -Math.PI / 2;
      m.position.set(ax, 0.008, w);
      m.renderOrder = 3;
      turn.add(m);
    }
  turn.add(stage(), under, hit);
  s.add(turn);
  return { c, i, turn, hit, side, x, z };
});
// the maker on the wall behind, back-lit
function signs() {
  for (const q of slots) {
    const g = new T.Group();
    for (const [halo, color, d] of [
      [true, "#ffdca8", 0.02],
      [false, "#1d130b", 0.09],
    ]) {
      const map = q.c.logo
        ? emblemTex(q.c.logo, halo, q.c.wide)
        : wordTex(q.c.word, halo);
      const m = new T.Mesh(
        new T.PlaneGeometry(1, 640 / 1536),
        new T.MeshBasicMaterial({
          map,
          color,
          transparent: true,
          depthWrite: false,
          fog: false,
          opacity: halo ? 0.6 : 1,
          blending: halo ? T.AdditiveBlending : T.NormalBlending,
        }),
      );
      m.position.z = d;
      g.add(m);
    }
    if (q.side) {
      g.position.set(q.side * (HX - 0.15), 2.95, q.z);
      g.rotation.y = (-q.side * Math.PI) / 2;
    } else g.position.set(q.x, 3, ZB + 0.15);
    g.scale.setScalar(q.side ? 5 : 6);
    s.add(g);
    q.post = stand(q.c, q.i);
  }
  dirty = 8;
}

// loading: the light cars first, a full one when somebody comes close
const loader = new GLTFLoader();
loader.setMeshoptDecoder(MeshoptDecoder);
let dirty = 8;
async function light(q) {
  const g = (await loader.loadAsync(`lite/${q.c.id}.glb`)).scene;
  g.traverse((m) => {
    if (m.isMesh) {
      m.material = FAR[m.material.name] ?? FAR.dull;
      if (m.material === FAR.glass) m.renderOrder = 4;
    }
  });
  q.lite = g;
  q.low = g.clone();
  q.low.scale.y = -1;
  q.low.traverse((m) => {
    if (m.isMesh) {
      m.renderOrder = 0;
      const k = Object.keys(FAR).find((e) => FAR[e] === m.material);
      m.material = LOW[k];
    }
  });
  q.turn.add(g, q.low);
  dirty = 8;
}
const full = [];
function drop(q) {
  q.car.parent.remove(q.car);
  q.car.traverse((m) => m.geometry?.dispose());
  Object.values(q.M).forEach((m) => m.dispose());
  q.car = q.M = q.doors = q.get = null;
}
function near(q) {
  q.get ??= (async () => {
    const g = (await loader.loadAsync(`full/${q.c.id}.glb`)).scene,
      M = materials(q.c),
      root = new T.Group(),
      doors = {},
      panels = [];
    for (const [n, z] of [
      ["DL", 1],
      ["DR", -1],
    ]) {
      const d = new T.Group();
      d.position.set(q.c.door.p[0], q.c.door.p[1], q.c.door.p[2] * z);
      root.add(d);
      doors[n] = d;
    }
    g.traverse((m) => {
      if (!m.isMesh) return;
      const [n, sd] = m.material.name.split(".")[0].split("_");
      m.material = M[n] ?? M.black;
      if (n === "glass") m.renderOrder = 4;
      if (sd) panels.push([m, sd]);
    });
    M.glass.opacity = 0.72;
    root.add(g);
    root.updateMatrixWorld(true);
    for (const [m, sd] of panels) doors[sd].attach(m);
    q.turn.add(root);
    const [dx, dz, sy, cy] = q.c.cab,
      zz = -cy * sy;
    Object.assign(q, {
      car: root,
      M,
      doors,
      eye: v3(-0.12 + dx, 0.795 + dz, zz),
      ahead: v3(-0.95 + dx, 0.655 + dz, zz * 0.87),
      via: q.c.via?.map((p) => v3(...p)) ?? [
        v3(1.05 + dx, 1.22 + dz * 0.6, 2.35),
        v3(0.27 + dx, 0.88 + dz, 1.08),
      ],
    });
    full.push(q);
    while (full.length > 3) {
      const k = full.findIndex((e) => e !== q && e !== cur);
      drop(full.splice(k, 1)[0]);
    }
    dirty = 8;
    lay();
  })().catch((e) => {
    q.get = null;
    throw e;
  });
  return q.get;
}
async function fill() {
  $("err").hidden = true;
  $("ld").hidden = false;
  try {
    let n = 0;
    await Promise.all(
      slots
        .filter((q) => !q.lite)
        .map((q) =>
          light(q).then(() => {
            $("ldn").textContent = `${++n} מתוך ${slots.length}`;
          }),
        ),
    );
    $("ld").hidden = true;
    body.dataset.ready = "1";
    lay();
    const w = slots.find((q) => q.c.id === location.hash.slice(1));
    if (w) visit(w);
    else if (!cur) dest = { x: 0, z: ZF - 3.5 };
  } catch (e) {
    console.error(e);
    $("ld").hidden = true;
    $("err").hidden = false;
  }
}

// where we are: walking, by a car, or inside one
let tipT = 0;
const far = (c) => (tall() ? 8.3 * Math.max(1, c.len / 5) : 6.6);
const me = { x: 0, z: ZF - 0.7, y: EYE, yaw: 0, pitch: -0.03, vx: 0, vz: 0 },
  orbit = { a: 0, h: 1.3, zoom: 1, va: 0 };
let cur = null,
  there = false,
  dest = null,
  walked = false,
  inside = false,
  busy = null,
  yaw = 0,
  pitch = 0,
  path = null,
  W = 1,
  H = 1;
const tall = () => W / H < 0.9,
  outFov = () => (tall() ? 64 : 50),
  inFov = () => (tall() ? 78 : 58);
function lay() {
  const by = !!cur && !inside && !busy;
  $("info").hidden = !by;
  $("map").hidden = !!cur;
  $("tip").hidden =
    (!!cur && !inside) || !!busy || (walked && !inside) || !body.dataset.ready;
  clearTimeout(tipT);
  if (inside)
    tipT = setTimeout(() => {
      $("tip").hidden = true;
    }, 3500);
  $("tip").textContent = inside
    ? "גוררים כדי להסתכל מסביב"
    : "גוררים כדי להסתכל, נוגעים ברצפה או ברכב כדי ללכת";
  $("leave").hidden = !by;
  $("out").hidden = !inside || !!busy;
  $("prev").hidden = $("next").hidden = !by;
  $("top").hidden = inside || !!busy;
  if (by) {
    $("go").disabled = !cur.car;
    $("go").textContent = cur.car ? "כניסה לרכב" : "טוען את הרכב";
  }
  body.dataset.at = inside ? "in" : cur ? cur.c.id : "";
  body.dataset.full = cur?.car ? "1" : "";
}
function tell(c) {
  $("maker").textContent = c.maker;
  $("model").textContent = c.model;
  $("kind").textContent = c.kind;
  $("facts").replaceChildren(
    ...c.facts.map(([k, v]) => {
      const d = document.createElement("div"),
        a = document.createElement("dt"),
        b = document.createElement("dd");
      a.textContent = k;
      b.textContent = v;
      d.append(a, b);
      return d;
    }),
  );
  $("src").replaceChildren(
    "מקורות: ",
    ...c.src.flatMap(([n, u], i) => {
      const a = document.createElement("a");
      a.href = u;
      a.target = "_blank";
      a.rel = "noopener";
      a.textContent = n;
      a.dir = "ltr";
      return i ? [", ", a] : [a];
    }),
  );
}
function visit(q, focus) {
  if (busy || inside || !q || q === cur) return;
  cur = q;
  walked = true;
  there = false;
  dest = null;
  me.way = null;
  const wall = (-q.side * Math.PI) / 2,
    wantR = far(q.c);
  Object.assign(orbit, {
    a: [0, 0.2, -0.2, 0.45, -0.45, 0.8, -0.8]
      .map((d) => ({
        a: wall + d,
        k: reach(q.i, wall + d, wantR) - Math.abs(d) * 1.5,
      }))
      .sort((a, b) => b.k - a.k)[0].a,
    h: 1.3,
    zoom: 1,
    va: 0,
  });
  tell(q.c);
  $("more").open = !tall() && H > 620;
  history.replaceState(null, "", "#" + q.c.id);
  lay();
  if (focus) $("leave").focus({ preventScroll: true });
  near(q).catch(() => {
    $("go").textContent = "הרכב לא נטען";
  });
  dirty = 8;
}
function leave(p) {
  if (!cur || busy || inside) return;
  const i = cur.i;
  cur = null;
  there = false;
  dest = p ?? null;
  me.way = null;
  me.vx = me.vz = 0;
  history.replaceState(null, "", location.pathname + location.search);
  lay();
  if (!p) $("map").children[order.indexOf(i)]?.focus({ preventScroll: true });
  dirty = 8;
}

// getting in and out
const ease = (t) => t * t * (3 - 2 * t),
  part = (t, a, b) => ease(clamp((t - a) / (b - a), 0, 1)),
  w3 = (p) => cur.turn.localToWorld(p.clone());
function aim() {
  const f = cur.ahead.clone().sub(cur.eye),
    y = Math.atan2(f.z, f.x) - yaw,
    p = Math.asin(f.y / f.length()) + pitch;
  return cur.eye
    .clone()
    .add(v3(Math.cos(y) * Math.cos(p), Math.sin(p), Math.sin(y) * Math.cos(p)));
}
function pose(t) {
  const k = part(t, 0, 0.32) - part(t, 0.82, 1),
    [a, b, c] = cur.c.door.r;
  cur.doors.DL.rotation.set(a * k, b * k, c * k);
  cam.position.copy(w3(path.getPoint(part(t, 0.06, 0.88))));
  cam.fov = outFov() + (inFov() - outFov()) * part(t, 0.5, 0.92);
  cam.near = t > 0.4 ? 0.02 : 0.1;
  cam.updateProjectionMatrix();
  cam.up.set(0, 1, 0);
  cam.lookAt(
    w3(
      v3(0, 0.38, 0)
        .lerp(cur.eye.clone().add(v3(-0.13, -0.17, -0.07)), part(t, 0.1, 0.5))
        .lerp(aim(), part(t, 0.6, 0.93)),
    ),
  );
  cur.M.glass.opacity = 0.72 - 0.62 * part(t, 0.5, 0.95);
  lamp.intensity = 0.5 * part(t, 0.4, 0.9);
  dash(part(t, 0.86, 1));
}
function enter(to) {
  if (busy || !cur?.car || inside === to) return;
  if (to) {
    const h = cur.turn.worldToLocal(v3(me.x, me.y, me.z)),
      way = [h];
    if (h.z < 1.4) {
      const e = h.x < 0 ? -1 : 1;
      if (h.z < 0) way.push(v3(e * (cur.c.len / 2 + 1.3), 1.45, -0.2));
      way.push(v3(e * (cur.c.len / 2 + 0.3), 1.45, 2.3));
    }
    path = new T.CatmullRomCurve3(
      [...way, ...cur.via, cur.eye],
      false,
      "centripetal",
    );
    path.ms = 3400 + Math.min(1800, path.getLength() * 170);
    yaw = pitch = 0;
    const [dx, dz] = cur.c.cab;
    cur.turn.add(scr, lamp);
    const lux = cur.c.style === "lux";
    if (lux)
      scr.position
        .set(
          -0.828 +
            dx -
            0.055 * (cur.eye.z / 0.44) ** 2 * (cur.c.pano ? 1 : 0) +
            (cur.c.pano ? 0 : 0.013),
          (cur.c.scr?.[0] ?? 0.697) + dz,
          cur.eye.z,
        )
        .addScaledVector(N, 0.004);
    else
      scr.position
        .set(-0.585 + dx, 0.605 + dz, cur.eye.z)
        .addScaledVector(N, 0.0112)
        .addScaledVector(W3, 0.007);
    scr.scale.setScalar(lux ? (cur.c.scr?.[1] ?? 1.35) : 1);
    lamp.position.set(-0.35 + dx, 0.84 + dz, 0);
    scr.visible = true;
  }
  if (cur.post) cur.post.visible = false;
  busy = { to, t0: performance.now(), ms: calm ? 1 : path.ms, yaw, pitch };
  lay();
}
function finish(to) {
  busy = null;
  inside = to;
  if (!to) {
    if (cur.post) cur.post.visible = true;
    pose(0);
    cam.near = 0.1;
    scr.visible = false;
    lamp.intensity = 0;
    cam.fov = outFov();
    cam.updateProjectionMatrix();
  }
  lay();
  $(to ? "out" : "go").focus({ preventScroll: true });
  dirty = 8;
}

function size() {
  W = innerWidth;
  H = innerHeight;
  r.setPixelRatio(ratio);
  r.setSize(W, H, false);
  cam.aspect = W / H;
  body.classList.toggle("tall", tall());
  cam.fov = inside ? inFov() : outFov();
  cam.setViewOffset(W, H, shift.x, shift.y, W, H);
  dirty = 8;
}
addEventListener("resize", size);
const slowTo = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)),
  angle = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const keys = new Set(),
  spin = { y: 0 };
let last = 0,
  slow = 0,
  drag = null,
  mark = 0;
const ring = new T.Mesh(
  new T.RingGeometry(0.2, 0.26, 48),
  new T.MeshBasicMaterial({
    color: "#ffd9a4",
    transparent: true,
    opacity: 0,
    depthWrite: false,
  }),
);
ring.rotation.x = -Math.PI / 2;
ring.renderOrder = 5;
s.add(ring);
function spot() {
  const want = far(cur.c) / orbit.zoom,
    d = Math.max(3.2, Math.min(want, reach(cur.i, orbit.a, want)));
  return { x: cur.x + Math.sin(orbit.a) * d, z: cur.z + Math.cos(orbit.a) * d };
}
function byCar(dt) {
  let live = false;
  if (Math.abs(orbit.va) > 0.002 && !drag) {
    orbit.a += orbit.va * dt;
    orbit.va *= Math.exp(-3 * dt);
    live = true;
  }
  const q = spot(),
    gap = Math.hypot(q.x - me.x, q.z - me.z);
  if (!there) {
    live = true;
    if (walk(me, q, dt, calm) < 0.2) there = true;
  } else if (gap > 0.003) {
    me.x = slowTo(me.x, q.x, 9, dt);
    me.z = slowTo(me.z, q.z, 9, dt);
    live = true;
  }
  const d = Math.hypot(cur.x - me.x, cur.z - me.z),
    ty = Math.atan2(me.x - cur.x, me.z - cur.z),
    tp = -Math.atan2(me.y - 0.38, d),
    k = calm ? 1e3 : there ? 14 : 3.2,
    da = angle(ty - me.yaw);
  if (
    Math.abs(da) > 4e-4 ||
    Math.abs(tp - me.pitch) > 4e-4 ||
    Math.abs(orbit.h - me.y) > 0.002
  ) {
    me.yaw += da * (1 - Math.exp(-k * dt));
    me.pitch = slowTo(me.pitch, tp, k, dt);
    me.y = slowTo(me.y, orbit.h, calm ? 1e3 : 6, dt);
    live = true;
  }
  return live;
}
function onFoot(dt) {
  let live = false,
    f = 0,
    x = 0,
    t = 0;
  if (Math.abs(me.y - EYE) > 0.002) {
    me.y = slowTo(me.y, EYE, 4, dt);
    live = true;
  }
  for (const k of keys) {
    if (/ArrowUp|KeyW/.test(k)) f++;
    else if (/ArrowDown|KeyS/.test(k)) f--;
    else if (k === "KeyA") x--;
    else if (k === "KeyD") x++;
    else t += k === "ArrowLeft" ? 1 : -1;
  }
  if (t) {
    me.yaw += t * 1.5 * dt;
    live = true;
  }
  if (f || x) {
    dest = null;
    me.way = null;
    const l = Math.hypot(f, x),
      c = Math.cos(me.yaw),
      n = Math.sin(me.yaw),
      k = 1 - Math.exp(-6 * dt);
    me.vx += (((-n * f + c * x) / l) * 3.6 - me.vx) * k;
    me.vz += (((-c * f - n * x) / l) * 3.6 - me.vz) * k;
  } else if (dest) {
    if (walk(me, dest, dt, calm) < 0.06) {
      dest = null;
      me.way = null;
    }
    live = true;
  } else {
    me.vx = slowTo(me.vx, 0, 7, dt);
    me.vz = slowTo(me.vz, 0, 7, dt);
  }
  if (!dest && Math.hypot(me.vx, me.vz) > 0.01) {
    me.x += me.vx * dt;
    me.z += me.vz * dt;
    free(me);
    live = true;
  }
  if (spin.y) {
    me.yaw += spin.y * dt;
    if (!drag) spin.y *= Math.exp(-5 * dt);
    if (Math.abs(spin.y) < 0.004) spin.y = 0;
    live = true;
  }
  if (live && body.dataset.ready) {
    const q = slots.find((e) => Math.hypot(e.x - me.x, e.z - me.z) < 5);
    if (q && !q.car) near(q).catch(() => {});
  }
  return live;
}
// the car stands in the part of the screen the panel leaves free
const shift = { x: 0, y: 0 };
function clearOfPanel(dt) {
  const on = cur && !inside && !busy,
    b = on && $("info").getBoundingClientRect(),
    x = on && !tall() ? (W - b.left) / 2 : 0,
    y = on && tall() ? Math.min(b.height, H * 0.4) / 2 : 0;
  if (Math.abs(x - shift.x) + Math.abs(y - shift.y) < 0.5) return false;
  shift.x = slowTo(shift.x, x, calm ? 1e3 : 5, dt);
  shift.y = slowTo(shift.y, y, calm ? 1e3 : 5, dt);
  cam.setViewOffset(W, H, shift.x, shift.y, W, H);
  return true;
}
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
  last = now;
  if (document.hidden) return;
  let live = false;
  if (busy) {
    const q = Math.min(1, (performance.now() - busy.t0) / busy.ms),
      to = busy.to;
    if (!to) {
      const k = 1 - part(q, 0, 0.2);
      yaw = busy.yaw * k;
      pitch = busy.pitch * k;
    }
    pose(to ? q : 1 - q);
    if (q === 1) finish(to);
    live = true;
  } else if (inside) {
    cam.position.copy(w3(cur.eye));
    cam.lookAt(w3(aim()));
  } else {
    live = cur ? byCar(dt) : onFoot(dt);
    cam.position.set(me.x, me.y, me.z);
    cam.rotation.set(me.pitch, me.yaw, 0, "YXZ");
  }
  if (clearOfPanel(dt)) live = true;
  if (mark > 0) {
    mark -= dt;
    ring.material.opacity = Math.max(0, mark * 0.9);
    live = true;
  }
  if (live || drag) dirty = Math.max(dirty, 2);
  if (dirty <= 0) {
    slow = 0;
    return;
  }
  dirty--;
  for (const q of slots) {
    const on =
      !!q.car &&
      (q === cur || Math.hypot(q.x - cam.position.x, q.z - cam.position.z) < 9);
    if (q.car) q.car.visible = on;
    if (q.lite) {
      q.lite.visible = !on;
      q.low.visible =
        Math.hypot(q.x - cam.position.x, q.z - cam.position.z) < 15;
    }
    if (q.post && !busy && !inside) {
      // the stand steps aside when it would hide the car being looked at
      const a =
        Math.atan2(q.post.position.x - q.x, q.post.position.z - q.z) -
        Math.atan2(cam.position.x - q.x, cam.position.z - q.z);
      q.post.visible = q !== cur || (!tall() && Math.abs(angle(a)) > 0.62);
    }
  }
  r.render(s, cam);
  if (live) {
    slow = slowTo(slow || dt, dt, 1.5, dt);
    if (slow > 0.034 && ratio > 1) {
      ratio = Math.max(1, ratio - 0.25);
      slow = 0.017;
      size();
    }
  }
}

// hands
const C = $("c"),
  pts = new Map(),
  ray = new T.Raycaster(),
  ground = new T.Plane(v3(0, 1, 0), 0);
function tap(e) {
  ray.setFromCamera(
    new T.Vector2((e.clientX / W) * 2 - 1, 1 - (e.clientY / H) * 2),
    cam,
  );
  const h = ray.intersectObjects(
      slots.map((q) => q.hit),
      false,
    )[0],
    f = ray.ray.intersectPlane(ground, v3(0, 0, 0));
  if (h) return visit(slots[h.object.userData.i]);
  if (
    !f ||
    Math.abs(f.x) > HX ||
    f.z < ZB ||
    f.z > ZF ||
    (cur && Math.hypot(f.x - cur.x, f.z - cur.z) < 3.4)
  )
    return;
  const p = free({ x: f.x, z: f.z });
  ring.position.set(p.x, 0.02, p.z);
  mark = 1;
  walked = true;
  if (cur) leave(p);
  else {
    dest = p;
    me.way = null;
    lay();
  }
  dirty = 2;
}
C.onpointerdown = (e) => {
  if (!body.dataset.ready || busy) return;
  C.setPointerCapture(e.pointerId);
  pts.set(e.pointerId, [e.clientX, e.clientY]);
  spin.y = 0;
  const [a, b] = [...pts.values()];
  if (b) drag = { pinch: Math.hypot(a[0] - b[0], a[1] - b[1]), z: orbit.zoom };
  else
    drag = {
      x: e.clientX,
      y: e.clientY,
      t: e.timeStamp,
      t0: e.timeStamp,
      far: 0,
    };
};
C.onpointermove = (e) => {
  if (!pts.has(e.pointerId) || !drag || busy) return;
  pts.set(e.pointerId, [e.clientX, e.clientY]);
  dirty = 2;
  if (drag.pinch) {
    const [a, b] = [...pts.values()];
    if (b && cur && !inside)
      orbit.zoom = clamp(
        (drag.z * Math.hypot(a[0] - b[0], a[1] - b[1])) / drag.pinch,
        1,
        2,
      );
    return;
  }
  const dx = e.clientX - drag.x,
    dy = e.clientY - drag.y,
    dt = Math.max(0.008, (e.timeStamp - drag.t) / 1000);
  drag.far += Math.hypot(dx, dy);
  if (drag.far < 7) return;
  if (inside) look(-dx * 0.0042, dy * 0.0042);
  else if (cur) {
    if (!there) return;
    const k = 3.6 / Math.min(W, 900);
    orbit.a -= dx * k;
    orbit.va = slowTo(orbit.va, (-dx * k) / dt, 30, 0.016);
    orbit.h = clamp(orbit.h + dy * 0.006, 0.55, 2.5);
  } else {
    const k = (((cam.fov * Math.PI) / 180) * 1.15) / H;
    me.yaw += dx * k;
    me.pitch = clamp(me.pitch + dy * k, -0.7, 0.5);
    spin.y = slowTo(spin.y, (dx * k) / dt, 30, 0.016);
  }
  Object.assign(drag, { x: e.clientX, y: e.clientY, t: e.timeStamp });
};
C.onpointerup = C.onpointercancel = (e) => {
  pts.delete(e.pointerId);
  if (drag && !drag.pinch && !busy) {
    if (
      e.type === "pointerup" &&
      drag.far < 7 &&
      e.timeStamp - drag.t0 < 450 &&
      !inside
    )
      tap(e);
    else if (e.timeStamp - drag.t > 80) spin.y = orbit.va = 0;
  }
  drag = null;
};
C.addEventListener(
  "wheel",
  (e) => {
    e.preventDefault();
    if (inside || busy || !body.dataset.ready) return;
    if (cur)
      orbit.zoom = clamp(orbit.zoom * Math.exp(-e.deltaY * 0.0012), 1, 2);
    else {
      const k = clamp(-e.deltaY, -120, 120) * 0.014,
        p = dest ?? me;
      dest = free({
        x: p.x - Math.sin(me.yaw) * k,
        z: p.z - Math.cos(me.yaw) * k,
      });
      walked = true;
      lay();
    }
    dirty = 2;
  },
  { passive: false },
);
const look = (a, b) => {
  yaw = clamp(yaw + a, -2.3, 2.3);
  pitch = clamp(pitch + b, -0.75, 0.5);
  dirty = 2;
};

// buttons and keys: the round goes up one side of the hall and back down the other
const at = (id) => cars.findIndex((c) => c.id === id),
  order = [
    "one11",
    "sp3",
    "speedtail",
    "boattail",
    "huayra",
    "bolide",
    "valkyrie",
    "jesko",
    "maybach6",
    "missionx",
    "terzo",
  ].map(at);
const step = (d) =>
  cur &&
  visit(slots[order[(order.indexOf(cur.i) + d + order.length) % order.length]]);
$("next").onclick = () => step(1);
$("prev").onclick = () => step(-1);
$("leave").onclick = () => leave();
$("go").onclick = () => enter(true);
$("out").onclick = () => enter(false);
$("again").onclick = fill;
$("map").append(
  ...order.map((i) => {
    const b = document.createElement("button"),
      m = document.createElement("small"),
      n = document.createElement("span");
    b.type = "button";
    m.textContent = cars[i].maker;
    n.textContent = cars[i].model;
    m.dir = n.dir = "ltr";
    b.append(m, n);
    b.onclick = () => visit(slots[i], true);
    return b;
  }),
);
addEventListener("keydown", (e) => {
  if (e.altKey || e.ctrlKey || e.metaKey || busy || !body.dataset.ready) return;
  const a = {
    ArrowLeft: [-1, 0],
    ArrowRight: [1, 0],
    ArrowUp: [0, 1],
    ArrowDown: [0, -1],
  }[e.key];
  if (e.key === "Escape") {
    if (inside) enter(false);
    else leave();
  } else if (inside && a) look(a[0] * 0.12, a[1] * 0.08);
  else if (cur && a) {
    if (a[0]) orbit.a += a[0] * 0.22;
    else orbit.zoom = clamp(orbit.zoom * (a[1] > 0 ? 1.12 : 0.89), 1, 2);
  } else if (!cur && (a || /^Key[WASD]$/.test(e.code))) {
    if (e.target.closest?.("#map") && a?.[0]) return;
    keys.add(e.code);
    walked = true;
    lay();
  } else return;
  dirty = 2;
  e.preventDefault();
});
addEventListener("keyup", (e) => keys.delete(e.code));
addEventListener("blur", () => keys.clear());
C.addEventListener("webglcontextlost", (e) => {
  e.preventDefault();
  location.reload();
});
size();
lay();
requestAnimationFrame(frame);
Promise.all(
  ["400 40px", "500 40px", "700 40px"].map((f) =>
    document.fonts.load(`${f} "Miriam Libre"`, "רכב V12"),
  ),
)
  .catch(() => {})
  .finally(signs);
fill();
window.__hall = {
  slots,
  me,
  orbit,
  visit,
  enter,
  look,
  near,
  stand: (x, z, y, p = -0.03) => {
    cur = dest = null;
    Object.assign(me, { x, z, yaw: y, pitch: p, vx: 0, vz: 0 });
    walked = true;
    lay();
    dirty = 8;
  },
  jump: () => {
    const q = spot();
    me.x = q.x;
    me.z = q.z;
    me.y = orbit.h;
    me.yaw = Math.atan2(me.x - cur.x, me.z - cur.z);
    there = true;
    dirty = 8;
  },
  skip: () => {
    if (busy) busy.t0 = -1e9;
  },
  freeze: (t) => {
    busy.t0 = performance.now() - t * 1e9;
    busy.ms = 1e9;
  },
};
