// The watch on the visitor's own wrist, through the camera or on a photo. Everything runs on the device: no picture is sent or kept.
import * as T from "three";
import { wornStrap } from "./watch.js";
const BASE = "/demo/the-safe/ar/",
  $ = (s) => document.querySelector(s),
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
// its flat points are precise, so the tilt comes from how much shorter or narrower than a flat palm the hand looks.
const LONG = 0.088,
  WIDE = 0.07,
  tilt = (c) =>
    c >= 0.92 ? 0 : Math.min(1.35, (Math.acos(c) - Math.acos(0.92)) * 1.3);

/**
 * Where a watch sits, from the 21 hand points. `side` is 1 for a hand that looks like a left hand in the picture, -1 for a right one.
 * Returns the wrist point (pixels), pixels per metre, the rotation, and how much the back of the hand faces the camera (-1..1).
 */
export function wristPose(lm, world, w, h, side) {
  const P = (i) => new T.Vector2(lm[i].x * w, -lm[i].y * h),
    o = P(0),
    k = [5, 9, 13, 17]
      .reduce((v, i) => v.add(P(i)), new T.Vector2())
      .divideScalar(4),
    u = k.sub(o),
    L = u.length(),
    b = P(17).sub(P(5));
  u.normalize();
  const B = Math.abs(u.x * b.y - u.y * b.x),
    l = L / LONG,
    m = B / WIDE,
    ppm =
      (l ** 6 + m ** 6) ** (1 / 6) / (l > m * 0.8 && m > l * 0.8 ? 1.07 : 1); // the less shortened of the two
  const W = (i, j) => -(world[j].z - world[i].z),
    pitch = tilt(Math.min(1, l / ppm)) * Math.sign(W(0, 9) || 1),
    roll = tilt(Math.min(1, m / ppm)) * Math.sign(W(5, 17) || 1);
  const A = new T.Vector3(
      u.x * Math.cos(pitch),
      u.y * Math.cos(pitch),
      Math.sin(pitch),
    ),
    N = new T.Vector3(0, 0, 1).addScaledVector(A, -A.z).normalize(),
    C = new T.Vector3().crossVectors(N, A).multiplyScalar(side);
  const c = C.clone()
      .multiplyScalar(Math.cos(roll))
      .addScaledVector(N, Math.sin(roll)),
    n = new T.Vector3().crossVectors(A, c).multiplyScalar(side),
    x = new T.Vector3().crossVectors(c, n);
  const back = Math.sign(C.x * b.x + C.y * b.y) || 1; // the little finger on the other side means that we see the palm
  return {
    x: o.x,
    y: -o.y,
    ppm,
    arm: A,
    n,
    q: new T.Quaternion().setFromRotationMatrix(
      new T.Matrix4().makeBasis(x, c, n),
    ),
    face: back * n.z,
  };
}

