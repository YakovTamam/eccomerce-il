import * as T from "three";
import { Cloth, NX, NZ, N, BOX } from "./cloth.js";
import { engine } from "./engine.js";
import { bays, stage, floorTex, wordTex, BACK, TOP } from "./room.js";
/* global __V__ -- a name that changes with the files */
const BASE = "/demo/the-cover/",
  $ = (s) => document.querySelector(s),
  clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
  calm = matchMedia("(prefers-reduced-motion: reduce)").matches,
  SLOT = 9;
const CARS = [
  {
    id: "gahelet",
    name: "גחלת",
    line: "קופה נמוכה עם גג זכוכית. הדלתות נפתחות כלפי מעלה.",
    cloth: "#8f7f66",
    voice: [52, 3],
    doors: [
      ["doorA", [0, -1, -0.75], 0.95],
      ["doorB", [0, 1, -0.75], 0.95],
    ],
    paints: [
      ["אדום גחלת", "#8c0508"],
      ["ירוק אורן", "#0b3a2a"],
      ["שמפניה", "#a38d6d"],
      ["שחור", "#0b0c0e"],
    ],
    dark: "#0c0c0d",
  },
  {
    id: "lahav",
    name: "להב",
    line: "מרכב מפוסל כמו מתכת מקופלת, עם פס אור אחד לכל רוחב הזנב.",
    cloth: "#6b6e73",
    voice: [61, 4],
    paints: [
      ["כסף נוזלי", "#8f979e"],
      ["כתום שקיעה", "#b83a08"],
      ["סגול לילה", "#24133f"],
      ["לבן חלב", "#c9c6be"],
    ],
  },
  {
    id: "zerem",
    name: "זרם",
    line: "קו אחד רציף מהחרטום עד הזנב, בלי אף פינה חדה.",
    cloth: "#4d5f68",
    voice: [47, 3],
    paints: [
      ["כחול זרם", "#12407f"],
      ["טורקיז עמוק", "#04545a"],
      ["אבן חול", "#8c7a60"],
      ["גרפיט", "#23262a"],
    ],
  },
  {
    id: "dmama",
    name: "דממה",
    line: "ארבע דלתות וסלון שלם בפנים. מתניעה כמעט בלי קול.",
    cloth: "#85736a",
    voice: null,
    doors: ["doorA", "doorB", "doorC", "doorD"].map((d) => [d]),
    paints: [
      ["פנינה", "#a9a59d"],
      ["יין", "#4a0716"],
      ["ירוק זית", "#30351c"],
      ["כחול חצות", "#0a1730"],
    ],
  },
];
let cur = 0,
  open = false,
  busy = false,
  yaw = 0,
  vyaw = 0,
  pitch = 0,
  zoom = 1,
  camX = 0,
  near = 0,
  intro = calm ? 0 : 1,
  walk = 0,
  dirty = 8,
  shade = true,
  lit = 0,
  litTo = 0,
  doorsTo = 0;
const body = document.body,
  state = (s) => {
    body.dataset.state = s;
  };
const ren = new T.WebGLRenderer({
  canvas: $("#c"),
  antialias: true,
  powerPreference: "high-performance",
});
ren.toneMapping = T.ACESFilmicToneMapping;
ren.toneMappingExposure = 1.05;
ren.shadowMap.enabled = true;
ren.shadowMap.type = T.PCFShadowMap;
ren.shadowMap.autoUpdate = false;
let ratio = Math.min(devicePixelRatio, 2);
const scene = new T.Scene(),
  HALL = new T.Color("#17120e");
scene.background = HALL;
scene.fog = new T.Fog(HALL, 22, 44);
const cam = new T.PerspectiveCamera(26, 1, 0.1, 60);

/* the hall */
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
  const p = new T.PMREMGenerator(ren);
  scene.environment = p.fromScene(e, 0.006).texture;
  p.dispose();
}
const floor = new T.Mesh(
  new T.PlaneGeometry(72, 40),
  new T.MeshStandardMaterial({
    map: floorTex(),
    roughness: 0.5,
    metalness: 0.15,
    envMapIntensity: 0.4,
    transparent: true,
    opacity: 0.7,
  }),
);
floor.material.map.repeat.set(72 / 3, 40 / 3);
floor.rotation.x = -Math.PI / 2;
floor.receiveShadow = true;
floor.renderOrder = 1;
scene.add(floor);
const bay = bays(SLOT);
const lamp = new T.SpotLight("#fff0dc", 210, 24, 0.6, 0.9);
lamp.position.set(1.4, 7.4, 3);
lamp.castShadow = true;
lamp.shadow.mapSize.set(1024, 1024);
lamp.shadow.bias = -0.0008;
lamp.shadow.normalBias = 0.03;
lamp.shadow.camera.near = 3;
lamp.shadow.camera.far = 13;
scene.add(lamp, lamp.target, new T.HemisphereLight("#fff1df", "#54483c", 0.55));
const soft = (stops, W = 256) => {
  const c = document.createElement("canvas");
  c.width = c.height = W;
  const g = c.getContext("2d"),
    r = g.createRadialGradient(W / 2, W / 2, 0, W / 2, W / 2, W / 2);
  stops.forEach(([a, s]) => r.addColorStop(a, s));
  g.fillStyle = r;
  g.fillRect(0, 0, W, W);
  return new T.CanvasTexture(c);
};
const darkTex = soft([
    [0, "rgba(0,0,0,.95)"],
    [0.55, "rgba(0,0,0,.75)"],
    [1, "rgba(0,0,0,0)"],
  ]),
  glowTex = soft([
    [0, "#fff"],
    [0.12, "rgba(255,255,255,.55)"],
    [0.4, "rgba(255,255,255,.1)"],
    [1, "rgba(255,255,255,0)"],
  ]);
