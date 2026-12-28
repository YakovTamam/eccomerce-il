import * as T from "three";
const A = window.ASSETS,
  $ = (s) => document.querySelector(s),
  clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = (x) => {
    x = clamp(x);
    return x * x * (3 - 2 * x);
  },
  inOut = (x) => {
    x = clamp(x);
    return x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2;
  };
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

// hook: where the rail passes, in 1792x2240 photo pixels
const ITEMS = [
  {
    id: "hoodie-grey",
    name: "הודי בטון",
    word: "בטון",
    price: 299,
    hook: [921, 142],
    text: "כותנה 480 גרם וכביסת סטון. כל אחד יוצא קצת אחר.",
  },
  {
    id: "tee-white",
    name: "טי עיגול",
    word: "עיגול",
    price: 149,
    hook: [903, 127],
    text: "כותנה 260 גרם, גזרה מרובעת. עיגול כתום אחד, וזהו.",
  },
  {
    id: "windbreaker",
    name: "ג׳קט רוח",
    word: "רוח",
    price: 379,
    hook: [906, 75],
    text: "קל, מרשרש ומוכן לטיילת בלילה.",
  },
  {
    id: "hoodie-orange",
    name: "הודי כתום זוהר",
    word: "כתום",
    price: 299,
    hook: [899, 138],
    text: "בכתום של אפוד זוהר. רואים אותך מהצד השני של הרחוב.",
  },
  {
    id: "work-jacket",
    name: "ג׳קט עבודה",
    word: "עבודה",
    price: 549,
    hook: [905, 149],
    text: "קנבס חום כבד עם צווארון קורדרוי. נראה טוב יותר כל שנה.",
  },
  {
    id: "longsleeve",
    name: "לונג סליב פס",
    word: "פס",
    price: 179,
    hook: [895, 63],
    text: "שרוול ארוך עם פס כתום דק. לבד או מתחת לג׳קט.",
  },
  {
    id: "vest",
    name: "ווסט פוך",
    word: "פוך",
    price: 399,
    hook: [912, 82],
    text: "חם בגוף, חופשי בידיים. מעל הודי זה הכי נכון.",
  },
];

const renderer = new T.WebGLRenderer({
  canvas: $("#gl"),
  antialias: true,
  powerPreference: "high-performance",
});
renderer.outputColorSpace = T.LinearSRGBColorSpace;
renderer.setClearColor(0x050506);
const scene = new T.Scene(),
  cam = new T.PerspectiveCamera(30, 1, 0.1, 60),
  TAN = Math.tan(Math.PI / 12);
const load = async (k) => {
  const im = new Image();
  im.src = A[k];
  await im.decode();
  const t = new T.Texture(im);
  t.colorSpace = T.NoColorSpace;
  t.anisotropy = renderer.capabilities.getMaxAnisotropy();
  t.generateMipmaps = true;
  t.minFilter = T.LinearMipmapLinearFilter;
  t.needsUpdate = true;
  return t;
};
const px = (x) => (x / 2720 - 0.5) * 16,
  py = (y) => (0.5 - y / 1530) * 9;
const OX0 = px(704),
  OX1 = px(2010),
  OY1 = py(516),
  OY0 = py(1232),
  OH = OY1 - OY0;
const IW = 10.8,
  IH = 6.075,
  IY = -0.42,
  IZ = -3,
  RZ = -2.25,
  RY = 1.12,
  GH = 2.45,
  GW = 1.96;
let GAP = 1.22;
const slot = (i) => (i - 3) * GAP;

