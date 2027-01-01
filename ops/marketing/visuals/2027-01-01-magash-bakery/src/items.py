# The things on the bakery's trays. 1 unit = 10 cm, z up, every item stands on z = 0. Our own models, made with numpy.
import numpy as np, math, bpy
from stage import mesh
ss = lambda a, b, x: (lambda u: u * u * (3 - 2 * u))(np.clip((np.asarray(x, "f4") - a) / (b - a), 0, 1))
C = lambda *v: np.array(v, "f4")
def mix(a, b, t): return a + (b - a) * np.asarray(t, "f4")[..., None]
def noise(P, size, seed, oct=1):   # smooth 3D noise, about -1..1
    out = 0; amp = 1.
    for o in range(oct):
        q = np.random.default_rng(seed + 97 * o); T = q.normal(0, 1, (64, 64, 64)).astype("f4"); p = np.asarray(P, "f4") / (size / 2 ** o) + 31.7; i = np.floor(p).astype(int); f = p - i; f = f * f * f * (f * (f * 6 - 15) + 10); i &= 63; j = (i + 1) & 63; x, y, z = (f[..., k] for k in range(3)); a = 0
        for dx in (0, 1):
            for dy in (0, 1):
                for dz in (0, 1): a = a + T[(j if dx else i)[..., 0], (j if dy else i)[..., 1], (j if dz else i)[..., 2]] * (x if dx else 1 - x) * (y if dy else 1 - y) * (z if dz else 1 - z)
        out = out + a * amp; amp *= .5
    return out * .9
def normals(G, wrap):
    u = np.gradient(G, axis=0); v = (np.roll(G, -1, 1) - np.roll(G, 1, 1)) * .5 if wrap else np.gradient(G, axis=1); n = np.cross(v, u); return n / np.maximum(np.linalg.norm(n, axis=-1, keepdims=True), 1e-9)
def quads(nu, nv, wrap):
    I = np.arange(nu * nv).reshape(nu, nv); J = np.roll(I, -1, 1) if wrap else None
    return (np.stack([I[:-1], J[:-1], J[1:], I[1:]], -1) if wrap else np.stack([I[:-1, :-1], I[:-1, 1:], I[1:, 1:], I[1:, :-1]], -1)).reshape(-1, 4)
def mat(name, sss=.12, rad=(.06, .03, .015), **kw):
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; b = t.nodes["Principled BSDF"]; b.inputs["Subsurface Weight"].default_value = sss; b.inputs["Subsurface Radius"].default_value = rad; b.inputs["Subsurface Scale"].default_value = 1
    for k, v in kw.items(): b.inputs[k.replace("_", " ")].default_value = v
    a = t.nodes.new("ShaderNodeAttribute"); a.attribute_name = "col"; t.links.new(a.outputs["Color"], b.inputs["Base Color"]); a = t.nodes.new("ShaderNodeAttribute"); a.attribute_name = "rgh"; t.links.new(a.outputs["Fac"], b.inputs["Roughness"]); return m
M = {}
def M_(k):
    if k not in M or k not in bpy.data.materials: M[k] = {"crust": lambda: mat("crust"), "egg": lambda: mat("egg", .10, Coat_Weight=.55, Coat_Roughness=.22), "crumb": lambda: mat("crumb", .45, (.10, .07, .04)), "choc": lambda: mat("choc", 0, Coat_Weight=.4, Coat_Roughness=.15), "ice": lambda: mat("ice", .4, (.05, .05, .05), Coat_Weight=.5, Coat_Roughness=.1)}[k]()
    return M[k]
LOD = 1; DEEP = 1.
def solid(S, name, G, col, rgh, m, wrap=True):
    k = LOD
    if k > 1 and min(G.shape[:2]) > 250: rgh = np.broadcast_to(rgh, G.shape[:2]); ix = np.r_[0:G.shape[0] - 1:k, G.shape[0] - 1]; G, col, rgh = G[ix][:, ::k], np.broadcast_to(col, G.shape)[ix][:, ::k], rgh[ix][:, ::k]
    nu, nv = G.shape[:2]; return mesh(S, name, G.reshape(-1, 3), quads(nu, nv, wrap), M_(m), np.clip(col.reshape(-1, 3), 0, 1), np.broadcast_to(rgh, (nu, nv)).ravel().astype("f4"))
