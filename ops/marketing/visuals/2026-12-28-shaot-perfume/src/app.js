import qrcode from "qrcode-generator";
const $ = (s) => document.querySelector(s);
const P = [
  {
    n: "שחר",
    h: "05:30",
    from: 5,
    c: [1, 0.56, 0.46],
    p: [329, 479],
    l: "האוויר לפני שמישהו התעורר. פריחת הדר על עור חם.",
    t: ["אשכולית ורודה", "פריחת תפוז", "מאסק לבן"],
    cap: 0.455,
  },
  {
    n: "שקיעה",
    h: "18:45",
    from: 12,
    c: [1, 0.69, 0.33],
    p: [349, 499],
    l: "החום האחרון על אבן ירושלמית. ענבר, דבש, מעט עשן.",
    t: ["קליפת תפוז", "דבש וזעפרן", "ענבר"],
    cap: 0.445,
  },
  {
    n: "ערב",
    h: "21:00",
    from: 19,
    c: [0.86, 0.5, 0.87],
    p: [349, 499],
    l: "מישהו נכנס לחדר, וכולם מסתובבים. שזיף, ורד ועור.",
    t: ["שזיף", "ורד", "עור ופצ׳ולי"],
    cap: 0.445,
  },
  {
    n: "חצות",
    h: "00:00",
    from: 23,
    c: [0.4, 0.62, 1],
    p: [379, 529],
    l: "ים שחור וחלון פתוח באוטו. מלח, לבנדר וארז.",
    t: ["מלח ים", "לבנדר", "ארז"],
    cap: 0.375,
  },
  {
    n: "לבנה",
    h: "03:15",
    from: 2,
    c: [0.86, 0.9, 0.97],
    p: [329, 479],
    l: "השעה הכי שקטה. כותנה נקייה, אירוס ועץ בהיר.",
    t: ["אלדהידים", "אירוס", "עץ קשמיר"],
    cap: 0.445,
  },
];
// Bottle outlines in picture space (0..1): they drive depth and the moving glint.
const SH = [
  (g) => {
    g.ellipse(0.5, 0.67, 0.2, 0.112, 0, 0, 7);
    g.rect(0.445, 0.457, 0.11, 0.11);
  },
  (g) => {
    g.rect(0.386, 0.54, 0.228, 0.243);
    g.rect(0.448, 0.443, 0.104, 0.1);
  },
  (g) => {
    g.rect(0.362, 0.54, 0.278, 0.243);
    g.rect(0.408, 0.443, 0.185, 0.1);
  },
  (g) => {
    g.moveTo(0.435, 0.467);
    g.lineTo(0.565, 0.467);
    g.lineTo(0.612, 0.782);
    g.lineTo(0.388, 0.782);
    g.rect(0.45, 0.372, 0.1, 0.1);
  },
  (g) => {
    g.ellipse(0.5, 0.645, 0.163, 0.132, 0, 0, 7);
    g.rect(0.448, 0.441, 0.104, 0.09);
  },
];
const LEDGE = 0.838,
  TOP = 0.165;
const rm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const q = new URLSearchParams(location.search),
  CODE = q.get("r");
const S = { act: -1, open: false, spray: 0, size: "50", bag: [] };
let W = 0,
  H = 0,
  narrow = false,
  T = 0,
  z = 0,
  cam = 0,
  sprayAt = -9,
  sprayI = 0,
  px = 0,
  py = 0,
  tx = 0,
  ty = 0;
const lit = P.map(() => 0),
  onAt = P.map(() => -9);
const hourNow = () => {
  const d = new Date(),
    h = window.__hour ?? d.getHours();
  return h >= 23 || h < 2 ? 3 : h < 5 ? 4 : h < 12 ? 0 : h < 19 ? 1 : 2;
};
const NOW = hourNow();

/* ---------- GL ---------- */
const cv = $("#c"),
  gl = cv.getContext("webgl2", {
    alpha: false,
    antialias: false,
    preserveDrawingBuffer: !!window.__manual,
  });
if (!gl)
  document.body.insertAdjacentHTML(
    "beforeend",
    '<p id="nogl">הדפדפן הזה לא תומך בתצוגה התלת־ממדית.</p>',
  );
