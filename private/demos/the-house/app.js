// The-House: rooms of a house by the sea. Each view is stored as separate lights (outside, lamps, fire) in linear light,
// so the page can relight a room, let the fire flicker on the marble, dye the cloth and lean the camera, all from still pictures.
{
  const $ = (q) => document.querySelector(q);
  const $$ = (q) => [...document.querySelectorAll(q)];
  const body = document.body;
  const canvas = $("#view");
  const calmQuery = matchMedia("(prefers-reduced-motion: reduce)");
  let frozen = calmQuery.matches;
  const shekel = (agorot) => (agorot / 100).toLocaleString("en-US") + " ₪";
  const item = (id) => ITEMS.find((x) => x.id === id);
  const MASKS = 12;
  const cloth = []; // chosen cloth by its number in the pictures
  // a piece that comes in models takes its name, cloth and number from the model that stands there now
  const DYED = [];
  for (const r of ROOMS) {
    r.pick = (r.sets || []).map(() => 0);
    for (const p of r.pieces)
      if ("set" in p) for (const k of ["item", "mask"]) Object.defineProperty(p, k, { get: () => r.sets[p.set].models[r.pick[p.set]][k] });
    DYED.push(...[...r.pieces.filter((p) => !("set" in p)), ...(r.sets || []).flatMap((x) => x.models)].filter((x) => x.mask));
  }
  for (const x of DYED) cloth[x.mask] = x.cloth;
  let room = ROOMS[0];
  let piece = null;
  let hour = HOURS[1];
  let burning = true;
  let busy = true;
  let fmt = innerWidth >= innerHeight ? "wide" : "tall";
  const PARTS = ["out", "room", "fire", "cloth", "map"];
  const keyOf = (r, p, pick = r.pick) => {
    const cam = p ? p.cam : "main";
    return `${r.key}_${cam}${r.look ? r.look(cam, pick) : ""}`;
  };

  // ---- WebGL
  const gl = canvas.getContext("webgl", { alpha: false, antialias: false });
  const VS = "attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0,1);}";
  const FS = `precision highp float;varying vec2 v;
  uniform sampler2D lo,lr,lf,lc,lm,film;uniform vec2 fit,mid,lean,ms,zoom;uniform vec3 wo,tint[${MASKS}];uniform float wr,wf,t,alpha,aspect;uniform vec2 stir;
  float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
  float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  vec3 dec(vec3 y){return (exp2(y*10.0014)-1.)/64.;}
  vec3 grade(vec3 x){vec3 y=clamp(log2(1.+64.*max(x,0.))/10.0014,0.,1.)*31.;float a=floor(y.z),b=min(a+1.,31.);vec2 u=vec2(y.x+.5,y.y+.5)/vec2(1024.,32.);
    return mix(texture2D(film,u+vec2(a/32.,0.)).rgb,texture2D(film,u+vec2(b/32.,0.)).rgb,y.z-a);}
  void main(){
    vec2 u=(v-.5)*fit/zoom.x+mid,p=u;
    for(int i=0;i<7;i++)p=u+lean*(texture2D(lm,p).r-zoom.y);
    p=clamp(p,.0005,.9995);
    float e=texture2D(lm,p).g,fi=smoothstep(.62,.95,e),wa=smoothstep(.2,.42,e)*(1.-smoothstep(.58,.8,e));
    vec2 q=p;vec2 s=p*vec2(aspect,1.);
    q+=fi*stir.x*vec2(n(s*vec2(46.,26.)+vec2(0.,t*3.1))-.5,(n(s*vec2(30.,14.)+vec2(7.,t*2.4))-.5)*1.7)*.017*vec2(1./aspect,1.);
    vec2 w=q+wa*stir.y*vec2(n(s*vec2(14.,150.)+vec2(t*.35,t*.8))-.5,(n(s*vec2(9.,110.)+vec2(-t*.3,t*.6))-.5)*.6)*.006;
    if(abs(texture2D(lm,w).g-e)<.12)q=w; // frames and posts in front of the sea stand still
    vec3 O=dec(texture2D(lo,q).rgb),R=dec(texture2D(lr,q).rgb),F=dec(texture2D(lf,q).rgb);
    O*=1.+wa*(n(s*vec2(26.,240.)+vec2(t*.5,-t*1.1))-.5)*.5;
    vec3 x=O*wo+R*wr+F*wf;
    float c=texture2D(lc,p).r;vec2 g=(floor(p*ms)+.5)/ms;float k=floor(texture2D(lm,g).b*255./23.+.5);
    vec3 d=vec3(1.);for(int i=1;i<${MASKS};i++)if(abs(k-float(i))<.5)d=tint[i];
    x*=mix(vec3(1.),d,c);
    vec2 r=v-.5;x*=1.-.55*dot(r,r);
    gl_FragColor=vec4(grade(x)+(h(v*913.+fract(t))-.5)*.014,alpha);}`;
  const NAMES = ["lo", "lr", "lf", "lc", "lm", "film", "fit", "mid", "lean", "ms", "zoom", "wo", "tint", "wr", "wf", "t", "alpha", "aspect", "stir"];
  let U;
  const setup = () => {
    const make = (type, src) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return s;
    };
    const pr = gl.createProgram();
    gl.attachShader(pr, make(gl.VERTEX_SHADER, VS));
    gl.attachShader(pr, make(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return false;
    gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(pr, "p");
    gl.enableVertexAttribArray(a);
    gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    U = Object.fromEntries(NAMES.map((n) => [n, gl.getUniformLocation(pr, n)]));
    ["lo", "lr", "lf", "lc", "lm", "film"].forEach((n, i) => gl.uniform1i(U[n], i));
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    return true;
  };
  const webgl = !!gl && setup();

  // ---- pictures
  const files = new Map(); // url -> Promise<Blob>
  const fetchFile = (url) => {
    if (!files.has(url)) {
      const p = fetch(url).then((r) => {
        if (!r.ok) throw new Error(r.status);
        return r.blob();
      });
      p.catch(() => files.delete(url));
      files.set(url, p);
    }
    return files.get(url);
  };
  const toTexture = async (url) => {
    const bmp = await createImageBitmap(await fetchFile(url), { colorSpaceConversion: "none", premultiplyAlpha: "none" });
    const t = gl.createTexture();
    gl.activeTexture(gl.TEXTURE7);
    gl.bindTexture(gl.TEXTURE_2D, t);
    for (const [k, v] of [
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
      [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
    ])
      gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, bmp);
    t.size = [bmp.width, bmp.height];
    bmp.close();
    return t;
  };
  let film = null;
  const views = new Map(); // key -> Promise<textures>, most recently used last
  const url = (key, part, f = fmt) => `r/${key}_${f}_${part}.webp`;
  const preload = (key) => PARTS.map((p) => fetchFile(url(key, p)).catch(() => {}));
  const view = (key) => {
    const id = `${key}_${fmt}`;
    let v = views.get(id);
    if (v) views.delete(id);
    else {
      v = Promise.all(PARTS.map((p) => toTexture(url(key, p)))).then((tex) => ({ key, tex }));
      v.catch(() => views.delete(id));
    }
    views.set(id, v);
    for (const [k, old] of views) {
      if (views.size <= 4) break;
      if ([scene.a?.key, scene.b?.key, key].includes(k.replace(/_(wide|tall)$/, ""))) continue;
      views.delete(k);
      old.then(({ tex }) => tex.forEach((x) => gl.deleteTexture(x))).catch(() => {});
    }
    return v;
  };

  // ---- drawing. scene: picture a, and picture b coming in over it
  const scene = { a: null, b: null, mix: 0, za: 1, zb: 1, focus: [0.5, 0.5], from: [0.5, 0.5] };
  const light = { out: [0, 0, 0], lamps: 0, fire: 0 }; // what is lit now
  const lit = { out: 1, lamps: 1, fire: 1 }; // the opening turns these on one by one
  const lean = [0, 0];
  const goal = [0, 0];
  const ratio = () => (fmt === "wide" ? 16 / 9 : 0.5);
  const cover = () => {
    const w = innerWidth / innerHeight;
    return w > ratio() ? [1, ratio() / w] : [w / ratio(), 1];
  };
  const SAFE = 1.045; // a little is kept outside the screen, for the leaning camera
  const clampMid = (m, z) => m.map((v, i) => Math.max(cover()[i] / z / 2, Math.min(1 - cover()[i] / z / 2, v)));
  const tints = Array.from({ length: MASKS }, () => [1, 1, 1]);
  const dye = (now) => {
    let more = false;
    for (const p of DYED) {
      const to = CLOTHS[p.item][cloth[p.mask]].tint;
      tints[p.mask] = tints[p.mask].map((v, i) => {
        const d = to[i] - v;
        if (Math.abs(d) < 0.002 || now) return to[i];
        more = true;
        return v + d * 0.09;
      });
    }
    return more;
  };
  dye(true);
  const wave = (t) => 0.55 * Math.sin(t * 7.3) * Math.sin(t * 3.1 + 1) + 0.3 * Math.sin(t * 13.7 + 2) + 0.6 * Math.sin(t * 1.7);
  let clock = 0;
  let before = 0;
  let asked = 0;
  const ask = () => {
    if (!webgl) place();
    else if (!asked) asked = requestAnimationFrame(draw);
  };
  const paint = (pic, alpha, zoom, mid) => {
    pic.tex.forEach((t, i) => {
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, t);
    });
    gl.activeTexture(gl.TEXTURE5);
    gl.bindTexture(gl.TEXTURE_2D, film);
    const z = zoom * SAFE;
    gl.uniform2f(U.fit, ...cover());
    gl.uniform2f(U.mid, ...clampMid(mid, z));
    gl.uniform2f(U.ms, ...pic.tex[4].size);
    gl.uniform2f(U.zoom, z, pic.key.includes("_main") ? 0.26 : 0.4);
    gl.uniform1f(U.alpha, alpha);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  function draw(now) {
    asked = 0;
    const dt = Math.min(0.05, (now - before) / 1000 || 0);
    before = now;
    if (!frozen) clock += dt;
    let more = dye(frozen);
    const ease = frozen ? 1 : 1 - Math.exp(-dt * 2.2);
    const go = (v, to) => {
      if (Math.abs(to - v) < 0.0008) return to;
      more = true;
      return v + (to - v) * ease;
    };
    light.out = light.out.map((v, i) => go(v, hour.out[i] * lit.out));
    light.lamps = go(light.lamps, hour.lamps * lit.lamps);
    light.fire = go(light.fire, burning ? hour.fire * lit.fire : 0);
    // the camera leans with the pointer, and breathes by itself when nobody touches it
    const drift = [Math.sin(clock * 0.23) * 0.4, Math.sin(clock * 0.17 + 1) * 0.25];
    for (const i of [0, 1]) lean[i] += ((frozen ? 0 : goal[i] + drift[i]) - lean[i]) * (frozen ? 1 : 1 - Math.exp(-dt * 2.6));
    if (scene.a && film) {
      gl.uniform1f(U.t, clock % 600);
      gl.uniform1f(U.aspect, ratio());
      gl.uniform2f(U.stir, ...(room.stir || [1, 1]));
      gl.uniform2f(U.lean, (lean[0] * 0.042) / Math.max(1, ratio()), lean[1] * 0.024);
      gl.uniform3f(U.wo, ...light.out);
      gl.uniform1f(U.wr, light.lamps);
      gl.uniform1f(U.wf, light.fire * (1 + (frozen || room.steady ? 0 : 0.13 * wave(clock))));
      gl.uniform3fv(U.tint, tints.flat());
      paint(scene.a, 1, scene.za, scene.focus);
      if (scene.b && scene.mix > 0) paint(scene.b, scene.mix, scene.zb, scene.from);
    }
    place();
    if (more || !frozen) ask();
  }
  const place = () => {
    if (body.className) return;
    const pts = spots();
    const f = cover();
    const z = webgl ? SAFE : 1;
    const mid = clampMid([0.5, 0.5], z);
    const floor = $("#rooms").getBoundingClientRect().top - 12; // points never lie under the controls
    const desk = $("#desk").getBoundingClientRect();
    for (const b of $("#dots").children) {
      const [x, y] = pts[b.dataset.id] || [-1, -1];
      const X = (((x - mid[0]) * z) / f[0] + 0.5) * innerWidth;
      const Y = (((y - mid[1]) * z) / f[1] + 0.5) * innerHeight;
      b.style.transform = `translate(${X - 22}px,${Y - 22}px)`;
      b.style.visibility = X < 16 || X > innerWidth - 16 || Y > floor || (X < desk.right + 16 && Y > desk.top - 12) ? "hidden" : "";
    }
  };

  // ---- movement
  const smooth = (k) => k * k * k * (k * (6 * k - 15) + 10);
  const pause = (ms) => new Promise((r) => setTimeout(r, frozen ? 0 : ms));
  const animate = (ms, step) =>
    new Promise((done) => {
      if (frozen) return (step(1), ask(), done());
      const from = performance.now();
      const tick = (t) => {
        const k = Math.min(1, Math.max(0, (t - from) / ms));
        step(k);
        ask();
        k < 1 ? requestAnimationFrame(tick) : done();
      };
      requestAnimationFrame(tick);
    });
  const still = (key) => {
    if (webgl) return; // without WebGL the page shows whole pictures
    $("#still").hidden = false;
    $("#still").src = `i/${key}_${fmt}.jpg`;
  };
  // the camera moves towards a point while the next view comes in, already moving
  const cut = async (key, point, inwards = true) => {
    still(key);
    if (!webgl) return;
    const b = await view(key);
    scene.b = b;
    scene.from = [0.5, 0.5];
    const far = inwards ? 1.55 : 1.12;
    await animate(1500, (k) => {
      const e = smooth(k);
      scene.za = 1 + (far - 1) * e;
      scene.focus = inwards ? [0.5 + (point[0] - 0.5) * e, 0.5 + (point[1] - 0.5) * e] : [0.5, 0.5];
      scene.zb = 1 + (inwards ? 0.16 : 0.3) * (1 - e);
      scene.from = inwards ? [0.5, 0.5] : [0.5 + (point[0] - 0.5) * (1 - e), 0.5 + (point[1] - 0.5) * (1 - e)];
      scene.mix = Math.min(1, Math.max(0, (e - 0.3) / 0.5));
    });
    Object.assign(scene, { a: b, b: null, mix: 0, za: 1, focus: [0.5, 0.5] });
    ask();
  };
  const mark = (hash) => {
    try {
      history.replaceState(null, "", hash || location.pathname + location.search);
    } catch {}
  };
  const spots = () => {
    const all = POINTS[room.key] || {};
    return all[`${keyOf(room, null).slice(room.key.length + 1)}_${fmt}`] || all[`main_${fmt}`] || {};
  };
  // models share the marker of the first one
  const nameOf = (p) => ("set" in p ? room.sets[p.set].models[0].item : p.item);
  const pointOf = (p) => spots()[nameOf(p)] || [0.5, 0.5];
  async function open(p, focus = true) {
    if (busy) return;
    busy = true;
    rest();
    await fading;
    const was = piece;
    piece = p;
    $("#panel").hidden = true;
    body.className = "piece moving";
    try {
      if (!was || !webgl || scene.a.key !== keyOf(room, p)) await cut(keyOf(room, p), was ? [0.5, 0.5] : pointOf(p));
      body.className = "piece";
      describe(p);
      $("#panel").hidden = false;
      $("#panel").scrollTop = 0;
      if (focus) $("#name").focus({ preventScroll: true });
      mark("#" + p.item);
    } catch {
      piece = null;
      body.className = "";
      toast("התמונה לא נטענה. אפשר לנסות שוב.");
      scene.b = null;
    }
    busy = false;
    ask();
  }
  async function leave() {
    if (busy || !piece) return;
    busy = true;
    await fading;
    const p = piece;
    $("#panel").hidden = true;
    body.className = "moving";
    await cut(keyOf(room, null), pointOf(p), false).catch(() => {});
    piece = null;
    body.className = "";
    busy = false;
    mark("");
    ask();
    furnish();
    $(`#dots [data-id="${nameOf(p)}"]`)?.focus({ preventScroll: true });
  }
  // to another room: the light goes down, and comes up again there, fire first
  async function visit(next, p = null) {
    if (busy) return;
    if (next === room) return p ? open(p) : leave();
    busy = true;
    rest();
    await fading;
    $("#panel").hidden = true;
    body.className = "moving";
    if (webgl) {
      const soon = view(keyOf(next, null));
      Object.assign(lit, { out: 0, lamps: 0, fire: 0 });
      ask();
      await pause(1100);
      try {
        scene.a = await soon;
      } catch {
        await lights();
        body.className = piece ? "piece" : "";
        $("#panel").hidden = !piece;
        busy = false;
        return toast("התמונה לא נטענה. אפשר לנסות שוב.");
      }
    }
    room = next;
    piece = null;
    furnish();
    still(keyOf(room, null));
    await lights();
    body.className = "";
    busy = false;
    ask();
    p ? open(p) : mark("#" + room.key);
    if (!p) show();
  }
  // ---- models: the room stays where it is, and one piece fades into another
  let fading = null;
  const other = (i, n) => room.pick.map((v, j) => (j === i ? n : v));
  const ready = async () => {
    if (!webgl || !room.sets || navigator.connection?.saveData) return;
    const r = room;
    for (const [i, x] of r.sets.entries())
      for (const n of x.models.keys()) if (r === room && n !== r.pick[i]) await Promise.all(preload(keyOf(r, piece, other(i, n))));
  };
  const swap = (i, n) => {
    if (busy || room.pick[i] === n) return;
    room.pick[i] = n;
    furnish();
    if (piece) {
      describe(piece);
      mark("#" + piece.item);
    }
    still(keyOf(room, piece));
    if (webgl) fading ??= fade().finally(() => (fading = null));
    ask();
  };
  const fade = async () => {
    const r = room;
    while (scene.a.key !== keyOf(r, piece)) {
      try {
        scene.b = await view(keyOf(r, piece));
      } catch {
        // nothing arrived: the choice goes back to what is standing in the room
        const [a, b] = scene.a.key.match(/-(\d)(\d?)$/)?.slice(1) || [];
        r.pick = r.pick.map((_, j) => ([a, b][j] || 1) - 1);
        furnish();
        if (piece) describe(piece);
        return toast("התמונה לא נטענה. אפשר לנסות שוב.");
      }
      Object.assign(scene, { zb: 1, from: [0.5, 0.5] });
      await animate(1500, (k) => (scene.mix = smooth(k)));
      Object.assign(scene, { a: scene.b, b: null, mix: 0 });
    }
    ready();
  };
  // while nobody touches anything, the room shows its models one after the other
  let showing = 0;
  let turn = 0;
  const rest = () => clearInterval(showing);
  const show = () => {
    rest();
    ready();
    if (!room.sets || !webgl || navigator.connection?.saveData) return;
    showing = setInterval(() => {
      if (busy || fading || frozen || piece || document.hidden || $("dialog[open]")) return;
      const i = turn++ % room.sets.length;
      swap(i, (room.pick[i] + 1) % room.sets[i].models.length);
    }, 6000);
  };
  for (const n of ["pointerdown", "keydown"]) addEventListener(n, rest);
  const lights = async () => {
    lit.fire = 1;
    ask();
    await pause(900);
    lit.lamps = 1;
    await pause(700);
    lit.out = 1;
    ask();
  };

  // ---- panel, points and controls
  const button = (text, props = {}) => Object.assign(document.createElement("button"), { textContent: text, type: "button" }, props);
  // a row of names for every piece that comes in models
  const choices = (box) => {
    const at = [...document.querySelectorAll(box + " .names")].map((x) => x.scrollLeft);
    const old = document.activeElement?.closest(box) && document.activeElement.dataset.at;
    $(box).replaceChildren(
      ...(room.sets || []).map((x, i) => {
        const row = Object.assign(document.createElement("div"), { role: "group" });
        row.setAttribute("aria-label", "בחירת " + x.name);
        row.append(
          Object.assign(document.createElement("span"), { textContent: x.name }),
          Object.assign(document.createElement("div"), { className: "names" }),
        );
        row.lastChild.append(
          ...x.models.map((m, n) => {
            const b = button(m.short, { onclick: () => swap(i, n) });
            b.dataset.at = `${i}.${n}`;
            b.setAttribute("aria-pressed", n === room.pick[i]);
            return b;
          }),
        );
        return row;
      }),
    );
    // on a phone the names run past the edge: keep the chosen one in view
    for (const [i, x] of [...document.querySelectorAll(box + " .names")].entries()) {
      x.scrollLeft = at[i] || 0;
      const a = x.getBoundingClientRect();
      const c = x.children[room.pick[i]].getBoundingClientRect();
      if (c.left < a.left || c.right > a.right) x.scrollBy({ left: (c.left + c.right - a.left - a.right) / 2, behavior: frozen ? "auto" : "smooth" });
    }
    if (old) $(`${box} [data-at="${old}"]`)?.focus({ preventScroll: true });
  };
  const seats = () => room.sets?.[0].models[room.pick[0]].seats;
  const describe = (p) => {
    const it = item(p.item);
    const n = seats() && p.set === 1 ? seats() : p.n;
    $("#kinds").hidden = !("set" in p);
    if ("set" in p) choices("#kinds");
    $("#whole").hidden = !("set" in p && seats());
    if (!$("#whole").hidden) {
      const [t, c] = room.sets.map((x, i) => item(x.models[room.pick[i]].item));
      $("#whole").textContent = `השולחן עם ${seats()} כיסאות: ${shekel(t.agorot + seats() * c.agorot)}`;
    }
    $("#name").textContent = it.name;
    $("#price").textContent = shekel(it.agorot);
    $("#info").textContent = `${it.mat}. ${it.dim}. מחיר לדוגמה.` + (n ? ` בחדר עומדים ${n}.` : "");
    const list = p.mask && webgl ? CLOTHS[p.item] : null;
    $("#cloth").hidden = !list;
    $("#sw").replaceChildren(
      ...(list || []).map((c, n) => {
        const b = button("", { onclick: () => dress(p, n) });
        b.style.background = c.css;
        b.setAttribute("aria-label", "בד " + c.name);
        return b;
      }),
    );
    if (list) dress(p, cloth[p.mask]);
    const next = room.pieces[(room.pieces.indexOf(p) + 1) % room.pieces.length];
    $("#next").textContent = "הבא: " + item(next.item).name;
    $("#next").onclick = () => open(next);
    $("#back").textContent = "חזרה: " + room.name;
  };
  const dress = (p, n) => {
    cloth[p.mask] = n;
    [...$("#sw").children].forEach((b, i) => b.setAttribute("aria-pressed", i === n));
    $("#clothName").textContent = "הבד: " + CLOTHS[p.item][n].name;
    ask();
  };
  const furnish = () => {
    $("#roomName").textContent = room.name;
    $("#fire").textContent = room.fire;
    $("#sets").hidden = !room.sets;
    choices("#sets");
    const dot = document.activeElement?.closest("#dots") && document.activeElement.dataset.id;
    $("#dots").replaceChildren(
      ...room.pieces.map((p) => {
        const early = () => webgl && preload(keyOf(room, p));
        const b = button("", { onclick: () => open(p), onpointerenter: early, onfocus: early });
        b.dataset.id = nameOf(p);
        b.append(Object.assign(document.createElement("span"), { textContent: item(p.item).name }));
        return b;
      }),
    );
    if (dot) $(`#dots [data-id="${dot}"]`)?.focus({ preventScroll: true });
    if (ROOMS.length > 1)
      $("#rooms").replaceChildren(
        ...ROOMS.map((r) => {
          const b = button(r.name, { onclick: () => visit(r), onpointerenter: () => webgl && preload(keyOf(r, null)) });
          if (r === room) b.setAttribute("aria-current", "true");
          return b;
        }),
      );
  };
  $("#back").onclick = leave;
  $("#home").onclick = () => {
    $$("dialog[open]").forEach((d) => d.close());
    leave();
  };
  for (const h of HOURS) {
    const b = button(h.name, {
      onclick: () => {
        hour = h;
        press();
        ask();
      },
    });
    b.dataset.key = h.key;
    $("#hours").append(b);
  }
  const press = () => {
    for (const b of $("#hours").children) b.setAttribute("aria-pressed", b.dataset.key === hour.key);
    $("#fire").setAttribute("aria-pressed", burning);
    $("#fire").setAttribute("aria-label", burning ? `לכבות את ${room.fire}` : `להדליק את ${room.fire}`);
    $("#still2").setAttribute("aria-pressed", frozen);
  };
  $("#fire").onclick = () => {
    burning = !burning;
    press();
    ask();
  };
  $("#still2").onclick = () => {
    frozen = !frozen;
    $("#still2").textContent = frozen ? "הפעלת תנועה" : "עצירת תנועה";
    press();
    ask();
  };
  $("#light").hidden = !webgl;
  addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !$("dialog[open]")) leave();
  });

  // ---- pointer: the camera leans; dragging leans it further
  let grab = null;
  const aim = (e) => {
    if (grab) {
      goal[0] = Math.max(-1.3, Math.min(1.3, grab.g[0] - ((e.clientX - grab.x) / innerWidth) * 2.6));
      goal[1] = Math.max(-1, Math.min(1, grab.g[1] - ((e.clientY - grab.y) / innerHeight) * 1.6));
    } else if (e.pointerType === "mouse") {
      goal[0] = (e.clientX / innerWidth - 0.5) * 1.8;
      goal[1] = (e.clientY / innerHeight - 0.5) * 1.2;
    }
  };
  addEventListener("pointermove", aim);
  canvas.addEventListener("pointerdown", (e) => {
    if (e.pointerType !== "mouse") grab = { x: e.clientX, y: e.clientY, g: [...goal], at: performance.now() };
  });
  // a quick swipe over the picture brings the next model
  let last = 0;
  addEventListener("click", (e) => {
    const at = e.target.closest?.("[data-at]");
    if (at) last = +at.dataset.at[0];
  });
  canvas.addEventListener("pointerup", (e) => {
    if (!grab || !room.sets || performance.now() - grab.at > 450) return;
    const x = e.clientX - grab.x;
    if (Math.abs(x) < 50 || Math.abs(x) < 1.6 * Math.abs(e.clientY - grab.y)) return;
    const i = piece ? piece.set : Math.min(last, room.sets.length - 1);
    if (i === undefined) return;
    const all = room.sets[i].models.length;
    swap(i, (room.pick[i] + (x > 0 ? 1 : all - 1)) % all);
  });
  for (const n of ["pointerup", "pointercancel"]) addEventListener(n, () => (grab = null));

  let toastT;
  const toast = (text) => {
    $("#toast").textContent = text;
    $("#toast").classList.add("on");
    clearTimeout(toastT);
    toastT = setTimeout(() => $("#toast").classList.remove("on"), 2600);
  };

  // ---- cart: lines are {id, cloth, n}
  const KEY = "the-house-cart-2";
  let cart = [];
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || "[]");
    if (Array.isArray(saved))
      cart = saved.filter((l) => l && item(l.id) && Number.isInteger(l.n) && l.n > 0 && l.n < 100 && (l.cloth === null || CLOTHS[l.id]?.[l.cloth]));
  } catch {}
  const put = (id, c = null, n = 1) => {
    const line = cart.find((l) => l.id === id && l.cloth === c);
    if (line) line.n = Math.min(99, line.n + n);
    else cart.push({ id, cloth: c, n });
    showCart();
    toast(`${item(id).name} בסל`);
  };
  const showCart = () => {
    try {
      localStorage.setItem(KEY, JSON.stringify(cart));
    } catch {}
    const n = cart.reduce((s, l) => s + l.n, 0);
    $("#count").hidden = !n;
    $("#count").textContent = n;
    $("#cartOpen").setAttribute("aria-label", n ? `הסל, ${n === 1 ? "רהיט אחד" : n + " רהיטים"}` : "הסל, ריק");
    $("#lines").replaceChildren(
      ...cart.map((l) => {
        const it = item(l.id);
        const li = document.createElement("li");
        const div = document.createElement("div");
        const text = [l.cloth !== null && "בד " + CLOTHS[l.id][l.cloth].name, l.n > 1 && l.n + " יחידות", shekel(it.agorot * l.n)];
        div.append(
          Object.assign(document.createElement("b"), { textContent: it.name }),
          Object.assign(document.createElement("small"), { textContent: text.filter(Boolean).join(", ") }),
        );
        const x = button("להסיר", {
          onclick: () => {
            cart = cart.filter((o) => o !== l);
            showCart();
            $("#cart .close").focus();
          },
        });
        x.setAttribute("aria-label", "להסיר את " + it.name);
        li.append(Object.assign(new Image(), { src: `i/${it.pic}_wide.jpg`, alt: "" }), div, x);
        return li;
      }),
    );
    const sum = cart.reduce((s, l) => s + l.n * item(l.id).agorot, 0);
    $("#sum").replaceChildren(...(n ? ["סך הכול", shekel(sum)] : ["הסל ריק"]).map((t) => Object.assign(document.createElement("span"), { textContent: t })));
  };
  $("#add").onclick = () => put(piece.item, piece.mask ? cloth[piece.mask] : null);
  $("#whole").onclick = () => {
    const [t, c] = room.sets.map((x, i) => x.models[room.pick[i]]);
    put(t.item);
    put(c.item, cloth[c.mask], seats());
    toast(`השולחן ו־${seats()} כיסאות בסל`);
  };
  $("#cartOpen").onclick = () => $("#cart").showModal();

  // the room and the piece for an item, with that model standing in it
  const find = (id) => {
    for (const r of ROOMS) {
      const i = (r.sets || []).findIndex((x) => x.models.some((m) => m.item === id));
      if (i >= 0) r.pick[i] = r.sets[i].models.findIndex((m) => m.item === id);
      const p = i >= 0 ? r.pieces.find((x) => x.set === i) : r.pieces.find((x) => x.item === id);
      if (p) return [r, p];
    }
  };

  // ---- collection
  $("#grid").append(
    ...ITEMS.map((it) => {
      const a = document.createElement("article");
      const see = button("", {
        className: "pic",
        onclick: () => {
          $("#cat").close();
          visit(...find(it.id));
        },
      });
      see.setAttribute("aria-label", `לראות בבית: ${it.name}`);
      see.append(Object.assign(new Image(), { loading: "lazy", src: `i/${it.pic}_wide.jpg`, alt: "" }));
      const row = Object.assign(document.createElement("div"), { className: "row" });
      row.append(
        Object.assign(document.createElement("h3"), { textContent: it.name }),
        Object.assign(document.createElement("span"), { textContent: shekel(it.agorot) }),
      );
      a.append(see, row, Object.assign(document.createElement("p"), { textContent: `${it.mat}. ${it.dim}` }));
      return a;
    }),
  );
  $("#all").onclick = () => $("#cat").showModal();
  for (const d of $$("dialog")) {
    d.querySelector(".close").onclick = () => d.close();
    d.addEventListener("click", (e) => {
      if (e.target === d && d.id === "cart" && e.clientX > d.getBoundingClientRect().right) d.close();
    });
  }

  // ---- start: the house is dark, the fire catches, the lamps come on, the sea appears
  const fromHash = () => {
    const h = location.hash.slice(1);
    const r = ROOMS.find((x) => x.key === h);
    return (!r && find(h)) || [r || ROOMS[0], null];
  };
  const size = async () => {
    const d = Math.min(devicePixelRatio || 1, fmt === "wide" ? 1.5 : 2);
    canvas.width = Math.round(innerWidth * d);
    canvas.height = Math.round(innerHeight * d);
    if (webgl) gl.viewport(0, 0, canvas.width, canvas.height);
    const next = innerWidth >= innerHeight ? "wide" : "tall";
    if (next !== fmt) {
      fmt = next;
      still(keyOf(room, piece));
      if (webgl) scene.a = await view(keyOf(room, piece)).catch(() => scene.a);
    }
    ask();
  };
  async function start() {
    const [r, p] = fromHash();
    room = r;
    furnish();
    press();
    showCart();
    size();
    still(keyOf(room, null));
    if (webgl) {
      Object.assign(lit, { out: 0, lamps: 0, fire: 0 });
      try {
        [film, scene.a] = await Promise.all([toTexture("i/film.webp"), view(keyOf(room, null))]);
      } catch {
        body.className = "";
        busy = false;
        return toast("הבית לא נטען. כדאי לרענן את העמוד.");
      }
      if (!p && !frozen) $("#mark").classList.add("on");
      await lights();
      if (!p) await pause(1500);
    }
    body.className = "";
    busy = false;
    ask();
    p ? open(p, false) : show();
    if (webgl && !navigator.connection?.saveData) for (const x of room.pieces) await Promise.all(preload(keyOf(room, x)));
  }
  addEventListener("resize", size);
  canvas.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    location.reload();
  });
  start();
}
