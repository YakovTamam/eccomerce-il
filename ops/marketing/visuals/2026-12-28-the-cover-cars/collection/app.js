// The-Cover, the garage: pick a real car, walk round it, get in.
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

const $ = (id) => document.getElementById(id);
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const v3 = (x, y, z) => new T.Vector3(x, y, z);
const stage = $("stage");
const cars = await (await fetch("cars.json")).json();

// room
const r = new T.WebGLRenderer({ antialias: true });
r.setPixelRatio(Math.min(devicePixelRatio, 2));
r.toneMapping = T.ACESFilmicToneMapping;
stage.prepend(r.domElement);
const el = r.domElement;
const s = new T.Scene();
s.background = new T.Color(0x1b1c20);
s.fog = new T.Fog(0x1b1c20, 9, 20);
const env = new T.Scene(),
  box = (w, h, d, x, y, z, v, c = 0xffffff) => {
    const m = new T.Mesh(
      new T.BoxGeometry(w, h, d),
      new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(v) }),
    );
    m.position.set(x, y, z);
    env.add(m);
  };
env.background = new T.Color(0x0b0c0f);
for (const z of [-2.4, 0, 2.4]) box(12, 0.05, 0.45, 0, 5, z, 16, 0xfff4e4);
box(9, 2.2, 0.1, 0, 2.4, -8, 2.6, 0xe4edff);
box(9, 2.2, 0.1, 0, 2.4, 8, 2.6, 0xe4edff);
box(0.1, 1.6, 5, -9, 2, 0, 3, 0xfff0dc);
box(0.1, 1.6, 5, 9, 2, 0, 3, 0xfff0dc);
box(40, 0.1, 40, 0, -2, 0, 0.035);
s.environment = new T.PMREMGenerator(r).fromScene(env, 0.012).texture;
const floor = new T.Mesh(
  new T.CircleGeometry(30, 64),
  new T.MeshStandardMaterial({
    color: 0x232327,
    roughness: 0.42,
    metalness: 0.2,
    envMapIntensity: 0.4,
  }),
);
floor.rotation.x = -Math.PI / 2;
s.add(floor);
const c2 = document.createElement("canvas");
c2.width = 512;
c2.height = 256;
const x2 = c2.getContext("2d"),
  g2 = x2.createRadialGradient(256, 128, 20, 256, 128, 128);
g2.addColorStop(0, "rgba(0,0,0,1)");
g2.addColorStop(0.62, "rgba(0,0,0,.92)");
g2.addColorStop(1, "rgba(0,0,0,0)");
x2.setTransform(2, 0, 0, 1, -256, 0);
x2.fillStyle = g2;
x2.fillRect(0, 0, 512, 256);
const shadow = new T.Mesh(
  new T.PlaneGeometry(1, 2.9),
  new T.MeshBasicMaterial({
    map: new T.CanvasTexture(c2),
    transparent: true,
    opacity: 0.92,
    depthWrite: false,
  }),
);
shadow.rotation.x = -Math.PI / 2;
shadow.position.y = 0.003;
s.add(shadow);
const strips = new T.Group();
strips.visible = false;
for (const z of [-2.4, 0, 2.4]) {
  const m = new T.Mesh(
    new T.BoxGeometry(12, 0.04, 0.16),
    new T.MeshBasicMaterial({ color: 0xfff1dc, fog: false }),
  );
  m.position.set(0, 4.6, z);
  strips.add(m);
}
s.add(strips);
const lamp = new T.PointLight(0xfff0dd, 0, 1.8, 1.6);
s.add(lamp);

// materials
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
  W = v3(-0.36, 0.933, 0);
const scr = new T.Mesh(
  new T.PlaneGeometry(0.095, 0.0574),
  new T.MeshBasicMaterial({ map: tex, toneMapped: false }),
);
scr.quaternion.setFromRotationMatrix(
  new T.Matrix4().makeBasis(v3(0, 0, -1), W, N),
);
s.add(scr);

// camera
const cam = new T.PerspectiveCamera(32, 1, 0.1, 60),
  o = new OrbitControls(cam, el);
