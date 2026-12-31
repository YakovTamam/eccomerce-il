// First the flight of one petal (journey.js), then the long table in daylight. Each knife was drawn once from its own place; here every pixel finds its spot on the wood and is lit live.
import { KNIVES } from "./knives.js";
import { journey, CUT, LINE, END } from "./journey.js"; import { sheet, drift } from "./petals.js";
const $ = (s) => document.querySelector(s), IMG = window.__IMG || ((n, i) => `img/${n}-${i}.avif`), N = KNIVES.length, GAP = 58;
const calm = matchMedia("(prefers-reduced-motion: reduce)"), clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const cv = $("canvas"), root = document.documentElement, gl = cv.getContext("webgl2", { antialias: false, alpha: true, powerPreference: "high-performance" });
let pos = 2, to = 2, vel = 0, on = 0, px = 0, pxs = 0, drag = null, W = 1, H = 1, dirty = true, shown = -1, last = 0, t0 = 0;
// at: how far along the flight we are (0 tree, 1 the edge, then the cut). null: over, or never wanted. push: what scrolling added
let fly = null, air = null, prog, vao, shade, at = calm.matches || location.hash ? null : 0, push = 0, speed = 0, wait0 = 0, begun = false, over = 0; const FILM = window.__FILM || ((n) => `film/${n}`), SHADE = window.__SHADE || "img/shade.webp";

