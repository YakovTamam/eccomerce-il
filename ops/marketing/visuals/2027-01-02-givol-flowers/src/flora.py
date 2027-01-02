# "Givol": seven flowers of our own modelling, petal by petal. 1 unit = 1 cm. A head sits at its frame's origin and looks along +Z; the stem runs down from it.
from kit import *
cl = lambda t: max(0., min(1., t)); mix = lambda a, b, t: a + (b - a) * t; GA = pi * (3 - math.sqrt(5)); A_ = lambda *p: np.array(p, float)
def pm(n, rough=.55, trans=.35, sheen=.25, vein=(26, 1.6), bmp=.25, spec=.3):     # one living surface, coloured point by point
    m, b = principled(n, **{"Roughness": rough, "Sheen Weight": sheen, "Specular IOR Level": spec}); N, L, b = nodes(m); a = N("ShaderNodeAttribute"); a.attribute_name = "c"; L(a.outputs["Color"], b.inputs["Base Color"]); u = N("ShaderNodeUVMap"); p = N("ShaderNodeMapping"); p.inputs["Scale"].default_value = (*vein, 1); L(u.outputs[0], p.inputs[0]); z = N("ShaderNodeTexNoise"); z.inputs["Scale"].default_value = 1.; z.inputs["Detail"].default_value = 3; L(p.outputs[0], z.inputs["Vector"]); nm = bump(N, L, z.outputs[0], b, bmp, .03)
    if trans: t = N("ShaderNodeBsdfTranslucent"); L(a.outputs["Color"], t.inputs[0]); L(nm, t.inputs["Normal"]); x = N("ShaderNodeMixShader"); x.inputs[0].default_value = trans; L(b.outputs[0], x.inputs[1]); L(t.outputs[0], x.inputs[2]); L(x.outputs[0], [q for q in m.node_tree.nodes if q.type == "OUTPUT_MATERIAL"][0].inputs[0])
