import * as T from "three";
import { Cloth, NX, NZ, N, BOX } from "./cloth.js";
import { engine } from "./engine.js";
import { stage, floorTex, wordTex, emblemTex } from "./room.js";
import { hall } from "./hall.js";
import { floorPlan, HX, ZB, ZF } from "./walk.js";
/* global __V__ -- a name that changes with the files */
const BASE = "/demo/the-cover/",
  $ = (s) => document.querySelector(s),
  clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
  calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
//@@CARS@@
// where each car stands [x, z, turn]; the first one waits under a cloth at the end of the aisle
const EMBLEMS = {
  gahelet:
    "M100 6A94 94 0 1 1 99.9 6ZM100 17A83 83 0 1 0 100.1 17ZM102 34C128 66 146 88 146 118A46 46 0 0 1 54 118C54 98 66 84 78 70C80 86 88 92 94 92C90 70 91 52 102 34ZM100 104C112 120 120 128 120 138A20 20 0 0 1 80 138C80 128 90 118 100 104Z",
  lahav:
    "M95 12V188L64 118ZM105 12L136 118L105 188ZM54 88L6 62L50 124ZM146 88L194 62L150 124Z",
  zerem:
    "M8 66C46 28 82 40 104 64C126 88 156 92 192 56C164 122 122 124 96 94C74 68 46 58 8 66ZM8 120C46 82 82 94 104 118C126 142 156 146 192 110C164 176 122 178 96 148C74 122 46 112 8 120Z",
  dmama:
    "M17 25.0h14v150h-14Z M47 42.0h14v116h-14Z M77 58.0h14v84h-14Z M107 73.0h14v54h-14Z M137 86.0h14v28h-14Z M167 94.0h14v12h-14Z",
};
const PLACES = [
    [0, -8.6, -0.75],
    [6.7, 1.7, -2.54],
    [-6.7, 1.7, -0.6],
    [-6.9, -5.4, -0.6],
  ],
  HERO = 0,
  EYE = 1.52,
  KEEP = 3.05;
let cur = 0,
  at = false,
  busy = false,
  dirty = 8,
  shade = true,
  lit = 0,
  litTo = 0; // at: standing by a car, or on the way to it
const me = { x: 0, z: ZF - 0.6, y: EYE, yaw: 0, pitch: -0.03, vx: 0, vz: 0 },
  orbit = { a: 0, r: 5, h: 1.35, va: 0, zoom: 1 };
let dest = null,
  there = false,
  walked = false;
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
const scene = new T.Scene();
scene.background = new T.Color("#17120e");
const cam = new T.PerspectiveCamera(50, 1, 0.1, 70);
cam.rotation.order = "YXZ";

/* the hall */
//@@ENV@@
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
floor.receiveShadow = true;
floor.renderOrder = 1;
scene.add(floor, hall(PLACES));
const lamp = new T.DirectionalLight("#fff0dc", 2.9);
lamp.position.set(2.6, 14, MZ + 4.5);
lamp.target.position.set(0, 0, MZ);
lamp.castShadow = true;
lamp.shadow.mapSize.set(2048, 2048);
lamp.shadow.bias = -0.0006;
lamp.shadow.normalBias = 0.03;
lamp.shadow.radius = 3;
Object.assign(lamp.shadow.camera, {
  left: -13,
  right: 13,
  top: 13,
  bottom: -13,
  near: 6,
  far: 20,
});
scene.add(lamp, lamp.target, new T.HemisphereLight("#fff1df", "#54483c", 0.6));
//@@HELPERS@@
const slots = CARS.map((c, i) => {
  const [x, z, ry] = PLACES[i],
    g = new T.Group(),
    turn = new T.Group();
  g.position.set(x, 0, z);
  g.rotation.y = ry;
  g.add(turn);
  scene.add(g);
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
  turn.add(under, stage());
  const word = new T.Group(),
    sign = (o, d) => {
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
      m.position.z = d;
      word.add(m);
      return m;
    };
  word.halo = sign({ color: "#ffdca8", blending: T.AdditiveBlending }, 0.02);
  word.face = sign({ color: "#1d130b" }, 0.09);
  const s = Math.sign(x);
  if (s) {
    word.position.set(s * (HX - 0.15), 2.95, z);
    word.rotation.y = (-s * Math.PI) / 2;
    word.scale.setScalar(5);
  } else {
    word.position.set(x, 3, ZB + 0.15);
    word.scale.setScalar(6);
  }
  scene.add(word);
  const hit = new T.Mesh(new T.BoxGeometry(4.8, 1.5, 2.1));
  hit.position.y = 0.75;
  hit.visible = false;
  hit.userData.i = i;
  turn.add(hit);
  return {
    c,
    g,
    turn,
    word,
    hit,
    doors: {},
    paint: 0,
    covered: i === HERO,
    turned: i === HERO ? 0 : 1,
    doorTo: 0,
  };
});
//@@HANG@@
//@@PARK@@
const thrifty = () => {
  const c = navigator.connection;
  return !!c && (c.saveData || /2g/.test(c.effectiveType ?? ""));
};
const once = (k, name, use) => (s) =>
    (s[k] ??= read(s.c.id + name)
      .then((b) => use(s, b))
      .catch((e) => {
        s[k] = null;
        throw e;
      })),
  fetchLite = once("getLite", "-lite", (s, b) => park(s, readCar(b), true)),
  fetchCar = once("get", "", (s, b) => park(s, readCar(b))),
  fetchCover = once("cov", "-cover", (s, b) => hang(s, readCover(b)));
