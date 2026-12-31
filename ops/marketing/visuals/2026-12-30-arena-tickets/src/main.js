import * as T from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { build, TIERS } from "./plan.js";
import { shell, fill, show, U, LIFT } from "./gl.js";
const $ = (s) => document.querySelector(s),
  nis = (a) => "₪" + (a / 100).toLocaleString("he-IL"),
  CALM = matchMedia("(prefers-reduced-motion: reduce)"),
  MAX = 6;
const blocks = build(),
  picked = [];
const sc = new T.Scene(),
  cam = new T.PerspectiveCamera(40, 1, 0.12, 160),
  stageEl = $("#hall"),
  label = $("#label"),
  live = $("#live");
let gl,
  comp,
  bloom,
  S,
  dpr = 1,
  mode = "home",
  cur = null,
  seat = null,
  hover = null,
  hs = null,
  filt = null,
  kb = false;
const lite = Math.min(innerWidth, innerHeight) < 600;
const say = (t) => (live.textContent = t),
  narrow = () => innerWidth < innerHeight;
// ---------- camera
const v = (x, y, z) => new T.Vector3(x, y, z),
  look = (p, t, f) => {
    const m = new T.Matrix4().lookAt(p, t, v(0, 1, 0));
    return { p, q: new T.Quaternion().setFromRotationMatrix(m), f };
  };
let az = 0.42,
  el = 0.76,
  yaw = 0,
  pitch = 0,
  tw = null,
  now = 0,
  spin = 1;
const pose = { p: v(0, 40, 50), q: new T.Quaternion(), f: 40 };
let wide = 1;
const homePose = () => {
  const r =
      wide *
      (narrow()
        ? 92
        : Math.max(62, 62 * (1.7 / Math.min(1.7, innerWidth / innerHeight)))),
    e = narrow() ? 0.95 : el;
  return look(
    v(
      Math.sin(az) * Math.cos(e) * r,
      Math.sin(e) * r,
      Math.cos(az) * Math.cos(e) * r,
    ),
    v(0, narrow() ? 2 : 1.5, 0),
    narrow() ? 42 : 40,
  );
};
// steps back and tilts until every free place is on the screen and clear of the bars
const fitCam = new T.PerspectiveCamera(),
  fits = {};
const blockPose = (B) => {
  const key = `${B.id}/${innerWidth}/${innerHeight}`;
  if (fits[key]) return fits[key];
  const c = v(B.c.x, B.c.y, B.c.z),
    [d, up] = {
      g: [7.2, 5.6],
      r: [8.2, 6.4],
      v: [6.4, 3.9],
      l: [11.5, 3.6],
      u: [11.5, 2.2],
    }[B.tier.id],
    short = innerHeight < 480,
    H = innerHeight,
    hi = 1 - (2 * (short ? 66 : narrow() ? 146 : 92)) / H,
    lo = -1 + (2 * (short ? 138 : narrow() ? 232 : 150)) / H,
    sx = 1 - 44 / innerWidth,
    f = narrow() ? 56 : 44,
    lift = B.tier.kind === "stand" ? 1.45 : 0.75,
    P = B.freeL.map((s) => v(s.x, s.y + lift, s.z)),
    q = v(0, 0, 0);
  let best = null;
  for (let n = 0.9; n < 3.4; n += 0.05) {
    let pitch = 0;
    for (let i = 0; i < 5; i++) {
      best = look(
        v(c.x - B.c.nx * d * n, c.y + up * n, c.z - B.c.nz * d * n),
        c,
        f,
      );
      const e = new T.Euler().setFromQuaternion(best.q, "YXZ");
      e.x += pitch;
      best.q.setFromEuler(e);
      fitCam.fov = f;
      fitCam.aspect = innerWidth / H;
      fitCam.position.copy(best.p);
      fitCam.quaternion.copy(best.q);
      fitCam.updateProjectionMatrix();
      fitCam.updateMatrixWorld();
      let y0 = 9,
        y1 = -9,
        x = 0;
      for (const p of P) {
        q.copy(p).project(fitCam);
        y0 = Math.min(y0, q.y);
        y1 = Math.max(y1, q.y);
        x = Math.max(x, Math.abs(q.x));
      }
      if (y0 > lo && y1 < hi && x < sx && i) return (fits[key] = best);
      pitch += Math.atan(
        ((y0 + y1 - lo - hi) / 2) * Math.tan((f * Math.PI) / 360),
      );
    }
  }
  return (fits[key] = best);
};
const eye = (s) => v(s.x, s.y + (s.b.tier.kind === "stand" ? 1.72 : 1.42), s.z),
  seatFov = () => (narrow() ? 74 : 60);
