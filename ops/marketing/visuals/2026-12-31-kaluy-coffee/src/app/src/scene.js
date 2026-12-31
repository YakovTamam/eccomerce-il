// Everything that is drawn: the bean (nine roasts, three lights, one depth), the grains that take their colour from it, the portafilter (124 pictures),
// the glass of the chosen drink (20 pictures of coffee, 24 of what joins it), the jug, the sugar and the bag. All pictures were rendered here.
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
const GV = `uniform float px; uniform vec4 land; out vec3 k; flat out float sd; void main(){ float i=float(gl_VertexID); vec2 a=vec2(fract(i*.7548776662),fract(i*.5698402910)); float s1=h1(vec2(i*.013,1.7)),s2=h1(vec2(i*.017,9.1)),s3=h1(vec2(i*.011,4.3)); vec4 c=bean(vec2(a.x,1.-a.y)); float w=when(a)+s1*.10; float g=tau-w; vec2 p=mix(box.xy,box.zw,a);
 if(c.a<.6||g<0.||tau<=0.){ gl_Position=vec4(9,9,9,1); gl_PointSize=1.; k=vec3(0); sd=0.; return; }
 float t=g*1.25; vec2 v=vec2((s2-.5)*.55-p.x*.75,(s3-.35)*.42); p+=v*t*vec2(1.,1.)+vec2(sin(t*6.+s1*30.)*.012,0.); p.y-=2.6*t*t*(.85+.3*s3); float y0=mix(box.y,box.w,a.y),yl=land.y+(s3-.6)*land.w; p.x=mix(p.x,land.x+(s2*2.-1.)*land.z,smoothstep(0.,1.,clamp((y0-p.y)/max(y0-yl,.05),0.,1.))); if(p.y<yl){ gl_Position=vec4(9,9,9,1); gl_PointSize=1.; k=vec3(0); sd=0.; return; } sd=i; k=tone(min(c.rgb*1.1+vec3(.02,.01,.004),vec3(.40,.235,.12))*(.6+1.*s2)+vec3(.02,.009,.003)); gl_Position=vec4(p,0,1); gl_PointSize=px*(1.6+4.6*s1*s1*s1+1.6*s2); }`;