o.enableDamping = true;
o.enablePan = false;
o.maxPolarAngle = 1.53;
o.target.set(0, 0.45, 0);
o.autoRotate = !calm;
o.autoRotateSpeed = 0.7;
o.addEventListener("start", () => {
  o.autoRotate = false;
});
let car = null,
  now = null,
  inside = false,
  busy = null,
  yaw = 0,
  pitch = 0,
  home = null,
  dist = 7.6;
const inFov = () => (cam.aspect < 1 ? 78 : 58);
function fit() {
  const w = stage.clientWidth,
    h = stage.clientHeight;
  r.setSize(w, h);
  cam.aspect = w / h;
  cam.fov = inside ? inFov() : 32;
  cam.updateProjectionMatrix();
  if (inside || busy) return;
  cam.near = 0.1;
  cam.updateProjectionMatrix();
  const len = car?.len ?? 4.8,
    half = Math.tan(0.279);
  dist = Math.max(
    ((len + 0.5) / (2 * half * cam.aspect)) * (cam.aspect < 1 ? 0.98 : 1.12),
    7.2 * (len / 4.7),
  );
  o.minDistance = 3;
  o.maxDistance = dist * 1.3;
  cam.position.sub(o.target).setLength(dist).add(o.target);
  s.fog.near = dist + 3;
  s.fog.far = dist + 16;
}
cam.position.set(-6.2, 1.9, 5.2);
new ResizeObserver(fit).observe(stage);

// one car at a time
const loader = new GLTFLoader();
loader.setMeshoptDecoder(MeshoptDecoder);
let ticket = 0;
async function bytes(c, onPart) {
  const res = await fetch(`cars/${c.id}.glb`);
  if (!res.ok) throw new Error(res.status);
  if (!res.body) return res.arrayBuffer();
  const parts = [],
    rd = res.body.getReader();
  let got = 0;
  for (;;) {
    const { done, value } = await rd.read();
    if (done) break;
    parts.push(value);
    got += value.length;
    onPart(Math.min(1, got / c.bytes));
  }
  return new Blob(parts).arrayBuffer();
}
function clear() {
  if (!now) return;
  s.remove(now.root);
  now.root.traverse((q) => q.geometry?.dispose());
  Object.values(now.M).forEach((m) => m.dispose());
  now = null;
}
async function show(c) {
  if (busy) return;
  const mine = ++ticket;
  if (inside) finish(false);
  car = c;
  $("maker").textContent = c.maker;
  $("model").textContent = c.model;
  $("line").textContent = c.line;
  document.querySelectorAll("#strip button").forEach((b) => {
    const on = b.dataset.id === c.id;
    b.setAttribute("aria-pressed", on);
    if (on)
      b.parentElement.scrollTo({
        left: b.offsetLeft - (b.parentElement.clientWidth - b.offsetWidth) / 2,
        behavior: calm ? "auto" : "smooth",
      });
  });
  if (location.hash.slice(1) !== c.id)
    history.replaceState(null, "", "#" + c.id);
  $("go").hidden = true;
  $("bar").hidden = false;
  $("bar").firstElementChild.style.width = "0";
  $("hint").textContent = "טוען את הרכב";
  delete document.body.dataset.ready;
  try {
    const buf = await bytes(c, (k) => {
      if (mine === ticket)
        $("bar").firstElementChild.style.width = k * 100 + "%";
    });
    const g = await loader.parseAsync(buf, "");
    if (mine !== ticket) return;
    clear();
    const M = materials(c),
      root = new T.Group(),
      doors = {},
      panels = [];
    for (const [n, z] of [
      ["DL", 1],
      ["DR", -1],
    ]) {
      const d = new T.Group();
      d.position.set(c.door.p[0], c.door.p[1], c.door.p[2] * z);
      root.add(d);
      doors[n] = d;
    }
    g.scene.traverse((q) => {
      if (!q.isMesh) return;
      const [n, side] = q.material.name.split(".")[0].split("_");
      q.material = M[n] ?? M.black;
      if (n === "glass") q.renderOrder = 2;
      if (side) panels.push([q, side]);
    });
    root.add(g.scene);
    s.add(root);
    root.updateMatrixWorld(true);
    for (const [q, side] of panels) doors[side].attach(q);
    const [dx, dz, sy, cy] = c.cab,
      zz = -cy * sy;
    now = {
      root,
      M,
      doors,
      eye: v3(-0.12 + dx, 0.795 + dz, zz),
      ahead: v3(-0.95 + dx, 0.655 + dz, zz * 0.87),
      via: c.via?.map((p) => v3(...p)) ?? [
        v3(1.05 + dx, 1.22 + dz * 0.6, 2.35),
        v3(0.27 + dx, 0.88 + dz, 1.08),
      ],
    };
    const lux = c.style === "lux";
    if (lux)
      scr.position
        .set(
          -0.828 +
            dx -
            0.055 * (zz / 0.44) ** 2 * (c.pano ? 1 : 0) +
            (c.pano ? 0 : 0.013),
          (c.scr?.[0] ?? 0.697) + dz,
          zz,
        )
        .addScaledVector(N, 0.004);
    else
      scr.position
        .set(-0.585 + dx, 0.605 + dz, zz)
        .addScaledVector(N, 0.0112)
        .addScaledVector(W, 0.007);
    scr.scale.setScalar(lux ? (c.scr?.[1] ?? 1.35) : 1);
    lamp.position.set(-0.35 + dx, 0.84 + dz, 0);
    shadow.scale.x = c.len * 1.32;
    dash(0);
    fit();
    $("go").hidden = false;
    $("bar").hidden = true;
    $("hint").textContent = "גוררים כדי לסובב, צובטים כדי להתקרב";
    document.body.dataset.ready = c.id;
  } catch (e) {
    if (mine !== ticket) return;
    console.error(e);
    $("bar").hidden = true;
    $("hint").textContent = "הרכב לא נטען. בחרו אותו שוב.";
  }
}

