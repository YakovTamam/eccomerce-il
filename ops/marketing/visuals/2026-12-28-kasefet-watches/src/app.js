import * as T from "three";
import { tryOn } from "./tryon.js";
import { watchParts, kit } from "./watch.js";
const $ = (s) => document.querySelector(s),
  mix = (a, b, t) => a + (b - a) * t,
  cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)),
  ease = (t) => t * t * (3 - 2 * t);
const W5 = [
  {
    b: "ROLEX",
    n: "GMT-Master II",
    bg: "#2b3a4f",
    l: "הפפסי. בזל קרמי בכחול ואדום, מחוג אדום לשעון של עיר שנייה וצמיד Jubilee. ירד מהקטלוג ב־2026.",
    s: ["40 מ״מ", "126710BLRO", "3285"],
    w: {
      dial: "#08090b",
      ink: "#eef0f1",
      strap: "jubilee",
      guard: true,
      dots: true,
      gmt: true,
      engrave: "ROLEX",
      flat: true,
      vig: 0.2,
      date: "#fff",
      text: [
        ["ROLEX", -0.36, 92, 10],
        ["OYSTER PERPETUAL DATE", -0.295, 40, 2],
        ["GMT-MASTER II", 0.29, 50, 3],
        ["SUPERLATIVE CHRONOMETER", 0.355, 34, 1],
        ["OFFICIALLY CERTIFIED", 0.4, 34, 1],
      ],
    },
  },
  {
    b: "PATEK PHILIPPE",
    n: "Nautilus",
    bg: "#123a6b",
    l: "צורה של אשנב אונייה, זהב לבן ולוח כחול עם פסים אופקיים שמשנה גוון עם האור.",
    s: ["41 מ״מ", "5811/1G", "26-330 S C"],
    w: {
      shape: "naut",
      strap: "naut",
      dial: "#1d5288",
      relief: "rib",
      ink: "#eef3f7",
      vig: 0.78,
      dbl: true,
      date: "#fff",
      text: [
        ["PATEK PHILIPPE", -0.33, 58, 4],
        ["GENEVE", -0.275, 40, 6],
      ],
    },
  },
  {
    b: "AUDEMARS PIGUET",
    n: "Royal Oak",
    bg: "#5b4a38",
    l: "מתומן, שמונה ברגים גלויים ולוח מרובעים. הפלדה מוברשת ומלוטשת לסירוגין.",
    s: ["41 מ״מ", "15510ST", "4302"],
    w: {
      shape: "oak",
      strap: "oak",
      dial: "#5d636a",
      relief: "waffle",
      ink: "#f0f2f4",
      vig: 0.35,
      dbl: true,
      date: "#4a4e53",
      text: [
        ["AUDEMARS PIGUET", -0.33, 60, 3],
        ["AUTOMATIC", 0.4, 40, 3],
      ],
    },
  },
  {
    b: "ROLEX",
    n: "Submariner Date",
    bg: "#0f4a37",
    l: "שעון הצלילה שכל האחרים נמדדים מולו. פלדה, בזל קרמי שחור ותאריך תחת זכוכית מגדלת.",
    s: ["41 מ״מ", "126610LN", "3235"],
    w: {
      dial: "#08090b",
      ink: "#eef0f1",
      insert: "#07080a",
      bezel: "dive",
      strap: "steel",
      flatmid: true,
      guard: true,
      dots: true,
      engrave: "ROLEX",
      flat: true,
      vig: 0.2,
      date: "#fff",
      text: [
        ["ROLEX", -0.36, 92, 10],
        ["OYSTER PERPETUAL DATE", -0.295, 40, 2],
        ["SUBMARINER", 0.27, 50, 3],
        ["1000ft = 300m", 0.33, 40, 1],
        ["SUPERLATIVE CHRONOMETER", 0.395, 34, 1],
        ["OFFICIALLY CERTIFIED", 0.44, 34, 1],
      ],
    },
  },
  {
    b: "JACOB & CO.",
    n: "Astronomia",
    bg: "#3a2a66",
    l: "ארבע זרועות מסתובבות מתחת לכיפת ספיר: שעון, טורבילון, כדור הארץ ואבן מלוטשת.",
    s: ["50 מ״מ", "זהב אדום", "ידני"],
    lab: ["קוטר", "חומר", "מתיחה"],
    parts: { glass: "כיפת ספיר", hands: "ארבע זרועות", dial: "שמי לילה" },
    w: {
      shape: "astro",
      strap: "leather",
      leather: "#0e0c0d",
      stitch: "#1c191a",
      metal: "#e3b799",
      dial: "#070b1e",
      ink: "#fff",
      stars: true,
      vig: 0.3,
      text: [],
    },
  },
  {
    b: "ROLEX",
    n: "Cosmograph Daytona",
    bg: "#6a1522",
    l: "נולד למסלול המרוצים. לוח לבן, טבעות שחורות ובזל קרמי עם סולם מהירות.",
    s: ["40 מ״מ", "126500LN", "4131"],
    w: {
      strap: "steel",
      dial: "#f3f3f1",
      ink: "#111",
      engrave: "ROLEX",
      subs: "#101012",
      subInk: "#f3f3f1",
      matte: true,
      flat: true,
      vig: 0.08,
      text: [
        ["ROLEX", -0.43, 74, 8],
        ["OYSTER PERPETUAL", -0.375, 32, 1],
        ["SUPERLATIVE CHRONOMETER", -0.325, 28, 0],
        ["OFFICIALLY CERTIFIED", -0.285, 28, 0],
        ["COSMOGRAPH", -0.235, 34, 1],
      ],
      arc: ["DAYTONA", "#c8102e"],
    },
  },
];
const N = W5.length,
  OFF = {
    glass: 3.1,
    bezel: 2.4,
    hands: 1.55,
    dial: 0.8,
    move: -0.15,
    case: -1.2,
    back: -2.25,
  };
