// One petal: we fly with it from the tree, along the stream, into the workshop, and onto the edge of a knife.
// The world was drawn at 61 places along the way. Between two of them every point is moved by its real depth, so the flight is smooth at any speed.
export const N = 60, CUT = 1.06, LINE = 1.24, END = 1.62;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const TONE = `vec3 tone(vec3 c){c=c/(1.+c*.34)*1.16+.01;float l=dot(c,vec3(.333));c=clamp(l+(c-l)*1.18,0.,1.);c=mix(c*12.92,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,c));return mix(c,c*c*(3.-2.*c),.28);}`;
const WV = `#version 300 es
precision highp float; precision highp sampler2D; uniform sampler2D dep; uniform ivec2 grid; uniform bool still; uniform vec4 ka[3],kc[3]; uniform vec2 ta,tc,crop; out vec2 uv; flat out float side,mid; flat out vec2 back;
float D(ivec2 c){return textureLod(dep,vec2(c)/vec2(grid),0.).r;}
void main(){ int q=gl_VertexID/6,k=gl_VertexID%6; ivec2 c=ivec2(q%grid.x,q/grid.x)+ivec2(k==1||k==2||k==4?1:0,k==2||k==4||k==5?1:0); uv=vec2(c)/vec2(grid); ivec2 c0=ivec2(q%grid.x,q/grid.x); float l0=D(c0),l1=D(c0+ivec2(1,0)),l2=D(c0+ivec2(0,1)),l3=D(c0+1); float lo=min(min(l0,l1),min(l2,l3)),hi=max(max(l0,l1),max(l2,l3)); bool torn=!still&&hi-lo>.016; int j=gl_InstanceID; ivec2 fc=l0==hi?ivec2(0):l1==hi?ivec2(1,0):l2==hi?ivec2(0,1):ivec2(1); back=(vec2(c0+fc)+(vec2(fc)-.5)*1.4)/vec2(grid); mid=(lo+hi)*.5; side=torn?float(j)-1.:0.;
  if(torn?false:j!=1){ gl_Position=vec4(2.,2.,2.,1.); return; } float L=D(c); if(side<0.&&L>mid) L=lo; if(side>0.&&L<=mid) L=hi; float z=.25*exp(L*7.3778);
  vec3 p=vec3((uv.x*2.-1.)*ta.x*z,(uv.y*2.-1.)*ta.y*z,-z),w=vec3(dot(ka[0].xyz,p)+ka[0].w,dot(ka[1].xyz,p)+ka[1].w,dot(ka[2].xyz,p)+ka[2].w)-vec3(kc[0].w,kc[1].w,kc[2].w);
  vec3 v=vec3(dot(w,vec3(kc[0].x,kc[1].x,kc[2].x)),dot(w,vec3(kc[0].y,kc[1].y,kc[2].y)),-dot(w,vec3(kc[0].z,kc[1].z,kc[2].z)));
  gl_Position=vec4(v.x/tc.x*crop.x,v.y/tc.y*crop.y,v.z*(1.-2.*.02/max(v.z,.021)),v.z); if(torn&&j==1){ gl_Position.z=v.z*.99999; mid=2.; } if(!torn) mid=0.; if(still) gl_Position=vec4(gl_Position.xyz/gl_Position.w,1.); }`;
// where a near thing is torn away from a far one, the mesh is drawn twice, once at each depth, and cut along the real outline.
// what neither covers is filled by the other picture, or else by what lies just behind
const WF = `#version 300 es
precision highp float; in vec2 uv; flat in float side,mid; flat in vec2 back; uniform sampler2D col,dep; uniform bool still; uniform float a,edge,milk,pass; out vec4 o; void main(){ bool gap=side==0.&&mid>1.; float d=texture(dep,uv).r; if(side<0.&&d>mid||side>0.&&d<=mid) discard;
  vec2 x=1.6/vec2(textureSize(dep,0)); float n=min(min(texture(dep,uv+vec2(x.x,0.)).r,texture(dep,uv-vec2(x.x,0.)).r),min(texture(dep,uv+vec2(0.,x.y)).r,texture(dep,uv-vec2(0.,x.y)).r)); if(!still&&side>=0.&&d-n>.016) gap=true;   // the soft rim of the near thing, left on the far one
 
  vec3 c=mix(texture(col,mid>1.?back:uv).rgb,vec3(.985,.955,.93),milk); if(pass<.5){ if(gap&&side>0.) discard; o=vec4(c,gap?0.:1.); return; } if(gap) discard; float e=min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y)); if(pass<1.5){ if(e<.004) discard; o=vec4(c,1.); return; } float k=a*smoothstep(0.,.05,e); o=vec4(c*k,k); }`;