const beamTex = (() => {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 128;
  const x = c.getContext("2d"),
    d = x.createImageData(256, 128);
  for (let j = 0; j < 128; j++)
    for (let i = 0; i < 256; i++) {
      const u = i / 255,
        v = (j / 127 - 0.5) / (0.12 + u * 0.38),
        a = Math.max(0, 1 - v * v) ** 2 * (1 - u) ** 1.6 * Math.min(1, u * 9),
        o = (j * 256 + i) * 4;
      d.data[o] = d.data[o + 1] = d.data[o + 2] = 255;
      d.data[o + 3] = a * 255;
    }
  x.putImageData(d, 0, 0);
  return new T.CanvasTexture(c);
})();
const weave = (() => {
  const W = 128,
    c = document.createElement("canvas");
  c.width = c.height = W;
  const x = c.getContext("2d"),
    d = x.createImageData(W, W);
  for (let i = 0; i < W * W; i++) {
    const u = i % W,
      v = (i / W) | 0,
      over = ((u >> 2) + (v >> 2)) & 1;
    d.data[i * 4] =
      128 + (over ? ((u & 3) - 1.5) * 26 : 0) + Math.random() * 14 - 7;
    d.data[i * 4 + 1] =
      128 + (over ? 0 : ((v & 3) - 1.5) * 26) + Math.random() * 14 - 7;
    d.data[i * 4 + 2] = 255;
    d.data[i * 4 + 3] = 255;
  }
  x.putImageData(d, 0, 0);
  const t = new T.CanvasTexture(c);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.repeat.set(46, 32);
  t.anisotropy = 4;
  return t;
})();

/* files: the packed copy first, the plain one if that fails */
const read = async (name) => {
  let bad;
  for (const e of [".bin.br", ".bin"])
    try {
      const r = await fetch(`${BASE}cars/${name}${e}?v=${__V__}`);
      if (!r.ok) throw Error(`${name}: ${r.status}`);
      return await r.arrayBuffer();
    } catch (x) {
      bad = x;
    }
  throw bad;
};
const unzig = (a, b) => {
  const z = a | (b << 8);
  return (z >> 1) ^ -(z & 1);
};
function readCover(buf) {
  const D = new Uint8Array(buf),
    P = new Float32Array(N * 3),
    F = new Int8Array(BOX.nx * BOX.ny * BOX.nz);
  if (D.length !== N * 6 + F.length) throw Error("cover file: wrong size");
  for (let k = 0; k < 3; k++) {
    let p = 0;
    for (let i = 0; i < N; i++) {
      p = ((p + unzig(D[k * N + i], D[(k + 3) * N + i])) << 16) >> 16;
      P[i * 3 + k] = p / 5000;
    }
  }
  let p = 0;
  for (let i = 0; i < F.length; i++) {
    p = ((p + D[N * 6 + i]) << 24) >> 24;
    F[i] = p;
  }
  return { P, F };
}
function readCar(buf) {
  const n = new DataView(buf).getUint32(0, true),
    h = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))),
    D = new Uint8Array(buf, 4 + n);
  h.geo = h.parts.map((q) => {
    const V = q.v,
      P = new Int16Array(V * 3),
      Q = new Int8Array(V * 3),
      I = V > 65535 ? new Uint32Array(q.i) : new Uint16Array(q.i);
    for (let k = 0; k < 3; k++) {
      let p = 0,
        m = 0;
      for (let i = 0; i < V; i++) {
        p =
          ((p + unzig(D[q.at + k * V + i], D[q.at + (k + 3) * V + i])) << 16) >>
          16;
        P[i * 3 + k] = p;
        m = ((m + D[q.at + (k + 6) * V + i]) << 24) >> 24;
        Q[i * 3 + k] = m;
      }
    }
    let hi = 0;
    for (let i = 0; i < q.i; i++) {
      const d =
        D[q.ix + i] | (D[q.ix + q.i + i] << 8) | (D[q.ix + 2 * q.i + i] << 16);
      I[i] = hi - d;
      if (!d) hi++;
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.BufferAttribute(P, 3, true));
    g.setAttribute("normal", new T.BufferAttribute(Q, 3, true));
    g.setIndex(new T.BufferAttribute(I, 1));
    g.boundingSphere = new T.Sphere(new T.Vector3(), 1.8);
    return g;
  });
  return h;
}

/* surfaces */
const std = (color, metalness, roughness, more) =>
  new T.MeshStandardMaterial({ color, metalness, roughness, side: 2, ...more });