// getting in and out
const ease = (t) => t * t * (3 - 2 * t),
  part = (t, a, b) => ease(Math.min(1, Math.max(0, (t - a) / (b - a))));
function aim() {
  const f = now.ahead.clone().sub(now.eye),
    y = Math.atan2(f.z, f.x) - yaw,
    p = Math.asin(f.y / f.length()) + pitch;
  return now.eye
    .clone()
    .add(v3(Math.cos(y) * Math.cos(p), Math.sin(p), Math.sin(y) * Math.cos(p)));
}
function pose(t) {
  const k = part(t, 0, 0.32) - part(t, 0.8, 1),
    [a, b, c] = car.door.r;
  now.doors.DL.rotation.set(a * k, b * k, c * k);
  cam.position.copy(
    new T.CatmullRomCurve3(
      [home, ...now.via, now.eye],
      false,
      "centripetal",
    ).getPoint(part(t, 0.1, 0.86)),
  );
  cam.fov = 32 + (inFov() - 32) * part(t, 0.45, 0.92);
  cam.near = t > 0.4 ? 0.02 : 0.1;
  cam.updateProjectionMatrix();
  cam.lookAt(
    v3(0, 0.45, 0)
      .lerp(now.eye.clone().add(v3(-0.13, -0.17, -0.07)), part(t, 0.1, 0.5))
      .lerp(aim(), part(t, 0.55, 0.92)),
  );
  now.M.glass.opacity = 0.55 - 0.45 * part(t, 0.5, 0.95);
  strips.visible = t > 0.6;
  lamp.intensity = 0.5 * part(t, 0.4, 0.9);
  dash(part(t, 0.86, 1));
}
function move(to) {
  if (busy || !now) return;
  if (to) {
    home = cam.position.clone();
    yaw = pitch = 0;
  }
  o.enabled = o.autoRotate = false;
  $("go").disabled = true;
  document.body.dataset.moving = "1";
  busy = { to, t0: performance.now(), ms: calm ? 1 : 3800, yaw, pitch };
}
function finish(to) {
  busy = null;
  inside = to;
  delete document.body.dataset.moving;
  document.body.dataset.inside = to ? "1" : "";
  $("go").disabled = false;
  $("go").textContent = to ? "יציאה מהרכב" : "כניסה לרכב";
  $("hint").textContent = to
    ? "גוררים כדי להסתכל מסביב"
    : "גוררים כדי לסובב, צובטים כדי להתקרב";
  if (!to) {
    if (now) pose(0);
    o.target.set(0, 0.45, 0);
    o.enabled = true;
    fit();
  }
}
$("go").addEventListener("click", () => move(!inside));
let last = null;
const turn = (dx, dy) => {
  yaw = Math.max(-2.3, Math.min(2.3, yaw + dx));
  pitch = Math.max(-0.75, Math.min(0.5, pitch + dy));
};
el.addEventListener("pointerdown", (e) => {
  if (inside && !busy && !last) {
    last = { id: e.pointerId, x: e.clientX, y: e.clientY };
    el.setPointerCapture(e.pointerId);
  }
});
el.addEventListener("pointermove", (e) => {
  if (last?.id !== e.pointerId || busy) return;
  turn(-(e.clientX - last.x) * 0.0042, (e.clientY - last.y) * 0.0042);
  last.x = e.clientX;
  last.y = e.clientY;
});
for (const n of ["pointerup", "pointercancel"])
  el.addEventListener(n, (e) => {
    if (last?.id === e.pointerId) last = null;
  });