const VS = `#version 300 es
in vec2 a;out vec2 v;uniform vec4 R;uniform vec2 V;void main(){v=a;vec2 p=(R.xy+a*R.zw)/V;gl_Position=vec4(p.x*2.-1.,1.-p.y*2.,0,1);}`;
const N = `float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}
float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*ns(p);p=p*2.03+7.1;a*=.5;}return s;}`;
const FS = `#version 300 es
precision highp float;in vec2 v;out vec4 o;uniform sampler2D X,M;uniform float L,A,F,G,T,D;uniform vec2 K;uniform vec3 C;${N}
void main(){
 vec2 u=v;float fade=1.,bl=0.;
 if(F>.5){float d=v.y;u.y=${LEDGE}-d*.62;u.x+=(ns(vec2(v.x*7.,d*42.-T*.5))-.5)*(.012+.05*d);u.y+=(ns(vec2(v.x*4.,d*30.+T*.4))-.5)*.02;fade=.42*pow(1.-d,1.7)*smoothstep(0.,.02,d);bl=1.6+d*3.;}
 float arch=smoothstep(.262,.235,abs(u.x-.5))*smoothstep(${LEDGE},.79,u.y)*smoothstep(.17,.2,u.y);
 float b=texture(M,u).r;
 vec2 s=u-K*(b*.006-arch*(1.-b)*.007);
 vec3 c=bl>0.?textureLod(X,s,bl).rgb:texture(X,s).rgb;
 float lum=dot(c,vec3(.3,.55,.15));
 float front=G*1.5;float cone=smoothstep(u.y-.30,u.y+.05,front);
 vec3 off=mix(vec3(lum),c,.72)*vec3(.86,.94,1.06)*A;
 vec3 on=c*(1.08+.10*b);
 on+=textureLod(X,s,6.).rgb*.20;
 float w=arch*(1.-b);
 float ca=pow(1.-abs(ns(vec2(s.x*16.+T*.23,s.y*24.-T*.17))*2.-1.),7.)*smoothstep(.45,.75,u.y);
 on+=C*ca*w*.16;
 float gx=.5+K.x*.16;float st=exp(-pow((u.x-gx+(u.y-.65)*.12)/.012,2.))+.4*exp(-pow((u.x-gx-.045+(u.y-.65)*.12)/.006,2.));
 on+=(C*.5+.5)*st*b*(.10+lum*.35);
 vec2 g=vec2(u.x*26.,u.y*46.+T*.22);vec2 id=floor(g);float r=h2(id);vec2 q=fract(g)-.5-.32*vec2(sin(T*.5+r*40.),cos(T*.4+r*70.));
 if(F<.5)on+=C*smoothstep(.09,.0,length(q))*step(.86,r)*arch*(1.-b)*(.35+.3*sin(T+r*30.))*smoothstep(.75,.25,u.y);
 vec3 k=mix(off,on*L,clamp(L*cone,0.,1.));
 float e=smoothstep(0.,.22,v.x)*smoothstep(1.,.78,v.x);
 if(F<.5)e*=smoothstep(0.,.16,v.y)*smoothstep(1.,.86,v.y);
 k*=e*fade*D;k+=(h2(gl_FragCoord.xy+T)-.5)/255.;o=vec4(max(k,0.),1);
}`;
const FM = `#version 300 es
precision highp float;in vec2 v;out vec4 o;uniform float T,E;uniform vec3 C;${N}
void main(){vec2 p=(v-vec2(.5,.52))*vec2(2.,2.);p.x=-p.x;float t=E;
 float reach=.74*(1.-exp(-t*4.2));float x=p.x/(reach*.95+.02);
 float wd=.025+.62*max(x,0.)*reach+.11*t;
 float y=(p.y+.10*reach*x-.05*t*t)/wd;
 float d=exp(-y*y*1.6)*smoothstep(-.04,.06,p.x)*smoothstep(1.15,.35,x);
 float n=fb(vec2(p.x*3.6-t*1.1,p.y*4.2+t*.25)+fb(p*3.+t*.4)*1.3);
 d*=mix(1.1,smoothstep(.24,.78,n)*1.7,smoothstep(0.,.35,x+t*.4));
 float fine=step(.965,h2(floor((p-vec2(reach*.6,0))*190.)))*exp(-y*y*2.)*smoothstep(1.,.2,x)*step(0.,p.x);
 float a=smoothstep(0.,.06,t)*exp(-max(t-.35,0.)*1.05);
 float ed=smoothstep(0.,.15,v.x)*smoothstep(1.,.85,v.x)*smoothstep(0.,.15,v.y)*smoothstep(1.,.85,v.y);
 o=vec4((C*.55+.45)*(d*1.25+fine*1.*exp(-t*2.5))*a*ed,1);}`;