const VS = `#version 300 es
void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0,1);}`;
const FS = `#version 300 es
precision highp float; precision highp sampler2D; out vec4 o;
uniform vec2 R,T,S; uniform float X,A,D,on,time,up; uniform vec2 sx,rd; uniform vec3 ga,gb;
uniform sampler2D a0,a1,a2,b0,b1,b2,sh;
// the camera every knife was drawn with
const vec3 C=vec3(1.,-41.,44.),F=normalize(vec3(-1.,41.6,-44.)); const vec2 K=vec2(.67339,.24194);
// sky, sun (through the branches) and a gleam that walks along the blade
vec3 light(sampler2D t0,sampler2D t1,sampler2D t2,vec3 g,vec2 uv,float s){ vec3 b=texture(t0,uv).rgb,p=texture(t1,uv).rgb,q=texture(t2,uv).rgb; return b*b*b*2.+p*p*p*2.*s+dot(q*q*q*4.,g)*vec3(1.,.985,.965); }
// shadow of a blossoming branch: two layers that sway apart
float shade(vec2 p){ float t=time; vec2 a=p+vec2(sin(t*.43)*.9+sin(t*.97)*.35,cos(t*.37)*.6),b=p*1.06+vec2(sin(t*.31+2.)*1.5,sin(t*.53+1.)*.8); return texture(sh,vec2(a.x/120.,.5-a.y/60.)).r*texture(sh,vec2(b.x/120.+.37,.5-b.y/60.)).g; }
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
void main(){
  vec2 n=(gl_FragCoord.xy/R*2.-1.); vec2 e=(n-S)*T; e=mat2(cos(A),sin(A),-sin(A),cos(A))*e;
  vec3 r=normalize(cross(F,vec3(0,0,1))),u=cross(r,F),d=F+r*e.x+u*e.y,P=vec3(X,0,0)+C-F*D; P+=d*(-P.z/d.z);
  vec3 col=vec3(0); float ws=0.,s=mix(.16,1.,shade(P.xy));
  for(int i=0;i<2;i++){
    float x=i==0?sx.x:sx.y; vec3 v=P-vec3(x,0,0)-C; float z=dot(v,F); vec2 q=vec2(dot(v,r),dot(v,u))/z/K; float w=smoothstep(34.,24.,abs(P.x-x))*(i==0?rd.x:rd.y);
    if(w>0.&&abs(q.x)<1.05&&abs(q.y)<1.6){ vec2 uv=clamp(q*.5+.5,.002,.998); col+=(i==0?light(a0,a1,a2,ga,uv,s):light(b0,b1,b2,gb,uv,s))*w; ws+=w; }
  }
  col/=max(ws,1e-3); float have=min(ws,1.); col*=1.02; col=col/(1.+col*.34)*1.16+.006; float l=dot(col,vec3(.333)); col=clamp(l+(col-l)*1.07,0.,1.);
  col=mix(col*12.92,1.055*pow(max(col,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,col)); col=mix(col,col*col*(3.-2.*col),.28);
  vec3 milk=vec3(.985,.955,.93); float y=gl_FragCoord.y/R.y; float far=smoothstep(.70,1.05,y)*.62; col=mix(col,milk,far); float low=up>.5?smoothstep(.56,.30,y)*.93:smoothstep(.30,-.02,y)*.55+smoothstep(.52,1.0,gl_FragCoord.x/R.x)*smoothstep(.62,.18,y)*.55; col=mix(col,milk,clamp(low,0.,.95));
  col=mix(milk,col,have*on); o=vec4(col+(hash(gl_FragCoord.xy+fract(time)*61.)-.5)*.010,1);
}`;
let U = {}, tex = [], state = KNIVES.map(() => 0), blank;
function setup() {
  const p = gl.createProgram();
  for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS) && !gl.isContextLost()) throw Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); }
  gl.linkProgram(p); prog = p; gl.useProgram(p); gl.bindVertexArray((vao = gl.createVertexArray())); U = new Proxy({}, { get: (o, k) => (k in o ? o[k] : (o[k] = gl.getUniformLocation(p, k))) });
  ["a0", "a1", "a2", "b0", "b1", "b2", "sh"].forEach((n, i) => gl.uniform1i(U[n], i)); blank = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, blank); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB8, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array([255, 255, 255])); tex = KNIVES.map(() => []); state = KNIVES.map(() => 0); shade = blank;
  shadow();
}
async function shadow() { try { const im = new Image(); im.src = SHADE; await im.decode(); const b = await createImageBitmap(im, { colorSpaceConversion: "none" }), t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGB8, b.width, b.height); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGB, gl.UNSIGNED_BYTE, b); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT); b.close(); shade = t; dirty = true; } catch { /* the table is only sunnier */ } }
async function pictures(id) {
  const small = Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE), Math.max(W, H) < 1500 ? 2560 : 4096), pics = await Promise.all([0, 1, 2].map(async (k) => { const im = new Image(); im.src = IMG(id, k); await im.decode(); return createImageBitmap(im, { imageOrientation: "flipY", colorSpaceConversion: "none", ...(im.width > small ? { resizeWidth: small, resizeHeight: Math.round((im.height * small) / im.width), resizeQuality: "high" } : {}) }); }));
  return pics.map((b) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, Math.floor(Math.log2(Math.max(b.width, b.height))) + 1, gl.RGB8, b.width, b.height); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGB, gl.UNSIGNED_BYTE, b); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); b.close(); return t; });
}
const ready = KNIVES.map(() => 0); // how much of each knife's light is on, so a late picture fades in
async function load(i) {
  if (state[i]) return; state[i] = 1;
  try {
    tex[i] = await pictures(KNIVES[i].id);
    state[i] = 2; dirty = true;
  } catch { state[i] = 0; if (gl.isContextLost()) return; if (++fails > 6) plain(); else setTimeout(() => load(i), 1500); }
}
let fails = 0;
// where the bright spot stands on the blade: it runs from the handle to the tip as the knife arrives
const gains = (i) => { const p = 1 + clamp(pos - i, -1, 1) * 2.6 + (calm.matches ? 0 : pxs * 0.8 + Math.sin(t0 / 2600) * 0.55); return [0, 1, 2].map((k) => 0.12 + 1.15 * Math.max(0, Math.cos((Math.min(1, Math.abs(p - k) / 1.15) * Math.PI) / 2)) ** 2); };
function view() {   // landscape: the knife lies across. portrait: the table is turned, and the knife stands
  const a = W / H, up = a < 0.92; if (up) { const ty = Math.max(0.455, 0.2 / a), k = 0.60; return { T: [ty * a, ty], A: -1.12, S: [0.04, 0.30], D: k }; }
  const tx = clamp(0.4 * Math.max(1, 1.5 / a) * (a < 1.5 ? 1 : 1), 0.4, 0.43), wide = a > 1.9 ? (0.215 * a) / tx : 1; return { T: [tx * wide, (tx * wide) / a], A: 0, S: [0, 0.075], D: 0 };
}
function draw() {
  const v = view(), i = clamp(Math.floor(pos), 0, N - 2), ids = [i, i + 1]; gl.useProgram(prog); gl.bindVertexArray(vao); gl.viewport(0, 0, cv.width, cv.height); gl.uniform2f(U.R, cv.width, cv.height); gl.uniform2f(U.T, ...v.T); gl.uniform2f(U.S, ...v.S); gl.uniform1f(U.A, v.A); gl.uniform1f(U.D, v.D + (calm.matches ? 0 : Math.sin(Math.min(1, Math.abs(pos - Math.round(pos)) * 2) * Math.PI / 2) * 3.2)); gl.uniform1f(U.X, -pos * GAP); gl.uniform1f(U.on, on); gl.uniform1f(U.time, calm.matches ? 0 : t0 / 1000);
  gl.uniform1f(U.up, W / H < 0.92 ? 1 : 0); gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, shade);
  gl.uniform2f(U.sx, -ids[0] * GAP, -ids[1] * GAP); gl.uniform2f(U.rd, ready[ids[0]], ready[ids[1]]); gl.uniform3f(U.ga, ...gains(ids[0])); gl.uniform3f(U.gb, ...gains(ids[1]));
  ids.forEach((k, j) => [0, 1, 2].forEach((m) => { gl.activeTexture(gl.TEXTURE0 + j * 3 + m); gl.bindTexture(gl.TEXTURE_2D, state[k] === 2 ? tex[k][m] : blank); })); gl.drawArrays(gl.TRIANGLES, 0, 3);
  if (air && !calm.matches) air.draw(t0 / 1000, pos, on, cv.height);
}
function size() { const d = Math.min(devicePixelRatio || 1, window.__dpr || (innerWidth < 900 ? 2 : 1.75)); W = innerWidth; H = innerHeight; cv.width = Math.round(W * d); cv.height = Math.round(H * d); root.classList.toggle("up", W / H < 0.92); air?.plan(W / H); if (at !== null) fly?.load(W / H < 0.92 ? "P" : "W"); dirty = true; }
function label() {   // the words follow the knife that is nearest
  const i = Math.round(pos); if (i === shown) return; const first = shown < 0; shown = i; document.querySelectorAll(".knife").forEach((s, k) => { s.classList.toggle("on", k === i); s.inert = k !== i; }); document.querySelectorAll("#stages button").forEach((b, k) => (k === i ? b.setAttribute("aria-current", "true") : b.removeAttribute("aria-current")));
  $("#next").disabled = i === N - 1; $("#prev").disabled = i === 0; if (!first) $("#say").textContent = `${KNIVES[i].name}, ${KNIVES[i].kind}. ${i + 1} מתוך ${N}`; for (const k of [i, i + 1, i - 1, i + 2, i - 2]) if (k >= 0 && k < N) queue(k);
}
const wait = []; let busy = false; async function queue(k) { if (!gl || state[k] || wait.includes(k)) return; wait.push(k); if (busy) return; busy = true; while (wait.length) { wait.sort((a, b) => Math.abs(a - pos) - Math.abs(b - pos)); await load(wait.shift()); } busy = false; }
export function go(i) { to = clamp(i, 0, N - 1); drag = null; dirty = true; if (calm.matches) { pos = to; vel = 0; } }
function frame(t) {
  const dt = clamp((t - last) / 1000 || 0.016, 0.001, 0.05); last = t; t0 = t;
  if (!drag) { const k = 30, c = 2 * Math.sqrt(k) * 0.98; let n = Math.ceil(dt / 0.008), h = dt / n; while (n--) { vel += ((to - pos) * k - vel * c) * h; pos += vel * h; } if (Math.abs(to - pos) < 0.0004 && Math.abs(vel) < 0.002) { pos = to; vel = 0; } }
  pxs += (px - pxs) * Math.min(1, dt * 3); let lit = 0; state.forEach((s, i) => { ready[i] = s === 2 ? Math.min(1, ready[i] + dt * (calm.matches || on < 0.05 ? 99 : 1.6)) : 0; if (Math.round(pos) === i) lit = s === 2; });
  if (at !== null) return flight(dt, t);
  if (lit) on = Math.min(1, on + dt / (calm.matches ? 0.01 : 1.3)); if (lit && !root.classList.contains("lit")) root.classList.add("lit"); label(); const o = clamp(1 - Math.abs(pos - Math.round(pos)) * 3.2, 0, 1); root.style.setProperty("--here", (o * sm(0.2, 0.85, on)).toFixed(3));
  const moving = vel || drag || on < 1 || ready.some((r, i) => state[i] === 2 && r < 1) || dirty; if (!gl.isContextLost() && !window.__norender && !document.hidden && (moving || !calm.matches)) { dirty = false; draw(); }
  if (!window.__stop) requestAnimationFrame(frame);
}
// The flight goes by itself. Scrolling or dragging hurries it or takes it back, and it never runs ahead of the pictures.
const PACE = (T) => (T < 0.12 ? 0.042 : T < 0.8 ? 0.062 : T < 1 ? 0.052 : T < CUT ? 0.035 : 0.10), step = [["l0", 0.015, 0.13], ["l1", LINE - 0.02, END - 0.10]];
const words = (T) => { for (const [k, a, b] of step) $("#" + k).style.opacity = (sm(a, a + 0.03, T) * (1 - sm(b - 0.03, b, T))).toFixed(3); };
function flight(dt, t) {
  if (calm.matches || !fly || fly.failed) { land(); return requestAnimationFrame(frame); }
  wait0 += dt; fly.keep(at, speed); if (!begun && fly.ready && wait0 > 0.6) { begun = true; root.classList.add("flying"); }
  if (begun) { const own = PACE(at) * sm(0, 1.2, wait0 - 0.6), want = clamp(push * 5, -0.5, 0.5); push -= push * Math.min(1, dt * 5); speed += (own * (drag ? 0 : 1) + want - speed) * Math.min(1, dt * 7); if (speed <= 0 || fly.ahead(at)) at = clamp(at + speed * dt, 0, END); }
  words(at);
  if (at > 0.45) label(); if (!gl.isContextLost() && !window.__norender && !document.hidden) fly.draw(at, cv.width, cv.height, t / 1000, speed);
  if (at >= END && state[Math.round(pos)] === 2) land(); if (!window.__stop) requestAnimationFrame(frame);
}
const sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
function land() { if (at === null) return; at = null; begun = true; on = 0; root.classList.remove("opening", "flying"); step.forEach(([k]) => ($("#" + k).style.opacity = 0)); fly?.free(); fly = null; over = performance.now(); drag = null; vel = 0; dirty = true; label(); }
function skip() { if (at === null) return false; land(); return true; }
function plain() { at = null; root.classList.remove("opening", "flying"); if (root.classList.contains("plain")) return; root.classList.add("plain", "lit"); document.querySelectorAll(".knife").forEach((s, i) => { s.inert = false; s.classList.add("on"); const m = new Image(); m.src = window.__STILL ? window.__STILL(KNIVES[i].id) : `img/${KNIVES[i].id}.webp`; m.alt = KNIVES[i].alt; m.width = 1600; m.height = 900; m.loading = "lazy"; s.prepend(m); }); window.__stop = true; }