PALE, GOLD, AMBER, DARK, BURN = C(.83, .60, .33), C(.72, .42, .15), C(.50, .20, .050), C(.24, .075, .020), C(.055, .022, .010)
def bake(t):   # 0 pale .. 1 very dark
    c = mix(PALE, GOLD, ss(0, .28, t)); c = mix(c, AMBER, ss(.22, .55, t)); c = mix(c, DARK, ss(.5, .82, t)); return mix(c, BURN, ss(.82, 1.1, t))
FLOUR = C(.88, .82, .72); CRUMB = C(.80, .63, .38)

# ---------- loaves: sourdough and baguette share a body with slashes that opened in the oven
def loaf(S, L, W, H, cuts, seed, flour=1., flat=.30, pw=2.5, nu=900, nv=720, cut=None, dark=.0, rings=0):
    """cuts: (x, y, half length, angle, width) on the top seen from above. cut: keep only x in (a, b) and show the crumb"""
    u = np.linspace(-1, 1, nu) if cut is None else np.linspace(max(-1, cut[0] / L), min(1, cut[1] / L), nu); un = np.sign(u) * (1 - (1 - np.abs(u)) ** 1.0); e = np.clip(1 - np.abs(un) ** pw, 0, 1) ** (1 / 2.05); a = np.linspace(0, 2 * np.pi, nv, endpoint=False)
    cu, a_ = np.meshgrid(u, a, indexing="ij"); E = np.broadcast_to(e[:, None], cu.shape); sy, sz = np.cos(a_), np.sin(a_); sz = np.where(sz < 0, sz * flat, sz)
    G = np.stack([cu * L, sy * W * E, sz * H * E ** .85], -1).astype("f4"); G[..., 1] += .05 * W * np.sin(cu * 2.1 + seed); Q = G.copy()
    n = normals(G, True); G = G + n * (.035 * H * noise(Q, .8, seed) + .010 * noise(Q, .22, seed + 1))[..., None]
    top = ss(.02, .5, sz); open_ = np.zeros(cu.shape, "f4"); lip = np.zeros(cu.shape, "f4"); edge = np.zeros(cu.shape, "f4"); inn = np.zeros(cu.shape, "f4")
    for k, (x, y, l, ang, w) in enumerate(cuts):
        dx, dy = Q[..., 0] - x, Q[..., 1] - y; s = (dx * math.cos(ang) + dy * math.sin(ang)) / l; d = -dx * math.sin(ang) + dy * math.cos(ang) + .02 * noise(Q, .16, seed + 40 + k); ww = w * np.sqrt(np.clip(1 - s * s, 0, 1)) + 1e-4; q = d / ww; on = (np.abs(s) < 1) * (sz > -.02)
        o = on * ss(1.0, .80, np.abs(q)); open_ = np.maximum(open_, o); inn = np.where(o > .01, q, inn); lip = np.maximum(lip, on * ss(.5, 1.0, q) * ss(1.55, 1.05, q) * np.sqrt(np.clip(1 - s * s, 0, 1)) * min(1, w / .16)); edge = np.maximum(edge, on * np.exp(-((np.abs(q) - 1) / .22) ** 2) * ss(1, .8, np.abs(s)))
    n = normals(G, True); tear = noise(Q * C(1, 3.2, 1), .15, seed + 9, 2); G = G + n * (-.055 * open_ * (1 - .55 * ss(.9, -.9, inn)) + .085 * lip + open_ * .020 * tear)[..., None]
    bl = noise(Q, .055, seed + 5); bl2 = noise(Q, .028, seed + 6); G = G + n * ((1 - open_) * (.0065 * ss(.5, 1.5, bl) + .0028 * bl2) + .0022 * noise(Q, .012, seed + 8))[..., None]
    low = ss(.55, -.1, Q[..., 2] / H); t = .62 + dark + .13 * noise(Q, .5, seed + 11) + .07 * noise(Q, .12, seed + 12) + .10 * ss(.6, 1.6, bl) - .15 * low + .30 * lip + .16 * edge; t = np.where(open_ > 0, t * (1 - open_) + open_ * (.20 + dark * .6 + .10 * tear + .22 * ss(-.2, -.95, inn) + .1 * noise(Q, .3, seed + 13)), t); col = bake(t)
    f = .30 + .42 * noise(Q, .30, seed + 21) + .28 * noise(Q, .03, seed + 22)
    if rings: f = f * .55 + .75 * ss(.25, .8, np.cos(np.hypot(Q[..., 0] / L * 1.02, Q[..., 1] / W) * np.pi * rings)) * (.75 + .3 * noise(Q, .06, seed + 23))
    f = np.clip(f, 0, 1) * flour * (1 - open_ * .93) * (1 - .85 * lip) * (1 - .6 * edge); col = mix(col, FLOUR, f * .92); rg = .46 + .26 * f + .22 * open_; col = mix(col, DARK * .8, ss(-.05, -.2, sz) * .5)
    lo = -flat * H * .90; G[..., 2] -= lo; bot = ss(.03, .0, G[..., 2]); G[..., 2] = np.maximum(G[..., 2], .012); obs = [solid(S, "loaf", G, col, rg, "crust")]
    if cut is not None:
        for side in (0, -1):
            if (side == 0 and cut[0] <= -L) or (side == -1 and cut[1] >= L): continue
            obs.append(face(S, G[side], seed + side * 3, +1 if side else -1))
    return obs