const prog = (fs) => {
  const p = gl.createProgram();
  for (const [t, s] of [
    [gl.VERTEX_SHADER, VS],
    [gl.FRAGMENT_SHADER, fs],
  ]) {
    const h = gl.createShader(t);
    gl.shaderSource(h, s);
    gl.compileShader(h);
    if (!gl.getShaderParameter(h, gl.COMPILE_STATUS))
      throw new Error(gl.getShaderInfoLog(h));
    gl.attachShader(p, h);
  }
  gl.bindAttribLocation(p, 0, "a");
  gl.linkProgram(p);
  const u = {};
  for (const k of "R V X M L A F G T D K C E".split(" "))
    u[k] = gl.getUniformLocation(p, k);
  return { p, u };
};
let pg, pm;
const tex = [],
  msk = [];
const upTex = (src, mip) => {
  const t = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
  for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
    gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
  gl.texParameteri(
    gl.TEXTURE_2D,
    gl.TEXTURE_MIN_FILTER,
    mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR,
  );
  if (mip) gl.generateMipmap(gl.TEXTURE_2D);
  return t;
};
async function initGL() {
  pg = prog(FS);
  pm = prog(FM);
  const b = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, b);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]),
    gl.STATIC_DRAW,
  );
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE);
  await Promise.all(
    P.map(async (_, i) => {
      const im = new Image();
      im.src = AS["b" + i];
      await im.decode();
      tex[i] = upTex(im, true);
      const c = document.createElement("canvas");
      c.width = 216;
      c.height = 384;
      const g = c.getContext("2d");
      g.fillRect(0, 0, 216, 384);
      g.filter = "blur(2.5px)";
      g.scale(216, 384);
      g.fillStyle = "#fff";
      g.beginPath();
      SH[i](g);
      g.fill("nonzero");
      msk[i] = upTex(c, false);
    }),
  );
}

/* ---------- layout ---------- */
const AR = 2312 / 1300,
  mix = (a, b, t) => a + (b - a) * t,
  ease = (t) => t * t * (3 - 2 * t);
function grid(j) {
  if (!narrow) {
    const p = Math.min(W * 0.192, H * 0.365),
      w = p / 0.76,
      ih = w * AR;
    return { x: W / 2 + (2 - j) * p, y: H * 0.715 - LEDGE * ih, w };
  }
  const top = j < 2,
    K = AR * (LEDGE - TOP),
    avail = H - 60 - 172;
  const w3 = Math.min(W * 0.49, (avail - 100) / (K * 2.27)),
    w = top ? w3 * 1.27 : w3,
    y1 = 62,
    y2 = y1 + w3 * 1.27 * K + 52;
  return {
    x: W / 2 + (top ? (0.5 - j) * w * 0.8 : (3 - j) * w3 * 0.68),
    y: (top ? y1 : y2) - TOP * w * AR,
    w,
  };
}
function detail(j) {
  const ah = narrow ? Math.min(H - 64 - 300, W * 1.35) : H * 0.86,
    ih = ah / (LEDGE - TOP),
    w = ih / AR;
  return {
    x:
      (narrow ? W / 2 : W * 0.3) +
      (cam - j) * Math.max(w * 0.95, narrow ? W : 0),
    y: (narrow ? 62 : H * 0.07) - TOP * ih,
    w,
  };
}
const rect = (j) => {
  const a = grid(j),
    b = detail(j),
    k = ease(z);
  return { x: mix(a.x, b.x, k), y: mix(a.y, b.y, k), w: mix(a.w, b.w, k) };
};
function resize() {
  W = innerWidth;
  H = innerHeight;
  narrow = W < 760 || W / H < 0.95;
  document.body.classList.toggle("narrow", narrow);
  const d = Math.min(devicePixelRatio || 1, narrow ? 2.5 : 2);
  cv.width = Math.round(W * d);
  cv.height = Math.round(H * d);
  place();
}
const btn = [],
  tag = [];