const VS = `varying vec2 u;varying vec3 wp;void main(){u=uv;vec4 w=modelMatrix*vec4(position,1.);wp=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
const mat = (uniforms, fs, o = {}) =>
  new T.ShaderMaterial({
    uniforms,
    vertexShader: o.vs || VS,
    fragmentShader: fs,
    transparent: !!o.t,
    depthWrite: false,
    depthTest: false,
    side: T.DoubleSide,
    ...(o.add
      ? { blending: T.AdditiveBlending }
      : o.pre
        ? {
            premultipliedAlpha: true,
            blending: T.CustomBlending,
            blendSrc: T.OneFactor,
            blendDst: T.OneMinusSrcAlphaFactor,
          }
        : {}),
  });
const quad = (w, h, x, y, z, m, order, sx = 1, sy = 1) => {
  const q = new T.Mesh(new T.PlaneGeometry(w, h, sx, sy), m);
  q.position.set(x, y, z);
  q.renderOrder = order;
  q.frustumCulled = false;
  scene.add(q);
  return q;
};

const S = {
  p: 0,
  pt: 0,
  act: -1,
  open: -1,
  size: null,
  bag: 0,
  cx: 0,
  cxt: 0,
  mx: 0,
  my: 0,
  sx: 0,
  sy: 0,
  light: 0,
  dim: 0,
  spot: 0,
  spotX: 0,
  vx: 0,
  t: 0,
  auto: null,
  snd: false,
};
window.__S = S;
let G = [],
  U = {},
  zoom0,
  zoom1,
  narrow = false,
  portraitZ;

const garmentVS = `uniform float th,lag,tw,twl,amp,time,W,H;uniform vec2 hk;varying vec2 u;varying vec3 wp;
void main(){u=uv;vec2 l=vec2((uv.x-hk.x)*W,(uv.y-hk.y)*H);float d=clamp(-l.y/H,0.,1.);
 float hang=smoothstep(.06,.2,d);
 float f=tw+twl*d*d;float x=l.x*cos(f),z=l.x*sin(f);
 z+=hang*amp*(sin(l.x*3.4+time*2.1+d*4.)*.6+sin(l.x*6.1-time*2.9+d*7.)*.25)*d;
 z+=hang*.10*cos(l.x*2.1)*W*.5;            // chest is a little fuller than the sleeves
 float a=th+lag*d*d;vec3 p=vec3(x*cos(a)-l.y*sin(a),x*sin(a)+l.y*cos(a),z);
 vec4 w=modelMatrix*vec4(p,1.);wp=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;

async function boot() {
  const fonts = Promise.all([
    document.fonts.load("700 100px Kar", "דרום"),
    document.fonts.load("500 20px Hee", "דרום"),
    document.fonts.load("800 20px Hee", "דרום"),
  ]);
  const [fac, inn, shu, shm] = await Promise.all(
    ["facade", "inner", "shutter", "shutterm"].map(load),
  );
  await fonts;
  // interior wall
  U.inn = {
    m: { value: inn },
    lit: { value: 0 },
    dim: { value: 0 },
    sx: { value: 0 },
    sp: { value: 0 },
    ox: { value: 0 },
    pool: { value: 0.85 },
    blur: { value: 0 },
  };
  quad(
    IW,
    IH,
    0,
    IY,
    IZ,
    mat(
      U.inn,
      `uniform sampler2D m;uniform float lit,dim,sx,sp,blur,ox,pool;varying vec2 u;varying vec3 wp;
   void main(){vec3 c=texture2D(m,u,blur).rgb;float led=smoothstep(.32,.13,u.y)*max(0.,c.r-c.b)*1.4;
   float s=exp(-pow((wp.x-sx)/1.5,2.)*.9-pow((wp.y+.1)/2.3,2.));float l=mix(1.,.62+.62*s,sp);
   gl_FragColor=vec4(c*lit*l*mix(1.,.20+pool*exp(-pow((wp.x-ox)/1.9,2.)-pow((wp.y+.25)/2.0,2.)),dim)+c*led*.35*lit,1.);}`,
    ),
    0,
  );
  // one giant word painted on the concrete, behind the active garment
  U.word = {
    a: { value: null },
    b: { value: null },
    k: { value: 1 },
    o: { value: 0 },
  };
  const wt = ITEMS.map((it) => {
    const c = document.createElement("canvas");
    c.width = 2048;
    c.height = 620;
    const g = c.getContext("2d");
    g.direction = "rtl";
    g.textAlign = "center";
    g.textBaseline = "alphabetic";
    let fs = 860;
    g.font = `700 ${fs}px Kar`;
    const w = g.measureText(it.word).width,
      sx = clamp(1960 / w, 0.8, 1.55);
    g.translate(1024, 588);
    g.scale(sx, 1);
    g.fillStyle = "#fff";
    g.fillText(it.word, 0, 0);
    const t = new T.CanvasTexture(c);
    t.colorSpace = T.NoColorSpace;
    t.anisotropy = 8;
    return t;
  });
  U.word.a.value = U.word.b.value = wt[3];
  S.words = wt;
  const word = quad(
    8.3,
    2.51,
    0,
    -1.13,
    IZ + 0.02,
    mat(
      U.word,
      `uniform sampler2D a,b;uniform float k,o;varying vec2 u;varying vec3 wp;
   float n(vec2 p){return fract(sin(dot(floor(p),vec2(12.98,78.2)))*43758.5);}
   void main(){float e=smoothstep(0.,1.,clamp(k*1.7-(1.-u.x)*.7,0.,1.));float A=texture2D(a,u+vec2(0.,-e*.10)).a*(1.-e),B=texture2D(b,u+vec2(0.,(1.-e)*.10)).a*e;
   float g=.9+.1*n(u*vec2(700.,220.));float v=(A+B)*o*g;gl_FragColor=vec4(vec3(1.,.34,.06)*v*.96,v*.90);}`,
      { t: 1, pre: 1 },
    ),
    1,
  );
  S.wordMesh = word;
  // rail and its rods
  const railM = (v) =>
    mat(
      { lit: U.inn.lit, dim: U.inn.dim },
      `uniform float lit,dim;varying vec2 u;void main(){float r=${v ? "u.x" : "u.y"};float c=.05+.34*exp(-pow((r-.68)/.13,2.))+.09*smoothstep(.3,0.,r);gl_FragColor=vec4(vec3(c,c*.99,c*.97)*(.25+.75*lit)*mix(1.,.45,dim),1.);}`,
    );
  quad(8.9, 0.082, 0, RY, RZ, railM(0), 6);
  for (const x of [-3.05, 3.05])
    quad(0.06, 1.7, x, RY + 0.88, RZ - 0.01, railM(1), 2);
  const cap = mat(
    { lit: U.inn.lit },
    `uniform float lit;varying vec2 u;void main(){gl_FragColor=vec4(vec3(.09)*(.3+.7*lit),1.);}`,
  );
  for (const x of [-4.47, 4.47]) quad(0.05, 0.15, x, RY, RZ, cap, 6);
  // garments
  const tex = await Promise.all(
    ITEMS.map((i) => Promise.all([load(i.id), load("s-" + i.id)])),
  );
  ITEMS.forEach((it, i) => {
    const hk = new T.Vector2(it.hook[0] / 1792, 1 - it.hook[1] / 2240);
    const u = {
      m: { value: tex[i][0] },
      th: { value: 0 },
      lag: { value: 0 },
      tw: { value: 0.9 },
      twl: { value: 0 },
      amp: { value: 0.02 },
      time: { value: 0 },
      W: { value: GW },
      H: { value: GH },
      hk: { value: hk },
      lit: U.inn.lit,
      dim: { value: 0 },
      hot: { value: 0 },
      fade: { value: 1 },
      blur: { value: 0 },
    };
    const m = quad(
      1,
      1,
      slot(i),
      RY,
      RZ,
      mat(
        u,
        `uniform sampler2D m;uniform float lit,dim,hot,fade,blur;varying vec2 u;varying vec3 wp;
     void main(){vec4 t=texture2D(m,u,blur-.4);vec3 n=normalize(cross(dFdx(wp),dFdy(wp)));if(n.z<0.)n=-n;
     float d=.60+.46*pow(max(0.,dot(n,normalize(vec3(.18,.32,1.)))),1.4);d*=mix(.84,1.03,hot);d*=mix(1.05,.9,1.-u.y);
     float L=dot(t.rgb,vec3(.3,.6,.1));vec3 c=t.rgb*(1.+.75*hot*smoothstep(.34,.02,L))*d*(.12+.88*lit)*mix(1.,.30,dim);c+=vec3(1.,.42,.12)*.05*smoothstep(.45,.0,u.y)*lit*(1.-dim);
     float a=t.a*fade;gl_FragColor=vec4(c*a,a);}`,
        { t: 1, pre: 1, vs: garmentVS },
      ),
      5,
      22,
      34,
    );
    // soft shadow on the wall: same movement, blurred silhouette
    const su = {
      ...u,
      m: { value: tex[i][1] },
      W: { value: GW * 1.25 },
      H: { value: GH * 1.2 },
      hk: {
        value: new T.Vector2((hk.x * 160 + 20) / 200, (hk.y * 200 + 20) / 240),
      },
      so: { value: 0.5 },
    };
    const s = quad(
      1,
      1,
      slot(i),
      RY,
      IZ + 0.05,
      mat(
        su,
        `uniform sampler2D m;uniform float so,fade,lit;varying vec2 u;void main(){float a=texture2D(m,u).r*so*lit;gl_FragColor=vec4(0.,0.,0.,a);}`,
        { t: 1, pre: 1, vs: garmentVS },
      ),
      2,
      8,
      12,
    );
    G.push({
      it,
      i,
      m,
      s,
      u,
      su,
      x: slot(i),
      y: RY,
      z: RZ,
      sc: 1,
      th: 0,
      w: 0,
      lag: 0,
      tw: 0.92,
      twv: 0,
      twl: 0,
      hot: 0,
      dim: 0,
      fade: 1,
      prevX: slot(i),
    });
  });
  // light haze inside the opening
  // shutter
  U.sh = { m: { value: shu }, r: { value: 0 }, lit: { value: 0 } };
  quad(
    OX1 - OX0,
    OH,
    (OX0 + OX1) / 2,
    (OY0 + OY1) / 2,
    -0.06,
    mat(
      U.sh,
      `uniform sampler2D m;uniform float r,lit;varying vec2 u;
   void main(){float v=u.y-r;if(v<0.)discard;vec3 c=texture2D(m,vec2(u.x,v)).rgb;float top=1.-u.y;
   c*=mix(.20,1.,smoothstep(.0,.115,top));c*=.93-.16*abs(u.x-.5);
   float edge=exp(-v*26.)*lit;c+=vec3(1.,.62,.32)*edge*.30*c*3.+vec3(.9,.45,.15)*exp(-v*150.)*lit*.5;
   gl_FragColor=vec4(c,1.);}`,
      { t: 1 },
    ),
    8,
  );
  // facade
  U.fac = {
    m: { value: fac },
    r: { value: 0 },
    time: { value: 0 },
    lit: { value: 0 },
    o: { value: 1 },
  };
  quad(
    16,
    9,
    0,
    0,
    0,
    mat(
      U.fac,
      `uniform sampler2D m;uniform float r,time,lit,o;varying vec2 u;varying vec3 wp;
   void main(){vec4 t=texture2D(m,u);vec3 c=t.rgb;float fl=1.+.035*sin(time*13.)*sin(time*4.3);
   float lamp=exp(-pow(length((u-vec2(.1215,.60))*vec2(1.78,1.))/.17,2.))+exp(-pow(length((u-vec2(.8785,.60))*vec2(1.78,1.))/.17,2.));c*=.86+.22*lamp*fl;
   // light that spills on the wet street, following the shutter
   float gy=(.2-u.y);float w=.262+gy*1.15;float in_=smoothstep(w,w-.06,abs(u.x-.4985));float sp=in_*smoothstep(-.004,.02,gy)*exp(-gy*6.5)*r*lit;
   float refl=in_*smoothstep(.02,.08,gy)*pow(c.r*2.1,1.6)*r*lit;
   c+=c*vec3(3.4,2.75,2.05)*sp*.82+vec3(1.,.72,.48)*refl*.26;
   float jamb=smoothstep(.02,.0,min(abs(u.x-.2575),abs(u.x-.7405)))*step(.19,u.y)*step(u.y,.19+.47*r);c+=vec3(1.,.7,.45)*jamb*.10*lit;
   gl_FragColor=vec4(c*t.a,t.a)*o;}`,
      { t: 1, pre: 1 },
    ),
    10,
  );
  // sign on the shutter box: closed / open
  const sg = (txt) => {
    const c = document.createElement("canvas");
    c.width = 700;
    c.height = 200;
    const g = c.getContext("2d");
    g.direction = "rtl";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.font = "700 176px Kar";
    g.fillStyle = "#fff";
    g.fillText(txt, 350, 108);
    const t = new T.CanvasTexture(c);
    t.colorSpace = T.NoColorSpace;
    t.anisotropy = 8;
    return t;
  };
  U.sign = {
    a: { value: sg("סגור") },
    b: { value: sg("פתוח") },
    o: U.fac.o,
    k: { value: 0 },
    time: { value: 0 },
  };
  quad(
    1.96,
    0.56,
    0,
    py(448),
    0.02,
    mat(
      U.sign,
      `uniform sampler2D a,b;uniform float k,time,o;varying vec2 u;void main(){float A=texture2D(a,u).a,B=texture2D(b,u).a,g=texture2D(b,u,4.5).a;
   vec3 c=vec3(.30,.31,.33)*A*(1.-k)+(vec3(1.,.50,.16)*B+vec3(1.,.80,.60)*B*B*.35+vec3(1.,.36,.06)*g*.55)*k;gl_FragColor=vec4(c*o,1.);}`,
      { t: 1, add: 1 },
    ),
    11,
  );
  // dust in the light
  const N = 90,
    pos = new Float32Array(N * 3),
    sd = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    pos[i * 3] = (Math.random() - 0.5) * 8;
    pos[i * 3 + 1] = -2.2 + Math.random() * 4;
    pos[i * 3 + 2] = -2.1 + Math.random() * 2;
    sd[i] = Math.random();
  }
  const bg = new T.BufferGeometry();
  bg.setAttribute("position", new T.BufferAttribute(pos, 3));
  bg.setAttribute("sd", new T.BufferAttribute(sd, 1));
  U.dust = { time: { value: 0 }, lit: U.inn.lit, dpr: { value: 1 } };
  const du = new T.Points(
    bg,
    new T.ShaderMaterial({
      uniforms: U.dust,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `attribute float sd;uniform float time,dpr;varying float a;void main(){vec3 p=position;p.x+=sin(time*.12+sd*40.)*.5;p.y+=mod(time*.03*(sd+.3)+sd*4.,4.)-2.;a=(.25+.75*sd)*(.6+.4*sin(time*.8+sd*30.));vec4 v=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;gl_PointSize=(1.2+2.6*sd)*dpr;}`,
      fragmentShader: `uniform float lit;varying float a;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(vec3(1.,.92,.8)*smoothstep(.5,.0,d)*a*.30*lit,1.);}`,
    }),
  );
  du.renderOrder = 7;
  du.frustumCulled = false;
  scene.add(du);
  S.tex = [shu, shm];
  renderer.initTexture(shm);
  renderer.initTexture(shu);
  resize();
  renderer.compile(scene, cam);
  tick(0);
  $("#load").classList.add("off");
  document.body.dataset.ready = "1";
  let last = performance.now();
  if (!window.__manual)
    requestAnimationFrame(function f(n) {
      const dt = Math.min(0.05, (n - last) / 1000);
      last = n;
      tick(dt);
      requestAnimationFrame(f);
    });
}