const PV = `#version 300 es
precision highp float; layout(location=0) in vec3 p; layout(location=1) in vec3 nr; layout(location=2) in vec2 uv; uniform vec4 kc[3]; uniform vec2 tc,crop; uniform mat3 rot; uniform vec3 at; uniform float size; out vec3 n; out vec2 q; out vec3 w;
void main(){ q=uv; n=rot*nr; w=rot*(p*size)+at; vec3 d=w-vec3(kc[0].w,kc[1].w,kc[2].w); vec3 v=vec3(dot(d,vec3(kc[0].x,kc[1].x,kc[2].x)),dot(d,vec3(kc[0].y,kc[1].y,kc[2].y)),-dot(d,vec3(kc[0].z,kc[1].z,kc[2].z))); gl_Position=vec4(v.x/tc.x*crop.x,v.y/tc.y*crop.y,v.z*.9-.02,v.z); }`;
const PF = `#version 300 es
precision highp float; in vec3 n,w; in vec2 q; out vec4 o; uniform vec3 sun; uniform vec2 res,crop; uniform float part,cutv,inside,hide,milk,fade; uniform sampler2D blade;
${TONE}
void main(){ float u=q.x,v=q.y; if(part>.5&&v>cutv||part<-.5&&v<=cutv) discard;
  float e=min((1.-abs(u))*.5*sin(3.1416*clamp(v,.03,.93)),min(v*1.4,(1.-v)*.8)),al=smoothstep(0.,max(fwidth(e)*1.5,.012),e)*fade;
  if(hide>.5){ vec2 s=(gl_FragCoord.xy/res*2.-1.)/crop*.5+.5; al*=1.-texture(blade,s).r; }
  float ve=sin(u/(v+.28)*19.+sin(v*9.)*.6)*.5+.5,r=clamp(v+(ve-.5)*.09,0.,1.); vec3 c=mix(vec3(.72,.12,.24),vec3(.94,.46,.56),smoothstep(0.,.20,r)); c=mix(c,vec3(.985,.70,.76),smoothstep(.14,.5,r)); c=mix(c,vec3(.99,.84,.87),smoothstep(.45,1.,r));
  vec3 m=normalize(n); if(!gl_FrontFacing) m=-m; float f=dot(m,sun),lit=mix(.58,.70,inside)+mix(1.15,.42,inside)*(.5*max(f,0.)+.62*max(-f,0.))+.16*m.z; vec3 h=c*lit*mix(vec3(1.02,.99,.97),vec3(1.05,.98,.90),inside);
  if(part!=0.) h+=vec3(.5,.42,.40)*exp(-abs(v-cutv)*60.)*hide*.0;
  o=vec4(mix(tone(h),vec3(.985,.955,.93),milk)*al,al); }`;
const smooth = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
const mul = (a, b) => { const o = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) o.push(a[i * 3] * b[j] + a[i * 3 + 1] * b[j + 3] + a[i * 3 + 2] * b[j + 6]); return o; };   // row major
const rx = (a) => [1, 0, 0, 0, Math.cos(a), -Math.sin(a), 0, Math.sin(a), Math.cos(a)], ry = (a) => [Math.cos(a), 0, Math.sin(a), 0, 1, 0, -Math.sin(a), 0, Math.cos(a)], rz = (a) => [Math.cos(a), -Math.sin(a), 0, Math.sin(a), Math.cos(a), 0, 0, 0, 1];