P.forEach((p, i) => {
  const b = document.createElement("button");
  b.type = "button";
  b.setAttribute("aria-label", `${p.n}, השעה ${p.h}`);
  $("#niches").append(b);
  btn.push(b);
  const t = document.createElement("div");
  t.className = "tag";
  t.setAttribute("aria-hidden", "true");
  t.innerHTML = `<b>${p.n}</b><span>${p.h}</span>`;
  $("#niches").append(t);
  tag.push(t);
  b.onclick = () => open(i);
  b.onpointerenter = (e) => {
    if (e.pointerType === "mouse" && !S.open) light(i);
  };
  b.onfocus = () => {
    if (!S.open) light(i);
  };
});
function place() {
  for (let j = 0; j < 5; j++) {
    const r = grid(j),
      ih = r.w * AR;
    Object.assign(btn[j].style, {
      left: r.x - r.w * 0.3 + "px",
      width: r.w * 0.6 + "px",
      top: r.y + ih * 0.15 + "px",
      height: ih * (LEDGE - 0.15) + "px",
    });
    Object.assign(tag[j].style, {
      left: r.x + "px",
      top: r.y + ih * LEDGE + (narrow ? 3 : 14) + "px",
    });
  }
}

/* ---------- state ---------- */
let pushed = false;
const target = () => (S.act >= 0 ? S.act : NOW);
function light(i) {
  if (S.act === i) return;
  S.act = i;
  snd.click();
  push();
}
function open(i) {
  if (S.open && S.act === i) return;
  if (!S.open) cam = i;
  if (S.act !== i || !S.open) snd.click();
  S.act = i;
  S.open = true;
  fill(i);
  $("#det").hidden = false;
  push();
  if (!window.__manual) $("#nm").focus({ preventScroll: true });
}
function close(byUser = true) {
  if (!S.open) return;
  S.open = false;
  const i = S.act;
  if (byUser && !narrow && !window.__manual) {
    document
      .querySelectorAll("#niches button")
      .forEach((b) => (b.disabled = false));
    btn[i].focus({ preventScroll: true });
  }
  snd.click();
  push();
}
function spray() {
  S.spray++;
  sprayAt = T;
  sprayI = S.act;
  snd.spray();
  push();
}
const money = (n) => n + " ₪";
function sizes() {
  document.querySelectorAll(".sz button").forEach((b) => {
    const on = b.dataset.s === S.size;
    b.setAttribute("aria-checked", on);
    b.tabIndex = on ? 0 : -1;
  });
  if (S.act >= 0)
    $("#price").textContent = money(P[S.act].p[S.size === "50" ? 0 : 1]);
}
function fill(i) {
  const p = P[i];
  $("#hour").textContent = p.h;
  $("#nm").textContent = p.n;
  $("#line").textContent = p.l;
  p.t.forEach((t, k) => ($("#n" + (k + 1)).textContent = t));
  $("#det").style.setProperty(
    "--c",
    `rgb(${p.c.map((v) => Math.round(255 * mix(v, 1, 0.25))).join()})`,
  );
  $("#add").textContent = "הוספה לסל";
  sizes();
}
function add() {
  S.bag.push([S.act, S.size]);
  $("#bn").textContent = S.bag.length;
  $("#add").textContent = "נוסף לסל";
  snd.click();
  push();
}
$("#add").onclick = add;
$("#spray").onclick = spray;
$("#x").onclick = () => close();
document.querySelectorAll(".sz button").forEach(
  (b) =>
    (b.onclick = () => {
      S.size = b.dataset.s;
      sizes();
      push();
    }),
);
$(".sz").onkeydown = (e) => {
  if (!/^Arrow/.test(e.key)) return;
  e.preventDefault();
  e.stopPropagation();
  S.size = S.size === "50" ? "100" : "50";
  sizes();
  push();
  $(`.sz [data-s="${S.size}"]`).focus();
};
document
  .querySelectorAll("dialog .ok")
  .forEach((b) => (b.onclick = () => b.closest("dialog").close()));