function resize() {
  const w = innerWidth,
    h = innerHeight,
    asp = w / h;
  narrow = asp < 0.8;
  renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
  renderer.setSize(w, h, false);
  cam.aspect = asp;
  cam.updateProjectionMatrix();
  U.dust && (U.dust.dpr.value = renderer.getPixelRatio());
  zoom0 = (Math.min(4.5, 8 / asp) / TAN) * 0.985;
  const byOpen = Math.min(4.12 / 2, 7.45 / 2 / asp) / TAN,
    byIn = Math.min(2.78, ((IW / 2) * 0.975) / asp) / TAN - 3;
  zoom1 = Math.min(byOpen, byIn);
  GAP = narrow ? 1.22 : clamp((TAN * asp * (zoom1 - RZ) - 0.88) / 3, 0.8, 1.24);
  document.body.classList.toggle("narrow", narrow);
  if (S.tex) {
    U.sh.m.value = S.tex[+narrow];
    U.inn.pool.value = narrow ? 0.45 : 0.85;
  }
}
addEventListener("resize", resize);

function pick(cx) {
  // which hanger is under the pointer (fixed slots, so nothing jitters)
  const ndc = (cx / innerWidth) * 2 - 1,
    X = cam.position.x + ndc * TAN * cam.aspect * (cam.position.z - RZ);
  const i = Math.round(X / GAP + 3);
  return i >= 0 && i < 7 && Math.abs(X) < 4.5 ? i : -1;
}
function setAct(i) {
  if (i === S.act) return;
  S.act = i;
  if (i >= 0) {
    const g = G[i],
      it = ITEMS[i];
    g.w += clamp(S.vx * 0.0022, -2.6, 2.6) + (Math.abs(S.vx) < 40 ? 0.5 : 0);
    g.twv += 1.2;
    U.word.a.value = U.word.b.value;
    U.word.b.value = S.words[i];
    U.word.k.value = 0;
    $("#nm").textContent = it.name;
    $("#pr").textContent = it.price + " ₪";
    $("#cap").classList.remove("in");
    void $("#cap").offsetWidth;
    $("#cap").classList.add("in");
    clink(0.05);
  }
  $("#cap").classList.toggle("on", i >= 0 && S.open < 0);
}
function openItem(i) {
  if (S.p < 0.9) return;
  const from = S.open;
  setAct(i);
  S.open = i;
  S.size = null;
  const it = ITEMS[i];
  $("#pn").textContent = it.name;
  $("#pp").textContent = it.price + " ₪";
  $("#pt").textContent = it.text;
  $("#add").textContent = "לבחור מידה";
  $("#add").className = "";
  document
    .querySelectorAll("#sizes button")
    .forEach((b) => b.setAttribute("aria-pressed", "false"));
  document.body.classList.add("detail");
  $("#panel").inert = false;
  $("#panel").classList.remove("in");
  void $("#panel").offsetWidth;
  $("#panel").classList.add("in");
  $("#cap").classList.remove("on");
  G[i].w += from < 0 ? 1.3 : i > from ? -2.6 : 2.6;
  G[i].twv += 2.4;
  clink(0.09);
}
function closeItem() {
  if (S.open < 0) return;
  G[S.open].w += -1.4;
  S.open = -1;
  document.body.classList.remove("detail");
  $("#panel").inert = true;
  $("#cap").classList.toggle("on", S.act >= 0);
  clink(0.06);
}
const step = (d) => openItem((S.open + d + 7) % 7);
function setSize(v) {
  S.size = v;
  document
    .querySelectorAll("#sizes button")
    .forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.s === v)));
  if (!$("#add").classList.contains("done"))
    $("#add").textContent = "להוסיף לסל";
  $("#add").classList.add("rdy");
  G[S.open].w += 0.5;
}
function add() {
  if (!S.size) {
    $("#sizes").classList.remove("nudge");
    void $("#sizes").offsetWidth;
    $("#sizes").classList.add("nudge");
    return;
  }
  S.bag++;
  $("#bagn").textContent = S.bag;
  $("#bag").classList.remove("pop");
  void $("#bag").offsetWidth;
  $("#bag").classList.add("pop", "has");
  $("#add").textContent = "בסל ✓";
  $("#add").classList.add("done");
  G[S.open].w += 1.5;
  G[S.open].twv += 3;
  clink(0.1);
}
$("#sizes").onclick = (e) => e.target.dataset.s && setSize(e.target.dataset.s);
$("#add").onclick = add;
$("#close").onclick = closeItem;
$("#next").onclick = () => step(1);
$("#prev").onclick = () => step(-1);