const surfaces = (c) => ({
  paint: new T.MeshPhysicalMaterial({
    color: c.paints[0][1],
    metalness: 0.62,
    roughness: 0.3,
    clearcoat: 1,
    clearcoatRoughness: 0.035,
    side: 2,
  }),
  paint2: std(c.dark ?? "#0c0c0d", 0.7, 0.28),
  black: std("#08080a", 0, 0.62),
  trim: std("#5b4a3a", 0, 0.55),
  gloss: std("#030304", 0.2, 0.04),
  glass: std("#07090a", 0.3, 0.03, {
    transparent: true,
    opacity: 0.62,
    depthWrite: false,
    side: 0,
  }),
  cover: std("#0a0b0c", 0.2, 0.03, {
    transparent: true,
    opacity: 0.4,
    depthWrite: false,
  }),
  redcover: std("#4a0204", 0.1, 0.06, {
    emissive: "#ff1408",
    emissiveIntensity: 0,
    transparent: true,
    opacity: 0.62,
    depthWrite: false,
  }),
  chrome: std("#c9ccd0", 1, 0.1),
  metal: std("#7b7e82", 1, 0.34),
  rim: std("#17181a", 0.9, 0.3),
  rim2: std("#8a8d91", 1, 0.25),
  caliper: std("#7a5a22", 0.8, 0.35),
  tire: std("#0b0b0c", 0, 0.82),
  dash: std("#0a0a0a", 0, 0.5, { emissive: "#ffb46a", emissiveIntensity: 0 }),
  lamp: std("#d8dde2", 0.4, 0.2, { emissive: "#fff3df", emissiveIntensity: 0 }),
  tail: std("#5a0306", 0.3, 0.25, {
    emissive: "#ff1408",
    emissiveIntensity: 0,
  }),
});

/* one place in the hall per car */
const slots = CARS.map((c, i) => {
  const g = new T.Group();
  g.position.x = -i * SLOT;
  scene.add(g);
  const turn = new T.Group();
  g.add(turn);
  const under = new T.Mesh(
    new T.PlaneGeometry(6.4, 3.6),
    new T.MeshBasicMaterial({
      map: darkTex,
      transparent: true,
      depthWrite: false,
    }),
  );
  under.rotation.x = -Math.PI / 2;
  under.position.y = 0.004;
  under.renderOrder = 2;
  turn.add(under);
  const word = new T.Group(),
    sign = (o, z) => {
      const m = new T.Mesh(
        new T.PlaneGeometry(1, 640 / 1536),
        new T.MeshBasicMaterial({
          transparent: true,
          opacity: 0,
          depthWrite: false,
          fog: false,
          ...o,
        }),
      );
      m.position.z = z;
      word.add(m);
      return m;
    };
  word.halo = sign({ color: "#ffdca8", blending: T.AdditiveBlending }, 0.02);
  word.face = sign({ color: "#1d130b" }, 0.09);
  word.position.z = BACK + 0.02;
  const room = bay();
  g.add(word, room);
  turn.add(stage());
  return { c, g, turn, word, doors: {}, paint: 0 };
});
const mirror = (o) => {
  const m = new T.Group();
  m.scale.y = -1;
  m.add(o);
  return m;
};
function hang(s, { P, F }) {
  s.P = P;
  s.F = F;
  const geo = new T.BufferGeometry();
  s.pos = new T.BufferAttribute(P.slice(), 3);
  geo.setAttribute("position", s.pos);
  const uv = new Float32Array(N * 2),
    I = [];
  for (let j = 0; j < NZ; j++)
    for (let i = 0; i < NX; i++) {
      uv[(j * NX + i) * 2] = i / NX;
      uv[(j * NX + i) * 2 + 1] = j / NZ;
      if (i < NX - 1 && j < NZ - 1) {
        const a = j * NX + i;
        I.push(a, a + NX, a + 1, a + 1, a + NX, a + NX + 1);
      }
    }
  geo.setAttribute("uv", new T.BufferAttribute(uv, 2));
  geo.setIndex(I);
  geo.computeVertexNormals();
  const mat = new T.MeshPhysicalMaterial({
    color: s.c.cloth,
    side: 2,
    roughness: 0.62,
    sheen: 0.9,
    sheenRoughness: 0.4,
    sheenColor: new T.Color("#fff2e0"),
    envMapIntensity: 0.7,
    normalMap: weave,
    normalScale: new T.Vector2(0.35, 0.35),
    transparent: true,
  });
  mat.onBeforeCompile = (q) => {
    q.vertexShader = q.vertexShader.replace(
      "#include <project_vertex>",
      "#include <project_vertex>\n{ vec4 nearer = projectionMatrix * vec4(mvPosition.xyz * (1. - .09 / length(mvPosition.xyz)), 1.); gl_Position.z = nearer.z / nearer.w * gl_Position.w; }",
    );
  };
  s.cloth = new T.Mesh(geo, mat);
  s.cloth.castShadow = true;
  s.cloth.frustumCulled = false;
  s.cloth.renderOrder = 3;
  const lowMat = new T.MeshStandardMaterial({
    color: s.c.cloth,
    side: 2,
    roughness: 0.7,
  });
  const low = new T.Mesh(geo, lowMat);
  low.frustumCulled = false;
  s.clothLow = mirror(low);
  s.turn.add(s.cloth, s.clothLow);
  dirty = 8;
  shade = true;
}
function park(s, h) {
  const M = (s.mat = surfaces(s.c)),
    car = new T.Group(),
    low = new T.Group();
  M.paint.color.set(s.c.paints[s.paint][1]);
  const box = {};
  for (const root of [car, low]) {
    const groups = {},
      into = (part) =>
        (groups[part] ??= (() => {
          const g = new T.Group();
          root.add(g);
          const d = h.doors[part];
          if (d) {
            g.position.fromArray(d.at);
            (s.doors[part] ??= { ...d, g: [] }).g.push(g);
          }
          return g;
        })());
    h.parts.forEach((q, i) => {
      const wheel = q.part.startsWith("wheel"),
        m = new T.Mesh(h.geo[i], M[q.role] ?? M.black);
      m.scale.setScalar(q.half);
      m.position.fromArray(q.mid);
      if (root === car) m.castShadow = !/glass|cover/.test(q.role);
      if (/glass|cover/.test(q.role)) m.renderOrder = 4;
      const d = h.doors[q.part];
      if (d) m.position.sub(new T.Vector3(...d.at));
      if (root === low && /glass|cover|dash/.test(q.role)) return;
      into(q.part).add(m);
      if (root === car && /lamp|tail/.test(q.role))
        (box[q.role] ??= []).push(h.geo[i], q);
      if (wheel) {
        const r = into(q.part + "2");
        r.scale.z = -1;
        r.add(m.clone());
      }
    });
    const steer = ["wheelF", "wheelF2"].map((w) => [groups[w], h.hub[0]]);
    for (const [g, u] of steer)
      if (g) {
        const z = g === groups.wheelF2 ? -u[2] : u[2],
          p = new T.Group();
        root.add(p);
        p.position.set(u[0], 0, z);
        (s.steer ??= []).push(p);
        g.position.set(-u[0], 0, -z);
        p.add(g);
      }
  }
  s.glow = [];
  for (const [role, L] of Object.entries(box))
    for (const side of [-1, 1]) {
      const v = new T.Vector3(),
        a = new T.Box3();
      for (let i = 0; i < L.length; i += 2) {
        const A = L[i].attributes.position,
          q = L[i + 1];
        for (let k = 0; k < A.count; k++) {
          v.fromBufferAttribute(A, k)
            .multiplyScalar(q.half)
            .add(new T.Vector3(...q.mid));
          if (v.z * side > 0.25) a.expandByPoint(v);
        }
      }
      if (a.isEmpty()) continue;
      a.getCenter(v);
      const sp = new T.Sprite(
        new T.SpriteMaterial({
          map: glowTex,
          color: role === "lamp" ? "#ffeccf" : "#ff2a14",
          blending: T.AdditiveBlending,
          transparent: true,
          depthWrite: false,
          opacity: 0,
          fog: false,
        }),
      );
      sp.scale.setScalar(role === "lamp" ? 1.05 : 0.8);
      sp.position.copy(v);
      sp.position.x += role === "lamp" ? 0.05 : -0.08;
      sp.position.z += side * 0.04;
      sp.userData = new T.Vector3(
        role === "lamp" ? 1 : -1,
        0,
        side * 0.75,
      ).normalize();
      sp.renderOrder = 6;
      car.add(sp);
      s.glow.push(sp);
      if (role === "lamp") {
        const b = new T.Mesh(
          new T.PlaneGeometry(5, 2.6),
          new T.MeshBasicMaterial({
            map: beamTex,
            color: "#ffe6c0",
            blending: T.AdditiveBlending,
            transparent: true,
            opacity: 0,
            depthWrite: false,
          }),
        );
        b.rotation.x = -Math.PI / 2;
        b.position.set(v.x + 2.5, 0.012, v.z);
        b.renderOrder = 3;
        car.add(b);
        (s.beams ??= []).push(b);
      }
    }
  s.car = car;
  s.low = mirror(low);
  s.turn.add(car, s.low);
  s.ready = true;
  dirty = 8;
  shade = true;
  if (s === slots[cur]) said();
}
const thrifty = () => {
  const c = navigator.connection;
  return !!c && (c.saveData || /2g/.test(c.effectiveType ?? ""));
};
const fetchCover = (s) =>
    (s.cov ??= read(s.c.id + "-cover")
      .then((b) => hang(s, readCover(b)))
      .catch((e) => {
        s.cov = null;
        throw e;
      })),
  fetchCar = (s) =>
    (s.get ??= read(s.c.id)
      .then((b) => park(s, readCar(b)))
      .catch((e) => {
        s.get = null;
        throw e;
      }));