def fmats(): pm("petal"); pm("green", .5, .22, .1, (18, 1.2), .35, .4); pm("glauc", .62, .12, .5, (9, .7), .2, .25); pm("stemm", .5, 0, .1, (4, 30), .3, .35); pm("core", .8, 0, .2, (3, 3), .2, .2)
class Buf:           # everything of one flower in a few meshes
    def __init__(s): s.b = {}
    def grid(s, m, P, C, mt=I4, wrap=False):
        P = np.asarray(P, float); nu, nv = P.shape[:2]; Q = P.reshape(-1, 3) @ np.array(mt.to_3x3()).T + np.array(mt.translation); C = np.broadcast_to(C, (nu, nv, 3)).reshape(-1, 3); V, F, K, U, n = s.b.setdefault(m, [[], [], [], [], [0]]); i, j = np.meshgrid(np.arange(nu - 1), np.arange(nv if wrap else nv - 1), indexing="ij"); a = i * nv + j; b = i * nv + (j + 1) % nv; F.append(np.stack([a, b, b + nv, a + nv], -1).reshape(-1, 4) + n[0]); V.append(Q); K.append(np.clip(C, 0, 1) ** (1.22 if m == "petal" else 1)); U.append(np.stack(np.meshgrid(np.linspace(0, 1, nu), np.linspace(0, 1, nv), indexing="ij")[::-1], -1).reshape(-1, 2) + n[0] * .137 % 7); n[0] += nu * nv
    def tube(s, m, P, r, C, n=8, mt=I4): P, T, U, W = frames(np.asarray(P, float), up=(.13, .97, .2)); r = np.broadcast_to(r, len(P)); a = np.linspace(0, 2 * pi, n, endpoint=False); C = np.asarray(C, float); C = C[:, None] if C.ndim == 2 else C; s.grid(m, np.stack([p + q * (np.cos(a)[:, None] * u + np.sin(a)[:, None] * w) for p, u, w, q in zip(P, U, W, r)]), C, mt, True)
    def ball(s, m, c, r, C, n=8, mt=I4, sc=(1, 1, 1)): t = np.linspace(-pi / 2, pi / 2, n // 2 + 2); a = np.linspace(0, 2 * pi, n, endpoint=False); s.grid(m, A_(*c) + np.stack([np.cos(t)[:, None] * np.cos(a), np.cos(t)[:, None] * np.sin(a), np.sin(t)[:, None] * np.ones(n)], -1) * r * A_(*sc), C, mt, True)
    def build(s, mt=I4):
        O = []
        for m, (V, F, K, U, n) in s.b.items():
            V, F, K, U = map(np.concatenate, (V, F, K, U)); me = bpy.data.meshes.new("f"); me.vertices.add(len(V)); me.vertices.foreach_set("co", V.ravel()); me.loops.add(F.size); me.loops.foreach_set("vertex_index", F.ravel().astype(np.int32)); me.polygons.add(len(F)); me.polygons.foreach_set("loop_start", np.arange(0, F.size, 4, dtype=np.int32)); me.update(calc_edges=True); me.polygons.foreach_set("use_smooth", [True] * len(F)); at = me.color_attributes.new("c", "FLOAT_COLOR", "POINT"); at.data.foreach_set("color", np.column_stack([np.clip(K, 0, 1), np.ones(len(K))]).ravel()); uv = me.uv_layers.new(name="uv"); uv.data.foreach_set("uv", U[F.ravel()].ravel()); me.materials.append(M[m]); o = link(bpy.data.objects.new("f", me)); o.matrix_world = mt; O.append(o)
        return O
def petal(r, L, W, th, shape=(.35, .9, 1., .55), rc=None, cup=0., ruf=0., fr=3, tip=.06, nu=16, nv=13, r0=.1, z0=0., pinch=0.):
    """A petal that leaves the axis at r0. th: its angle from the axis along the way (0 up, pi/2 flat). shape: its width along the way. rc: how tightly it wraps round the axis."""
    u = 1 - (1 - np.linspace(0, 1, nu)) ** 1.55; k = lambda q: np.interp(u, np.linspace(0, 1, len(q)), q); sm = lambda a: np.convolve(np.pad(a, 2, "edge"), np.array([1, 2, 3, 2, 1]) / 9, "valid"); t = sm(k(th)); w = W * sm(k(shape)); w = w * np.where(u > .58, np.clip(1 - ((u - .58) / .42) ** 2.6 * (1 - tip), 0, 1) ** .5, 1) if tip < 1 else w
    d = L * np.diff(u); R_ = r0 + np.r_[0, np.cumsum(np.sin((t[1:] + t[:-1]) / 2) * d)]; Z = z0 + np.r_[0, np.cumsum(np.cos((t[1:] + t[:-1]) / 2) * d)]; v = np.linspace(-1, 1, nv); s = w[:, None] * v; C = np.maximum(R_, .35) if rc is None else np.broadcast_to(k(rc) if np.ndim(rc) else rc, nu); C = np.maximum(C, w / 2.6)[:, None]
    ph = r.uniform(0, 6.3); off = cup * np.abs(v) ** 2.2 * w[:, None] + ruf * (u[:, None] ** 2.5) * (np.sin(v * fr * pi + ph) + .5 * np.sin(v * fr * 2.3 * pi + ph * 2)) * (.35 + .65 * np.abs(v)) + pinch * (1 - np.abs(v)) ** 4 * u[:, None] ** 3; notch = ruf * .35 * np.sin(v * fr * 1.7 * pi + ph * 3) * u[:, None] ** 4
    X = C * np.sin(s / C); Y = (R_[:, None] - C) + C * np.cos(s / C); nrm = (-np.cos(t)[:, None], np.sin(t)[:, None]); Y = Y + off * nrm[0] + notch * np.sin(t)[:, None]; ZZ = Z[:, None] + off * nrm[1] + notch * np.cos(t)[:, None]; return np.stack([X, Y, ZZ], -1), u[:, None], v[None, :]
def tint(u, v, base, mid, top, edge=None, j=0.):   # colour along a petal, and its rim
    b, m, t = A_(*base), A_(*mid), A_(*top); u = u[..., None]; c = np.where(u < .45, b + (m - b) * (u / .45), m + (t - m) * ((u - .45) / .55)); c = np.broadcast_to(c, (u.shape[0], v.shape[1], 3))
    if edge is not None: e = np.clip(np.maximum(np.abs(v)[..., None] ** 5, u ** 9), 0, 1) * .75; c = c * (1 - e) + A_(*edge) * e
    return c * (1 + j)
RZ = lambda a: R(a, "Z")
def leaf(B, r, mt, L=6, W=1.5, th=(.9, 1.3, 1.6, 1.9), c0=(.045, .115, .035), c1=(.10, .20, .06), m="green", shape=(.10, .75, 1., .8, .42, .06), fold=.28, ruf=.10):
    P, u, v = petal(r, L, W, th, shape, rc=99, cup=fold, ruf=ruf, fr=2, tip=1., nu=15, nv=9, r0=0.); q = (1 - np.abs(v)) ** 6; B.grid(m, P, tint(u, v, c0, c1, c1, j=r.uniform(-.15, .15)) * (1 + .5 * q[..., None]), mt)
def sepals(B, r, n=5, L=1.9, W=.42, z=-.35, th=(1.5, 1.2, 1.6, 2.1)):
    for i in range(n): P, u, v = petal(r, L, W, th, (.9, 1, .6, .1), tip=1., z0=z, nu=8, nv=5); B.grid("green", P, tint(u, v, (.05, .12, .035), (.07, .16, .045), (.10, .19, .06)), RZ(i * 2 * pi / n + r.uniform(-.2, .2)))
    B.ball("green", (0, 0, z - .05), .52, (.055, .13, .04), 12, sc=(1, 1, .75))
def many(B, r, n, f, m="petal"):        # petals on a golden spiral, the young ones inside
    for i in range(n): t = i / (n - 1); P, u, v, C = f(t, i); B.grid(m, P, C, RZ(i * GA + r.uniform(-.12, .12)) @ R(r.uniform(-.05, .05), "X"))
iv = lambda t, a, b: [mix(x, y, t) for x, y in zip(a, b)]
def rose(B, r, pal=None):
    b, m, t_, e = pal or ((.66, .33, .12), (.84, .38, .27), (.89, .52, .40), (.93, .66, .54))
    def f(t, i):
        q = t ** 1.25; P, u, v = petal(r, mix(2.5, 4.4, t), mix(.95, 2.5, t ** .8), iv(q, (.30, .02, -.20, -.02, .25), (1.55, 1.05, .55, .85, 2.0)), (.45, .85, 1., 1.), cup=mix(0, .06, t), ruf=mix(.04, .20, t), fr=1.5, r0=mix(.10, .42, t), z0=mix(.35, -.05, t)); return P, u, v, tint(u, v, b, m, t_, e, r.uniform(-.07, .05)) * mix(.90, 1.02, t)
    many(B, r, 34, f); sepals(B, r, L=2.3)
def peony(B, r):
    b, m, t_, e = (.58, .10, .17), (.80, .26, .33), (.88, .46, .48), (.93, .66, .64)
    def g(t, i): q = t ** 1.1; P, u, v = petal(r, mix(2.9, 4.7, t), mix(1.0, 2.0, t), iv(q, (.5, .15, -.25, .1, .5), (1.5, 1.05, .45, .35, .8)), (.35, .7, 1., 1.), rc=iv(q, (.9, 1.1, 1.2, 1.5), (1.6, 2.2, 3.0, 3.6)), cup=.05, ruf=mix(.30, .22, t), fr=2.6, r0=mix(.1, .5, t), z0=mix(.3, -.05, t)); return P, u, v, tint(u, v, b, m, t_, e, r.uniform(-.10, .08))
    many(B, r, 44, g)
    def o(t, i): P, u, v = petal(r, 5.3, 2.9, iv(t, (1.6, 1.2, .55, .30, .35), (1.7, 1.55, 1.0, .75, 1.0)), (.4, .85, 1., 1.), rc=3.4, cup=.04, ruf=.16, fr=1.4, r0=.5, z0=-.15, nu=15, nv=15); return P, u, v, tint(u, v, (.66, .20, .25), (.84, .36, .40), (.90, .54, .54), e, r.uniform(-.05, .05))
    many(B, r, 11, o); sepals(B, r, L=2.0, W=.7, z=-.5)
def tulip(B, r):
    for i in range(6): k = i % 2; P, u, v = petal(r, 6.3 - .2 * k, 2.35, (1.45, .62, .06, -.10, -.02 + .12 * k), (.55, 1., 1.02, .82, .50), cup=.0, ruf=.05, fr=1, r0=.15 + .10 * k, tip=.22, nu=20, nv=15, pinch=-.10); B.grid("petal", P, tint(u, v, (.78, .50, .10), (.90, .44, .13), (.90, .34, .12), (.95, .62, .22), r.uniform(-.05, .05)), RZ(i * pi / 3 + r.uniform(-.06, .06)))
    for i in range(6): a = i * pi / 3; B.tube("core", [(0, 0, .2), (.5 * cos(a), .5 * sin(a), 2.0)], .07, (.10, .07, .03), 6)
    B.ball("green", (0, 0, -.02), .42, (.10, .19, .06), 12)
def anemone(B, r):
    for i in range(9): k = i % 2; P, u, v = petal(r, 4.0 - .25 * (i > 4), 1.75, (1.25, 1.18 - .12 * k, .98, 1.08, 1.35), (.30, .78, 1., .95), rc=3.6, cup=.07, ruf=.13, fr=1.5, r0=.3, tip=.15, z0=-.08 * k, nu=15, nv=13); w = np.clip((u - .12) / .16, 0, 1)[..., None]; C = tint(u, v, (.62, .022, .020), (.72, .026, .022), (.78, .050, .034), (.86, .10, .07), r.uniform(-.08, .05)); B.grid("petal", P, (A_(.86, .80, .74) * (1 - w) + C * w), RZ(i * 2 * pi / 9 * 1 + (i % 2) * .15 + r.uniform(-.05, .05)))
    B.ball("core", (0, 0, .30), .62, (.018, .014, .022), 18, sc=(1, 1, .8))
    for i in range(90): a = i * GA; q = math.sqrt((i + .5) / 90); B.ball("core", (.58 * q * cos(a), .58 * q * sin(a), .30 + .50 * math.sqrt(max(0, 1 - q * q * .9))), .055, (.035, .028, .05), 5)
    for i in range(64): a = i * GA; L_ = r.uniform(.95, 1.45); z = r.uniform(.25, .55); p = (L_ * cos(a), L_ * sin(a), z + .22); B.tube("core", [(.5 * cos(a), .5 * sin(a), .2), (.8 * L_ * cos(a), .8 * L_ * sin(a), z + .15), p], .022, (.03, .02, .04), 5); B.ball("core", p, .085, (.022, .018, .035), 6, sc=(1, 1, .7))
    for i in range(7): leaf(B, r, RZ(i * .9) @ Tr(0, 0, -2.4), 2.6, .5, (1.0, 1.3, 1.5, 1.7), ruf=.2)
def daisy(B, r, mt, s=1.):
    n = 17
    for i in range(n): P, u, v = petal(r, 1.25 * r.uniform(.92, 1.05), .27, (1.45, 1.5, 1.65, 1.9), (.5, .95, 1., .9), rc=9, cup=-.10, r0=.42, tip=.25, z0=.05, nu=7, nv=5); B.grid("petal", P * s, tint(u, v, (.72, .72, .58), (.86, .85, .78), (.90, .89, .84), j=r.uniform(-.06, .03)), mt @ RZ(i * 2 * pi / n + r.uniform(-.05, .05)))
    B.ball("core", (0, 0, .1 * s), .52 * s, (.72, .40, .030), 12, mt, (1, 1, .72))
    for i in range(46): a = i * GA; q = math.sqrt((i + .5) / 46); B.ball("core", (.5 * q * cos(a) * s, .5 * q * sin(a) * s, (.1 + .37 * math.sqrt(max(0, 1 - .95 * q * q))) * s), .058 * s, (.86, .50, .045) if i % 3 else (.72, .36, .03), 5, mt)
    B.ball("green", (0, 0, -.12 * s), .42 * s, (.09, .17, .05), 8, mt, (1, 1, .6))
def chamomile(B, r):
    for i in range(7):
        a = i * 2.399 + r.uniform(-.2, .2); q = 2.9 * math.sqrt((i + .25) / 7); h = -.9 * (q / 2.9) ** 2 + r.uniform(-.5, .4); p = A_(q * cos(a), q * sin(a), h); ti = q / 2.9 * .62; d = A_(sin(ti) * cos(a), sin(ti) * sin(a), cos(ti)); mt = place(p, d); daisy(B, r, mt, r.uniform(.88, 1.08)); B.tube("stemm", [(0, 0, -7.5 + i * .35), tuple(p * .45 + A_(0, 0, -4)), tuple(p - d * 1.4), tuple(p - d * .2)], .075, (.11, .20, .06), 6)
    for i in range(12): a = i * 2.1; leaf(B, r, RZ(a) @ Tr(0, 0, -3.2 - i * .36), 2.4, .13, (.7, 1., 1.2, 1.4), ruf=.3, c1=(.13, .24, .08))
def spire(B, r):
    n = 34; L = 17.
    for i in range(n):
        t = i / (n - 1); z = -L * .62 + L * t ** .92; s = (1 - .62 * t ** 1.5); a = i * GA; rr = .25 + 1.15 * s; ti = mix(1.35, .75, t); d = A_(sin(ti) * cos(a), sin(ti) * sin(a), cos(ti)); p = A_(cos(a) * rr, sin(a) * rr, z + .35); mt = place(p, d)
        B.tube("stemm", [(0, 0, z - .2), tuple(p - d * .25)], .05, (.12, .18, .09), 5)
        if t > .86: B.ball("petal", p, .36 * s + .14, (.20, .22, .42) if i % 2 else (.24, .32, .34), 8, sc=(.8, .8, 1.1)); continue
        k = r.uniform(0, 1); c = A_(*mix(A_(.13, .18, .62), A_(.24, .20, .64), k))
        for w in range(2):
            for q in range(5): P, u, v = petal(r, (1.55 - .25 * w) * (.55 + .5 * s), .68 * (.55 + .5 * s), (.9 - .2 * w, 1.15 - .2 * w, 1.3, 1.45), (.4, .95, 1., .8), rc=1.6, cup=.10, ruf=.09, fr=1.3, r0=.12, tip=.5, z0=.1 * w, nu=8, nv=7); B.grid("petal", P, tint(u, v, c * .75, c, c * 1.15 + .03, c * 1.3 + .08, r.uniform(-.12, .12)), mt @ RZ(q * 2 * pi / 5 + w * .6))
        for q in range(4): B.ball("core", (.16 * cos(q * 1.6), .16 * sin(q * 1.6), .42), .13, (.86, .84, .80), 6, mt)
    B.tube("stemm", [(0, 0, -L * .62 - 2), (0, 0, L * .38)], [.20, .06], (.12, .20, .08), 8)
def eucal(B, r):
    L = 21.; n = 15; b = r.uniform(0, 6.3); cv = lambda t: A_(1.6 * t * t * cos(b), 1.6 * t * t * sin(b), -L * .66 + L * t)
    B.tube("stemm", [cv(t) for t in np.linspace(-.1, 1, 20)], np.linspace(.17, .05, 20), (.26, .17, .11), 8)
    for i in range(n):
        t = .06 + .94 * i / (n - 1); s = mix(1.55, .55, t ** 1.4)
        for q in (0, 1): a = i * 1.35 + q * pi + r.uniform(-.25, .25); w = r.uniform(0, 1); c = A_(.155, .245, .195) * (1 - w) + A_(.235, .335, .275) * w; P, u, v = petal(r, 2 * s, 1.0 * s, (mix(1.1, .5, t),) * 2 + (mix(1.35, .7, t), mix(1.5, .8, t)), (.35, .95, 1.05, .9), rc=99, cup=.10, ruf=.07, fr=1, tip=.1, r0=.28, nu=10, nv=9); B.grid("glauc", P, tint(u, v, c * .9, c, c * 1.08, c * 1.15 + A_(.05, .0, .0), r.uniform(-.1, .1)), Tr(*cv(t)) @ RZ(a))
FL = dict(rose=rose, peony=peony, tulip=tulip, anemone=anemone, chamo=chamomile, delph=spire, euca=eucal); HEAD = dict(rose=(-.6, .20), peony=(-.7, .22), tulip=(-.3, .24), anemone=(-.3, .17), chamo=(-7.3, .12), delph=(-12, .2), euca=(-15.5, .17)); DROP = dict(rose=0, peony=0, tulip=0, anemone=0, chamo=0, delph=6.2, euca=7.5)
def flower(k, seed, mt, c, foot, leaves=True):   # a whole stem: the head in mt, through c where all the stems meet, down to its foot
    r = np.random.default_rng(seed); B = Buf(); FL[k](B, r); O = B.build(mt); S_ = Buf(); z, w = HEAD[k]; p0 = np.array(mt @ Vector((0, 0, z))); d = np.array(mt.to_3x3() @ Vector((0, 0, -1))); d /= np.linalg.norm(d); c, f = A_(*c), A_(*foot); n = np.linalg.norm(p0 - c); e = (c - f) / np.linalg.norm(c - f); q = np.linspace(0, 1, 22)[:, None]; C = np.vstack([(1 - q) ** 3 * p0 + 3 * q * (1 - q) ** 2 * (p0 + d * n * .33) + 3 * q * q * (1 - q) * (c + e * n * .33) + q ** 3 * c, c + (f - c) * np.linspace(.15, 1, 8)[:, None]]); col = A_(.26, .17, .11) if k == "euca" else A_(.085, .175, .050); S_.tube("stemm", C, w, col, 10)
    if leaves and k in ("rose", "peony", "tulip"):
        for t in {"tulip": (.6,)}.get(k, (.22, .48)):
            j = int(t * 21); g = place(C[j], C[j - 1] - C[j]); a = r.uniform(0, 6.3)
            if k == "tulip": leaf(S_, r, g @ RZ(a), 11, 1.4, (.15, .2, .45, .9), (.10, .19, .09), (.16, .27, .14), "glauc", (.20, .78, .88, .5, .05), .35)
            elif k == "rose": [leaf(S_, r, g @ RZ(a) @ R(.95, "X").inverted() @ Tr(0, 0, 1.3 + 1.7 * (h == 0)) @ R(h * .95, "Y"), 3.3, 1.1, (.1, .2, .4, .6)) for h in (-1, 0, 1)]
            else: [leaf(S_, r, g @ RZ(a + h * .55), 6.4, 1.15, (.8, 1.1, 1.3, 1.6), (.035, .10, .03), (.07, .17, .05)) for h in (-1, 0, 1)]
    return O + S_.build()
# --- thirteen places in a bouquet, from the back to the front: where a head sits. All the stems cross at TIE and stand on their feet, as a tied bouquet does
TIE = 10.5; SLOT = [(-7.4, 5, 28.2), (7.8, 5, 27.8), (-2.4, 6, 31.5), (3.6, 5.5, 30.8), (-10.6, 1.5, 22.8), (10.8, 1.5, 22.4), (-5.2, .5, 26), (5.9, .5, 25.6), (.3, .5, 27.6), (-7.5, -4, 20.2), (7.9, -4, 20), (-2.6, -5.2, 22.2), (3.1, -5.4, 21.6)]
FACE = dict(rose=.95, peony=.95, tulip=.42, anemone=1.05, chamo=.62, delph=.10, euca=.10); UP = dict(rose=0, peony=-.3, tulip=-.6, anemone=.3, chamo=.5, delph=3.2, euca=4.6)
def stem(k, i, seed=None):
    x, y, z = SLOT[i]; t = Vector((x * .050, y * .05, 1)); tall = k in ("delph", "euca"); t = Vector((x * (.045 if tall else .05), y * .05 - FACE[k], 1)); s = 1.08 if tall else 1; z += {"euca": 6.5, "delph": 5.5, "chamo": 2.2}.get(k, 0) * (i in (4, 5, 9, 10)) + {"euca": 4.5, "delph": 3}.get(k, 0) * (i in (11, 12)); return flower(k, seed if seed is not None else i * 7 + list(FL).index(k), place((x * s, y * s, z + UP[k]), t, (1, 0, 0)) @ RZ(i * 1.7), (x * .09, y * .12, TIE), (-x * .24, -y * .30 - .3, .25))
