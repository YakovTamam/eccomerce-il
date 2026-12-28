// 3D studies of well-known watches, built out of real geometry (no logos, names in plain type).
// Unit: the radius of the case. Finishes (brushing, sunburst, waffle, perlage...) are computed per pixel, so they stay sharp at any zoom.
import * as T from "three";
import { toCreasedNormals } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { TessellateModifier } from "three/examples/jsm/modifiers/TessellateModifier.js";
import land from "./gen/land.js";

const PI = Math.PI,
  TAU = 2 * PI,
  V = (x, y) => new T.Vector2(x, y);
const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const canvas = (w, h, f) => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  f(c.getContext("2d"), w, h);
  return c;
};
const texOf = (c, srgb = true) => {
  const t = new T.CanvasTexture(c);
  if (srgb) t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 16;
  return t;
};
let seed = 5;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const GEO = {},
  once = (k, f) => (GEO[k] ??= f());
const M4 = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) =>
  new T.Matrix4().compose(
    new T.Vector3(x, y, z),
    new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)),
    new T.Vector3(sx, sy, sz),
  );
const inst = (g, m, list) => {
  const x = new T.InstancedMesh(g, m, list.length);
  list.forEach((q, i) => x.setMatrixAt(i, q));
  x.instanceMatrix.needsUpdate = true;
  x.computeBoundingSphere();
  return x;
};

/* ------------------------------------------------------------------ shapes */
/** Lathe around z. Every corner of the profile gets a small fillet so edges catch the light. */
function lathe(pts, r = 0.006, seg = 160, keep = false) {
  const o = [];
  pts.forEach((p, i) => {
    const a = pts[i - 1],
      b = pts[i + 1];
    if (!a || !b) return o.push(V(...p));
    const P = V(...p),
      A = V(...a).sub(P),
      B = V(...b).sub(P),
      k = Math.min(r, A.length() / 2.1, B.length() / 2.1),
      s = P.clone().add(A.setLength(k)),
      e = P.clone().add(B.setLength(k));
    for (const t of [0, 0.25, 0.5, 0.75, 1])
      o.push(
        V(
          (1 - t) ** 2 * s.x + 2 * t * (1 - t) * P.x + t * t * e.x,
          (1 - t) ** 2 * s.y + 2 * t * (1 - t) * P.y + t * t * e.y,
        ),
      );
  });
  let area = 0;
  pts.forEach(([x, y], i) => {
    const [u, v] = pts[(i + 1) % pts.length];
    area += x * v - u * y;
  });
  if (area < -1e-9 && !keep) o.reverse();
  const g = new T.LatheGeometry(o, seg);
  g.rotateX(PI / 2);
  return g; // y -> z
}
const tidy = (p, e = 0.0016) => {
  const o = [];
  for (const q of p)
    if (!o.length || o[o.length - 1].distanceTo(q) > e) o.push(q);
  while (o.length > 3 && o[0].distanceTo(o[o.length - 1]) <= e) o.pop();
  return o;
};
const wind = (p, cw) => (T.ShapeUtils.isClockWise(p) === cw ? p : p.reverse());
const clean = (s, n) => {
  const { shape, holes } = s.extractPoints(n),
    S2 = new T.Shape(wind(tidy(shape), true));
  S2.holes = holes.map((h) => new T.Path(wind(tidy(h), false)));
  return S2;
};
const cutFaces = T.ShapeUtils.triangulateShape;
/** Extrusion with rounded edges. Material 0 = faces, 1 = sides and chamfers. */
function ext(s, d, b = 0.006, cs = 24, bs = 3) {
  // three cuts the faces after shrinking them for the bevel, which breaks on tight corners: cut them from the real outline instead
  const list = [s].flat().map((q) => clean(q, cs));
  let turn = 0;
  T.ShapeUtils.triangulateShape = () => {
    const q = list[turn++];
    return cutFaces(
      q.getPoints(1),
      q.holes.map((h) => h.getPoints(1)),
    );
  };
  const raw = new T.ExtrudeGeometry(list, {
    depth: d,
    bevelEnabled: b > 0,
    bevelSize: b,
    bevelOffset: -b,
    bevelThickness: b,
    bevelSegments: bs,
    curveSegments: 1,
  });
  T.ShapeUtils.triangulateShape = cutFaces;
  const g = toCreasedNormals(raw, 0.6);
  g.groups = raw.groups;
  const n = g.attributes.normal,
    p = g.attributes.position;
  for (const q of g.groups)
    if (q.materialIndex === 0)
      for (let i = q.start; i < q.start + q.count; i++)
        n.setXYZ(i, 0, 0, p.getZ(i) > d / 2 ? 1 : -1); // faces stay perfectly flat
  return g;
}
const poly = (p, C = T.Shape) => {
  const s = new C();
  p.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  s.closePath();
  return s;
};
const pathOf = (s, n = 24) => new T.Path(s.getPoints(n));
const ringS = (R, r) => {
  const s = new T.Shape();
  s.absarc(0, 0, R, 0, TAU, false);
  const h = new T.Path();
  h.absarc(0, 0, r, 0, TAU, true);
  s.holes.push(h);
  return s;
};
const rrect = (w, h, r) => {
  const s = new T.Shape(),
    a = w / 2,
    b = h / 2;
  s.moveTo(-a + r, -b);
  s.lineTo(a - r, -b);
  s.quadraticCurveTo(a, -b, a, -b + r);
  s.lineTo(a, b - r);
  s.quadraticCurveTo(a, b, a - r, b);
  s.lineTo(-a + r, b);
  s.quadraticCurveTo(-a, b, -a, b - r);
  s.lineTo(-a, -b + r);
  s.quadraticCurveTo(-a, -b, -a + r, -b);
  return s;
};
const stick = (w, a, b) => {
  const s = new T.Shape(),
    h = w / 2;
  s.moveTo(-h, a + h);
  s.absarc(0, a + h, h, PI, TAU, false);
  s.lineTo(h, b - h);
  s.absarc(0, b - h, h, 0, PI, false);
  s.closePath();
  return s;
};
const gear = (r, n, d, hole = 0.02, spokes = 0) => {
  const p = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU,
      w = TAU / n;
    for (const [f, q] of [
      [0, r - d],
      [0.2, r - d],
      [0.33, r - d * 0.35],
      [0.43, r],
      [0.57, r],
      [0.67, r - d * 0.35],
      [0.8, r - d],
    ])
      p.push([Math.cos(a + f * w) * q, Math.sin(a + f * w) * q]);
  }
  const s = poly(p);
  if (spokes)
    for (let i = 0; i < spokes; i++) {
      const h = new T.Path(),
        R = r - d - r * 0.13,
        a0 = (i / spokes) * TAU,
        a1 = ((i + 1) / spokes) * TAU,
        o = 0.05 / r,
        q = hole + 0.035,
        oi = Math.min((0.9 / spokes) * PI * 0.8, (o * R) / q);
      h.absarc(0, 0, R, a0 + o * 0.55, a1 - o * 0.55, false);
      h.absarc(0, 0, q, a1 - oi * 0.55, a0 + oi * 0.55, true);
      s.holes.push(h);
    }
  return s;
};
/** Bend a geometry: z += f(x, y), with exact normals. */
function warp(g, f) {
  const p = g.attributes.position,
    n = g.attributes.normal,
    e = 1e-3,
    v = new T.Vector3();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = f(x, y),
      fx = (f(x + e, y) - f(x - e, y)) / (2 * e),
      fy = (f(x, y + e) - f(x, y - e)) / (2 * e);
    v.set(
      n.getX(i) - fx * n.getZ(i),
      n.getY(i) - fy * n.getZ(i),
      n.getZ(i),
    ).normalize();
    p.setZ(i, p.getZ(i) + z);
    n.setXYZ(i, v.x, v.y, v.z);
  }
  return g;
}
/** Split an extrusion into its faces and its sides, faces cut fine enough to bend. */
function parts(g, edge = 0.08) {
  const take = (gr) => {
    const o = new T.BufferGeometry();
    for (const k of ["position", "normal", "uv"]) {
      const a = g.attributes[k];
      o.setAttribute(
        k,
        new T.BufferAttribute(
          a.array.slice(
            gr.start * a.itemSize,
            (gr.start + gr.count) * a.itemSize,
          ),
          a.itemSize,
        ),
      );
    }
    return o;
  };
  const tm = new TessellateModifier(edge, 7);
  return g.groups.slice(0, 2).map((q) => tm.modify(take(q)));
}
/** Ring whose outline moves from a circle to an octagon. Points: [radius, z, octagon share]. */
function octo(pts, soft, seg = 256) {
  const v = [],
    ix = [],
    n = pts.length;
  for (let i = 0; i <= seg; i++) {
    const a = (i / seg) * TAU,
      m = ((a + PI / 8) % (PI / 4)) - PI / 8,
      k = soft ? 1 + 0.03 * (0.5 - 0.5 * Math.cos(8 * a)) : 1 / Math.cos(m);
    for (const [q, z, w] of pts) {
      const R = q * (1 + (k - 1) * w);
      v.push(Math.cos(a) * R, Math.sin(a) * R, z);
    }
    if (i)
      for (let j = 0; j < n - 1; j++) {
        const A = (i - 1) * n + j,
          B = i * n + j;
        ix.push(A, B, A + 1, B, B + 1, A + 1);
      }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(v, 3));
  g.setIndex(ix);
  return toCreasedNormals(g, 0.32);
}
/** A frame with a sunken middle: applied hour markers and hands. Returns [metal, lume]. */
const framed = (outer, hole, d = 0.02, b = 0.006) => {
  outer.holes.push(hole);
  return [
    ext(outer, d, b, 20),
    ext(new T.Shape(hole.getPoints(20)), Math.max(0.004, d - 0.004), 0, 20),
  ];
};

/* ---------------------------------------------------------------- finishes */
const GLSL = `varying vec3 vP;varying vec3 oX;varying vec3 oY;varying vec3 oZ;vec3 pN=vec3(0.);float pR=0.;
float h1(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.y);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+1.),f.x),f.y);}
float br(float c,float a,float f){float q=c*f;float w=1.-smoothstep(.18,.7,fwidth(q));return (n2(vec2(q+500.,a*f*.028+90.))-.5)*w;}
float hair(float c,float a){return br(c,a,60.)*.10+br(c,a,170.)*.32+br(c,a,480.)*.8+br(c,a,1300.)*.9;}
`;
const F = {
  y: (k) => `pN+=oX*hair(vP.x,vP.y)*${k};`,
  x: (k) => `pN+=oY*hair(vP.y,vP.x)*${k};`,
  ring: (k) =>
    `{float r=length(vP.xy)+1e-4;vec2 d=vP.xy/r;pN+=(oX*d.x+oY*d.y)*hair(r,atan(vP.y,vP.x)*r)*${k};}`,
  ray: (k) =>
    `{float r=length(vP.xy)+1e-4;vec2 d=vP.xy/r;pN+=(oY*d.x-oX*d.y)*hair(atan(vP.y,vP.x)*.55,r)*${k}*smoothstep(0.,.1,r);}`,
  waffle: () =>
    `{float ink=max(smoothstep(.25,.55,diffuseColor.g),smoothstep(.752,.758,length(vP.xy)));vec2 g=vP.xy/.0535;vec2 f=fract(g)-.5,a=abs(f);float w=(1.-smoothstep(.22,.75,fwidth(g.x)+fwidth(g.y)*.5))*(1.-ink),m=max(a.x,a.y);vec2 d=a.x>a.y?vec2(sign(f.x),0.):vec2(0.,sign(f.y));float s=smoothstep(.29,.32,m)*(1.-smoothstep(.40,.42,m)),gr=smoothstep(.405,.43,m);pN+=(oX*d.x+oY*d.y)*s*1.1*w;diffuseColor.rgb*=mix(mix(.74,1.,ink),mix(1.12,.34,gr),w);pN+=(oY*(fract(vP.x*330.)-.5))*gr*.5*(1.-smoothstep(.3,.9,fwidth(vP.x*330.)));}`,
  rib: () =>
    `{float g=vP.y/.0865+.5;float f=fract(g),w=1.-smoothstep(.12,.5,fwidth(g));float s=smoothstep(.74,.78,f)*(1.-smoothstep(.82,.85,f))-smoothstep(.90,.93,f)*(1.-smoothstep(.97,1.,f)),gr=smoothstep(.79,.84,f)*(1.-smoothstep(.91,.96,f));pN+=oY*s*.75*w;diffuseColor.rgb*=mix(.92,mix(1.06,.42,gr),w);}`,
  azur: () =>
    `{for(int i=0;i<3;i++){vec2 c=i==0?vec2(-.37,0.):i==1?vec2(.37,0.):vec2(0.,-.37);vec2 q=vP.xy-c;float r=length(q);if(r<.18){float p=r*560.;float w=1.-smoothstep(.5,2.2,fwidth(p));pN+=(oX*q.x+oY*q.y)/max(r,.001)*sin(p)*.16*w;}}}`,
  perl: () =>
    `{vec2 g=vP.xy/.062;vec2 b=floor(g);float w=1.-smoothstep(.2,.9,fwidth(g.x));float best=-1.;vec2 q=vec2(0.);for(int j=1;j>=-1;j--)for(int i=1;i>=-1;i--){vec2 c=b+vec2(float(i),float(j));c.x+=mod(c.y,2.)*.5;vec2 d=g-c-.5;float id=c.y*100.+c.x+2000.;if(dot(d,d)<.62&&id>best){best=id;q=d;}}float r=length(q)+1e-3;pN+=(oX*q.x+oY*q.y)/r*(sin(r*58.)*.045+(n2(q*60.)-.5)*.05+r*.09)*w;}`,
  stripe: () =>
    `{float g=(vP.x*.8+vP.y*.6)/.098;float f=fract(g),w=1.-smoothstep(.3,1.,fwidth(g));vec2 q=vec2(vP.x*.6-vP.y*.8,g);pN+=(oX*.8+oY*.6)*((f-.5)*.17)*w;pN+=(oX*.6-oY*.8)*hair(q.x+(f-.5)*(f-.5)*.12,g)*.16;}`,
};
function finish(m, code) {
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace(
        "#include <common>",
        "#include <common>\nvarying vec3 vP;varying vec3 oX;varying vec3 oY;varying vec3 oZ;",
      )
      .replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nvP=position;mat3 iM=mat3(1.);\n#ifdef USE_INSTANCING\niM=mat3(instanceMatrix);\n#endif\noX=normalize(normalMatrix*(iM*vec3(1.,0.,0.)));oY=normalize(normalMatrix*(iM*vec3(0.,1.,0.)));oZ=normalize(normalMatrix*(iM*vec3(0.,0.,1.)));",
      );
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", "#include <common>\n" + GLSL)
      .replace(
        "#include <color_fragment>",
        "#include <color_fragment>\n" + code,
      )
      .replace(
        "#include <normal_fragment_maps>",
        "#include <normal_fragment_maps>\nnormal=normalize(normal+pN);",
      );
  };
  m.customProgramCacheKey = () => code;
  return m;
}

