import * as T from "three";
import { makeWatch, kit } from "./watch.js";
const $ = (s) => document.querySelector(s),
  mix = (a, b, t) => a + (b - a) * t,
  cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)),
  ease = (t) => t * t * (3 - 2 * t);
const W5 = [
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
      dial: "#50555b",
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
    n: "Cosmograph Daytona",
    bg: "#6a1522",
    l: "נולד למסלול המרוצים. לוח לבן, טבעות שחורות ובזל קרמי עם סולם מהירות.",
    s: ["40 מ״מ", "126500LN", "4131"],
    w: {
      strap: "steel",
      dial: "#f3f3f1",
      ink: "#111",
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
function studio(col) {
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
    t = g.fromScene(s, 0.012).texture;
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
  const K = kit();
  for (const d of W5) {
    const w = makeWatch(d.w, studio(d.bg), K);
    w.g.traverse((o) => {
      if (o.isMesh) {
        o.castShadow = o.material !== w.L.glassMat;
        o.receiveShadow = true;
      }
    });
    const p = new T.Group();
    p.add(w.g, w.shade);
    scene.add(p);
    w.p = p;
    wt.push(w);
    if (!window.__manual) await new Promise((r) => setTimeout(r));
  }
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
  hx += (mx - hx) * k(4);
  hy += (my - hy) * k(4);
}
let mx = 0,
  my = 0,
  drag = null;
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
  camera.updateProjectionMatrix();
  const cx = narrow ? 0 : -vh * asp * mix(0, 0.19, e),
    cy = narrow
      ? vh * mix(0.075, mix(0.215, 0.18, q), e)
      : vh * mix(0.085, 0, e);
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
    const sp = narrow ? 2.75 : 2.7,
      dir = -1; // Hebrew: the next watch waits on the left
    const x =
        Math.sign(d) *
        dir *
        (a < 1 ? a * sp : sp + (a - 1) * 1.75) *
        mix(1, 2.6, e),
      zz = -Math.min(a, 2) * 1.7;
    w.p.visible = a < 2.4 && !(e > 0.97 && !act);
    if (!w.p.visible) continue;
    w.p.position.set(cx + x, cy, zz);
    const f = act ? 1 : 0,
      open = q * f;
    w.shade.visible = open < 0.02;
    w.L.glassMat.opacity = mix(0.07, 0.2, open);
    const idle = (1 - open) * (1 - Math.min(1, a) * 0.6);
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
  sun.position.set(cx - 2.6, cy + 4.6, 6.4);
  sun.target.position.set(cx, cy, 0);
  sun.shadow.camera.top = sun.shadow.camera.right = narrow || q > 0 ? 3.4 : 2.6;
}
let lastDt = 0,
  lit = -1;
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
  const by = $("#by");
  if (by) {
    by.style.opacity = cl(1 - z * 3);
    by.style.visibility = z > 0.33 ? "hidden" : "";
  }
  [...$("#det").children].forEach((c, i) => {
    const v = cl((z - 0.42 - i * 0.06) / 0.22);
    c.style.opacity = v;
    c.style.transform = `translateY(${(1 - v) * 24}px)`;
  });
  $("#det").style.visibility = z < 0.4 ? "hidden" : "";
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
  $("#gn").textContent = $("#nm").textContent = d.n;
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
  goal += d;
  S.i = ((goal % N) + N) % N;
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
}
let foc = null; // focus moves once its target is visible
function close() {
  if (!S.open) return;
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
  if (e.key === "Escape") close();
  if (e.code === "KeyF")
    document.fullscreenElement
      ? document.exitFullscreen()
      : document.documentElement.requestFullscreen?.();
});
addEventListener(
  "wheel",
  (e) => {
    if (S.open) part(cl(exT + e.deltaY * 0.0012, 0.0001, 1));
  },
  { passive: true },
);
const cv = $("#c");
cv.onpointerdown = (e) => {
  drag = { x: e.clientX, y: e.clientY, rx: trx, ry: try_, m: 0 };
  cv.setPointerCapture(e.pointerId);
};
cv.onpointermove = (e) => {
  if (e.pointerType === "mouse") {
    mx = (e.clientX / W) * 2 - 1;
    my = (e.clientY / H) * 2 - 1;
  }
  if (!drag) return;
  const dx = e.clientX - drag.x;
  drag.m = Math.max(drag.m, Math.abs(dx));
  if (S.open) {
    try_ = drag.ry + dx * 0.008;
    trx = cl(drag.rx + (e.clientY - drag.y) * 0.006, -1, 1);
  }
};
cv.onpointerup = (e) => {
  if (!drag) return;
  const dx = e.clientX - drag.x;
  if (!S.open) {
    if (Math.abs(dx) > 45) go(dx > 0 ? 1 : -1);
    else if (drag.m < 8) {
      const f = e.clientX / W;
      if (f > 0.33 && f < 0.67) open();
      else go(f < 0.5 ? 1 : -1);
    }
  }
  drag = null;
};
cv.onpointercancel = () => (drag = null);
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
}
addEventListener("resize", resize);
(async () => {
  resize();
  fill();
  $("#det").inert = true;
  await Promise.all(
    ["500 104px Frk", "400 40px Frk", "300 40px Frk"].map((f) =>
      document.fonts.load(f, "כספת ROLEX 0123456789"),
    ),
  );
  try {
    await init();
  } catch (e) {
    console.error(e);
    $("#nogl").hidden = false;
    return;
  }
  resize();
  const tick = (dt) => {
    lastDt = dt;
    step(dt);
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
  };
  let last = 0;
  if (!window.__manual)
    requestAnimationFrame(function f(t) {
      tick(Math.min(0.05, (t - last) / 1000));
      last = t;
      requestAnimationFrame(f);
    });
  document.body.dataset.ready = 1;
})();