const GF = `in vec3 k; flat in float sd; out vec4 o; void main(){ vec2 p=gl_PointCoord*2.-1.; float a=atan(p.y,p.x),q=.74+.16*sin(a*3.+sd)+.10*sin(a*5.+sd*1.7); float d=length(p); if(d>q) discard; float l=.78-.42*p.y-.25*p.x; o=vec4(k*l,1); }`;
const CUP = `uniform sampler2D A,B; uniform float m,cut; uniform vec3 milk; in vec2 u; out vec4 o; void main(){ vec2 q=vec2(u.x,1.-u.y); vec4 a=texture(A,q),b=texture(B,q); a.rgb*=a.a; b.rgb*=b.a; vec4 c=mix(a,b,m); vec3 p=c.rgb/max(c.a,.01); float hi=max(p.r,max(p.g,p.b)),lo=min(p.r,min(p.g,p.b)); c.rgb*=mix(vec3(1),milk,smoothstep(.45,.85,hi)*smoothstep(.45,.15,hi-lo)); o=c*(1.-smoothstep(cut-.004,cut+.004,u.y)); }`;
// one still picture that can turn about a point: the jug about its lip, the teaspoon about its tip. Below `low` it is under the coffee
const SV = `uniform vec2 at,piv,size; uniform vec4 cell; uniform float ang,asp; out vec2 u; out float y; void main(){ vec2 p=vec2(gl_VertexID&1,gl_VertexID>>1),d=(p-piv)*size; d=vec2(d.x*cos(ang)-d.y*sin(ang),d.x*sin(ang)+d.y*cos(ang)); u=mix(cell.xy,cell.zw,p); y=at.y+d.y; gl_Position=vec4(at.x+d.x/asp,y,0,1); }`;
const SF = `uniform sampler2D A; uniform float low,al; in vec2 u; in float y; out vec4 o; void main(){ vec4 c=texture(A,vec2(u.x,1.-u.y)); c.rgb*=c.a; o=c*al*smoothstep(low-.004,low+.004,y); }`;
// sugar: grains that leave the tip of the spoon one after another and fall to the coffee
const SUG = `uniform vec3 at,tm; uniform vec2 k; flat out float l; void main(){ float i=float(gl_VertexID),s1=h1(vec2(i*.013,2.7)),s2=h1(vec2(i*.017,8.1)),s3=h1(vec2(i*.011,5.3)),t=tm.x-s1*tm.y; vec2 p=at.xy+vec2(((s2-.5)*.17*k.y-(.10+.22*s3)*t)/tm.z,(s3-.5)*.02-.25*t-3.6*t*t); l=.80+.2*s2; bool no=t<0.||p.y<at.z+(s2-.5)*.03; gl_Position=no?vec4(9,9,9,1):vec4(p,0,1); gl_PointSize=k.x*(1.1+1.3*s3); }`;
const SUF = `flat in float l; out vec4 o; void main(){ o=vec4(vec3(1.,.985,.955)*l,1); }`;
const BAG = `uniform sampler2D A,B; in vec2 u; out vec4 o; void main(){ vec2 q=vec2(u.x,1.-u.y); vec4 a=texture(A,q); float l=dot(a.rgb,vec3(.33)); vec4 p=texture(B,q+vec2(0.,(l-.75)*.02)); vec3 c=min(a.rgb*1.16,1.)*mix(vec3(1.,.955,.87),p.rgb/max(p.a,.01),p.a); o=vec4(c*a.a,a.a); }`;
const SMOKE = `uniform float t,amt,asp; uniform vec2 src; in vec2 u; out vec4 o; void main(){ vec2 p=(u*2.-1.)*vec2(asp,1.)-src; float y=p.y; if(y<-.1||amt<.004){ o=vec4(0); return; } float sway=(fb(vec2(y*1.3-t*.35,3.))-.47)*.9*smoothstep(0.,.9,y); float x=p.x-sway; vec2 q=vec2(x*3.2,y*1.5-t*.42); q+=vec2(fb(q*1.3+t*.1),fb(q*1.3+9.))*1.5-.7; float f=fb(q*1.6); float rid=1.-abs(f*2.-.94)*3.4; float w=.20+.34*y; float d=smoothstep(.0,1.1,rid)*exp(-x*x/(w*w))*smoothstep(-.06,.22,y)*(1.-smoothstep(.55,1.35,y)); d=clamp(d*amt,0.,1.)*.42; o=vec4(vec3(1.,.97,.93)*d,d); }`;
export const STEPS = ["menu", "roast", "grind", "tamp", "brew", "water", "milk", "foam", "sugar", "sum"];
// pictures 44..53 (of the 54) are the same cup with more and more foam, three to a step: none, a little, as usual, a lot. Picture 50 is picture 43
// glass: height, floor of the coffee ; fill: how much of the glass is coffee, and how much in the end ; n = pictures. macchiato and americano start with another drink's coffee
const S = [2.55, 0.42], M = [3.15, 0.42], L = [4.7, 0.46];
export const GLASS = { espresso: [S, 0.3, 0.3, 20], double: [S, 0.56, 0.56, 20], americano: [M, 0.24, 0.86, 44], macchiato: [S, 0.3, 0.47, 54], cortado: [S, 0.44, 0.9, 54], flat: [M, 0.3, 0.88, 54], cappuccino: [M, 0.24, 0.95, 54], latte: [L, 0.2, 0.93, 54], mocha: [M, 0.32, 0.92, 54], iceamericano: [L, 0.26, 0.86, 44], icelatte: [L, 0.24, 0.86, 44], affogato: [[3, 1.12], 0.34, 0.34, 20] };
const TWIN = { macchiato: "espresso", americano: "cappuccino" };
export function scene(cv, src) {
  const g = cv.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: true }); if (!g) return null;
  const sh = (t, s) => { const x = g.createShader(t); g.shaderSource(x, HEAD + s); g.compileShader(x); if (!g.getShaderParameter(x, g.COMPILE_STATUS)) throw Error(g.getShaderInfoLog(x)); return x; };
  const prog = (v, f) => { const p = g.createProgram(); g.attachShader(p, sh(g.VERTEX_SHADER, v)); g.attachShader(p, sh(g.FRAGMENT_SHADER, f)); g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) throw Error(g.getProgramInfoLog(p)); const L = {}; return { p, u: (n) => (n in L ? L[n] : (L[n] = g.getUniformLocation(p, n))) }; };
  const P = { bean: prog(VS, BEAN), grain: prog(GV, GF), cup: prog(VS, CUP), bag: prog(VS, BAG), one: prog(SV, SF), smoke: prog(VS, SMOKE), sugar: prog(SUG, SUF) }; g.useProgram(P.one.p); g.uniform1f(P.one.u("al"), 1); g.bindVertexArray(g.createVertexArray());
  const small = Math.min(innerWidth, innerHeight) < 600, W = small ? 780 : 1040, H = small ? 645 : 860, LV = ["key", "rim", "fill"];
  const tex = (kind, unit) => { const t = g.createTexture(); g.activeTexture(g.TEXTURE0 + unit); g.bindTexture(kind, t); for (const [a, b] of [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(kind, a, b); return t; };
  tex(g.TEXTURE_2D_ARRAY, 0); g.texStorage3D(g.TEXTURE_2D_ARRAY, 1, g.RGBA8, W, H, 27); tex(g.TEXTURE_2D, 1); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, 1, 1, 0, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array([107, 107, 107, 255])); for (const i of [2, 3, 4, 5, 6, 7, 8, 9]) tex(g.TEXTURE_2D, i); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  const pic = async (n, w, h) => { const b = await (await fetch(src(n))).blob(); return createImageBitmap(b, { premultiplyAlpha: "none", colorSpaceConversion: "none", ...(w ? { resizeWidth: w, resizeHeight: h, resizeQuality: "high" } : {}) }); };
  const have = new Set(), api = { ready: false };
  // a film of pictures: all files are fetched, only the few around the present moment stay decoded
  const film = (name, n, w, h, unit) => {
    const file = [], pics = new Map(), up = [-1, -1];
    const want = (i) => { if (i < 0 || i >= n || pics.has(i) || !file[i]) return; pics.set(i, null); createImageBitmap(file[i], { premultiplyAlpha: "none", colorSpaceConversion: "none", resizeWidth: w, resizeHeight: h, resizeQuality: "high" }).then((b) => pics.set(i, b), () => pics.delete(i)); };
    const put = (u, i) => { if (up[u] === i) return; g.activeTexture(g.TEXTURE0 + unit + u); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, pics.get(i)); up[u] = i; };
    return {
      load: async () => { for (let i = 0; i < n; i += 8) await Promise.all([...Array(Math.min(8, n - i)).keys()].map(async (k) => { file[i + k] = await (await fetch(src(name(i + k)))).blob(); })); },
      near(i) { const all = window.__all; for (let k = all ? 0 : i - 1; k <= (all ? n : i + 9); k++) want(k); if (!all) for (const [k, b] of pics) if (b && (k < i - 3 || k > i + 12)) { b.close(); pics.delete(k); } },
      drop() { for (const [k, b] of pics) if (b) { b.close(); pics.delete(k); } up[0] = up[1] = -1; },
      full: () => [...Array(n).keys()].every((i) => pics.get(i)),
      // q = moment (with a fraction), to = the picture it melts into; returns the two texture units and the mix
      at(q, to) { let i = Math.floor(q); const a = i; while (i > 0 && !pics.get(i)) i--; if (!pics.get(i)) { if (up[0] < 0) return null; return [unit, unit, 0]; } const n1 = to ?? Math.min(n - 1, i + 1), b = pics.get(n1) ? n1 : i, s = i % 2; put(s, i); if (b === i) return [unit + s, unit + s, 0]; put(1 - s, b); return [unit + s, unit + 1 - s, i === a ? q - a : 0]; },
    };
  };
  const two = (i, k) => String(i).padStart(k, "0"), press = film((i) => `p${two(i, 3)}.avif`, 124, small ? 780 : 1040, small ? 660 : 880, 4), films = new Map(); let drink = null;
  api.drink = (n) => { if (!films.has(n)) { const f = film((i) => `d_${i < 20 ? TWIN[n] || n : n}_${two(i, 2)}.avif`, GLASS[n][3], 648, 810, 2); films.set(n, f); f.done = f.load().catch((e) => console.warn(e.message)); } if (drink !== films.get(n)) { drink?.drop(); drink = films.get(n); } return drink.done; };
  // the label carries the roast that was made: its name, its heat, its colour
  api.print = (name, deg, col) => {
    const c = document.createElement("canvas"); c.width = 900; c.height = 1200; const x = c.getContext("2d"), ink = "#1f120b"; x.textAlign = "center"; x.direction = "rtl"; x.fillStyle = ink; x.font = "400 150px 'Suez One'"; x.fillText("קלוי", 450, 440); x.fillStyle = col; x.fillRect(0, 520, 900, 330); x.fillStyle = "#fff3e0"; x.direction = "ltr"; x.font = "400 210px 'Suez One'"; x.fillText(deg + "°", 470, 755); x.direction = "rtl"; x.fillStyle = ink; x.font = "600 50px Assistant"; x.fillText(name, 450, 925); x.font = "400 38px Assistant"; x.fillText("250 גרם פולים", 450, 978);
    g.activeTexture(g.TEXTURE7); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, c); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  };
  const level = async (i) => { await Promise.all(LV.map(async (k, j) => { const b = await pic(`${i}${k}.avif`, W, H); g.activeTexture(g.TEXTURE0); g.texSubImage3D(g.TEXTURE_2D_ARRAY, 0, 0, 0, i * 3 + j, W, H, 1, g.RGBA, g.UNSIGNED_BYTE, b); b.close(); })); have.add(i); };
  (async () => { await Promise.all([level(0), level(1), pic("z.webp").then((b) => { g.activeTexture(g.TEXTURE1); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, b); })]); api.ready = true; for (const i of [2, 3, 4, 5, 6, 7, 8]) await level(i);
    const still = async (n, u, w, h) => { const b = await pic(n, w, h); g.activeTexture(g.TEXTURE0 + u); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, b); };
    await Promise.all([press.load(), still("bag.avif", 6, 900, 1200), still("jug.avif", 8, 1000, 800), still("spoon.avif", 9, 1200, 1440), window.__all && api.drink(window.__all)]); if (window.__all) while (!press.full() || !drink.full()) { press.near(0); drink.near(0); await new Promise((k) => setTimeout(k, 50)); } window.__ready = true; })().catch((e) => { console.warn(e.message); if (!api.ready) document.body.classList.add("nogl"); window.__ready = true; });
  const ss = (a, b, x) => ((x = Math.min(1, Math.max(0, (x - a) / (b - a)))), x * x * (3 - 2 * x)); let r = 0;
  api.draw = (s, now, calm) => {
    const d = Math.min(devicePixelRatio || 1, 2), w = Math.round(innerWidth * d), h = Math.round(innerHeight * d); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } g.viewport(0, 0, w, h); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); if (!api.ready) return;
    let top = 1; while (have.has(top + 1)) top++; r = Math.min(s.r, top / 8); const asp = w / h, tall = asp < 0.8;
    // t = seconds since each step began: 0 before it, 99 after it
    const now_ = STEPS.indexOf(s.mode), at = (m) => { const a = STEPS.indexOf(m); return a > now_ ? 0 : a < now_ ? 99 : calm ? 99 : Math.max(0.0001, s.t); }, tr = at("roast"), tg = at("grind"), tt = at("tamp"), tb = at("brew"), ts = at("sum"), lerp = (a, b, k) => a + (b - a) * k, out = (a, b, x) => 1 - (1 - Math.min(1, Math.max(0, (x - a) / (b - a)))) ** 3; if (!tr) return;
    // the bean stands a little above the middle; its picture is 1040x860 out of a 1440x1080 stage. It moves up to make room for the portafilter
    const mv = ss(0, 0.9, tg), bh = (tall ? Math.min(1.02, (asp * 1.62 * 860) / 1040) : 1.42) * (1 - (tall ? 0.12 : 0.22) * mv), bw = (bh * 1040) / 860 / asp, bob = calm ? 0 : Math.sin(now * 1.1) * 0.012, j = s.jolt * Math.sin(now * 70) * 0.012, cy = lerp(tall ? Math.max(0.3, s.floor + 0.42) : 0.2, tall ? 0.54 : 0.45, mv) + bob - (1 - out(0, 0.8, tr)) * 1.9, box = [-bw / 2 + j, cy - bh / 2, bw / 2 + j, cy + bh / 2];
    const go = tg > 0, tau = go ? Math.max(0.0001, (tg - 0.4) * 0.92) : 0, tl = calm ? [0, 0] : [s.tx * 0.9 + Math.sin(now * 0.7) * 0.10, s.ty * 0.6], t = tg; g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA);
    // the portafilter: k = size of its radius, (0, my) = the middle of its mouth. When the glass is full it leaves upwards
    const up = ss(0.1, 1.1, tb), gone = ss(3.15, 3.85, tb), k = lerp(tall ? Math.min(0.27, asp * 0.62) : 0.42, tall ? Math.min(0.26, asp * 0.6) : 0.36, up), top2 = tall ? 0.74 : 0.66, my = lerp(tall ? Math.max(-0.02, s.floor + 0.36) : Math.max(-0.17, s.floor + 0.47), top2, up) - (1 - out(0.05, 0.95, tg)) * 1.5 + gone * 1.5;
    const pick = (q, b) => { g.useProgram(q.p); g.uniform1i(q.u("T"), 0); g.uniform1i(q.u("Z"), 1); g.uniform1f(q.u("r"), r); g.uniform1f(q.u("tau"), tau); g.uniform2fv(q.u("tilt"), go ? tl.map((v) => v * (1 - ss(0, 0.15, t))) : tl); g.uniform4fv(q.u("box"), b); };
    const smoke = (x, y, a) => { if (calm || a < 0.01) return; pick(P.smoke, [-1, -1, 1, 1]); g.uniform1f(P.smoke.u("t"), now); g.uniform1f(P.smoke.u("asp"), asp); g.uniform2f(P.smoke.u("src"), x, y); g.uniform1f(P.smoke.u("amt"), a); g.drawArrays(g.TRIANGLE_STRIP, 0, 4); };
    const show = (q, b, set) => { pick(q, b); set(); g.drawArrays(g.TRIANGLE_STRIP, 0, 4); }, film2 = (f, q, to, b, milk = [1, 1, 1], cut = 9) => { const m = f.at(q, to); if (m) show(P.cup, b, () => { g.uniform1i(P.cup.u("A"), m[0]); g.uniform1i(P.cup.u("B"), m[1]); g.uniform1f(P.cup.u("m"), m[2]); g.uniform3fv(P.cup.u("milk"), milk); g.uniform1f(P.cup.u("cut"), cut); }); };
    // which picture of the portafilter: filling, pressing, locking, coffee gathering, then a loop, then dry again
    let q = 0, to; if (tb > 0) { q = 84 + Math.min(23, tb * 27); if (tb > 1.1) { q = 108 + (tb - 1.1) * 14; if (q > 115) { q = 116 + ((q - 116 + 8) % 8); if (q >= 123) to = 116; } } if (tb > 2.95) { q = 107; to = 107; } } else if (tt > 0) q = Math.min(83, 24 + tt * 32); else q = 23 * Math.min(1, Math.max(0, (tg - 0.95) / 1.7));
    press.near(gone < 1 ? Math.floor(q) : 0); // also while roasting, so the first pictures are ready in time
    const pf = () => { if (tg > 0 && gone < 1) film2(press, q, to, [(-0.75 * 5.2 * k) / asp, my - 0.341 * 4.4 * k, (0.25 * 5.2 * k) / asp, my + 0.659 * 4.4 * k]); };
    if (!drink) return;
    // the glass: v = size of one unit. It stands on the floor under the portafilter, then alone and larger, then beside the bag
    const [[H, z0], , f, n] = GLASS[s.drink], add = s.pour, froth = n === 54 && add > 2.6, c = froth ? 44 + s.fo * 3 : n > 20 && add > 0 ? 20 + Math.min(23, Math.max(0, (add - 0.55) * 13)) : Math.min(19, Math.max(0, (tb - 1.45) * 12.5)); drink.near(froth ? 44 : Math.floor(c));
    if (tb > 0.35) {
      const F = s.floor, room = top2 - 0.62 * k - 0.07 - F, solo = Math.min(tall ? asp * 0.62 : 0.36, ((tall ? 0.36 : 0.40) - F) / H), aside = ss(0.05, 0.95, ts), v = lerp(lerp(Math.min(0.36, tall ? asp * 0.62 : 9, room / H), solo, gone), Math.min(solo * 0.8, 0.95 / H), aside), x = lerp(0, tall ? -0.5 : -0.43, aside), foot = F - (1 - out(0.35, 1.25, tb)) * 1.6, ch = 1.56 * H * v, cw = (ch * 0.8) / asp, y0 = foot - 0.10 * H * v, lip = foot + H * v + 0.13;
      if (aside > 0) { const h2 = (tall ? Math.min(1.22, asp * 2.4) : 1.62) * lerp(0.86, 1, s.bagged), w2 = (h2 * 0.75) / asp, x2 = tall ? 0.2 : -0.04, y2 = F - 0.105 * h2 - (1 - out(0.2, 1.1, ts)) * 2.2; show(P.bag, [x2 - w2 / 2, y2, x2 + w2 / 2, y2 + h2], () => { g.uniform1i(P.bag.u("A"), 6); g.uniform1i(P.bag.u("B"), 7); }); }
      const one = (unit, cell, X, Y, piv, size, ang, low) => { const o = P.one; g.useProgram(o.p); g.uniform1i(o.u("A"), unit); g.uniform4fv(o.u("cell"), cell); g.uniform2f(o.u("at"), X, Y); g.uniform2fv(o.u("piv"), piv); g.uniform2fv(o.u("size"), size); g.uniform1f(o.u("ang"), ang); g.uniform1f(o.u("asp"), asp); g.uniform1f(o.u("low"), low); g.drawArrays(g.TRIANGLE_STRIP, 0, 4); };
      const pouring = n > 20 && add > 0 && add < 3.2; film2(drink, c, undefined, [x - cw / 2, y0, x + cw / 2, y0 + ch], s.milk, pouring && c >= 20 ? (lip - y0) / ch : 9);
      if (pouring) { const inn = out(0, 0.55, add) * (1 - ss(2.35, 2.95, add)), J = tall ? 0.24 : 0.29; one(8, [0, 0, 1, 1], x + ((1 - inn) * (tall ? 1.3 : 1.1)), lip + (1 - inn) * 0.35, [0.102, 0.343], [4.6 * J, 3.68 * J], 0.75 * (1 - ss(0.3, 0.6, add) * (1 - ss(2.15, 2.5, add))), -9); }
      const level = foot + (z0 + f * (H - z0)) * v; if (s.mode === "sugar" && !calm) s.spoons.forEach(([t0, half]) => { const a = now - t0; if (a < 0 || a > 1.25) return; // comes in level, tips over its point, and leaves empty
        const inn = out(0, 0.32, a) * (1 - ss(0.92, 1.2, a)), W = 3.5 * v, tip = [x + (0.04 * v + (1 - inn) * 1.5) / asp, lip + 0.03 + (1 - inn) * 0.25], turn = 0.5 * ss(0.3, 0.55, a) * (1 - ss(0.88, 1.05, a)), low = ss(0.42, 0.85, a);
        const part = (i, al) => { g.useProgram(P.one.p); g.uniform1f(P.one.u("al"), al); one(9, [0, 1 - (i + 1) / 3, 1, 1 - i / 3], ...tip, [0.04, 0.396], [W, W * 0.4], turn, -9); }; part(2, 1); if (low < 1) part(half ? 1 : 0, 1 - low); g.uniform1f(P.one.u("al"), 1);
        g.useProgram(P.sugar.p); g.uniform3f(P.sugar.u("at"), x + (0.04 * v) / asp, lip + 0.03, level); g.uniform3f(P.sugar.u("tm"), a - 0.4, 0.45, asp); g.uniform2f(P.sugar.u("k"), (d * innerHeight) / 720, v); g.drawArrays(g.POINTS, 0, half ? 1300 : 2600); });
      if (H !== L[0] && s.drink !== "affogato") smoke(x, foot + H * v * 0.92, 0.7 * ss(2.6, 3.8, tb) * (pouring ? 0.4 : 1));
    }
    pf();
    if (tau < 1.75) show(P.bean, box, () => {});
    if (tau > 0 && tau < 2.9) { pick(P.grain, box); g.uniform1f(P.grain.u("px"), (d * innerHeight) / 720); g.uniform4f(P.grain.u("land"), 0, my + 0.05 * k, (0.62 * k) / asp, 0.5 * k); g.drawArrays(g.POINTS, 0, small ? 60000 : 130000); }
    if (!go) smoke(0.05, cy + bh * 0.12, ss(0.38, 0.95, r) * s.heat * ss(0.4, 1, tr));
  };
  return api;
}