def face(S, ring, seed, way, nr=560, size=1., cream=CRUMB):   # the cut side: an open crumb inside the crust line
    nt = len(ring); c = ring.mean(0); f = np.linspace(1, 0, nr)[:, None, None]; G = (c + (ring - c) * f).astype("f4"); G[..., 0] = ring[:, 0].mean() * 1; Y, Z = G[..., 1], G[..., 2]; rng = np.random.default_rng(seed + 77); H = Z.max(); wy = np.abs(Y).max()
    R0 = np.linalg.norm(ring[:, 1:] - c[1:], axis=-1)[None]; rim = (1 - f[..., 0]) * R0      # distance from the crust
    P2 = np.stack([Y + .05 * noise(G, .2, seed + 1) , Z + .04 * noise(G, .2, seed + 2)], -1); hole = np.zeros(Y.shape, "f4"); dep = np.zeros(Y.shape, "f4")
    N = int(520 * wy * H / size ** 2)
    for i in range(N):
        y = rng.uniform(-wy, wy); z = rng.uniform(.04, H); r = size * (.012 + .115 * rng.random() ** 4.2); al = rng.uniform(-.5, .5); st = rng.uniform(1, 2.1); b = (np.abs(P2[0, :, 0] * 0) < 1).all()
        dy, dz = P2[..., 0] - y, P2[..., 1] - z; d = np.hypot((dy * math.cos(al) + dz * math.sin(al)) / st, (-dy * math.sin(al) + dz * math.cos(al))) / r; k = np.sqrt(np.clip(1 - d ** 2, 0, 1)); hole = np.maximum(hole, k * r); 
    inside = ss(.030, .075, rim); fine = noise(G, .020, seed + 5) * .5 + noise(G, .045, seed + 6) * .6; dep = inside * (np.minimum(hole * 1.15, DEEP) + .0075 * ss(-.2, 1.2, fine) + .004 * noise(G, .010, seed + 7)); G[..., 0] -= way * dep
    col = mix(cream, cream * C(.90, .80, .66), ss(.1, 1.1, fine) * .8); col = mix(col, cream * C(.74, .58, .42), ss(.008, .06, hole) * .75 * inside); col = mix(col, C(.90, .78, .56), ss(.35, .9, noise(G, .3, seed + 8)) * .2); col = mix(bake(np.full(Y.shape, .62)), col, ss(.018, .052, rim + .008 * fine)); G = G[:, ::way]; col = col[:, ::way]
    return solid(S, "crumb", G, col, .82, "crumb")
def sourdough(S, cut=None): return loaf(S, 1.28, .80, .92, [(-.02, -.10, 1.02, .07, .20), (.55, .42, .22, .9, .035), (.20, .47, .22, .9, .035), (-.15, .48, .22, .9, .035), (-.5, .44, .2, .9, .035)], 3, flour=.85, cut=cut, dark=.08, rings=5.4)
def baguette(S, cut=None):
    n = 5; return loaf(S, 2.75, .34, .40, [((i - (n - 1) / 2) * .98, 0, .60, .20, .105) for i in range(n)], 14, flour=.42, pw=5.5, nu=1500, nv=420, cut=cut, dark=.04)