const seatBase = (s) => {
  const p = eye(s),
    d = Math.hypot(s.x, s.z);
  return look(
    p,
    v(
      s.x * 0.12,
      3.2 + Math.max(0, 14 - d) * 0.05 + (s.y > 9 ? 1.2 : 0),
      s.z * 0.12,
    ),
    seatFov(),
  );
};
const seatPose = (s) => {
  const b = seatBase(s),
    e = new T.Euler().setFromQuaternion(b.q, "YXZ");
  e.y += yaw;
  e.x = Math.max(-1.2, Math.min(1.1, e.x + pitch));
  b.q.setFromEuler(e);
  return b;
};
const nearPose = (s) => {
  if (s.b.tier.kind === "stand") {
    const f = v(
      -Math.sin(Math.atan2(s.x, s.z)),
      0,
      -Math.cos(Math.atan2(s.x, s.z)),
    );
    return look(
      v(s.x, s.y + 4.3, s.z).addScaledVector(f, 3.4),
      v(s.x, s.y + 1.2, s.z),
      46,
    );
  }
  const y = s.y + (s.b.tier.kind === "stand" ? LIFT : 0),
    f = v(Math.sin(s.a), 0, Math.cos(s.a)),
    sd = v(f.z, 0, -f.x),
    p = v(s.x, y + 1.55, s.z)
      .addScaledVector(f, 2.0)
      .addScaledVector(sd, 0.9);
  return look(p, v(s.x, y + 0.6, s.z), 46);
};
const goal = () =>
  mode === "home"
    ? homePose()
    : mode === "block"
      ? blockPose(cur)
      : seatPose(seat);
const clone = (a) => ({ p: a.p.clone(), q: a.q.clone(), f: a.f }),
  ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
function fly(ms, via, done) {
  if (CALM.matches) {
    tw = null;
    Object.assign(pose, clone(goal()));
    done?.();
    return;
  }
  tw = { from: clone(pose), via, t0: now, ms, done };
}
const polar = (p) => [Math.atan2(p.x, p.z), Math.hypot(p.x, p.z), p.y],
  aim = (s) => v(s.x * 0.12, 3.2, s.z * 0.12);
function orbit(ms, done) {
  fly(ms, null, done);
  if (tw) {
    tw.o = polar(tw.from.p);
    tw.aim = tw.from.p
      .clone()
      .add(v(0, 0, -1).applyQuaternion(tw.from.q).multiplyScalar(tw.o[1]));
  }
}
const E1 = new T.Euler(),
  E2 = new T.Euler(),
  near0 = (a) => Math.atan2(Math.sin(a), Math.cos(a));
function stepOrbit(g) {
  const k = Math.max(0, Math.min(1, (now - tw.t0) / tw.ms)),
    u = ease(k),
    A = tw.o,
    B = polar(g.p),
    arc = Math.sin(Math.PI * u),
    da = Math.atan2(Math.sin(B[0] - A[0]), Math.cos(B[0] - A[0])),
    a = A[0] + da * u,
    d = A[1] + (B[1] - A[1]) * u - arc * (Math.max(A[1], B[1]) > 24 ? 5 : 0),
    y = A[2] + (B[2] - A[2]) * u + arc * (2.2 + Math.abs(da) * 1.5);
  if (mode === "block") {
    pose.p.set(
      Math.sin(a) * d,
      A[2] + (B[2] - A[2]) * u + arc * 1.2,
      Math.cos(a) * d,
    );
    E1.setFromQuaternion(tw.from.q, "YXZ");
    E2.setFromQuaternion(g.q, "YXZ");
    E1.set(E1.x + (E2.x - E1.x) * u, E1.y + near0(E2.y - E1.y) * u, 0, "YXZ");
    pose.q.setFromEuler(E1);
    pose.f = tw.from.f + (g.f - tw.from.f) * u;
    if (k >= 1) tw = null;
    return;
  }
  pose.p.set(Math.sin(a) * d, y, Math.cos(a) * d);
  const l = look(
    pose.p,
    tw.aim.clone().lerp(aim(seat), Math.min(1, u * 2)),
    0,
  ).q;
  if (u < 0.3) l.slerpQuaternions(tw.from.q, l, u / 0.3);
  if (u > 0.7) l.slerp(g.q, (u - 0.7) / 0.3);
  pose.q.copy(l);
  pose.f = tw.from.f + (g.f - tw.from.f) * u;
  if (k >= 1) {
    const f = tw.done;
    tw = null;
    f?.();
  }
}
function stepCam() {
  const g = goal();
  if (tw?.o) return stepOrbit(g);
  if (!tw) {
    pose.p.copy(g.p);
    pose.q.copy(g.q);
    pose.f = g.f;
    return;
  }
  let k = Math.max(0, Math.min(1, (now - tw.t0) / tw.ms)),
    a = tw.from,
    b = g,
    u;
  if (tw.via) {
    if (k < 0.45) {
      b = tw.via;
      u = ease(k / 0.45);
    } else {
      a = tw.via;
      u = ease((k - 0.45) / 0.55);
    }
  } else u = ease(k);
  pose.p.lerpVectors(a.p, b.p, u);
  if (tw.via && k >= 0.45) pose.p.y += Math.sin(u * Math.PI) * 0.5;
  pose.q.slerpQuaternions(a.q, b.q, u);
  pose.f = a.f + (b.f - a.f) * u;
  if (k >= 1) {
    const d = tw.done;
    tw = null;
    d?.();
  }
}
// ---------- what is on screen
const spotOf = (s) =>
    ({
      stand: "עמידה, בלי מקום מסומן",
      vip: `מקום ${s.i + 1} על הספה`,
      seat: `שורה ${s.r}, כיסא ${s.c}`,
    })[s.b.tier.kind],
  where = (s) => `${s.b.label}, ${spotOf(s)}`,
  HINT = {
    stand: "בחרו נקודה מוארת",
    vip: "בחרו מקום מואר על הספה",
    seat: "בחרו כיסא מואר",
  },
  word = (n) => (n === 1 ? "מקום אחד" : n + " מקומות"),
  total = () => picked.reduce((a, s) => a + s.b.price(s.r), 0);