$("#bag").onclick = () => {
  $("#bagl").innerHTML = S.bag.length
    ? S.bag
        .map(
          ([i, s]) =>
            `<li><span>${P[i].n}, ${s} מ״ל</span><span>${money(P[i].p[s === "50" ? 0 : 1])}</span></li>`,
        )
        .join("")
    : "<li>הסל ריק</li>";
  $("#bd").showModal();
};
addEventListener("keydown", (e) => {
  if (
    document.querySelector("dialog[open]") ||
    e.ctrlKey ||
    e.metaKey ||
    e.altKey
  )
    return;
  if (e.key === "Escape") close();
  const d = e.key === "ArrowLeft" ? 1 : e.key === "ArrowRight" ? -1 : 0;
  if (d) {
    const i = Math.max(0, Math.min(4, target() + d));
    if (S.open) open(i);
    else {
      light(i);
      btn[i].focus({ preventScroll: true });
    }
  }
  if (e.code === "KeyF" && !narrow)
    document.fullscreenElement
      ? document.exitFullscreen()
      : document.documentElement.requestFullscreen?.();
});
addEventListener("pointermove", (e) => {
  tx = (e.clientX / W) * 2 - 1;
  ty = (e.clientY / H) * 2 - 1;
});
let sx = null;
addEventListener("pointerdown", (e) => {
  sx = e.clientX;
  snd.wake();
});
addEventListener("pointerup", (e) => {
  if (S.open && sx !== null && e.pointerType === "touch") {
    const d = e.clientX - sx;
    if (Math.abs(d) > 60)
      open(Math.max(0, Math.min(4, S.act + (d > 0 ? 1 : -1))));
  }
  sx = null;
});
cv.addEventListener("click", (e) => {
  if (!S.open) return;
  const r = rect(S.act);
  if (
    Math.abs(e.clientX - r.x) < r.w * 0.22 &&
    e.clientY > r.y + r.w * AR * 0.36 &&
    e.clientY < r.y + r.w * AR * 0.8
  )
    spray();
});

/* ---------- sound (only after the visitor touches the page) ---------- */
const snd = (() => {
  let a;
  const wake = () => {
    if (!a && window.AudioContext && !window.__manual) a = new AudioContext();
    if (a?.state === "suspended") a.resume();
  };
  const nz = (d) => {
    const b = a.createBuffer(1, a.sampleRate * d, a.sampleRate),
      x = b.getChannelData(0);
    for (let i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1;
    const s = a.createBufferSource();
    s.buffer = b;
    return s;
  };
  const play = (d, f, q, v, at) => {
    if (!a || a.state !== "running") return;
    const s = nz(d),
      l = a.createBiquadFilter(),
      g = a.createGain(),
      t = a.currentTime;
    l.type = "bandpass";
    l.frequency.value = f;
    l.Q.value = q;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(v, t + at);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    s.connect(l).connect(g).connect(a.destination);
    s.start();
  };
  return {
    wake,
    click: () => play(0.05, 1900, 2, 0.35, 0.002),
    spray: () => play(0.55, 6200, 0.7, 0.22, 0.03),
  };
})();

/* ---------- phone as remote ---------- */
const API = "/api/demo-remote",
  live = location.protocol.startsWith("http") && !window.__manual;
let role = null,
  code = null,
  n = 0,
  busy = false,
  dirty = false,
  seen = -1,
  lastNew = 0;
const status = (t) => ($("#link").textContent = t);
const post = (b) =>
  fetch(API, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(b),
  });
