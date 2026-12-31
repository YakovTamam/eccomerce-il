// The bean (nine roasts, three lights, one depth), the grinding (every grain takes its colour from the bean) and the cup (48 pictures)
const HEAD = `#version 300 es
precision highp float; precision highp sampler2DArray;
uniform sampler2DArray T; uniform sampler2D Z; uniform float r,tau; uniform vec2 tilt; uniform vec4 box;
float h1(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+1.),f.x),f.y); }
float fb(vec2 p){ return vn(p)*.5+vn(p*2.03+7.)*.25+vn(p*4.1+3.)*.125+vn(p*8.3)*.0625; }
float when(vec2 u){ return (1.-u.y)*1.15+(fb(u*9.)-.47)*.42; }
float sw(float v){ return 1.+.135*smoothstep(.3,.85,v)+.018*v; } // the bean swells as it cracks; every roast is drawn at the size of this moment
vec4 lay(vec2 u,float l){ u=.5+(u-.5)*sw(l/8.)/sw(r); vec4 f=textureLod(T,vec3(u,l*3.+2.),0.); vec3 a=textureLod(T,vec3(u,l*3.),0.).rgb,b=textureLod(T,vec3(u,l*3.+1.),0.).rgb; return vec4(a*a*(1.-.45*tilt.x-.25*tilt.y)+b*b*(1.+.9*tilt.x)+f.rgb*f.rgb,f.a); }
vec4 bean(vec2 u){ float x=r*8.,i=min(floor(x),7.); vec4 a=lay(u,i),b=lay(u,i+1.); float t=x-i; float al=mix(a.a,b.a,t); return vec4((a.rgb*a.a*(1.-t)+b.rgb*b.a*t)/max(al,1e-3)*4.,al); }
vec3 tone(vec3 x){ x*=1.02; x=clamp(x*(2.51*x+.03)/(x*(2.43*x+.59)+.14),0.,1.); return mix(x*12.92,1.055*pow(max(x,1e-5),vec3(1./2.4))-.055,step(.0031308,x)); }
`;
const VS = `out vec2 u; void main(){ vec2 p=vec2(gl_VertexID&1,gl_VertexID>>1); u=p; gl_Position=vec4(mix(box.xy,box.zw,p),0,1); }`;
const BEAN = `in vec2 u; out vec4 o; void main(){ vec2 q=vec2(u.x,1.-u.y),s=q; for(int i=0;i<6;i++) s=q-tilt*(texture(Z,s).r-.42)*vec2(.085,.10); if(min(s.x,s.y)<0.||max(s.x,s.y)>1.) discard; vec4 c=bean(s); float w=when(vec2(s.x,1.-s.y)); if(tau>0.) c.a*=smoothstep(tau-.006,tau+.006,w); vec3 k=tone(c.rgb); o=vec4(k*c.a,c.a); }`;
// a grain: waits until the front reaches it, breaks off, falls towards the middle
const GV = `uniform float n,px,asp; out vec3 k; flat out float sd; void main(){ float i=float(gl_VertexID); vec2 a=vec2(fract(i*.7548776662),fract(i*.5698402910)); float s1=h1(vec2(i*.013,1.7)),s2=h1(vec2(i*.017,9.1)),s3=h1(vec2(i*.011,4.3)); vec4 c=bean(vec2(a.x,1.-a.y)); float w=when(a)+s1*.10; float g=tau-w; vec2 p=mix(box.xy,box.zw,a);
 if(c.a<.6||g<0.||tau<=0.){ gl_Position=vec4(9,9,9,1); gl_PointSize=1.; k=vec3(0); sd=0.; return; }
 float t=g*1.25; vec2 v=vec2((s2-.5)*.55-p.x*.75,(s3-.35)*.42); p+=v*t*vec2(1.,1.)+vec2(sin(t*6.+s1*30.)*.012,0.); p.y-=2.6*t*t*(.85+.3*s3); sd=i; k=tone(min(c.rgb*1.1+vec3(.02,.01,.004),vec3(.40,.235,.12))*(.6+1.*s2)+vec3(.02,.009,.003)); gl_Position=vec4(p,0,1); gl_PointSize=px*(1.6+4.6*s1*s1*s1+1.6*s2); }`;