# ---------- strands, for a challah
def tube(c, r, nv, up=(0, 0, 1)):
    t = np.gradient(c, axis=0); t /= np.linalg.norm(t, axis=1, keepdims=True); s = np.cross(t, C(*up)); s /= np.linalg.norm(s, axis=1, keepdims=True); w = np.cross(s, t); a = np.linspace(0, 2 * np.pi, nv, endpoint=False); return (c[:, None] + (s[:, None] * np.cos(a)[None, :, None] + w[:, None] * np.sin(a)[None, :, None]) * np.asarray(r).reshape(len(c), -1, 1)).astype("f4"), a
def seeds(S, obs, n, seed, col, size, keep):   # lie on the surface they fell on
    q = np.random.default_rng(seed); P, N = [], []
    for o in obs: k = len(o.data.vertices); p = np.empty(k * 3, "f4"); m = np.empty(k * 3, "f4"); o.data.vertices.foreach_get("co", p); o.data.vertices.foreach_get("normal", m); P.append(p.reshape(-1, 3)); N.append(m.reshape(-1, 3))
    P, N = np.concatenate(P), np.concatenate(N); N = N * (1 if (N * (P - P.mean(0))).sum(1).mean() > 0 else -1); ok = np.flatnonzero(keep(P, N)); i = q.choice(ok, n); nu, nv = 9, 10; u = np.linspace(0, np.pi, nu)[:, None]; v = np.linspace(0, 2 * np.pi, nv, endpoint=False)[None]; w = np.sin(u) * (1 - .35 * np.cos(u)); B = np.stack([np.cos(u) * np.ones_like(v), w * np.cos(v) * .55, w * np.sin(v) * .30], -1).reshape(-1, 3)
    nn = N[i] + q.normal(0, .22, (n, 3)); nn /= np.linalg.norm(nn, axis=1, keepdims=True); a = np.cross(nn, q.normal(0, 1, (n, 3))); a /= np.linalg.norm(a, axis=1, keepdims=True); b = np.cross(nn, a); s = size * q.uniform(.8, 1.15, (n, 1, 1)); V = P[i][:, None] + nn[:, None] * size * .18 + (a[:, None] * B[None, :, :1] + b[:, None] * B[None, :, 1:2] + nn[:, None] * B[None, :, 2:]) * s
    F = quads(nu, nv, True)[None] + (np.arange(n) * nu * nv)[:, None, None]; c = np.repeat(col * q.uniform(.78, 1.08, (n, 1)).astype("f4"), nu * nv, 0); return mesh(S, "seeds", V.reshape(-1, 3), F.reshape(-1, 4), M_("crust"), np.clip(c, 0, 1), np.full(len(c), .5, "f4"))
def challah(S, seed_=None, cut=None):
    nu, nv, L = 1500, 200, 1.62; t = np.linspace(-1, 1, nu); env = np.clip(1 - np.abs(t) ** 2.6, 0, 1) ** .62; k = 2.35; Gs = []
    for i in range(3):
        ph = t * k * np.pi + 2 * np.pi * i / 3; y = .44 * env * np.sin(ph); z = .40 * env + .155 * env ** .6 * np.sin(2 * ph + .0); x = t * L * (1 - .0 * env); c = np.stack([x, y, z], -1); r = (.375 * env ** .78 + .035)[:, None] * np.ones((1, nv)); G, a = tube(c, r, nv); Gs.append((G, a))
    obs = []
    for i, (G, a) in enumerate(Gs):
        Q = G + i * 7.3; n = normals(G, True); n = n * np.sign((n * (G - G.mean(1, keepdims=True))).sum(-1, keepdims=True)); ends = ss(1, .93, np.abs(t))[:, None]; G = G + n * (.020 * noise(Q, .35, 50) + .0045 * noise(Q, .09, 51) + .0014 * noise(Q, .03, 52))[..., None]; cz = G[..., 2]
        others = [g for j, (g, _) in enumerate(Gs) if j != i]; up = n[..., 2]
        # dark and glossy where the egg sat, pale where two strands touched and pulled apart
        ci = np.stack([g.mean(1) for g, _ in Gs if g is not None], 0); gap = np.full(cz.shape, 9., "f4")
        for j, (g, _) in enumerate(Gs):
            if j == i: continue
            cc = g.mean(1)[::6]; rr = np.linalg.norm(g[::6, 0] - cc, axis=-1); 
            for s in range(0, nu, 50): D = np.linalg.norm(G[s:s + 50, :, None] - cc[None, None], axis=-1) - rr; gap[s:s + 50] = np.minimum(gap[s:s + 50], D.min(-1))
        open_ = ss(.13, .015, gap); tt = .60 + .17 * up + .10 * noise(Q, .4, 53) + .045 * noise(Q, .07, 54) - .44 * open_ - .12 * ss(.35, .05, cz); col = bake(tt); G[..., 2] = np.maximum(G[..., 2], .012); obs.append(solid(S, "strand", G, col, .34 + .22 * open_ + .03 * noise(Q, .05, 55), "egg"))
    if seed_: obs = obs + [0]; obs[-1] = seeds(S, obs[:-1], 1500 if seed_ == "sesame" else 2600, 5, C(.86, .70, .42) if seed_ == "sesame" else C(.030, .032, .045), .034 if seed_ == "sesame" else .015, lambda P, N: (N[:, 2] > .30) & (P[:, 2] > .32))
    return obs