async function push() {
  if (role !== "phone") return;
  dirty = true;
  if (busy) return;
  busy = true;
  while (dirty) {
    dirty = false;
    n++;
    try {
      const r = await post({
        code,
        state: {
          n,
          act: S.act,
          open: S.open,
          spray: S.spray,
          size: S.size,
          bag: S.bag.length,
        },
      });
      if (r.status === 404) {
        role = null;
        status("החיבור למסך הסתיים. סרקו שוב.");
      }
    } catch {
      status("אין חיבור למסך כרגע");
    }
  }
  busy = false;
}
function apply(s) {
  if (s.n <= seen) return;
  const first = seen < 0;
  seen = s.n;
  lastNew = performance.now();
  if (first) {
    $("#qd").close();
    status("");
  }
  if (s.size && s.size !== S.size) {
    S.size = s.size;
    sizes();
  }
  if (s.act >= 0 && s.act < 5) {
    if (s.open) open(s.act);
    else {
      close(false);
      light(s.act);
    }
  } else close(false);
  if (!first && s.spray > S.spray && S.act >= 0) spray();
  S.spray = s.spray;
  if (s.bag > S.bag.length && S.act >= 0) while (S.bag.length < s.bag) add();
}
async function poll() {
  while (role === "screen") {
    if (!document.hidden) {
      try {
        const r = await fetch(`${API}?code=${code}`, { cache: "no-store" });
        if (r.status === 404) {
          role = null;
          status("החיבור לטלפון הסתיים");
          break;
        }
        if (r.ok) {
          const j = await r.json();
          if (j.state) apply(j.state);
        }
      } catch {
        /* try again on the next round */
      }
    }
    await new Promise((r) =>
      setTimeout(r, performance.now() - lastNew < 30000 ? 110 : 250),
    );
  }
}
$("#rem").onclick = async () => {
  $("#qr").innerHTML = "";
  $("#qp").textContent = "רגע, מכינים קוד.";
  $("#qd").showModal();
  try {
    if (role !== "screen") {
      const r = await post({ op: "open" });
      if (!r.ok) throw 0;
      code = (await r.json()).code;
      role = "screen";
      seen = -1;
      poll();
    }
    const k = qrcode(0, "M");
    k.addData(`${location.origin}${location.pathname}?r=${code}`);
    k.make();
    $("#qr").innerHTML = k.createSvgTag({
      cellSize: 4,
      margin: 0,
      scalable: true,
      title: "קוד לסריקה בטלפון",
    });
    $("#qr").dataset.code = code;
    $("#qp").textContent = "סורקים, נוגעים בבקבוק, והאור נדלק כאן.";
  } catch {
    $("#qp").textContent = "לא הצלחנו להתחבר. סגרו ונסו שוב.";
  }
};
async function join() {
  if (!CODE || !live) return;
  try {
    const r = await fetch(`${API}?code=${encodeURIComponent(CODE)}`, {
      cache: "no-store",
    });
    if (!r.ok) throw 0;
    const j = await r.json();
    n = j.state?.n ?? 0;
    S.spray = j.state?.spray ?? 0;
    code = CODE;
    role = "phone";
    status("מחובר למסך");
    setTimeout(() => status(""), 2500);
    push();
  } catch {
    status("הקוד פג. סרקו שוב מהמסך.");
  }
}