async function want(i) {
  const s = slots[i];
  try {
    await fetchCover(s);
    if (intro === 1)
      await Promise.race([
        Promise.allSettled(
          [i + 1, i - 1].map((j) =>
            fetchCover(slots[(j + slots.length) % slots.length]),
          ),
        ),
        new Promise((k) => setTimeout(k, 1500)),
      ]);
    walk = 1;
    body.dataset.ready = "1";
    $("#ld").hidden = true;
    await fetchCar(s);
    $("#err").hidden = true;
    if (!thrifty())
      for (const j of [i + 1, i - 1]) {
        const n = slots[(j + slots.length) % slots.length];
        await fetchCover(n);
        await fetchCar(n);
      }
  } catch {
    if (i === cur && !s.ready) {
      $("#ld").hidden = true;
      $("#err").hidden = false;
    }
  }
}

/* the cover */
let rough = false,
  cost = 0,
  sim = null,
  hand = null,
  still = 0,
  gone = 0,
  script = null;
const ray = new T.Raycaster(),
  v2 = new T.Vector2(),
  plane = new T.Plane(),
  tmp = new T.Vector3();
const simFor = (s) => {
  if (sim?.s !== s) {
    sim = new Cloth(s.F, (s.c.id === "dmama" ? 5.1 : 4.6) + 1.9, 4.5);
    sim.s = s;
    sim.set(s.P);
  }
  return sim;
};
const aim = (e) => {
  v2.set((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2);
  ray.setFromCamera(v2, cam);
};
function grabAt(e) {
  const s = slots[cur];
  if (!s.cloth?.visible || open || !s.ready || script) return false;
  aim(e);
  s.cloth.geometry.computeBoundingSphere();
  const h = ray.intersectObject(s.cloth, false)[0];
  if (!h) return false;
  const c = simFor(s),
    p = s.turn.worldToLocal(h.point.clone());
  c.take(p.toArray(), 0.34);
  plane.setFromNormalAndCoplanarPoint(
    cam.getWorldDirection(tmp).negate(),
    h.point,
  );
  hand = { from: p.clone(), max: 0 };
  still = 0;
  dirty = 2;
  body.classList.add("hold");
  return true;
}
function moveHand(e) {
  aim(e);
  if (!ray.ray.intersectPlane(plane, tmp)) return;
  const p = slots[cur].turn.worldToLocal(tmp.clone()),
    d = p.distanceTo(hand.from);
  p.y = Math.max(0.1, p.y + Math.min(0.5, d * 0.18));
  sim.grab?.to.splice(0, 3, ...p.toArray());
  hand.max = Math.max(hand.max, d);
  hand.to = p;
  if (d > 2.6) letGo(true);
}
function letGo(done) {
  if (!hand) return;
  body.classList.remove("hold");
  const d = hand.to ? hand.to.clone().sub(hand.from) : new T.Vector3();
  d.y = 0;
  if (done || hand.max > 1.1) {
    if (d.length() < 0.5) d.set(-1, 0, 0);
    sweep(d.normalize());
  } else {
    sim.grab = null;
  }
  hand = null;
}
function sweep(dir, from) {
  const G = sim.grab,
    a = from ?? new T.Vector3(...G.at),
    t0 = sim.t ?? 0;
  script = (t) => {
    const u = t - t0;
    G.to = [
      a.x + dir.x * u * 6.4,
      Math.max(
        0.5,
        a.y +
          Math.min(1.5, u * 3.2) * (a.y < 1.3 ? 1 : 0.4) -
          Math.max(0, u - 1.1) * 0.9,
      ),
      a.z * Math.max(0, 1 - u) + dir.z * u * 6.4,
    ];
  };
  busy = true;
  state("pull");
  lay();
}
function pullOff() {
  const s = slots[cur];
  if (open || script || !s.ready || !s.cloth?.visible) return;
  if (calm) {
    finish();
    return;
  }
  const c = simFor(s);
  let best = -1e9,
    at = null;
  const side = Math.sign(Math.sin(-yawNow() + 0.001)) || 1;
  for (let i = 0; i < N; i++) {
    const x = c.P[i * 3],
      y = c.P[i * 3 + 1],
      z = c.P[i * 3 + 2],
      q = x - Math.abs(z - side * 0.35) * 1.5 - Math.abs(y - 0.5);
    if (q > best) {
      best = q;
      at = [x, y, z];
    }
  }
  c.take(at, 0.42);
  still = 0;
  sweep(new T.Vector3(-1, 0, 0), new T.Vector3(...at));
  dirty = 2;
}
function finish() {
  const s = slots[cur];
  script = null;
  hand = null;
  busy = false;
  sim = null;
  gone = 0;
  s.cloth.visible = s.clothLow.visible = false;
  s.cloth.material.opacity = 1;
  open = true;
  shade = true;
  dirty = 8;
  state("open");
  lay();
  said();
  $("#live").textContent = `${s.c.name} נחשף`;
  if (document.activeElement === $("#go") || document.activeElement === body)
    $("#start").focus({ preventScroll: true });
}
function coverUp() {
  delete body.dataset.bare;
  const s = slots[cur];
  if (!open || script) return;
  start(false);
  doorsTo = 0;
  zoom = 1;
  open = false;
  s.cloth.visible = s.clothLow.visible = true;
  if (calm) reset(s);
  else {
    const c = simFor(s);
    c.flat(1.95, cur + 2);
    c.fall = true;
    still = 0;
    for (const d of Object.values(s.doors)) d.now = 0;
    swing(s);
  }
  state("covered");
  lay();
  said();
  dirty = 2;
  $("#go").focus({ preventScroll: true });
}
function reset(s) {
  if (!s.cloth) return;
  s.pos.array.set(s.P);
  s.pos.needsUpdate = true;
  s.cloth.geometry.computeVertexNormals();
  s.cloth.visible = s.clothLow.visible = true;
  s.cloth.material.opacity = 1;
  if (sim?.s === s) sim = null;
  for (const d of Object.values(s.doors)) d.now = 0;
  swing(s);
  shade = true;
}

/* doors, lights, engine */
const swing = (s) => {
  for (const [n, axis, angle] of s.c.doors ?? []) {
    const d = s.doors[n];
    if (!d) continue;
    const a = new T.Vector3(...(axis ?? d.axis)).normalize();
    d.g.forEach((g) =>
      g.quaternion.setFromAxisAngle(a, (angle ?? d.angle) * (d.now ?? 0)),
    );
  }
  shade = true;
};
const voice = engine();
function start(on) {
  if (on === !!litTo) return;
  litTo = on ? 1 : 0;
  if (on) voice.start(slots[cur].c.voice);
  else voice.stop();
  $("#start").setAttribute("aria-pressed", String(on));
  $("#start span").textContent = on ? "לכבות" : "להניע";
  $("#tip").textContent = on ? "" : TIP;
  dirty = 2;
}

/* the words */
const TIP = "לחיצה ארוכה מניעה";
const lay = () => {
  const s = slots[cur];
  $("#go").hidden = open || busy;
  $("#tools").hidden = !open;
  $("#bar").hidden = busy;
  $("#door").hidden = !s.c.doors;
  $("#prev").hidden = $("#next").hidden = busy;
  body.dataset.car = s.c.id;
};
function said() {
  const s = slots[cur];
  $("#nm").textContent = s.c.name;
  $("#ln").textContent = open
    ? s.c.line
    : s.ready
      ? "משכו את הבד"
      : "הרכב בדרך לאולם";
  $("#go").disabled = !s.ready;
  $("#sw").replaceChildren(
    ...(open
      ? s.c.paints.map(([n, h], i) => {
          const b = document.createElement("button");
          b.type = "button";
          b.role = "radio";
          b.ariaChecked = String(i === s.paint);
          b.ariaLabel = n;
          b.title = n;
          b.tabIndex = i === s.paint ? 0 : -1;
          b.style.setProperty("--p", h);
          b.onclick = () => paint(i);
          return b;
        })
      : []),
  );
  $("#pn").textContent = open ? s.c.paints[s.paint][0] : "";
  $("#door").textContent = doorsTo ? "לסגור דלתות" : "לפתוח דלתות";
}
let tint = null;
function paint(i) {
  const s = slots[cur];
  s.paint = i;
  tint = { m: s.mat.paint, to: new T.Color(s.c.paints[i][1]) };
  [...$("#sw").children].forEach((b, k) => {
    b.ariaChecked = String(k === i);
    b.tabIndex = k === i ? 0 : -1;
  });
  $("#pn").textContent = s.c.paints[i][0];
  dirty = 2;
}
$("#sw").onkeydown = (e) => {
  const d = { ArrowLeft: 1, ArrowDown: 1, ArrowRight: -1, ArrowUp: -1 }[e.key];
  if (!d) return;
  e.preventDefault();
  e.stopPropagation();
  const n = slots[cur].c.paints.length,
    i = (slots[cur].paint + d + n) % n;
  paint(i);
  $("#sw").children[i].focus();
};
function go(d) {
  if (busy || hand) return;
  const from = slots[cur],
    n = slots.length;
  start(false);
  doorsTo = 0;
  const was = open;
  open = false;
  cur = (cur + d + n) % n;
  const s = slots[cur];
  vyaw = 0;
  yaw = 0;
  pitch = 0;
  zoom = 1;
  s.g.position.x = from.g.position.x - d * SLOT;
  slots.forEach((q, i) => {
    if (q !== s && q !== from)
      q.g.position.x =
        s.g.position.x - (((((i - cur) % n) + n + 1) % n) - 1) * SLOT;
  });
  if (was)
    later = () => {
      reset(from);
      from.turned = 0;
      for (const p of from.steer ?? []) p.rotation.y = 0;
    };
  if (!s.cloth?.visible) reset(s);
  sim = null;
  state("covered");
  lay();
  said();
  $("#live").textContent = s.c.name;
  dirty = 8;
  want(cur);
  if (calm) camX = s.g.position.x;
}
let later = null;

/* view */
const yawNow = () => baseYaw + yaw;
let baseYaw = -0.62,
  W = 0,
  H = 0;
function size() {
  W = innerWidth;
  H = innerHeight;
  ren.setPixelRatio(ratio);
  ren.setSize(W, H, false);
  cam.aspect = W / H;
  const tall = W / H < 0.9;
  body.classList.toggle("tall", tall);
  baseYaw = tall ? -1.0 : -0.6;
  cam.fov = tall ? 30 : 25;
  cam.updateProjectionMatrix();
  for (const s of slots) {
    const w = tall ? 4.4 : 4.9;
    s.word.scale.setScalar(w);
    s.word.position.y = tall ? 2.35 : 2.3;
  }
  dirty = 8;
}
addEventListener("resize", size);
const wide = () => {
  const tall = W / H < 0.9,
    need = tall ? 4.6 : 8.2,
    d = need / 2 / Math.tan((cam.fov * Math.PI) / 360) / cam.aspect;
  return Math.max(d, tall ? 10 : 9.4);
};
const slowTo = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
let last = 0,
  acc = 0,
  slow = 0,
  seen = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
  last = now;
  if (document.hidden || !W) return;
  const s = slots[cur];
  let live = false;
  const tx = s.g.position.x;
  if (Math.abs(camX - tx) > 0.002) {
    camX = slowTo(camX, tx, 5, dt);
    live = true;
  } else if (later) {
    later();
    later = null;
    live = true;
  }
  if (walk && intro > 0) {
    intro = Math.max(0, intro - (dt / 3.4) * walk);
    live = true;
  }
  const nt = open ? 1 : 0;
  if (Math.abs(near - nt) > 0.002) {
    near = slowTo(near, nt, 3, dt);
    live = true;
  }
  if (Math.abs(vyaw) > 0.0004 && !drag) {
    yaw += vyaw * dt;
    vyaw *= Math.exp(-3 * dt);
    live = true;
  }
  if (Math.abs(s.turn.rotation.y - yawNow()) > 0.0005) {
    s.turn.rotation.y = calm
      ? yawNow()
      : slowTo(s.turn.rotation.y, yawNow(), 14, dt);
    shade = true;
    live = true;
  }
  if (Math.abs(lit - litTo) > 0.003) {
    lit = slowTo(lit, litTo, litTo ? 2.6 : 5, dt);
    live = true;
  }
  if (s.mat) {
    const f = litTo && lit < 0.5 ? (Math.sin(now * 0.06) > 0 ? 1 : 0.35) : 1,
      k = lit * f;
    s.mat.lamp.emissiveIntensity = k * 9;
    s.mat.tail.emissiveIntensity = k * 2.2;
    s.mat.redcover.emissiveIntensity = k * 0.55;
    s.mat.dash.emissiveIntensity = Math.max(k, doorsTo * 0.4) * 1.3;
    const c = cam.position;
    for (const g of s.glow) {
      g.getWorldPosition(tmp);
      const dir = g.userData.clone().transformDirection(s.turn.matrixWorld),
        a = clamp(dir.dot(c.clone().sub(tmp).normalize()) * 1.7 - 0.35, 0, 1);
      g.material.opacity = k * a * 0.95;
    }
    for (const b of s.beams ?? []) b.material.opacity = k * 0.5;
  }
  lamp.intensity = 210 * (1 - 0.3 * lit);
  if (s.c.doors)
    for (const [n] of s.c.doors) {
      const d = s.doors[n];
      if (d && Math.abs((d.now ?? 0) - doorsTo) > 0.002) {
        d.now = calm ? doorsTo : slowTo(d.now ?? 0, doorsTo, 3.2, dt);
        swing(s);
        live = true;
      }
    }
  if (s.steer && Math.abs((s.turned ?? 0) - near) > 0.002) {
    s.turned = near;
    for (const p of s.steer) p.rotation.y = 0.32 * near;
    shade = true;
    live = true;
  }
  if (tint) {
    tint.m.color.lerp(tint.to, calm ? 1 : 1 - Math.exp(-6 * dt));
    live = true;
    if (
      Math.hypot(
        tint.m.color.r - tint.to.r,
        tint.m.color.g - tint.to.g,
        tint.m.color.b - tint.to.b,
      ) < 0.002
    ) {
      tint.m.color.copy(tint.to);
      tint = null;
    }
  }
  if (sim && s === sim.s && (hand || script || still < 90)) {
    const h = rough ? 1 / 60 : 1 / 120;
    acc = Math.min(acc + dt, 1 / 30);
    let n = 0;
    while (acc >= h && n < 2) {
      const t0 = performance.now();
      sim.t = (sim.t ?? 0) + h;
      if (script) script(sim.t);
      sim.step(rough ? 6 : 5, h);
      acc -= h;
      n++;
      cost = slowTo(cost, performance.now() - t0, 0.1, 1);
      if (cost > 6) rough = true;
    }
    /* a slow phone takes longer strides */ if (n) {
      let m = 0;
      for (let k = 0; k < N * 3; k += 21)
        m = Math.max(m, Math.abs(sim.P[k] - sim.Q[k]));
      still = m < 0.0011 * h * 120 && !hand && !script ? still + 1 : 0;
      s.pos.array.set(sim.P);
      s.pos.needsUpdate = true;
      s.cloth.geometry.computeVertexNormals();
      shade = true;
    }
    if (script) {
      gone += n;
      let on = 0;
      const A = s.pos.array;
      for (let i = 0; i < N; i += 5)
        if (
          Math.abs(A[i * 3]) < 2.5 &&
          Math.abs(A[i * 3 + 2]) < 1.1 &&
          A[i * 3 + 1] > 0.2
        )
          on++;
      if (on < 6) body.dataset.bare = "1";
      if (on < 6 || gone * h > 2.6) {
        const o = (s.cloth.material.opacity -= dt * 2.6);
        if (o <= 0) finish();
      }
    }
    live = true;
  }
  if (live || drag) dirty = Math.max(dirty, 2);
  if (dirty <= 0) {
    slow = 0;
    return;
  }
  dirty--;
  const e = intro * intro * (3 - 2 * intro),
    d = ((wide() * (1 - 0.12 * near)) / zoom) * (1 + (H > W ? 0.3 : 0.62) * e),
    p = 0.075 + 0.03 * e + pitch,
    tall = W / H < 0.9;
  cam.position.set(
    camX + 3.4 * e,
    Math.min(0.72 + Math.sin(p) * d, TOP - 0.5),
    Math.cos(p) * d,
  );
  cam.lookAt(
    camX,
    tall ? 0.42 - near * clamp((780 - H) / 200, 0, 0.6) : 0.95 - 0.16 * near,
    0,
  );
  lamp.position.x = camX + 1.4;
  lamp.target.position.x = camX;
  lamp.target.updateMatrixWorld();
  floor.position.x = Math.round(camX / 3) * 3;
  slots.forEach((q) => {
    const off = Math.abs(q.g.position.x - camX);
    q.g.visible = off < (tall && !intro ? 6 : 13);
    q.word.halo.material.opacity =
      0.42 + 0.14 * near + (q === s ? 0.4 * lit : 0);
    if (q !== s) {
      q.turn.rotation.y = baseYaw;
    }
    if (q.car) q.car.visible = q.low.visible = q === s || !q.cloth?.visible;
  });
  ren.shadowMap.needsUpdate = shade;
  shade = false;
  ren.render(scene, cam);
  seen++;
  if (live) {
    slow = slowTo(slow || dt, dt, 1.5, dt);
    if (seen > 30 && slow > 0.03 && ratio > 1) {
      ratio = Math.max(1, ratio - 0.25);
      slow = 0.017;
      size();
    }
  }
}