// picking
const step = (d) =>
  show(cars[(cars.indexOf(car) + d + cars.length) % cars.length]);
$("next").addEventListener("click", () => step(1));
$("prev").addEventListener("click", () => step(-1));
addEventListener("keydown", (e) => {
  const d = {
    ArrowLeft: [-0.12, 0],
    ArrowRight: [0.12, 0],
    ArrowUp: [0, 0.08],
    ArrowDown: [0, -0.08],
  }[e.key];
  if (d && inside && !busy) {
    turn(...d);
    e.preventDefault();
  } else if (!inside && !busy && e.key === "ArrowLeft") step(1);
  else if (!inside && !busy && e.key === "ArrowRight") step(-1);
  if (e.key === "Escape" && inside) move(false);
});
for (const c of cars) {
  const b = document.createElement("button"),
    i = new Image(),
    t = document.createElement("span");
  b.type = "button";
  b.dataset.id = c.id;
  b.setAttribute("aria-label", `${c.maker} ${c.model}`);
  i.src = `thumbs/${c.id}.jpg`;
  i.alt = "";
  t.textContent = c.model;
  t.dir = "ltr";
  b.append(i, t);
  b.addEventListener("click", () => show(c));
  $("strip").append(b);
}
const wanted = () => cars.find((c) => c.id === location.hash.slice(1));
addEventListener("hashchange", () => {
  const c = wanted();
  if (c && c !== car) show(c);
});
show(wanted() ?? cars[0]);

r.setAnimationLoop(() => {
  if (busy) {
    const q = Math.min(1, (performance.now() - busy.t0) / busy.ms);
    if (!busy.to) {
      const k = 1 - part(q, 0, 0.2);
      yaw = busy.yaw * k;
      pitch = busy.pitch * k;
    }
    pose(busy.to ? q : 1 - q);
    if (q === 1) finish(busy.to);
  } else if (inside && now) {
    cam.position.copy(now.eye);
    cam.lookAt(aim());
  } else o.update();
  r.render(s, cam);
});
window.__garage = {
  show,
  cars,
  view: (a, h, d) => {
    o.autoRotate = false;
    cam.position.set(Math.cos(a) * d, h, Math.sin(a) * d);
    o.update();
  },
  look: (y, p) => {
    yaw = y;
    pitch = p;
  },
  at: (t) => {
    home ??= cam.position.clone();
    o.enabled = o.autoRotate = false;
    busy = { to: true, t0: performance.now() - t * 1e9, ms: 1e9 };
  },
  off: () => finish(false),
};