// input
let wheelLock = 0;
addEventListener(
  "wheel",
  (e) => {
    e.preventDefault();
    if (S.auto) return stopAuto();
    const d = clamp(e.deltaY * (e.deltaMode ? 34 : 1), -160, 160);
    if (S.open >= 0) {
      if (d < -30) closeItem();
      wheelLock = performance.now() + 500;
      return;
    }
    if (performance.now() < wheelLock) return;
    S.pt = clamp(S.pt + d / 1600);
  },
  { passive: false },
);
let dn = null;
const ui = (e) =>
  e.target.closest &&
  !e.target.closest("#go") &&
  e.target.closest("button,a,#panel,#hud");
function pmove(x, y, dt = 16) {
  S.vx = S.vx * 0.6 + ((x - (S.lx ?? x)) / Math.max(8, dt)) * 1000 * 0.4;
  S.lx = x;
  S.mx = (x / innerWidth) * 2 - 1;
  S.my = 1 - (y / innerHeight) * 2;
  if (S.p > 0.93 && S.open < 0 && !narrow) {
    const wy = cam.position.y + S.my * TAN * (cam.position.z - RZ);
    setAct(wy < RY + 0.3 && wy > -2.0 ? pick(x) : -1);
  }
}
let lt = 0;
addEventListener("pointermove", (e) => {
  if (S.auto) return;
  const n = performance.now();
  if (e.pointerType !== "touch") pmove(e.clientX, e.clientY, n - lt);
  lt = n;
  if (dn) {
    const dx = e.clientX - dn.x,
      dy = e.clientY - dn.y;
    dn.m = Math.max(dn.m, Math.hypot(dx, dy));
    if (e.pointerType === "touch" || dn.grab) {
      if (S.open >= 0)
        S.mx = clamp(S.mx + ((e.clientX - dn.lx) / innerWidth) * 2.4, -1, 1);
      else if (S.p > 0.93 && narrow && Math.abs(dx) > Math.abs(dy)) {
        if (S.p < 0.97) return;
        const k = (2 * TAN * cam.aspect * (cam.position.z - RZ)) / innerWidth;
        S.cxt = clamp(S.cxt - (e.clientX - dn.lx) * k * 1.25, slot(0), slot(6));
        G.forEach((g) => (g.w += (e.clientX - dn.lx) * 0.01));
      } else S.pt = clamp(S.pt - (e.clientY - dn.ly) / (innerHeight * 1.5));
    }
    dn.lx = e.clientX;
    dn.ly = e.clientY;
  }
});
addEventListener("pointerdown", (e) => {
  if (ui(e)) return;
  if (S.auto) return stopAuto();
  dn = {
    x: e.clientX,
    y: e.clientY,
    lx: e.clientX,
    ly: e.clientY,
    m: 0,
    grab: S.p < 0.93,
  };
});
addEventListener("pointerup", (e) => {
  if (!dn) return;
  const tap = dn.m < 8,
    d = dn;
  dn = null;
  if (narrow && S.p > 0.93 && S.open < 0 && !tap)
    S.cxt = slot(Math.round(S.cxt / GAP + 3));
  if (tap) tapAt(e.clientX, e.clientY);
  else if (
    S.open >= 0 &&
    e.pointerType === "touch" &&
    Math.abs(e.clientX - d.x) > innerWidth * 0.28
  )
    step(e.clientX > d.x ? -1 : 1);
});
addEventListener("pointercancel", () => (dn = null));
function tapAt(x, y) {
  if (S.open >= 0) {
    const g = G[S.open],
      sx = projX(g);
    if (Math.abs(x - sx) > innerWidth * (narrow ? 0.6 : 0.2)) closeItem();
    else {
      g.w += 1.6;
      g.twv += 3;
    }
    return;
  }
  if (S.p < 0.5) {
    S.pt = 1;
    return;
  }
  if (S.p > 0.9) {
    const i = narrow ? Math.round(S.cx / GAP + 3) : pick(x);
    if (i >= 0) openItem(i);
  }
}
const v3 = new T.Vector3(),
  projX = (g) => {
    v3.set(g.x, RY - 1, g.z).project(cam);
    return ((v3.x + 1) / 2) * innerWidth;
  };
