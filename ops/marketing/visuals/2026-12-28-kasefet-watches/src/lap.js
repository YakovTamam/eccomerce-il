// A laptop in a dark room. The recorded store plays on its screen and its picture lights the keys.
import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
const W = 1080,
  H = 1920,
  ren = new T.WebGLRenderer({
    canvas: document.querySelector("#c"),
    antialias: true,
    preserveDrawingBuffer: true,
  });
ren.setPixelRatio(1);
ren.setSize(W, H, false);
ren.outputColorSpace = T.LinearSRGBColorSpace; // pictures stay as recorded
const scene = new T.Scene(),
  cam = new T.PerspectiveCamera(33, W / H, 0.1, 60);
scene.background = new T.Color(0.012, 0.011, 0.013);
const tex = new T.Texture();
tex.generateMipmaps = true;
tex.minFilter = T.LinearMipmapLinearFilter;
tex.anisotropy = 16;
const SW = 6.4,
  SH = 4,
  U = { X: { value: tex } };
const LIT = `uniform sampler2D X;varying vec3 P;varying vec3 N;varying vec2 U;
vec3 glow(float x,float d){vec3 c=vec3(0.);float w=0.;for(int i=0;i<4;i++){float q=float(i)/3.;float k=1./(.5+abs(q*3.-d*.75));c+=textureLod(X,vec2(clamp(x/${SW.toFixed(1)}+.5,.06,.94),.08+q*.84),6.3).rgb*k;w+=k;}c/=w;float m=max(c.r,max(c.g,c.b));vec3 h=c/max(m,.001);return pow(h,vec3(1.5))*min(m*5.5,1.1)+c*.8;}`;
const VS = `varying vec3 P;varying vec3 N;varying vec2 U;void main(){U=uv;vec4 p=vec4(position,1.);vec3 n=normal;
#ifdef USE_INSTANCING
p=instanceMatrix*p;n=mat3(instanceMatrix)*n;
#endif
p=modelMatrix*p;P=p.xyz;N=normalize(mat3(modelMatrix)*n);gl_Position=projectionMatrix*viewMatrix*p;}`;
const mat = (body, u = {}) =>
  new T.ShaderMaterial({
    uniforms: { ...U, ...u },
    vertexShader: VS,
    fragmentShader: LIT + body,
  });
// d: distance from the hinge towards the viewer
const surf = (alb, spec, extra = "") =>
  mat(
    `void main(){float d=max(P.z,0.);vec3 g=glow(P.x,d);vec3 n=normalize(N);vec3 l=normalize(vec3(0.,1.5,-.6)-vec3(0.,P.y,P.z));float side=smoothstep(4.6,2.4,abs(P.x));float f=max(dot(n,l),0.)*1.9/(1.+d*d*.34)*mix(.35,1.,side);vec3 v=normalize(cameraPosition-P);float s=pow(max(dot(n,normalize(l+v)),0.),26.);float A=${alb};float occ=1.;${extra}vec3 c=g*(A*f+${spec}*s*f)*occ+vec3(.0045);gl_FragColor=vec4(c,1.);}`,
  );
