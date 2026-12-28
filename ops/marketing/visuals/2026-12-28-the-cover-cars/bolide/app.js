import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
const r = new T.WebGLRenderer({ antialias: true });
r.setPixelRatio(Math.min(devicePixelRatio, 2));
r.toneMapping = T.ACESFilmicToneMapping;
r.toneMappingExposure = 1;
document.body.prepend(r.domElement);
const s = new T.Scene();
s.background = new T.Color(0x15161a);
s.fog = new T.Fog(0x15161a, 9, 20);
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
const P = (o) => new T.MeshPhysicalMaterial({ side: T.DoubleSide, ...o }),
  M = {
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
// carbon: a 2x2 twill drawn in space, 7 mm tows, faded out before it can shimmer
for (const m of [M.carbon, M.matte, M.cabin])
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
const floor = new T.Mesh(
  new T.CircleGeometry(30, 64),
  new T.MeshStandardMaterial({
    color: 0x1b1b1e,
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
const x = c2.getContext("2d");
x.filter = "blur(18px)";
x.fillStyle = "#000";
x.fillRect(50, 48, 412, 160);
const sh = new T.Mesh(
  new T.PlaneGeometry(6.2, 3.1),
  new T.MeshBasicMaterial({
    map: new T.CanvasTexture(c2),
    transparent: true,
    opacity: 0.92,
    depthWrite: false,
  }),
);
sh.rotation.x = -Math.PI / 2;
sh.position.y = 0.003;
s.add(sh);
const cam = new T.PerspectiveCamera(32, 1, 0.1, 60),
  o = new OrbitControls(cam, r.domElement);
o.enableDamping = true;
o.enablePan = false;
o.maxPolarAngle = 1.53;
o.target.set(0, 0.45, 0);
o.autoRotate = !matchMedia("(prefers-reduced-motion: reduce)").matches;
o.autoRotateSpeed = 0.7;
o.addEventListener("start", () => {
  o.autoRotate = false;
});
function fit() {
  r.setSize(innerWidth, innerHeight);
  cam.aspect = innerWidth / innerHeight;
  cam.updateProjectionMatrix();
  if (document.body.dataset.inside) return;
  cam.fov = 32;
  cam.near = 0.1;
  cam.updateProjectionMatrix();
  const d =
    cam.aspect < 1 ? (5.4 / (2 * Math.tan(0.279) * cam.aspect)) * 1.02 : 7.6;
  o.minDistance = 3;
  o.maxDistance = d * 1.3;
  cam.position.sub(o.target).setLength(d).add(o.target);
  s.fog.near = d + 3;
  s.fog.far = d + 16;
}
cam.position.set(-6.2, 1.9, 5.2);
addEventListener("resize", fit);
fit();
const panels = [],
  doors = {};
for (const [n, z] of [
  ["DL", 1],
  ["DR", -1],
]) {
  const g = new T.Group();
  g.position.set(-0.42, 0.6, 0.8 * z);
  s.add(g);
  g.updateMatrixWorld(true);
  doors[n] = g;
}
const bin = Uint8Array.from(
  atob(document.getElementById("m").textContent),
  (c) => c.charCodeAt(0),
);
const L = new GLTFLoader();
L.setMeshoptDecoder(MeshoptDecoder);
L.parse(
  bin.buffer,
  "",
  (g) => {
    g.scene.traverse((q) => {
      if (q.isMesh) {
        const [n, side] = q.material.name.split(".")[0].split("_");
        q.material = M[n] ?? M.black;
        if (q.material === M.glass) q.renderOrder = 2;
        if (side) panels.push([q, side]);
      }
    });
    s.add(g.scene);
    g.scene.updateMatrixWorld(true);
    for (const [q, side] of panels) doors[side].attach(q);
    document.getElementById("go").hidden = false;
    document.body.dataset.ready = r.info.render.triangles;
    document.getElementById("w").remove();
  },
  (e) => {
    document.getElementById("w").textContent = "הדגם לא נטען. נסו לרענן.";
    console.error(e);
  },
);
const ui = (id) => document.getElementById(id),
  calm = matchMedia("(prefers-reduced-motion: reduce)").matches,
  v3 = (x, y, z) => new T.Vector3(x, y, z);
// the room's light strips, seen through the glass from inside
const strips = new T.Group();
strips.visible = false;
s.add(strips);
for (const z of [-2.4, 0, 2.4]) {
  const m = new T.Mesh(
    new T.BoxGeometry(12, 0.04, 0.16),
    new T.MeshBasicMaterial({ color: 0xfff1dc, fog: false }),
  );
  m.position.set(0, 4.6, z);
  strips.add(m);
}
const lamp = new T.PointLight(0xfff0dd, 0, 1.6, 1.6);
lamp.position.set(-0.35, 0.84, 0);
s.add(lamp);
// steering wheel screen
const cs = document.createElement("canvas");
cs.width = 768;
cs.height = 464;
const cx = cs.getContext("2d"),
  tex = new T.CanvasTexture(cs);
tex.colorSpace = T.SRGBColorSpace;
tex.anisotropy = 8;
function dash(k) {
  // k: 0 dark, 1 on
  cx.fillStyle = "#04060a";
  cx.fillRect(0, 0, 768, 464);
  if (k > 0) {
    cx.globalAlpha = Math.min(1, k * 1.4);
    for (let i = 0; i < 24; i++) {
      cx.fillStyle = i / 24 > k ? "#13202e" : i > 19 ? "#ff3a2a" : "#36a8f5";
      cx.fillRect(36 + i * 29, 36, 22, 58);
    }
    cx.fillStyle = "#f4f7fa";
    cx.textAlign = "center";
    cx.font = "700 230px system-ui,sans-serif";
    cx.fillText("0", 250, 330);
    cx.font = "500 44px system-ui,sans-serif";
    cx.fillStyle = "#9fb2c4";
    cx.fillText("km/h", 250, 400);
    cx.fillStyle = "#36a8f5";
    cx.font = "700 190px system-ui,sans-serif";
    cx.fillText("N", 560, 318);
    cx.globalAlpha = 1;
  }
  tex.needsUpdate = true;
}
dash(0);
const N = v3(0.933, 0.36, 0),
  W = v3(-0.36, 0.933, 0),
  scr = new T.Mesh(
    new T.PlaneGeometry(0.095, 0.0574),
    new T.MeshBasicMaterial({ map: tex, toneMapped: false }),
  );
scr.position
  .set(-0.585, 0.605, 0.27)
  .addScaledVector(N, 0.0112)
  .addScaledVector(W, 0.007);
scr.quaternion.setFromRotationMatrix(
  new T.Matrix4().makeBasis(v3(0, 0, -1), W, N),
);
s.add(scr);
// getting in and out
const EYE = v3(-0.12, 0.795, 0.27),
  AHEAD = v3(-0.95, 0.655, 0.235),
  look = v3(0, 0.45, 0);
let inside = false,
  busy = null,
  yaw = 0,
  pitch = 0,
  home = null,
  outFov = 32;
const ease = (t) => t * t * (3 - 2 * t),
  part = (t, a, b) => ease(Math.min(1, Math.max(0, (t - a) / (b - a))));
const inFov = () => (cam.aspect < 1 ? 78 : 58),
  aim = () => {
    const f = AHEAD.clone().sub(EYE);
    const y = Math.atan2(f.z, f.x) - yaw,
      p = Math.asin(f.y / f.length()) + pitch;
    return EYE.clone().add(
      v3(Math.cos(y) * Math.cos(p), Math.sin(p), Math.sin(y) * Math.cos(p)),
    );
  };
function door(k) {
  for (const [n, z] of [
    ["DL", 1],
    ["DR", -1],
  ]) {
    const w = n === "DL" ? k : 0;
    doors[n].rotation.set(z * 0.3 * w, 0, 1.28 * w);
  }
}
function pose(t) {
  // 0 outside, 1 in the seat
  door(part(t, 0, 0.32) - part(t, 0.8, 1));
  const p = new T.CatmullRomCurve3(
      [home.p, v3(1.15, 1.2, 2.3), v3(0.27, 0.88, 1.05), EYE],
      false,
      "centripetal",
    ),
    u = part(t, 0.1, 0.86);
  cam.position.copy(p.getPoint(u));
  look
    .copy(v3(0, 0.45, 0))
    .lerp(v3(-0.25, 0.62, 0.2), part(t, 0.1, 0.5))
    .lerp(aim(), part(t, 0.55, 0.92));
  cam.fov = outFov + (inFov() - outFov) * part(t, 0.45, 0.92);
  cam.near = t > 0.4 ? 0.02 : 0.1;
  cam.updateProjectionMatrix();
  cam.lookAt(look);
  M.glass.opacity = 0.55 - 0.45 * part(t, 0.5, 0.95);
  strips.visible = t > 0.6;
  lamp.intensity = 0.5 * part(t, 0.4, 0.9);
  dash(part(t, 0.86, 1));
}
function move(to) {
  if (busy) return;
  if (to) {
    home = { p: cam.position.clone() };
    yaw = pitch = 0;
  }
  o.enabled = false;
  o.autoRotate = false;
  ui("go").disabled = true;
  busy = {
    to,
    t0: performance.now(),
    ms: calm ? 1 : 3800,
    from: { yaw, pitch },
  };
}
function done(to) {
  busy = null;
  inside = to;
  ui("go").disabled = false;
  ui("go").textContent = to ? "יציאה מהרכב" : "כניסה לרכב";
  ui("hint").textContent = to
    ? "גוררים כדי להסתכל מסביב"
    : "גוררים כדי לסובב, צובטים כדי להתקרב";
  if (!to) {
    o.target.set(0, 0.45, 0);
    o.enabled = true;
    fit();
  }
  document.body.dataset.inside = to ? "1" : "";
}
ui("go").addEventListener("click", () => move(!inside));
let last = null;
const el = r.domElement,
  turn = (dx, dy) => {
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
  if (!last || last.id !== e.pointerId || busy) return;
  const k = 0.0042;
  turn(-(e.clientX - last.x) * k, (e.clientY - last.y) * k);
  last.x = e.clientX;
  last.y = e.clientY;
});
for (const n of ["pointerup", "pointercancel"])
  el.addEventListener(n, (e) => {
    if (last?.id === e.pointerId) last = null;
  });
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
  }
  if (e.key === "Escape" && inside) move(false);
});
addEventListener("resize", () => {
  if (inside || busy) {
    cam.fov = inFov();
    cam.updateProjectionMatrix();
  }
});
window.__v = (a, h, d) => {
  o.autoRotate = false;
  cam.position.set(Math.cos(a) * d, h, Math.sin(a) * d);
  o.update();
};
window.__p = (t, y = 0, p = 0) => {
  o.enabled = false;
  o.autoRotate = false;
  home ??= { p: cam.position.clone() };
  yaw = y;
  pitch = p;
  busy = { hold: 1 };
  pose(t);
};
r.setAnimationLoop(() => {
  if (busy && !busy.hold) {
    const q = Math.min(1, (performance.now() - busy.t0) / busy.ms);
    if (!busy.to) {
      const k = 1 - part(q, 0, 0.2);
      yaw = busy.from.yaw * k;
      pitch = busy.from.pitch * k;
    }
    pose(busy.to ? q : 1 - q);
    if (q === 1) done(busy.to);
  } else if (inside) {
    cam.position.copy(EYE);
    cam.lookAt(aim());
  } else if (!busy) o.update();
  r.render(s, cam);
});