addEventListener("keydown", (e) => {
  const k = e.code;
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (k === "KeyF") {
    document.fullscreenElement
      ? document.exitFullscreen()
      : document.documentElement.requestFullscreen?.().catch(() => {});
  } else if (k === "KeyR") reset();
  else if (k === "KeyA") S.auto ? stopAuto() : startAuto();
  else if (k === "KeyS") {
    S.snd = !S.snd;
    S.snd && audio();
    toast(S.snd ? "סאונד פועל" : "סאונד כבוי");
  } else if (k === "KeyH") $("#help").classList.toggle("on");
  else if (k === "Escape") {
    $("#help").classList.contains("on")
      ? $("#help").classList.remove("on")
      : closeItem();
  } else if (
    ["ArrowDown", "PageDown"].includes(k) ||
    (k === "Space" && e.target === document.body)
  ) {
    e.preventDefault();
    S.pt = clamp(S.pt + (k === "ArrowDown" ? 0.12 : 1));
  } else if (["ArrowUp", "PageUp"].includes(k)) {
    e.preventDefault();
    S.open >= 0
      ? closeItem()
      : (S.pt = clamp(S.pt - (k === "ArrowUp" ? 0.12 : 1)));
  } else if (k === "ArrowLeft" || k === "ArrowRight") {
    const d = k === "ArrowRight" ? 1 : -1;
    if (S.open >= 0) step(d);
    else if (S.p > 0.93) {
      const i = clamp((S.act < 0 ? 3 - d : S.act) + d, 0, 6);
      S.vx = d * 700;
      setAct(i);
      if (narrow) S.cxt = slot(i);
    }
  } else if (
    k === "Enter" &&
    e.target === document.body &&
    S.act >= 0 &&
    S.open < 0
  )
    openItem(S.act);
});
let tt;
function toast(t) {
  const e = $("#toast");
  e.textContent = t;
  e.classList.add("on");
  clearTimeout(tt);
  tt = setTimeout(() => e.classList.remove("on"), 1300);
}
function reset() {
  stopAuto();
  closeItem();
  setAct(-1);
  S.pt = S.p = 0;
  S.bag = 0;
  S.cxt = S.cx = narrow ? slot(3) : 0;
  $("#bagn").textContent = 0;
  $("#bag").classList.remove("has", "pop");
  G.forEach((g) => {
    g.w = g.th = 0;
  });
}
$("#go").onclick = () => (S.pt = 1);
$("#bh").onclick = () => $("#help").classList.toggle("on");
$("#logo").onclick = () => {
  closeItem();
  S.pt = 0;
};
ITEMS.forEach((it, i) => {
  const b = document.createElement("button");
  b.textContent = `${it.name}, ${it.price} ש״ח`;
  b.onfocus = () => {
    if (b.matches(":focus-visible")) {
      S.pt = 1;
      S.p > 0.93 && setAct(i);
      if (narrow) S.cxt = slot(i);
    }
  };
  b.onclick = () => {
    S.pt = S.p = 1;
    openItem(i);
    $("#sizes button").focus();
  };
  $("#sr").append(b);
});