const LAB = [
  ["glass", "זכוכית"],
  ["bezel", "בזל"],
  ["hands", "מחוגים"],
  ["dial", "לוח"],
  ["move", "מנגנון"],
  ["case", "גוף"],
  ["back", "גב"],
];
const rm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const S = { i: 0, open: false, part: false };
let goal = 0,
  cam = 0,
  z = 0,
  ex = 0,
  exT = 0,
  W,
  H,
  narrow,
  TT = 0,
  rx = 0,
  ry = 0,
  trx = 0,
  try_ = 0,
  hx = 0,
  hy = 0,
  slider = false;

let ren, scene, camera, sun;
const wt = [];
function studio(col, size = 256) {
  // softboxes in a room tinted by the page colour: that is what the metal reflects
  const s = new T.Scene(),
    c = new T.Color(col).lerp(new T.Color("#8d9196"), 0.8),
    box = (x, y, z, w, h, i, tint) => {
      const m = new T.Mesh(
        new T.PlaneGeometry(w, h),
        new T.MeshBasicMaterial({
          color: (tint ?? new T.Color(1, 1, 1)).clone().multiplyScalar(i),
          side: T.DoubleSide,
        }),
      );
      m.position.set(x, y, z);
      m.lookAt(0, 0, 0);
      s.add(m);
    };
  s.add(
    new T.Mesh(
      new T.SphereGeometry(20, 32, 16),
      new T.ShaderMaterial({
        side: T.BackSide,
        uniforms: { c: { value: c } },
        vertexShader:
          "varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
        fragmentShader:
          "varying vec3 p;uniform vec3 c;void main(){float u=smoothstep(-.7,.9,p.y);gl_FragColor=vec4(c*mix(.06,1.15,u*u)+vec3(.03),1.);}",
      }),
    ),
  );
  box(-5, 9, 7, 7, 5, 9);
  box(9, 3, 5, 2, 10, 7);
  box(-10, -1, 4, 1.4, 9, 5);
  box(2, -8, 7, 8, 1.2, 1.6);
  box(13, 3, -3, 9, 10, 4.2);
  box(3, 13, -4, 9, 7, 5);
  box(0, 3, 14, 2.4, 1.6, 5);
  box(0, 0, -12, 16, 16, 0.5, c);
  const g = new T.PMREMGenerator(ren),
    t = g.fromScene(s, size > 256 ? 0.004 : 0.012, 0.1, 100, { size }).texture;
  g.dispose();
  return t;
}
async function init() {
  ren = new T.WebGLRenderer({
    canvas: $("#c"),
    alpha: true,
    antialias: true,
    preserveDrawingBuffer: !!window.__manual,
  });
  ren.toneMapping = T.NeutralToneMapping;
  ren.toneMappingExposure = 1.02;
  ren.shadowMap.enabled = true;
  ren.shadowMap.type = T.PCFShadowMap;
  scene = new T.Scene();
  camera = new T.PerspectiveCamera(26, 1, 0.5, 60);
  sun = new T.DirectionalLight("#fff", 2.2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.radius = 5;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.004;
  Object.assign(sun.shadow.camera, {
    left: -2.6,
    right: 2.6,
    top: 2.6,
    bottom: -2.6,
    near: 1,
    far: 20,
  });
  scene.add(sun, sun.target);
  K = kit();
  need(0);
  wt[0].on = true;
  if (window.__manual)
    W5.forEach((_, i) => {
      need(i);
      wt[i].on = true;
    });
}
// The first watch is shown as soon as it is built. The others follow in the background, the neighbours first, a few milliseconds in every frame (more where frames are slow anyway).
let K;
const jobs = new Map();
function* build(i) {
  const env = studio(W5[i].bg);
  yield;
  const w = yield* watchParts(W5[i].w, env, K);
  w.g.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = o.material !== w.L.glassMat;
      o.receiveShadow = true;
    }
  });
  const p = new T.Group();
  p.add(w.g, w.shade);
  p.visible = false;
  scene.add(p);
  w.p = p;
  w.on = false;
  w.t0 = -9;
  wt[i] = w;
  jobs.delete(i);
}
const job = (i) => {
  if (!jobs.has(i)) jobs.set(i, build(i));
  return jobs.get(i);
};
function need(i) {
  if (!wt[i]) for (const g = job(i); !g.next().done;);
  wt[i].on = true;
} // the visitor is already there: finish it now
function behind(ms) {
  if (
    drag ||
    Math.abs(goal - cam) > 0.02 ||
    Math.abs(z - (S.open ? 1 : 0)) > 0.01
  )
    return; // never while something moves
  const i = [1, N - 1, 2, N - 2, 3]
    .map((d) => (S.i + d) % N)
    .find((i) => !wt[i]);
  if (i === undefined) return;
  const t = performance.now(),
    g = job(i);
  while (performance.now() - t < ms)
    if (g.next().done) {
      const w = wt[i],
        show = () => {
          if (!w.on) {
            w.on = true;
            w.t0 = TT;
          }
        };
      ren.compileAsync(w.p, camera, scene).then(show, show);
      break;
    }
}
// Full detail only for the watch that is open: sharper print, sharper reflections. The previous one goes back to normal.
let fine = -1,
  fineEnv = null;
