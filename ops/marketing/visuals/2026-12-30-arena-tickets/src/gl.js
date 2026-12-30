// Everything the hall is made of. One light model for all materials, so the show lights move over people, seats and concrete alike.
import * as T from "three";
import { at, rowY, TIERS, STAGE, rng } from "./plan.js";
export const NS = 10;
export const U = {
  uT: { value: 0 },
  uOn: { value: 0 },
  uA: { value: new T.Color("#ff9a3c") },
  uB: { value: new T.Color("#ffbf6a") },
  uC: { value: new T.Color("#3a5cff") },
  uTop: { value: 0 },
  uPhones: { value: 0.15 },
  uDim: { value: 1 },
  uNear: { value: 0 },
  uFan: { value: 0 },
  uSP: { value: Array.from({ length: NS }, () => new T.Vector3()) },
  uSD: { value: Array.from({ length: NS }, () => new T.Vector3(0, -1, 0)) },
  uSC: { value: Array.from({ length: NS }, () => new T.Color()) },
};
const LIGHT = `
uniform float uT,uOn,uTop,uDim,uNear,uFan; uniform vec3 uA,uB,uC; uniform vec3 uSP[${NS}],uSD[${NS}],uSC[${NS}];
float h1(float n){return fract(sin(n)*43758.5453);}
vec3 arena(vec3 p, vec3 n){
  float a=atan(p.z,p.x), w=.5+.5*sin(a*3.+uT*.35+p.y*.12), v=.5+.5*sin(a*2.-uT*.22+1.7);
  float up=.45+.55*max(0.,dot(n,normalize(vec3(-p.x*.03,1.,-p.z*.03))));
  float hi=smoothstep(24.,6.,p.y)*.5+.5;
  vec3 c=mix(uA,uB,w)*up*hi*(.34+.62*v*v)*uOn;
  vec3 l=vec3(clamp(p.x,-7.,7.),6.,clamp(p.z,-3.,3.))-p; float d2=dot(l,l); c+=mix(uC,vec3(1.,.93,.84),.45)*max(0.,dot(n,normalize(l))*.75+.25)*uOn*46./(60.+d2);
  for(int i=0;i<${NS};i++){ vec3 q=p-uSP[i]; float d=length(q); float k=dot(q/d,uSD[i]); c+=uSC[i]*smoothstep(.978,.996,k)*max(0.,dot(n,-q/d)*.7+.3)*uOn*1.9; }
  c+=vec3(.030,.034,.050)*up+uTop*vec3(.10,.11,.15)*up;
  return c; }
vec3 haze(vec3 c, vec3 p){ float d=distance(p,cameraPosition); return mix(c,(uA*.035+uC*.02)*uOn+vec3(.004,.005,.009),(1.-exp(-d*.0085))*.75); }`;
const mat = (vs, fs, u = {}, o = {}) =>
  new T.ShaderMaterial({
    uniforms: { ...U, ...u },
    vertexShader: vs,
    fragmentShader: LIGHT + fs,
    ...o,
  });
// ---------- shells: concrete steps, balcony, walls, roof
const PV = `varying vec3 vP,vN; varying vec2 vU; void main(){ vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; vN=normalize(mat3(modelMatrix)*normal); vU=uv; gl_Position=projectionMatrix*viewMatrix*w; }`;
const PF = `varying vec3 vP,vN; varying vec2 vU; uniform vec3 uCol; uniform float uGloss,uGlow; void main(){ vec3 n=normalize(vN); vec3 c=uCol*arena(vP,n); vec3 V=normalize(cameraPosition-vP), l=normalize(vec3(clamp(vP.x,-6.,6.),7.,clamp(vP.z,-2.,2.))-vP); c+=uGloss*pow(max(0.,dot(n,normalize(l+V))),40.)*mix(uC,vec3(1.),.5)*uOn; c+=uGlow*uCol; gl_FragColor=vec4(haze(c,vP),1.); }`;
export const plain = (col, gloss = 0, glow = 0, o = {}) =>
  mat(
    PV,
    PF,
    {
      uCol: { value: new T.Color(col) },
      uGloss: { value: gloss },
      uGlow: { value: glow },
    },
    o,
  );