function ui() {
  document.body.dataset.mode = mode;
  $("#back").hidden = mode === "home";
  $("#back span").textContent =
    mode === "seat"
      ? cur.tier.kind === "seat"
        ? "חזרה לגוש"
        : "חזרה לאזור"
      : "חזרה להיכל";
  $("#home").hidden = mode !== "home";
  $("#bar").hidden = mode === "home" && !picked.length;
  const n = picked.length,
    s = seat;
  $("#info").innerHTML =
    mode === "seat"
      ? `<b>${s.b.label}</b><span>${spotOf(s)}${n > 1 && picked.includes(s) ? `. ${n} מקומות יחד` : ""}</span>`
      : mode === "block"
        ? `<b>${cur.label}</b><span>${HINT[cur.tier.kind]}, החל מ־${nis(cur.min)}</span>`
        : `<b>${word(n)}</b><span>שמורים לכם בהדגמה</span>`;
  const peek = mode === "seat" && !picked.includes(s),
    p = $("#sum");
  p.hidden = mode === "block" || (!n && !peek);
  $("#free").hidden = mode !== "block";
  if (cur) $("#free").innerHTML = `<b>${cur.free}</b> פנויים`;
  p.textContent = nis(peek ? s.b.price(s.r) : total());
  $("#take").hidden = !peek;
  $("#views").hidden = $("#angle").hidden = mode === "home";
  for (const [k, a] of [
    ["block", "seats"],
    ["seat", "show"],
  ])
    $(`#angle [data-angle=${a}]`).setAttribute(
      "aria-pressed",
      String(mode === k),
    );
  $("#next").hidden = mode !== "seat" || peek || !neighbour();
  $("#next").textContent =
    s?.b.tier.kind === "stand" ? "להוסיף עוד כרטיס" : "להוסיף מקום צמוד";
  $("#go").hidden = !n || peek;
  for (const b of document.querySelectorAll("#views button"))
    b.setAttribute("aria-pressed", String(cur?.tier.id === b.dataset.view));
  for (const b of document.querySelectorAll("#home [data-tier]"))
    b.setAttribute("aria-pressed", String(filt === b.dataset.tier));
}
function neighbour() {
  if (picked.length >= MAX) return null;
  for (const s of picked.filter((q) => q.b === seat?.b && q.r === seat.r)) {
    const row = s.b.rows[s.r - 1];
    for (const k of [s.c, s.c - 2])
      if (row[k]?.free && !picked.includes(row[k])) return row[k];
  }
  return null;
}
const mark = (s, k, on) => gl && s.b.mark(s, k, on ? 1 : 0);
function add(s) {
  if (picked.includes(s)) return true;
  if (picked.length >= MAX) {
    say(`אפשר לבחור עד ${MAX} מקומות`);
    toast(`אפשר לבחור עד ${MAX} מקומות`);
    return false;
  }
  picked.push(s);
  mark(s, 1, true);
  return true;
}
function drop(s) {
  const i = picked.indexOf(s);
  if (i >= 0) picked.splice(i, 1);
  mark(s, 1, false);
}
let tt;
function toast(t) {
  const o = $("#toast");
  o.textContent = t;
  o.classList.add("on");
  clearTimeout(tt);
  tt = setTimeout(() => o.classList.remove("on"), 2600);
}
function setHover(b) {
  if (hover === b) return;
  hover = b;
  if (b)
    say(
      `${b.label}, ${b.tier.name}, ${b.free} מקומות פנויים, החל מ־${nis(b.min)}`,
    );
}
function setSeat(s) {
  if (hs === s) return;
  if (hs) mark(hs, 2, false);
  hs = s;
  if (s) {
    mark(s, 2, true);
    say(
      `${where(s)}, ${nis(s.b.price(s.r))}${picked.includes(s) ? ", נבחר" : ""}`,
    );
  }
}
function toHome() {
  unhide();
  if (mode === "home") return;
  const from = mode;
  mode = "home";
  setSeat(null);
  cur = seat = null;
  fly(from === "seat" ? 2000 : 1500);
  ui();
  say("חזרתם להיכל");
}
function toBlock(b) {
  unhide();
  const from = mode;
  mode = "block";
  cur = b;
  seat = null;
  setHover(null);
  fly(from === "seat" ? 1700 : 1700);
  ui();
  say(`${b.label}. ${b.free} מקומות פנויים. אפשר לבחור מקום בעכבר או בחצים`);
}
function unhide() {
  if (hidden) {
    hidden.b.hide(hidden, false);
    hidden = null;
  }
}
let hidden = null;
function toSeat(s) {
  unhide();
  const near = mode === "seat" ? null : nearPose(s);
  mode = "seat";
  cur = s.b;
  seat = s;
  yaw = pitch = 0;
  setSeat(null);
  ui();
  say(`${where(s)}. זה המבט לבמה. אפשר לגרור כדי להסתכל מסביב`);
  fly(near ? 2300 : 1100, near, () => {
    if (gl) {
      s.b.hide(s, true);
      hidden = s;
    }
    shot(s);
  });
}
// two angles for every area: towards the places, and from a place towards the show
const blocked = (s) => {
  if (s.b.tier.kind !== "stand") return 0;
  const d = Math.hypot(s.x, s.z),
    nx = -s.x / d,
    nz = -s.z / d;
  let n = 0;
  for (const B of blocks)
    if (B.tier === s.b.tier)
      for (const o of B.seats) {
        if (o.free) continue;
        const x = o.x - s.x,
          z = o.z - s.z,
          f = x * nx + z * nz;
        if (f > 0.2 && f < 2.6 && Math.abs(x * nz - z * nx) < 0.42) n += 1 / f;
      }
  return n;
};
function toArea(id) {
  const from = mode === "home" ? 0.5 : Math.atan2(cur.c.x, cur.c.z),
    far = (b) =>
      Math.abs(
        near0(Math.atan2(b.c.x, b.c.z) - from - (mode === "home" ? 0 : 2.3)),
      );
  const b = blocks
    .filter((b) => b.tier.id === id && b !== cur && b.free > 5)
    .sort((a, b) => far(a) - far(b))[0];
  if (!b) return;
  unhide();
  mode = "block";
  cur = b;
  seat = null;
  yaw = pitch = 0;
  setHover(null);
  setSeat(null);
  orbit(1700);
  ui();
  say(`${b.label}. ${b.free} מקומות פנויים. ${HINT[b.tier.kind]}`);
}
function toShow() {
  if (mode !== "block") return;
  const mine = picked.filter((s) => s.b === cur).at(-1),
    s =
      mine ||
      [...cur.freeL].sort(
        (a, b) =>
          Math.hypot(a.x - cur.c.x, a.z - cur.c.z) +
          blocked(a) * 2 -
          Math.hypot(b.x - cur.c.x, b.z - cur.c.z) -
          blocked(b) * 2,
      )[0];
  toSeat(s);
}
function shot(s) {
  if (!gl || s.pic) return;
  requestAnimationFrame(() => {
    frame(now, true);
    const c = document.createElement("canvas"),
      a = gl.domElement,
      w = Math.min(a.width, a.height * 1.6),
      h = w / 1.6;
    c.width = 640;
    c.height = 400;
    c.getContext("2d").drawImage(
      a,
      (a.width - w) / 2,
      (a.height - h) / 2,
      w,
      h,
      0,
      0,
      640,
      400,
    );
    s.pic = c.toDataURL("image/jpeg", 0.82);
  });
}
// ---------- pointer and keys
const ray = new T.Raycaster(),
  P2 = new T.Vector2(),
  tmp = v(0, 0, 0);