function detail(i) {
  if (fine === i) return;
  if (fine >= 0) {
    wt[fine].hd(1024, wt[fine].env);
    fineEnv.dispose();
  }
  fine = i;
  const small = Math.min(W, H) < 700;
  fineEnv = studio(W5[i].bg, small ? 512 : 1024);
  wt[i].hd(
    Math.min(small ? 3072 : 4096, ren.capabilities.maxTextureSize),
    fineEnv,
  );
}
const COL = W5.map((d) => new T.Color(d.bg));
const wrap = (d) => ((((d + N / 2) % N) + N) % N) - N / 2;
let bgS = "";
const rf = $("#rf"),
  rg = rf.getContext("2d");
function mirror(e) {
  // the polished floor: the strip above it, upside down
  const fl = $("#floor");
  fl.style.transform = `translateY(${e * 40}vh)`;
  fl.style.opacity = 1 - e * 0.9;
  if (e > 0.5) return;
  const y0 = narrow ? H * 0.765 : H * (H < 480 ? 0.735 : 0.815),
    h = H - y0,
    q = ren.domElement.height / H,
    k = 0.5;
  fl.style.top = `${y0}px`;
  const w = Math.round(W * k),
    hh = Math.round(h * k);
  if (rf.width !== w || rf.height !== hh) {
    rf.width = w;
    rf.height = hh;
  }
  rg.setTransform(1, 0, 0, 1, 0, 0);
  rg.clearRect(0, 0, w, hh);
  rg.setTransform(1, 0, 0, -1, 0, hh);
  rg.drawImage(ren.domElement, 0, (y0 - h) * q, W * q, h * q, 0, 0, w, hh);
}
function step(dt) {
  TT += dt;
  const k = (r) => 1 - Math.exp(-dt * (rm ? 60 : r));
  cam += (goal - cam) * k(5.2);
  z += ((S.open ? 1 : 0) - z) * k(4.6);
  if (Math.abs(z - (S.open ? 1 : 0)) < 0.0005) z = S.open ? 1 : 0;
  exT = S.open ? exT : 0;
  ex += (exT - ex) * k(slider ? 14 : 3.1);
  if (Math.abs(ex - exT) < 0.0005) ex = exT;
  if (!drag) {
    trx *= Math.exp(-dt * 1.6);
    try_ *= Math.exp(-dt * 1.6);
  }
  rx += (trx - rx) * k(9);
  ry += (try_ - ry) * k(9);
  if (!S.open && tS > 1) zreset();
  {
    const q = k(pts.size > 1 ? 30 : 11);
    zs += (tS - zs) * q;
    zx += (tX - zx) * q;
    zy += (tY - zy) * q;
    if (tS === 1 && zs < 1.002) {
      zs = 1;
      zx = zy = 0;
    }
  }
  const far = Math.abs(goal - cam);
  if (S.open && z > 0.985 && far < 0.03) detail(S.i);
  tf += ((far < 0.3 ? 1 : 0) - tf) * k(9);
  if (tf > 0.99) tf = 1; // the text returns once the next watch arrives
  hx += (mx - hx) * k(4);
  hy += (my - hy) * k(4);
}
let mx = 0,
  my = 0,
  drag = null,
  tf = 1;
// Zoom: a window (centre zx, zy in screen pixels, 1/zs of the screen) that the camera renders at full resolution.
let zs = 1,
  zx = 0,
  zy = 0,
  tS = 1,
  tX = 0,
  tY = 0,
  wx = 0,
  wy = 0,
  unit = 100;
