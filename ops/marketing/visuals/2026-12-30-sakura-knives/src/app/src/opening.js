// The opening: petals hang in the dark, a knife crosses, time slows while the light runs along it, and what it cut falls apart.
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)),
  mix = (a, b, t) => a + (b - a) * t,
  sm = (a, b, x) => {
    const t = clamp((x - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
  };
export const LEN = 4.8,
  WORDS = 3.15;
// place of the tip (in half lengths of the cut) and slowed time, both by real time
const KEY = [
    [0, -1.25, 5],
    [0.45, 0.3, 0.8],
    [1.2, 0.62, 0.7],
    [1.65, 3.9, 9],
  ],
  TIP = [],
  SLOW = [];
for (let i = 0, tau = 0; i <= LEN * 240; i++) {
  const t = i / 240;
  let k = KEY.findIndex((q, j) => j && t <= q[0]);
  let s;
  if (k < 0) s = 3.9 + (t - 1.65) * 9;
  else {
    const [t0, a, m] = KEY[k - 1],
      [t1, b, n] = KEY[k],
      h = t1 - t0,
      u = (t - t0) / h;
    s =
      (2 * u ** 3 - 3 * u * u + 1) * a +
      (u ** 3 - 2 * u * u + u) * h * m +
      (3 * u * u - 2 * u ** 3) * b +
      (u ** 3 - u * u) * h * n;
  }
  TIP.push(s);
  SLOW.push(tau);
  tau +=
    (1 -
      0.91 * sm(0.4, 0.58, t) +
      0.6 * sm(1.2, 1.4, t) -
      0.55 * sm(1.5, 1.7, t) +
      1.05 * sm(2.2, 2.7, t)) /
    240; // slow twice: along the blade, and again on what it cut
}
const read = (a, t) => a[clamp(Math.round(t * 240), 0, a.length - 1)];

const VS = `#version 300 es
precision highp float; layout(location=0) in vec3 p; layout(location=1) in vec3 nr; layout(location=2) in vec2 uv; layout(location=3) in vec4 a; layout(location=4) in vec4 b; layout(location=5) in vec4 c;
uniform vec2 asp,C,dir,pan; uniform float tau,live,ph; out vec2 q; out vec3 N; out float d,dt,sd,sh,bl; out vec2 at;
vec3 rot(vec3 v,vec3 k,float g){return v*cos(g)+cross(k,v)*sin(g)+k*dot(k,v)*(1.-cos(g));}
vec3 mid(float t){ vec3 m=a.xyz+vec3(sin((t+ph)*.8+c.y*6.3)*.05,cos((t+ph)*.6+c.y*9.)*.03,0.);
  if(live>.5){ float k=.75+.5*(m.z+1.); m.xy+=pan*k+vec2(-.045,-.06)*k*t; vec2 B=vec2(asp.x*1.35+.2,1.45); m.xy=mod(m.xy+B,2.*B)-B; } else m.y-=.05*t; return m; }
float per(float z){return 1./(1.-z*.28);}
void main(){
  vec2 n=vec2(-dir.y,dir.x); float cut=abs(c.w); dt=live>.5?0.:max(tau-c.z,0.); sd=c.w; if(live>.5||cut<.5) sd=0.;
  if(sd<0.&&dt<=0.){gl_Position=vec4(9.);return;}
  vec3 v=p*a.w, k=normalize(b.xyz), m0=mid(tau-dt); float g0=b.w+c.x*(tau+ph-dt); vec3 w0=rot(v,k,g0)+m0; d=dot(w0.xy*per(w0.z)-C,n);
  float side=sd!=0.?sd:sign(dot(m0.xy*per(m0.z)-C,n)); if(live>.5) side=0.;
  vec3 m=mid(tau); float e=.6+.8*fract(c.y*7.7), turn=side*(dt*1.2+dt*dt*2.2)*(e-.5); vec3 w=rot(v,k,g0+c.x*dt+turn); N=rot(nr,k,g0+c.x*dt+turn);
  m.xy+=side*n*(.022*min(dt*14.,1.)+.10*dt+1.15*e*dt*dt)+dir*(.30*dt+.9*dt*dt)*(e-.35)*abs(side); m.z+=abs(side)*dt*dt*.5*(e-.8);
  w+=m; float z=per(min(w.z,2.6)); at=w.xy*z; q=uv; sh=clamp(a.z*.5+.5,0.,1.); bl=abs(a.z-.05)*abs(a.z-.05); gl_Position=vec4(at/asp,clamp(-(m.z+(w.z-m.z)*.5)*.28,-.95,.95),1.);
}`;
const FS = `#version 300 es
precision highp float; in vec2 q; in vec3 N; in float d,dt,sd,sh,bl; in vec2 at; out vec4 o; uniform float live,glow,dim,up,core; uniform vec2 tip,asp;
void main(){
  float cutA=1.; if(sd!=0.&&dt>0.){ cutA=clamp(d*sd/max(fwidth(d),1e-5)+.5,0.,1.); if(cutA<=0.) discard; }
  float u=q.x,v=q.y,e=min((1.-abs(u))*.5*sin(3.1416*clamp(v,.03,.93)),min(v*1.4,(1.-v)*.8)), al=smoothstep(0.,.012+.34*bl,e);
  al*=cutA; float ve=sin(u/(v+.28)*19.+sin(v*9.)*.6)*.5+.5; float r=clamp(v+(ve-.5)*.10,0.,1.);
  vec3 c=mix(vec3(.62,.085,.18),vec3(.86,.38,.48),smoothstep(0.,.22,r)); c=mix(c,vec3(.94,.63,.70),smoothstep(.16,.55,r)); c=mix(c,vec3(.95,.74,.78),smoothstep(.5,1.,r));
  vec3 n=normalize(N); float l=dot(n,normalize(vec3(-.55,.62,.56))); n*=sign(n.z+1e-4); float f=dot(n,normalize(vec3(-.55,.62,.56))); float lit=.10+.80*max(f,0.)+.34*max(-f,0.); if(live>.5) lit=.42+.5*lit;
  float near=exp(-dot(at-tip,at-tip)*1.6)*glow, dp=live>.5?mix(.3,1.,sh):mix(.012,1.,pow(smoothstep(.0,.72,sh),1.7)); float side=live>.5?1.:mix(.16,1.12,smoothstep(1.25,-.75,at.x/asp.x-at.y*.45));
  vec3 h=c*lit*dp*(dim*side*vec3(1.,.90,.86)+near*vec3(1.15,1.08,1.1)); h*=mix(vec3(1.,.72,.80),vec3(1.),dp);
  if(sd!=0.) h+=vec3(1.,.80,.86)*(exp(-abs(d)*230.)*1.7+exp(-abs(d)*30.)*.16)*exp(-dt*3.2)*step(1e-4,dt);
  if(live>.5){ float t=up>.5?smoothstep(.05,-.25,at.y):smoothstep(-.02,.35,at.x/asp.x)*smoothstep(.02,-.25,at.y); al*=1.-.92*t; }
  if(core>.5?al<.96:core<-.5&&al>=.96||al<.004) discard; h=h*(2.51*h+.03)/(h*(2.43*h+.59)+.14); h=mix(h*12.92,1.055*pow(max(h,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,h)); o=vec4(h*al,al);
}`;
const KV = `#version 300 es
uniform vec2 asp,C,dir; uniform float s,len; out vec2 uv; void main(){ vec2 k=vec2(gl_VertexID&1,gl_VertexID>>1); uv=k; vec2 l=vec2((k.x-.957)*len+s,(k.y-.567)*len/6.); vec2 p=C+dir*l.x+vec2(-dir.y,dir.x)*l.y; gl_Position=vec4(p/asp,0,1); }`;
const KF = `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform sampler2D a0,a1,a2; uniform float g[5],blur,dim;
void main(){ vec3 c=vec3(0); float al=0.; float j=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))-.5; for(int i=0;i<21;i++){ vec2 t=vec2(uv.x+(float(i)-10.+j)/10.*blur,1.-(1.-uv.y)); if(t.x<0.||t.x>1.) continue; vec3 b=texture(a0,t).rgb,p=texture(a1,t).rgb,q=texture(a2,t).rgb; al+=q.b; b=b*b*b*2.; p=p*p*p*4.; q=q*q*q*4.; c+=b+vec3(.98,.99,1.)*(p.r*g[0]+p.g*g[1]+p.b*g[2]+q.r*g[3]+q.g*g[4]); }
 c/=21.; al/=21.; vec3 h=c*dim*1.15; h=h*(2.51*h+.03)/(h*(2.43*h+.59)+.14); h=mix(h*12.92,1.055*pow(max(h,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,h)); o=vec4(h,smoothstep(.02,.98,al)); o.rgb=min(o.rgb,vec3(o.a)); }`;

function sheet() {
  // one petal: narrow foot, notched end, cupped
  const n = 6,
    k = 7,
    P = [],
    Q = [],
    U = [],
    I = [],
    W = [
      [0, 0.07],
      [0.06, 0.13],
      [0.2, 0.42],
      [0.4, 0.78],
      [0.62, 1],
      [0.8, 0.96],
      [0.93, 0.74],
      [1, 0.5],
    ],
    wid = (v) => {
      const i = Math.max(
          1,
          W.findIndex((w) => v <= w[0]),
        ),
        [a, b] = [W[i - 1], W[i]];
      return mix(a[1], b[1], (v - a[0]) / (b[0] - a[0])) * 0.42;
    };
  const f = (u, v) => [
    u * wid(v),
    v *
      (1 -
        0.12 *
          Math.exp(-((Math.abs(u) / 0.17) ** 1.3)) *
          clamp((v - 0.55) / 0.45, 0, 1) -
        0.1 * Math.abs(u) ** 2.2 * v) -
      0.5,
    0.17 * u * u * Math.sin(Math.PI * v ** 0.8) +
      0.16 * v ** 2.4 +
      0.02 * Math.sin(u * 5 + 1) * v * v -
      0.05,
  ];
  for (let j = 0; j <= k; j++)
    for (let i = 0; i <= n * 2; i++) {
      const u = i / n - 1,
        v = j / k,
        p = f(u, v),
        h = 0.01,
        a = f(u + h, v).map((x, m) => x - p[m]),
        b = f(u, Math.min(1, v + h)).map(
          (x, m) => x - f(u, Math.min(1, v + h) - h)[m],
        ),
        c = [
          a[1] * b[2] - a[2] * b[1],
          a[2] * b[0] - a[0] * b[2],
          a[0] * b[1] - a[1] * b[0],
        ],
        l = Math.hypot(...c) || 1;
      P.push(...p);
      Q.push(c[0] / l, c[1] / l, c[2] / l);
      U.push(u, v);
    }
  const w = n * 2 + 1;
  for (let j = 0; j < k; j++)
    for (let i = 0; i < n * 2; i++) {
      const a = j * w + i;
      I.push(a, a + 1, a + w, a + 1, a + w + 1, a + w);
    }
  return { P, Q, U, I };
}
export function opening(gl) {
  const make = (v, f) => {
    const p = gl.createProgram();
    for (const [t, s] of [
      [gl.VERTEX_SHADER, v],
      [gl.FRAGMENT_SHADER, f],
    ]) {
      const h = gl.createShader(t);
      gl.shaderSource(h, s);
      gl.compileShader(h);
      if (!gl.getShaderParameter(h, gl.COMPILE_STATUS) && !gl.isContextLost())
        throw Error(gl.getShaderInfoLog(h));
      gl.attachShader(p, h);
    }
    gl.linkProgram(p);
    const u = {};
    return { p, u: (k) => (u[k] ??= gl.getUniformLocation(p, k)) };
  };
  const A = make(VS, FS),
    B = make(KV, KF),
    G = sheet(),
    buf = (d, t = gl.ARRAY_BUFFER) => {
      const b = gl.createBuffer();
      gl.bindBuffer(t, b);
      gl.bufferData(t, d, gl.STATIC_DRAW);
      return b;
    },
    mesh = [
      [G.P, 3],
      [G.Q, 3],
      [G.U, 2],
    ].map(([d, n]) => [buf(new Float32Array(d)), n]),
    ib = new Uint16Array(G.I);
  let asp = 1,
    up = false,
    C,
    dir,
    half,
    len,
    sets = {},
    ix;
  function set(list) {
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    mesh.forEach(([b, n], i) => {
      gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, n, gl.FLOAT, false, 0, 0);
    });
    const b = buf(new Float32Array(list.flat()));
    for (let i = 0; i < 3; i++) {
      gl.enableVertexAttribArray(3 + i);
      gl.vertexAttribPointer(3 + i, 4, gl.FLOAT, false, 48, i * 16);
      gl.vertexAttribDivisor(3 + i, 1);
    }
    ix = buf(ib, gl.ELEMENT_ARRAY_BUFFER);
    gl.bindVertexArray(null);
    return { vao, b, ix, n: list.length };
  }
  const drop = (s) => {
    if (s) {
      gl.deleteVertexArray(s.vao);
      gl.deleteBuffer(s.b);
      gl.deleteBuffer(s.ix);
    }
  };
  function plan(a) {
    // hangs the petals for this shape of screen
    if (Math.abs(a - asp) < 0.02 && sets.back) return;
    asp = a;
    up = a < 0.92;
    const f = up ? 1.2 : 0.13;
    dir = [Math.cos(f), Math.sin(f)];
    C = up ? [0.03, 0.06] : [0, 0.02];
    half = up ? 1.12 : a * 1.03;
    len = up ? 2.75 : a * 2.45;
    let s = 7;
    const R = () => (s = (s * 16807) % 2147483647) / 2147483647,
      n = up ? 900 : Math.round(760 * a + 60),
      S = up ? 0.62 : 1,
      back = [],
      front = [],
      live = [];
    for (let i = 0; i < n; i++) {
      const z = i / n < 0.95 ? -1.1 + 1.5 * (i / (n * 0.95)) : 0.55 + R() * 0.6,
        k = 1 / (1 - z * 0.28),
        x = ((R() * 2 - 1) * (a + 0.22)) / k,
        y = ((R() * 2 - 1) * 1.2) / k,
        size = S * mix(0.12, 0.34, R() ** 1.5),
        al = ((x * k - C[0]) * dir[0] + (y * k - C[1]) * dir[1]) / half,
        ax = [R() * 2 - 1, R() * 2 - 1, (R() * 2 - 1) * 0.7];
      let t = 0;
      while (t < TIP.length - 1 && TIP[t] < al) t++;
      const row = (c) => [
        x,
        y,
        z,
        size,
        ...ax,
        R() * 6.283,
        (R() - 0.5) * 1.1,
        i / n,
        SLOW[t],
        c,
      ];
      if (z > 0.5) front.push(row(0));
      else {
        const r = row(1),
          r2 = r.slice();
        r2[11] = -1;
        back.push(r, r2);
      }
    }
    // a few large ones right in the way of the blade, facing us, so the cut itself is seen
    for (let i = 0, m = 13; i < m; i++) {
      const al = ((i + 0.5 + (R() - 0.5) * 0.5) / m) * 2 - 1,
        z = 0.2 + R() * 0.2,
        k = 1 / (1 - z * 0.28),
        off = (R() - 0.5) * 0.07,
        x = (C[0] + dir[0] * al * half - dir[1] * off) / k,
        y = (C[1] + dir[1] * al * half + dir[0] * off) / k,
        q = R() * 6.283;
      let t = 0;
      while (t < TIP.length - 1 && TIP[t] < al) t++;
      const r = [
          x,
          y,
          z,
          S * mix(0.27, 0.36, R()),
          (R() - 0.5) * 0.7,
          (R() - 0.5) * 0.7,
          1,
          q,
          0.12 * (R() - 0.5),
          R(),
          SLOW[t],
          1,
        ],
        r2 = r.slice();
      r2[11] = -1;
      back.push(r, r2);
    }
    for (let i = 0, m = up ? 9 : 15; i < m; i++) {
      const z = -0.9 + (1.9 * i) / m;
      live.push([
        (R() * 2 - 1) * a * 1.3,
        (R() * 2 - 1) * 1.4,
        z,
        mix(0.045, 0.075, R()) * (z > 0.6 ? 1.7 : 1),
        R() * 2 - 1,
        R() * 2 - 1,
        R() - 0.5,
        R() * 6.283,
        (R() - 0.5) * 1.6,
        R(),
        0,
        0,
      ]);
    }
    Object.values(sets).forEach(drop);
    sets = { back: set(back), front: set(front), live: set(live) };
  }
  const petals = (s, tau, o) => {
    gl.useProgram(A.p);
    gl.uniform2f(A.u("asp"), asp, 1);
    gl.uniform2f(A.u("C"), ...C);
    gl.uniform2f(A.u("dir"), ...dir);
    gl.uniform2f(A.u("pan"), ...(o.pan || [0, 0]));
    gl.uniform2f(A.u("tip"), ...(o.tip || [9, 9]));
    gl.uniform1f(A.u("tau"), tau);
    gl.uniform1f(A.u("ph"), o.ph || 0);
    gl.uniform1f(A.u("live"), o.live ? 1 : 0);
    gl.uniform1f(A.u("glow"), o.glow || 0);
    gl.uniform1f(A.u("dim"), o.dim);
    gl.uniform1f(A.u("up"), up ? 1 : 0);
    gl.bindVertexArray(s.vao);
    // the solid part first, then the soft edges over whatever is really behind them
    for (const c of o.live ? [0] : [1, -1]) {
      gl.uniform1f(A.u("core"), c);
      gl.depthMask(c > 0);
      gl.drawElementsInstanced(
        gl.TRIANGLES,
        ib.length,
        gl.UNSIGNED_SHORT,
        0,
        s.n,
      );
    }
    gl.depthMask(true);
  };
  return {
    plan,
    // what the table needs: where the cut is and how wide it has opened
    slit(t) {
      const s = read(TIP, t);
      return {
        C,
        dir,
        tip: s * half,
        open: 2.8 * sm(1.75, 3.3, t) ** 1.4,
        light: sm(1.8, 3, t),
        flash: sm(-0.02, 0.1, t) * (1 - sm(1.55, 2.15, t)),
        done: t > 3.4,
      };
    },
    curtain(t, wait, tex) {
      // t < 0: still hanging
      const tau = t < 0 ? 0 : read(SLOW, t),
        s = read(TIP, Math.max(t, 0)) * half,
        tip = [
          C[0] + dir[0] * (s - len * 0.18),
          C[1] + dir[1] * (s - len * 0.18),
        ],
        o = {
          tip,
          ph: wait,
          glow: 0.75 * sm(0.05, 0.4, t) * (1 - sm(1.3, 1.6, t)),
          dim: 0.62 * sm(0, 1.1, wait) * (1 + 0.45 * sm(1.4, 1.8, t)),
        };
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.enable(gl.DEPTH_TEST);
      gl.depthFunc(gl.LEQUAL);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      petals(sets.back, tau, o);
      gl.disable(gl.DEPTH_TEST);
      if (t >= 0 && s - len < half * 1.3) {
        const v = Math.abs(read(TIP, t + 0.008) - read(TIP, t - 0.008)) * half,
          p = mix(-0.4, 4.6, clamp((t - 0.32) / 1.0, 0, 1));
        gl.useProgram(B.p);
        ["a0", "a1", "a2"].forEach((k, i) => {
          gl.uniform1i(B.u(k), i);
          gl.activeTexture(gl.TEXTURE0 + i);
          gl.bindTexture(gl.TEXTURE_2D, tex[i]);
        });
        gl.uniform2f(B.u("asp"), asp, 1);
        gl.uniform2f(B.u("C"), ...C);
        gl.uniform2f(B.u("dir"), ...dir);
        gl.uniform1f(B.u("s"), s);
        gl.uniform1f(B.u("len"), len);
        gl.uniform1f(B.u("blur"), Math.min(0.09, (v / len) * 0.5));
        gl.uniform1f(B.u("dim"), 0.95);
        gl.uniform1fv(
          B.u("g"),
          [0, 1, 2, 3, 4].map(
            (k) =>
              0.045 +
              1.3 *
                Math.max(
                  0,
                  Math.cos((Math.min(1, Math.abs(p - k) / 1.15) * Math.PI) / 2),
                ) **
                  2,
          ),
        );
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
      gl.enable(gl.DEPTH_TEST);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      petals(sets.front, tau, o);
      gl.disable(gl.DEPTH_TEST);
      gl.disable(gl.BLEND);
    },
    air(time, pos, fade) {
      const k = pos * 1.5;
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      petals(sets.live, time, {
        live: true,
        dim: 0.62 * fade,
        pan: up ? [0.42 * k, 0.9 * k] : [asp * k, 0],
      });
      gl.disable(gl.BLEND);
    },
  };
}