const add = (g, m, x = 0, y = 0, z = 0) => {
  const o = new T.Mesh(g, m);
  o.position.set(x, y, z);
  scene.add(o);
  return o;
};
// base
add(
  new RoundedBoxGeometry(7, 0.16, 4.7, 5, 0.07),
  surf(".36", ".5"),
  0,
  -0.08,
  2.45,
);
add(
  new T.PlaneGeometry(6.05, 2.36).rotateX(-Math.PI / 2),
  surf(".05", ".05"),
  0,
  0.003,
  1.5,
);
add(
  new T.PlaneGeometry(2.5, 1.55).rotateX(-Math.PI / 2),
  surf(
    ".30",
    ".4",
    "vec2 q=abs(U-.5);float e=max(q.x*2.,q.y*2.);A*=mix(1.,.35,smoothstep(.975,.99,e));",
  ),
  0,
  0.004,
  3.72,
);
// keys with letters (ours: Hebrew layout)
const rows = [
  ["esc", ..."1234567890-=", "⌫"],
  ["tab", ..."QWERTYUIOP[]", "\\"],
  ["caps", ..."ASDFGHJKL;'", "enter"],
  ["shift", ..."ZXCVBNM,./", "shift"],
  ["fn", "ctrl", "alt", "cmd", " ", "cmd", "alt", "◂", "▾", "▸"],
];
const heb = Object.fromEntries(
  [..."ERTYUIOPASDFGHJKL;'ZXCVBNM,."].map((k, i) => [
    k,
    [..."קראטוןםפשדגכעיחלךף,זסבהנמצתץ"][i],
  ]),
);
const wide = {
  tab: 1.5,
  caps: 1.8,
  enter: 1.75,
  shift: 2.3,
  "⌫": 1.5,
  "\\": 1,
  " ": 5.2,
  cmd: 1.25,
};
const cv = document.createElement("canvas");
cv.width = 2420;
cv.height = 944;
const g = cv.getContext("2d");
g.fillStyle = "#000";
g.fillRect(0, 0, 2420, 944);
g.fillStyle = "#fff";
g.textAlign = "center";
g.textBaseline = "middle";
const M = [],
  kw = 0.36,
  gap = 0.055,
  D = 0.37;