# ---------- laminated dough: croissant, rugelach, pain au chocolat
def croissant(S, seed=1, L=1.02, bend=.62, steps=7, R=.43, choc=False, size=1.):
    nu, nv = 1700, 400; t = np.linspace(-1, 1, nu); ang = t * bend * 1.5; rad = L / (bend * 1.5); c = np.stack([rad * np.sin(ang) * 1.02, rad * (1 - np.cos(ang)) * -1.15, 0 * t], -1)
    at = np.abs(t); e = np.clip(1 - at ** 2.1, 0, 1); G0, a = tube(c, np.ones(nu), nv); T, A = np.meshgrid(t, a, indexing="ij")
    wob = .035 * np.sin(A * 2 + seed) + .02 * np.sin(A * 5 + 2 * seed); s = (np.abs(T) + wob * ss(0, .15, np.abs(T))) * (steps / 2) + .5; k = np.floor(s); fr = s - k      # wraps, widest turn in the middle, each one a step down
    prof = lambda j: np.clip(1 - (np.maximum(j - .5, 0) / (steps / 2)) ** 1.75, .0, 1) ** .72
    st = prof(k) + (prof(k + 1) - prof(k)) * (ss(.0, 1.0, fr) * .45 + .55 * ss(.90, 1., fr)); r = R * st * (1 + .06 * np.sin(np.pi * np.clip(fr, 0, 1))) * np.clip((1.0 - np.abs(T)) / .05, 0, 1) ** .5 + .004
    c_ = c[:, None]; d = G0 - c_; d[..., 2] = np.where(d[..., 2] < 0, d[..., 2] * .62, d[..., 2] * 1.0); G = (c_ + d * r[..., None]).astype("f4"); Q = G.copy(); Q[..., 0] += seed * 5; n = normals(G, True); n = n * np.sign((n * d).sum(-1, keepdims=True))
    w1 = noise(Q, .30, 60 + seed); w2 = noise(Q, .10, 61 + seed); lam = np.sin((fr * 11 + 1.1 * w1 + .3 * w2) * np.pi) * ss(0, .12, fr) * ss(1, .55, fr); flake = noise(np.stack([fr * 3.2, A * .35, k * 9], -1), .5, 62 + seed, 2)
    G = G + n * ((.030 * w1 + .010 * w2 + .0038 * lam + .0045 * flake + .0035 * noise(Q, .035, 63 + seed)) * size * ss(1, .93, np.abs(T)))[..., None]
    up = n[..., 2]; tt = .58 + .13 * up + .13 * w1 + .07 * w2 + .075 * lam + .10 * flake + .22 * np.exp(-(fr / .09) ** 2) - .42 * ss(.80, 1.0, fr) * (k < steps / 2) - .2 * ss(.16, .0, Q[..., 2] + .62 * R) + .16 * ss(.75, 1, np.abs(T)); col = bake(tt); m = "egg"
    if choc:
        f = ss(.62, .80, fr + .05 * w2) * (k < steps / 2 + .5); col = mix(col, C(.050, .018, .008), f * .95)
        col = mix(col, C(.060, .022, .010), ss(.965, .985, np.abs(T)) * .9)
    G[..., 2] -= G[..., 2].min(1, keepdims=True) * .9 + G[..., 2].min() * .1; G[..., 2] = np.maximum(G[..., 2] - .01, .008); return [solid(S, "croissant", G, col, np.clip(.44 + .10 * flake + .05 * w2, .15, .8), m)]