export function kit() {
  const circ = texOf(
    canvas(256, 256, (g) => {
      const im = g.createImageData(256, 256);
      for (let y = 0; y < 256; y++)
        for (let x = 0; x < 256; x++) {
          const a = Math.atan2(128 - y, x - 128) + PI / 2;
          im.data.set(
            [Math.cos(a) * 127 + 128, Math.sin(a) * 127 + 128, 255, 255],
            (y * 256 + x) * 4,
          );
        }
      g.putImageData(im, 0, 0);
    }),
    false,
  );
  const shade = texOf(
    canvas(128, 256, (g) => {
      const im = g.createImageData(128, 256);
      for (let y = 0; y < 256; y++)
        for (let x = 0; x < 128; x++) {
          const u = (x - 64) / 64,
            v = (y - 128) / 128,
            a = Math.max(0, 1 - Math.hypot(u * 1.05, v)) ** 1.8,
            b = Math.max(0, 1 - Math.hypot(u, v * 1.7)) ** 1.6;
          im.data.set(
            [0, 0, 0, 105 * Math.min(1, a + b * 0.7)],
            (y * 128 + x) * 4,
          );
        }
      g.putImageData(im, 0, 0);
    }),
  );
  // alligator: big square scales in the middle, small round ones at the edges
  const gator = texOf(
    canvas(512, 1024, (g, w, h) => {
      g.fillStyle = "#1a1a1a";
      g.fillRect(0, 0, w, h);
      const cell = (x, y, a, b) => {
        g.save();
        g.translate(x, y);
        g.rotate((rnd() - 0.5) * 0.09);
        const p = new Path2D();
        p.roundRect(-a / 2, -b / 2, a, b, Math.min(a, b) * 0.32);
        g.clip(p);
        const d = g.createRadialGradient(
          -a * 0.08,
          -b * 0.1,
          0,
          0,
          0,
          Math.hypot(a, b) * 0.56,
        );
        d.addColorStop(0, "#d8d8d8");
        d.addColorStop(0.62, "#bdbdbd");
        d.addColorStop(0.9, "#5a5a5a");
        d.addColorStop(1, "#262626");
        g.fillStyle = d;
        g.fillRect(-a, -b, 2 * a, 2 * b);
        g.restore();
      };
      for (let y = 0; y < 16; y++) {
        const Y = y * 64 + 32;
        for (const [x, a] of [
          [256 - 74, 142],
          [256 + 74, 142],
        ])
          cell(x + (y % 2 ? 9 : -9), Y, a, 58);
        for (const k of [-1, 1]) {
          for (let j = 0; j < 2; j++)
            cell(256 + k * (176 + (y % 2) * 5), Y - 16 + j * 32, 46, 29);
          for (let j = 0; j < 2; j++)
            cell(256 + k * (228 + (y % 2) * 4), Y - 16 + j * 32, 48, 29);
        }
      }
      g.globalAlpha = 0.09;
      for (let i = 0; i < 26000; i++) {
        g.fillStyle = rnd() > 0.5 ? "#fff" : "#000";
        g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1);
      }
    }),
    false,
  );
  gator.wrapS = gator.wrapT = T.RepeatWrapping;
  return { circ, shade, gator };
}

/* ---------------------------------------------------------------- printing */
const dateNo = () => String(window.__manual ? 28 : new Date().getDate());
function dialTex(c, N) {
  return texOf(
    canvas(N, N, (g) => {
      const k = N / 1536,
        w = 1536,
        R = w / 2,
        U = R / 0.815;
      g.scale(k, k);
      g.translate(R, R);
      g.fillStyle = c.dial;
      g.fillRect(-R, -R, w, w);
      const v = g.createRadialGradient(0, 0, R * 0.25, 0, 0, R);
      v.addColorStop(0, "rgba(255,255,255,.05)");
      v.addColorStop(0.6, "rgba(0,0,0,.03)");
      v.addColorStop(1, `rgba(0,0,0,${c.vig ?? 0.4})`);
      g.fillStyle = v;
      g.fillRect(-R, -R, w, w);
      if (c.stars) {
        const s0 = seed;
        seed = 77;
        for (let i = 0; i < 5200; i++) {
          const a = rnd() * 7,
            q = Math.sqrt(rnd()) * R,
            t = rnd();
          g.fillStyle = t > 0.8 ? "#ffd9a0" : t > 0.4 ? "#9fc0ff" : "#fff";
          g.globalAlpha = 0.2 + rnd() * 0.8;
          const z = 0.35 + rnd() ** 7 * 4;
          g.beginPath();
          g.arc(Math.cos(a) * q, Math.sin(a) * q, z, 0, 7);
          g.fill();
        }
        g.globalAlpha = 1;
        seed = s0;
        return;
      }
      if (c.subs)
        for (const [x, y, n, L] of [
          [-0.37, 0, 12, ["12", "3", "6", "9"]],
          [0.37, 0, 6, ["30", "", "10", "", "20", ""]],
          [
            0,
            -0.37,
            12,
            ["60", "", "", "", "20", "", "", "", "40", "", "", ""],
          ],
        ]) {
          g.save();
          g.translate(x * U, -y * U);
          g.lineWidth = 0.056 * U;
          g.strokeStyle = c.subs;
          g.beginPath();
          g.arc(0, 0, 0.151 * U, 0, 7);
          g.stroke();
          g.fillStyle = c.subInk;
          const f = n === 12 && L.length === 4 ? 60 : 60;
          for (let i = 0; i < f; i++) {
            g.save();
            g.rotate((i / f) * TAU);
            if (i % (60 / n)) g.fillRect(-0.9, -0.176 * U, 1.8, 11);
            else g.fillRect(-2, -0.177 * U, 4, 17);
            g.restore();
          }
          g.font = "500 28px Frk";
          g.textAlign = "center";
          g.textBaseline = "middle";
          L.forEach((t, i) => {
            const a = (i / L.length) * TAU;
            g.fillText(
              t,
              Math.sin(a) * 0.141 * U,
              -Math.cos(a) * 0.141 * U + 1,
            );
          });
          g.restore();
        }
      g.fillStyle = c.ink;
      const fine = c.subs ? 5 : 1;
      for (let i = 0; i < 60 * fine; i++) {
        const m = i % fine === 0,
          h = i % (5 * fine) === 0;
        g.save();
        g.rotate((i / (60 * fine)) * TAU);
        g.fillRect(
          -(h ? 3.4 : m ? 1.8 : 0.9),
          -0.795 * U,
          h ? 6.8 : m ? 3.6 : 1.8,
          h ? 34 : m ? 26 : 15,
        );
        g.restore();
      }
      g.textAlign = "center";
      g.textBaseline = "alphabetic";
      const tx = (t, y, px, sp = 0) => {
        g.fillStyle = c.ink;
        g.font = `500 ${px}px Frk`;
        g.letterSpacing = sp * k + "px";
        g.fillText(t, sp / 2, y * U);
      };
      for (const l of c.text) tx(...l);
      if (c.arc) {
        g.fillStyle = c.arc[1];
        g.font = "500 40px Frk";
        g.letterSpacing = "0px";
        const q = 0.222 * U;
        [...c.arc[0]].forEach((ch, i, a) => {
          g.save();
          g.translate(0, 0.37 * U);
          g.rotate((i - (a.length - 1) / 2) * 0.172);
          g.fillText(ch, 0, -q);
          g.restore();
        });
      }
      if (c.swiss) {
        g.fillStyle = c.ink;
        g.font = "500 19px Frk";
        g.letterSpacing = 3 * k + "px";
        [..."SWISS MADE"].forEach((ch, i) => {
          g.save();
          g.rotate(PI + 0.105 - i * 0.0222 - (i > 4 ? 0.0 : 0));
          g.scale(-1, -1);
          g.scale(-1, -1);
          g.translate(0, -0.775 * U);
          g.rotate(PI);
          g.fillText(ch, 0, 6);
          g.restore();
        });
      }
    }),
  );
}
const dateTex = (c) =>
  texOf(
    canvas(512, 400, (g) => {
      const w = c.date === "#fff";
      g.fillStyle = w ? "#f6f6f3" : c.date;
      g.fillRect(0, 0, 512, 400);
      g.fillStyle = w ? "#111" : "#fff";
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.font = "500 330px Frk";
      g.letterSpacing = "-10px";
      g.fillText(dateNo(), 251, 212);
    }),
  );
const ringTex = (N, f) =>
  texOf(
    canvas(N, N, (g) => {
      const k = N / 1536;
      g.fillStyle = "#060607";
      g.fillRect(0, 0, N, N);
      g.scale(k, k);
      g.translate(768, 768);
      f(g, 1536 / 1.9);
    }),
  );
const diveTex = (N) =>
  ringTex(N, (g, U) => {
    g.fillStyle = "#dfe2e4";
    g.textAlign = "center";
    g.textBaseline = "middle";
    for (let i = 0; i < 60; i++) {
      g.save();
      g.rotate((i / 60) * TAU);
      g.translate(0, -0.889 * U);
      if (i === 0) {
        g.beginPath();
        g.moveTo(-37, -31);
        g.lineTo(37, -31);
        g.lineTo(0, 33);
        g.fill();
      } else if (i % 10 === 0) {
        g.font = "500 66px Frk";
        g.fillText(String(i), 0, 4);
      } else if (i % 5 === 0) g.fillRect(-6, -27, 12, 54);
      else if (i < 15) g.fillRect(-2.2, -27, 4.4, 27);
      g.restore();
    }
  });
/** 24-hour ring in two colours: blue for the night half, red for the day half. */
const gmtTex = (N) =>
  ringTex(N, (g, U) => {
    for (const [c, a] of [
      ["#0d2f86", PI],
      ["#a80c1a", 0],
    ]) {
      g.fillStyle = c;
      g.beginPath();
      g.moveTo(0, 0);
      g.arc(0, 0, 768, a, a + PI);
      g.fill();
    }
    g.fillStyle = "#eceef0";
    g.textAlign = "center";
    g.textBaseline = "middle";
    for (let i = 0; i < 24; i++) {
      g.save();
      g.rotate((i / 24) * TAU);
      g.translate(0, -0.889 * U);
      if (!i) {
        g.beginPath();
        g.moveTo(-35, -30);
        g.lineTo(35, -30);
        g.lineTo(0, 32);
        g.fill();
      } else if (i % 2) g.fillRect(-3.4, -14, 6.8, 28);
      else {
        g.font = "500 66px Frk";
        g.fillText(String(i), 0, 4);
      }
      g.restore();
    }
  });