const zmax = () => cl(Math.min(W, H) / 3 / (0.15 * unit), 4, 10); // the date window fills about a third of the screen
function zfit() {
  // keep the window on the screen, and near the watch
  const s = Math.max(1, tS),
    hw = W / 2 - W / 2 / s,
    hh = H / 2 - H / 2 / s,
    k = cl((s - 1) / 1.2),
    rx = ex > 0.5 ? 2.6 : 1.15,
    ry = ex > 0.5 ? 1.5 : 1.75,
    ry2 = ex > 0.5 && narrow ? 2.6 : ry;
  tX = cl(
    cl(tX, -hw, hw),
    mix(-hw, Math.max(-hw, wx - rx * unit), k),
    mix(hw, Math.min(hw, wx + rx * unit), k),
  );
  tY = cl(
    cl(tY, -hh, hh),
    mix(-hh, Math.max(-hh, wy - ry2 * unit), k),
    mix(hh, Math.min(hh, wy + ry2 * unit), k),
  );
}
function zoomAt(s, px, py, qx = px, qy = py, soft = false) {
  // the point under (px, py) moves to (qx, qy)
  const m = zmax(),
    a = tS;
  let b = cl(s, soft ? 0.85 : 1, soft ? m * 1.18 : m);
  const ux = tX + (px - W / 2) / a,
    uy = tY + (py - H / 2) / a;
  tS = b;
  tX = ux - (qx - W / 2) / b;
  tY = uy - (qy - H / 2) / b;
  if (!soft) zfit();
}
const zreset = () => {
  tS = 1;
  tX = tY = 0;
};
const vec = new T.Vector3();
function pose() {
  const e = ease(z),
    q = ease(ex),
    vh = narrow
      ? mix(8.4, mix(7.5, 7.9, q), e)
      : mix(H < 480 ? 8.8 : 7.3, mix(4.5, 4.6, q), e),
    asp = W / H;
  camera.aspect = asp;
  camera.position.set(0, 0, vh / 2 / Math.tan((13 * Math.PI) / 180));
  if (zs !== 1)
    camera.setViewOffset(
      W,
      H,
      W / 2 + zx - W / 2 / zs,
      H / 2 + zy - H / 2 / zs,
      W / zs,
      H / zs,
    );
  else camera.clearViewOffset();
  camera.updateProjectionMatrix();
  const cx = narrow ? 0 : -vh * asp * mix(0, 0.19, e),
    cy = narrow
      ? vh * mix(0.075, mix(0.215, 0.18, q), e)
      : vh * mix(0.085, 0, e);
  unit = H / vh;
  wx = cx * unit;
  wy = -cy * unit;
  const calm = 1 / (1 + (zs - 1) * 1.4);
  const col = new T.Color();
  const now = new Date(),
    t = window.__manual
      ? 10 * 3600 + 8 * 60 + 24 + TT
      : now.getHours() * 3600 +
        now.getMinutes() * 60 +
        now.getSeconds() +
        now.getMilliseconds() / 1000,
    ts = Math.floor(t * 8) / 8;
  for (let j = 0; j < N; j++) {
    const d = wrap(j - cam),
      a = Math.abs(d),
      w = wt[j],
      act = j === S.i;
    if (!w) continue;
    const late = rm ? 0 : 1 - ease(cl((TT - w.t0) / 0.8)); // a watch that was built later slides in from its side
    const sp = narrow ? 2.75 : 2.7,
      dir = -1; // Hebrew: the next watch waits on the left
    const x =
        Math.sign(d) *
          dir *
          (a < 1 ? a * sp : sp + (a - 1) * 1.75) *
          mix(1, narrow ? 1.6 : 2.6, e) +
        Math.sign(d) * dir * late * 1.6,
      zz = -Math.min(a, 2) * 1.7;
    w.p.visible = w.on && a < 2.4 && !(e > 0.97 && !act && a > 0.98);
    if (!w.p.visible) continue;
    w.p.position.set(cx + x, cy, zz);
    const f = cl(1 - a),
      open = q * f;
    w.shade.visible = open < 0.02;
    w.look(open < 0.01);
    w.L.glassMat.opacity = mix(0.07, 0.2, open);
    const idle = calm * (1 - open) * (1 - Math.min(1, a) * 0.6);
    const by =
        -d * dir * 0.3 +
        Math.sin(TT * 0.7 + j) * 0.05 * idle +
        hx * 0.22 * idle +
        ry * f +
        e * f * (1 - q) * 0.28,
      bx =
        Math.sin(TT * 0.55 + j * 2) * 0.025 * idle +
        hy * 0.12 * idle +
        rx * f -
        e * f * (1 - q) * 0.06;
    w.p.rotation.set(
      bx + 0.17 * open,
      by + (narrow ? -0.12 : 0.9) * open,
      (narrow ? 0 : 0.03) * open,
      "XYZ",
    );
    if (narrow && open > 0) w.p.rotation.x = bx - 1.02 * open;
    w.p.scale.setScalar(mix(1, 0.86, open) * (1 - 0.06 * Math.min(a, 1)));
    // layers leave one after the other, outside first
    w.L.move.visible = open > 0;
    const lay = (n, order) => {
      const v = ease(cl(open * 1.45 - order * 0.075));
      w.L[n].position.z =
        (w.L[n].userData.z ?? 0) + OFF[n] * (narrow ? 0.72 : 1) * v;
      return v;
    };
    lay("glass", 0);
    lay("bezel", 1);
    lay("hands", 2);
    lay("dial", 3);
    lay("move", 4);
    lay("case", 3);
    lay("back", 1);
    const sv = ease(cl(open * 1.9));
    w.L.strap.userData.a.position.y = sv * 4.4;
    w.L.strap.userData.b.position.y = -sv * 4.4;
    w.L.strap.visible = sv < 0.995;
    w.L.strap.position.z = -0.95 * ease(cl(open * 1.45 - 0.2));
    w.H.rotation.z = -((t / 43200) % 1) * 2 * Math.PI;
    w.M.rotation.z = -((t / 3600) % 1) * 2 * Math.PI;
    w.S.rotation.z = -((ts / 60) % 1) * 2 * Math.PI;
    if (w.gmt)
      w.gmt.rotation.z =
        -(((t - (window.__manual ? 10800 : 7200)) / 86400 + 1) % 1) *
        2 *
        Math.PI; // London, two hours behind Israel
    if (w.sub) {
      w.sub[0].rotation.z = -((ts / 60) % 1) * 6.283;
      w.sub[1].rotation.z = -1.9;
      w.sub[2].rotation.z = -4.1;
      w.S.rotation.z = 0;
    }
    if (w.orbit) {
      const a = -TT * 0.16,
        u = w.orbit.userData;
      w.orbit.rotation.z = a;
      u.cl.rotation.z = -a - u.seat[0].parent.rotation.z;
      w.S.visible = false;
      u.gl.rotation.set(0.4, 0, 0);
      u.gl.rotateY(TT * 0.8);
      u.st.rotation.set(TT * 0.7, TT * 0.9, 0);
      u.tb.rotation.set(TT * 1.1, TT * 0.6, TT * 1.6);
    }
    if (open > 0.02) {
      w.move.bal.rotation.z = Math.sin(TT * 17) * 1.7;
      for (const g of w.move.spin) g.rotation.z += g.userData.w * lastDt * 2;
    }
  }
  const c0 = ((Math.floor(cam) % N) + N) % N,
    s = `#${col
      .copy(COL[c0])
      .lerp(COL[(c0 + 1) % N], cam - Math.floor(cam))
      .getHexString()}`;
  if (s !== bgS) {
    document.body.style.setProperty("--bg", s);
    bgS = s;
    window.__bg = s;
  }
  // the shadow map follows the zoom, so shadows stay crisp up close
  const on = tr?.st.on
    ? (tr.pose() ?? { x: 0, y: 0, r: 2.6, sx: -2.6, sy: 4.6 })
    : null;
  const vx = on
      ? on.x
      : zs > 1
        ? cx + (zx / unit - cx) * cl((zs - 1) / 0.6)
        : cx,
    vy = on ? on.y : zs > 1 ? cy + (-zy / unit - cy) * cl((zs - 1) / 0.6) : cy,
    sr = on
      ? on.r
      : Math.max(0.42, (narrow || q > 0 ? 3.4 : 2.6) / Math.max(1, zs * 0.8)),
    sc = sun.shadow.camera;
  sun.position.set(vx + (on ? on.sx : -2.6), vy + (on ? on.sy : 4.6), 6.4);
  sun.target.position.set(vx, vy, 0);
  sun.color.setRGB(...(on?.tint ?? [1, 1, 1]));
  if (Math.abs(sc.top - sr) > 0.001) {
    sc.top = sc.right = sr;
    sc.bottom = sc.left = -sr;
    sc.updateProjectionMatrix();
  }
}
let lastDt = 0,
  lit = -1,
  tr = null;