const instanced = (m) => {
  m.vertexShader = m.vertexShader
    .replace("modelMatrix*vec4(position", "instanceMatrix*vec4(position")
    .replace("mat3(modelMatrix)", "mat3(instanceMatrix)");
  return m;
};
function band(um, prof, n = 220) {
  // surface swept around the hall along a profile of [d, y]
  const P = [],
    N = [],
    uv = [],
    I = [];
  let len = 0;
  for (let k = 0; k < prof.length - 1; k++) {
    const [d0, y0] = prof[k],
      [d1, y1] = prof[k + 1],
      l = Math.hypot(d1 - d0, y1 - y0),
      nd = -(y1 - y0) / l,
      ny = (d1 - d0) / l,
      b = P.length / 3;
    for (let i = 0; i <= n; i++) {
      const a = at(um, i / n, d0),
        c = at(um, i / n, d1);
      P.push(a.x, y0, a.z, c.x, y1, c.z);
      N.push(a.nx * nd, ny, a.nz * nd, c.nx * nd, ny, c.nz * nd);
      uv.push(i / n, len, i / n, len + l);
    }
    for (let i = 0; i < n; i++) {
      const q = b + i * 2;
      I.push(q, q + 1, q + 2, q + 1, q + 3, q + 2);
    }
    len += l;
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(P, 3));
  g.setAttribute("normal", new T.Float32BufferAttribute(N, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.setIndex(I);
  return g;
}
function disc(um, d, y, n = 160) {
  const s = new T.Shape();
  for (let i = 0; i < n; i++) {
    const p = at(um, i / n, d);
    i ? s.lineTo(p.x, -p.z) : s.moveTo(p.x, -p.z);
  }
  const g = new T.ShapeGeometry(s, 1);
  g.rotateX(-Math.PI / 2);
  g.translate(0, y, 0);
  return g;
}
export function shell(scene) {
  const add = (g, m) => {
      const o = new T.Mesh(g, m);
      scene.add(o);
      return o;
    },
    side = { side: T.DoubleSide };
  add(
    disc(0, 1.2, 0),
    mat(
      PV,
      `varying vec3 vP,vN; varying vec2 vU; void main(){ vec2 p=vP.xz; float row=floor(p.y/.14); float id=h1(row*7.+floor((p.x+h1(row)*2.)/1.6)*13.); vec3 b=mix(vec3(.30,.17,.075),vec3(.42,.25,.12),id); b*=1.-.35*smoothstep(.44,.5,abs(fract(p.y/.14)-.5)); vec2 q=abs(p); float bx=max(q.x-14.,q.y-7.5); float ln=1.-smoothstep(.03,.05,abs(bx)); ln=max(ln,(1.-smoothstep(.03,.05,abs(length(p)-1.8)))); float c3=length(vec2(q.x-12.4,p.y)); ln=max(ln,(1.-smoothstep(.03,.05,abs(c3-6.75)))*step(q.x,14.)); if(bx>.9) b=vec3(.035,.05,.13)*(.8+.4*id); b=mix(b,vec3(.8),ln*.8); vec3 V=normalize(cameraPosition-vP), l=normalize(vec3(clamp(vP.x,-6.,6.),11.,clamp(vP.z,-2.,2.))-vP); vec3 c=b*arena(vP,vec3(0.,1.,0.))*1.1+pow(max(0.,normalize(l+V).y),60.)*mix(uC,vec3(1.),.4)*.18*uOn; gl_FragColor=vec4(haze(c,vP),1.); }`,
    ),
  );
  for (const t of TIERS.filter((q) => q.kind === "seat")) {
    const pr = [
      [t.d0 - 0.75, t.h0 - (t.id === "l" ? 1.25 : 0.1)],
      [t.d0 - 0.75, t.h0 + (t.id === "l" ? 0 : 0)],
    ];
    for (let r = 0; r < t.rows; r++) {
      const y = rowY(t, r),
        d = t.d0 + r * t.pitch;
      pr.push([d - 0.45 + (r ? 0 : -0.3), y], [d + t.pitch - 0.45, y]);
      if (r < t.rows - 1) pr.push([d + t.pitch - 0.45, rowY(t, r + 1)]);
    }
    add(band(t.um, pr), plain("#3a3b42", 0));
    // light steps in the aisles
    const g = new T.BoxGeometry(0.95, 0.03, 0.05),
      m = new T.InstancedMesh(
        g,
        mat(
          `varying vec3 vP; void main(){ vec4 w=instanceMatrix*vec4(position,1.); vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
          `varying vec3 vP; void main(){ gl_FragColor=vec4(haze(vec3(.55,.62,.8)*(.25+.35*uOn),vP),1.); }`,
        ),
        t.blocks * t.rows,
      ),
      M = new T.Matrix4();
    let k = 0;
    for (let b = 0; b < t.blocks; b++)
      for (let r = 0; r < t.rows; r++) {
        const p = at(t.um, (b + 0.5) / t.blocks, t.d0 + r * t.pitch - 0.44);
        M.makeRotationY(Math.atan2(p.nx, p.nz));
        M.setPosition(p.x, rowY(t, r) + 0.02, p.z);
        m.setMatrixAt(k++, M);
      }
    m.frustumCulled = false;
    scene.add(m);
  }
  // rail in front of the lower tier, a dark LED board that carries light
  const led = mat(
    PV,
    `varying vec3 vP,vN; varying vec2 vU; uniform float uK; void main(){ float x=vU.x*uK; vec2 g=fract(vec2(x*8.,vU.y*22.)); float dot=smoothstep(.5,.2,length(g-.5)); float s=.5+.5*sin(x*.55-uT*1.2)+.35*sin(x*.21+uT*.7); s=smoothstep(.35,1.1,s); float eq=step(vU.y/.95,.25+.7*abs(sin(floor(x*2.)*1.7+uT*2.3)*sin(floor(x*2.)*.37-uT*1.1))); vec3 c=mix(uC,uA,s)*(.18+.9*eq*s)*(.35+dot); gl_FragColor=vec4(haze(c*(.12+uOn*1.15),vP),1.); }`,
    { uK: { value: 150 } },
  );
  add(
    band(8, [
      [0.45, 0.12],
      [0.45, 1.05],
    ]),
    led,
  );
  // the white balcony ring of the upper tier, with its lit edge
  add(
    band(
      19,
      [
        [13.2, 9.55],
        [13.55, 9.0],
        [15.4, 9.0],
      ]
        .reverse()
        .map((q) => q),
    ),
    plain("#26272e", 0, 0, side),
  );
  add(
    band(19, [
      [13.15, 9.5],
      [13.15, 10.75],
      [13.35, 10.85],
      [13.6, 10.85],
      [13.6, 10.7],
    ]),
    mat(
      PV,
      `varying vec3 vP,vN; varying vec2 vU; void main(){ float j=smoothstep(.485,.497,abs(fract(vU.x*56.)-.5)); vec3 c=vec3(.80,.77,.72)*(1.-.5*j)*(arena(vP,normalize(vN))*1.25+mix(uB,vec3(1.),.3)*.10*uOn); c*=.72+.28*smoothstep(0.,1.1,vU.y); gl_FragColor=vec4(haze(c,vP),1.); }`,
    ),
  );
  signs(scene);
  add(
    band(19, [
      [13.12, 9.62],
      [13.12, 9.74],
    ]),
    mat(
      PV,
      `varying vec3 vP,vN; varying vec2 vU; void main(){ float s=.6+.4*sin(vU.x*40.-uT*1.5); gl_FragColor=vec4(haze(mix(uB,vec3(1.),.35)*s*(.2+1.5*uOn),vP),1.); }`,
    ),
  );
  // suites behind the lower tier
  add(
    band(19, [
      [15.4, 6.9],
      [15.4, 9.0],
    ]),
    mat(
      PV,
      `varying vec3 vP,vN; varying vec2 vU; void main(){ float x=vU.x*72.; float f=fract(x), id=floor(x); float w=smoothstep(.04,.06,f)*smoothstep(.96,.94,f)*smoothstep(.15,.2,vU.y)*smoothstep(1.95,1.9,vU.y); float on=step(.35,h1(id*3.1)); vec3 c=vec3(.02,.021,.026)+w*on*vec3(1.,.72,.42)*(.10+.12*h1(id))*(1.-.35*vU.y); float ex=step(.985,h1(id+9.))*step(.42,f)*step(f,.58)*step(1.55,vU.y)*step(vU.y,1.8); c+=ex*vec3(.1,1.4,.45); gl_FragColor=vec4(haze(c,vP),1.); }`,
    ),
  );
  add(
    band(19, [
      [24.2, 17],
      [25, 17.0],
      [25, 21.5],
    ]),
    plain("#23242b", 0),
  );
  // roof: a shallow shell of concrete diamonds
  const n = 120,
    m = 26,
    P = [],
    Q = [],
    I = [];
  for (let j = 0; j <= m; j++)
    for (let i = 0; i <= n; i++) {
      const f = j / m,
        p = at(19, i / n, 25),
        k = 1 - f;
      P.push(p.x * k, 21.5 + 7.5 * (1 - k * k), p.z * k);
      Q.push(p.x * k, p.z * k);
    }
  for (let j = 0; j < m; j++)
    for (let i = 0; i < n; i++) {
      const a = j * (n + 1) + i;
      I.push(a, a + n + 1, a + 1, a + 1, a + n + 1, a + n + 2);
    }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(P, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(Q, 2));
  g.setIndex(I);
  g.computeVertexNormals();
  add(
    g,
    mat(
      PV,
      `varying vec3 vP,vN; varying vec2 vU; void main(){
 float hole=smoothstep(18.,24.,cameraPosition.y); if(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)<hole) discard;
 float r=length(vU*vec2(.88,1.))/43., a=atan(vU.y,vU.x); float s=a*44./6.28318, t=(1.-r)*8.6; vec2 q=vec2(s*.5+t*.5,s*.5-t*.5); vec2 f=abs(fract(q)-.5)*2.; float e=max(f.x,f.y); float h=abs(fract(t)-.5)*2.; float rib=smoothstep(.80,.83,e); float hr=smoothstep(.90,.93,h)*.0; rib=max(rib,hr);
 float inn=smoothstep(.83,.35,e); vec2 g2=step(f.yx,f.xy)*sign(fract(q)-.5); float face=dot(g2,vec2(.5,-.5)); 
 float edge=smoothstep(.79,.81,e)*smoothstep(.86,.82,e);
 vec3 base=vec3(.52,.47,.42)*(rib*(.92+.35*edge)+(1.-rib)*(.40+.20*face-.16*inn));
 float k=smoothstep(.36,.95,r); vec3 l=mix(uA,uB,.5+.5*sin(a*2.+uT*.2))*(.012+.36*k*k)*(.8+.35*sin(a*3.-uT*.25));
 vec3 c=base*(l*uOn+vec3(.012,.013,.018)); c*=smoothstep(.30,.52,r)*.92+.08; gl_FragColor=vec4(haze(c,vP),1.); }`,
    ),
  );
  // steel under the dark middle
  const st = plain("#6b6d78", 0.25),
    bars = [],
    mk = (A, B, k) => bars.push([A, B, k]),
    V3 = (x, y, z) => new T.Vector3(x, y, z);
  for (const [ax, off, half] of [
    ["x", -8, 27],
    ["x", 8, 27],
    ["z", -11, 23],
    ["z", 11, 23],
  ]) {
    const P3 = (u, y, w) =>
      ax === "x" ? V3(u, y, off + w) : V3(off + w, y, u);
    for (const [y, w] of [
      [20.4, -0.6],
      [20.4, 0.6],
      [21.8, 0],
    ])
      mk(P3(-half, y, w), P3(half, y, w), 0.11);
    for (let i = 0, n2 = Math.round(half / 1.1); i < n2; i++) {
      const u0 = -half + (i * 2 * half) / n2,
        u1 = u0 + half / n2,
        u2 = u0 + (2 * half) / n2;
      for (const w of [-0.6, 0.6]) {
        mk(P3(u0, 20.4, w), P3(u1, 21.8, 0), 0.05);
        mk(P3(u1, 21.8, 0), P3(u2, 20.4, w), 0.05);
      }
    }
  }
  const steel = new T.InstancedMesh(
      new T.BoxGeometry(1, 1, 1),
      instanced(st),
      bars.length,
    ),
    SM = new T.Matrix4(),
    SQ = new T.Quaternion(),
    SU = V3(0, 1, 0);
  bars.forEach(([A, B, k], i) => {
    const L = A.distanceTo(B);
    SQ.setFromUnitVectors(SU, B.clone().sub(A).normalize());
    steel.setMatrixAt(
      i,
      SM.compose(A.clone().add(B).multiplyScalar(0.5), SQ, V3(k, L, k)),
    );
  });
  steel.frustumCulled = false;
  steel.name = "steel";
  scene.add(steel);
}
// lit plates with the block numbers, under the balcony like in the real hall
function signs(scene) {
  if (typeof document === "undefined") return;
  const L = TIERS.find((q) => q.id === "l");
  for (let b = 0; b < L.blocks; b++) {
    const c = document.createElement("canvas");
    c.width = 128;
    c.height = 80;
    const x = c.getContext("2d");
    x.fillStyle = "#e9dcb8";
    x.fillRect(0, 0, 128, 80);
    x.fillStyle = "#17171c";
    x.font = "700 62px Heebo,Arial";
    x.textAlign = "center";
    x.textBaseline = "middle";
    x.fillText(String(L.first + b), 64, 43);
    const t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace;
    const p = at(19, b / L.blocks, 13.3),
      o = new T.Mesh(
        new T.PlaneGeometry(1.5, 0.94),
        mat(
          PV,
          `varying vec3 vP,vN; varying vec2 vU; uniform sampler2D uM; void main(){ gl_FragColor=vec4(haze(texture2D(uM,vU).rgb*(.12+.55*uOn),vP),1.); }`,
          { uM: { value: t } },
        ),
      );
    o.position.set(p.x, 8.45, p.z);
    o.rotation.y = Math.atan2(-p.nx, -p.nz);
    scene.add(o);
  }
}
// ---------- people and seats
const merge = (L) => {
  const P = [],
    N = [],
    K = [],
    I = [];
  for (const [g0, k] of L) {
    const g = g0.index
        ? g0
        : (g0.setIndex([...Array(g0.attributes.position.count).keys()]), g0),
      b = P.length / 3;
    P.push(...g.attributes.position.array);
    N.push(...g.attributes.normal.array);
    for (let i = 0; i < g.attributes.position.count; i++) K.push(k);
    for (const i of g.index.array) I.push(i + b);
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(P, 3));
  g.setAttribute("normal", new T.Float32BufferAttribute(N, 3));
  g.setAttribute("part", new T.Float32BufferAttribute(K, 1));
  g.setIndex(I);
  return g;
};
const move = (g, x, y, z, s = [1, 1, 1], rx = 0, rz = 0) => {
  g.scale(...s);
  if (rx) g.rotateX(rx);
  if (rz) g.rotateZ(rz);
  g.translate(x, y, z);
  return g;
};
// +z looks at the stage. parts: 0 shirt, 1 skin, 2 hair, 3 raised arm, 4 phone
const LITE =
  typeof innerWidth === "number" && Math.min(innerWidth, innerHeight) < 600;
function person(q, st) {
  const s = q > 1,
    sph = (r, a, b) => new T.SphereGeometry(r, a, b),
    cyl = (a, b, h, n) => new T.CylinderGeometry(a, b, h, n, 1, true);
  if (!s)
    return merge([
      [
        move(
          cyl(0.13, st ? 0.17 : 0.2, 0.6, LITE ? 5 : 6),
          0,
          0.72,
          0,
          [1.15, 1, 0.72],
        ),
        0,
      ],
      ...(st
        ? [[move(cyl(0.15, 0.1, 0.84, 5), 0, 0, 0, [1.1, 1, 0.7]), 7]]
        : []),
      [move(sph(0.115, LITE ? 5 : 6, LITE ? 3 : 5), 0, 1.17, 0.01), 1],
      [move(sph(0.125, LITE ? 5 : 6, LITE ? 3 : 4), 0, 1.2, -0.025), 2],
      [move(cyl(0.035, 0.045, 0.52, 4), 0.2, 1.25, 0.1, [1, 1, 1], 0.35), 3],
      [move(new T.BoxGeometry(0.07, 0.14, 0.012), 0.2, 1.53, 0.2), 4],
    ]);
  const tor = new T.LatheGeometry(
    [
      [0.001, 0.36],
      [0.17, 0.37],
      [0.185, 0.55],
      [0.19, 0.75],
      [0.205, 0.9],
      [0.2, 0.975],
      [0.15, 1.02],
      [0.07, 1.05],
      [0.055, 1.1],
    ].map((p) => new T.Vector2(...p)),
    12,
  );
  return merge([
    [move(tor, 0, 0, 0, [1.08, 1, 0.66]), 0],
    [move(cyl(0.05, 0.056, 0.14, 8), 0, 1.08, 0.005), 1],
    [
      move(
        sph(0.1, 12, 9),
        0,
        1.215,
        0.018,
        [0.9, 1.2, 1.02].map((v) => v),
      ),
      1,
    ],
    [move(sph(0.108, 12, 9), 0, 1.236, -0.012, [0.96, 1.1, 1.03]), 2],
    [move(sph(0.112, 10, 7), 0, 1.14, -0.062, [1.02, 1.6, 0.66]), 6],
    ...(st
      ? [
          [move(cyl(0.085, 0.055, 0.86, 7), -0.09, -0.01, 0), 7],
          [move(cyl(0.085, 0.055, 0.86, 7), 0.09, -0.01, 0), 7],
        ]
      : [
          [
            move(cyl(0.075, 0.06, 0.42, 6), -0.1, 0.46, 0.2, [1, 1, 1], 1.45),
            7,
          ],
          [move(cyl(0.075, 0.06, 0.42, 6), 0.1, 0.46, 0.2, [1, 1, 1], 1.45), 7],
          [move(cyl(0.055, 0.045, 0.42, 6), -0.1, 0.22, 0.38), 7],
          [move(cyl(0.055, 0.045, 0.42, 6), 0.1, 0.22, 0.38), 7],
        ]),
    [
      move(
        cyl(0.045, 0.055, 0.34, 6),
        -0.235,
        0.82,
        0.03,
        [1, 1, 1],
        0.12,
        -0.1,
      ),
      0,
    ],
    [
      move(cyl(0.045, 0.055, 0.34, 6), 0.235, 0.82, 0.03, [1, 1, 1], 0.12, 0.1),
      0,
    ],
    [move(cyl(0.03, 0.04, 0.3, 6), 0.2, 1.23, 0.24, [1, 1, 1], 0.25), 3],
    [move(cyl(0.042, 0.05, 0.3, 6), 0.23, 1.0, 0.1, [1, 1, 1], 0.9), 3],
    [
      move(
        new T.BoxGeometry(0.072, 0.15, 0.009),
        0.2,
        1.43,
        0.29,
        [1, 1, 1],
        -0.1,
      ),
      4,
    ],
  ]);
}
function rbox(w, h, d, r, n = 3) {
  const s = new T.Shape(),
    x = w / 2 - r,
    y = h / 2 - r;
  s.absarc(x, y, r, 0, Math.PI / 2);
  s.absarc(-x, y, r, Math.PI / 2, Math.PI);
  s.absarc(-x, -y, r, Math.PI, 1.5 * Math.PI);
  s.absarc(x, -y, r, 1.5 * Math.PI, 2 * Math.PI);
  const g = new T.ExtrudeGeometry(s, {
    depth: d - 0.03,
    bevelEnabled: true,
    bevelSize: 0.012,
    bevelThickness: 0.015,
    bevelSegments: 2,
    curveSegments: n,
  });
  g.translate(0, 0, -(d - 0.03) / 2);
  return g;
}
function seat(q) {
  if (q < 2)
    return merge([
      [move(new T.BoxGeometry(0.44, 0.09, 0.4), 0, 0.43, 0.03), 0],
      [
        move(
          new T.BoxGeometry(0.44, 0.42, 0.07),
          0,
          0.68,
          -0.2,
          [1, 1, 1],
          -0.14,
        ),
        0,
      ],
    ]);
  return merge([
    [
      move(
        rbox(0.45, 0.42, 0.09, 0.07, 6),
        0,
        0.43,
        0.03,
        [1, 1, 1],
        Math.PI / 2 - 0.06,
      ),
      0,
    ],
    [move(rbox(0.45, 0.46, 0.08, 0.09, 6), 0, 0.7, -0.2, [1, 1, 1], -0.16), 0],
    [move(new T.BoxGeometry(0.035, 0.24, 0.34), -0.255, 0.5, 0), 5],
    [move(new T.BoxGeometry(0.035, 0.24, 0.34), 0.255, 0.5, 0), 5],
    [move(new T.BoxGeometry(0.05, 0.03, 0.34), -0.255, 0.63, 0.02), 5],
    [move(new T.BoxGeometry(0.05, 0.03, 0.34), 0.255, 0.63, 0.02), 5],
    [move(new T.BoxGeometry(0.06, 0.4, 0.06), 0, 0.2, -0.12), 5],
  ]);
}
const pin = () =>
  merge([
    [move(new T.SphereGeometry(0.17, 16, 12), 0, 1.02, 0), 0],
    [
      move(new T.CylinderGeometry(0.152, 0.012, 0.27, 16, 1, true), 0, 0.81, 0),
      0,
    ],
    [move(new T.SphereGeometry(0.075, 12, 8), 0, 1.035, 0.115), 5],
    [move(new T.SphereGeometry(0.075, 12, 8), 0, 1.035, -0.115), 5],
    [move(new T.CylinderGeometry(0.2, 0.2, 0.02, 20), 0, -0.4, 0), 0],
  ]);
const sofa = () =>
  merge([
    [
      move(
        rbox(0.735, 0.72, 0.26, 0.05),
        0,
        0.32,
        0.08,
        [1, 1, 1],
        Math.PI / 2,
      ),
      0,
    ],
    [move(rbox(0.735, 0.5, 0.2, 0.07), 0, 0.62, -0.27, [1, 1, 1], -0.12), 0],
  ]);
const GEO = {
  p1s: person(1, 1),
  p2s: person(2, 1),
  pin: pin(),
  sofa: sofa(),
  p1: person(1),
  p2: person(2),
  s1: seat(1),
  s2: seat(2),
};
const CV = `attribute float part; attribute vec4 iS; attribute vec3 iC; varying vec3 vP,vN,vC; varying float vK,vL; varying vec3 vO; uniform float uT;
void main(){ vec3 p=position; vO=position; float sd=iS.x; vK=part; vL=0.;
 #ifdef CROWD
 float up=step(.80,fract(sd*7.31))*step(2.6,distance(vec3(instanceMatrix[3]),cameraPosition)); if(part>5.5&&part<6.5&&iC.y<.5) p*=0.; if(part>5.5&&part<6.5) p.y=max(p.y,1.03); if(part>2.5&&part<4.5&&up<.5) p*=0.; float b=sin(uT*(3.1+.5*fract(sd*3.))+sd*6.28+iS.w*.35); if(p.y>.4){ p.y+=.018*b; p.x+=.035*sin(uT*1.55+iS.w*.35+sd)*(p.y-.4); if(up>.5&&part>2.5) p.x+=.05*sin(uT*1.55+sd*9.); }
 p.y*=.94+.12*fract(sd*5.7); vL=part>3.5&&part<4.5?up:0.;
 #endif
 #ifdef STAND
 p.y+=.05*sin(uT*2.4+iS.x*6.); p*=smoothstep(.45,.9,uSee);
 #endif
 vec4 w=instanceMatrix*vec4(p,1.); vP=w.xyz; vN=normalize(mat3(instanceMatrix)*normal); vC=iC; gl_Position=projectionMatrix*viewMatrix*w; }`;
const crowdM = mat(
  `#define CROWD\n` + CV,
  `varying vec3 vP,vN,vC,vO; varying float vK,vL; void main(){ vec3 n=normalize(vN), V=normalize(cameraPosition-vP); float dist=distance(vP,cameraPosition);
 vec3 skin=mix(vec3(.50,.33,.24),vec3(.24,.145,.10),vC.x*vC.x), hair=mix(vec3(.022,.016,.013),vec3(.17,.10,.05),vC.y*vC.y*vC.y); vec3 sh=mix(vec3(.045,.047,.055),vec3(.60,.57,.53),smoothstep(.55,.95,vC.z)); sh=mix(sh,mix(vec3(.30,.05,.055),vec3(.07,.11,.27),step(.45,vC.x)),step(.88,fract(vC.z*9.7))*.8);
 vec3 b=vK<.5?sh:vK<1.5?skin:vK<2.5?hair:vK<4.5?skin:vK<6.5?hair:vec3(.04,.045,.06);
 if(vK>2.5&&vK<3.5) b=vO.y<1.12?sh:skin;
 if(vK>.5&&vK<1.5&&vO.z>.03){ vec2 e=(vec2(abs(vO.x)-.034,vO.y-1.225))/vec2(.017,.009); float ey=smoothstep(1.3,.6,length(e)); vec2 w=(vec2(abs(vO.x)-.036,vO.y-1.252))/vec2(.024,.006); float br=smoothstep(1.3,.6,length(w)); vec2 m=vec2(vO.x,vO.y-1.152)/vec2(.026,.007); float mo=smoothstep(1.3,.6,length(m)); float bd=step(.5,1.-vC.y)*step(.45,fract(vC.x*7.3))*smoothstep(1.185,1.15,vO.y+abs(vO.x)*-.35)*(1.-mo); b=mix(b,hair,max(br*.8,bd*.7)); b=mix(b,vec3(.02),ey*.85); b=mix(b,vec3(.30,.10,.09),mo*.7); b*=1.-.25*smoothstep(.05,.015,abs(abs(vO.x)-.034))*smoothstep(.03,.0,abs(vO.y-1.235)); }
 vec3 a=arena(vP,n); float dk=mix(1.,mix(.16,1.,smoothstep(1.5,9.,dist)),uNear)*uDim; vec3 c=b*a*1.7*dk; vec3 l=normalize(vec3(clamp(vP.x,-6.,6.),7.,clamp(vP.z,-2.,2.))-vP); float rim=pow(1.-max(0.,dot(n,V)),3.5)*max(0.,dot(n,l)*.6+.4); c+=rim*mix(uC,uB,.5)*uOn*.30*mix(1.,uDim,.8);
 if(vL>.5){ vec2 q=vec2(vO.x-.2,vO.y-1.43)/vec2(.036,.075); float scr=step(max(abs(q.x)-.86,abs(q.y)-.93),0.); float st=exp(-dot(q-vec2(0.,-.1),q-vec2(0.,-.1))*9.); vec3 pic=uA*.10+uC*.12+st*vec3(1.,.95,.88)*1.1; vec3 far=mix(vec3(.5,.65,1.),uC,.3)*.8; c=mix(mix(vec3(.02),pic,scr),far,smoothstep(5.,14.,dist))*(.3+uOn*.8)*mix(1.,uDim,.6); }
 gl_FragColor=vec4(haze(c,vP),1.); }`,
);
const seatM = (u, st) =>
  mat(
    (st ? "#define STAND\nuniform float uSee;\n" : "") + CV,
    `varying vec3 vP,vN,vC; varying float vK,vL; uniform float uHi,uSee; uniform vec3 uAcc,uBase; void main(){ vec3 n=normalize(vN), V=normalize(cameraPosition-vP); vec3 b=vK>4.?vec3(.05,.05,.06):uBase; vec3 c=b*(arena(vP,n)*1.5+.05); float f=pow(1.-max(0.,dot(n,V)),2.5); c+=f*uB*.05*uOn; if(vK<4.){ float free=vC.x, sel=vC.y, hov=vC.z; float s=.35+.65*max(0.,dot(n,normalize(vec3(-vP.x*.02,1.,-vP.z*.02))*.6+V*.4)); vec3 g=vec3(.80,.86,1.); c=mix(c,g*s*(.10+.62*uHi),free*(.35+.6*uSee)); c=mix(c,uAcc*s*.72,max(sel,hov*.6)); } gl_FragColor=vec4(haze(c,vP),1.); }`,
    u,
  );
export function fill(scene, B) {
  const st = B.tier.kind === "stand",
    vip = B.tier.kind === "vip",
    lift = st ? LIFT : 0,
    big = vip ? 1.012 : 1;
  const mk = (list, geo, m, person) => {
    const o = new T.InstancedMesh(geo.clone(), m, Math.max(1, list.length)),
      S = new Float32Array(list.length * 4 || 4),
      C = new Float32Array(list.length * 3 || 3),
      M = new T.Matrix4(),
      r = rng(B.no * 31 + person);
    list.forEach((s, i) => {
      M.makeRotationY(s.a + (person ? (r() - 0.5) * (st ? 0.7 : 0.35) : 0));
      if (!person) M.scale(new T.Vector3(big, big, big));
      M.setPosition(s.x + (person ? (r() - 0.5) * 0.06 : 0), s.y + lift, s.z);
      o.setMatrixAt(i, M);
      S.set([r(), 0, 0, s.c + s.r * 2], i * 4);
      C.set(person ? [r(), r(), r()] : [s.free ? 1 : 0, 0, 0], i * 3);
      s.k = i;
    });
    o.count = list.length;
    o.geometry.setAttribute("iS", new T.InstancedBufferAttribute(S, 4));
    o.geometry.setAttribute("iC", new T.InstancedBufferAttribute(C, 3));
    o.boundingSphere = new T.Sphere(new T.Vector3(B.c.x, B.c.y, B.c.z), 16);
    scene.add(o);
    return o;
  };
  B.u = {
    uHi: { value: 0 },
    uSee: { value: 0 },
    uAcc: { value: ACC },
    uBase: { value: new T.Color(vip ? "#d8cdbb" : "#0d1a38") },
  };
  B.sm = seatM(B.u, st);
  const [G1, G2, S1, S2] = st
    ? [GEO.p1s, GEO.p2s, GEO.pin, GEO.pin]
    : vip
      ? [GEO.p1, GEO.p2, GEO.sofa, GEO.sofa]
      : [GEO.p1, GEO.p2, GEO.s1, GEO.s2];
  const taken = B.seats.filter((s) => !s.free),
    free = B.seats.filter((s) => s.free);
  B.taken = taken;
  B.freeL = free;
  B.p = [mk(taken, G1, crowdM, 1), null];
  B.s = [mk(free, S1, B.sm, 0), null];
  B.under = null;
  B.lod = (k) => {
    if (k === B.k) return;
    B.k = k;
    if (k && !B.p[1]) {
      B.p[1] = mk(taken, G2, crowdM, 1);
      B.s[1] = mk(free, S2, B.sm, 0);
      B.s[1].geometry.setAttribute("iC", B.s[0].geometry.attributes.iC);
    }
    B.p[0].visible = B.s[0].visible = !k;
    if (B.p[1]) B.p[1].visible = B.s[1].visible = !!k;
  };
  B.lod(0);
  B.mark = (s, k, v) => {
    const a = B.s[0].geometry.attributes.iC;
    a.array[s.k * 3 + k] = v;
    a.needsUpdate = true;
  };
  B.hide = (s, v) => {
    for (const o of B.s)
      if (o) {
        const M = new T.Matrix4();
        if (v) M.makeScale(0, 0, 0);
        else {
          M.makeRotationY(s.a);
          M.scale(new T.Vector3(big, big, big));
        }
        M.setPosition(s.x, v ? -50 : s.y + lift, s.z);
        o.setMatrixAt(s.k, M);
        o.instanceMatrix.needsUpdate = true;
      }
  };
  // a thin sheet over the block: what the pointer meets, and its light
  const t = B.tier,
    n = 14,
    P = [],
    Q = [],
    I = [],
    d0 = t.d0 - 0.4,
    d1 = t.d0 + (t.rows - 1) * t.pitch + 0.4;
  for (let j = 0; j <= 1; j++)
    for (let i = 0; i <= n; i++) {
      const w = B.t1 - B.t0,
        tt =
          B.t0 +
          w * ((t.inset || 0.045) + (1 - 2 * (t.inset || 0.045)) * (i / n)),
        p = at(t.um, tt, j ? d1 : d0);
      P.push(p.x, (j ? rowY(t, t.rows - 1) : t.h0) + (st ? 1.85 : 1.45), p.z);
      Q.push(i / n, j);
    }
  for (let i = 0; i < n; i++)
    I.push(i, i + 1, i + n + 1, i + 1, i + n + 2, i + n + 1);
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(P, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(Q, 2));
  g.setAttribute(
    "normal",
    new T.Float32BufferAttribute(new Float32Array(P.length), 3),
  );
  g.setIndex(I);
  B.pu = {
    uH: { value: 0 },
    uAcc: { value: ACC },
    uW: { value: Math.hypot(P[0] - P[n * 3], P[2] - P[n * 3 + 2]) },
    uD: { value: d1 - d0 },
  };
  B.pick = new T.Mesh(
    g,
    mat(
      PV,
      `varying vec3 vP,vN; varying vec2 vU; uniform float uH,uW,uD; uniform vec3 uAcc; void main(){ vec2 e=min(vU,1.-vU)*vec2(uW,uD); float d=min(e.x,e.y); float l=smoothstep(.22,.10,d); gl_FragColor=vec4(uAcc*uH*(l*.95+.15+.10*smoothstep(1.6,0.,d)),1.); }`,
      B.pu,
      {
        transparent: true,
        blending: T.AdditiveBlending,
        depthWrite: false,
        side: T.DoubleSide,
      },
    ),
  );
  B.pick.userData.b = B;
  B.pick.renderOrder = 5;
  scene.add(B.pick);
}
export const LIFT = 0.42;
export const ACC = new T.Color("#d4ff3a");
// ---------- stage, rig, screens, beams, phones
export function show(scene, blocks, lite) {
  const add = (g, m, p) => {
      const o = new T.Mesh(g, m);
      if (p) o.position.set(...p);
      scene.add(o);
      return o;
    },
    D = STAGE.d,
    H = STAGE.h,
    side = { side: T.DoubleSide };
  add(
    disc(0, D, H),
    mat(
      PV,
      `varying vec3 vP,vN; varying vec2 vU; void main(){ vec3 V=normalize(cameraPosition-vP), n=vec3(0.,1.,0.), R=reflect(-V,n); float x=vP.x, z=vP.z; vec2 g=abs(fract(vec2(x/1.22,z/2.44))-.5); float seam=smoothstep(.492,.499,max(g.x,g.y)); vec3 c=vec3(.030,.030,.036)*(1.-.6*seam)*arena(vP,n)*3.; vec3 q=vP+R*(10.-vP.y)/max(.05,R.y); float rr=length(q.xz*vec2(.8,1.1)); c+=mix(uC,uA,.25)*uOn*.16*smoothstep(3.2,.0,abs(rr-6.8))*step(0.,R.y); float sp=exp(-dot(vP.xz,vP.xz)*.16); c+=vec3(1.,.95,.88)*sp*.20*uOn; gl_FragColor=vec4(haze(c,vP),1.); }`,
    ),
  );
  add(
    band(
      0,
      [
        [D, H],
        [D, 0.02],
      ]
        .reverse()
        .map(([d, y]) => [d, y])
        .reverse(),
    ),
    plain("#0c0c10", 0.1, 0, side),
  );
  const edge = mat(
    PV,
    `varying vec3 vP,vN; void main(){ float a=atan(vP.z,vP.x); float s=.55+.45*sin(a*8.-uT*2.); gl_FragColor=vec4(haze(mix(uC,vec3(1.),.35)*s*(.1+2.*uOn),vP),1.); }`,
    {},
    side,
  );
  add(
    band(0, [
      [D + 0.02, H - 0.02],
      [D + 0.02, H - 0.12],
    ]),
    edge,
  );
  add(
    band(0, [
      [D + 0.05, 0.5],
      [D + 0.05, 0.44],
    ]),
    edge,
  );
  const blk = plain("#101116", 0.5),
    met = plain("#5a5c66", 0.8),
    dark = plain("#08080b", 0.3),
    brass = plain("#b98a35", 1.2);
  const box = (w, h, d, x, y, z, ry = 0, rx = 0, m = blk) => {
      const o = add(new T.BoxGeometry(w, h, d), m, [x, y, z]);
      o.rotation.set(rx, ry, 0, "YXZ");
      return o;
    },
    cyl = (a, b, h, x, y, z, m = blk, n = 24) =>
      add(new T.CylinderGeometry(a, b, h, n), m, [x, y, z]);
  // rails: in front of the stage, and the gold one that closes the ring
  const rail = (d, y, m) =>
    (add(
      band(0, [
        [d, 0.02],
        [d, y],
      ]),
      m,
    ).material.side = T.DoubleSide);
  rail(-13.5, 1.0, plain("#121318", 0.3));
  rail(-9.55, 1.0, plain("#1b1a16", 0.3));
  const gold = () =>
    mat(
      PV,
      `varying vec3 vP,vN; varying vec2 vU; void main(){ float s=.7+.3*sin(vU.x*70.-uT*1.6); gl_FragColor=vec4(haze(vec3(1.,.60,.16)*s*(.12+1.15*uOn),vP),1.); }`,
      {},
      side,
    );
  add(
    band(0, [
      [-9.55, 0.96],
      [-9.55, 1.06],
      [-9.47, 1.06],
      [-9.47, 0.96],
    ]),
    gold(),
  );
  {
    const V = blocks.filter((b) => b.tier.kind === "vip"),
      all = V.flatMap((b) => b.seats),
      M = new T.Matrix4(),
      so = new T.InstancedMesh(
        GEO.sofa,
        instanced(plain("#cfc3b0", 0.05)),
        all.length,
      );
    all.forEach((s, i) => {
      M.makeRotationY(s.a);
      M.setPosition(s.x, s.y, s.z);
      so.setMatrixAt(i, M);
    });
    so.frustumCulled = false;
    scene.add(so);
    const put = (geo, m, list) => {
      const o = new T.InstancedMesh(geo, instanced(m), V.length * list.length);
      let k = 0;
      const e = new T.Object3D();
      for (const b of V)
        for (const [u, y, out] of list) {
          e.position.set(
            b.o.x + b.o.nz * u - b.o.nx * out,
            y,
            b.o.z - b.o.nx * u - b.o.nz * out,
          );
          e.rotation.y = b.o.f;
          e.updateMatrix();
          o.setMatrixAt(k++, e.matrix);
        }
      o.frustumCulled = false;
      scene.add(o);
    };
    put(new T.BoxGeometry(6.3, 1.16, 3.5), plain("#17171c", 0.35), [
      [0, 0.6, 0.85],
    ]);
    put(new T.BoxGeometry(6.1, 0.03, 3.3), plain("#3a2f2a", 0.05), [
      [0, 1.185, 0.85],
    ]);
    put(new T.BoxGeometry(6.34, 0.05, 3.54), gold(), [[0, 1.1, 0.85]]);
    put(new T.BoxGeometry(1.5, 0.05, 0.7), plain("#101015", 1.0), [
      [0, 1.62, 1.35],
    ]);
    put(new T.BoxGeometry(1.2, 0.36, 0.45), plain("#24201d", 0.1), [
      [0, 1.4, 1.35],
    ]);
    put(new T.CylinderGeometry(0.045, 0.05, 0.3, 10), plain("#1f5a3a", 1.4), [
      [-0.4, 1.8, 1.3],
      [0.12, 1.8, 1.45],
    ]);
    put(new T.CylinderGeometry(0.035, 0.028, 0.13, 8), plain("#cfe2ea", 1.6), [
      [-0.15, 1.71, 1.2],
      [0.4, 1.71, 1.25],
      [0.55, 1.71, 1.5],
      [-0.62, 1.71, 1.5],
    ]);
    put(
      new T.SphereGeometry(0.075, 12, 8),
      mat(
        PV,
        `varying vec3 vP,vN; varying vec2 vU; void main(){ gl_FragColor=vec4(haze(vec3(1.,.62,.28)*(.5+1.1*uOn),vP),1.); }`,
      ),
      [[0, 1.72, 1.35]],
    );
  }
  // floor monitors around the edge
  for (let i = 0; i < 12; i++) {
    const p = at(0, (i + 0.5) / 12, D - 0.75),
      s = new T.Shape([
        new T.Vector2(-0.24, 0),
        new T.Vector2(0.24, 0),
        new T.Vector2(0.24, 0.13),
        new T.Vector2(-0.12, 0.36),
        new T.Vector2(-0.24, 0.3),
      ]),
      g = new T.ExtrudeGeometry(s, { depth: 0.62, bevelEnabled: false });
    g.translate(0, 0, -0.31);
    const o = add(g, blk, [p.x, H, p.z]);
    o.rotation.y = Math.atan2(p.nx, p.nz) + Math.PI / 2;
  }
  // drums
  const dx = -5.4,
    dz = 0;
  cyl(1.5, 1.5, 0.3, dx, H + 0.15, dz, dark, 40);
  const dy = H + 0.3;
  const kick = cyl(
    0.3,
    0.3,
    0.42,
    dx + 0.45,
    dy + 0.32,
    dz,
    plain("#7a1622", 0.9),
  );
  kick.rotation.z = Math.PI / 2;
  for (const [x, z, r, y, h] of [
    [0.35, 0.33, 0.17, 0.78, 0.2],
    [0.35, -0.3, 0.16, 0.78, 0.18],
    [-0.1, -0.62, 0.22, 0.52, 0.36],
    [-0.05, 0.5, 0.18, 0.62, 0.14],
  ])
    cyl(r, r, h, dx + x, dy + y, dz + z, plain("#7a1622", 0.9));
  for (const [x, z, y, r] of [
    [0.5, 0.75, 1.22, 0.26],
    [0.45, -0.8, 1.28, 0.28],
    [-0.2, 0.92, 0.95, 0.2],
  ]) {
    const o = cyl(r, r, 0.012, dx + x, dy + y, dz + z, brass, 32);
    o.rotation.z = 0.2;
    cyl(0.012, 0.012, y, dx + x, dy + y / 2, dz + z, met, 6);
  }
  // keys, amps, stands
  for (const [x, z, a] of [
    [4.6, -1.9, -2.5],
    [4.9, 1.9, -0.7],
  ]) {
    box(1.25, 0.09, 0.34, x, H + 0.92, z, a);
    box(1.05, 0.08, 0.3, x, H + 1.12, z, a);
    box(
      0.05,
      0.9,
      0.05,
      x - 0.3 * Math.cos(a),
      H + 0.45,
      z + 0.3 * Math.sin(a),
      a,
      0,
      met,
    );
    box(
      0.05,
      0.9,
      0.05,
      x + 0.3 * Math.cos(a),
      H + 0.45,
      z - 0.3 * Math.sin(a),
      a,
      0,
      met,
    );
  }
  for (const [x, z, a] of [
    [-2.6, -3.1, 3.1],
    [2.4, -3.2, 3.1],
    [-2.8, 3.1, 0],
    [2.6, 3.1, 0],
  ]) {
    box(0.7, 0.6, 0.32, x, H + 0.3, z, a);
    box(0.7, 0.24, 0.3, x, H + 0.73, z, a, 0, dark);
  }
  // figures: shapes in the light, no one in particular
  const limb = (g, a, b, r0, r1, m) => {
    const A = new T.Vector3(...a),
      B = new T.Vector3(...b),
      L = A.distanceTo(B),
      o = new T.Mesh(new T.CapsuleGeometry(1, 1, 6, 12), m);
    o.geometry = new T.CylinderGeometry(r1, r0, L, 12);
    o.position.copy(A).add(B).multiplyScalar(0.5);
    o.quaternion.setFromUnitVectors(
      new T.Vector3(0, 1, 0),
      B.clone().sub(A).normalize(),
    );
    g.add(o);
    for (const [p, r] of [
      [A, r0],
      [B, r1],
    ]) {
      const s = new T.Mesh(new T.SphereGeometry(r, 12, 8), m);
      s.position.copy(p);
      g.add(s);
    }
  };
  const figure = (x, y, z, a, pose, cloth = "#14151b") => {
    const g = new T.Group(),
      c = plain(cloth, 0.08),
      k = plain("#8a5a40", 0.05),
      h = plain("#0d0a08", 0.1),
      sh = plain("#c9c7c2", 0.1);
    g.position.set(x, y, z);
    g.rotation.y = a;
    limb(g, [-0.13, 0.06, 0.03], [-0.11, 0.5, 0.03], 0.06, 0.075, c);
    limb(g, [-0.11, 0.5, 0.03], [-0.09, 0.93, 0], 0.075, 0.095, c);
    limb(g, [0.17, 0.06, -0.06], [0.14, 0.5, 0], 0.06, 0.075, c);
    limb(g, [0.14, 0.5, 0], [0.09, 0.93, 0], 0.075, 0.095, c);
    for (const [fx, fz] of [
      [-0.13, 0.09],
      [0.17, 0],
    ]) {
      const s = new T.Mesh(new T.SphereGeometry(0.075, 12, 8), sh);
      s.scale.set(0.75, 0.6, 1.9);
      s.position.set(fx, 0.045, fz);
      g.add(s);
    }
    const t = new T.Mesh(
      new T.LatheGeometry(
        [
          [0.001, 0.86],
          [0.15, 0.87],
          [0.165, 1.0],
          [0.17, 1.15],
          [0.2, 1.33],
          [0.19, 1.42],
          [0.12, 1.485],
          [0.05, 1.52],
        ].map((p) => new T.Vector2(...p)),
        24,
      ),
      c,
    );
    t.scale.set(1.1, 1, 0.68);
    g.add(t);
    limb(g, [0, 1.48, 0.01], [0, 1.57, 0.02], 0.052, 0.048, k);
    const hd = new T.Mesh(new T.SphereGeometry(0.1, 20, 16), k);
    hd.scale.set(0.86, 1.18, 1);
    hd.position.set(0, 1.665, 0.03);
    g.add(hd);
    const hr = new T.Mesh(new T.SphereGeometry(0.106, 20, 16), h);
    hr.scale.set(0.9, 1.05, 1);
    hr.position.set(0, 1.7, 0.008);
    g.add(hr);
    for (const [s, e, w] of pose) {
      limb(g, s, e, 0.058, 0.048, c);
      limb(g, e, w, 0.046, 0.036, c);
      const m = new T.Mesh(new T.SphereGeometry(0.045, 10, 8), k);
      m.position.set(...w);
      g.add(m);
    }
    scene.add(g);
    return g;
  };
  const L = [-0.2, 1.4, 0],
    RR = [0.2, 1.4, 0];
  const singer = figure(
    0.4,
    H,
    0.6,
    0.3,
    [
      [L, [-0.34, 1.2, 0.16], [-0.07, 1.52, 0.2]],
      [RR, [0.5, 1.42, 0.05], [0.68, 1.66, 0.1]],
    ],
    "#1a1b24",
  );
  const mic = new T.Mesh(new T.CylinderGeometry(0.02, 0.014, 0.2, 10), dark);
  mic.position.set(-0.04, 1.57, 0.2);
  mic.rotation.x = 1.0;
  singer.add(mic);
  cyl(0.012, 0.012, 1.5, 1.7, H + 0.75, 1.0, met, 8);
  cyl(0.15, 0.16, 0.03, 1.7, H + 0.015, 1.0, dark);
  figure(dx - 0.55, dy - 0.32, dz, Math.PI / 2, [
    [L, [-0.32, 1.15, 0.2], [-0.1, 1.05, 0.48]],
    [RR, [0.34, 1.2, 0.2], [0.2, 1.3, 0.5]],
  ]);
  for (const [x, z, a] of [
    [-2.5, 1.9, 0.2],
    [2.3, -1.9, 2.9],
  ]) {
    const g = figure(x, H, z, a, [
        [L, [-0.4, 1.15, 0.12], [-0.42, 1.2, 0.36]],
        [RR, [0.36, 1.12, 0.06], [0.1, 1.05, 0.2]],
      ]),
      m = plain("#7a2f12", 1),
      b = new T.Mesh(new T.SphereGeometry(0.17, 18, 12), m);
    b.scale.set(1.25, 0.95, 0.25);
    b.position.set(0.06, 1.03, 0.17);
    b.rotation.z = -0.25;
    g.add(b);
    const n = new T.Mesh(new T.BoxGeometry(0.62, 0.045, 0.03), dark);
    n.position.set(-0.36, 1.15, 0.24);
    n.rotation.set(0, 0.2, -0.25);
    g.add(n);
  }
  figure(4.95, H, -2.3, 0.6, [
    [L, [-0.3, 1.1, 0.12], [-0.2, 1.0, 0.4]],
    [RR, [0.3, 1.1, 0.12], [0.2, 1.0, 0.4]],
  ]);
  figure(5.2, H, 2.35, 2.45, [
    [L, [-0.3, 1.1, 0.12], [-0.2, 1.0, 0.4]],
    [RR, [0.3, 1.1, 0.12], [0.2, 1.0, 0.4]],
  ]);
  // rig: round truss, screens, speakers
  const rig = new T.Group(),
    air = new T.Group();
  scene.add(rig, air);
  const RY = 13.2,
    tr = (r, y, k = 0.035) => {
      const o = new T.Mesh(new T.TorusGeometry(r, k, 6, 90), met);
      o.rotation.x = Math.PI / 2;
      o.position.y = y;
      rig.add(o);
    };
  for (const r of [7.2, 7.7]) for (const y of [RY, RY + 0.5]) tr(r, y);
  {
    const g = new T.CylinderGeometry(0.02, 0.02, 1, 5),
      n = 150,
      m = new T.InstancedMesh(
        g,
        mat(
          `varying vec3 vP,vN; varying vec2 vU; void main(){ vec4 w=instanceMatrix*vec4(position,1.); vP=w.xyz; vN=normalize(mat3(instanceMatrix)*normal); vU=uv; gl_Position=projectionMatrix*viewMatrix*w; }`,
          PF,
          {
            uCol: { value: new T.Color("#5a5c66") },
            uGloss: { value: 0.5 },
            uGlow: { value: 0 },
          },
        ),
        n * 2,
      ),
      M = new T.Matrix4(),
      q = new T.Quaternion(),
      u = new T.Vector3(0, 1, 0);
    for (let i = 0; i < n; i++)
      for (let j = 0; j < 2; j++) {
        const a = (i / n) * 6.2832,
          b = ((i + 1) / n) * 6.2832,
          r = j ? 7.7 : 7.2,
          A = new T.Vector3(
            Math.cos(a) * r,
            i % 2 ? RY : RY + 0.5,
            Math.sin(a) * r,
          ),
          B = new T.Vector3(
            Math.cos(b) * r,
            i % 2 ? RY + 0.5 : RY,
            Math.sin(b) * r,
          ),
          l = A.distanceTo(B);
        q.setFromUnitVectors(u, B.clone().sub(A).normalize());
        M.compose(A.add(B).multiplyScalar(0.5), q, new T.Vector3(1, l, 1));
        m.setMatrixAt(i * 2 + j, M);
      }
    m.frustumCulled = false;
    rig.add(m);
  }
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * 6.2832;
    const o = new T.Mesh(new T.CylinderGeometry(0.015, 0.015, 15, 4), met);
    o.position.set(Math.cos(a) * 7.45, RY + 8, Math.sin(a) * 7.45);
    rig.add(o);
  }
  // four curved screens
  const scr = mat(
    PV,
    `varying vec3 vP,vN; varying vec2 vU; float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h1(dot(i,vec2(1.,57.))),h1(dot(i+vec2(1.,0.),vec2(1.,57.))),f.x),mix(h1(dot(i+vec2(0.,1.),vec2(1.,57.))),h1(dot(i+1.,vec2(1.,57.))),f.x),f.y);} void main(){ vec2 u=vU; vec2 p=vec2(u.x*2.4,u.y); float t=uT*.35; float a=n2(p*2.2+vec2(t,-t*.6)), b=n2(p*4.5+vec2(a*2.4-t,a*1.7+t*.5)); float w=smoothstep(.35,.9,b); float ln=pow(.5+.5*sin((b*3.2+u.y*1.3-t*1.6)*12.),5.); vec3 c=mix(uC*.35,uA*1.1,w)+ln*mix(uB,vec3(1.),.4)*.55; float col=floor(u.x*44.); float e=step(u.y,.06+.34*abs(sin(col*1.9+uT*2.7)*sin(col*.6-uT*1.7))); c=mix(c,vec3(1.)*(.6+.4*u.y),e*.55*step(.18,fract(u.x*44.))); vec2 g=abs(fract(u*vec2(210.,84.))-.5); c*=.72+.45*smoothstep(.5,.2,max(g.x,g.y)); float d=min(min(u.x,1.-u.x)*2.4,min(u.y,1.-u.y)); c*=smoothstep(0.,.012,d); gl_FragColor=vec4(haze(c*(.05+uOn*1.05),vP),1.); }`,
    {},
  );
  for (let i = 0; i < 4; i++) {
    const w = 1.12,
      a0 = (i * Math.PI) / 2 - w / 2,
      g = new T.CylinderGeometry(5.6, 5.0, 3.1, 40, 1, true, a0, w),
      o = new T.Mesh(g, scr);
    o.position.y = 10.6;
    rig.add(o);
    const bk = new T.Mesh(
      new T.CylinderGeometry(5.5, 4.9, 3.24, 40, 1, true, a0 - 0.01, w + 0.02),
      plain("#0b0b0f", 0.1, 0, { side: T.BackSide }),
    );
    bk.position.y = 10.6;
    rig.add(bk);
  }
  const spk = [];
  for (let i = 0; i < 6; i++) {
    const a = ((i + 0.5) / 6) * 6.2832,
      x = Math.cos(a) * 9.6,
      z = Math.sin(a) * 8.6;
    for (let k = 0; k < 10; k++) {
      const o = new T.Object3D(),
        tl = k * k * 0.0042;
      o.position.set(
        x - Math.cos(a) * k * k * 0.011,
        14.4 - k * 0.3,
        z - Math.sin(a) * k * k * 0.011,
      );
      o.rotation.set(tl, Math.PI / 2 - a, 0, "YXZ");
      o.updateMatrix();
      spk.push(o.matrix.clone());
    }
    const c = new T.Mesh(new T.CylinderGeometry(0.02, 0.02, 12, 4), met);
    c.position.set(x, 20.5, z);
    rig.add(c);
  }
  const sp = new T.InstancedMesh(
    new T.BoxGeometry(1.05, 0.275, 0.6),
    instanced(plain("#101116", 0.5)),
    spk.length,
  );
  spk.forEach((m, i) => sp.setMatrixAt(i, m));
  sp.frustumCulled = false;
  rig.add(sp);
  // moving heads and their beams
  const BV = `varying vec3 vP,vN; varying float vA; void main(){ vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; vN=normalize(mat3(modelMatrix)*normal); vA=uv.y; gl_Position=projectionMatrix*viewMatrix*w; }`;
  const bg = new T.CylinderGeometry(0.09, 2.15, 26, 28, 1, true);
  bg.translate(0, -13, 0);
  const beams = [];
  for (let i = 0; i < NS; i++) {
    const a = (i / NS) * 6.2832,
      col = { value: U.uSC.value[i] },
      m = mat(
        BV,
        `varying vec3 vP,vN; varying float vA; uniform vec3 uCo; void main(){ vec3 V=normalize(cameraPosition-vP); float f=pow(abs(dot(normalize(vN),V)),2.2); float k=1.-vA; float s=.75+.25*sin(vP.x*.9+vP.y*1.3-uT*.6)*sin(vP.z*.8+uT*.4); gl_FragColor=vec4(uCo*f*s*uOn*(.34/(1.+k*7.)+.012)*(1.-smoothstep(.75,1.,k)),1.); }`,
        { uCo: col },
        {
          transparent: true,
          blending: T.AdditiveBlending,
          depthWrite: false,
          side: T.DoubleSide,
        },
      ),
      b = new T.Mesh(bg, m),
      p = new T.Vector3(Math.cos(a) * 7.45, RY - 0.35, Math.sin(a) * 7.45);
    b.position.copy(p);
    b.frustumCulled = false;
    b.renderOrder = 6;
    air.add(b);
    U.uSP.value[i].copy(p);
    const hd = new T.Mesh(new T.CylinderGeometry(0.17, 0.13, 0.42, 14), blk);
    hd.position.copy(p);
    rig.add(hd);
    const ln = new T.Mesh(
      new T.CircleGeometry(0.15, 20),
      mat(
        PV,
        `varying vec3 vP,vN; varying vec2 vU; uniform vec3 uCo; void main(){ gl_FragColor=vec4(uCo*uOn*5.,1.); }`,
        { uCo: col },
        side,
      ),
    );
    rig.add(ln);
    beams.push({ b, hd, ln, a, p });
  }
  const gl0 = new T.PlaneGeometry(1, 1),
    gm = beams.map((q, i) => {
      const o = new T.Mesh(
        gl0,
        mat(
          `varying vec2 vU; uniform float uS; void main(){ vU=uv; vec4 m=viewMatrix*vec4(modelMatrix[3].xyz,1.); m.xy+=position.xy*uS; gl_Position=projectionMatrix*m; }`,
          `varying vec2 vU; uniform vec3 uCo; uniform float uF; void main(){ vec2 p=(vU-.5)*2.; float d=length(p); float a=exp(-d*d*26.)*1.4+.16*exp(-d*d*5.)+.35*exp(-abs(p.y)*46.)*exp(-p.x*p.x*7.); gl_FragColor=vec4(uCo*a*uOn*uF*smoothstep(1.,.7,d),1.); }`,
          {
            uCo: { value: U.uSC.value[i] },
            uS: { value: 4.2 },
            uF: { value: 0 },
          },
          {
            transparent: true,
            blending: T.AdditiveBlending,
            depthWrite: false,
          },
        ),
      );
      o.frustumCulled = false;
      o.renderOrder = 8;
      air.add(o);
      return o;
    });
  const NF = 40,
    fm = new T.InstancedMesh(
      new T.CylinderGeometry(0.4, 0.035, 17, 10, 1, true).translate(0, 8.5, 0),
      mat(
        `varying vec3 vP,vN; varying float vA; void main(){ vec4 w=instanceMatrix*vec4(position,1.); vP=w.xyz; vN=normalize(mat3(instanceMatrix)*normal); vA=uv.y; gl_Position=projectionMatrix*viewMatrix*w; }`,
        `varying vec3 vP,vN; varying float vA; void main(){ vec3 V=normalize(cameraPosition-vP); float f=pow(abs(dot(normalize(vN),V)),2.); gl_FragColor=vec4(mix(uB,vec3(1.,.9,.7),.5)*f*uFan*uOn*.42*exp(-vA*3.2)*(1.-vA),1.); }`,
        {},
        {
          transparent: true,
          blending: T.AdditiveBlending,
          depthWrite: false,
          side: T.DoubleSide,
        },
      ),
      NF,
    ),
    FM = new T.Matrix4(),
    FQ = new T.Quaternion();
  fm.frustumCulled = false;
  fm.renderOrder = 6;
  scene.add(fm);
  const fanTick = (t) => {
      fm.visible = U.uFan.value > 0.01;
      if (!fm.visible) return;
      for (let i = 0; i < NF; i++) {
        const p = at(8, i / NF, 0.4),
          l = 0.32 + 0.22 * Math.sin(t * 0.7 + i * 0.63);
        dir.set(p.nx * l, 1, p.nz * l).normalize();
        FQ.setFromUnitVectors(up1, dir);
        FM.compose(new T.Vector3(p.x, 1.1, p.z), FQ, one1);
        fm.setMatrixAt(i, FM);
      }
      fm.instanceMatrix.needsUpdate = true;
    },
    up1 = new T.Vector3(0, 1, 0),
    one1 = new T.Vector3(1, 1, 1);
  // key light on the singer from above
  const kb = new T.Mesh(
    new T.CylinderGeometry(0.12, 1.25, 11.6, 32, 1, true),
    mat(
      BV,
      `varying vec3 vP,vN; varying float vA; void main(){ vec3 V=normalize(cameraPosition-vP); float f=pow(abs(dot(normalize(vN),V)),2.); gl_FragColor=vec4(vec3(1.,.95,.86)*f*uOn*(.05+.20*vA*vA),1.); }`,
      {},
      {
        transparent: true,
        blending: T.AdditiveBlending,
        depthWrite: false,
        side: T.DoubleSide,
      },
    ),
  );
  kb.position.set(0.4, H + 5.8, 0.6);
  kb.renderOrder = 6;
  air.add(kb);
  // phones in the crowd
  const r = rng(5),
    P = [],
    S = [];
  for (const B of blocks)
    for (const s of B.taken)
      if (r() < (lite ? 0.12 : 0.2)) {
        P.push(
          s.x + Math.sin(s.a) * 0.25,
          s.y + (s.b.tier.kind === "stand" ? 1.92 : 1.5),
          s.z + Math.cos(s.a) * 0.25,
        );
        S.push(r());
      }
  const pg = new T.BufferGeometry();
  pg.setAttribute("position", new T.Float32BufferAttribute(P, 3));
  pg.setAttribute("sd", new T.Float32BufferAttribute(S, 1));
  const pts = new T.Points(
    pg,
    new T.ShaderMaterial({
      uniforms: { ...U, uPx: { value: 1 } },
      vertexShader: `attribute float sd; uniform float uT,uPhones,uPx,uOn; varying float vB; void main(){ vec3 p=position; p.x+=.12*sin(uT*1.55+sd*6.); p.y+=.05*sin(uT*3.+sd*9.); vec4 m=viewMatrix*vec4(p,1.); vB=step(sd,uPhones)*(.6+.4*sin(uT*2.+sd*50.))*uOn; gl_Position=projectionMatrix*m; gl_PointSize=uPx*clamp(150./-m.z,1.6,26.)*step(.01,vB); }`,
      fragmentShader: `varying float vB; void main(){ float d=length(gl_PointCoord-.5); float a=exp(-d*d*42.)+.18*exp(-d*d*12.); gl_FragColor=vec4(vec3(.86,.93,1.)*a*vB*1.5*smoothstep(.5,.4,d),1.); }`,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  );
  pts.frustumCulled = false;
  pts.renderOrder = 7;
  scene.add(pts);
  const ln0 = new T.Vector3(),
    dir = new T.Vector3(),
    dn = new T.Vector3(0, -1, 0),
    C1 = new T.Color(),
    W = new T.Color("#fff3e2");
  return {
    rig,
    air,
    pts,
    tick(t, cam) {
      fanTick(t);
      for (let i = 0; i < NS; i++) {
        const q = beams[i],
          sw = Math.sin(t * 0.42 + i * 1.257) * 0.55,
          el = -0.62 + 0.42 * Math.sin(t * 0.33 + (i % 2) * Math.PI + i * 0.3),
          a = q.a + sw;
        dir
          .set(
            Math.cos(a) * Math.cos(el),
            Math.sin(el),
            Math.sin(a) * Math.cos(el),
          )
          .normalize();
        if (i % 5 === 0)
          dir.set(0.4 - q.p.x, H + 1 - q.p.y, 0.6 - q.p.z).normalize();
        U.uSD.value[i].copy(dir);
        q.b.quaternion.setFromUnitVectors(dn, dir);
        q.hd.quaternion.copy(q.b.quaternion);
        q.ln.position.copy(q.p).addScaledVector(dir, 0.23);
        q.ln.lookAt(
          q.ln.position.x + dir.x,
          q.ln.position.y + dir.y,
          q.ln.position.z + dir.z,
        );
        C1.copy(i % 2 ? U.uC.value : U.uB.value).lerp(W, i % 5 ? 0.25 : 0.8);
        U.uSC.value[i].copy(C1);
        gm[i].position.copy(q.ln.position);
        ln0.copy(cam).sub(q.p).normalize();
        gm[i].material.uniforms.uF.value =
          0.25 + 1.6 * Math.max(0, ln0.dot(dir)) ** 3;
      }
    },
  };
}