/** From the printed ring: where the numerals are, the ceramic is cut in and coated with metal (R height, G roughness, B metalness). */
const cutTex = (t) => {
  const src = t.image,
    w = src.width;
  return texOf(
    canvas(w, w, (g) => {
      g.drawImage(src, 0, 0);
      const im = g.getImageData(0, 0, w, w),
        d = im.data;
      for (let i = 0; i < d.length; i += 4) {
        const k = Math.min(
          1,
          Math.max(0, (Math.min(d[i], d[i + 1], d[i + 2]) - 45) / 150),
        );
        d[i] = 255 - k * 255;
        d[i + 1] = 22 + k * 70;
        d[i + 2] = k * 235;
      }
      g.putImageData(im, 0, 0);
    }),
    false,
  );
};
const bezelTex = (c) => (c.subs ? tachTex : c.gmt ? gmtTex : diveTex);
const tachTex = (N) =>
  ringTex(N, (g, U) => {
    g.fillStyle = "#e3e6e8";
    g.textAlign = "center";
    g.textBaseline = "middle";
    for (const v of [
      60, 65, 70, 75, 80, 85, 90, 100, 110, 120, 130, 140, 150, 160, 180, 200,
      220, 240, 300, 400,
    ]) {
      g.save();
      g.rotate((60 / v) * TAU);
      g.translate(0, -0.905 * U);
      g.font = "500 40px Frk";
      g.fillText(String(v), 0, 2);
      g.beginPath();
      g.moveTo(-6, 27);
      g.lineTo(6, 27);
      g.lineTo(0, 39);
      g.fill();
      g.restore();
    }
    g.font = "500 27px Frk";
    [..."UNITS PER HOUR"].forEach((ch, i) => {
      g.save();
      g.rotate(0.12 + i * 0.034);
      g.fillText(ch, 0, -0.903 * U);
      g.restore();
    });
  });
/** Inner ring of the case: engraved name on Rolex, plain steel elsewhere. */
const rehautTex = (t) =>
  texOf(
    canvas(4096, 64, (g) => {
      g.translate(4096, 0);
      g.scale(-1, 1);
      /* the ring is seen from inside */ g.fillStyle = "#b9bcbf";
      g.fillRect(0, 0, 4096, 64);
      if (!t) return;
      g.fillStyle = "#3c3f42";
      g.font = "500 38px Frk";
      g.textAlign = "center";
      g.textBaseline = "middle";
      for (let i = 0; i < 24; i++) {
        g.save();
        g.translate((i + 0.5) * (4096 / 24), 34);
        g.fillText(t, 0, 0);
        g.restore();
      }
    }),
  );
const map2 = (lon, lat, w, h) => [
  ((lon / 10 + 180) / 360) * w,
  ((90 - lat / 10) / 180) * h,
];
const globeTex = (metal) =>
  texOf(
    canvas(2048, 1024, (g, w, h) => {
      g.fillStyle = metal ? "#004000" : "#0c3f92";
      if (metal) g.fillStyle = "rgb(0,70,40)";
      g.fillRect(0, 0, w, h);
      g.fillStyle = metal ? "rgb(0,85,255)" : "#e2b45c";
      for (const p of land) {
        g.beginPath();
        for (let i = 0; i < p.length; i += 2) {
          const [x, y] = map2(p[i], p[i + 1], w, h);
          if (i) g.lineTo(x, y);
          else g.moveTo(x, y);
        }
        g.closePath();
        g.fill();
        if (!metal) {
          g.strokeStyle = "#7d5a1c";
          g.lineWidth = 1.6;
          g.stroke();
        }
      }
      if (!metal) {
        g.strokeStyle = "#ffffff1c";
        g.lineWidth = 1.2;
        for (let i = 0; i < 24; i++) {
          g.beginPath();
          g.moveTo((i * w) / 24, 0);
          g.lineTo((i * w) / 24, h);
          g.stroke();
        }
        for (let i = 1; i < 12; i++) {
          g.beginPath();
          g.moveTo(0, (i * h) / 12);
          g.lineTo(w, (i * h) / 12);
          g.stroke();
        }
      }
    }),
    !metal,
  );

/* -------------------------------------------------------------------- case */
const lugDrop = (x, y) => -0.17 * smooth(0.5, 1.32, Math.abs(y)) * 1.15;
function oysterShape(guard) {
  // round case, four lugs, optional crown guards
  const s = new T.Shape(),
    side = (k) => {
      // right side from top to bottom (k = 1), left side bottom to top (k = -1)
      if (k > 0) {
        s.lineTo(0.7, 1.17);
        s.bezierCurveTo(0.752, 1.0, 0.89, 0.74, 0.985, 0.36);
        if (guard) {
          s.bezierCurveTo(1.03, 0.33, 1.115, 0.28, 1.135, 0.165);
          s.lineTo(1.0, 0.145);
          s.lineTo(1.0, -0.145);
          s.lineTo(1.135, -0.165);
          s.bezierCurveTo(1.115, -0.28, 1.03, -0.33, 0.985, -0.36);
        } else s.bezierCurveTo(1.02, 0.12, 1.02, -0.12, 0.985, -0.36);
        s.bezierCurveTo(0.89, -0.74, 0.752, -1.0, 0.7, -1.17);
        s.lineTo(0.505, -1.17);
      } else {
        s.lineTo(-0.7, -1.17);
        s.bezierCurveTo(-0.752, -1.0, -0.89, -0.74, -0.985, -0.36);
        s.bezierCurveTo(-1.02, -0.12, -1.02, 0.12, -0.985, 0.36);
        s.bezierCurveTo(-0.89, 0.74, -0.752, 1.0, -0.7, 1.17);
        s.lineTo(-0.505, 1.17);
      }
    };
  s.moveTo(0.505, 1.17);
  side(1);
  s.lineTo(0.505, -0.88);
  s.lineTo(-0.505, -0.88);
  s.lineTo(-0.505, -1.17);
  side(-1);
  s.lineTo(-0.505, 0.88);
  s.lineTo(0.505, 0.88);
  s.closePath();
  return s;
}
function barrelShape(ears) {
  // sports case that runs straight into the bracelet; ears = the porthole hinges
  const s = new T.Shape(),
    H = 1.2,
    w = 0.655;
  s.moveTo(-w, H);
  s.lineTo(w, H);
  s.bezierCurveTo(0.765, 1.06, 0.955, 0.8, 1.025, ears ? 0.37 : 0.3);
  if (ears) {
    s.lineTo(1.075, 0.355);
    s.quadraticCurveTo(1.1, 0.35, 1.1, 0.32);
    s.lineTo(1.1, -0.32);
    s.quadraticCurveTo(1.1, -0.35, 1.075, -0.355);
    s.lineTo(1.025, -0.37);
  } else s.bezierCurveTo(1.04, 0.1, 1.04, -0.1, 1.025, -0.3);
  s.bezierCurveTo(0.955, -0.8, 0.765, -1.06, w, -H);
  s.lineTo(-w, -H);
  s.bezierCurveTo(-0.765, -1.06, -0.955, -0.8, -1.025, ears ? -0.37 : -0.3);
  if (ears) {
    s.lineTo(-1.075, -0.355);
    s.quadraticCurveTo(-1.1, -0.35, -1.1, -0.32);
    s.lineTo(-1.1, 0.32);
    s.quadraticCurveTo(-1.1, 0.35, -1.075, 0.355);
    s.lineTo(-1.025, 0.37);
  } else s.bezierCurveTo(-1.04, -0.1, -1.04, 0.1, -1.025, 0.3);
  s.bezierCurveTo(-0.955, 0.8, -0.765, 1.06, -w, H);
  return s;
}
const caseGeo = (k) =>
  once("case" + k, () => {
    const s =
        k === "naut" || k === "oak"
          ? barrelShape(k === "naut")
          : oysterShape(k === "guard"),
      h = new T.Path();
    h.absarc(0, 0, 0.842, 0, TAU, true);
    s.holes.push(h);
    const sport = k === "naut" || k === "oak",
      d = sport ? 0.17 : k === "astro" ? 0.24 : 0.17,
      b = sport ? 0.034 : 0.028;
    const g = ext(s, d, b, 40, 4);
    g.translate(0, 0, k === "astro" ? -0.13 : -0.115);
    return parts(g).map((q) =>
      warp(
        q,
        sport ? (x, y) => -0.13 * smooth(0.6, 1.4, Math.abs(y)) * 1.3 : lugDrop,
      ),
    );
  });

/* ---------------------------------------------------------------- bracelet */
/** Strap centre line: leaves the lugs and wraps back around a wrist. */
let LEN = 2.4;
const curve = (turn) => {
  const p = [];
  let y = 1.17,
    z = -0.12;
  const n = 480;
  for (let i = 0; i <= n; i++) {
    const s = (i / n) * LEN,
      a = turn(s);
    p.push({ s, y, z, a });
    y += (Math.cos(a) * LEN) / n;
    z -= (Math.sin(a) * LEN) / n;
  }
  return p;
};
const HANG = curve((s) => 0.16 + s * 0.5);
/** The strap's way round a wrist of half-width `a` and half-depth `b` (in case radii): off the lugs, onto the arm, closed underneath. */
function wrap(a, b, y0, z0) {
  const A = a + 0.05,
    B = b + 0.05,
    zc = -0.25 - b,
    E = (t) => [A * Math.sin(t), zc + B * Math.cos(t)],
    pts = [[y0, z0]];
  let t = 0.35;
  for (; t < 2; t += 0.01) {
    const [y, z] = E(t),
      dy = A * Math.cos(t),
      dz = -B * Math.sin(t);
    if (y > 0.8 && (y - y0) * dz - (z - z0) * dy >= 0 && z < z0) break;
  } // where a tight strap meets the arm
  for (; t < PI - 0.02; t += 0.02) pts.push(E(t));
  pts.push([0, zc - B]);
  const L = [0];
  for (let i = 1; i < pts.length; i++)
    L.push(
      L[i - 1] +
        Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]),
    );
  const len = L[L.length - 1],
    q = [];
  for (let i = 0, k = 1; i <= 480; i++) {
    const s = (i / 480) * len;
    while (k < L.length - 1 && L[k] < s) k++;
    const f = (s - L[k - 1]) / (L[k] - L[k - 1] || 1);
    q.push([
      pts[k - 1][0] + (pts[k][0] - pts[k - 1][0]) * f,
      pts[k - 1][1] + (pts[k][1] - pts[k - 1][1]) * f,
    ]);
  }
  const sm = q.map((_, i) => {
    let y = 0,
      z = 0,
      n = 0;
    const w = Math.min(14, i, 480 - i);
    for (let j = i - w; j <= i + w; j++) {
      y += q[j][0];
      z += q[j][1];
      n++;
    }
    return [y / n, z / n];
  }); // no kinks
  return {
    len,
    p: sm.map(([y, z], i) => {
      const u = sm[Math.max(0, i - 2)],
        v = sm[Math.min(480, i + 2)];
      return {
        s: (i / 480) * len,
        y,
        z,
        a: Math.atan2(-(v[1] - u[1]), v[0] - u[0]),
      };
    }),
  };
}
let PATH = HANG,
  TAG = "";
const at = (s) =>
  PATH[Math.min(PATH.length - 1, Math.max(0, Math.round((s / LEN) * 480)))];
