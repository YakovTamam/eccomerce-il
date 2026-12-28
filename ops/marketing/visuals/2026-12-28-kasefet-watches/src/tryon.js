// The watch on the visitor's own wrist, through the camera or on a photo. Everything runs on the device: no picture is sent or kept.
import * as T from "three";
import { wornStrap } from "./watch.js";
import { armScan } from "./arm.js";
import { BASE, V, fetchTracker, percent, release, thrifty } from "./files.js";
const $ = (s) => document.querySelector(s),
  cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

/** Smooths a value: calm when the hand is still, quick when it moves (One Euro filter). */
class Euro {
  constructor(min, beta) {
    this.min = min;
    this.beta = beta;
    this.x = null;
    this.d = 0;
  }
  a(f, dt) {
    const r = 2 * Math.PI * f * dt;
    return r / (r + 1);
  }
  to(v, dt) {
    if (this.x === null) return (this.x = v);
    this.d += ((v - this.x) / dt - this.d) * this.a(1, dt);
    return (this.x +=
      (v - this.x) * this.a(this.min + this.beta * Math.abs(this.d), dt));
  }
}

// An average palm, in metres: wrist to knuckles, and first to last knuckle. The tracker's own 3D guess is too rough for this;
// its flat points are precise, so the turn comes from how much narrower than a flat palm the hand looks.
const LONG = 0.088,
  WIDE = 0.07,
  tilt = (c) => (c >= 0.92 ? 0 : (Math.acos(c) - Math.acos(0.92)) * 1.34);

/** What the 21 hand points say: wrist point, direction to the knuckles, pixels per metre, and how far the hand is turned (0: its back faces us, ±PI: its palm). */
export function handPose(lm, world, w, h, side) {
  const P = (i) => new T.Vector2(lm[i].x * w, lm[i].y * h),
    o = P(0),
    k = [5, 9, 13, 17]
      .reduce((v, i) => v.add(P(i)), new T.Vector2())
      .divideScalar(4),
    u = k.sub(o),
    L = u.length(),
    b = P(17).sub(P(5));
  u.normalize();
  const across = u.x * b.y - u.y * b.x,
    l = L / LONG,
    m = Math.abs(across) / WIDE,
    ppm =
      (l ** 6 + m ** 6) ** (1 / 6) / (l > m * 0.8 && m > l * 0.8 ? 1.07 : 1),
    W = (i, j) => world[i].z - world[j].z; // the less shortened of the two
  const r = tilt(Math.min(1, m / ppm)),
    up = Math.sign(W(5, 17)) || 1,
    back = across * side < 0; // seen from the back, the little finger is on the side that fits a left (or right) hand
  return {
    x: o.x,
    y: o.y,
    u,
    ppm,
    pitch: 0.5 * tilt(Math.min(1, l / ppm)) * Math.sign(W(0, 9) || 1),
    turn: (back ? r : Math.PI - r) * up,
    back,
  };
}

/** Rotation of the watch for an arm that points along `u` in the picture (towards the hand) and is turned by `turn`. */
export function wristTurn(u, pitch, turn, side) {
  const A = new T.Vector3(
      u.x * Math.cos(pitch),
      -u.y * Math.cos(pitch),
      Math.sin(pitch),
    ),
    N = new T.Vector3(0, 0, 1).addScaledVector(A, -A.z).normalize(),
    C = new T.Vector3().crossVectors(N, A).multiplyScalar(side);
  const c = C.multiplyScalar(Math.cos(turn)).addScaledVector(N, Math.sin(turn)),
    n = new T.Vector3().crossVectors(A, c).multiplyScalar(side),
    x = new T.Vector3().crossVectors(c, n);
  return new T.Quaternion().setFromRotationMatrix(
    new T.Matrix4().makeBasis(x, c, n),
  );
}