// sound (off by default, key S): shutter slats and hanger clinks, synthesised
let ac, nb;
function audio() {
  if (ac) return ac.resume();
  ac = new AudioContext();
  nb = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
  const d = nb.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
}
function hit(f, q, g, l) {
  if (!S.snd || !ac) return;
  const s = ac.createBufferSource();
  s.buffer = nb;
  const b = ac.createBiquadFilter();
  b.type = "bandpass";
  b.frequency.value = f;
  b.Q.value = q;
  const a = ac.createGain(),
    t = ac.currentTime;
  a.gain.setValueAtTime(g, t);
  a.gain.exponentialRampToValueAtTime(0.0001, t + l);
  s.connect(b).connect(a).connect(ac.destination);
  s.start(t, Math.random() * 0.8, l + 0.02);
}
function clink(g) {
  if (!S.snd || !ac) return;
  const t = ac.currentTime;
  for (const f of [3150, 4730, 6900]) {
    const o = ac.createOscillator(),
      a = ac.createGain();
    o.frequency.value = f * (1 + Math.random() * 0.02);
    a.gain.setValueAtTime(g * 0.35, t);
    a.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
    o.connect(a).connect(ac.destination);
    o.start(t);
    o.stop(t + 0.18);
  }
  hit(2400, 2, g * 0.8, 0.05);
}