async function fill() {
  try {
    $("#err").hidden = true;
    await fetchCover(slots[HERO]);
    await Promise.all(slots.map(fetchLite));
    body.dataset.ready = "1";
    $("#ld").hidden = true;
    lay();
    if (!at && !dest) dest = { x: 0, z: 9.2 };
    if (at) await fetchCar(slots[cur]);
    if (!thrifty())
      for (const s of [slots[1], slots[2], slots[0], slots[3]])
        await fetchCar(s);
  } catch {
    $("#ld").hidden = true;
    $("#err").hidden = false;
  }
}

/* the cover */
//@@SIMS@@
function grabAt(e) {
  const s = slots[cur];
  if (!there || !s.covered || !s.cloth?.visible || !s.ready || script)
    return false;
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
//@@GRAB@@
function finish() {
  const s = slots[cur];
  script = null;
  hand = null;
  busy = false;
  sim = null;
  gone = 0;
  s.cloth.visible = s.clothLow.visible = false;
  s.cloth.material.opacity = 1;
  s.covered = false;
  signs(s);
  shade = true;
  dirty = 8;
  state("car");
  lay();
  said();
  $(`#map [data-i="${cur}"]`).textContent = s.c.name;
  $("#live").textContent = `${s.c.name} נחשף`;
  if (document.activeElement === $("#go") || document.activeElement === body)
    $("#start").focus({ preventScroll: true });
}
function coverUp() {
  delete body.dataset.bare;
  const s = slots[cur];
  if (s.covered || script || !s.cloth) return;
  start(false);
  s.doorTo = 0;
  s.covered = true;
  signs(s);
  s.cloth.visible = s.clothLow.visible = true;
  for (const d of Object.values(s.doors)) d.now = 0;
  swing(s);
  s.turned = 0;
  for (const p of s.steer ?? []) p.rotation.y = 0;
  if (calm) {
    s.pos.array.set(s.P);
    s.pos.needsUpdate = true;
    s.cloth.geometry.computeVertexNormals();
    shade = true;
  } else {
    const c = simFor(s);
    c.flat(1.95, 3);
    c.fall = true;
    still = 0;
  }
  lay();
  said();
  dirty = 2;
  $("#go").focus({ preventScroll: true });
}

/* doors, lights, engine */
//@@SWING@@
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
function glowing(s, k, now) {
  if (!s.mat) return;
  const f = litTo && k < 0.5 ? (Math.sin(now * 0.06) > 0 ? 1 : 0.35) : 1;
  k *= f;
  s.mat.lamp.emissiveIntensity = k * 9;
  s.mat.tail.emissiveIntensity = k * 2.2;
  s.mat.redcover.emissiveIntensity = k * 0.55;
  s.mat.dash.emissiveIntensity = Math.max(k, s.doorTo * 0.4) * 1.3;
  for (const g of s.glow ?? []) {
    g.getWorldPosition(tmp);
    const dir = g.userData.clone().transformDirection(s.turn.matrixWorld),
      a = clamp(
        dir.dot(cam.position.clone().sub(tmp).normalize()) * 1.7 - 0.35,
        0,
        1,
      );
    g.material.opacity = k * a * 0.95;
  }
  for (const b of s.beams ?? []) b.material.opacity = k * 0.5;
}

/* the words */
const TIP = "לחיצה ארוכה מניעה";
function lay() {
  const s = slots[cur],
    c = at && !busy;
  $("#map").hidden = at;
  $("#hint").hidden = at || walked || !body.dataset.ready;
  $("#who").hidden = !c;
  $("#go").hidden = !c || !s.covered;
  $("#tools").hidden = !c || s.covered;
  $("#door").hidden = !s.c.doors;
  $("#back").hidden = cur !== HERO;
  $("#leave").hidden = !c;
  $("#cr").style.visibility = at ? "hidden" : "";
  body.toggleAttribute("data-open", c && !s.covered);
  $("#prev").hidden = $("#next").hidden = !c;
  $("#bar").hidden = at && busy;
  if (at) body.dataset.car = s.c.id;
  else delete body.dataset.car;
}
function said() {
  const s = slots[cur],
    open = !s.covered;
  $("#nm").textContent = s.covered ? "מה מתחת לבד?" : s.c.name;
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
  $("#door").textContent = s.doorTo ? "לסגור דלתות" : "לפתוח דלתות";
}
//@@TINT@@
//@@SWKEYS@@

/* walking */
const { things, free, reach, walk } = floorPlan(PLACES, KEEP);
void things;
const angle = (a) => Math.atan2(Math.sin(a), Math.cos(a));
let W = 0,
  H = 0;
const tall = () => W / H < 0.9;
const want = () => (tall() ? 7.4 : 5.7) / orbit.zoom,
  spot = () => {
    const [x, z] = PLACES[cur],
      r = Math.max(
        orbit.zoom > 1.05 ? 2.7 : 3.2,
        Math.min(want(), reach(cur, orbit.a, want())),
      );
    return { x: x + Math.sin(orbit.a) * r, z: z + Math.cos(orbit.a) * r, r };
  };
function visit(i, say = true) {
  if (busy || hand) return;
  if (at && cur === i) return;
  if (cur !== i) {
    start(false);
    glowing(slots[cur], (lit = 0), 0);
    slots[cur].doorTo = 0;
    settle(slots[cur]);
    if (sim && sim.s !== slots[i]) {
      still = 99;
    }
  }
  cur = i;
  at = walked = true;
  there = false;
  dest = null;
  me.way = null;
  const [x] = PLACES[i],
    full = tall() ? 7.4 : 5.7,
    wall = (Math.sign(x) * -Math.PI) / 2,
    q = [0, 0.2, -0.2, 0.4, -0.4, 0.7, -0.7, 1.1, -1.1]
      .map((d) => ({
        a: wall + d,
        s: reach(i, wall + d, full) - Math.abs(d) * 1.5,
      }))
      .sort((a, b) => b.s - a.s)[0].a;
  Object.assign(orbit, { a: q, h: 1.3, va: 0, zoom: 1 });
  state("car");
  lay();
  said();
  if (say) {
    $("#live").textContent = $("#nm").textContent;
    $(slots[i].covered ? "#go" : "#visit").focus({ preventScroll: true });
  }
  dirty = 8;
  fetchCar(slots[i]).catch(() => {
    $("#err").hidden = false;
  });
}
function settle(s) {
  for (const d of Object.values(s.doors)) d.now = 0;
  swing(s);
}
function leave(p) {
  if (!at || busy || hand) return;
  const i = cur;
  start(false);
  slots[cur].doorTo = 0;
  at = there = false;
  dest = p ?? null;
  me.way = null;
  state("walk");
  lay();
  me.vx = me.vz = 0;
  if (!p) $(`#map [data-i="${i}"]`)?.focus({ preventScroll: true });
  dirty = 8;
}
function size() {
  W = innerWidth;
  H = innerHeight;
  ren.setPixelRatio(ratio);
  ren.setSize(W, H, false);
  cam.aspect = W / H;
  body.classList.toggle("tall", tall());
  cam.fov = tall() ? 64 : 50;
  cam.updateProjectionMatrix();
  dirty = 8;
}
addEventListener("resize", size);
const slowTo = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
let last = 0,
  acc = 0,
  slow = 0,
  seen = 0,
  shown = "",
  mark = null;
const keys = new Set();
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
ring.position.y = 0.02;
ring.renderOrder = 5;
scene.add(ring);
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
  last = now;
  if (document.hidden || !W) return;
  const s = slots[cur];
  let live = false;
  if (at) {
    if (Math.abs(orbit.va) > 0.002 && !drag) {
      orbit.a += orbit.va * dt;
      orbit.va *= Math.exp(-3 * dt);
      live = true;
    }
    const q = spot();
    if (!there) {
      const g = walk(me, q, dt, calm);
      live = true;
      if (g < 0.2) there = true;
    } else {
      const g = Math.hypot(q.x - me.x, q.z - me.z);
      if (g > 0.003) {
        me.x = slowTo(me.x, q.x, 9, dt);
        me.z = slowTo(me.z, q.z, 9, dt);
        live = true;
      }
    }
    const [x, z] = PLACES[cur],
      d = Math.hypot(x - me.x, z - me.z),
      ty = Math.atan2(me.x - x, me.z - z),
      low = tall() ? 0.02 : 0.38,
      tp = -Math.atan2(me.y - low, d),
      k = calm ? 1e3 : there ? 14 : 3.2,
      da = angle(ty - me.yaw);
    if (
      Math.abs(da) > 0.0004 ||
      Math.abs(tp - me.pitch) > 0.0004 ||
      Math.abs(orbit.h - me.y) > 0.002
    ) {
      me.yaw += da * (1 - Math.exp(-k * dt));
      me.pitch = slowTo(me.pitch, tp, k, dt);
      me.y = slowTo(me.y, orbit.h, calm ? 1e3 : 6, dt);
      live = true;
    }
  } else {
    if (Math.abs(me.y - EYE) > 0.002) {
      me.y = slowTo(me.y, EYE, 4, dt);
      live = true;
    }
    let f = 0,
      r = 0,
      t = 0;
    for (const k of keys) {
      if (k === "ArrowUp" || k === "KeyW") f++;
      else if (k === "ArrowDown" || k === "KeyS") f--;
      else if (k === "KeyA") r--;
      else if (k === "KeyD") r++;
      else if (k === "ArrowLeft") t++;
      else if (k === "ArrowRight") t--;
    }
    if (t) {
      me.yaw += t * 1.5 * dt;
      live = true;
    }
    if (f || r) {
      dest = null;
      me.way = null;
      const l = Math.hypot(f, r),
        c = Math.cos(me.yaw),
        n = Math.sin(me.yaw),
        k = 1 - Math.exp(-6 * dt);
      me.vx += (((-n * f + c * r) / l) * 3.2 - me.vx) * k;
      me.vz += (((-c * f - n * r) / l) * 3.2 - me.vz) * k;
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
    if (spin.y || spin.p) {
      me.yaw += spin.y * dt;
      if (!drag) spin.y *= Math.exp(-5 * dt);
      if (Math.abs(spin.y) < 0.004) spin.y = 0;
      live = true;
    }
  }
  if (mark) {
    mark.t += dt;
    ring.material.opacity = Math.max(0, 0.9 - mark.t * 0.9);
    ring.scale.setScalar(1 + mark.t * 0.6);
    live = true;
    if (mark.t > 1) mark = null;
  }
  if (Math.abs(lit - litTo) > 0.003) {
    lit = slowTo(lit, litTo, litTo ? 2.6 : 5, dt);
    live = true;
  }
  glowing(s, lit, now);
  for (const q of slots) {
    if (q.c.doors)
      for (const [n] of q.c.doors) {
        const d = q.doors[n];
        if (d && Math.abs((d.now ?? 0) - q.doorTo) > 0.002) {
          d.now = calm ? q.doorTo : slowTo(d.now ?? 0, q.doorTo, 3.2, dt);
          swing(q);
          live = true;
        }
      }
    const w = q.covered ? 0 : 1;
    if (q.steer && Math.abs(q.turned - w) > 0.002) {
      q.turned = calm ? w : slowTo(q.turned, w, 3, dt);
      for (const p of q.steer) p.rotation.y = 0.32 * q.turned;
      shade = true;
      live = true;
    }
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
  if (sim && (hand || script || still < 90)) {
    const c = sim.s,
      h = rough ? 1 / 60 : 1 / 120;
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
    if (n) {
      let m = 0;
      for (let k = 0; k < N * 3; k += 21)
        m = Math.max(m, Math.abs(sim.P[k] - sim.Q[k]));
      still = m < 0.0011 * h * 120 && !hand && !script ? still + 1 : 0;
      c.pos.array.set(sim.P);
      c.pos.needsUpdate = true;
      c.cloth.geometry.computeVertexNormals();
      shade = true;
    }
    if (script) {
      gone += n;
      let on = 0;
      const A = c.pos.array;
      for (let i = 0; i < N; i += 5)
        if (
          Math.abs(A[i * 3]) < 2.5 &&
          Math.abs(A[i * 3 + 2]) < 1.1 &&
          A[i * 3 + 1] > 0.2
        )
          on++;
      if (on < 6) body.dataset.bare = "1";
      if (on < 6 || gone * h > 2.6) {
        const o = (c.cloth.material.opacity -= dt * 2.6);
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
  cam.position.set(me.x, me.y, me.z);
  cam.rotation.set(me.pitch, me.yaw, 0);
  cam.updateMatrixWorld();
  // close cars in full detail, the rest and all reflections in the light version
  let now2 = "";
  slots.forEach((q, i) => {
    const d = Math.hypot(q.g.position.x - me.x, q.g.position.z - me.z),
      full = !!q.car && (d < 8.6 || (at && i === cur)),
      under = q.covered && !(at && i === cur && q.car);
    if (q.car) q.car.visible = full;
    if (q.lite) {
      q.lite.visible = !full && !under;
      q.low.visible = !under;
    }
    if (q.car && under) q.car.visible = false;
    now2 += full ? 1 : 0;
    q.word.halo.material.opacity = q.word.halo.material.map
      ? 0.5 + (q === s ? 0.4 * lit : 0)
      : 0;
  });
  if (now2 !== shown) {
    shown = now2;
    shade = true;
  }
  ren.shadowMap.needsUpdate = shade;
  shade = false;
  ren.render(scene, cam);
  seen++;
  body.dataset.at = there ? "1" : "0";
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
const spin = { y: 0, p: 0 },
  pts = new Map(),
  C = $("#c"),
  ground = new T.Plane(new T.Vector3(0, 1, 0), 0);
function tap(e) {
  aim(e);
  const h = ray.intersectObjects(
      slots.map((s) => s.hit),
      false,
    )[0],
    f = ray.ray.intersectPlane(ground, tmp)?.clone(),
    ok = f && Math.abs(f.x) < HX && f.z > ZB && f.z < ZF;
  if (h) {
    if (!(at && cur === h.object.userData.i)) visit(h.object.userData.i, false);
    return;
  }
  if (!ok) return;
  if (busy) return;
  if (at && Math.hypot(f.x - PLACES[cur][0], f.z - PLACES[cur][1]) < 3.4)
    return;
  const p = free({ x: f.x, z: f.z });
  ring.position.set(p.x, 0.02, p.z);
  mark = { t: 0 };
  if (at) leave(p);
  else dest = p;
  if (!walked) {
    walked = true;
    lay();
  }
  dirty = 2;
}
C.onpointerdown = (e) => {
  C.setPointerCapture(e.pointerId);
  pts.set(e.pointerId, [e.clientX, e.clientY]);
  spin.y = 0;
  if (pts.size === 2) {
    const [a, b] = [...pts.values()];
    if (hand) return;
    drag = { pinch: Math.hypot(a[0] - b[0], a[1] - b[1]), z: orbit.zoom };
    return;
  }
  if (pts.size > 1) return;
  if (!grabAt(e))
    drag = {
      x: e.clientX,
      y: e.clientY,
      t: e.timeStamp,
      t0: e.timeStamp,
      far: 0,
    };
};
C.onpointermove = (e) => {
  if (!pts.has(e.pointerId)) return;
  pts.set(e.pointerId, [e.clientX, e.clientY]);
  if (hand) return moveHand(e);
  if (!drag) return;
  if (drag.pinch) {
    const [a, b] = [...pts.values()];
    if (b && at)
      orbit.zoom = clamp(
        (drag.z * Math.hypot(a[0] - b[0], a[1] - b[1])) / drag.pinch,
        1,
        2,
      );
    dirty = 2;
    return;
  }
  const dx = e.clientX - drag.x,
    dy = e.clientY - drag.y,
    el = Math.max(0.008, (e.timeStamp - drag.t) / 1000);
  drag.far += Math.hypot(dx, dy);
  if (drag.far < 7) return;
  const k = at
    ? 3.6 / Math.min(W, 900)
    : (((cam.fov * Math.PI) / 180) * 1.15) / H;
  if (at) {
    if (!there) return;
    orbit.a -= dx * k;
    orbit.va = slowTo(orbit.va, (-dx * k) / el, 30, 0.016);
    orbit.h = clamp(orbit.h + dy * 0.006, 0.55, 2.5);
  } else {
    me.yaw += dx * k;
    me.pitch = clamp(me.pitch + dy * k, -0.7, 0.5);
    spin.y = slowTo(spin.y, (dx * k) / el, 30, 0.016);
  }
  drag.x = e.clientX;
  drag.y = e.clientY;
  drag.t = e.timeStamp;
  dirty = 2;
};
C.onpointerup = C.onpointercancel = (e) => {
  pts.delete(e.pointerId);
  if (hand) letGo();
  else if (drag && !drag.pinch) {
    if (e.type === "pointerup" && drag.far < 7 && e.timeStamp - drag.t0 < 450)
      tap(e);
    else if (e.timeStamp - drag.t > 80) spin.y = orbit.va = 0;
  }
  drag = null;
};
C.addEventListener(
  "wheel",
  (e) => {
    e.preventDefault();
    if (at) orbit.zoom = clamp(orbit.zoom * Math.exp(-e.deltaY * 0.0012), 1, 2);
    else {
      const k = clamp(-e.deltaY, -120, 120) * 0.012,
        p = dest ?? me;
      dest = free({
        x: p.x - Math.sin(me.yaw) * k,
        z: p.z - Math.cos(me.yaw) * k,
      });
    }
    dirty = 2;
  },
  { passive: false },
);
const round = [2, 3, 0, 1];
const step = (d) =>
  visit(round[(round.indexOf(cur) + d + round.length) % round.length], false);
$("#next").onclick = () => step(1);
$("#prev").onclick = () => step(-1);
$("#go").onclick = pullOff;
$("#back").onclick = coverUp;
$("#leave").onclick = () => leave();
$("#door").onclick = () => {
  const s = slots[cur];
  s.doorTo = s.doorTo ? 0 : 1;
  said();
  dirty = 2;
};
$("#again").onclick = () => {
  $("#ld").hidden = !!body.dataset.ready;
  fill();
};
$("#map").replaceChildren(
  ...[2, 1, 3, 0].map((i) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "b";
    b.dataset.i = i;
    b.textContent = i === HERO ? "הרכב מתחת לבד" : CARS[i].name;
    b.onclick = () => visit(i);
    return b;
  }),
);
//@@STARTBTN@@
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
  const move = /^(Arrow(Up|Down|Left|Right)|Key[WASD])$/.test(e.code);
  if (at) {
    if (e.key === "Escape") leave();
    else if (e.key === "ArrowLeft" || e.key === "ArrowRight")
      orbit.a += e.key === "ArrowLeft" ? -0.22 : 0.22;
    else if (e.key === "ArrowUp" || e.key === "ArrowDown")
      orbit.zoom = clamp(
        orbit.zoom * (e.key === "ArrowUp" ? 1.12 : 0.89),
        1,
        2,
      );
    else return;
  } else if (move) {
    keys.add(e.code);
    if (!walked) {
      walked = true;
      lay();
    }
  } else return;
  dirty = 2;
  e.preventDefault();
});
addEventListener("keyup", (e) => keys.delete(e.code));
addEventListener("blur", () => keys.clear());
document.addEventListener("visibilitychange", () => {
  keys.clear();
  if (document.hidden) start(false);
});
C.addEventListener("webglcontextlost", (e) => {
  e.preventDefault();
  location.reload();
});

size();
state("walk");
lay();
said();
$("#tip").textContent = TIP;
requestAnimationFrame(frame);
fill();
// the wall behind the covered car shows the showroom's own name until the cloth is off
function signs(s) {
  if (!s.sign) return;
  const own = s.covered ? s.sign[0] : s.sign[1];
  [s.word.halo, s.word.face].forEach((m, k) => {
    m.material.map = own[k];
    m.material.opacity = 1;
    m.material.needsUpdate = true;
  });
  dirty = 8;
}
document.fonts.load("500 100px Mrm", "The-Cover").finally(() =>
  slots.forEach((s) => {
    const e = [true, false].map((h) => emblemTex(EMBLEMS[s.c.id], h));
    s.sign = [
      s === slots[HERO] ? [true, false].map((h) => wordTex("The-Cover", h)) : e,
      e,
    ];
    signs(s);
  }),
);