/* ---------- frame ---------- */
function step(dt) {
  T += dt;
  const k = (r) => 1 - Math.exp(-dt * r);
  z += ((S.open ? 1 : 0) - z) * k(rm ? 60 : 4.6);
  if (Math.abs((S.open ? 1 : 0) - z) < 0.0006) z = S.open ? 1 : 0;
  if (S.open) cam += (S.act - cam) * k(rm ? 60 : 5);
  px += (tx - px) * k(4);
  py += (ty - py) * k(4);
  const tg = target();
  for (let j = 0; j < 5; j++) {
    const on = j === tg;
    if (on && onAt[j] < 0) onAt[j] = T;
    if (!on) onAt[j] = -9;
    lit[j] += ((on ? 1 : 0) - lit[j]) * k(on ? 9 : 4.5);
    if (lit[j] < 0.002) lit[j] = 0;
  }
}
function flick(j) {
  const a = T - onAt[j];
  if (rm || onAt[j] < 0 || a > 0.5) return 1;
  return a < 0.05
    ? a * 14
    : a < 0.11
      ? 0.18
      : a < 0.17
        ? 0.85
        : a < 0.24
          ? 0.45
          : mix(0.8, 1, (a - 0.24) / 0.26);
}
function draw() {
  gl.viewport(0, 0, cv.width, cv.height);
  gl.clearColor(0.012, 0.012, 0.013, 1);
  gl.clear(gl.COLOR_BUFFER_BIT);
  gl.useProgram(pg.p);
  const u = pg.u;
  gl.uniform2f(u.V, W, H);
  gl.uniform1f(u.T, T % 600);
  gl.uniform1i(u.X, 0);
  gl.uniform1i(u.M, 1);
  gl.uniform2f(
    u.K,
    rm ? 0 : px + Math.sin(T * 0.35) * 0.18,
    rm ? 0 : py * 0.6 + Math.cos(T * 0.28) * 0.12,
  );
  for (let j = 0; j < 5; j++) {
    const r = rect(j),
      ih = r.w * AR;
    if (r.x + r.w / 2 < 0 || r.x - r.w / 2 > W) continue;
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, msk[j]);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, tex[j]);
    const a = onAt[j] < 0 ? 1 : Math.min(1, (T - onAt[j]) / 0.55);
    gl.uniform1f(u.L, lit[j] * flick(j));
    gl.uniform1f(u.G, rm ? 1 : a);
    gl.uniform1f(u.A, mix(0.42, j === target() ? 0.3 : 0.025, z));
    gl.uniform3fv(u.C, P[j].c);
    gl.uniform1f(u.D, 1);
    gl.uniform1f(u.F, 0);
    gl.uniform4f(u.R, r.x - r.w / 2, r.y, r.w, ih);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    if (!narrow || j > 1 || z > 0.5) {
      gl.uniform1f(u.F, 1);
      gl.uniform1f(u.D, narrow && j < 2 ? z * 2 - 1 : 1);
      gl.uniform4f(
        u.R,
        r.x - r.w / 2,
        r.y + ih * (LEDGE + 0.004),
        r.w,
        ih * 0.42,
      );
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
  }
  const e = T - sprayAt;
  if (e < 3.4) {
    const r = rect(sprayI),
      s = r.w * 1.9;
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_COLOR);
    gl.useProgram(pm.p);
    gl.uniform2f(pm.u.V, W, H);
    gl.uniform1f(pm.u.T, T % 600);
    gl.uniform1f(pm.u.E, e);
    gl.uniform3fv(pm.u.C, P[sprayI].c);
    gl.uniform4f(
      pm.u.R,
      r.x - s / 2,
      r.y + r.w * AR * (P[sprayI].cap + 0.012) - s * 0.52,
      s,
      s,
    );
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.blendFunc(gl.ONE, gl.ONE);
  }
}
const DET = ["#hour", "#nm", "#line", "#det dl", ".buy", ".act", "#x"].map($);
function dom() {
  const g = Math.max(0, 1 - z * 3.2);
  const tg = target();
  tag.forEach((t, j) => {
    t.style.opacity = g * mix(0.62, 1, lit[j]);
  });
  $("#cap").style.opacity = g;
  const by = $("#by");
  if (by) {
    by.style.opacity = g;
    by.style.visibility = g < 0.05 ? "hidden" : "";
  }
  btn.forEach((b, j) => {
    b.disabled = z > 0.5 && S.open;
    if (j === tg) b.setAttribute("aria-current", "true");
    else b.removeAttribute("aria-current");
  });
  DET.forEach((el, i) => {
    const v = rm ? z : Math.max(0, Math.min(1, (z - 0.45 - i * 0.055) / 0.2));
    el.style.opacity = v;
    el.style.transform = `translateY(${(1 - v) * 22}px)`;
  });
  if (!S.open && z < 0.03) $("#det").hidden = true;
}
$("#now").textContent = narrow ? "" : `עכשיו השעה של ${P[NOW].n}`;
addEventListener("resize", resize);
(async () => {
  resize();
  if (gl) {
    await initGL();
  }
  await document.fonts.ready;
  if (live && !CODE) $("#rem").hidden = false;
  let last = 0;
  const tick = (dt) => {
    step(dt);
    if (gl && !window.__skip) draw();
    dom();
  };
  window.__tick = tick;
  window.__api = {
    open,
    close,
    spray,
    add,
    light,
    S,
    tap: (x, y, o) => {
      const t = $("#tap").style;
      t.left = x + "px";
      t.top = y + "px";
      t.opacity = o;
    },
    at: (i) => {
      const r = btn[i].getBoundingClientRect();
      return [r.x + r.width / 2, r.y + r.height * 0.7];
    },
  };
  if (!window.__manual)
    requestAnimationFrame(function f(t) {
      tick(Math.min(0.05, (t - last) / 1000));
      last = t;
      requestAnimationFrame(f);
    });
  document.body.dataset.ready = 1;
  join();
})();