export function tryOn({ ren, scene, camera, wt, specs, S, size, onClose }) {
  const cam = $("#cam"),
    cx = cam.getContext("2d", { willReadFrequently: false }),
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
    pose: null,
    seen: 0,
    alpha: 0,
    adj: { x: 0, y: 0, s: 1, r: 0 },
    facing: "environment",
    photo: null,
    side: 0,
    light: 1,
  };
  let lm = null,
    stream = null,
    lastT = -1,
    stamp = 0,
    f = null,
    token = 0;
  const say = (t) => {
    const e = $("#thint");
    if (e.textContent !== t) e.textContent = t;
  };
  // the arm: hides the part of the strap that goes behind it, and catches the shadow of the watch
  const tube = new T.CylinderGeometry(1, 1, 9, 64, 1, true);
  tube.rotateZ(Math.PI / 2);
  tube.scale(1, 1.4, 1.0);
  tube.translate(0, 0, -1.24);
  const arm = new T.Group(),
    hide = new T.Mesh(tube, new T.MeshBasicMaterial({ colorWrite: false })),
    sh = new T.Mesh(
      tube,
      new T.ShadowMaterial({
        opacity: 0.36,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      }),
    );
  hide.renderOrder = -5;
  sh.renderOrder = -4;
  sh.receiveShadow = true;
  arm.add(hide, sh);
  arm.visible = false;
  scene.add(arm);

  async function load() {
    if (lm) return lm;
    const { HandLandmarker } = await import(BASE + "vision_bundle.mjs"),
      files = {
        wasmLoaderPath: BASE + "vision_wasm_internal.js",
        wasmBinaryPath: BASE + "vision_wasm_internal.wasm",
      };
    const make = (delegate) =>
      HandLandmarker.createFromOptions(files, {
        baseOptions: {
          modelAssetPath: BASE + "hand_landmarker.task",
          delegate,
        },
        runningMode: (st.mode = "VIDEO"),
        numHands: 1,
        minHandDetectionConfidence: 0.5,
        minTrackingConfidence: 0.5,
        canvas: document.createElement("canvas"),
      });
    const apple =
      /iP(hone|ad|od)/.test(navigator.userAgent) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1); // the graphics path is unreliable there
    try {
      lm = await make(apple || window.__cpu ? "CPU" : "GPU");
    } catch {
      lm = await make("CPU");
    }
    return lm;
  }
  const mode = async (m) => {
    if (st.mode !== m) {
      await lm.setOptions({ runningMode: m });
      st.mode = m;
    }
  };
  /** The whole photo at a good size for the tracker, and where it sits on the screen. */
  const still = (img) => {
    const k = Math.min(1, 1280 / Math.max(img.width, img.height)),
      c = document.createElement("canvas");
    c.width = img.width * k;
    c.height = img.height * k;
    c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
    return c;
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
    st.adj = { x: 0, y: 0, s: 1, r: 0 };
    f = null;
    lastT = -1;
  };
  const show = (m) => {
    $("#tstart").hidden = m !== "start";
    $("#tbar").hidden = m === "start";
    $("#tflip").hidden = m !== "live";
    document.body.classList.toggle("tryon", st.on);
  };

  function open() {
    st.on = true;
    fresh();
    st.photo = null;
    cx.clearRect(0, 0, cam.width, cam.height);
    $("#terr").textContent = "";
    $("#tcam").hidden = !navigator.mediaDevices?.getUserMedia;
    show("start");
  }
  function close() {
    if (!st.on) return;
    token++;
    stop();
    st.on = false;
    st.photo = null;
    arm.visible = false;
    ren.domElement.style.opacity = "";
    ren.toneMappingExposure = 1.02;
    for (const w of wt) {
      if (w.worn) w.worn.visible = false;
      w.L.strap.visible = true;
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
    say("מכינים את הזיהוי. בפעם הראשונה זה לוקח כמה שניות…");
    try {
      await load();
      await mode("VIDEO");
      if (id === token) st.ready = true;
    } catch (e) {
      console.error(e);
      if (id === token) fail("הזיהוי לא נטען. בדקו את החיבור ונסו שוב.");
      return;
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
    draw();
    try {
      await load();
      if (id !== token) return;
      await mode("IMAGE");
      if (id !== token) return;
      detect(0.03, still(img));
    } catch (e) {
      console.error(e);
    }
    if (id !== token) return;
    if (!st.pose) {
      const { W, H } = size();
      st.pose = {
        x: W / 2,
        y: H / 2,
        ppm: Math.min(W, H) * 5.5,
        q: new T.Quaternion(),
        arm: new T.Vector3(),
        n: new T.Vector3(0, 0, 1),
        face: 1,
      };
      st.guess = true;
    } else st.guess = false;
    st.seen = 1;
    st.alpha = 1;
    say(
      st.guess
        ? "לא מצאנו יד בתמונה. גררו את השעון למקום, ובשתי אצבעות משנים גודל וזווית."
        : "גוררים כדי לדייק. בשתי אצבעות משנים גודל וזווית.",
    );
  }
  const full = document.createElement("canvas"),
    fc = full.getContext("2d"); // the whole camera frame, mirrored for the front camera
  function draw() {
    // the picture, filling the screen (camera) or whole (photo)
    const { W, H } = size();
    if (!st.photo) {
      if (!video.videoWidth) return false;
      const k = Math.min(
          1,
          1280 / Math.max(video.videoWidth, video.videoHeight),
        ),
        a = Math.round(video.videoWidth * k),
        b = Math.round(video.videoHeight * k);
      if (full.width !== a || full.height !== b) {
        full.width = a;
        full.height = b;
      }
      fc.setTransform(
        st.facing === "user" ? -1 : 1,
        0,
        0,
        1,
        st.facing === "user" ? a : 0,
        0,
      );
      fc.drawImage(video, 0, 0, a, b);
    }
    const src = st.photo ?? full,
      sw = src.width,
      sh = src.height;
    const k =
        Math.min(1, 1280 / Math.max(W, H)) * Math.min(2, devicePixelRatio || 1),
      w = Math.round(W * Math.min(k, 1280 / Math.max(W, H))),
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
    cx.setTransform(1, 0, 0, 1, 0, 0);
    if (st.photo) cx.clearRect(0, 0, w, h);
    st.box = { x: (w - sw * s) / 2, y: y0, w: sw * s, h: sh * s };
    cx.drawImage(src, st.box.x, y0, sw * s, sh * s);
    return true;
  }
  const tiny = document.createElement("canvas");
  tiny.width = tiny.height = 8;
  const tc = tiny.getContext("2d", { willReadFrequently: true });
  function detect(dt, pic) {
    const { W, H } = size();
    stamp = Math.max(stamp + 1, performance.now());
    const r = pic ? lm.detect(pic) : lm.detectForVideo(full, stamp);
    if (
      !r.landmarks.length ||
      (!pic &&
        [0, 5, 9, 13, 17].some((i) => {
          const l = r.landmarks[0][i];
          return l.x < 0 || l.x > 1 || l.y < 0 || l.y > 1;
        }))
    )
      return false; // half a hand gives a wrong place
    {
      const b = st.box;
      for (const l of r.landmarks[0]) {
        l.x = (b.x + l.x * b.w) / cam.width;
        l.y = (b.y + l.y * b.h) / cam.height;
      }
    }
    // "Left" means: looks like a left hand in this picture. Averaged, because one frame can be wrong
    st.side = cl(
      st.side +
        (r.handedness[0][0].categoryName === "Left" ? 1 : -1) *
          r.handedness[0][0].score *
          0.34,
      -1,
      1,
    );
    const at = (k) => wristPose(r.landmarks[0], r.worldLandmarks[0], W, H, k);
    let p = at(st.side >= 0 ? 1 : -1);
    if (st.photo && p.face < 0) p = at(st.side >= 0 ? -1 : 1); // on a photo the watch goes on the side we see
    if (!f || st.seen <= 0)
      f = {
        x: new Euro(1.6, 0.012),
        y: new Euro(1.6, 0.012),
        s: new Euro(0.7, 0.6),
        q: p.q.clone(),
      };
    const go = Math.hypot(p.x - (f.x.x ?? p.x), p.y - (f.y.x ?? p.y)) / W;
    f.q.slerp(p.q, cl(dt * (7 + go * 260 + f.q.angleTo(p.q) * 14), 0.08, 1));
    f.n = (f.n ?? p.face) + (p.face - (f.n ?? p.face)) * 0.3;
    const m = new T.Matrix4().makeRotationFromQuaternion(f.q),
      ax = new T.Vector3(),
      ay = new T.Vector3(),
      az = new T.Vector3();
    m.extractBasis(ax, ay, az);
    if (ax.dot(p.arm) < 0) ax.negate();
    st.pose = {
      x: f.x.to(p.x, dt),
      y: f.y.to(p.y, dt),
      ppm: Math.exp(f.s.to(Math.log(p.ppm), dt)),
      q: f.q,
      arm: ax,
      n: az,
      face: f.n,
    };
    if (stamp - (st.lit ?? 0) > 400) {
      st.lit = stamp;
      const k = cam.width / W,
        q = st.pose.ppm * 0.09 * k;
      tc.drawImage(
        cam,
        st.pose.x * k - q / 2,
        st.pose.y * k - q / 2,
        q,
        q,
        0,
        0,
        8,
        8,
      );
      const d = tc.getImageData(0, 0, 8, 8).data;
      let l = 0;
      for (let i = 0; i < d.length; i += 4)
        l += d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11;
      st.light = cl(0.5 + (l / 64 / 255) * 1.0, 0.55, 1.12);
    }
    return true;
  }
  function step(dt) {
    if (
      st.live &&
      st.ready &&
      video.currentTime !== lastT &&
      video.readyState >= 2
    ) {
      const gap = lastT < 0 ? 0.033 : cl(video.currentTime - lastT, 0.008, 0.2);
      lastT = video.currentTime;
      draw(); // picture and watch always come from the same frame
      const ok = detect(gap);
      st.seen = ok && st.pose.face > -0.05 ? 1 : Math.max(0, st.seen - gap * 3);
      say(
        !ok
          ? "כוונו את המצלמה אל גב היד. כל כף היד בתמונה."
          : st.pose.face < 0.12
            ? "סובבו את היד: גב היד אל המצלמה."
            : "אפשר להזיז את היד. גודל השעון הוא הערכה.",
      );
    } else if (st.live && !st.ready && video.readyState >= 2) draw();
    st.alpha += ((st.seen > 0 ? 1 : 0) - st.alpha) * (1 - Math.exp(-dt * 10));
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
    if (!w.worn) {
      w.worn = wornStrap(w);
      w.worn.traverse((o) => {
        if (o.isMesh) o.castShadow = o.receiveShadow = true;
      });
      w.g.add(w.worn);
    }
    for (const o of wt) if (o.worn) o.worn.visible = o === w;
    w.L.strap.visible = false;
    w.shade.visible = false;
    w.look(true);
    w.L.glassMat.opacity = 0.07;
    w.L.move.visible = false;
    for (const n in w.L)
      if (w.L[n].isObject3D) w.L[n].position.z = w.L[n].userData.z ?? 0;
    const mm = parseFloat(specs[i].s[0]) || 40,
      k = ((mm / 2000) * p.ppm * st.adj.s) / unit,
      r = st.adj.r,
      back = st.photo && st.guess ? 0 : (0.028 * p.ppm) / unit,
      up = back * 0.62; // half the case is one unit; a watch sits about 3 cm behind the wrist joint
    const px = p.x + st.adj.x * p.ppm,
      py = p.y + st.adj.y * p.ppm,
      q = new T.Quaternion()
        .setFromAxisAngle(new T.Vector3(0, 0, 1), -r)
        .multiply(p.q);
    w.p.position.set(
      (px - W / 2) / unit - p.arm.x * back + p.n.x * up,
      (H / 2 - py) / unit - p.arm.y * back + p.n.y * up,
      0,
    );
    w.p.quaternion.copy(q);
    w.p.scale.setScalar(k);
    arm.position.copy(w.p.position);
    arm.quaternion.copy(q);
    arm.scale.setScalar(k);
    return { x: w.p.position.x, y: w.p.position.y, r: 2.3 * k };
  }
  const nudge = (dx, dy, s = 1, r = 0) => {
    if (!st.pose) return;
    const a = st.adj;
    const m = st.photo ? 1 : 0.08;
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
    open,
    close,
    step,
    pose,
    nudge,
    photo,
    start,
    resize: () => st.on && st.photo && draw(),
  };
}