// hands-free loop for filming (key A): the cursor plays the whole story and returns to a closed shutter
const LOOP = 15.2;
function startAuto() {
  reset();
  S.auto = { t: 0, done: {} };
  document.body.classList.add("auto");
  $("#help").classList.remove("on");
}
function stopAuto() {
  if (!S.auto) return;
  S.auto = null;
  document.body.classList.remove("auto");
  S.pt = S.p;
}
const at = (sel) => {
  const r = $(sel).getBoundingClientRect();
  return [r.x + r.width / 2, r.y + r.height / 2];
};
function auto(dt) {
  const a = S.auto;
  a.t += dt;
  const t = a.t,
    W = innerWidth,
    H = innerHeight,
    sx = (i) => {
      v3.set(slot(i), RY - 1.1, RZ).project(cam);
      return ((v3.x + 1) / 2) * W;
    };
  if (t < 12.7)
    S.pt =
      t < 3.45
        ? 0.5 * ease((t - 0.5) / 2.95)
        : 0.5 + 0.5 * ease((t - 3.35) / 1.6);
  else
    S.pt =
      1 -
      (t < 13.75
        ? 0.5 * ease((t - 12.6) / 1.15)
        : 0.5 + 0.5 * ease((t - 13.7) / 1.3));
  S.p = S.pt;
  const once = (k, T0, f) => {
    if (t >= T0 && !a.done[k]) {
      a.done[k] = 1;
      f();
    }
  };
  let c = [W * 0.62, H * 0.78];
  const go = (p, t0, d) => {
    const e = inOut((t - t0) / d);
    c = [c[0] + (p[0] - c[0]) * e, c[1] + (p[1] - c[1]) * e];
  };
  if (!narrow) {
    go([sx(6) + 10, H * 0.5], 3.9, 1.1);
    go([sx(0), H * 0.53], 5.05, 1.9);
    go([sx(3), H * 0.47], 7.05, 0.8);
  }
  if (narrow) {
    S.cxt = slot(
      [3, 4, 5, 6, 5, 4, 3][
        [5, 5.45, 5.9, 6.45, 6.8, 7.15].filter((q) => t > q).length
      ],
    );
  }
  once("open", 8.05, () => openItem(3));
  if (t > 8.5) {
    go(at('#sizes [data-s="L"]'), 8.6, 0.75);
    once("sz", 9.45, () => setSize("L"));
    const ab = at("#add");
    go([ab[0] - $("#add").offsetWidth * 0.3, ab[1] + 8], 9.65, 0.55);
    once("add", 10.35, add);
    go([W * 0.42, H * 0.55], 11, 0.7);
    once("cl", 11.75, closeItem);
    go([W * 0.62, H * 0.78], 12.2, 1.4);
  }
  $("#cur").style.transform =
    `translate(${c[0]}px,${c[1]}px) scale(${[8.05, 9.45, 10.35, 11.75].some((q) => t > q - 0.07 && t < q + 0.1) ? 0.82 : 1})`;
  if (t < 12.4) pmove(c[0], c[1], dt * 1000);
  else setAct(-1);
  if (t >= LOOP) {
    a.t -= LOOP;
    a.done = {};
    S.bag = 0;
    $("#bagn").textContent = 0;
    $("#bag").classList.remove("has", "pop");
  }
}

const lift = (p) => {
  const x = clamp(p / 0.485);
  return x + 0.06 * Math.sin(x * 6.283 - 3.1416) * (x < 1 ? 1 : 0);
};
let slat = 0,
  flick = 0;