/* hands */
let drag = null;
const pts = new Map(),
  C = $("#c");
C.onpointerdown = (e) => {
  C.setPointerCapture(e.pointerId);
  pts.set(e.pointerId, [e.clientX, e.clientY]);
  if (pts.size === 2 && open) {
    const [a, b] = [...pts.values()];
    drag = { pinch: Math.hypot(a[0] - b[0], a[1] - b[1]), z: zoom };
    return;
  }
  if (pts.size > 1) return;
  if (!grabAt(e))
    drag = { x: e.clientX, y: e.clientY, t: e.timeStamp, x0: e.clientX };
};
C.onpointermove = (e) => {
  if (!pts.has(e.pointerId)) {
    if (e.pointerType === "mouse" && !open) C.style.cursor = "grab";
    return;
  }
  pts.set(e.pointerId, [e.clientX, e.clientY]);
  if (hand) return moveHand(e);
  if (!drag) return;
  if (drag.pinch) {
    const [a, b] = [...pts.values()];
    if (b)
      zoom = clamp(
        (drag.z * Math.hypot(a[0] - b[0], a[1] - b[1])) / drag.pinch,
        1,
        2.4,
      );
    dirty = 2;
    return;
  }
  if (!open) return;
  const dx = e.clientX - drag.x,
    k = 4.2 / Math.min(W, 900);
  yaw += dx * k;
  vyaw = slowTo(
    vyaw,
    (dx * k) / Math.max(0.008, (e.timeStamp - drag.t) / 1000),
    30,
    0.016,
  );
  pitch = clamp(pitch + (e.clientY - drag.y) * 0.0022, -0.03, 0.2);
  drag.x = e.clientX;
  drag.y = e.clientY;
  drag.t = e.timeStamp;
  dirty = 2;
};
C.onpointerup = C.onpointercancel = (e) => {
  pts.delete(e.pointerId);
  if (hand) letGo();
  else if (drag && !open && !drag.pinch && Math.abs(e.clientX - drag.x0) > 50)
    go(e.clientX > drag.x0 ? 1 : -1);
  if (drag && e.timeStamp - drag.t > 80) vyaw = 0;
  drag = null;
};
C.addEventListener(
  "wheel",
  (e) => {
    if (!open) return;
    e.preventDefault();
    zoom = clamp(zoom * Math.exp(-e.deltaY * 0.0012), 1, 2.4);
    dirty = 2;
  },
  { passive: false },
);
$("#go").onclick = pullOff;
$("#next").onclick = () => go(1);
$("#prev").onclick = () => go(-1);
$("#back").onclick = coverUp;
$("#door").onclick = () => {
  doorsTo = doorsTo ? 0 : 1;
  said();
  dirty = 2;
};
$("#again").onclick = () => {
  $("#err").hidden = true;
  $("#ld").hidden = false;
  want(cur);
};
{
  const b = $("#start");
  let t = 0,
    held = false;
  const off = () => {
    clearTimeout(t);
    b.classList.remove("on");
  };
  b.onpointerdown = (e) => {
    if (e.button) return;
    held = false;
    voice.wake();
    if (litTo) return;
    b.classList.add("on");
    t = setTimeout(() => {
      held = true;
      b.classList.remove("on");
      start(true);
      navigator.vibrate?.(30);
    }, 650);
  };
  b.onpointerup = b.onpointerleave = b.onpointercancel = off;
  b.oncontextmenu = (e) => e.preventDefault();
  b.onclick = (e) => {
    if (held) {
      held = false;
      return;
    }
    if (litTo) start(false);
    else if (e.detail === 0) start(true);
    else {
      $("#tip").classList.remove("nudge");
      void $("#tip").offsetWidth;
      $("#tip").classList.add("nudge");
    }
  };
}
$("#visit").onclick = () => {
  const s = slots[cur];
  $("#vt").textContent = `${s.c.name}, ${s.c.paints[s.paint][0]}`;
  $("#dv").showModal();
};
$("#cr").onclick = () => $("#dc").showModal();
for (const d of document.querySelectorAll("dialog"))
  d.onclick = (e) => {
    if (e.target === d || e.target.closest("[data-x]")) d.close();
  };