def rugelach(S, seed=1): return croissant(S, seed, L=.43, bend=.22, steps=5, R=.235, choc=True, size=.55)
def painchoc(S, seed=1):   # a folded pillow: smooth over the top, every layer showing at the two ends, two bars inside
    nu, nv = 900, 900; L, W, H = .70, .44, .46; t = np.linspace(-1, 1, nu); a = np.linspace(0, 2 * np.pi, nv, endpoint=False); T, A = np.meshgrid(t, a, indexing="ij"); cs, sn = np.cos(A), np.sin(A); p = 2.7; q = (np.abs(cs) ** p + np.abs(sn) ** p) ** (-1 / p); hz = np.where(sn > 0, 1, .55)
    e = 1 - .10 * np.abs(T) ** 3; G = np.stack([T * L * (1 + .05 * sn), cs * q * W * e, sn * q * H * .62 * hz * (1 - .12 * np.abs(T) ** 4 + .07 * np.cos(cs * 3.1))], -1).astype("f4"); Q = G + seed * 4.1; n = normals(G, True); n = n * np.sign((n * C(0, 1, 1) * G).sum(-1, keepdims=True)); w1, w2 = noise(Q, .30, 70 + seed), noise(Q, .09, 71 + seed); lam = np.sin((np.abs(T) * 26 + 1.1 * w1) * np.pi) * ss(.55, .8, np.abs(T)); seam = np.exp(-((G[..., 1] + .04 * w1) / .03) ** 2) * (sn > 0) * 0
    G = G + n * (.022 * w1 + .010 * w2 + .005 * lam + .003 * noise(Q, .03, 72))[..., None]; tt = .60 + .12 * n[..., 2] + .13 * w1 + .07 * w2 + .07 * lam - .45 * ss(.25, .0, (G[..., 2] + .16) / H) + .12 * ss(.85, .97, np.abs(T)); obs = []; lo = G[..., 2].min(); G[..., 2] -= lo; obs.append(solid(S, "pain", G, bake(tt), np.clip(.34 + .06 * w2, .2, .8), "egg"))
    for side in (0, -1):   # the end: coiled layers
        ring = G[side]; c0 = ring.mean(0); nr = 320; f = np.linspace(1, 0, nr)[:, None, None]; E = (c0 + (ring - c0) * f).astype("f4"); F = np.broadcast_to(f[..., 0], E.shape[:2]); w = noise(E + 3 * side, .10, 75 + seed); ly = np.cos((F * 8.5 + .55 * w) * 2 * np.pi); way = 1 if side else -1; E[..., 0] += way * (.05 * (1 - F ** 3) + .018 * ly * ss(1, .93, F) + .012 * w) * ss(1, .97, F); cc = mix(bake(.16 + .16 * w), bake(np.full(F.shape, .62)), ss(-.1, 1, ly) * .9); cc = mix(cc, cc * .45, ss(-.55, -1, ly) * .8); E = E[:, ::way]; cc = cc[:, ::way]; obs.append(solid(S, "end", E, cc, .5, "crust"))
        for y in (-.155, .155):
            th = np.linspace(0, 2 * np.pi, 60, endpoint=False); rr = np.array([.0, .6, .9, 1, 1, 1]); xx = np.array([.060, .060, .052, .035, .0, -.1]); B = np.stack([np.stack([np.full(60, G[side, 0, 0] + way * (x + .02)), y + r * .070 * np.sign(np.cos(th)) * np.abs(np.cos(th)) ** .7, .24 + r * .045 * np.sign(np.sin(th)) * np.abs(np.sin(th)) ** .7], -1) for r, x in zip(rr, xx)]).astype("f4"); B = B[:, ::way]; obs.append(solid(S, "bar", B, np.broadcast_to(C(.045, .016, .008), B.shape), .3, "choc"))
    return obs
# ---------- things that are a height field on a disc
def disc(S, R, hf, seed, m, edge=.25, nt=1100, nr=420, wob=.02, side=.9):
    th = np.linspace(0, 2 * np.pi, nt, endpoint=False); f = np.linspace(1e-4, 1, nr)[:, None] ** .75; w = 1 + wob * np.sin(3 * th + seed) + wob * .7 * np.sin(5 * th + 2 * seed) + wob * .35 * np.sin(11 * th + seed); X, Y = f * R * w * np.cos(th), f * R * w * np.sin(th); P = np.stack([X, Y, 0 * X], -1).astype("f4"); h, col, rg = hf(P, f * np.ones_like(th), th); prof = np.sqrt(np.clip(1 - np.clip((f - (1 - edge)) / edge, 0, 1) ** 2, 0, 1)); G = np.stack([X, Y, .012 + h * prof], -1).astype("f4"); disc.G = G; return [solid(S, "disc", G, col, rg, m)]
