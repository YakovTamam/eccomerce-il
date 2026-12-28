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
for (const m of [M.carbon, M.matte])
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
        q.material = M[q.material.name.split(".")[0]] ?? M.black;
        if (q.material === M.glass) q.renderOrder = 2;
      }
    });
    s.add(g.scene);
    document.body.dataset.ready = r.info.render.triangles;
    document.getElementById("w").remove();
  },
  (e) => {
    document.getElementById("w").textContent = "הדגם לא נטען. נסו לרענן.";
    console.error(e);
  },
);
window.__v = (a, h, d) => {
  o.autoRotate = false;
  cam.position.set(Math.cos(a) * d, h, Math.sin(a) * d);
  o.update();
};
r.setAnimationLoop(() => {
  o.update();
  r.render(s, cam);
});