addEventListener("keydown", (e) => {
  if (
    document.querySelector("dialog[open]") ||
    e.altKey ||
    e.ctrlKey ||
    e.metaKey
  )
    return;
  if (open && e.shiftKey && /Arrow(Left|Right)/.test(e.key)) {
    yaw += e.key === "ArrowLeft" ? -0.25 : 0.25;
    dirty = 2;
  } else if (e.key === "ArrowLeft") go(1);
  else if (e.key === "ArrowRight") go(-1);
  else if (e.key === "Escape" && open) coverUp();
  else return;
  e.preventDefault();
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden) start(false);
});
C.addEventListener("webglcontextlost", (e) => {
  e.preventDefault();
  location.reload();
});

size();
slots.forEach((s, i) => {
  s.turn.rotation.y = baseYaw;
  if (i === 3) s.g.position.x = SLOT;
});
state("covered");
lay();
said();
$("#tip").textContent = TIP;
addEventListener("pointerdown", () => (walk = walk && 5), { capture: true });
addEventListener("keydown", () => (walk = walk && 5));
requestAnimationFrame(frame);
want(0);
document.fonts.load("700 100px Mrm", "גחלת").finally(() =>
  slots.forEach((s) => {
    for (const [m, h] of [
      [s.word.halo, true],
      [s.word.face, false],
    ]) {
      m.material.map = wordTex(s.c.name, h);
      m.material.opacity = 1;
      m.material.needsUpdate = true;
    }
    dirty = 8;
  }),
);