let z = 0.55;
for (const r of rows) {
  const tot = r.reduce((s, k) => s + (wide[k] ?? 1), 0),
    unit = (5.93 - gap * (r.length - 1)) / tot;
  let x = -2.965;
  for (const k of r) {
    const w = unit * (wide[k] ?? 1),
      c = x + w / 2;
    M.push(
      new T.Matrix4().compose(
        new T.Vector3(c, 0.035, z),
        new T.Quaternion(),
        new T.Vector3(w, 1, D),
      ),
    );
    const px = ((c + 3.025) / 6.05) * 2420,
      py = ((z - 0.32) / 2.36) * 944;
    if (k.length > 1) {
      g.font = "26px Mir";
      g.fillText(k, px, py + 34);
    } else if (heb[k]) {
      g.font = "700 46px Mir";
      g.fillText(heb[k], px + 32, py + 26);
      g.font = "40px Mir";
      g.fillText(k, px - 30, py - 26);
    } else {
      g.font = "44px Mir";
      g.fillText(k, px, py);
    }
    x += w + gap;
  }
  z += D + 0.062;
}
const lt = new T.CanvasTexture(cv);
lt.anisotropy = 16;
const km = mat(
  `uniform sampler2D K;void main(){float d=max(P.z,0.);vec3 g=glow(P.x,d);vec3 n=normalize(N);vec3 l=normalize(vec3(0.,1.5,-.6)-vec3(0.,P.y,P.z));float f=max(dot(n,l),0.)*1.9/(1.+d*d*.34);vec3 v=normalize(cameraPosition-P);float s=pow(max(dot(n,normalize(l+v)),0.),18.);float t=n.y>.9?texture2D(K,vec2((P.x+3.025)/6.05,1.-(P.z-.32)/2.36)).r:0.;float rim=(1.-abs(n.y))*max(-n.z,0.);vec3 c=g*(.075*f+.30*s*f+rim*.55/(1.+d*d*.3)+t*.62*f)+vec3(.004)+t*.015;gl_FragColor=vec4(c,1.);}`,
  { K: { value: lt } },
);
const ks = new T.InstancedMesh(
  new RoundedBoxGeometry(1, 0.06, 1, 3, 0.028),
  km,
  M.length,
);
M.forEach((m, i) => ks.setMatrixAt(i, m));
ks.frustumCulled = false;
scene.add(ks);
// lid
const lid = new T.Group();
lid.position.set(0, 0.05, 0.12);
lid.rotation.x = -0.3;
scene.add(lid);
const dark = new T.MeshBasicMaterial({
  color: new T.Color(0.012, 0.012, 0.014),
});
const L = (geo, m, x, y, zz) => {
  const o = new T.Mesh(geo, m);
  o.position.set(x, y, zz);
  lid.add(o);
  return o;
};
L(
  new RoundedBoxGeometry(6.86, 4.5, 0.1, 4, 0.05),
  new T.MeshBasicMaterial({ color: new T.Color(0.035, 0.035, 0.04) }),
  0,
  2.27,
  -0.06,
);
L(new RoundedBoxGeometry(6.74, 4.4, 0.02, 3, 0.01), dark, 0, 2.27, -0.004);
L(
  new T.PlaneGeometry(SW, SH),
  new T.MeshBasicMaterial({ map: tex, toneMapped: false }),
  0,
  2.34,
  0.012,
);
// desk and wall take the light too
add(
  new T.PlaneGeometry(40, 30).rotateX(-Math.PI / 2),
  mat(
    `float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}void main(){float d=max(P.z,0.);vec3 g=glow(clamp(P.x,-3.,3.),d);float o=smoothstep(0.,.9,max(abs(P.x)-3.4,P.z-4.7));float r=length(vec2(max(abs(P.x)-3.2,0.),P.z-.6));float w=.7+.5*ns(vec2(P.x*1.2,P.z*22.))*ns(vec2(P.x*.4,P.z*5.));vec3 c=g*.15*w*o/(1.+r*r*.14)+vec3(.006,.005,.005)*w;gl_FragColor=vec4(c,1.);}`,
  ),
  0,
  -0.17,
  0,
);
add(
  new T.PlaneGeometry(40, 20),
  mat(
    `void main(){vec3 g=textureLod(X,vec2(.5),9.).rgb;float r=length(vec2(P.x*.7,P.y-3.));vec3 c=g*.16*exp(-r*r*.02)+vec3(.010,.008,.009);gl_FragColor=vec4(c,1.);}`,
  ),
  0,
  6,
  -7,
);
// far lamps, out of focus
for (const [x, y, s, r, gg, b, a] of [
  [-2.7, 5.35, 0.85, 1, 0.42, 0.12, 0.75],
  [-1.5, 5.75, 0.62, 1, 0.5, 0.2, 0.5],
  [1.7, 5.5, 0.8, 1, 0.3, 0.1, 0.42],
  [2.7, 5.9, 0.55, 1, 0.55, 0.25, 0.5],
  [0.2, 6.0, 0.5, 1, 0.38, 0.14, 0.3],
]) {
  const o = add(
    new T.CircleGeometry(s, 48),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader:
        "varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: `varying vec2 u;void main(){float d=length(u);gl_FragColor=vec4(vec3(${r}.,${gg},${b})*${a}*.5*smoothstep(1.,.45,d)*(.7+.3*d),1.);}`,
    }),
    x,
    y,
    -6.5,
  );
  o.renderOrder = -1;
}
const im = new Image();
const ease = (t) => {
  t = Math.min(1, Math.max(0, t));
  return t * t * (3 - 2 * t);
};
window.frame = async (f, src) => {
  im.src = src;
  await im.decode();
  tex.image = im;
  tex.needsUpdate = true;
  const q = (f / 480) * Math.PI * 2,
    w = (a, b, c) => Math.sin(q * a + b) * c;
  const push = ease((f - 196) / 50) - ease((f - 345) / 70);
  const tx = -0.12 + w(1, 0, 0.09) + w(3, 1, 0.02) - push * 1.0,
    ty = 2.3 + w(2, 2, 0.03) + push * 0.42;
  cam.position.set(
    -1.9 + w(1, 0.6, 0.3) + w(4, 2, 0.02) - push * 0.1,
    5.1 + w(2, 1, 0.05) - push * 0.7,
    12.6 + w(1, 2, 0.15) - push * 2.6,
  );
  cam.lookAt(tx, ty, 0.6);
  cam.rotation.z += -0.035 + w(1, 1, 0.006) + w(5, 0, 0.0015);
  ren.render(scene, cam);
};
document.fonts.load("700 46px Mir", "ק").then(() => {
  document.body.dataset.ready = 1;
});