def cookie(S, seed=1):
    q = np.random.default_rng(seed + 5); R = .44; obs = []; pts = []
    for _ in range(900):
        p = q.uniform(-R, R, 2)
        if np.hypot(*p) < R * .84 and all(np.hypot(*(p - o[:2])) > .115 for o in pts) and len(pts) < 17: pts.append((*p, q.uniform(.045, .075)))
    def hf(P, f, th):
        Q = P + seed * 3.7; n1, n2, n3 = noise(Q, .22, 80), noise(Q, .07, 81), noise(Q, .022, 82); cr = np.abs(noise(Q, .17, 83, 2)); crack = ss(.11, .0, cr) * ss(.2, .6, f); h = .078 + .020 * (1 - f ** 2) + .022 * n1 + .010 * n2 + .0045 * n3 - .035 * crack; hole = 0 * f
        for x, y, r in pts: d = np.hypot(P[..., 0] - x, P[..., 1] - y) / r; h = h + .018 * np.exp(-((d - 1.15) / .3) ** 2)
        t = .36 + .42 * ss(.55, 1.0, f) + .09 * n1 + .05 * n2 - .2 * crack; return h, bake(t), .58 + .05 * n3
    obs += disc(S, R, hf, seed, "crust", .24)
    for x, y, r in pts:   # broken chocolate
        nu, nv = 40, 56; u = np.linspace(0, np.pi, nu)[:, None]; v = np.linspace(0, 2 * np.pi, nv, endpoint=False)[None]; D = np.stack([np.sin(u) * np.cos(v), np.sin(u) * np.sin(v), np.cos(u) * np.ones_like(v)], -1); pl = q.normal(0, 1, (9, 3)); pl /= np.linalg.norm(pl, axis=1, keepdims=True); m = (D[..., None, :] * pl).sum(-1); rad = np.minimum(1, (q.uniform(.62, .9, 9) / np.maximum(m, .3)).min(-1)); B = D * rad[..., None] * r * C(1.1, 1.1, .85); k = 1 - (x * x + y * y) / R ** 2; B = B + C(x, y, .078 + .022 * k); B = B + .004 * noise(B + seed, .05, 84)[..., None]; obs.append(solid(S, "chunk", B.astype("f4"), np.broadcast_to(C(.040, .014, .007), B.shape) * (1 + .3 * noise(B, .03, 85)[..., None]), .30, "choc"))
    q2 = C(.92, .90, .86); obs.append(seeds(S, obs[:1], 40, seed, q2, .013, lambda P, N: (P[:, 2] > .07))); return obs
def tahini(S, seed=1):
    def hf(P, f, th):
        Q = P + seed * 2.3; n1, n2, n3 = noise(Q, .25, 90), noise(Q, .05, 91), noise(Q, .016, 92); w = P + .03 * np.stack([noise(Q, .09, 95), noise(Q, .09, 96), 0 * f], -1); rng = np.random.default_rng(seed + 3); c = rng.uniform(-.34, .34, (16, 2)); d = np.sort(np.stack([np.hypot(w[..., 0] - a, w[..., 1] - b) for a, b in c], -1), -1); crack = ss(.030, .0, d[..., 1] - d[..., 0]) * ss(1.0, .75, f) * ss(-.9, .2, n1 + .3); dent = np.exp(-(f / .30) ** 2)
        h = .20 * np.sqrt(np.clip(1 - .82 * f ** 2, 0, 1)) + .010 * n1 + .004 * n2 + .003 * n3 - .055 * crack - .045 * dent; t = .24 + .40 * ss(.62, 1, f) + .05 * n1 + .03 * n2; col = mix(bake(t), C(.80, .62, .38), .45); return h, mix(col, col * C(.80, .66, .48), crack * .7), .72
    obs = disc(S, .31, hf, seed, "crust", .30, wob=.012); nu, nv = 60, 70; u = np.linspace(0, np.pi, nu)[:, None]; v = np.linspace(0, 2 * np.pi, nv, endpoint=False)[None]; w = np.sin(u) ** .85 * (1 - .42 * np.cos(u)); B = np.stack([np.cos(u) * .135 * np.ones_like(v), w * np.cos(v) * .068, w * np.sin(v) * .036], -1); r = .0035 * np.sin(v * 13 + 2 * np.sin(u * 3)) * np.sin(u); B[..., 2] += r; a = seed * 1.1; c, s_ = math.cos(a), math.sin(a); B = np.stack([B[..., 0] * c - B[..., 1] * s_, B[..., 0] * s_ + B[..., 1] * c, B[..., 2] + .20], -1).astype("f4"); k = noise(B, .03, 97); obs.append(solid(S, "almond", B, mix(C(.36, .15, .050), C(.24, .085, .028), np.clip(.5 + .5 * k + 60 * r * np.ones_like(k), 0, 1)), .5, "crust")); return obs