export function tryOn({ ren, scene, camera, wt, specs, S, size, onClose }) {
  const cam = $("#cam"),
    cx = cam.getContext("2d"),
    video = document.createElement("video");
  video.muted = true;
  video.playsInline = true;
  video.setAttribute("aria-hidden", "true");
  video.style.cssText =
    "position:fixed;width:1px;height:1px;opacity:0;pointer-events:none";
  $("#tv").append(video); // some phones only play a video that is on the page
  const st = {
    on: false,
    live: false,
    ready: false,
    pose: null,
    seen: 0,
    alpha: 0,
    adj: { x: 0, y: 0, s: 1, r: 0 },
    facing: "environment",
    photo: null,
    side: 0,
    light: 1,
    sun: [-2.6, 4.6],
    tint: [1, 1, 1],
    calm: 0,
  };
  let lm = null,
    stream = null,
    lastT = -1,
    stamp = 0,
    f = null,
    token = 0,
    hand = null;
  let words = "",
    waiting = false,
    making = null;
  const say = (t, pct) => {
    const e = $("#thint");
    if (words !== t || (pct === undefined && e.children.length)) {
      words = t;
      e.textContent = t;
    }
    if (pct !== undefined) {
      const b =
        e.querySelector("bdi") ?? e.appendChild(document.createElement("bdi"));
      b.setAttribute("aria-hidden", "true");
      b.textContent = ` ${pct}%`;
    }
    e.classList.toggle("off", !t);
  };
  // The arm: hides the far side of the strap, and takes a soft shadow from the watch. Drawn as a tube along the forearm.
  const tube = new T.CylinderGeometry(1, 1, 9, 72, 1, true);
  tube.rotateZ(Math.PI / 2);
  const soft = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
    uniforms: {
      o: { value: new T.Vector2() },
      w: { value: 0.5 },
      s: { value: 0.5 },
    },
    vertexShader:
      "varying vec3 p; uniform vec3 z; void main(){ vec4 q=instanceMatrixless(position); p=q.xyz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }"
        .replace("instanceMatrixless(position)", "vec4(position,1.)")
        .replace("uniform vec3 z; ", ""),
    fragmentShader:
      "varying vec3 p; uniform vec2 o; uniform float w, s; uniform vec2 e; void main(){ vec2 q=vec2(p.x,p.y*e.x); float top=smoothstep(-.25,.45,p.z); float c=1.-smoothstep(.72,1.62,length(q-o)); float near=1.-smoothstep(.93,1.22,length(q)); float b=1.-smoothstep(w*.8,w+.3,abs(p.x-o.x*.55)); float a=max(max(c*.58,near*.7)*top,b*.5); gl_FragColor=vec4(.07,.03,.02,a*s); }",
  });
  soft.uniforms.e = { value: new T.Vector2(1.4, 1) };
  const arm = new T.Group(),
    hide = new T.Mesh(tube, new T.MeshBasicMaterial({ colorWrite: false })),
    sh = new T.Mesh(tube, soft);
  hide.renderOrder = -5;
  sh.renderOrder = -4;
  arm.add(hide, sh);
  arm.visible = false;
  scene.add(arm);

  async function create() {
    const { wasm, task } = await fetchTracker(),
      [{ HandLandmarker }, module] = await Promise.all([
        import(BASE + "vision_bundle.mjs" + V),
        WebAssembly.compile(wasm),
      ]),
      files = {
        wasmLoaderPath: BASE + "vision_wasm_internal.js" + V,
        wasmBinaryPath: BASE + "vision_wasm_internal.wasm" + V,
      };
    const make = (delegate) => {
      self.Module = {
        instantiateWasm: (imports, done) => {
          WebAssembly.instantiate(module, imports).then(
            (i) => done(i, module),
            console.error,
          );
          return {};
        },
      }; // the program is already here
      return HandLandmarker.createFromOptions(files, {
        baseOptions: { modelAssetBuffer: task.slice(), delegate },
        runningMode: (st.mode = "VIDEO"),
        numHands: 1,
        minHandDetectionConfidence: 0.5,
        minTrackingConfidence: 0.45,
        canvas: document.createElement("canvas"),
      });
    };
    const apple =
      /iP(hone|ad|od)/.test(navigator.userAgent) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1); // the graphics path is unreliable there
    try {
      lm = await make(apple || window.__cpu ? "CPU" : "GPU");
    } catch {
      lm = await make("CPU");
    }
    release();
    return lm;
  }
  const load = () =>
    (making ??= create().catch((e) => {
      making = null;
      throw e;
    }));
  const wait = async () => {
    waiting = !lm;
    try {
      await load();
    } finally {
      waiting = false;
    }
  };
  /** A watch is open, so the wrist may be next: fetch the files quietly, unless the visitor saves data. */
  const prepare = () => {
    if (!lm && !making && !thrifty()) fetchTracker().catch(() => {});
  };
  const mode = async (m) => {
    if (st.mode !== m) {
      await lm.setOptions({ runningMode: m });
      st.mode = m;
    }
  };
  const stop = () => {
    stream?.getTracks().forEach((t) => t.stop());
    stream = null;
    video.srcObject = null;
    st.live = false;
  };
  const fresh = () => {
    st.pose = null;
    st.seen = 0;
    st.alpha = 0;
    st.side = 0;
    st.calm = 0;
    st.adj = { x: 0, y: 0, s: 1, r: 0 };
    f = null;
    hand = null;
    lastT = -1;
    scan.reset();
  };
  const show = (m) => {
    $("#tstart").hidden = m !== "start";
    $("#tbar").hidden = m === "start";
    $("#tflip").hidden = m !== "live";
    document.body.classList.toggle("tryon", st.on);
  };
  const small = document.createElement("canvas"),
    sc = small.getContext("2d", { willReadFrequently: true }),
    scan = armScan();
  let ratio = 0;

  function open() {
    st.on = true;
    fresh();
    st.photo = null;
    ratio = ren.getPixelRatio();
    const { W, H } = size();
    ren.setPixelRatio(Math.min(ratio, 1.9));
    ren.setSize(W, H, false);
    scene.environmentIntensity = 0.72;
    cx.clearRect(0, 0, cam.width, cam.height);
    $("#terr").textContent = "";
    $("#tcam").hidden = !navigator.mediaDevices?.getUserMedia;
    show("start");
    setTimeout(() => {
      if (st.on && !thrifty()) load().catch(() => {});
    }, 350);
  }
  function close() {
    if (!st.on) return;
    token++;
    stop();
    st.on = false;
    st.photo = null;
    arm.visible = false;
    const { W, H } = size();
    ren.setPixelRatio(ratio);
    ren.setSize(W, H, false);
    scene.environmentIntensity = 1;
    ren.domElement.style.opacity = "";
    ren.toneMappingExposure = 1.02;
    for (const w of wt.filter(Boolean)) {
      if (w.worn) w.worn.visible = false;
      w.L.strap.visible = true;
      w.L.glassMat.envMapIntensity = 0.7;
      matte(w, false);
    }
    show("start");
    onClose();
  }
  const fail = (t) => {
    stop();
    show("start");
    $("#terr").textContent = t;
  };
  async function start() {
    const id = ++token;
    stop();
    fresh();
    st.photo = null;
    $("#terr").textContent = "";
    show("live");
    say("פותחים את המצלמה…");
    try {
      const s = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: {
          facingMode: st.facing,
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
      });
      if (id !== token) return s.getTracks().forEach((t) => t.stop());
      stream = s;
      video.srcObject = s;
      await video.play();
    } catch (e) {
      if (id === token)
        fail(
          e?.name === "NotAllowedError"
            ? "הגישה למצלמה חסומה. אפשר לאשר אותה בהגדרות הדפדפן, או לבחור תמונה."
            : "לא מצאנו מצלמה פנויה. אפשר לבחור תמונה.",
        );
      return;
    }
    st.ready = false;
    st.live = true;
    try {
      await wait();
      await mode("VIDEO");
      if (id === token) st.ready = true;
    } catch (e) {
      console.error(e);
      if (id === token) fail("הזיהוי לא נטען. בדקו את החיבור ונסו שוב.");
    }
  }
  async function photo(file) {
    const id = ++token;
    stop();
    fresh();
    $("#terr").textContent = "";
    let img;
    try {
      img = await createImageBitmap(file);
    } catch {
      return fail("אי אפשר לפתוח את הקובץ הזה. נסו תמונה אחרת.");
    }
    if (id !== token) return;
    st.photo = img;
    show("photo");
    say("מחפשים את פרק היד…");
    draw(img);
    try {
      await wait();
      if (id !== token) return;
      say("מחפשים את פרק היד…");
      await mode("IMAGE");
      if (id !== token) return;
      for (let i = 0; i < 6; i++) if (!detect(0.2)) break;
    } catch (e) {
      console.error(e);
    }
    if (id !== token) return;
    st.guess = !st.pose;
    if (st.guess) {
      const { W, H } = size();
      st.pose = {
        x: W / 2,
        y: H / 2,
        ppm: Math.min(W, H) * 5.5,
        q: new T.Quaternion(),
        half: 0.029,
      };
    }
    st.seen = 1;
    st.alpha = 1;
    say(
      st.guess
        ? "לא מצאנו יד בתמונה. גררו את השעון למקום, ובשתי אצבעות משנים גודל וזווית."
        : "גוררים כדי לדייק. בשתי אצבעות משנים גודל וזווית.",
    );
  }
  const full = document.createElement("canvas"),
    fc = full.getContext("2d"); // the whole picture, mirrored for the front camera
  function draw(src) {
    // the picture, filling the screen (camera) or whole (photo)
    const { W, H } = size(),
      vw = src.videoWidth ?? src.width,
      vh = src.videoHeight ?? src.height;
    if (!vw) return false;
    const k = Math.min(1, 1280 / Math.max(vw, vh)),
      sw = Math.round(vw * k),
      sh = Math.round(vh * k),
      flip = st.live && st.facing === "user";
    if (full.width !== sw || full.height !== sh) {
      full.width = sw;
      full.height = sh;
    }
    fc.setTransform(flip ? -1 : 1, 0, 0, 1, flip ? sw : 0, 0);
    fc.drawImage(src, 0, 0, sw, sh);
    const w = Math.round(W * (1280 / Math.max(W, H))),
      h = Math.round((w * H) / W);
    if (cam.width !== w || cam.height !== h) {
      cam.width = w;
      cam.height = h;
    }
    const u = w / W,
      room = $("#tbar").offsetHeight - 50,
      top = 74,
      s = st.photo
        ? Math.min(w / sw, ((H - top - room) * u) / sh)
        : Math.max(w / sw, h / sh),
      y0 = st.photo
        ? top * u + ((H - top - room) * u - sh * s) / 2
        : (h - sh * s) / 2;
    if (st.photo) cx.clearRect(0, 0, w, h);
    st.box = {
      x: (w - sw * s) / 2 / u,
      y: y0 / u,
      w: (sw * s) / u,
      h: (sh * s) / u,
    };
    cx.drawImage(full, st.box.x * u, y0, sw * s, sh * s);
    const q = 360 / Math.max(sw, sh),
      a = Math.round(sw * q),
      b = Math.round(sh * q);
    if (small.width !== a || small.height !== b) {
      small.width = a;
      small.height = b;
    }
    sc.drawImage(full, 0, 0, a, b);
    return true;
  }
  /** One picture: finds the hand, measures the forearm next to it, and updates the pose. All sizes below are pixels of the small copy. */
  function detect(dt) {
    stamp = Math.max(stamp + 1, performance.now());
    const r = st.photo ? lm.detect(full) : lm.detectForVideo(full, stamp),
      w = small.width,
      h = small.height,
      l = r.landmarks[0],
      far = 0.3;
    const good =
      l &&
      [0, 5, 9, 17].every(
        (i) =>
          l[i].x > -far &&
          l[i].x < 1 + far &&
          l[i].y > -far &&
          l[i].y < 1 + far,
      ) &&
      l[0].x > -0.1 &&
      l[0].x < 1.1 &&
      l[0].y > -0.1 &&
      l[0].y < 1.1;
    if (good) {
      const vote =
        (r.handedness[0][0].categoryName === "Left" ? 1 : -1) *
        r.handedness[0][0].score;
      st.side = cl(
        st.side + vote * (Math.abs(st.side) < 0.5 ? 0.34 : 0.1),
        -1,
        1,
      ); // averaged: one frame can be wrong
      let side = st.side >= 0 ? 1 : -1,
        p = handPose(l, r.worldLandmarks[0], w, h, side);
      if (st.photo && !p.back)
        p = handPose(l, r.worldLandmarks[0], w, h, (side = -side)); // on a photo the watch goes on the side we see
      hand = { ...p, side, lm: l };
    } else if (!hand || st.seen <= 0) return false;
    const img = sc.getImageData(0, 0, w, h),
      a = scan.measure(img, hand, good, dt);
    if (!good && !a.ok) return false;
    // the forearm gives place, direction and width; the hand gives the turn. Without a clear arm, an average wrist is assumed
    if (!f || (st.seen <= 0 && st.alpha < 0.05))
      f = {
        x: new Euro(1.5, 0.05),
        y: new Euro(1.5, 0.05),
        s: new Euro(0.5, 0.5),
        h: new Euro(0.4, 0.2),
        q: null,
      };
    const q = wristTurn(a.u, hand.pitch, hand.turn, hand.side);
    if (!f.q) f.q = q.clone();
    const gap = f.q.angleTo(q);
    f.q.slerp(q, cl(dt * (5 + gap * 26), 0.05, 1));
    const b = st.box,
      k = b.w / w;
    let ppm = hand.ppm,
      half = a.half / ppm;
    const fit = cl(half, 0.025, 0.036);
    ppm *= half / fit;
    half = fit; // a wrist is 5 to 7 cm wide: this also corrects the size
    st.pose = {
      x: b.x + f.x.to(a.x, dt) * k,
      y: b.y + f.y.to(a.y, dt) * k,
      ppm: Math.exp(f.s.to(Math.log(ppm), dt)) * k,
      half: f.h.to(half, dt),
      q: f.q,
    };
    const m = 1 - Math.exp(-dt * 3),
      G = a.light;
    if (G) {
      st.light += (cl(0.5 + G.mean * 0.95, 0.5, 1.05) - st.light) * m;
      const px = -a.u.y,
        py = a.u.x,
        d = cl(G.diff * 9, -4.5, 4.5);
      st.sun[0] += (px * d - 0.8 - st.sun[0]) * m;
      st.sun[1] += (-py * d + 1.6 - st.sun[1]) * m;
      G.rgb.forEach((v, i) => (st.tint[i] += (v - st.tint[i]) * m));
    }
    return true;
  }
  function frame(src, dt) {
    // picture and watch always come from the same frame
    if (!draw(src)) return;
    const ok = detect(dt);
    st.seen = ok ? 1 : Math.max(0, st.seen - dt * 4);
    st.calm = ok ? st.calm + dt : 0;
    say(
      !ok && st.seen <= 0
        ? "כוונו את המצלמה אל פרק היד, עם כף היד בתמונה."
        : ok && st.calm < 4
          ? "אפשר להזיז ולסובב את היד. הגודל הוא הערכה."
          : "",
    );
  }
  function step(dt) {
    if (waiting) {
      const p = percent();
      if (p < 100) say("מורידים את הזיהוי למכשיר…", p);
      else say("מכינים את הזיהוי…");
    }
    if (
      st.live &&
      st.ready &&
      video.currentTime !== lastT &&
      video.readyState >= 2
    ) {
      const gap = lastT < 0 ? 0.033 : cl(video.currentTime - lastT, 0.008, 0.2);
      lastT = video.currentTime;
      frame(video, gap);
    } else if (st.live && !st.ready && video.readyState >= 2) draw(video);
    st.alpha += ((st.seen > 0 ? 1 : 0) - st.alpha) * (1 - Math.exp(-dt * 14));
  }
  /** In the shop the light is placed for the watch; on a hand that turns, the dial would wash out in grey reflections. */
  function matte(w, on) {
    if (!!w.matte === on) return;
    const seen = new Set();
    w.L.dial.traverse((o) => {
      for (const m of o.material ? [o.material].flat() : [])
        if (!seen.has(m) && (m.metalness ?? 0) < 0.9) {
          seen.add(m);
          m.userData.shop ??= [
            m.envMapIntensity,
            m.specularIntensity,
            m.clearcoat,
          ];
          const [a, b, c] = m.userData.shop;
          m.envMapIntensity = on ? a * 0.3 : a;
          if (b !== undefined) {
            m.specularIntensity = on ? b * 0.3 : b;
            m.clearcoat = on ? c * 0.15 : c;
          }
        }
    });
    w.matte = on;
  }
  /** The strap is made for this wrist; made again only when the measure really changed. */
  function dress(w, a) {
    if (w.worn && (Math.abs(a - w.wornA) < 0.09 || (st.live && st.calm < 0.4)))
      return;
    if (w.worn) {
      w.g.remove(w.worn);
      w.worn.userData.own.forEach((g) => g.dispose());
    }
    w.wornA = a;
    w.worn = wornStrap(w, a, a * 0.74);
    w.worn.traverse((o) => {
      if (o.isMesh) o.castShadow = o.receiveShadow = true;
    });
    w.g.add(w.worn);
  }
  /** Places the open watch on the wrist. Called instead of the store's own pose. */
  function pose() {
    const { W, H } = size(),
      vh = 4.5,
      unit = H / vh,
      i = S.i,
      w = wt[i],
      p = st.pose;
    camera.clearViewOffset();
    camera.aspect = W / H;
    camera.position.set(0, 0, vh / 2 / Math.tan((13 * Math.PI) / 180));
    camera.updateProjectionMatrix();
    wt.forEach((o, j) => {
      o.p.visible = j === i && !!p && st.alpha > 0.01;
    });
    arm.visible = w.p.visible;
    ren.domElement.style.opacity = st.alpha;
    ren.toneMappingExposure +=
      (1.02 * st.light - ren.toneMappingExposure) * 0.1;
    if (!w.p.visible) return;
    const mm = parseFloat(specs[i].s[0]) || 40,
      k = ((mm / 2000) * p.ppm * st.adj.s) / unit,
      a = cl(p.half / (mm / 2000) / st.adj.s, 1.12, 2.1); // half the case is one unit
    dress(w, a);
    for (const o of wt) if (o?.worn) o.worn.visible = o === w;
    w.L.strap.visible = false;
    w.shade.visible = false;
    w.look(true);
    w.L.glassMat.opacity = 0.05;
    w.L.glassMat.envMapIntensity = 0.18;
    matte(w, true);
    w.L.move.visible = false;
    for (const n in w.L)
      if (w.L[n].isObject3D) w.L[n].position.z = w.L[n].userData.z ?? 0;
    const b = w.wornA * 0.74,
      up = 0.25 + b,
      q = new T.Quaternion()
        .setFromAxisAngle(new T.Vector3(0, 0, 1), -st.adj.r)
        .multiply(p.q),
      n = new T.Vector3(0, 0, 1).applyQuaternion(q); // from the middle of the arm out to the watch
    const px = p.x + st.adj.x * p.ppm,
      py = p.y + st.adj.y * p.ppm,
      X = (px - W / 2) / unit,
      Y = (H / 2 - py) / unit;
    w.p.position.set(X + n.x * up * k, Y + n.y * up * k, (n.z - 1) * up * k);
    w.p.quaternion.copy(q);
    w.p.scale.setScalar(k);
    arm.position.copy(w.p.position);
    arm.quaternion.copy(q);
    arm.scale.setScalar(k);
    for (const m of [hide, sh]) {
      m.position.z = -up;
      m.scale.set(
        1,
        w.wornA * (m === hide ? 0.985 : 1),
        b * (m === hide ? 0.985 : 1),
      );
    }
    soft.uniforms.e.value.x = w.wornA;
    const s = new T.Vector3(-st.sun[0], -st.sun[1], 0)
      .multiplyScalar(0.055)
      .applyQuaternion(q.clone().invert());
    soft.uniforms.o.value.set(cl(s.x, -0.3, 0.3), cl(s.y, -0.3, 0.3));
    return {
      x: X,
      y: Y,
      r: 2.6 * k,
      sx: st.sun[0],
      sy: st.sun[1],
      tint: st.tint,
    };
  }
  const nudge = (dx, dy, s = 1, r = 0) => {
    if (!st.pose) return;
    const a = st.adj,
      m = st.photo ? 1 : 0.08;
    a.x = cl(a.x + dx / st.pose.ppm, -m, m);
    a.y = cl(a.y + dy / st.pose.ppm, -m, m);
    a.s = cl(a.s * s, 0.5, 2);
    a.r += r;
  };
  $("#tcam").onclick = start;
  $("#tpic").onclick = $("#tpic2").onclick = () => $("#tfile").click();
  $("#tfile").onchange = (e) => {
    const x = e.target.files[0];
    e.target.value = "";
    if (x) photo(x);
  };
  $("#tflip").onclick = () => {
    st.facing = st.facing === "user" ? "environment" : "user";
    start();
  };
  $("#tx").onclick = $("#tx0").onclick = close;
  $("#tp").onclick = () => nudge(0, 0, 1.06);
  $("#tm2").onclick = () => nudge(0, 0, 1 / 1.06);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && st.live) {
      stop();
      show("start");
    }
  }); // never film in the background
  return {
    st,
    prepare,
    get hand() {
      return hand;
    },
    open,
    close,
    step,
    pose,
    nudge,
    photo,
    start,
    frame,
    load,
    mode,
    show,
    scan,
    resize: () => {
      if (!st.on) return;
      const { W, H } = size();
      ren.setPixelRatio(Math.min(ratio, 1.9));
      ren.setSize(W, H, false);
      if (st.photo) draw(st.photo);
    },
  };
}