let seed = 5; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647, AIR = Array.from({ length: 70 }, () => ({ x: R() * 9, y: R() * 9, z: R() * 4.6, w: 0.7 + R() * 0.7, a: R() * 6.3 }));
export function journey(gl, G, url) {
  const make = (v, f) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS) && !gl.isContextLost()) throw Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); } gl.linkProgram(p); const u = {}; return { p, u: (k) => (u[k] ??= gl.getUniformLocation(p, k)) }; };
  const A = make(WV, WF), B = make(PV, PF), empty = gl.createVertexArray(), vao = gl.createVertexArray(); gl.bindVertexArray(vao);
  [[G.P, 3], [G.Q, 3], [G.U, 2]].forEach(([d, n], i) => { gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(d), gl.STATIC_DRAW); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 0, 0); });
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(G.I), gl.STATIC_DRAW); gl.bindVertexArray(null);
  let kind = "", cam = null, blobs = [], tex = new Map(), busy = new Set(), run = 0, mask = null, dead = false, failed = false;
  const grab = async (n) => { const r = await fetch(url(n)); if (!r.ok) throw Error(n); return r.blob(); };
  const upload = (b, f) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, f, f === gl.R8 ? gl.RED : gl.RGB, gl.UNSIGNED_BYTE, b); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); b.close(); return t; };
  const bmp = (b) => createImageBitmap(b, { imageOrientation: "flipY", colorSpaceConversion: "none" }), id = (i) => String(i).padStart(2, "0");
  const free = () => { tex.forEach((t) => t.forEach((q) => gl.deleteTexture(q))); tex.clear(); busy.clear(); if (mask) gl.deleteTexture(mask); mask = null; };
  // coarse places first, so the flight can start early and only gets finer
  async function load(k) {
    if (kind === k || dead) return; kind = k; const me = ++run; free(); blobs = []; cam = null; failed = false;
    try {
      const c = JSON.parse(await (await grab(k + ".json")).text()); if (me !== run) return; cam = c; mask = upload(await bmp(await grab(k + "m.webp")), gl.R8);
      const list = []; for (const s of [4, 2, 1]) for (let i = 0; i <= N; i += s) if (s === 4 || i % (s * 2)) list.push(i);
      const one = async () => { while (list.length && me === run) { const i = list.shift(); let b; for (let n = 0; n < 3 && !b; n++) try { b = await Promise.all([grab(k + id(i) + ".avif"), grab(k + id(i) + "d.webp")]); } catch { await new Promise((r) => setTimeout(r, 400)); } if (me !== run) return; if (b) blobs[i] = b; else if (i % 4 === 0) failed = true; } }; for (let n = 0; n < 6; n++) one();
    } catch { if (me === run) failed = true; }
  }
  async function want(i) { if (tex.has(i) || busy.has(i) || !blobs[i]) return; busy.add(i); const me = run; try { const [c, d] = await Promise.all(blobs[i].map(bmp)); if (me !== run || dead) { c.close(); d.close(); return; } const g = [d.width, d.height, c.width / c.height]; const t = [upload(c, gl.RGB8), upload(d, gl.R8)]; t.g = g; tex.set(i, t); } catch { if (!gl.isContextLost()) blobs[i] = null; } busy.delete(i); }
  const near = (x, dir, has) => { for (let i = dir > 0 ? Math.floor(x) + 1 : Math.floor(x); i >= 0 && i <= N; i += dir) if (has(i)) return i; return -1; };
  function keep(T, v) { const x = clamp(T, 0, 1) * N, w = v < 0 ? [6, 3] : [3, 6], ask = []; for (let j = -w[0]; j <= w[1]; j++) { const i = Math.floor(x) + j; if (i >= 0 && i <= N) ask.push(i); } const a = near(x, -1, (i) => blobs[i]), b = near(x, 1, (i) => blobs[i]); ask.push(a, b, b >= 0 ? near(b, 1, (i) => blobs[i]) : -1); ask.sort((p, q) => Math.abs(p - x) - Math.abs(q - x)).forEach((i) => i >= 0 && busy.size < 4 && want(i)); if (tex.size > 14) for (const [i, t] of [...tex].sort((p, q) => Math.abs(q[0] - x) - Math.abs(p[0] - x)).slice(0, tex.size - 14)) { t.forEach((q) => gl.deleteTexture(q)); tex.delete(i); } }
  const camera = (T) => { const x = clamp(T, 0, 1) * 240, i = Math.min(239, Math.floor(x)), t = x - i, c = cam.cam, g = (j) => c[clamp(j, 0, 240)]; const o = c[i].map((_, k) => smooth(g(i - 1)[k], g(i)[k], g(i + 1)[k], g(i + 2)[k], t)); return o; };
  const set = (P, n, c) => gl.uniform4fv(P.u(n), c.slice(0, 12)), tan = (c, a) => [18 / c[12], 18 / c[12] / a];
  let crop = [1, 1], asp = 16 / 9;
  function petal(T, time) {
    const c = camera(T), H = cam.house, R = [c[0], c[4], c[8]], U = [c[1], c[5], c[9]], F = [-c[2], -c[6], -c[10]], O = [c[3], c[7], c[11]], a = clamp(T, 0, 1), tall = cam.tall, sway = (f, p) => Math.sin(time * f + p);
    // before us in the air: it comes down from above, then leads the way
    const d = mix(0.62, 0.40, sm(0, 0.12, a)) * (tall ? 1.25 : 1), wx = (tall ? 0.45 : 1) * (0.055 * Math.sin(a * 17 + 0.6) + 0.035 * Math.sin(a * 29) + 0.006 * sway(0.9, 1)), wy = mix(0.42, 0.01, sm(-0.02, 0.13, a)) + 0.035 * Math.sin(a * 21 + 1) + 0.006 * sway(1.2, 0), fly = [0, 1, 2].map((i) => O[i] + F[i] * d + R[i] * wx + U[i] * wy);
    const e = cam.edge, s = sm(0.80, 0.985, a), hp = [e[0] - 0.03, e[1] - 0.001, cam.top + 0.0035 + 0.07 * (1 - sm(0.86, 1, a)) ** 1.5], W = (h) => [0, 1, 2].map((i) => H[i * 4] * h[0] + H[i * 4 + 1] * h[1] + H[i * 4 + 2] * h[2] + H[i * 4 + 3]), end = W(hp), at = fly.map((v, i) => mix(v, end[i], s));
    // turning over and over, and lying still, across the edge, when it lands
    const k = (1 - sm(0.55, 0.97, a)) , r = (1 - a) , rot = mul(rz(r * 9 * k + 0.12), mul(rx(0.36 + k * (r * 23 + 0.7 + 0.15 * sway(1.1, 2))), ry(-0.06 + k * (Math.sin(a * 19) * 1.1 + 0.4)))), HR = [H[0], H[1], H[2], H[4], H[5], H[6], H[8], H[9], H[10]];
    return { at, rot: mul(HR, rot), rot0: rot, HR, W, hp, size: 0.035 * (tall ? 1.12 : 1) };
  }
  return {
    load, free: () => { dead = true; run++; free(); }, get failed() { return failed; }, get kind() { return kind; }, get size() { return blobs.filter(Boolean).length; }, get live() { return [...tex.keys()].sort((a, b) => a - b); },
    // enough to begin: the first places are on the card and the rough way ahead has arrived
    get ready() { let n = 0; for (let i = 0; i <= 24; i += 4) n += !!blobs[i]; return !!cam && n === 7 && tex.has(0) && tex.has(4); },
    ahead(T) { const x = clamp(T, 0, 1) * N; return x >= N ? tex.has(N) : near(x, 1, (i) => tex.has(i)) >= 0; },
    get first() { return !!cam && tex.has(0); }, keep,
    draw(T, w, h, time, v) {
      if (!cam) return false; const x = clamp(T, 0, 1) * N, i0 = near(x, -1, (i) => tex.has(i)), i1 = x >= N ? -1 : near(x, 1, (i) => tex.has(i)), first = i0 >= 0 ? i0 : i1; if (first < 0) return false;
      asp = tex.get(first).g[2]; const a = w / h, over = 1.025; crop = (a > asp ? [1, a / asp] : [asp / a, 1]).map((q) => q * over); const c = camera(T), milk = sm(LINE + 0.17, END - 0.05, T), u = i0 < 0 || i1 < 0 ? 0 : (x - i0) / (i1 - i0);
      gl.viewport(0, 0, w, h); gl.clearColor(0.97, 0.94, 0.92, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.useProgram(A.p); gl.bindVertexArray(empty); set(A, "kc", c); gl.uniform2f(A.u("tc"), ...tan(c, asp)); gl.uniform2f(A.u("crop"), ...crop); gl.uniform1i(A.u("col"), 0); gl.uniform1i(A.u("dep"), 1); gl.uniform1f(A.u("milk"), milk);
      const plate = (i, al, edge) => { const t = tex.get(i), k = cam.cam[i * 4]; gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, t[1]); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t[0]); set(A, "ka", k); gl.uniform2f(A.u("ta"), ...tan(k, asp)); const g = [t.g[0] >> 1, t.g[1] >> 1]; gl.uniform2i(A.u("grid"), ...g); gl.uniform1f(A.u("a"), al); gl.uniform1f(A.u("pass"), edge); gl.drawArraysInstanced(gl.TRIANGLES, 0, g[0] * g[1] * 6, 3); };
      const two = u > 0; gl.uniform1i(A.u("still"), Math.abs(x - first) < 1e-4 ? 1 : 0); gl.disable(gl.BLEND); plate(first, 1, 0);
      if (two) { gl.enable(gl.BLEND); gl.colorMask(true, true, true, false); gl.clear(gl.DEPTH_BUFFER_BIT); gl.blendFunc(gl.ONE_MINUS_DST_ALPHA, gl.DST_ALPHA); plate(i1, 1, 1); gl.clear(gl.DEPTH_BUFFER_BIT); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); plate(i1, sm(0, 1, u), 2); gl.colorMask(true, true, true, true); }
      gl.colorMask(false, false, false, true); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.colorMask(true, true, true, true); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      // the petal
      gl.disable(gl.DEPTH_TEST); const p = petal(T, time); gl.useProgram(B.p); gl.bindVertexArray(vao); set(B, "kc", c); gl.uniform2f(B.u("tc"), ...tan(c, asp)); gl.uniform2f(B.u("crop"), ...crop); gl.uniform2f(B.u("res"), w, h); gl.uniform3f(B.u("sun"), -0.6095, 0.6882, 0.3933); gl.uniform1f(B.u("inside"), sm(0.6, 0.8, T)); gl.uniform1f(B.u("milk"), milk); gl.uniform1f(B.u("fade"), sm(0.004, 0.03, T)); gl.uniform1i(B.u("blade"), 0); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, mask); gl.uniform1f(B.u("cutv"), 0.5); gl.uniform1f(B.u("size"), p.size);
      const go = (at, m, part, hide) => { gl.uniform3f(B.u("at"), ...at); gl.uniformMatrix3fv(B.u("rot"), true, m); gl.uniform1f(B.u("part"), part); gl.uniform1f(B.u("hide"), hide); gl.drawElements(gl.TRIANGLES, G.I.length, gl.UNSIGNED_SHORT, 0); };
      // others in the air around us, falling for real
      const out = 1 - sm(0.50, 0.62, T); if (out > 0) { const O = [c[3], c[7], c[11]], wrap = (q, m) => ((q % m) + m) % m, B3 = [9, 9, 4.6]; for (const q of AIR) { const f = [q.x + time * 0.16 * q.w, q.y + time * 0.05, q.z - time * 0.26 * q.w], w = f.map((n, i) => O[i] + wrap(n - O[i] + (i === 1 ? 0 : B3[i] / 2), B3[i]) - (i === 1 ? 0 : B3[i] / 2) + (i === 1 ? 0.9 : 0)); const dy = w[1] - O[1], dz = Math.abs(w[2] - O[2]) / 2.3, dx = Math.abs(w[0] - O[0]) / 4.5; w[0] += Math.sin(time * q.w * 1.3 + q.a) * 0.12; gl.uniform1f(B.u("fade"), out * (1 - sm(7.5, 9.6, dy)) * (1 - sm(0.8, 1, dz)) * (1 - sm(0.85, 1, dx)) * sm(0.9, 1.4, dy)); gl.uniform1f(B.u("size"), 0.03); go(w, mul(rz(q.a), mul(rx(time * q.w * 1.7 + q.a * 3), ry(q.a * 2 + time * q.w))), 0, 0); } gl.uniform1f(B.u("size"), p.size); gl.uniform1f(B.u("fade"), sm(0.004, 0.03, T)); }
      if (T < CUT) go(p.at, p.rot, 0, 0);
      else for (const s of [1, -1]) {   // it does not know it was cut: a breath, and then each half slides down its own side
        const f = clamp((T - CUT) / 0.30, 0, 1), q = f * f, low = cam.bench - cam.top + 0.004, y = -s * (0.0015 + 0.004 * sm(0, 0.15, f) + 0.045 * q), z = Math.max(low, low * 1.02 * q * (1.35 - 0.35 * f)), tilt = s * (0.95 * sm(0, 0.55, f) - 0.93 * sm(0.72, 1, f)), at = p.W([p.hp[0] + s * 0.012 * q, p.hp[1] + y, p.hp[2] + z]);
        go(at, mul(p.HR, mul(rz(s * 0.5 * q), mul(rx(tilt), p.rot0))), s, s < 0 ? 1 : 0);
      }
      gl.disable(gl.BLEND); gl.bindVertexArray(null); return true;
    },
  };
}