const labs = LAB.map(([k, t]) => {
  const e = document.createElement("div");
  e.className = "lab";
  e.dataset.t = t;
  e.innerHTML = `<i></i><span>${t}</span>`;
  $("#labs").append(e);
  return { k, e };
});
function dom() {
  const e = ease(z),
    q = ease(ex);
  $("#grid").style.opacity = cl(1 - z * 3);
  $("#grid").style.visibility = z > 0.33 ? "hidden" : "";
  [...$("#det").children].forEach((c, i) => {
    const v = cl((z - 0.42 - i * 0.06) / 0.22);
    c.style.opacity = v;
    c.style.transform = `translateY(${(1 - v) * 24}px)`;
  });
  const zf = cl(1 - (zs - 1.04) * 3);
  $("#det").style.opacity = zf * tf;
  $("#det").style.visibility = z < 0.4 || zf < 0.02 ? "hidden" : "";
  $("#zb").style.opacity = cl((z - 0.7) * 4);
  $("#zb").style.visibility = z < 0.7 ? "hidden" : "";
  $("#zi").disabled = tS >= zmax() - 0.01;
  $("#zo").disabled = tS <= 1.01;
  $("h1").style.opacity = zf;
  document.body.style.setProperty("--hd", narrow ? e * zf : 0);
  {
    // arrows on both sides of the open watch; out of the way when it is zoomed or taken apart
    const o = cl((z - 0.7) * 4) * zf * cl(1 - ex * 5),
      s = $("#dn").offsetWidth,
      r = narrow ? W : Math.max(1.5 * unit, 1.2 * unit + s);
    for (const [q, d] of [
      ["#dn", -1],
      ["#dp", 1],
    ]) {
      const b = $(q);
      b.style.opacity = o;
      b.style.visibility = o < 0.05 ? "hidden" : "";
      b.style.transform = `translate(${Math.round(cl(W / 2 + wx + d * r - s / 2, 10, W - s - 10))}px,${Math.round(H / 2 + wy - s / 2)}px)`;
    }
  }
  $("#tm").classList.toggle("z", zs > 1.1);
  $("#wall").style.transform = `scale(${1 + (zs - 1) * 0.06})`;
  if (e !== lit) {
    lit = e;
    document.body.style.setProperty("--sx", `${50 - (narrow ? 0 : 19) * e}%`);
    $("#tm").classList.toggle("side", e > 0.5);
  }
  const w = wt[S.i],
    show = cl((ex - 0.72) / 0.22);
  $("#labs").style.visibility = show > 0 ? "" : "hidden";
  if (foc && (foc === "#op" ? z < 0.3 : z > 0.6)) {
    if (!window.__manual) $(foc).focus({ preventScroll: true });
    foc = null;
  }
  if (show > 0)
    labs.forEach(({ k, e }, i) => {
      const o = cl(show * 2 - i * 0.14);
      w.L[k].getWorldPosition(vec);
      const r = k === "glass" || k === "hands" ? 0.8 : 1;
      vec.set(0, 0, 0);
      w.L[k].localToWorld(
        narrow
          ? vec.set(i % 2 ? r : -r, 0, 0)
          : vec.set(0, i % 2 || k === "back" ? r : -r, 0),
      );
      vec.project(camera);
      const x = (vec.x * 0.5 + 0.5) * W,
        y = (0.5 - vec.y * 0.5) * H;
      e.style.opacity = o;
      e.className =
        "lab " +
        (narrow ? (i % 2 ? "r" : "l") : i % 2 || k === "back" ? "u" : "d");
      e.style.transform = `translate(${x}px,${y}px)`;
    });
  if (!slider) $("#ex").value = Math.round(ex * 100);
}
function fill() {
  const d = W5[S.i];
  $("#gb").textContent = $("#br").textContent = d.b;
  $("#gn").textContent = $("#nm").textContent = $("#gm").textContent = d.n;
  $("#gt").textContent = d.b;
  $("#ln").textContent = d.l;
  d.s.forEach((t, i) => ($("#s" + i).textContent = t));
  (d.lab ?? ["קוטר", "רפרנס", "קליבר"]).forEach(
    (t, i) => ($("#k" + i).textContent = t),
  );
  labs.forEach(
    ({ k, e }) => (e.lastChild.textContent = d.parts?.[k] ?? e.dataset.t),
  );
}
function go(d) {
  zreset();
  if (S.open) {
    tf = rm ? 1 : 0;
    trx = try_ = 0;
  }
  goal += d;
  S.i = ((goal % N) + N) % N;
  need(S.i);
  if (exT) part(0);
  fill();
  snd(d);
  $("#say").textContent = `${W5[S.i].b} ${W5[S.i].n}`;
}
function open() {
  if (S.open) return;
  S.open = true;
  $("#det").inert = false;
  $("#grid").inert = true;
  snd(1);
  foc = "#pt";
  if (!window.__manual)
    setTimeout(() => {
      if (S.open) tr.prepare();
    }, 400);
}
let foc = null; // focus moves once its target is visible
function close() {
  if (!S.open) return;
  zreset();
  S.open = false;
  part(0);
  $("#det").inert = true;
  $("#grid").inert = false;
  snd(-1);
  foc = "#op";
}
function part(v) {
  exT = v;
  $("#pt").textContent = v > 0.5 ? "הרכבה" : "פירוק השעון";
  if (v === 0 || v === 1) snd(v ? 1 : -1);
}
$("#nx").onclick = () => go(1);
$("#pv").onclick = () => go(-1);
$("#dn").onclick = () => go(1);
$("#dp").onclick = () => go(-1);
$("#op").onclick = open;
$("#x").onclick = close;
$("#pt").onclick = () => part(exT > 0.5 ? 0 : 1);
$("#ex").oninput = (e) => {
  slider = true;
  part(e.target.value / 100 || 0.0001);
};
$("#ex").onchange = () => (slider = false);
$("#add").onclick = () => {
  $("#bm").textContent =
    `שלום, ראיתי באתר את ${W5[S.i].b} ${W5[S.i].n}. אפשר לקבל מחיר ולתאם צפייה?`;
  $("#bd").showModal();
};
$("#bd .ok").onclick = () => $("#bd").close();
addEventListener("keydown", (e) => {
  if ($("dialog[open]") || e.ctrlKey || e.metaKey || e.target.type === "range")
    return;
  if (e.key === "ArrowLeft") go(1);
  if (e.key === "ArrowRight") go(-1);
  if (tr?.st.on) {
    if (e.key === "Escape") tr.close();
    if (e.key === "+" || e.key === "=") tr.nudge(0, 0, 1.06);
    if (e.key === "-") tr.nudge(0, 0, 1 / 1.06);
    return;
  }
  if (S.open && (e.key === "+" || e.key === "=")) zstep(1.8);
  if (S.open && e.key === "-") $("#zo").onclick();
  if (S.open && e.key === "0") zreset();
  if (e.key === "Escape") {
    if (tS > 1.01) zreset();
    else close();
  }
  if (e.code === "KeyF")
    document.fullscreenElement
      ? document.exitFullscreen()
      : document.documentElement.requestFullscreen?.();
});
const zstep = (f) =>
  zoomAt(
    tS * f,
    W / 2 + (tS === 1 ? wx : 0),
    H / 2 + (tS === 1 ? wy : 0),
    W / 2,
    H / 2,
  );