def cinnamon(S, seed=1, ice=True):   # one ribbon of dough rolled round itself
    R, turns = .60, 3.45; pit = R / turns
    def hf(P, f, th):
        r = np.hypot(P[..., 0], P[..., 1]); Q = P + seed * 3.1; n1, n2, n3 = noise(Q, .3, 100), noise(Q, .08, 101), noise(Q, .02, 102); s = r / pit + .09 * n1 - (np.arctan2(P[..., 1], P[..., 0]) + seed) / (2 * np.pi) + .25; k = np.floor(s); fr = s - k; out = ss(.97, .90, f); se = R / pit + .09 * n1 - (np.arctan2(P[..., 1], P[..., 0]) + seed) / (2 * np.pi) + .25; last = k >= np.floor(se); thin = se - np.floor(se); nearend = np.where(last, fr < .5, (k == np.floor(se) - 1) & (fr > .5)); gap = np.minimum(fr, 1 - fr); g = ss(.16, .03, gap) * ss(.04, .10, r) * np.where(nearend, ss(.12, .75, thin), np.where(last, 0, 1)); dome = np.sqrt(np.clip(1 - ((fr - .5) * 1.72) ** 2, 0, 1)); dome = dome + (np.maximum(dome, .55) - dome) * ss(.88, .96, f)
        h = .215 + .13 * (1 - f ** 2) + .090 * dome - .070 * g + .012 * n1 + .006 * n2 + .002 * n3; t = .34 + .30 * dome ** 3 + .10 * n1 + .05 * n2 + .16 * ss(.80, 1, f); col = mix(bake(t), C(.105, .034, .012), g * .92); col = mix(col, C(.20, .07, .02), ss(.45, 1.2, noise(Q, .05, 103)) * ss(.30, .12, gap) * (g > 0) * .6); return h, col, .42 - .16 * g
    obs = disc(S, R, hf, seed, "egg", .30, nt=1400, nr=620, wob=.018)
    if ice:
        q = np.random.default_rng(seed + 9); P0 = disc.G; rs = np.hypot(P0[:, 0, 0], P0[:, 0, 1])
        def top(x, y): r = np.hypot(x, y); i = np.clip(np.searchsorted(rs, r), 0, 619); j = ((np.arctan2(y, x) / (2 * np.pi)) % 1 * 1400).astype(int) % 1400; return P0[i, j, 2]
        m = 1500; u = np.linspace(0, 1, m); zig = 5.5; x = -.44 + .88 * u; y = .47 * np.sqrt(np.clip(1 - (x / .50) ** 2, 0, 1)) * (.82 + .18 * np.sin(u * 23)) * np.sin(u * zig * 2 * np.pi) * .98; a = .6 + seed; X, Y = x * math.cos(a) - y * math.sin(a), x * math.sin(a) + y * math.cos(a); z = top(X, Y); ker = np.hanning(41); ker /= ker.sum(); z = np.maximum(np.convolve(np.pad(z, 20, mode="edge"), ker, "valid"), z - .012) + .006; c = np.stack([X, Y, z], -1); wd = .030 * (1 + .30 * noise(c, .12, 104)) * ss(0, .01, u) * ss(1, .99, u) + .001; G, aa = tube(c, wd, 20); G[..., 2] = c[:, None, 2] + (G[..., 2] - c[:, None, 2]) * .55; obs.append(solid(S, "ice", G, np.broadcast_to(C(.90, .87, .81), G.shape), .22, "ice"))
    return obs
