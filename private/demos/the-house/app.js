// The-House: a showroom made of pre-rendered camera frames.
// Every frame file holds the picture on top and, below it, two half-size masks: sofa fabric | armchair fabric.
{
  const $ = (q) => document.querySelector(q);
  const body = document.body;
  const canvas = $("#view");
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const shekel = (agorot) => (agorot / 100).toLocaleString("en-US") + " ₪";
  const item = (id) => ITEMS.find((x) => x.id === id);
  const LAST = 29; // path frames 0..29, where 29 is the middle orbit frame
  const ORBIT = 33;
  const MID = 20;
  const pick = { sofa: 0, armchair: 0 };
  let fmt = innerWidth >= innerHeight ? "wide" : "tall";
  let state = "hall"; // hall | moving | stage
  let selected = "sofa";
  let path = 0; // position along the walk
  let orbit = MID; // position around the stage
  let glow = WALK ? 0 : 1; // 0 dark hall, 1 lit hall
  let started = false;

  // ---- frames
  const pathKey = (i) => (i <= 0 ? "h" : i >= LAST ? "o" + MID : "p" + i);
  const files = new Map(); // key -> Promise<Blob>
  const ready = new Map(); // key -> texture
  const busy = new Set();
  const load = (key) => {
    if (!files.has(key)) {
      const p = fetch(`${fmt}/${key}.webp`).then((r) => {
        if (!r.ok) throw new Error(r.status);
        return r.blob();
      });
      p.catch(() => files.delete(key));
      files.set(key, p);
    }
    return files.get(key);
  };

  // ---- WebGL
  const gl = canvas.getContext("webgl", { alpha: false, antialias: false });
  const VS =
    "attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0,1);}";
  const FS = `precision highp float;varying vec2 v;uniform sampler2D a,b;uniform float mixv;uniform vec4 fit;uniform vec3 wa,wb,sofa,chair;uniform vec2 px;
  vec3 look(sampler2D t,vec3 w){vec2 u=(v-.5)*fit.xy+.5;u=(u-w.yz)/w.x;u=clamp(u,px,1.-px);
    vec3 c=texture2D(t,vec2(u.x,u.y*2./3.)).rgb;vec2 m=clamp(u,px*2.,1.-px*2.);
    float s=texture2D(t,vec2(m.x*.5,(2.+m.y)/3.)).r,h=texture2D(t,vec2(.5+m.x*.5,(2.+m.y)/3.)).r;
    vec3 l=pow(c,vec3(2.2));l=mix(l,l*sofa,smoothstep(.04,.96,s));l=mix(l,l*chair,smoothstep(.04,.96,h));return l;}
  void main(){vec3 c=look(a,wa);if(mixv>0.)c=mix(c,look(b,wb),mixv);gl_FragColor=vec4(pow(c,vec3(1./2.2)),1.);}`;
  let U = null;
  const setup = () => {
    const sh = (type, src) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return s;
    };
    const pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS));
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return false;
    gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 3, -1, -1, 3]),
      gl.STATIC_DRAW,
    );
    gl.enableVertexAttribArray(0);
    gl.bindAttribLocation(pr, 0, "p");
    gl.vertexAttribPointer(
      gl.getAttribLocation(pr, "p"),
      2,
      gl.FLOAT,
      false,
      0,
      0,
    );
    U = Object.fromEntries(
      ["a", "b", "mixv", "fit", "wa", "wb", "sofa", "chair", "px"].map((n) => [
        n,
        gl.getUniformLocation(pr, n),
      ]),
    );
    gl.uniform1i(U.a, 0);
    gl.uniform1i(U.b, 1);
    return true;
  };
  const webgl = !!gl && setup();

  const texture = (key) => {
    if (ready.has(key)) {
      const t = ready.get(key); // most recently used goes last
      ready.delete(key);
      ready.set(key, t);
      return t;
    }
    if (webgl && !busy.has(key)) {
      busy.add(key);
      const mine = fmt;
      load(key)
        .then((b) => createImageBitmap(b))
        .then((bmp) => {
          if (mine !== fmt) return;
          const t = gl.createTexture();
          gl.activeTexture(gl.TEXTURE2);
          gl.bindTexture(gl.TEXTURE_2D, t);
          for (const [k, v] of [
            [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
            [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
            [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
            [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
          ])
            gl.texParameteri(gl.TEXTURE_2D, k, v);
          gl.texImage2D(
            gl.TEXTURE_2D,
            0,
            gl.RGB,
            gl.RGB,
            gl.UNSIGNED_BYTE,
            bmp,
          );
          t.size = [bmp.width, (bmp.height * 2) / 3];
          bmp.close();
          ready.set(key, t);
          const max = fmt === "wide" ? 16 : 12;
          for (const [k, old] of ready) {
            if (ready.size <= max) break;
            if (k !== "h" && k !== shown[0] && k !== shown[1]) {
              gl.deleteTexture(old);
              ready.delete(k);
            }
          }
          ask();
        })
        .catch(() => {})
        .finally(() => busy.delete(key));
    }
    return null;
  };

  // ---- where things are on screen
  const cover = () => {
    const [w, h] = fmt === "wide" ? [16, 9] : [1, 2];
    const view = innerWidth / innerHeight;
    const pic = w / h;
    return view > pic ? [1, pic / view] : [view / pic, 1];
  };
  const at = (key, id) => PTS[fmt][key][id];
  const mixPoint = (A, B, f, id) =>
    at(A, id).map((v, i) => v + (at(B, id)[i] - v) * f);
  const toScreen = ([x, y]) => {
    const [fx, fy] = cover();
    return [
      ((x - 0.5) / fx + 0.5) * innerWidth,
      ((y - 0.5) / fy + 0.5) * innerHeight,
    ];
  };
  // the zoom and shift that carries picture A onto the in-between view, judged by the furniture itself
  const warp = (key, A, B, f) => {
    const p = ON_STAGE.map((id) => at(key, id));
    const q = ON_STAGE.map((id) => mixPoint(A, B, f, id));
    const mean = (l, i) => l.reduce((s, v) => s + v[i], 0) / l.length;
    const c = [mean(p, 0), mean(p, 1)];
    const d = [mean(q, 0), mean(q, 1)];
    let up = 0;
    let down = 0;
    p.forEach((v, n) => {
      for (const i of [0, 1]) {
        up += (v[i] - c[i]) * (q[n][i] - d[i]);
        down += (v[i] - c[i]) ** 2;
      }
    });
    const s = up / down;
    return [s, d[0] - s * c[0], d[1] - s * c[1]];
  };

  // ---- drawing
  let shown = ["", ""];
  let asked = 0;
  const now = {
    sofa: [...FABRICS.sofa[0].tint],
    armchair: [...FABRICS.armchair[0].tint],
  };
  const ask = () => {
    if (!asked) asked = requestAnimationFrame(draw);
  };
  function draw() {
    asked = 0;
    let more = false;
    for (const id of ["sofa", "armchair"]) {
      const goal = FABRICS[id][pick[id]].tint;
      now[id] = now[id].map((v, i) => {
        const d = goal[i] - v;
        if (Math.abs(d) < 0.003 || calm.matches) return goal[i];
        more = true;
        return v + d * 0.14;
      });
    }
    let A;
    let B;
    let f;
    if (state === "hall" && glow < 1) [A, B, f] = ["d", "h", glow];
    else if (state === "stage") {
      const i = Math.min(ORBIT - 1, Math.floor(orbit));
      [A, B, f] = ["o" + i, "o" + Math.min(ORBIT - 1, i + 1), orbit - i];
    } else if (!WALK) [A, B, f] = ["h", "o" + MID, path / LAST];
    else {
      const i = Math.min(LAST - 1, Math.floor(path));
      [A, B, f] = [pathKey(i), pathKey(i + 1), path - i];
    }
    if (webgl) {
      const ta = texture(A);
      const tb = f > 0.001 ? texture(B) : null;
      let use = null;
      if (ta && (tb || f <= 0.001)) use = [ta, tb || ta, tb ? f : 0, A, B];
      else if (ta) use = [ta, ta, 0, A, A];
      else if (tb) use = [tb, tb, 0, B, B];
      if (use) {
        // frames lie on top of each other only briefly, so far edges do not look doubled
        const [x, y, m, ka, kb] = use;
        shown = [ka, kb];
        const same = ka === "d" || ka === "h" ? kb === "h" : false;
        const [w, h] = x.size;
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, x);
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, y);
        gl.uniform1f(
          U.mixv,
          WALK
            ? smooth(Math.min(1, Math.max(0, (m - 0.25) * 2)))
            : smooth(Math.max(0, m - 0.45) / 0.55),
        );
        gl.uniform4f(U.fit, ...cover(), 0, 0);
        gl.uniform3f(U.wa, ...(m && !same ? warp(ka, ka, kb, m) : [1, 0, 0]));
        gl.uniform3f(U.wb, ...(m && !same ? warp(kb, ka, kb, m) : [1, 0, 0]));
        gl.uniform3f(U.sofa, ...now.sofa);
        gl.uniform3f(U.chair, ...now.armchair);
        gl.uniform2f(U.px, 0.75 / w, 0.75 / h);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
    }
    place(A, B, f);
    if (more) ask();
  }
  const place = (A, B, f) => {
    if (state === "hall")
      for (const b of $("#tags").children) {
        const [x, y] = toScreen(at("h", b.dataset.p));
        const w = b.offsetWidth;
        b.style.transform = `translate(${Math.max(16, Math.min(innerWidth - w - 16, x - w / 2))}px,${y - b.offsetHeight}px)`;
      }
    if (state === "stage")
      for (const b of $("#dots").children) {
        const [x, y] = toScreen(mixPoint(A, B, f, b.dataset.id));
        b.style.transform = `translate(${x - 22}px,${y - 22}px)`;
        const gone =
          x < 10 ||
          x > innerWidth - 10 ||
          (fmt === "wide" && x > $("#panel").getBoundingClientRect().left - 30);
        b.style.visibility = gone ? "hidden" : "";
      }
  };
  const size = () => {
    const d = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(innerWidth * d);
    canvas.height = Math.round(innerHeight * d);
    if (webgl) gl.viewport(0, 0, canvas.width, canvas.height);
    const next = innerWidth >= innerHeight ? "wide" : "tall";
    if (next !== fmt) {
      fmt = next;
      files.clear();
      if (webgl) for (const t of ready.values()) gl.deleteTexture(t);
      ready.clear();
      preload();
    }
    ask();
  };

  // ---- movement
  let run = 0;
  const animate = (ms, step) =>
    new Promise((done) => {
      const id = ++run;
      let from = 0;
      const tick = (t) => {
        if (id !== run) return done(false);
        from = from || t;
        const k = Math.min(1, (t - from) / ms);
        step(k);
        ask();
        if (k < 1) requestAnimationFrame(tick);
        else done(true);
      };
      requestAnimationFrame(tick);
    });
  const smooth = (k) => k * k * (3 - 2 * k);
  const waitFor = (keys, ms) =>
    Promise.race([
      Promise.all(keys.map((k) => load(k).catch(() => {}))),
      new Promise((r) => setTimeout(r, ms)),
    ]);

  // the address follows the view where the browser allows it
  const mark = (...a) => {
    try {
      history.replaceState(...a);
    } catch {}
  };
  let walking = false;
  async function enter(id = "sofa", focus = true) {
    if (walking || state === "stage") return;
    walking = true;
    state = "moving";
    glow = 1;
    run++;
    body.className = "moving";
    orbit = MID;
    const keys = [];
    if (WALK) for (let i = 0; i <= LAST; i++) keys.push(pathKey(i));
    else keys.push("h", pathKey(LAST));
    if (calm.matches || !webgl) path = LAST;
    else {
      await waitFor(keys, 6000);
      if (WALK) for (let i = 0; i < 7; i++) texture(pathKey(i));
      else {
        texture(pathKey(LAST));
        for (let i = 0; i < 40 && !ready.has(pathKey(LAST)); i++)
          await new Promise((r) => setTimeout(r, 50));
      }
      await animate(WALK ? 2500 : 1700, (k) => {
        path = (WALK ? k : smooth(k)) * LAST;
        if (WALK)
          for (let j = 1; j < 6; j++)
            texture(pathKey(Math.min(LAST, Math.floor(path) + j)));
      });
    }
    state = "stage";
    body.className = WALK ? "stage turns" : "stage";
    still("o" + MID);
    $("#panel").hidden = false;
    $("#turn").hidden = !webgl || !WALK;
    choose(id);
    if (focus) $("#name").focus({ preventScroll: true });
    walking = false;
    ask();
    for (let i = 0; WALK && i < ORBIT; i++) load("o" + i).catch(() => {});
    if (location.hash !== "#evening") mark(null, "", "#evening");
  }
  async function leave() {
    if (walking || state !== "stage") return;
    walking = true;
    $("#panel").hidden = true;
    $("#turn").hidden = true;
    body.className = "stage moving";
    if (!calm.matches && webgl) {
      const from = orbit;
      if (Math.abs(from - MID) > 0.2)
        await animate(
          160 + 40 * Math.abs(from - MID),
          (k) => (orbit = from + (MID - from) * smooth(k)),
        );
      state = "moving";
      body.className = "moving";
      await animate(WALK ? 2100 : 1500, (k) => {
        path = (1 - (WALK ? k : smooth(k))) * LAST;
        if (WALK)
          for (let j = 1; j < 6; j++)
            texture(pathKey(Math.max(0, Math.floor(path) - j)));
      });
    }
    path = 0;
    orbit = MID;
    state = "hall";
    body.className = "hall";
    still("h");
    walking = false;
    ask();
    mark(null, "", location.pathname + location.search);
    $("#tags .open").focus({ preventScroll: true });
  }
  const settle = (goal) => {
    if (!WALK) return;
    goal = Math.max(0, Math.min(ORBIT - 1, Math.round(goal)));
    const from = orbit;
    animate(calm.matches ? 1 : 180 + 50 * Math.abs(goal - from), (k) => {
      orbit = from + (goal - from) * (1 - (1 - k) ** 3);
    });
  };

  // ---- pointer: drag turns the stage, a tap in the hall walks in
  let grab = null;
  canvas.addEventListener("pointerdown", (e) => {
    grab = {
      x: e.clientX,
      y: e.clientY,
      o: orbit,
      last: e.clientX,
      v: 0,
      t: e.timeStamp,
    };
    if (state === "stage" && WALK) {
      run++;
      canvas.setPointerCapture(e.pointerId);
      canvas.classList.add("drag");
    }
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!WALK || !grab || state !== "stage") return;
    const per = innerWidth / (fmt === "wide" ? 34 : 24);
    orbit = Math.max(
      0,
      Math.min(ORBIT - 1, grab.o - (e.clientX - grab.x) / per),
    );
    const dt = Math.max(1, e.timeStamp - grab.t);
    grab.v = 0.6 * grab.v + (0.4 * (e.clientX - grab.last)) / per / dt;
    grab.last = e.clientX;
    grab.t = e.timeStamp;
    const i = Math.round(orbit);
    for (const j of [i - 2, i + 2, i - 3, i + 3])
      if (j >= 0 && j < ORBIT) texture("o" + j);
    ask();
  });
  const drop = (e) => {
    canvas.classList.remove("drag");
    if (!grab) return;
    const g = grab;
    grab = null;
    if (state === "stage") settle(orbit - g.v * 170);
    else if (
      state === "hall" &&
      e.type === "pointerup" &&
      Math.hypot(e.clientX - g.x, e.clientY - g.y) < 12
    ) {
      const near = [...document.querySelectorAll("#tags button")]
        .map((b) => [
          Math.abs(toScreen(at("h", b.dataset.p))[0] - e.clientX),
          b,
        ])
        .sort((a, b) => a[0] - b[0])[0][1];
      near.click();
    }
  };
  canvas.addEventListener("pointerup", drop);
  canvas.addEventListener("pointercancel", drop);
  for (const b of document.querySelectorAll("#turn button"))
    b.onclick = () => settle(orbit + b.dataset.d * 6);
  addEventListener("keydown", (e) => {
    if (document.querySelector("dialog[open]") || state !== "stage") return;
    if (e.key === "Escape") leave();
    if (e.key === "ArrowLeft") settle(orbit - 4);
    if (e.key === "ArrowRight") settle(orbit + 4);
  });

  // ---- panel
  const button = (text, props = {}) =>
    Object.assign(
      document.createElement("button"),
      { textContent: text, type: "button" },
      props,
    );
  const choose = (id) => {
    selected = id;
    const it = item(id);
    for (const b of document.querySelectorAll("#items button, #dots button"))
      b.setAttribute("aria-pressed", b.dataset.id === id);
    $("#name").textContent = it.name;
    $("#price").textContent = shekel(it.agorot);
    $("#info").textContent = `${it.mat}. ${it.dim}. מחיר לדוגמה.`;
    const list = FABRICS[id];
    $("#fabric").hidden = !list || !webgl;
    $("#sw").replaceChildren();
    for (const [n, f] of (list || []).entries()) {
      const b = button("", { onclick: () => dress(id, n) });
      b.style.background = f.css;
      b.setAttribute("aria-label", "בד " + f.name);
      $("#sw").append(b);
    }
    if (list) dress(id, pick[id]);
  };
  const dress = (id, n) => {
    pick[id] = n;
    [...$("#sw").children].forEach((b, i) =>
      b.setAttribute("aria-pressed", i === n),
    );
    $("#fab").textContent = "הבד: " + FABRICS[id][n].name;
    ask();
  };
  for (const id of ON_STAGE) {
    const a = button(item(id).short, { onclick: () => choose(id) });
    const d = button("", { onclick: () => choose(id) });
    d.setAttribute("aria-label", item(id).name);
    for (const [b, box] of [
      [a, "#items"],
      [d, "#dots"],
    ]) {
      b.dataset.id = id;
      $(box).append(b);
    }
  }
  const total = ON_STAGE.reduce((s, id) => s + item(id).agorot, 0);
  $("#addAll").textContent = `להוסיף את כל הבמה, ${shekel(total)}`;
  $("#back").onclick = leave;
  $("#home").onclick = () => {
    for (const d of document.querySelectorAll("dialog[open]")) d.close();
    leave();
  };

  // ---- hall
  let toastT;
  const toast = (text) => {
    $("#toast").textContent = text;
    $("#toast").classList.add("on");
    clearTimeout(toastT);
    toastT = setTimeout(() => $("#toast").classList.remove("on"), 2600);
  };
  for (const s of STAGES) {
    const go = () =>
      s.open ? enter() : toast(`${s.name}: הבמה הזאת תיפתח בהמשך`);
    const n = button(s.name, {
      onclick: go,
      className: s.open ? "open" : "soon",
    });
    $("#stages .row").append(n);
    if (s.id) {
      const t = button(s.name, {
        onclick: go,
        className: s.open ? "open" : "",
      });
      t.dataset.p = s.id;
      $("#tags").append(t);
    }
  }

  // ---- cart: lines are {id, fabric, n}
  let cart = [];
  try {
    const saved = JSON.parse(localStorage.getItem("the-house-cart") || "[]");
    if (Array.isArray(saved))
      cart = saved.filter(
        (l) =>
          l &&
          item(l.id) &&
          Number.isInteger(l.n) &&
          l.n > 0 &&
          l.n < 100 &&
          (l.fabric === null || FABRICS[l.id]?.[l.fabric]),
      );
  } catch {}
  const put = (id, fabric = FABRICS[id] ? pick[id] : null) => {
    const line = cart.find((l) => l.id === id && l.fabric === fabric);
    if (line) line.n = Math.min(99, line.n + 1);
    else cart.push({ id, fabric, n: 1 });
  };
  const showCart = () => {
    try {
      localStorage.setItem("the-house-cart", JSON.stringify(cart));
    } catch {}
    const n = cart.reduce((s, l) => s + l.n, 0);
    $("#count").hidden = !n;
    $("#count").textContent = n;
    $("#cartOpen").setAttribute(
      "aria-label",
      n ? `הסל, ${n === 1 ? "רהיט אחד" : n + " רהיטים"}` : "הסל, ריק",
    );
    $("#lines").replaceChildren(
      ...cart.map((l) => {
        const it = item(l.id);
        const li = document.createElement("li");
        const img = Object.assign(new Image(), {
          src: `i/${it.id}.jpg`,
          alt: "",
        });
        const div = document.createElement("div");
        const small = document.createElement("small");
        small.textContent = [
          l.fabric !== null && "בד " + FABRICS[l.id][l.fabric].name,
          l.n > 1 && l.n + " יחידות",
          shekel(it.agorot * l.n),
        ]
          .filter(Boolean)
          .join(", ");
        if (l.fabric !== null) {
          const dot = document.createElement("i");
          dot.style.background = FABRICS[l.id][l.fabric].css;
          small.prepend(dot);
        }
        div.append(it.name, small);
        const x = button("להסיר", {
          onclick: () => {
            cart = cart.filter((o) => o !== l);
            showCart();
            $("#cart .close").focus();
          },
        });
        x.setAttribute("aria-label", "להסיר את " + it.name);
        li.append(img, div, x);
        return li;
      }),
    );
    const sum = cart.reduce((s, l) => s + l.n * item(l.id).agorot, 0);
    $("#sum").replaceChildren(
      ...(n ? ["סך הכול", shekel(sum)] : ["הסל ריק"]).map((t) =>
        Object.assign(document.createElement("span"), { textContent: t }),
      ),
    );
  };
  $("#add").onclick = () => {
    put(selected);
    showCart();
    toast(`${item(selected).name} בסל`);
  };
  $("#addAll").onclick = () => {
    ON_STAGE.forEach((id) => put(id));
    showCart();
    toast("כל הבמה בסל");
  };
  $("#cartOpen").onclick = () => {
    showCart();
    $("#cart").showModal();
  };

  // ---- catalogue
  const kinds = ["הכול", ...new Set(ITEMS.map((x) => x.kind))];
  const list = (kind) => {
    for (const b of $("#filters").children)
      b.setAttribute("aria-pressed", b.textContent === kind);
    const show = ITEMS.filter((x) => kind === "הכול" || x.kind === kind);
    $("#grid").className = show.length < ITEMS.length ? "few" : "";
    $("#grid").replaceChildren(
      ...show.map((it) => {
        const a = document.createElement("article");
        a.className = it.size || "";
        const img = Object.assign(new Image(), {
          loading: "lazy",
          src: `i/${it.id}.jpg`,
          alt: `${it.name}, ${it.mat}`,
        });
        const line = (tag, ...t) => {
          const e = document.createElement(tag);
          e.append(
            ...t.map((x) =>
              Object.assign(document.createElement("span"), { textContent: x }),
            ),
          );
          return e;
        };
        const act = Object.assign(document.createElement("div"), {
          className: "act",
        });
        const add = button("להוסיף לסל", {
          onclick: () => {
            put(it.id, FABRICS[it.id] ? 0 : null);
            showCart();
            add.textContent = "בסל";
            setTimeout(() => (add.textContent = "להוסיף לסל"), 1600);
          },
        });
        add.setAttribute("aria-label", `להוסיף לסל: ${it.name}`);
        act.append(add);
        if (ON_STAGE.includes(it.id)) {
          const see = button("לראות באולם", {
            onclick: () => {
              $("#cat").close();
              if (state === "stage") choose(it.id);
              else enter(it.id);
            },
          });
          see.setAttribute("aria-label", `לראות באולם: ${it.name}`);
          act.append(see);
        }
        a.append(
          img,
          line("h3", it.name, shekel(it.agorot)),
          line("p", it.mat, it.dim),
          act,
        );
        return a;
      }),
    );
  };
  for (const k of kinds)
    $("#filters").append(button(k, { onclick: () => list(k) }));
  list("הכול");
  $("#all").onclick = () => $("#cat").showModal();
  for (const d of document.querySelectorAll("dialog")) {
    d.querySelector(".close").onclick = () => d.close();
    d.addEventListener("click", (e) => {
      if (
        e.target === d &&
        d.id === "cart" &&
        e.clientX > d.getBoundingClientRect().right
      )
        d.close();
    });
  }

  // ---- start
  const still = (key) => {
    // without WebGL the page shows whole pictures instead of camera moves
    if (webgl) return;
    $("#still").hidden = false;
    $("#still").src = `i/still-${fmt}-${key === "h" ? "hall" : "stage"}.jpg`;
  };
  async function preload() {
    if (!WALK) return Promise.allSettled([load("h"), load("o" + MID)]);
    await Promise.allSettled([load("d"), load("h")]);
    // the walk first, then the turn; six at a time so the first picture is never held up
    const rest = [];
    for (let i = 1; i <= LAST; i++) rest.push(pathKey(i));
    for (let k = 1; k < ORBIT; k++)
      for (const j of [MID - k, MID + k])
        if (j >= 0 && j < ORBIT) rest.push("o" + j);
    const mine = fmt;
    const worker = async () => {
      while (rest.length && mine === fmt)
        await load(rest.shift()).catch(() => {});
    };
    for (let i = 0; i < 6; i++) worker();
  }
  async function start() {
    size();
    showCart();
    still("h");
    preload();
    await waitFor(WALK ? ["d", "h"] : ["h"], 8000);
    if (WALK) texture("d");
    texture("h");
    for (
      let i = 0;
      i < 60 && webgl && !((!WALK || ready.has("d")) && ready.has("h"));
      i++
    )
      await new Promise((r) => setTimeout(r, 50));
    started = true;
    if (location.hash === "#evening") return enter("sofa", false);
    if (calm.matches || !webgl || !WALK) glow = 1;
    else await animate(1700, (k) => state === "hall" && (glow = smooth(k)));
    if (state !== "hall") return;
    glow = 1;
    body.classList.remove("loading");
    ask();
  }
  addEventListener("resize", size);
  addEventListener("hashchange", () => {
    if (!started) return;
    if (location.hash === "#evening") enter();
    else leave();
  });
  canvas.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    location.reload();
  });
  document.fonts?.ready.then(ask);
  start();
}