$("#zi").onclick = () => zstep(1.8);
$("#zo").onclick = () => (tS < 1.9 ? zreset() : zstep(1 / 1.8));
addEventListener(
  "wheel",
  (e) => {
    if ($("dialog[open]")) return;
    e.preventDefault();
    if (tr?.st.on)
      return tr.nudge(0, 0, Math.exp(-cl(e.deltaY, -100, 100) * 0.002));
    const d = e.deltaY * (e.deltaMode ? 24 : 1);
    if (!S.open) {
      if (d < -4 && e.ctrlKey) open();
      return;
    }
    if (z < 0.6) return;
    zoomAt(
      tS * Math.exp(-cl(d, -160, 160) * (e.ctrlKey ? 0.011 : 0.0022)),
      e.clientX,
      e.clientY,
    );
  },
  { passive: false },
);
for (const t of ["gesturestart", "gesturechange"])
  addEventListener(t, (e) => e.preventDefault()); // iPhone: pinch belongs to the watch
const cv = $("#c"),
  pts = new Map();
let pin = null,
  tap = { t: 0 };
const two = () => {
  const [a, b] = [...pts.values()];
  return {
    r: Math.atan2(b.y - a.y, b.x - a.x),
    d: Math.hypot(a.x - b.x, a.y - b.y) || 1,
    x: (a.x + b.x) / 2,
    y: (a.y + b.y) / 2,
  };
};
cv.onpointerdown = (e) => {
  cv.setPointerCapture(e.pointerId);
  pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pts.size === 2) {
    pin = two();
    drag = null;
  } else if (pts.size === 1)
    drag = {
      x: e.clientX,
      y: e.clientY,
      px: e.clientX,
      py: e.clientY,
      rx: trx,
      ry: try_,
      m: 0,
      free: true,
    };
};
cv.onpointermove = (e) => {
  if (e.pointerType === "mouse") {
    mx = (e.clientX / W) * 2 - 1;
    my = (e.clientY / H) * 2 - 1;
  }
  const p = pts.get(e.pointerId);
  if (!p) return;
  p.x = e.clientX;
  p.y = e.clientY;
  if (tr?.st.on) {
    if (pts.size === 2 && pin) {
      const q = two();
      tr.nudge(
        q.x - pin.x,
        q.y - pin.y,
        q.d / pin.d,
        tr.st.photo
          ? Math.atan2(Math.sin(q.r - pin.r), Math.cos(q.r - pin.r))
          : 0,
      );
      pin = q;
    } else if (drag && pts.size === 1) {
      tr.nudge(e.clientX - drag.px, e.clientY - drag.py);
      drag.px = e.clientX;
      drag.py = e.clientY;
    }
    return;
  }
  if (pts.size === 2 && pin) {
    const q = two();
    if (!S.open) {
      if (q.d / pin.d > 1.12) {
        open();
      }
      return;
    }
    zoomAt((tS * q.d) / pin.d, pin.x, pin.y, q.x, q.y, true);
    pin = q;
    return;
  }
  if (!drag || pts.size > 1) return;
  const dx = e.clientX - drag.x,
    dy = e.clientY - drag.y;
  drag.m = Math.max(drag.m, Math.abs(dx), Math.abs(dy));
  if (!S.open) return;
  if (tS > 1.02) {
    tX -= (e.clientX - drag.px) / tS;
    tY -= (e.clientY - drag.py) / tS;
    zfit();
  } else {
    try_ = drag.ry + dx * 0.008;
    trx = cl(drag.rx + dy * 0.006, -1, 1);
  }
  drag.px = e.clientX;
  drag.py = e.clientY;
};
const lift = (e, tapped) => {
  const was = pts.size;
  pts.delete(e.pointerId);
  if (tr?.st.on) {
    pin = null;
    const [p] = pts.values();
    drag = p ? { px: p.x, py: p.y } : null;
    return;
  }
  if (was > 1) {
    pin = null;
    drag = null;
    if (tS < 1.08) zreset();
    else zoomAt(cl(tS, 1, zmax()), W / 2, H / 2);
    if (pts.size === 1) {
      const [p] = pts.values();
      drag = { x: p.x, y: p.y, px: p.x, py: p.y, rx: trx, ry: try_, m: 99 };
    }
    return;
  }
  const d = drag;
  drag = null;
  if (!d || !tapped) return;
  const dx = e.clientX - d.x;
  if (!S.open) {
    if (Math.abs(dx) > 45) go(dx > 0 ? 1 : -1);
    else if (d.m < 8) {
      const f = e.clientX / W;
      if (f > 0.33 && f < 0.67) open();
      else go(f < 0.5 ? 1 : -1);
    }
    return;
  }
  if (d.m < 10) {
    const now = performance.now();
    if (
      now - tap.t < 340 &&
      Math.hypot(e.clientX - tap.x, e.clientY - tap.y) < 40
    ) {
      if (tS > 1.05) zreset();
      else zoomAt(Math.min(zmax(), 3.6), e.clientX, e.clientY, W / 2, H / 2);
      tap = { t: 0 };
    } else tap = { t: now, x: e.clientX, y: e.clientY };
  }
};
cv.onpointerup = (e) => lift(e, true);
cv.onpointercancel = (e) => lift(e, false);
let ac;
function snd(d) {
  if (window.__manual) return;
  try {
    ac ??= new AudioContext();
    if (ac.state === "suspended") ac.resume();
    const t = ac.currentTime;
    for (let i = 0; i < 3; i++) {
      const o = ac.createOscillator(),
        g = ac.createGain();
      o.type = "square";
      o.frequency.value = d > 0 ? 2600 + i * 240 : 2300 - i * 200;
      g.gain.setValueAtTime(0.025, t + i * 0.035);
      g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.035 + 0.02);
      o.connect(g).connect(ac.destination);
      o.start(t + i * 0.035);
      o.stop(t + i * 0.035 + 0.03);
    }
  } catch {
    /* sound is optional */
  }
}
function resize() {
  W = innerWidth;
  H = innerHeight;
  narrow = W / H < 0.95 || (W < 760 && W / H < 1.3);
  document.body.classList.toggle("narrow", narrow);
  if (ren) {
    ren.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    ren.setSize(W, H, false);
  }
  tr?.resize();
}
addEventListener("resize", resize);
(async () => {
  resize();
  fill();
  $("#det").inert = true;
  await Promise.all(
    ["500 104px Frk", "400 40px Frk", "300 40px Frk"].map((f) =>
      document.fonts.load(f, "שעון ROLEX The-Safe 0123456789"),
    ),
  );
  try {
    await init();
  } catch (e) {
    console.error(e);
    $("#ld").remove();
    $("#nogl").hidden = false;
    return;
  }
  resize();
  tr = tryOn({
    ren,
    scene,
    camera,
    wt,
    specs: W5,
    S,
    size: () => ({ W, H }),
    onClose: () => {
      $("#tv").hidden = true;
      $("#det").inert = false;
      if (!window.__manual) $("#try").focus({ preventScroll: true });
    },
  });
  $("#try").onclick = () => {
    if (!S.open) return;
    zreset();
    if (exT) part(0);
    $("#det").inert = true;
    $("#tv").hidden = false;
    tr.open();
    foc = null;
    ($("#tcam").hidden ? $("#tpic") : $("#tcam")).focus({
      preventScroll: true,
    });
  };
  $("#tnx").onclick = () => go(1);
  $("#tpv").onclick = () => go(-1);
  const tick = (dt) => {
    lastDt = dt;
    step(dt);
    if (tr.st.on) tr.step(dt);
    pose();
    if (!window.__skip) {
      ren.render(scene, camera);
      mirror(ease(z));
    }
    dom();
  };
  window.__tick = tick;
  window.__api = {
    go,
    open,
    close,
    part,
    S,
    wt,
    ren,
    tr,
    set: (a, b) => {
      mx = a;
      my = b;
    },
    rot: (a, b) => {
      drag = {};
      try_ = a;
      trx = b;
    },
    free: () => (drag = null),
    zoom: (s, ux, uy) => {
      tS = s;
      tX = wx + ux * unit;
      tY = wy - uy * unit;
    },
    zreset,
    raw: (s, x, y) => {
      tS = s;
      tX = x;
      tY = y;
    },
    get base() {
      return { wx, wy, unit };
    },
    get z() {
      return { s: zs, t: tS, max: zmax(), x: zx, y: zy };
    },
  };
  // slow device: fewer pixels rather than a slow picture
  let n = 0,
    slow = 0;
  const watchSpeed = (ms) => {
    if (document.hidden || ms > 400) return;
    slow += ms;
    if (++n < 45) return;
    if (slow / n > 30 && ren.getPixelRatio() > 1) {
      ren.setPixelRatio(Math.max(1, ren.getPixelRatio() - 0.35));
      ren.setSize(W, H, false);
    }
    n = slow = 0;
  };
  let last = 0,
    spent = 0;
  if (!window.__manual)
    requestAnimationFrame(function f(t) {
      const gap = t - last;
      if (last) watchSpeed(gap - spent);
      tick(Math.min(0.05, gap / 1000));
      const b = performance.now();
      if (last) behind(cl(gap * 0.4, 7, 120));
      spent = performance.now() - b;
      last = t;
      requestAnimationFrame(f);
    });
  document.body.dataset.ready = 1;
  $("#ld").remove();
})();