function tick(dt) {
  S.t += dt;
  const t = S.t;
  if (S.auto) auto(dt);
  else {
    S.p = damp(S.p, S.pt, calm ? 30 : 6.5, dt);
    if (Math.abs(S.p - S.pt) < 0.0004) S.p = S.pt;
  }
  S.vx *= Math.exp(-dt * 7);
  const r = lift(S.p),
    k = ease((S.p - 0.38) / 0.62);
  const sl = Math.floor(r * 23.8);
  if (sl !== slat) {
    hit(1500 + Math.random() * 900, 1.1, 0.32, 0.07);
    hit(210, 2, 0.5, 0.06);
    if (r > 0.985) hit(130, 1, 0.9, 0.25);
    slat = sl;
  }
  // tubes catch when the shutter starts to move
  const on = r > 0.025 ? 1 : 0;
  flick = on ? flick + dt : 0;
  const fl = calm
    ? on
    : flick < 0.06
      ? 0.5
      : flick < 0.13
        ? 0.08
        : flick < 0.2
          ? 0.75
          : flick < 0.28
            ? 0.25
            : 1;
  S.light = damp(S.light, on * fl, on ? 34 : 6, dt);
  const od = S.open >= 0 ? 1 : 0;
  S.dim = damp(S.dim, od, 5.5, dt);
  S.spot = damp(S.spot, S.act >= 0 || od ? 1 : 0, 5, dt);
  if (S.act >= 0) S.spotX = damp(S.spotX, G[S.act].x, 8, dt);
  U.inn.lit.value = S.light;
  U.inn.dim.value = S.dim;
  U.inn.sp.value = S.spot;
  U.inn.sx.value = S.spotX;
  U.inn.blur.value = S.dim * 3.2;
  if (S.open >= 0)
    U.inn.ox.value = damp(
      U.inn.ox.value,
      narrow
        ? S.cx
        : cam.position.x - TAN * cam.aspect * (cam.position.z - IZ) * 0.27,
      9,
      dt,
    );
  U.sh.r.value =
    r * 1.002 +
    (r > 0.01 && r < 0.99 ? Math.sin(r * 23.8 * 6.283) * 0.0012 : 0);
  U.sh.lit.value = S.light;
  U.fac.r.value = r;
  U.fac.time.value = t;
  U.fac.o.value = narrow ? 1 - ease((S.p - 0.8) / 0.13) : 1;
  U.fac.lit.value = S.light;
  U.dust.time.value = t;
  U.sign.k.value = damp(U.sign.k.value, r > 0.97 ? 1 : 0, 14, dt);
  U.word.k.value = clamp(U.word.k.value + dt * 2.6);
  U.word.o.value = damp(
    U.word.o.value,
    (S.act >= 0 ? 1 : 0) * (1 - 0.82 * od) * ease((S.p - 0.8) / 0.15),
    7,
    dt,
  );
  // camera: from the street, through the opening, to the rail
  S.sx = damp(S.sx, narrow ? 0 : S.mx, 3.5, dt);
  S.sy = damp(S.sy, narrow ? 0 : S.my, 3.5, dt);
  S.cx = damp(S.cx, S.cxt, 9, dt);
  if (!narrow) S.cx = 0;
  const z = zoom0 * (zoom1 / zoom0) ** k,
    room = Math.max(0, 1 - k * 0.3);
  cam.position.set(
    S.cx * k + S.sx * 0.1 * (0.35 + 0.65 * k),
    -0.62 * k + S.sy * 0.05 * k,
    z,
  );
  cam.rotation.set(
    calm ? 0 : Math.sin(t * 0.37) * 0.0011 * room,
    calm ? 0 : Math.cos(t * 0.29) * 0.0013 * room,
    0,
  );
  if (narrow && S.p > 0.9 && S.open < 0) {
    S.wordMesh.position.x = S.cx * 1.08;
    setAct(Math.round(S.cx / GAP + 3));
  }
  if (S.p < 0.8 && S.act >= 0) setAct(-1);
  S.wordMesh.scale.set(narrow ? 0.42 : 1, narrow ? 0.62 : 1, 1);
  S.wordMesh.position.y = narrow ? -1.62 : -1.13;
  document.body.classList.toggle("in", S.p > 0.86);
  document.body.classList.toggle("start", S.p < 0.03 && !S.auto);
  G.forEach((g, i) => {
    const o = S.open === i,
      a = S.act === i && !od,
      act = S.act;
    let tx = slot(i),
      ty = RY,
      tz = RZ,
      ts = 1,
      tw = 0.84 + Math.atan((slot(i) - cam.position.x) / (cam.position.z - RZ)),
      fade = 1,
      dm = 0;
    if (act >= 0 && !od) {
      const q = i - act;
      tx += q
        ? Math.sign(q) * [0, 0.42, 0.24, 0.1][Math.min(3, Math.abs(q))]
        : 0;
      if (narrow) tx += Math.sign(q) * 0.5;
    }
    if (a) {
      if (!narrow && Math.abs(slot(i)) > 2.6 * GAP)
        tx -= Math.sign(slot(i)) * 0.3;
      ts = narrow ? 1.12 : 1.2;
      tz = RZ + 0.32;
      tw = narrow ? 0 : S.sx * 0.1;
    }
    if (od) {
      dm = o ? 0 : 1;
      if (o) {
        tz = cam.position.z - (narrow ? 6.3 : 5.75);
        const h = TAN * (cam.position.z - tz);
        ts = narrow ? (h * 1.02) / GH : (h * 1.8) / GH;
        ty = cam.position.y + h * (narrow ? 0.8 : 0.9);
        tx = narrow ? S.cx : cam.position.x - h * cam.aspect * 0.27;
        tw = S.mx * 0.42;
      } else {
        const q = i - S.open;
        tx += Math.sign(q) * 0.12;
      }
    }
    const kx = o ? 7 : 8.5;
    const ox = g.x;
    g.x = damp(g.x, tx, kx, dt);
    g.y = damp(g.y, ty, kx, dt);
    g.z = damp(g.z, tz, kx, dt);
    g.sc = damp(g.sc, ts, kx, dt);
    // pendulum: moved along the rail -> the body lags behind and swings
    if (dt > 0) {
      const vx = (g.x - ox) / dt,
        acc = vx - (g.v || 0);
      g.v = vx;
      g.w += clamp(acc * -0.34, -1.2, 1.2);
      const n = Math.max(1, Math.ceil(dt / 0.008)),
        h = dt / n;
      for (let s = 0; s < n; s++) {
        g.w += (-46 * Math.sin(g.th) - 2.5 * g.w) * h;
        g.th += g.w * h;
        g.twv += ((tw - g.tw) * 42 - g.twv * 6.4) * h;
        g.tw += g.twv * h;
      }
      g.th = clamp(g.th, -0.6, 0.6);
      g.lag = damp(g.lag, clamp(-g.w * 0.075, -0.35, 0.35), 12, dt);
      g.twl = damp(g.twl, clamp(-g.twv * 0.1, -0.6, 0.6), 10, dt);
    }
    const idle = calm ? 0 : Math.sin(t * 0.9 + i * 1.7) * 0.006;
    g.hot = damp(g.hot, a || o ? 1 : 0, 7, dt);
    g.dim = damp(g.dim, dm, 6, dt);
    for (const [m, u] of [
      [g.m, g.u],
      [g.s, g.su],
    ]) {
      u.th.value = g.th + idle;
      u.lag.value = g.lag;
      u.tw.value = g.tw;
      u.twl.value = g.twl;
      u.time.value = t + i;
      u.amp.value =
        (calm ? 0 : 0.012) +
        Math.min(0.05, Math.abs(g.w) * 0.02 + Math.abs(g.twv) * 0.006);
    }
    g.u.hot.value = g.hot;
    g.u.dim.value = g.dim;
    g.u.blur.value = g.dim * 3;
    g.m.position.set(g.x, g.y, g.z);
    g.m.scale.setScalar(g.sc);
    g.m.renderOrder = o ? 9.5 : a ? 5.5 : 5 - Math.abs(i - 3) * 0.01;
    g.s.position.set(g.x * 1.045 + 0.1, g.y - 0.13, IZ + 0.05);
    g.s.scale.setScalar(g.sc * 1.02);
    g.su.so.value =
      0.5 * (1 - S.dim * 0.5) * (o ? Math.max(0, 1 - (g.z - RZ) * 0.5) : 1);
  });
  if (!window.__skip) renderer.render(scene, cam);
}
Object.assign(window, {
  __tick: tick,
  __api: {
    openItem,
    closeItem,
    setSize,
    add,
    startAuto,
    stopAuto,
    setAct,
    pmove,
    reset,
    tapAt,
  },
});
boot().catch((e) => {
  console.error(e);
  $("#load").textContent = "הדפדפן לא תומך בתלת-ממד. נסו Chrome.";
});