function blockAt(x, y) {
  P2.set((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2);
  ray.setFromCamera(P2, cam);
  const h = ray.intersectObjects(
    blocks.filter((b) => !filt || b.tier.id === filt).map((b) => b.pick),
  );
  return h.length ? h[0].object.userData.b : null;
}
function seatAt(x, y, max) {
  let best = null,
    bd = max;
  for (const s of cur.freeL) {
    tmp
      .set(s.x, s.y + (cur.tier.kind === "stand" ? 1.3 : 0.6), s.z)
      .project(cam);
    if (tmp.z > 1) continue;
    const d = Math.hypot(
      ((tmp.x + 1) / 2) * innerWidth - x,
      ((1 - tmp.y) / 2) * innerHeight - y,
    );
    if (d < bd) {
      bd = d;
      best = s;
    }
  }
  return best;
}
let dn = null;
stageEl.addEventListener("pointerdown", (e) => {
  dn = { x: e.clientX, y: e.clientY, az, el, yaw, pitch, moved: false };
  kb = false;
  try {
    stageEl.setPointerCapture(e.pointerId);
  } catch {}
});
stageEl.addEventListener("pointermove", (e) => {
  if (dn) {
    const dx = e.clientX - dn.x,
      dy = e.clientY - dn.y;
    if (Math.hypot(dx, dy) > 7) {
      dn.moved = true;
      spin = 0;
    }
    if (dn.moved) {
      if (mode === "home") {
        az = dn.az - dx * 0.005;
        el = Math.max(0.42, Math.min(1.25, dn.el + dy * 0.003));
      } else if (mode === "seat") {
        const k = 0.0026 * (seatFov() / 60);
        yaw = dn.yaw + dx * k;
        pitch = Math.max(-0.7, Math.min(0.9, dn.pitch + dy * k));
      }
    }
    return;
  }
  if (tw || e.pointerType === "touch") return;
  if (mode === "home") setHover(blockAt(e.clientX, e.clientY));
  else if (mode === "block") setSeat(seatAt(e.clientX, e.clientY, 34));
  stageEl.style.cursor =
    (mode === "home" && hover) || (mode === "block" && hs) ? "pointer" : "grab";
});
const up = (e) => {
  const d = dn;
  dn = null;
  if (!d || d.moved || e.type === "pointercancel" || (tw && mode !== "home"))
    return;
  if (mode === "home") {
    if (now < tw?.t0) {
      tw.t0 = now;
      return;
    }
    const b = blockAt(e.clientX, e.clientY);
    if (b) toBlock(b);
  } else if (mode === "block") {
    const s = seatAt(e.clientX, e.clientY, 44);
    if (s) choose(s);
  }
};
stageEl.addEventListener("pointerup", up);
stageEl.addEventListener(
  "touchend",
  (e) => e.cancelable && e.preventDefault(),
  { passive: false },
); // or the tap also presses the button that has just appeared under the finger
stageEl.addEventListener("pointercancel", up);
stageEl.addEventListener("pointerleave", () => {
  if (!kb && !dn) {
    setHover(null);
    setSeat(null);
  }
});
stageEl.addEventListener(
  "wheel",
  (e) => {
    if (mode === "home") {
      el = Math.max(0.42, Math.min(1.25, el + e.deltaY * 0.0006));
      e.preventDefault();
    }
  },
  { passive: false },
);
function choose(s) {
  if (picked.includes(s)) {
    drop(s);
    setSeat(null);
    ui();
    say(`${where(s)} הוסר`);
  } else if (add(s)) toSeat(s);
}
stageEl.addEventListener("keydown", (e) => {
  const k = e.key,
    H = { ArrowLeft: 1, ArrowRight: -1 }[k],
    V = { ArrowUp: 1, ArrowDown: -1 }[k];
  if (!H && !V && k !== "Enter" && k !== " ") return;
  e.preventDefault();
  kb = true;
  spin = 0;
  if (mode === "home") {
    if (k === "Enter" || k === " ") {
      if (hover) toBlock(hover);
      return;
    }
    if (!hover) {
      setHover(blocks.find((b) => b.tier.id === (filt || "l")));
      return;
    }
    const ti = TIERS.indexOf(hover.tier),
      L = (t) => blocks.filter((b) => b.tier === t);
    if (H) {
      const l = L(hover.tier);
      setHover(l[(l.indexOf(hover) + H + l.length) % l.length]);
    } else if (!filt) {
      const t = TIERS[Math.max(0, Math.min(TIERS.length - 1, ti + V))],
        l = L(t);
      setHover(l[Math.round(hover.tm * l.length) % l.length]);
    }
    az = Math.atan2(hover.c.x, hover.c.z) + Math.PI;
  } else if (mode === "block") {
    if (k === "Enter" || k === " ") {
      if (hs) choose(hs);
      return;
    }
    if (!hs) {
      setSeat(cur.freeL[0]);
      return;
    }
    if (H) {
      const i = cur.freeL.indexOf(hs);
      setSeat(cur.freeL[(i - H + cur.freeL.length) % cur.freeL.length]);
    } else {
      const c = cur.freeL
        .filter((s) => (s.r - hs.r) * V > 0)
        .sort(
          (a, b) =>
            Math.abs(a.r - hs.r) * 9 +
            Math.hypot(a.x - hs.x, a.z - hs.z) -
            Math.abs(b.r - hs.r) * 9 -
            Math.hypot(b.x - hs.x, b.z - hs.z),
        )[0];
      if (c) setSeat(c);
    }
  } else {
    yaw += (H || 0) * 0.14;
    pitch = Math.max(-0.7, Math.min(0.9, pitch + (V || 0) * 0.1));
  }
});
stageEl.addEventListener("blur", () => {
  if (kb) {
    kb = false;
    setHover(null);
    setSeat(null);
  }
});
const back = () => (mode === "seat" ? toBlock(seat.b) : toHome());
$("#back").onclick = () => {
  back();
  stageEl.focus({ preventScroll: true });
};
addEventListener("keydown", (e) => {
  if (
    e.key === "Escape" &&
    !document.querySelector("dialog[open]") &&
    mode !== "home"
  )
    back();
});
for (const b of document.querySelectorAll("#home [data-tier]"))
  b.onclick = () => {
    filt = filt === b.dataset.tier ? null : b.dataset.tier;
    setHover(null);
    ui();
  };
for (const b of document.querySelectorAll("#views button"))
  b.onclick = () => toArea(b.dataset.view);
$("#angle [data-angle=seats]").onclick = () =>
  mode === "seat" && toBlock(seat.b);
$("#angle [data-angle=show]").onclick = toShow;
$("#tour").onclick = () => {
  toArea(filt || "g");
  $(`#views [data-view=${filt || "g"}]`).focus({ preventScroll: true });
};
$("#take").onclick = () => {
  if (add(seat)) {
    shot(seat);
    ui();
    say(`${where(seat)} נבחר`);
    $("#go").focus({ preventScroll: true });
  }
};
$("#next").onclick = () => {
  const s = neighbour();
  if (s && add(s)) toSeat(s);
};
// ---------- finding seats together, and the list
function best(n, tier) {
  let win = null,
    score = 1e9;
  for (const B of blocks) {
    if (tier ? B.tier.id !== tier : B.tier.kind === "vip") continue;
    for (const row of B.rows)
      for (let i = 0; i + n <= row.length; i++) {
        const g = row.slice(i, i + n);
        if (g.some((s) => !s.free || picked.includes(s))) continue;
        const m = g[n >> 1],
          d =
            Math.hypot(m.x, m.z) +
            Math.abs(m.y - 4) * 0.7 +
            (B.tier.kind === "stand" ? 18 : 0) +
            B.price(m.r) / 6000;
        if (d < score) {
          score = d;
          win = g;
        }
      }
  }
  return win;
}
$("#find").onsubmit = (e) => {
  e.preventDefault();
  const n = +$("#n").value,
    g = best(n, filt);
  if (!g) return toast("אין כרגע מספר כזה של מקומות צמודים באזור הזה");
  [...picked].forEach(drop);
  g.forEach(add);
  toSeat(g[n >> 1]);
  stageEl.focus({ preventScroll: true });
};
const list = $("#list"),
  bs = $("#lb"),
  rs = $("#lr"),
  ls = $("#ls");
bs.innerHTML = TIERS.map(
  (t) =>
    `<optgroup label="${t.name}">${blocks
      .filter((b) => b.tier === t)
      .map(
        (b) =>
          `<option value="${b.id}">${b.label}, ${b.free} פנויים, החל מ־${nis(b.min)}</option>`,
      )
      .join("")}</optgroup>`,
).join("");
const fillR = () => {
  const B = blocks[bs.value],
    K = B.tier.kind;
  if (K !== "seat") {
    rs.innerHTML = `<option value="0">${K === "vip" ? "ספות" : "עמידה"}, ${nis(B.price(1))}</option>`;
    return fillS();
  }
  rs.innerHTML = B.rows
    .map((r, i) =>
      r.some((s) => s.free)
        ? `<option value="${i}">שורה ${i + 1}, ${nis(B.price(i + 1))}</option>`
        : "",
    )
    .join("");
  fillS();
};
const fillS = () => {
  const B = blocks[bs.value],
    K = B.tier.kind,
    row = K === "seat" ? B.rows[rs.value] || [] : B.seats,
    free = row.filter((s) => s.free),
    L =
      K === "stand"
        ? [
            ...free.filter((s) => picked.includes(s)),
            ...free.filter((s) => !picked.includes(s)),
          ].slice(0, MAX)
        : free;
  ls.innerHTML = L.map(
    (s, i) =>
      `<button type="button" data-i="${s.i}" aria-pressed="${picked.includes(s)}">${K === "stand" ? "כרטיס " + (i + 1) : K === "vip" ? s.i + 1 : s.c}</button>`,
  ).join("");
};
bs.onchange = fillR;
rs.onchange = fillS;
ls.onclick = (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  const s = blocks[bs.value].seats[b.dataset.i];
  picked.includes(s) ? drop(s) : add(s);
  b.setAttribute("aria-pressed", String(picked.includes(s)));
  say(`${where(s)} ${picked.includes(s) ? "נבחר" : "הוסר"}`);
  ui();
  $("#lv").disabled = !picked.length || !gl;
  $("#lg").disabled = !picked.length;
};
$("#tolist").onclick = () => {
  if (cur) bs.value = cur.id;
  fillR();
  $("#lv").disabled = !picked.length || !gl;
  $("#lg").disabled = !picked.length;
  list.showModal();
};
$("#lv").onclick = () => {
  list.close();
  toSeat(picked.at(-1));
};
$("#lg").onclick = () => {
  list.close();
  order();
};
// ---------- order and the sample ticket
const od = $("#order");
function order() {
  $("#step1").hidden = false;
  $("#step2").hidden = true;
  rowsUi();
  if (!od.open) od.showModal();
}
function rowsUi() {
  $("#rows").innerHTML = picked
    .map(
      (s, i) =>
        `<li><span><b>${s.b.label}</b> ${spotOf(s)}</span><span>${nis(s.b.price(s.r))}</span><button type="button" data-i="${i}" aria-label="להסיר את ${where(s)}">הסרה</button></li>`,
    )
    .join("");
  $("#tot").textContent = nis(total());
}
$("#rows").onclick = (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  const s = picked[b.dataset.i];
  drop(s);
  rowsUi();
  ui();
  if (!picked.length) {
    od.close();
    if (mode === "seat") toBlock(s.b);
  } else $("#rows button")?.focus();
};
$("#go").onclick = order;
$("#pay").onclick = () => {
  $("#tickets").innerHTML = picked
    .map((s) => {
      let x = s.b.no * 7919 + s.r * 131 + s.c,
        w = "";
      for (let i = 0; i < 34; i++) {
        x = (x * 1103515245 + 12345) & 0x7fffffff;
        w += `<i style="inline-size:${1 + ((x >> 8) % 4)}px"></i>`;
      }
      return `<article class="tk">${s.pic || (seat?.b === s.b && seat.pic) ? `<img src="${s.pic || seat.pic}" alt="המבט לבמה מ${s.b.label}">` : ""}<div class="tb"><h3>הופעה לדוגמה</h3><p>במה במרכז, 360 מעלות</p><dl>${(s
        .b.tier.kind === "seat"
        ? [
            ["גוש", s.b.no],
            ["שורה", s.r],
            ["כיסא", s.c],
          ]
        : s.b.tier.kind === "vip"
          ? [
              ["לאונג׳ VIP", s.b.no - s.b.tier.first + 1],
              ["מקום", s.i + 1],
            ]
          : [
              [s.b.tier.name, s.b.no - s.b.tier.first + 1],
              ["כניסה", "עמידה"],
            ]
      )
        .map(([k, w]) => `<div><dt>${k}</dt><dd>${w}</dd></div>`)
        .join(
          "",
        )}</dl></div><div class="st"><div class="bc" aria-hidden="true">${w}</div><span>הדגמה, לא תקף לכניסה</span></div></article>`;
    })
    .join("");
  $("#step1").hidden = true;
  $("#step2").hidden = false;
  $("#h2").focus();
  say("הכרטיסים לדוגמה מוכנים");
};
$("#again").onclick = () => {
  od.close();
  [...picked].forEach(drop);
  toHome();
  ui();
  stageEl.focus({ preventScroll: true });
};
for (const d of document.querySelectorAll("dialog")) {
  d.querySelectorAll("[data-x]").forEach((b) => (b.onclick = () => d.close()));
  d.addEventListener("click", (e) => {
    if (e.target === d) d.close();
  });
}
// ---------- frame
const LOOKS = [
  ["#ff9a30", "#ffcb7a", "#3458ff"],
  ["#1f45ff", "#6aa0ff", "#e8f0ff"],
  ["#7b2bff", "#c98bff", "#ff4fb0"],
].map((a) => a.map((c) => new T.Color(c)));
function frame(t, force) {
  now = t;
  const s = (window.__t ?? t) / 1000;
  U.uT.value = CALM.matches ? 4 : s;
  const on = CALM.matches ? 1 : Math.min(1, Math.max(0, (s - T0 - 0.5) / 2.6));
  U.uOn.value = on * on * (3 - 2 * on) * (0.97 + 0.03 * Math.sin(s * 3));
  const c = CALM.matches ? 0 : Math.max(0, s - T0) / 13,
    i = Math.floor(c) % 3,
    f = Math.max(0, Math.min(1, ((c % 1) - 0.78) / 0.22));
  ["uA", "uB", "uC"].forEach((k, j) =>
    U[k].value
      .copy(LOOKS[i][j])
      .lerp(LOOKS[(i + 1) % 3][j], f * f * (3 - 2 * f)),
  );
  if (mode === "home" && spin && !CALM.matches && !tw && !hover) az += 0.0006;
  if (!spin && !dn && !kb) spin = 0;
  U.uTop.value +=
    ((mode === "home" ? 1 : mode === "block" ? 0.8 : 0) - U.uTop.value) * 0.06;
  U.uPhones.value += ((mode === "seat" ? 0.85 : 0.2) - U.uPhones.value) * 0.03;
  wide += ((filt === "u" ? 1.3 : 1) - wide) * (CALM.matches ? 1 : 0.07);
  stepCam();
  cam.position.copy(pose.p);
  cam.quaternion.copy(pose.q);
  if (Math.abs(cam.fov - pose.f) > 0.001) {
    cam.fov = pose.f;
    cam.updateProjectionMatrix();
  }
  cam.updateMatrixWorld();
  const clear =
    mode === "block" &&
    (!tw || now - tw.t0 > tw.ms * 0.4) &&
    ((q) =>
      Math.hypot(q.p.x - cur.c.x, q.p.z - cur.c.z) >
      Math.hypot(cur.c.x, cur.c.z) - 11)(blockPose(cur));
  S.rig.visible = S.air.visible = !clear;
  S.tick(CALM.matches ? 4 : s, cam.position);
  U.uDim.value += ((mode === "block" ? 0.34 : 1) - U.uDim.value) * 0.06;
  U.uNear.value += ((mode === "seat" ? 1 : 0) - U.uNear.value) * 0.05;
  U.uFan.value = CALM.matches ? 0 : i === 1 ? 1 - f : (i + 1) % 3 === 1 ? f : 0;
  sc.getObjectByName("steel").visible = cam.position.y < 19.6;
  for (const b of blocks) {
    const d = Math.hypot(b.c.x - pose.p.x, b.c.y - pose.p.y, b.c.z - pose.p.z);
    b.lod(
      mode !== "home" &&
        (d < (lite ? 10 : 15) ||
          b === cur ||
          (!lite && (mode === "block" || tw) && cur?.tier === b.tier && d < 22))
        ? 1
        : 0,
    );
    const h =
      mode === "home"
        ? hover === b
          ? 1
          : filt
            ? b.tier.id === filt
              ? b.tier.kind === "seat"
                ? 0.18
                : 0.42
              : 0
            : 0
        : 0;
    b.pu.uH.value += (h - b.pu.uH.value) * 0.25;
    b.pick.visible = b.pu.uH.value > 0.004 || mode === "home";
    const see =
      mode === "home"
        ? 0.25
        : cur === b && (mode === "block" || tw || b.tier.kind !== "stand")
          ? 1
          : 0;
    b.u.uSee.value += (see - b.u.uSee.value) * 0.1;
    b.u.uHi.value = b.u.uSee.value * (mode === "seat" ? 0.3 : 1);
  }
  const L = mode === "home" && hover && !tw ? hover : null,
    Q = mode === "block" && hs && !tw ? hs : null;
  if (L || Q) {
    if (L) tmp.set(L.c.x, L.c.y + 1.4, L.c.z);
    else tmp.set(Q.x, Q.y + (Q.b.tier.kind === "stand" ? 1.65 : 1.05), Q.z);
    tmp.project(cam);
    const h = L
      ? `<b>${L.label}</b><span>החל מ־${nis(L.min)}</span><span>${L.free} פנויים</span>`
      : `<b>${spotOf(Q)}</b><span>${picked.includes(Q) ? "נבחר, לחיצה מסירה" : nis(Q.b.price(Q.r))}</span>`;
    if (label.dataset.h !== h) {
      label.innerHTML = h;
      label.dataset.h = h;
    }
    label.style.transform = `translate(${Math.max(90, Math.min(innerWidth - 90, ((tmp.x + 1) / 2) * innerWidth))}px,${Math.max(110, ((1 - tmp.y) / 2) * innerHeight)}px) translate(-50%,calc(-100% - 14px))`;
    label.classList.add("on");
  } else label.classList.remove("on");
  if (window.__norender !== true || force) comp.render();
}
const FINAL = {
  uniforms: { tDiffuse: { value: null }, uT: U.uT },
  vertexShader: `varying vec2 vU; void main(){ vU=uv; gl_Position=vec4(position.xy,0.,1.); }`,
  fragmentShader: `varying vec2 vU; uniform sampler2D tDiffuse; uniform float uT; vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); } void main(){ vec3 c=texture2D(tDiffuse,vU).rgb; vec2 q=vU-.5; c*=1.-.55*dot(q,q)*1.3; c=aces(c*1.18); c=pow(c,vec3(1./2.2)); float n=fract(sin(dot(gl_FragCoord.xy+fract(uT)*61.,vec2(12.9898,78.233)))*43758.5453); gl_FragColor=vec4(c+(n-.5)*.018,1.); }`,
};
function size() {
  const w = innerWidth,
    h = innerHeight;
  gl.setPixelRatio(dpr);
  gl.setSize(w, h);
  comp.setPixelRatio(dpr);
  comp.setSize(w, h);
  cam.aspect = w / h;
  cam.updateProjectionMatrix();
  S.pts.material.uniforms.uPx.value = (dpr * h) / 900;
}
let T0 = 0;
const insidePose = () =>
  look(
    v(Math.sin(az) * 37, 17.2, Math.cos(az) * 33),
    v(0, 5.2, 0),
    narrow() ? 74 : 56,
  );
function start() {
  gl = new T.WebGLRenderer({
    antialias: false,
    powerPreference: "high-performance",
    preserveDrawingBuffer: true,
  });
  gl.setClearColor("#050507");
  stageEl.prepend(gl.domElement);
  gl.domElement.setAttribute("aria-hidden", "true");
  shell(sc);
  blocks.forEach((b) => fill(sc, b));
  S = show(sc, blocks, lite);
  comp = new EffectComposer(
    gl,
    new T.WebGLRenderTarget(4, 4, {
      type: T.HalfFloatType,
      samples: lite ? 2 : 4,
    }),
  );
  comp.addPass(new RenderPass(sc, cam));
  bloom = new UnrealBloomPass(
    new T.Vector2(innerWidth / 2, innerHeight / 2),
    0.42,
    0.55,
    0.85,
  );
  comp.addPass(bloom);
  comp.addPass(new ShaderPass(FINAL));
  dpr = window.__dpr || Math.min(devicePixelRatio, lite ? 1.6 : 1.5);
  size();
  addEventListener("resize", size);
  T0 = (window.__t ?? performance.now()) / 1000;
  if (CALM.matches) Object.assign(pose, clone(homePose()));
  else {
    Object.assign(pose, clone(insidePose()));
    now = window.__t ?? performance.now();
    tw = { from: clone(pose), via: null, t0: now + 1500, ms: 2600 };
  }
  let n = 0,
    last = 0,
    sum = 0;
  const loop = (t) => {
    requestAnimationFrame(loop);
    if (document.hidden || window.__stop) return;
    const d = t - last;
    last = t;
    if (d < 200) {
      sum += d;
      if (++n === 50) {
        if (!window.__dpr && sum / n > 26 && dpr > 0.8) {
          dpr = Math.max(0.75, dpr * 0.82);
          size();
        }
        n = sum = 0;
      }
    }
    frame(t);
  };
  requestAnimationFrame(loop);
}
try {
  start();
  document.body.classList.add("ready");
} catch (e) {
  console.warn(e);
  gl = null;
  document.body.classList.add("nogl", "ready");
  $("#tolist").click();
}
ui();
window.__hall = {
  blocks,
  picked,
  toBlock,
  toSeat,
  toHome,
  toArea,
  toShow,
  get seat() {
    return seat;
  },
  best,
  add,
  choose,
  get mode() {
    return mode;
  },
  get busy() {
    return !!tw;
  },
  frame,
  set az(a) {
    az = a;
  },
  get yaw() {
    return yaw;
  },
  set yaw(a) {
    yaw = a;
  },
  where2d(q) {
    tmp.set(q.x, q.y, q.z).project(cam);
    return [((tmp.x + 1) / 2) * innerWidth, ((1 - tmp.y) / 2) * innerHeight];
  },
  get cur() {
    return cur;
  },
  at: blockAt,
  clear() {
    [...picked].forEach(drop);
    ui();
  },
  info: () => gl.info.render,
  scene: sc,
  set hover(b) {
    setHover(b);
    kb = true;
  },
};