$("#knives").innerHTML = KNIVES.map((k) => `<article class="knife" aria-labelledby="n-${k.id}"><p class="kanji" lang="ja" aria-hidden="true">${k.kanji}</p><div class="words"><h2 id="n-${k.id}">${k.name}</h2><p class="mean">${k.mean}</p><p class="line">${k.line}</p><p class="spec"><span>${k.kind}</span><span>${k.mm} מ״מ</span><span>${k.price} ₪ <small>מחיר לדוגמה</small></span></p></div></article>`).join("");
$("#stages").innerHTML = KNIVES.map((k, i) => `<li><button type="button" data-i="${i}">${k.name}</button></li>`).join("");
$("#stages").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) go(+b.dataset.i); }); $("#next").onclick = () => go(Math.round(to) + 1); $("#prev").onclick = () => go(Math.round(to) - 1);
if (!gl) plain();
else {
  try { setup(); } catch (e) { console.error(e); plain(); }
  if (!root.classList.contains("plain")) try { const G = sheet(); air = drift(gl, G); if (at !== null) fly = journey(gl, G, FILM); } catch (e) { console.error(e); at = null; }
  if (at !== null) root.classList.add("opening"); $("#skip").onclick = () => { skip(); $("#next").focus({ preventScroll: true }); };
  size(); addEventListener("resize", size); cv.addEventListener("webglcontextlost", (e) => e.preventDefault()); cv.addEventListener("webglcontextrestored", () => { at = null; fly = null; root.classList.remove("opening", "flying"); setup(); air = drift(gl, sheet()); air.plan(W / H); ready.fill(0); shown = -1; dirty = true; });
  const up = () => root.classList.contains("up"), span = () => (up() ? H * 0.62 : W * 0.82), along = (e) => (up() ? -e.clientY : e.clientX); let hist = [];
  cv.addEventListener("pointerdown", (e) => { if (e.button) return; drag = { at: along(e), pos, id: e.pointerId }; vel = 0; hist = [[e.timeStamp, pos]]; cv.setPointerCapture(e.pointerId); root.classList.add("held"); });
  cv.addEventListener("pointermove", (e) => { if (e.pointerType === "mouse") px = (e.clientX / W) * 2 - 1; if (!drag || drag.id !== e.pointerId) return; if (at !== null) { const y = e.clientY; push += ((drag.y ?? y) - y) / H * 0.5; drag.y = y; return; } let q = drag.pos + (along(e) - drag.at) / span(); if (q < 0) q *= 0.25; if (q > N - 1) q = N - 1 + (q - N + 1) * 0.25; pos = q; hist.push([e.timeStamp, pos]); if (hist.length > 6) hist.shift(); });
  const end = (e) => { if (!drag || drag.id !== e.pointerId) return; if (at !== null || !hist.length) { drag = null; root.classList.remove("held"); return; } const [a, b] = [hist[0], hist.at(-1)], v = e.timeStamp - b[0] < 80 && b[0] > a[0] ? ((b[1] - a[1]) / (b[0] - a[0])) * 1000 : 0, from = Math.round(drag.pos); drag = null; root.classList.remove("held"); vel = clamp(v, -4, 4); let g = Math.round(pos + v * 0.22); if (g === from && Math.abs(pos - from) > 0.12) g = from + Math.sign(pos - from); go(g); };
  cv.addEventListener("pointerup", end); cv.addEventListener("pointercancel", end);
  let sum = 0, quiet = 0; addEventListener("wheel", (e) => { if (e.ctrlKey || root.classList.contains("plain")) return; e.preventDefault(); if (at !== null) { push = clamp(push + (e.deltaY * (e.deltaMode ? 30 : 1)) / 5200, -0.12, 0.12); return; } if (performance.now() - over < 900) { quiet = e.timeStamp; sum = 0; return; } const now = e.timeStamp; if (now - quiet > 220) sum = 0; quiet = now; const d = (Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : -e.deltaX) * (e.deltaMode ? 30 : 1); sum += d; if (Math.abs(sum) > 60 && Math.abs(to - pos) < 0.35) { go(Math.round(to) + Math.sign(sum)); sum = 0; } }, { passive: false });
  addEventListener("keydown", (e) => { if (e.altKey || e.ctrlKey || e.metaKey || root.classList.contains("plain")) return; if (at !== null) { const q = { ArrowDown: 0.05, PageDown: 0.12, " ": 0.12, ArrowUp: -0.05, PageUp: -0.12 }[e.key]; if (e.key === "Escape" || e.key === "End") { skip(); e.preventDefault(); } else if (q && e.target.tagName !== "BUTTON") { push = clamp(push + q, -0.12, 0.12); e.preventDefault(); } return; } const m = { ArrowLeft: 1, ArrowDown: 1, PageDown: 1, ArrowRight: -1, ArrowUp: -1, PageUp: -1 }[e.key]; if (m) go(Math.round(to) + m); else if (e.key === "Home") go(0); else if (e.key === "End") go(N - 1); else return; e.preventDefault(); });
  calm.addEventListener("change", () => (dirty = true)); if (location.hash) { const i = KNIVES.findIndex((k) => "#" + k.id === location.hash); if (i >= 0) pos = to = i; }
  window.__table = { go, frame, skip, get at() { return at; }, set at(v) { at = v; }, get fly() { return fly; }, get begun() { return begun; }, set begun(v) { begun = v; }, get speed() { return speed; }, film(T, t) { fly.draw(T, cv.width, cv.height, t, 0); words(T); }, get pos() { return pos; }, set pos(v) { pos = to = v; vel = 0; dirty = true; }, get to() { return to; }, state, get on() { return on; }, set on(v) { on = v; } };
  if (!root.classList.contains("plain")) requestAnimationFrame(frame);
}