function ribbon(th, pad, wd, x0 = 0.9, from = 0) {
  // cross-section swept along PATH
  const sec = [],
    N = 40;
  for (let i = 0; i < N; i++) {
    const a = (i / N) * TAU,
      c = Math.cos(a),
      s = Math.sin(a);
    sec.push([
      Math.sign(c) * Math.abs(c) ** 0.2 * 0.5,
      Math.sign(s) * Math.abs(s) ** 0.5 * (s > 0 ? 1 : 0.5),
    ]);
  }
  const v = [],
    uv = [],
    ix = [],
    P = PATH.filter((q, i) => i % 4 === 0 && q.s >= from);
  P.forEach((p, i) => {
    const w = wd(p.s),
      end = Math.min(1, p.s / 0.05 + 0.4),
      t = (th + pad * Math.max(0, 1 - p.s / 1.1)) * end;
    sec.forEach(([x, h]) => {
      const e = h * t;
      v.push(x * w, p.y + Math.sin(p.a) * e, p.z + Math.cos(p.a) * e);
      uv.push(x + 0.5, p.s * x0);
    });
    if (i)
      for (let k = 0; k < N; k++) {
        const a = (i - 1) * N + k,
          b = (i - 1) * N + ((k + 1) % N);
        ix.push(a, a + N, b, b, a + N, b + N);
      }
  });
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(v, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.setIndex(ix);
  g.computeVertexNormals();
  return g;
}
const plate = (w, h, t, b = 0.011, r = 0.012, cs = 6, bs = 3) => {
  const g = ext(rrect(w, h, r), t - 2 * b, b, cs, bs);
  g.translate(0, 0, -t / 2 + b);
  return g;
};
const domed = (w, h, t, c) => {
  const [a, b] = parts(plate(w, h, t, 0.014, 0.03, 4), 0.075);
  const f = (x, y) => -c * ((2 * y) / h) ** 2 - c * 0.35 * ((2 * x) / w) ** 2;
  return [warp(a, f), warp(b, f)];
};
function strap(c, m, K) {
  const half = new T.Group(),
    sport = c.strap === "oak" || c.strap === "naut",
    wd = sport
      ? (s) => 1.29 - 0.42 * Math.min(1, s / 1.9)
      : (s) => 1.0 - 0.17 * Math.min(1, s / 1.9);
  const row = (geom, mats, list) => half.add(inst(geom, mats, list)),
    put = (l, s, x, dz = 0, sy = 1) => {
      const p = at(s),
        w = wd(s);
      if (s < LEN)
        l.push(
          M4(
            x * w,
            p.y + Math.sin(p.a) * dz,
            p.z + Math.cos(p.a) * dz,
            -p.a,
            0,
            0,
            w,
            sy,
            1,
          ),
        );
    };
  if (c.strap !== "leather")
    half.add(
      new T.Mesh(
        once("core" + sport + TAG, () =>
          ribbon(0.012, 0, (s) => wd(s) * 0.96, 0.9, sport ? 0.03 : 0.16),
        ),
        m.dark,
      ),
    ); // what shows between the links
  if (c.strap === "jubilee") {
    // five-piece links: brushed outside, three small polished ones inside
    const p = 0.176,
      s0 = 0.074,
      A = [],
      B = [];
    for (let i = 0; i < Math.ceil(LEN / p); i++) {
      for (const k of [-1, 1]) put(A, s0 + (i + 0.5) * p, k * 0.3455);
      for (const k of [-1, 0, 1])
        put(B, s0 + (i + (i ? 0 : 0.27)) * p, k * 0.1275, 0.006, i ? 1 : 0.5);
    }
    const [a, b] = once("jA", () => domed(0.3, p - 0.01, 0.105, 0.012)),
      [q, r] = once("jB", () => domed(0.12, p - 0.01, 0.118, 0.018));
    row(a, m.satinY, A);
    row(b, m.polish, A);
    row(q, m.polish, B);
    row(r, m.polish, B);
    once("jE", () =>
      [
        [-0.4935, -0.1965],
        [-0.1885, -0.0665],
        [-0.0595, 0.0595],
        [0.0665, 0.1885],
        [0.1965, 0.4935],
      ].map(([x, y], i) => {
        const mid = i % 4 !== 0,
          s = poly([
            [x, 1.238],
            [y, 1.238],
            [y, 0.8],
            [x, 0.8],
          ]);
        return parts(ext(s, 0.12, 0.012, 8), 0.08).map((g) => {
          g.translate(0, 0, mid ? -0.06 : -0.068);
          return warp(g, lugDrop);
        });
      }),
    ).forEach(([x, y], i) =>
      half.add(
        new T.Mesh(x, i % 4 ? m.polish : m.satinY),
        new T.Mesh(y, m.polish),
      ),
    );
  } else if (c.strap === "steel") {
    const p = 0.315,
      s0 = 0.074,
      A = [],
      B = [];
    for (let i = 0; i < Math.ceil(LEN / p); i++) {
      for (const k of [-1, 1]) put(A, s0 + (i + 0.5) * p, k * 0.3555);
      put(B, s0 + (i + 1) * p, 0, 0.004);
    }
    row(
      once("oA", () => plate(0.28, p - 0.011, 0.105)),
      [m.satinY, m.polish],
      A,
    );
    row(
      once("oB", () => plate(0.418, p - 0.011, 0.112)),
      [c.flatmid ? m.satinY : m.polish, m.polish],
      B,
    );
    const H = [];
    put(H, s0 + p * 0.25, 0, 0.004);
    row(
      once("oH", () => plate(0.418, p / 2 - 0.011, 0.112)),
      [c.flatmid ? m.satinY : m.polish, m.polish],
      H,
    );
    const e = once("endl", () =>
      [
        [-0.4935, -0.2165],
        [-0.2085, 0.2085],
        [0.2165, 0.4935],
      ].map(([a, b], i) => {
        const s = new T.Shape();
        s.moveTo(a, i === 1 ? 1.235 : 1.24);
        s.lineTo(b, i === 1 ? 1.235 : 1.24);
        s.lineTo(b, 0.8);
        s.lineTo(a, 0.8);
        s.closePath();
        return parts(ext(s, 0.12, 0.011, 8), 0.08).map((q) => {
          q.translate(0, 0, i === 1 ? -0.062 : -0.068);
          return warp(q, lugDrop);
        });
      }),
    );
    e.forEach(([a, b], i) =>
      half.add(
        new T.Mesh(a, i === 1 && !c.flatmid ? m.polish : m.satinY),
        new T.Mesh(b, m.polish),
      ),
    );
  } else if (c.strap === "oak") {
    const p = 0.288,
      A = [],
      B = [],
      s0 = 0.045;
    for (let i = 0; i < Math.ceil(LEN / p); i++) {
      put(A, s0 + (i + 0.5) * p, 0);
      for (const k of [-1, 1]) put(B, s0 + (i + 1) * p, k * 0.098, -0.004);
    }
    for (const k of [-1, 1]) put(B, s0 + 0.012, k * 0.098, -0.004);
    const H = once("kA", () => {
      const h = (p - 0.012) / 2,
        n = 0.195,
        d = 0.082,
        s = poly([
          [-0.5, -h],
          [-n, -h],
          [-n, -h + d],
          [n, -h + d],
          [n, -h],
          [0.5, -h],
          [0.5, h],
          [n, h],
          [n, h - d],
          [-n, h - d],
          [-n, h],
          [-0.5, h],
        ]);
      const g = ext(s, 0.075, 0.018, 4);
      g.translate(0, 0, -0.056);
      return g;
    });
    row(H, [m.satinY, m.polish], A);
    row(
      once("kB", () => plate(0.182, 0.158, 0.1, 0.016)),
      [m.satinY, m.polish],
      B,
    );
  } else if (c.strap === "naut") {
    const p = 0.236,
      A = [],
      B = [],
      s0 = 0.045;
    for (let i = 0; i < Math.ceil(LEN / p); i++) {
      for (const k of [-1, 1]) put(A, s0 + (i + 0.5) * p, k * 0.343);
      put(B, s0 + (i + 0.5) * p, 0, 0.006);
    }
    row(
      once("uA", () => plate(0.314, p - 0.012, 0.1, 0.02, 0.03)),
      [m.satinY, m.polish],
      A,
    );
    const [q, r] = once("uB", () => domed(0.352, p - 0.02, 0.115, 0.016));
    row(q, m.polish, B);
    row(r, m.polish, B);
  } else {
    const lm = new T.MeshPhysicalMaterial({
      color: c.leather,
      roughness: 0.42,
      bumpMap: K.gator,
      bumpScale: 5,
      clearcoat: 0.35,
      clearcoatRoughness: 0.35,
    });
    m.all.push(lm);
    half.add(
      new T.Mesh(
        once("rib" + TAG, () => ribbon(0.06, 0.05, wd, 0.5)),
        lm,
      ),
    );
    const L = [];
    for (let s = 0.13; s < LEN - 0.04; s += 0.056)
      for (const k of [-1, 1]) {
        const q = at(s),
          w = wd(s),
          h = (0.06 + 0.05 * Math.max(0, 1 - s / 1.1)) * 0.93;
        L.push(
          M4(
            k * w * 0.452,
            q.y + Math.sin(q.a) * h,
            q.z + Math.cos(q.a) * h,
            -q.a,
            0,
            0.14 * k,
          ),
        );
      }
    const sm = new T.MeshStandardMaterial({ color: c.stitch, roughness: 0.75 });
    m.all.push(sm);
    half.add(
      inst(
        once("st", () => new T.CapsuleGeometry(0.0068, 0.03, 4, 10)),
        sm,
        L,
      ),
    );
  }
  if (c.strap === "leather" && !TAG)
    for (const o of half.children) o.position.set(0, -0.19, 0.035);
  const g = new T.Group(),
    b = half.clone();
  b.rotation.z = PI;
  g.add(half, b);
  g.userData = { a: half, b };
  return g;
}

/** The same strap, closed round a wrist (sizes in case radii), with its clasp. */
export function wornStrap(w, a, b) {
  const { len, p } = wrap(
    a,
    b,
    ...(w.c.strap === "leather" ? [0.98, -0.085] : [1.17, -0.12]),
  );
  PATH = p;
  LEN = len;
  TAG = "worn";
  let g;
  try {
    g = strap(w.c, w.m, w.K);
  } finally {
    PATH = HANG;
    LEN = 2.4;
    TAG = "";
    for (const k in GEO) if (k.includes("worn")) delete GEO[k];
  }
  const W = w.c.strap === "oak" || w.c.strap === "naut" ? 0.9 : 0.85,
    z = -0.25 - 2 * b - 0.13;
  const clasp =
    w.c.strap === "leather"
      ? ext(ringRect(W + 0.16, 0.5), 0.05, 0.012, 6)
      : plate(W, 1.1, 0.09, 0.016, 0.05);
  const c = new T.Mesh(clasp, [
    w.c.strap === "leather" ? w.m.polish : w.m.satinY,
    w.m.polish,
  ]);
  c.rotation.x = PI;
  c.position.z = z;
  g.add(c);
  if (w.c.strap !== "leather") {
    const f = plate(W * 0.985, 0.4, 0.05, 0.014, 0.04),
      d = new T.Mesh(f, [w.m.satinY, w.m.polish]);
    d.rotation.x = PI;
    d.position.z = z - 0.03;
    g.add(d);
    g.userData.own = [clasp, f];
  }
  g.userData.own ??= [clasp];
  return g;
}
const ringRect = (w, h) => {
  const s = rrect(w, h, 0.07);
  s.holes.push(
    new T.Path(
      rrect(w - 0.13, h - 0.13, 0.03)
        .getPoints(6)
        .reverse(),
    ),
  );
  return s;
};

/* ---------------------------------------------------------------- movement */
function movement(m) {
  // a generic automatic calibre, seen from the dial side
  const g = new T.Group(),
    spin = [],
    mesh = (k, f, mat, x = 0, y = 0, z = 0, p = g) => {
      const o = new T.Mesh(once(k, f), mat);
      o.position.set(x, y, z);
      p.add(o);
      return o;
    };
  mesh(
    "mp",
    () =>
      lathe(
        [
          [0, 0],
          [0.79, 0],
          [0.8, -0.012],
          [0.8, -0.03],
          [0.775, -0.034],
          [0.775, -0.07],
          [0, -0.07],
        ],
        0.006,
      ),
    m.perl,
  );
  const pit = (x, y, r) =>
    mesh(
      "pit" + r,
      () =>
        lathe(
          [
            [0, 0.002],
            [r - 0.012, 0.002],
            [r - 0.004, 0.006],
            [r, 0.003],
          ],
          0.002,
          96,
        ),
      m.ringS,
      x,
      y,
      0,
    );
  const put = (r, n, x, y, z, sp, mat, w, t = 0.018) => {
    const o = mesh(
      `g${r}${n}`,
      () =>
        ext(
          gear(r, n, Math.min(0.02, r * 0.11), Math.max(0.018, r * 0.09), sp),
          t,
          0.0028,
          14,
          2,
        ),
      mat,
      x,
      y,
      z,
    );
    o.userData.w = w;
    spin.push(o);
    mesh(
      "hubm",
      () =>
        lathe(
          [
            [0, 0.05],
            [0.013, 0.05],
            [0.016, 0.046],
            [0.018, 0.03],
            [0.03, 0.028],
            [0.034, 0.02],
            [0.034, -0.02],
          ],
          0.002,
          32,
        ),
      m.polish,
      x,
      y,
      z + 0.004,
    );
    mesh(
      "pinion",
      () => ext(gear(0.045, 12, 0.012, 0), 0.03, 0.002, 6, 2),
      m.polish,
      x,
      y,
      z - 0.03,
    ).userData.w = w;
  };
  pit(-0.42, 0.27, 0.29);
  pit(0.3, -0.42, 0.25);
  pit(0.36, 0.3, 0.24);
  put(0.26, 72, -0.42, 0.27, 0.018, 5, m.goldR, -0.2);
  put(0.3, 80, 0, 0.02, 0.05, 5, m.goldR, 0.12);
  put(0.21, 60, 0.36, 0.3, 0.075, 4, m.goldR, -0.35);
  put(0.16, 48, 0.02, 0.5, 0.05, 4, m.goldR, 0.6);
  put(0.115, 15, 0.52, -0.05, 0.06, 3, m.ringS, 1.6);
  put(0.1, 32, -0.1, -0.2, 0.09, 0, m.ringS, -0.7);
  put(0.075, 24, -0.215, -0.045, 0.085, 0, m.ringS, 0.9);
  const cover = mesh(
    "barrel",
    () =>
      lathe(
        [
          [0.03, 0.012],
          [0.16, 0.012],
          [0.165, 0.006],
          [0.17, 0.0],
        ],
        0.003,
        96,
      ),
    m.rayS,
    -0.42,
    0.27,
    0.042,
  );
  cover.userData.w = -0.2;
  const bs = new T.Shape();
  bs.absarc(0, 0, 0.772, PI * 1.02, PI * 1.56, false);
  bs.bezierCurveTo(0.09, -0.6, 0.02, -0.33, -0.1, -0.33);
  bs.bezierCurveTo(-0.35, -0.24, -0.5, -0.1, -0.768, -0.05);
  mesh(
    "bridge",
    () => ext(bs, 0.045, 0.014, 48, 4),
    [m.stripe, m.polish],
    0,
    0,
    0.02,
  );
  const b2 = new T.Shape();
  b2.absarc(0, 0, 0.772, PI * 0.16, PI * 0.44, false);
  b2.bezierCurveTo(0.1, 0.62, 0.2, 0.66, 0.3, 0.52);
  b2.bezierCurveTo(0.45, 0.42, 0.6, 0.42, 0.68, 0.36);
  mesh(
    "bridge2",
    () => ext(b2, 0.042, 0.014, 48, 4),
    [m.stripe, m.polish],
    0,
    0,
    0.085,
  );
  // balance: rim with gold weights, blued spring, cock
  const bal = new T.Group();
  bal.position.set(0.3, -0.42, 0.045);
  g.add(bal);
  mesh(
    "bal",
    () => {
      const s = ringS(0.205, 0.18);
      return ext(s, 0.022, 0.004, 96);
    },
    m.goldR,
    0,
    0,
    0,
    bal,
  );
  for (const a of [0, PI / 2])
    mesh(
      "balA",
      () => ext(rrect(0.37, 0.022, 0.004), 0.012, 0.003),
      m.goldR,
      0,
      0,
      0.004,
      bal,
    ).rotation.z = a;
  bal.add(
    inst(
      once("wt", () =>
        lathe(
          [
            [0, 0.012],
            [0.012, 0.012],
            [0.015, 0.008],
            [0.015, -0.012],
          ],
          0.002,
          20,
        ),
      ),
      m.polish,
      [0.4, 1.17, 1.97, 2.74, 3.54, 4.31, 5.11, 5.88].map((a) =>
        M4(Math.cos(a) * 0.165, Math.sin(a) * 0.165, 0.012),
      ),
    ),
  );
  const sp = [];
  for (let i = 0; i <= 900; i++) {
    const a = (i / 900) * 11 * TAU,
      r = 0.024 + (i / 900) * 0.112;
    sp.push(new T.Vector3(Math.cos(a) * r, Math.sin(a) * r, 0.036));
  }
  mesh(
    "spring",
    () => new T.TubeGeometry(new T.CatmullRomCurve3(sp), 1500, 0.0019, 6),
    m.blue,
    0,
    0,
    0,
    bal,
  );
  const ck = new T.Shape();
  ck.moveTo(0.36, -0.68);
  ck.bezierCurveTo(0.44, -0.62, 0.38, -0.5, 0.345, -0.42);
  ck.absarc(0.3, -0.42, 0.045, 0, PI, false);
  ck.bezierCurveTo(0.24, -0.52, 0.2, -0.64, 0.13, -0.755);
  ck.absarc(0, 0, 0.766, PI * 1.555, PI * 1.655, false);
  mesh(
    "cock",
    () => ext(ck, 0.035, 0.012, 32, 4),
    [m.stripe, m.polish],
    0,
    0,
    0.115,
  );
  // long click spring and lever
  const lv = new T.Shape();
  lv.moveTo(-0.7, 0.2);
  lv.bezierCurveTo(-0.74, 0.0, -0.62, 0.02, -0.5, -0.02);
  lv.lineTo(-0.5, -0.045);
  lv.bezierCurveTo(-0.64, -0.02, -0.77, -0.02, -0.72, 0.2);
  mesh(
    "lever",
    () => ext(lv, 0.014, 0.003, 24),
    [m.satinY, m.polish],
    0,
    0,
    0.012,
  );
  const J = [
      [0, 0.02, 0.102],
      [0.36, 0.3, 0.143],
      [0.02, 0.5, 0.102],
      [-0.42, 0.27, 0.07],
      [0.3, -0.42, 0.166],
      [-0.35, -0.42, 0.081],
      [0.52, -0.05, 0.112],
      [-0.14, -0.55, 0.081],
      [-0.55, -0.3, 0.081],
      [0.38, 0.6, 0.143],
    ],
    q = J.map((p) => M4(...p));
  g.add(
    inst(
      once("ruby", () =>
        lathe(
          [
            [0.007, 0.004],
            [0.012, 0.009],
            [0.024, 0.011],
            [0.031, 0.006],
            [0.032, -0.01],
          ],
          0.002,
          40,
        ),
      ),
      m.ruby,
      q,
    ),
    inst(
      once("jpin", () => new T.CircleGeometry(0.008, 20)),
      m.polish,
      J.map(([x, y, z]) => M4(x, y, z + 0.004)),
    ),
    inst(
      once("chat", () =>
        lathe(
          [
            [0.031, 0.007],
            [0.036, 0.004],
            [0.05, 0.01],
            [0.053, 0.007],
            [0.053, -0.01],
          ],
          0.002,
          48,
        ),
      ),
      m.gold,
      q,
    ),
  );
  const X = [
    [-0.62, -0.18, 0.079],
    [-0.08, -0.69, 0.079],
    [-0.22, -0.42, 0.079],
    [-0.52, -0.5, 0.079],
    [0.16, 0.7, 0.141],
    [0.6, 0.44, 0.141],
    [0.27, -0.66, 0.162],
    [0.68, -0.28, 0.004],
    [-0.68, 0.24, 0.026],
    [-0.2, 0.72, 0.004],
    [0.62, 0.12, 0.004],
  ].map(([x, y, z]) => M4(x, y, z, 0, 0, rnd() * 3));
  g.add(
    inst(
      once("scr", () =>
        ext(
          (() => {
            const s = new T.Shape(),
              h = 0.0042,
              r = 0.032,
              a = Math.asin(h / r);
            s.absarc(0, 0, r, a, PI - a, false);
            s.closePath();
            return s;
          })(),
          0.01,
          0.003,
          24,
        ),
      ),
      m.blueR,
      X.flatMap((k) => [k, k.clone().multiply(M4(0, 0, 0, 0, 0, PI))]),
    ),
    inst(
      once("scrB", () => new T.CircleGeometry(0.031, 32)),
      m.dark,
      X.map((k) => k.clone().multiply(M4(0, 0, 0.003))),
    ),
    inst(
      once("seat", () =>
        lathe(
          [
            [0.032, 0.0015],
            [0.043, 0.003],
            [0.045, 0.0],
          ],
          0.001,
          40,
        ),
      ),
      m.polish,
      X,
    ),
  );
  g.userData = { spin, bal };
  return g;
}

/* ------------------------------------------------------------------- watch */
/** Builds a watch in short parts, so a page that is already in use stays smooth between them. */
export function* watchParts(c, env, K) {
  const m = { all: [] },
    P = (o, f) => {
      const x = new T.MeshPhysicalMaterial({ envMap: env, ...o });
      if (f) finish(x, f);
      m.all.push(x);
      return x;
    },
    sc = c.metal ?? "#d6d8da",
    metal = (o, f) => P({ color: sc, metalness: 1, ...o }, f);
  m.polish = metal({ roughness: 0.075 });
  m.satinY = metal({ roughness: 0.27 }, F.y("0.13"));
  m.satinX = metal({ roughness: 0.27 }, F.x("0.13"));
  m.ringS = metal({ roughness: 0.24 }, F.ring("0.12"));
  m.rayS = metal({ roughness: 0.24 }, F.ray("0.14"));
  const wm = c.shape === "astro" ? { color: "#d6d8da" } : {};
  m.perl = metal({ ...wm, color: "#a9acb0", roughness: 0.3 }, F.perl());
  m.stripe = metal({ ...wm, color: "#c3c6c9", roughness: 0.24 }, F.stripe());
  m.gold = P({ color: "#e6b866", metalness: 1, roughness: 0.12 });
  m.goldR = P(
    { color: "#f0bd68", metalness: 1, roughness: 0.22 },
    F.ring("0.14"),
  );
  m.ruby = P({
    color: "#c4002f",
    roughness: 0.03,
    clearcoat: 1,
    emissive: "#38000a",
  });
  m.blue = P({ color: "#1b46c8", metalness: 1, roughness: 0.16 });
  m.blueR = P(
    { color: "#1d40b0", metalness: 1, roughness: 0.14 },
    F.ring("0.07"),
  );
  m.dark = P({ color: "#0b0b0d", roughness: 0.55, metalness: 0.3 });
  m.lume = P({
    color: "#eef2e6",
    roughness: 0.62,
    emissive: "#dfe8d4",
    emissiveIntensity: 0.1,
  });
  let date = null,
    gmt = null;
  const W = new T.Group(),
    L = {},
    layer = (n) => {
      const g = new T.Group();
      W.add(g);
      return (L[n] = g);
    },
    add = (g, geom, mat, x = 0, y = 0, z = 0) => {
      const o = new T.Mesh(geom, mat);
      o.position.set(x, y, z);
      g.add(o);
      return o;
    },
    pair = (g, [a, b], z = 0, M = m.polish) => {
      const q = new T.Group();
      q.position.z = z;
      add(q, a, [M, m.polish]);
      add(q, b, m.lume);
      g.add(q);
      return q;
    };
  const shp = c.shape ?? "oyster",
    astro = shp === "astro",
    sport = shp === "naut" || shp === "oak";

  yield;
  L.strap = strap(c, m, K);
  W.add(L.strap);
  yield;
  let g = layer("back");
  add(
    g,
    once("bk", () =>
      lathe(
        [
          [0, 0.03],
          [0.82, 0.03],
          [0.83, 0.02],
          [0.83, -0.01],
          [0.78, -0.035],
          [0.72, -0.045],
          [0.55, -0.045],
        ],
        0.006,
      ),
    ),
    m.rayS,
    0,
    0,
    -0.2,
  );
  add(
    g,
    once("bk2", () =>
      lathe(
        [
          [0.55, -0.045],
          [0.3, -0.05],
          [0, -0.05],
        ],
        0.004,
      ),
    ),
    m.ringS,
    0,
    0,
    -0.2,
  );
  add(
    g,
    once("bk3", () => ext(gear(0.8, 60, 0.02, 0), 0.02, 0.004, 4, 2)),
    m.polish,
    0,
    0,
    -0.232,
  );
  yield;
  L.move = movement(m);
  W.add(L.move);
  L.move.userData.z = -0.142;

  yield;
  g = layer("case");
  const [cap, side] = caseGeo(
    sport ? shp : astro ? "astro" : c.guard ? "guard" : "plain",
  );
  add(g, cap, astro || c.subs ? m.polish : m.satinY);
  add(g, side, m.polish);
  add(
    g,
    once("well", () =>
      lathe(
        [
          [0.842, 0.11],
          [0.842, -0.15],
        ],
        0,
      ),
    ),
    m.dark,
  ).material.side = T.DoubleSide;
  if (astro)
    add(
      g,
      once("aw", () =>
        lathe(
          [
            [0.99, -0.13],
            [1.03, -0.08],
            [1.03, 0.1],
            [0.99, 0.15],
            [0.86, 0.15],
          ],
          0.02,
        ),
      ),
      m.polish,
    );
  const cx = sport ? (shp === "naut" ? 1.095 : 1.03) : astro ? 1.03 : 1.005,
    cr = new T.Group();
  cr.position.set(cx, 0, -0.012);
  g.add(cr);
  add(
    cr,
    once("tube", () => {
      const q = lathe(
        [
          [0.075, 0.05],
          [0.075, 0.0],
          [0.09, 0.0],
          [0.09, -0.03],
        ],
        0.004,
        48,
      );
      q.rotateY(PI / 2);
      return q;
    }),
    m.polish,
  );
  add(
    cr,
    once(shp === "oak" ? "crH" : "crG", () => {
      const r = 0.122,
        s =
          shp === "oak"
            ? poly(
                [0, 1, 2, 3, 4, 5].map((i) => [
                  Math.cos(((i + 0.5) * PI) / 3) * r,
                  Math.sin(((i + 0.5) * PI) / 3) * r,
                ]),
              )
            : gear(r, 32, 0.0085, 0);
      const q = ext(s, 0.105, 0.012, 6);
      q.rotateY(PI / 2);
      q.translate(0.028, 0, 0);
      return q;
    }),
    [m.ringS, m.polish],
  );
  add(
    cr,
    once("crC", () => {
      const q = lathe(
        [
          [0, 0.018],
          [0.07, 0.016],
          [0.088, 0.008],
          [0.094, -0.004],
        ],
        0.005,
        64,
      );
      q.rotateY(PI / 2);
      return q;
    }),
    m.polish,
    0.133,
  );
  if (c.subs)
    for (const y of [0.45, -0.45]) {
      const a = Math.asin(y),
        p = new T.Group();
      p.position.set(Math.cos(a) * 1.0, y, -0.012);
      p.rotation.z = a;
      g.add(p);
      add(
        p,
        once("push", () => {
          const q = lathe(
            [
              [0, 0.135],
              [0.055, 0.135],
              [0.062, 0.128],
              [0.062, 0.085],
              [0.05, 0.08],
              [0.05, 0.065],
            ],
            0.006,
            48,
          );
          q.rotateY(PI / 2);
          return q;
        }),
        m.polish,
      );
      add(
        p,
        once("pushR", () => {
          const q = ext(gear(0.078, 28, 0.006, 0), 0.045, 0.004, 4);
          q.rotateY(PI / 2);
          q.translate(0.015, 0, 0);
          return q;
        }),
        m.polish,
      );
    }

  // dial: a real plate with a real window for the date
  yield;
  g = layer("dial");
  const holed = !!c.date,
    plateG = once("dial" + holed, () => {
      const s = new T.Shape();
      s.absarc(0, 0, 0.815, 0, TAU, false);
      if (holed)
        s.holes.push(
          poly(
            [
              [0.51, -0.058],
              [0.51, 0.058],
              [0.66, 0.058],
              [0.66, -0.058],
            ],
            T.Path,
          ),
        );
      const q = new T.ShapeGeometry(s, 160),
        p = q.attributes.position,
        u = q.attributes.uv;
      for (let i = 0; i < p.count; i++)
        u.setXY(i, 0.5 + p.getX(i) / 1.63, 0.5 + p.getY(i) / 1.63);
      return q;
    });
  const dm = P(
    {
      map: dialTex(c, 1024),
      metalness: c.matte ? 0 : c.stars ? 0.25 : c.flat ? 0.1 : 0.72,
      roughness: c.flat ? 0.22 : c.matte ? 0.42 : 0.33,
      anisotropy: c.sun ? 0.85 : 0,
      anisotropyMap: c.sun ? K.circ : null,
      clearcoat: c.flat || c.stars ? 0.8 : 0.3,
      clearcoatRoughness: 0.06,
    },
    (c.sun ? F.ray("0.09") : "") +
      (c.relief ? F[c.relief]() : "") +
      (c.subs ? F.azur() : "") || null,
  );
  add(g, plateG, dm, 0, 0, 0.05);
  add(
    g,
    once("dedge", () =>
      lathe(
        [
          [0.815, 0],
          [0.815, -0.03],
          [0, -0.03],
        ],
        0.003,
      ),
    ),
    m.ringS,
    0,
    0,
    0.05,
  );
  if (holed) {
    const fr = c.dots
      ? null
      : once("dfr", () => {
          const s = rrect(0.176, 0.142, 0.004);
          s.holes.push(pathOf(rrect(0.146, 0.112, 0.003)));
          return ext(s, 0.008, 0.005, 4);
        });
    date = add(
      g,
      once("dpl", () => new T.PlaneGeometry(0.17, 0.133)),
      P({ map: dateTex(c), roughness: 0.5 }),
      0.585,
      0,
      0.034,
    );
    add(
      g,
      once("dwl", () => {
        const s = rrect(0.152, 0.118, 0.001);
        s.holes.push(pathOf(rrect(0.1485, 0.1145, 0.001)));
        return ext(s, 0.015, 0, 2);
      }),
      c.dots ? m.dark : m.polish,
      0.585,
      0,
      0.0352,
    );
    if (fr) add(g, fr, m.polish, 0.585, 0, 0.05);
  }
  if (!astro) {
    const rt = P(
      {
        map: rehautTex(c.engrave),
        metalness: 1,
        roughness: 0.24,
        side: T.DoubleSide,
      },
      F.ring("0.08"),
    );
    add(
      g,
      once("reh", () =>
        lathe(
          [
            [0.796, 0],
            [0.838, 0.105],
          ],
          0,
          200,
        ),
      ),
      rt,
      0,
      0,
      0.05,
    );
  }

  yield;
  const H = new T.Group(),
    Mi = new T.Group(),
    S = new T.Group();
  let orbit = null,
    lens = null;
  if (astro) orbit = astronomia(c, m, { P, add, layer, H, Mi, S, pair });
  else {
    const bar = (w, l) =>
        once(`bar${w}${l}`, () =>
          framed(
            rrect(w, l, 0.006),
            pathOf(rrect(w - 0.026, l - 0.026, 0.002)),
            0.026,
            0.008,
          ),
        ),
      B = {},
      D = [];
    for (let i = 0; i < 12; i++) {
      const a = -(i / 12) * TAU + PI / 2,
        q = i % 3 === 0;
      if ((c.subs && q && i) || (c.date && i === 3)) continue;
      if (c.dots && i % 3) {
        D.push(M4(Math.cos(a) * 0.63, Math.sin(a) * 0.63, 0.05));
        continue;
      }
      if (c.dots && !i) {
        pair(
          g,
          once("tri", () =>
            framed(
              poly([
                [-0.1, 0.085],
                [0.1, 0.085],
                [0, -0.09],
              ]),
              poly(
                [
                  [-0.071, 0.069],
                  [0.071, 0.069],
                  [0, -0.055],
                ],
                T.Path,
              ),
              0.022,
              0.008,
            ),
          ),
          0.05,
        ).position.y = 0.61;
        continue;
      }
      const l = c.dots ? 0.19 : c.subs ? 0.12 : 0.175,
        w = c.dots ? 0.078 : c.subs ? 0.046 : 0.06,
        r = 0.712 - l / 2;
      for (const d of i === 0 && c.dbl ? [-0.037, 0.037] : [0])
        (B[`${w},${l}`] ??= []).push(
          M4(
            Math.cos(a) * r - Math.sin(a) * d,
            Math.sin(a) * r + Math.cos(a) * d,
            0.05,
            0,
            0,
            a - PI / 2,
          ),
        );
    }
    for (const [k, l] of Object.entries(B)) {
      const [a, b] = bar(...k.split(",").map(Number));
      g.add(inst(a, m.polish, l), inst(b, m.lume, l));
    }
    const dotG = once("dotM", () =>
        lathe(
          [
            [0.05, 0.02],
            [0.052, 0.031],
            [0.061, 0.031],
            [0.0665, 0.024],
            [0.0665, 0],
          ],
          0.004,
          64,
        ),
      ),
      dotL = once("dotL", () =>
        lathe(
          [
            [0, 0.027],
            [0.03, 0.026],
            [0.051, 0.022],
          ],
          0.004,
          48,
        ),
      );
    if (D.length) g.add(inst(dotG, m.polish, D), inst(dotL, m.lume, D));
    if (c.subs)
      for (const [x, y, k] of [
        [-0.37, 0, 0],
        [0.37, 0, 1],
        [0, -0.37, 2],
      ]) {
        add(
          g,
          once("sring", () =>
            lathe(
              [
                [0.1795, 0],
                [0.1805, 0.006],
                [0.185, 0.006],
                [0.187, 0],
              ],
              0.0015,
              96,
            ),
          ),
          m.polish,
          x,
          y,
          0.05,
        );
        const h = add(
          g,
          once("shand", () =>
            ext(
              poly([
                [-0.0055, -0.045],
                [0.0055, -0.045],
                [0.0055, 0],
                [0.0035, 0.14],
                [0, 0.148],
                [-0.0035, 0.14],
                [-0.0055, 0],
              ]),
              0.006,
              0.002,
            ),
          ),
          m.dark,
          x,
          y,
          0.064,
        );
        (g.userData.sub ??= [])[k] = h;
        add(
          g,
          once("scap", () =>
            lathe(
              [
                [0, 0.014],
                [0.011, 0.013],
                [0.016, 0.006],
                [0.016, -0.014],
              ],
              0.003,
              32,
            ),
          ),
          m.polish,
          x,
          y,
          0.066,
        );
      }
    yield;
    g = layer("hands");
    if (c.dots) {
      pair(
        H,
        once("mhS", () =>
          framed(
            poly([
              [-0.031, -0.1],
              [0.031, -0.1],
              [0.034, 0.215],
              [-0.034, 0.215],
            ]),
            poly(
              [
                [-0.016, 0.065],
                [0.016, 0.065],
                [0.0175, 0.182],
                [-0.0175, 0.182],
              ],
              T.Path,
            ),
            0.012,
            0.006,
          ),
        ),
      );
      const [a, b] = once("mhR", () => {
        const s = new T.Shape();
        s.absarc(0, 0.285, 0.093, 0, TAU, false);
        const L = [0, 1, 2].map((i) => {
          const e = PI / 2 + (i * TAU) / 3,
            f = e + 0.17,
            t = e + TAU / 3 - 0.17,
            q = (f + t) / 2,
            h = new T.Path();
          h.moveTo(Math.cos(q) * 0.02, 0.285 + Math.sin(q) * 0.02);
          h.lineTo(Math.cos(f) * 0.075, 0.285 + Math.sin(f) * 0.075);
          h.absarc(0, 0.285, 0.075, f, t, false);
          h.lineTo(Math.cos(q) * 0.02, 0.285 + Math.sin(q) * 0.02);
          return h;
        });
        s.holes.push(...L);
        return [
          ext(s, 0.012, 0.005, 40),
          toCreasedNormals(
            new T.ExtrudeGeometry(
              L.map((h) => new T.Shape(h.getPoints(20))),
              { depth: 0.014, bevelEnabled: false },
            ),
            0.5,
          ),
        ];
      });
      add(H, a, m.polish);
      add(H, b, m.lume);
      pair(
        H,
        once("mhT", () =>
          framed(
            poly([
              [-0.04, 0.362],
              [0.04, 0.362],
              [0, 0.482],
            ]),
            poly(
              [
                [-0.0215, 0.374],
                [0.0215, 0.374],
                [0, 0.44],
              ],
              T.Path,
            ),
            0.012,
            0.005,
          ),
        ),
      );
      pair(
        Mi,
        once("mmS", () =>
          framed(
            poly([
              [-0.029, -0.13],
              [0.029, -0.13],
              [0.034, 0.6],
              [0, 0.69],
              [-0.034, 0.6],
            ]),
            poly(
              [
                [-0.0145, 0.13],
                [0.0145, 0.13],
                [0.0185, 0.594],
                [0, 0.645],
                [-0.0185, 0.594],
              ],
              T.Path,
            ),
            0.012,
            0.006,
          ),
        ),
      );
    } else {
      const s = c.subs ? 0.8 : 1;
      pair(
        H,
        once("shS" + s, () =>
          framed(
            stick(0.074 * s, -0.1, 0.45),
            pathOf(stick(0.043 * s, 0.09, 0.432)),
            0.013,
            0.006,
          ),
        ),
      );
      pair(
        Mi,
        once("smS" + s, () =>
          framed(
            stick(0.062 * s, -0.13, 0.69),
            pathOf(stick(0.034 * s, 0.11, 0.673)),
            0.013,
            0.006,
          ),
        ),
      );
    }
    add(
      S,
      once(c.subs ? "secC" : "secG", () =>
        ext(
          c.subs
            ? poly([
                [-0.009, 0],
                [-0.0045, 0.6],
                [-0.02, 0.6],
                [0, 0.66],
                [-0.003, 0.76],
                [0.003, 0.76],
                [0, 0.66],
                [0.02, 0.6],
                [0.0045, 0.6],
                [0.009, 0],
                [0.014, -0.04],
                [0.02, -0.22],
                [-0.02, -0.22],
                [-0.014, -0.04],
              ])
            : poly([
                [-0.0065, 0],
                [-0.0032, 0.755],
                [0.0032, 0.755],
                [0.0065, 0],
                [0.012, -0.03],
                [0.014, -0.21],
                [-0.014, -0.21],
                [-0.012, -0.03],
              ]),
          0.005,
          0.0022,
          4,
        ),
      ),
      m.polish,
    );
    if (c.dots) {
      const q = new T.Group();
      q.position.set(0, 0.52, 0.001);
      q.scale.set(0.6, 0.6, 0.42);
      S.add(q);
      add(q, dotG, m.polish);
      add(q, dotL, m.lume);
    }
    if (c.gmt) {
      // second time zone: a slim red hand that goes round once a day
      gmt = new T.Group();
      gmt.position.z = 0.074;
      const red = P({
          color: "#c8141f",
          roughness: 0.3,
          clearcoat: 0.8,
          clearcoatRoughness: 0.05,
        }),
        [a, b] = once("gT", () =>
          framed(
            poly([
              [-0.062, 0.6],
              [0.062, 0.6],
              [0, 0.735],
            ]),
            poly(
              [
                [-0.036, 0.614],
                [0.036, 0.614],
                [0, 0.694],
              ],
              T.Path,
            ),
            0.008,
            0.004,
          ),
        );
      add(
        gmt,
        once("gS", () =>
          ext(
            poly([
              [-0.0125, -0.1],
              [0.0125, -0.1],
              [0.0085, 0.606],
              [-0.0085, 0.606],
            ]),
            0.006,
            0.003,
          ),
        ),
        red,
      );
      add(gmt, a, [red, red]);
      add(gmt, b, m.lume);
      g.add(gmt);
    }
    H.position.z = 0.092;
    Mi.position.z = 0.124;
    S.position.z = 0.154;
    add(
      g,
      once("capA", () =>
        lathe(
          [
            [0, 0.034],
            [0.012, 0.034],
            [0.015, 0.03],
            [0.034, 0.027],
            [0.04, 0.02],
            [0.04, -0.09],
          ],
          0.004,
          64,
        ),
      ),
      m.polish,
      0,
      0,
      0.138,
    );
    g.add(H, Mi, S);

    yield;
    g = layer("bezel");
    if (shp === "oak") {
      add(
        g,
        once("ob1", () =>
          octo([
            [1.0, -0.012, 1],
            [1.0, 0.036, 1],
            [0.948, 0.088, 1],
          ]),
        ),
        m.polish,
        0,
        0,
        0.1,
      );
      add(
        g,
        once("ob2", () =>
          octo([
            [0.948, 0.088, 1],
            [0.905, 0.0895, 0.6],
            [0.846, 0.091, 0],
          ]),
        ),
        m.satinY,
        0,
        0,
        0.1,
      );
      add(
        g,
        once("ob3", () =>
          lathe(
            [
              [0.846, 0.091],
              [0.836, 0.08],
              [0.836, 0],
            ],
            0.005,
          ),
        ),
        m.polish,
        0,
        0,
        0.1,
      );
      const q = [];
      for (let i = 0; i < 8; i++) {
        const a = ((i + 0.5) * PI) / 4;
        q.push(M4(Math.cos(a) * 0.94, Math.sin(a) * 0.94, 0.183, 0, 0, a));
      }
      const hx = (r) =>
        [0, 1, 2, 3, 4, 5].map((i) => [
          Math.cos((i * PI) / 3) * r,
          Math.sin((i * PI) / 3) * r,
        ]);
      g.add(
        inst(
          once("hxS", () => {
            const s = poly(hx(0.059));
            s.holes.push(poly(hx(0.053), T.Path));
            return ext(s, 0.0068, 0, 2);
          }),
          m.dark,
          q,
        ),
        inst(
          once("hxT", () => {
            const half = (k) => {
              const s = new T.Shape(),
                p = hx(0.0525),
                h = 0.0052 * k;
              const pts = p.filter(([, y]) => y * k > 0.001);
              s.moveTo(-0.0495, h);
              if (k > 0)
                for (const [x, y] of pts.slice().reverse()) s.lineTo(x, y);
              else for (const [x, y] of pts) s.lineTo(x, y);
              s.lineTo(0.0495, h);
              s.closePath();
              return s;
            };
            return ext([half(1), half(-1)], 0.011, 0.0035, 2);
          }),
          [m.ringS, m.polish],
          q,
        ),
        inst(
          once("hxB", () => new T.ShapeGeometry(poly(hx(0.053)))),
          m.dark,
          q.map((k) => k.clone().multiply(M4(0, 0, 0.007))),
        ),
      );
    } else if (shp === "naut") {
      add(
        g,
        once("nb1", () =>
          octo(
            [
              [0.985, -0.012, 1],
              [0.985, 0.026, 1],
              [0.972, 0.044, 1],
              [0.948, 0.062, 1],
            ],
            true,
          ),
        ),
        m.polish,
        0,
        0,
        0.1,
      );
      add(
        g,
        once("nb2", () =>
          octo(
            [
              [0.948, 0.062, 1],
              [0.91, 0.078, 0.8],
              [0.866, 0.09, 0.3],
            ],
            true,
          ),
        ),
        m.satinY,
        0,
        0,
        0.1,
      );
      add(
        g,
        once("nb3", () =>
          octo(
            [
              [0.866, 0.09, 0.3],
              [0.846, 0.092, 0],
              [0.836, 0.08, 0],
              [0.836, 0, 0],
            ],
            true,
          ),
        ),
        m.polish,
        0,
        0,
        0.1,
      );
    } else {
      const flat = (q) => {
          const p = q.attributes.position,
            u = q.attributes.uv;
          for (let i = 0; i < p.count; i++)
            u.setXY(i, 0.5 + p.getX(i) / 1.9, 0.5 + p.getY(i) / 1.9);
          return q;
        },
        bt = bezelTex(c)(1024),
        bc = cutTex(bt),
        cer = P({
          map: bt,
          metalnessMap: bc,
          roughnessMap: bc,
          bumpMap: bc,
          bumpScale: c.gmt ? 1.6 : 1,
          metalness: 1,
          roughness: 1,
          specularIntensity: c.gmt ? 0.35 : 0.75,
          envMapIntensity: c.gmt ? 0.5 : 0.7,
        });
      m.cer = cer;
      if (c.subs) {
        add(
          g,
          once("tb", () =>
            flat(
              lathe(
                [
                  [0.965, 0.045],
                  [0.93, 0.066],
                  [0.852, 0.086],
                ],
                0.004,
                200,
              ),
            ),
          ),
          cer,
          0,
          0,
          0.12,
        );
        add(
          g,
          once("tb2", () =>
            lathe(
              [
                [0.99, -0.01],
                [0.99, 0.028],
                [0.982, 0.042],
                [0.965, 0.045],
              ],
              0.005,
            ),
          ),
          m.polish,
          0,
          0,
          0.12,
        );
        add(
          g,
          once("tb3", () =>
            lathe(
              [
                [0.852, 0.086],
                [0.838, 0.082],
                [0.836, 0],
              ],
              0.004,
            ),
          ),
          m.polish,
          0,
          0,
          0.12,
        );
      } else {
        add(
          g,
          once("coin", () => {
            const p = [],
              n = 60;
            for (let i = 0; i < n * 14; i++) {
              const a = (i / (n * 14)) * TAU,
                t = Math.abs(((i % 14) / 14) * 2 - 1),
                k = 1 - smooth(0.42, 0.8, 1 - t);
              p.push([
                Math.cos(a) * (0.99 - 0.021 * k ** 1.3),
                Math.sin(a) * (0.99 - 0.021 * k ** 1.3),
              ]);
            }
            const s = poly(p),
              h = new T.Path();
            h.absarc(0, 0, 0.934, 0, TAU, true);
            s.holes.push(h);
            return ext(s, 0.062, 0.011, 200, 4);
          }),
          m.polish,
          0,
          0,
          0.105,
        );
        add(
          g,
          once("dins", () =>
            flat(
              lathe(
                [
                  [0.9365, 0.0],
                  [0.9345, 0.006],
                  [0.845, 0.03],
                ],
                0.002,
                200,
              ),
            ),
          ),
          cer,
          0,
          0,
          0.176,
        );
        add(
          g,
          once("dins2", () =>
            lathe(
              [
                [0.845, 0.03],
                [0.838, 0.028],
                [0.836, -0.07],
              ],
              0.003,
            ),
          ),
          m.polish,
          0,
          0,
          0.176,
        );
        if (!c.gmt)
          add(
            g,
            once("pipR", () =>
              lathe(
                [
                  [0.0125, 0.007],
                  [0.0165, 0.007],
                  [0.0185, 0.002],
                  [0.0185, -0.006],
                ],
                0.002,
                40,
              ),
            ),
            m.polish,
            0,
            0.899,
            0.195,
          );
        if (!c.gmt)
          add(
            g,
            once("pip", () =>
              lathe(
                [
                  [0, 0.011],
                  [0.007, 0.009],
                  [0.0135, 0.002],
                ],
                0.003,
                32,
              ),
            ),
            m.lume,
            0,
            0.899,
            0.195,
          );
      }
    }
  }
  yield;
  g = layer("glass");
  const gm = P({
    color: "#ffffff",
    roughness: 0,
    transparent: true,
    opacity: 0.045,
    ior: 1.6,
    specularIntensity: 1,
    envMapIntensity: 0.7,
    depthWrite: false,
  });
  L.glassMat = gm;
  const rim = P({
    color: "#eaf2f6",
    roughness: 0.02,
    transparent: true,
    opacity: 0.2,
    envMapIntensity: 1.2,
    depthWrite: false,
  });
  if (astro) {
    add(
      g,
      once("dome", () => {
        const p = [];
        for (let i = 0; i <= 28; i++) {
          const a = (i / 28) * (PI / 2);
          p.push([
            Math.sin(a) ** 0.8 * 0.862,
            0.12 + Math.cos(a) ** 0.72 * 0.5,
          ]);
        }
        p.push([0.862, 0.02]);
        return lathe(p, 0.002, 160);
      }),
      gm,
      0,
      0,
      0.1,
    ).renderOrder = 5;
    add(
      g,
      once("domeR", () =>
        lathe(
          [
            [0.862, 0.13],
            [0.866, 0.1],
            [0.866, 0.03],
          ],
          0.004,
        ),
      ),
      rim,
      0,
      0,
      0.1,
    ).renderOrder = 6;
  } else {
    const z = c.dots ? 0.212 : c.subs ? 0.2 : 0.186;
    add(
      g,
      once("gl", () => {
        const p = [[0, 0.02]];
        for (let i = 1; i <= 16; i++) {
          const r = (i / 16) * 0.815;
          p.push([r, 0.02 - 0.012 * (r / 0.815) ** 2]);
        }
        return lathe(p, 0.001, 160);
      }),
      gm,
      0,
      0,
      z,
    ).renderOrder = 5;
    add(
      g,
      once("glR", () =>
        lathe(
          [
            [0.815, 0.008],
            [0.832, -0.008],
            [0.834, -0.05],
          ],
          0.003,
          200,
        ),
      ),
      rim,
      0,
      0,
      z,
    ).renderOrder = 6;
    if (c.dots) {
      const q = new T.Group();
      q.position.set(0.585, 0, z + 0.017);
      g.add(q);
      const [a, b] = once("cyc", () =>
        parts(ext(rrect(0.262, 0.2, 0.045), 0.006, 0.008, 12, 4), 0.03).map(
          (k) =>
            warp(
              k,
              (x, y) =>
                0.016 *
                Math.max(0, 1 - (x / 0.131) ** 2) *
                Math.max(0, 1 - (y / 0.1) ** 2),
            ),
        ),
      );
      add(q, a, gm).renderOrder = 7;
      add(q, b, gm).renderOrder = 7;
      lens = add(
        q,
        once("lens", () => new T.ShapeGeometry(rrect(0.206, 0.158, 0.012))),
        P({ map: dateTex(c), roughness: 0.35 }),
        0,
        0,
        -0.003,
      );
      const p = lens.geometry.attributes;
      if (!lens.geometry.userData.uv) {
        for (let i = 0; i < p.position.count; i++)
          p.uv.setXY(
            i,
            0.5 + p.position.getX(i) / 0.206,
            0.5 + p.position.getY(i) / 0.158,
          );
        lens.geometry.userData.uv = 1;
      }
    }
  }
  const sh = new T.Mesh(
    once("shp", () => new T.PlaneGeometry(1, 1)),
    new T.MeshBasicMaterial({
      map: K.shade,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    }),
  );
  sh.position.set(0.28, -0.35, -1.5);
  sh.scale.set(4.4, 6.6, 1);
  sh.renderOrder = -1;
  /** Sharper print and reflections for the one watch that is open. */
  const hd = (N, e) => {
    const swap = (mt, t) => {
      mt.map.dispose();
      mt.map = t;
      mt.needsUpdate = true;
    };
    swap(dm, dialTex(c, N));
    if (m.cer) {
      swap(m.cer, bezelTex(c)(Math.min(N, 3072)));
      m.cer.metalnessMap.dispose();
      m.cer.metalnessMap =
        m.cer.roughnessMap =
        m.cer.bumpMap =
          cutTex(m.cer.map);
    }
    if (e) for (const x of m.all) x.envMap = e;
  };
  const dateM = date?.material,
    look = (v) => {
      if (lens) {
        lens.visible = v;
        date.material = v ? m.dark : dateM;
      }
    }; // through the lens only the magnified date is seen
  return {
    look,
    gmt,
    shade: sh,
    g: W,
    L,
    m,
    H,
    M: Mi,
    S,
    lens,
    hd,
    env,
    sub: L.dial.userData.sub,
    move: L.move.userData,
    orbit,
    c,
    K,
  };
}

/* -------------------------------------------------------------- astronomia */
function astronomia(c, m, { P, add, layer, H, Mi, S }) {
  let g = layer("hands");
  const orbit = new T.Group();
  orbit.position.z = 0.12;
  g.add(orbit);
  add(
    orbit,
    once("hub", () =>
      lathe(
        [
          [0, 0.215],
          [0.03, 0.212],
          [0.045, 0.2],
          [0.05, 0.17],
          [0.075, 0.15],
          [0.08, 0.12],
          [0.13, 0.1],
          [0.14, 0.085],
          [0.14, 0.0],
          [0.16, -0.01],
          [0.16, -0.06],
        ],
        0.006,
        96,
      ),
    ),
    m.polish,
  );
  add(
    orbit,
    once("hubg", () => ext(gear(0.27, 96, 0.014, 0.03, 6), 0.02, 0.003, 14, 2)),
    m.goldR,
  );
  add(
    orbit,
    once("hubg2", () => ext(gear(0.105, 36, 0.01, 0.02), 0.018, 0.003, 10, 2)),
    m.goldR,
    0,
    0,
    0.115,
  );
  const hubS = [0, 1, 2, 3, 4, 5].map((i) =>
    M4(Math.cos((i * PI) / 3) * 0.1, Math.sin((i * PI) / 3) * 0.1, 0.112),
  );
  orbit.add(
    inst(
      once("tsc", () =>
        lathe(
          [
            [0, 0.006],
            [0.01, 0.006],
            [0.013, 0.003],
            [0.013, -0.01],
          ],
          0.002,
          24,
        ),
      ),
      m.blue,
      hubS,
    ),
  );
  const armS = () => {
      const s = new T.Shape();
      s.moveTo(-0.034, 0.05);
      s.bezierCurveTo(-0.03, 0.2, -0.014, 0.24, -0.02, 0.43);
      s.lineTo(0.02, 0.43);
      s.bezierCurveTo(0.014, 0.24, 0.03, 0.2, 0.034, 0.05);
      s.closePath();
      return s;
    },
    arm = once("arm", () => ext(armS(), 0.026, 0.008, 24, 4)); // four arms
  const seat = [0, 1, 2, 3].map((k) => {
    const a = new T.Group();
    a.rotation.z = (k * PI) / 2 + 0.5;
    orbit.add(a);
    add(a, arm, [m.satinY, m.polish], 0, 0, 0.05);
    const t = new T.Group();
    t.position.set(0, 0.52, 0.13);
    a.add(t);
    return t;
  });
  // 1: the time
  const cl = new T.Group();
  seat[0].add(cl);
  add(
    cl,
    once("ad", () => new T.CircleGeometry(0.256, 96)),
    P({
      map: texOf(
        canvas(1536, 1536, (x) => {
          x.scale(3, 3);
          const q = x.createRadialGradient(256, 256, 60, 256, 256, 256);
          q.addColorStop(0, "#faf6ee");
          q.addColorStop(1, "#e6ddcd");
          x.fillStyle = q;
          x.fillRect(0, 0, 512, 512);
          x.translate(256, 256);
          x.fillStyle = "#15110d";
          x.textAlign = "center";
          x.textBaseline = "middle";
          [
            "XII",
            "I",
            "II",
            "III",
            "IV",
            "V",
            "VI",
            "VII",
            "VIII",
            "IX",
            "X",
            "XI",
          ].forEach((t, i) => {
            x.save();
            x.rotate((i * PI) / 6);
            x.translate(0, -186);
            if (i > 3 && i < 9) x.rotate(PI);
            x.font = "500 50px Frk";
            x.fillText(t, 0, 2);
            x.restore();
          });
          for (let i = 0; i < 60; i++) {
            x.save();
            x.rotate((i / 60) * TAU);
            x.fillRect(-(i % 5 ? 0.8 : 2.2), -245, i % 5 ? 1.6 : 4.4, 14);
            x.restore();
          }
          x.strokeStyle = "#15110d";
          x.lineWidth = 1;
          for (const r of [230, 158]) {
            x.beginPath();
            x.arc(0, 0, r, 0, 7);
            x.stroke();
          }
          x.font = "500 21px Frk";
          x.fillText("JACOB & CO.", 0, -86);
        }),
      ),
      roughness: 0.4,
      clearcoat: 0.5,
    }),
    0,
    0,
    0.012,
  );
  add(
    cl,
    once("ar", () =>
      lathe(
        [
          [0.254, 0.01],
          [0.256, 0.03],
          [0.266, 0.046],
          [0.282, 0.034],
          [0.288, 0.02],
          [0.288, -0.02],
          [0, -0.02],
        ],
        0.005,
        128,
      ),
    ),
    m.polish,
  );
  const blued = (k, L, w) =>
    once(k, () => {
      const s = new T.Shape();
      s.moveTo(-w, -0.045);
      s.lineTo(w, -0.045);
      s.lineTo(w * 0.7, L * 0.62);
      s.bezierCurveTo(w * 2.6, L * 0.7, w * 1.6, L * 0.84, 0, L);
      s.bezierCurveTo(
        -w * 1.6,
        L * 0.84,
        -w * 2.6,
        L * 0.7,
        -w * 0.7,
        L * 0.62,
      );
      s.closePath();
      return ext(s, 0.004, 0.002, 16);
    });
  add(H, blued("aH", 0.142, 0.0085), m.blue);
  add(Mi, blued("aM", 0.212, 0.0062), m.blue);
  add(
    cl,
    once("acap", () =>
      lathe(
        [
          [0, 0.03],
          [0.012, 0.028],
          [0.016, 0.02],
          [0.016, 0],
        ],
        0.003,
        32,
      ),
    ),
    m.polish,
    0,
    0,
    0.014,
  );
  H.position.z = 0.02;
  Mi.position.z = 0.03;
  cl.add(H, Mi, S);
  // 2: the globe, 4: the stone, both in a claw
  const claw = (p) => {
    add(
      p,
      once("cup", () =>
        lathe(
          [
            [0.03, -0.01],
            [0.04, 0.0],
            [0.1, 0.03],
            [0.112, 0.05],
            [0.104, 0.054],
            [0.03, 0.02],
          ],
          0.004,
          64,
        ),
      ),
      m.polish,
      0,
      0,
      -0.1,
    );
  };
  const gl = add(
    seat[1],
    once("glb", () => new T.SphereGeometry(0.152, 96, 64)),
    P({
      map: globeTex(false),
      metalnessMap: globeTex(true),
      roughnessMap: null,
      metalness: 1,
      roughness: 0.2,
      clearcoat: 1,
      clearcoatRoughness: 0.03,
    }),
    0,
    0,
    0.045,
  );
  claw(seat[1]);
  const axis = add(
    seat[1],
    once("axis", () => {
      const q = new T.TorusGeometry(0.168, 0.0045, 12, 96);
      return q;
    }),
    m.polish,
    0,
    0,
    0.045,
  );
  axis.rotation.set(0.3, 0.5, 0);
  const st = add(
    seat[3],
    once("gem", () => new T.IcosahedronGeometry(0.148, 3)),
    P({
      color: "#ffffff",
      metalness: 1,
      roughness: 0,
      flatShading: true,
      iridescence: 0.7,
      iridescenceIOR: 1.9,
      envMapIntensity: 1.9,
    }),
    0,
    0,
    0.05,
  );
  claw(seat[3]);
  // 3: the tourbillon, turning on three axes
  const tb = new T.Group();
  seat[2].add(tb);
  tb.position.z = 0.055;
  const cage = once("cage", () => {
    const s = ringS(0.206, 0.19),
      q = ext(s, 0.01, 0.003, 96);
    q.translate(0, 0, -0.005);
    return q;
  });
  add(tb, cage, [m.satinY, m.polish]).scale.setScalar(1.05);
  const r2 = add(tb, cage, [m.satinY, m.polish]);
  r2.rotation.x = PI / 2;
  const inn = new T.Group();
  tb.add(inn);
  for (const z of [-0.07, 0.07]) {
    const a = add(
      inn,
      once("tri3", () => {
        const s = ringS(0.13, 0.112);
        return ext(s, 0.008, 0.003, 72);
      }),
      m.polish,
      0,
      0,
      z,
    );
    add(
      inn,
      once("tri4", () => {
        const s = new T.Shape();
        for (let i = 0; i < 3; i++) {
          const e = (i * TAU) / 3;
          for (const [r, d] of [
            [0.022, -0.5],
            [0.12, -0.05],
            [0.12, 0.05],
            [0.022, 0.5],
          ]) {
            const x = Math.cos(e + d) * r,
              y = Math.sin(e + d) * r;
            if (i || d !== -0.5) s.lineTo(x, y);
            else s.moveTo(x, y);
          }
        }
        s.closePath();
        return ext(s, 0.008, 0.003, 8);
      }),
      m.polish,
      0,
      0,
      z,
    );
    void a;
  }
  inn.add(
    inst(
      once("pil", () => {
        const q = lathe(
          [
            [0.009, -0.07],
            [0.005, -0.05],
            [0.005, 0.05],
            [0.009, 0.07],
          ],
          0.003,
          24,
          true,
        );
        return q;
      }),
      m.polish,
      [0, 1, 2].map((i) =>
        M4(Math.cos((i * TAU) / 3) * 0.12, Math.sin((i * TAU) / 3) * 0.12, 0),
      ),
    ),
  );
  add(
    inn,
    once("esc", () =>
      ext(gear(0.075, 15, 0.016, 0.012, 3), 0.008, 0.002, 10, 2),
    ),
    m.goldR,
    0,
    0,
    -0.045,
  );
  const bw = new T.Group();
  inn.add(bw);
  add(
    bw,
    once("tbal", () => ext(ringS(0.1, 0.086), 0.014, 0.003, 72)),
    m.goldR,
  );
  add(
    bw,
    once("tbalA", () => ext(rrect(0.18, 0.012, 0.003), 0.008, 0.002)),
    m.goldR,
    0,
    0,
    0.003,
  );
  const sp = [];
  for (let i = 0; i <= 500; i++) {
    const a = (i / 500) * 8 * TAU,
      r = 0.012 + (i / 500) * 0.056;
    sp.push(new T.Vector3(Math.cos(a) * r, Math.sin(a) * r, 0.03));
  }
  add(
    bw,
    once(
      "tspr",
      () => new T.TubeGeometry(new T.CatmullRomCurve3(sp), 900, 0.0013, 5),
    ),
    m.blue,
  );
  add(
    tb,
    once("tax", () => new T.CylinderGeometry(0.0065, 0.0065, 0.42, 20)),
    m.polish,
  );
  orbit.userData = { cl, gl, tb, st, seat, bw };
  g = layer("bezel");
  add(
    g,
    once("abz", () =>
      lathe(
        [
          [1.0, 0],
          [1.0, 0.025],
          [0.965, 0.055],
          [0.9, 0.075],
          [0.872, 0.07],
          [0.866, 0],
        ],
        0.01,
        200,
      ),
    ),
    m.polish,
    0,
    0,
    0.135,
  );
  return orbit;
}