const GF = `in vec3 k; flat in float sd; out vec4 o; void main(){ vec2 p=gl_PointCoord*2.-1.; float a=atan(p.y,p.x),q=.74+.16*sin(a*3.+sd)+.10*sin(a*5.+sd*1.7); float d=length(p); if(d>q) discard; float l=.78-.42*p.y-.25*p.x; o=vec4(k*l,1); }`;
const CUP = `uniform sampler2D A,B; uniform float m,warm; in vec2 u; out vec4 o; void main(){ vec2 q=vec2(u.x,1.-u.y); vec4 a=texture(A,q),b=texture(B,q); a.rgb*=a.a; b.rgb*=b.a; vec4 c=mix(a,b,m); c.rgb*=mix(vec3(1),vec3(1.10,1.02,.94),warm); o=c; }`;
const SMOKE = `uniform float t,amt,asp; uniform vec2 src; in vec2 u; out vec4 o; void main(){ vec2 p=(u*2.-1.)*vec2(asp,1.)-src; float y=p.y; if(y<-.1||amt<.004){ o=vec4(0); return; } float sway=(fb(vec2(y*1.3-t*.35,3.))-.47)*.9*smoothstep(0.,.9,y); float x=p.x-sway; vec2 q=vec2(x*3.2,y*1.5-t*.42); q+=vec2(fb(q*1.3+t*.1),fb(q*1.3+9.))*1.5-.7; float f=fb(q*1.6); float rid=1.-abs(f*2.-.94)*3.4; float w=.20+.34*y; float d=smoothstep(.0,1.1,rid)*exp(-x*x/(w*w))*smoothstep(-.06,.22,y)*(1.-smoothstep(.55,1.35,y)); d=clamp(d*amt,0.,1.)*.42; o=vec4(vec3(1.,.97,.93)*d,d); }`;
export function scene(cv, src) {
  const g = cv.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: true }); if (!g) return null;
  const sh = (t, s) => { const x = g.createShader(t); g.shaderSource(x, HEAD + s); g.compileShader(x); if (!g.getShaderParameter(x, g.COMPILE_STATUS)) throw Error(g.getShaderInfoLog(x)); return x; };
  const prog = (v, f) => { const p = g.createProgram(); g.attachShader(p, sh(g.VERTEX_SHADER, v)); g.attachShader(p, sh(g.FRAGMENT_SHADER, f)); g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) throw Error(g.getProgramInfoLog(p)); const L = {}; return { p, u: (n) => (n in L ? L[n] : (L[n] = g.getUniformLocation(p, n))) }; };
  const P = { bean: prog(VS, BEAN), grain: prog(GV, GF), cup: prog(VS, CUP), smoke: prog(VS, SMOKE) }; g.bindVertexArray(g.createVertexArray());
  const small = Math.min(innerWidth, innerHeight) < 600, W = small ? 780 : 1040, H = small ? 645 : 860, LV = ["key", "rim", "fill"];
  const tex = (kind, unit) => { const t = g.createTexture(); g.activeTexture(g.TEXTURE0 + unit); g.bindTexture(kind, t); for (const [a, b] of [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(kind, a, b); return t; };
  tex(g.TEXTURE_2D_ARRAY, 0); g.texStorage3D(g.TEXTURE_2D_ARRAY, 1, g.RGBA8, W, H, 27); tex(g.TEXTURE_2D, 1); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, 1, 1, 0, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array([107, 107, 107, 255])); tex(g.TEXTURE_2D, 2); tex(g.TEXTURE_2D, 3); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  const pic = async (n, w, h) => { const b = await (await fetch(src(n))).blob(); return createImageBitmap(b, { premultiplyAlpha: "none", colorSpaceConversion: "none", ...(w ? { resizeWidth: w, resizeHeight: h, resizeQuality: "high" } : {}) }); };
  const have = new Set(), api = { ready: false, cups: [], n: 0 };
  const level = async (i) => { await Promise.all(LV.map(async (k, j) => { const b = await pic(`${i}${k}.avif`, W, H); g.activeTexture(g.TEXTURE0); g.texSubImage3D(g.TEXTURE_2D_ARRAY, 0, 0, 0, i * 3 + j, W, H, 1, g.RGBA, g.UNSIGNED_BYTE, b); b.close(); })); have.add(i); };
  (async () => { await Promise.all([level(0), level(1), pic("z.webp").then((b) => { g.activeTexture(g.TEXTURE1); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, b); })]); api.ready = true; for (const i of [2, 3, 4, 5, 6, 7, 8]) await level(i);
    for (let i = 0; i < 48; i += 6) await Promise.all([0, 1, 2, 3, 4, 5].map(async (k) => { api.cups[i + k] = await pic(`c${String(i + k).padStart(2, "0")}.avif`, small ? 648 : 864, small ? 810 : 1080); api.n++; })); api.full = true; window.__ready = true; })().catch((e) => { console.warn(e.message); document.body.classList.add("nogl"); });
  const up = [-1, -1], cup = (u, i) => { if (up[u] === i || !api.cups[i]) return; g.activeTexture(g.TEXTURE2 + u); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, api.cups[i]); up[u] = i; };
  const ss = (a, b, x) => ((x = Math.min(1, Math.max(0, (x - a) / (b - a)))), x * x * (3 - 2 * x)); let r = 0;
  api.draw = (s, now, calm) => {
    const d = Math.min(devicePixelRatio || 1, 2), w = Math.round(innerWidth * d), h = Math.round(innerHeight * d); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } g.viewport(0, 0, w, h); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); if (!api.ready) return;
    let top = 1; while (have.has(top + 1)) top++; r = Math.min(s.r, top / 8); const asp = w / h, tall = asp < 0.8;
    // the bean stands a little above the middle; its picture is 1040x860 out of a 1440x1080 stage
    const bh = tall ? Math.min(1.02, (asp * 1.62 * 860) / 1040) : 1.58, bw = ((bh * 1040) / 860 / asp) * 0.5 * 2, bob = calm ? 0 : Math.sin(now * 1.1) * 0.012, j = s.jolt * Math.sin(now * 70) * 0.012, cy = (tall ? 0.24 : 0.15) + bob, box = [-bw / 2 + j, cy - bh / 2, bw / 2 + j, cy + bh / 2];
    const go = s.mode !== "roast", t = s.t, tau = go ? Math.max(0.0001, (calm ? 9 : t - 0.15) * 0.95) : 0, tl = calm ? [0, 0] : [s.tx * 0.9 + Math.sin(now * 0.7) * 0.10, s.ty * 0.6]; g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA);
    const pick = (q, b) => { g.useProgram(q.p); g.uniform1i(q.u("T"), 0); g.uniform1i(q.u("Z"), 1); g.uniform1f(q.u("r"), r); g.uniform1f(q.u("tau"), tau); g.uniform2fv(q.u("tilt"), go ? tl.map((v) => v * (1 - ss(0, 0.15, t))) : tl); g.uniform4fv(q.u("box"), b); };
    const smoke = (x, y, a) => { if (calm || a < 0.01) return; pick(P.smoke, [-1, -1, 1, 1]); g.uniform1f(P.smoke.u("t"), now); g.uniform1f(P.smoke.u("asp"), asp); g.uniform2f(P.smoke.u("src"), x, y); g.uniform1f(P.smoke.u("amt"), a); g.drawArrays(g.TRIANGLE_STRIP, 0, 4); };
    if (tau < 1.75) { pick(P.bean, box); g.drawArrays(g.TRIANGLE_STRIP, 0, 4); }
    if (tau > 0 && tau < 2.9) { pick(P.grain, box); g.uniform1f(P.grain.u("px"), (d * innerHeight) / 720); g.drawArrays(g.POINTS, 0, small ? 60000 : 130000); }
    if (!go) smoke(0.05, cy + bh * 0.12, ss(0.38, 0.95, r) * s.heat);
    if (go && (calm || t > 1.6)) {
      if (!api.n) return;
      const q = calm ? 47 : Math.min(47, Math.max(0, (t - 2.5) * 14)), a = Math.floor(q), rise = calm ? 1 : 1 - (1 - ss(1.6, 2.7, t)) ** 2, ch = tall ? Math.min(1.3, asp * 2.6) : 1.52, cw = (ch * 864) / 1080 / asp, y = 1.01 - ch / 2 - (1 - rise) * 2.1; let i = a; while (i > 0 && !api.cups[i]) i--; if (!api.cups[i]) return; const n = Math.min(47, i + 1), b = api.cups[n] ? n : i; cup(i % 2, i); cup((i + 1) % 2, b === i ? i : b);
      pick(P.cup, [-cw / 2, y - ch / 2, cw / 2, y + ch / 2]); g.uniform1i(P.cup.u("A"), 2 + (i % 2)); g.uniform1i(P.cup.u("B"), 2 + ((i + 1) % 2)); g.uniform1f(P.cup.u("m"), i === a ? q - a : 0); g.uniform1f(P.cup.u("warm"), 1 - ss(0.3, 0.8, r)); g.drawArrays(g.TRIANGLE_STRIP, 0, 4); smoke(0, y + ch * 0.2, 0.75 * ss(4.2, 6, t));
    }
  };
  return api;
}
