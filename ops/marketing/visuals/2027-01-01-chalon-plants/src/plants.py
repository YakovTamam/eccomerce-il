# Eight house plants, our own models. Metres. Every plant stands at the origin, its soil at z = 0.
from stage import *
R = np.random.default_rng
def smooth(x, a, b): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def grid(n, m, off=0): i = np.arange((n - 1) * (m - 1)); a = i // (m - 1) * m + i % (m - 1); return np.stack([a, a + 1, a + m + 1, a + m], 1) + off
class Bag:                                   # many leaves, one mesh
    def __init__(s): s.V, s.F, s.C, s.n = [], [], [], 0
    def add(s, V, F, C): s.V.append(V); s.F.append(F + s.n); s.C.append(np.broadcast_to(C, V.shape)); s.n += len(V)
    def out(s, S, name, mat): return mesh(S, name, np.concatenate(s.V), np.concatenate(s.F), mat, np.concatenate(s.C))
def leafmat(name, rough=.42, trans=.30, coat=0., bump=0.):
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; b = t.nodes["Principled BSDF"]; a = t.nodes.new("ShaderNodeAttribute"); a.attribute_name = "col"; t.links.new(a.outputs["Color"], b.inputs["Base Color"]); b.inputs["Roughness"].default_value = rough; b.inputs["Specular IOR Level"].default_value = .42; b.inputs["Coat Weight"].default_value = coat; b.inputs["Coat Roughness"].default_value = .18
    if trans:
        tr = t.nodes.new("ShaderNodeBsdfTranslucent"); hs = t.nodes.new("ShaderNodeHueSaturation"); hs.inputs["Hue"].default_value = .475; hs.inputs["Saturation"].default_value = 1.15; hs.inputs["Value"].default_value = 2.3; t.links.new(a.outputs["Color"], hs.inputs["Color"]); t.links.new(hs.outputs[0], tr.inputs["Color"]); mx = t.nodes.new("ShaderNodeMixShader"); mx.inputs[0].default_value = trans; t.links.new(b.outputs[0], mx.inputs[1]); t.links.new(tr.outputs[0], mx.inputs[2]); t.links.new(mx.outputs[0], t.nodes["Material Output"].inputs["Surface"])
    return m
def unit(v): v = np.asarray(v, float); return v / np.linalg.norm(v, axis=-1, keepdims=True)
def frame(d, up=(0, 0, 1), roll=0):          # y along the leaf, z its face
    y = unit(d); x = np.cross(y, up); x = unit(x) if np.linalg.norm(x) > 1e-3 else np.array([1., 0, 0]); z = np.cross(x, y); c, s = math.cos(roll), math.sin(roll); return np.stack([x * c + z * s, y, z * c - x * s])
def bend(y, L, k):                           # an arc of length y that curls down by k (radians) over L
    if abs(k) < 1e-4: return y, 0 * y
    r = L / k; return r * np.sin(y / r), -r * (1 - np.cos(y / r))
def blade(B, at, d, L, W, prof, col, rim=None, k=.6, fold=.18, wave=.0, roll=0, n=26, m=13, twist=0., veins=0, vein=(1.35, 1.25, 1.1), seed=0, paint=None, up=(0, 0, 1)):
    u = np.linspace(0, 1, n); v = np.linspace(-1, 1, m); U, Q = np.meshgrid(u, v, indexing="ij"); w = prof(U) * W; X = Q * w; r = R(seed); ph = r.uniform(0, 6)
    Zl = fold * np.abs(Q) ** 1.4 * w + wave * W * np.sin(U * 11 + ph + 1.3 * np.sign(Q)) * np.abs(Q) ** 2 - .010 * L * np.exp(-(Q * 9) ** 2)
    if veins: Zl = Zl + .012 * W * np.cos((U * veins - np.abs(Q) * .9) * 2 * np.pi) * smooth(np.abs(Q), .05, .3)
    if twist: a = twist * U; X, Zl = X * np.cos(a) - Zl * np.sin(a), X * np.sin(a) + Zl * np.cos(a)
    y, z = bend(U * L, L, k); ang = U * k; P = np.stack([X, y + Zl * np.sin(ang), z + Zl * np.cos(ang)], -1).reshape(-1, 3)
    c = np.asarray(col, float) * np.ones((n, m, 1)); c = c * (1 + .16 * (r.random() - .5)) * (1 - .10 * U[..., None] + .05)
    if rim is not None: e = smooth(np.abs(Q), .80, .97)[..., None]; c = c * (1 - e) + np.asarray(rim) * e
    mid = np.exp(-(Q * 11) ** 2)[..., None]; c = c * (1 + mid * (np.asarray(vein) - 1))
    if veins: lv = np.clip(np.cos((U * veins - np.abs(Q) * .9) * 2 * np.pi), 0, 1) ** 10; c = c * (1 + .28 * lv[..., None])
    if paint is not None: c = paint(c, U, Q, r)
    B.add(P @ frame(d, up, roll) + np.asarray(at), grid(n, m), c.reshape(-1, 3))
def tube(B, P, rad, col, k=8):
    P = np.asarray(P, float); T = np.gradient(P, axis=0); T = unit(T); n = len(P); rad = np.broadcast_to(rad, n); ref = np.array([.3, .9, .1]); A = unit(np.cross(T, ref)); Bn = np.cross(T, A); a = np.linspace(0, 2 * np.pi, k + 1); V = P[:, None] + rad[:, None, None] * (np.cos(a)[None, :, None] * A[:, None] + np.sin(a)[None, :, None] * Bn[:, None]); B.add(V.reshape(-1, 3), grid(n, k + 1), np.asarray(col, float)); return T
def curve(a, b, c, n=16, d=None):
    t = np.linspace(0, 1, n)[:, None]; a, b, c = map(np.asarray, (a, b, c)); return (1 - t) ** 2 * a + 2 * t * (1 - t) * b + t * t * c
GOLD = 2.39996
def monstera_leaf(B, at, d, L, seed, col, k=.5, roll=0):
    r = R(seed); N = 5; W = .56 * L
    for side in (-1, 1):
        for i in range(N):
            n, m = 9, 22; t = np.linspace(-.5, .5, n); q = np.linspace(0, 1, m); T, Q = np.meshgrid(t, q, indexing="ij"); cut = .0 if i in (0,) else 1.; g = (.20 + .22 * r.random()) * smooth(Q, .26 + .16 * r.random(), .55) * cut
            s = (i + .5 + T * (1 - g)) / N; out = np.clip(1 - np.abs((s - .30) / .74) ** 2.1, .10, 1) ** .62 * (1 - .16 * (2 * T) ** 4 * smooth(Q, .5, 1)); x = side * Q * W * out; sweep = (-.42 + .80 * s) * Q ** 1.35 * L * .50; y = s * L * .90 + sweep - .02 * L + .10 * L * Q ** 3 * (T + .2) + (.16 * L * smooth(T, -.1, .5) * (1 - Q) ** 2 if i == N - 1 else 0)
            z = .10 * np.abs(x) - .018 * L * np.exp(-(Q * 8) ** 2) + .016 * L * np.cos(T * 2 * np.pi) * smooth(Q, .05, .35) - .22 * Q ** 2 * W * (.6 + .4 * r.random()); yy, zz = bend(np.clip(y, -1, 9), L, k); ang = y / L * k; P = np.stack([x, yy + z * np.sin(ang), zz + z * np.cos(ang)], -1).reshape(-1, 3)
            c = np.asarray(col) * (1 + .5 * np.exp(-(Q * 14) ** 2) + .30 * np.exp(-(T * 15) ** 2) * (1 - Q * .7))[..., None]; F = grid(n, m); F = F if side > 0 else F[:, ::-1]; B.add(P @ frame(d, roll=roll) + np.asarray(at), F, c.reshape(-1, 3))
def monstera(S):
    B = Bag(); r = R(4); N = 12
    for i in range(N):
        a = i * GOLD + .4; f = i / (N - 1); h = .34 + .62 * (1 - f) ** .8 + .05 * r.random(); out = .10 + .30 * f ** .8 + .05 * r.random(); e = np.array([math.cos(a) * out, math.sin(a) * out, h]); b = np.array([math.cos(a) * .035, math.sin(a) * .035, 0]); g = np.array([.05 + .03 * f, .17, .035]) * (.85 + .5 * r.random()); tube(B, curve(b, (b + e) / 2 + [0, 0, .16 + .05 * f], e), np.linspace(.0095, .0055, 16), (.10, .24, .05)); d = np.array([math.cos(a), math.sin(a), -.30 - .75 * r.random()]); monstera_leaf(B, e, d, (.235 + .07 * r.random() + .04 * (1 - f)), 100 + i, g * .72, .4, r.uniform(-.25, .25))
    return B.out(S, "monstera", leafmat("monstera", .34, .22, .25)), 1.0
def sansevieria(S):
    B = Bag(); r = R(8)
    def paint(c, U, Q, q): ph = q.uniform(0, 9); b = np.sin(U * 62 + ph + 2.2 * np.sin(Q * 3 + U * 17) + 1.2 * np.sin(Q * 7 + ph)); b = smooth(b, -.2, .5)[..., None]; e = smooth(np.abs(Q), .76, .84)[..., None]; c = np.array([.045, .13, .055]) * (1 - b) + np.array([.17, .29, .17]) * b; return c * (1 - e) + np.array([.62, .60, .18]) * e
    for i in range(17):
        f = i / 16; a = i * GOLD; o = .02 + .085 * f ** .7; L = (.74 - .36 * f) * r.uniform(.88, 1.1); d = np.array([math.cos(a) * (.10 + .26 * f), math.sin(a) * (.10 + .26 * f), 1]); blade(B, (math.cos(a) * o, math.sin(a) * o, -.01), d, L, .034, lambda u: (.72 + .5 * np.sin(np.pi * np.clip(u * .9 + .08, 0, 1))) * (1 - smooth(u, .72, 1.0) ** 1.6 * .985) * .9, (.1, .2, .1), k=r.uniform(-.12, .16), fold=.55, wave=.05, twist=r.uniform(-.8, .8), n=90, m=15, seed=i, paint=paint, vein=(1, 1, 1), up=(math.cos(a + 1.57), math.sin(a + 1.57), 0))
    return B.out(S, "sans", leafmat("sans", .36, .05, .15)), .75
def ficus(S):
    B = Bag(); r = R(12); H = 1.12; t = np.linspace(0, 1, 30); P = np.stack([.05 * np.sin(t * 3.2), .03 * np.sin(t * 4 + 1) - .025, t * H], 1); tube(B, P, .017 - .008 * t, (.17, .115, .07), 12); prof = lambda u: np.clip(np.sin(np.pi * u ** 1.05), 0, 1) ** .45 * (.50 + .62 * smooth(u, .20, .80)) * (1 - .12 * np.exp(-((u - .40) / .13) ** 2)); N = 32
    for i in range(N):
        f = i / (N - 1); j = .30 + .70 * f; p = np.array([np.interp(j, t, P[:, q]) for q in range(3)]); a = i * GOLD; up = .75 + .9 * f ** 1.5 + r.uniform(-.25, .25); d = np.array([math.cos(a), math.sin(a), up]); L = (.30 + .07 * r.random()) * (1 - .45 * f ** 4); e = p + unit(d) * .045; tube(B, curve(p, (p + e) / 2 + [0, 0, .004], e, 5), .004, (.22, .30, .09), 6); blade(B, e, d, L, (.105 * L / .30) * r.uniform(.92, 1.1), prof, np.array([.055, .165, .035]) * (1 + .5 * f ** 3), k=r.uniform(1.1, 1.9) * (1 - .55 * f), fold=.16, wave=.09, roll=r.uniform(-.3, .3), n=40, m=17, veins=7, vein=(2.6, 2.0, 2.2), seed=50 + i)
    return B.out(S, "ficus", leafmat("ficus", .36, .22, .2)), 1.42
HEART = lambda u: np.clip(np.sin(np.pi * np.clip(u, 0, 1) ** .55), 0, 1) ** .8
def pothos(S):
    B = Bag(); r = R(21)
    def paint(c, U, Q, q): w = np.sin(U * 9 + Q * 5 + q.uniform(0, 9)) + np.sin(U * 15 - Q * 9 + q.uniform(0, 9)) + .5 * np.sin(Q * 21 + U * 4); e = smooth(w, 1.0, 1.5)[..., None]; return c * (1 - e) + np.array([.55, .60, .20]) * e
    for s in range(15):
        a = s * GOLD; f = s / 14; L = .28 + .28 * r.random(); rx = np.array([math.cos(a), math.sin(a), 0]); hang = s % 3 != 2; n = 30; t = np.linspace(0, 1, n)[:, None]
        if hang: P = rx * (.02 + .175 * smooth(t, 0, .45)) + np.array([0, 0, 1]) * (.13 * np.sin(np.clip(t, 0, .45) / .45 * 2.5) - np.clip(t - .36, 0, 1) * L * 1.15)
        else: P = rx * (.03 + .10 * t) + np.array([0, 0, 1]) * t * (.15 + .09 * r.random())
        P = P + np.cross(rx, [0, 0, 1]) * .03 * np.sin(t * 5 + s); tube(B, P, .0028, (.20, .30, .08), 6); M = 8 if hang else 5
        for j in range(M):
            q = (j + .7) / M; p = np.array([np.interp(q, t[:, 0], P[:, c]) for c in range(3)]); sd = 1 if j % 2 else -1; o = rx * .8 + np.cross(rx, [0, 0, 1]) * sd * .8 + [0, 0, .55 if not hang or q < .4 else .25]; e = p + unit(o) * .035; tube(B, curve(p, (p + e) / 2 + [0, 0, .008], e, 6), .0017, (.24, .36, .09), 5); l = r.uniform(.072, .112); blade(B, e - unit(o) * l * .05, o + [0, 0, -.5], l, l * .41, HEART, np.array([.10, .27, .045]) * r.uniform(.8, 1.2), k=.7, fold=.18, wave=.05, roll=r.uniform(-.4, .4), n=18, m=11, seed=300 + s * 20 + j, paint=paint)
    return B.out(S, "pothos", leafmat("pothos", .34, .28, .2)), .30
def zz(S):
    B = Bag(); r = R(31); prof = lambda u: np.clip(np.sin(np.pi * u ** .8), 0, 1) ** .7
    for s in range(13):
        a = s * GOLD; f = s / 12; H = (.74 - .22 * f) * r.uniform(.88, 1.05); o = .05 + .30 * f; rx = np.array([math.cos(a), math.sin(a), 0]); P = curve(rx * .035, rx * (.03 + .3 * o) + [0, 0, H * .62], rx * o + [0, 0, H], 40); tube(B, P, np.linspace(.0115, .0035, 40), (.13, .25, .07), 9); T = unit(np.gradient(P, axis=0)); N = 12
        for j in range(N):
            q = .24 + .76 * j / (N - 1); i = int(q * 39); side = np.cross(T[i], rx); side = unit(side) if np.linalg.norm(side) > .01 else np.array([0., 1, 0])
            for sd in (-1, 1): d = side * sd + T[i] * (.55 + .9 * q ** 3) + rx * .15; l = r.uniform(.078, .095) * (1 - .35 * q ** 5); blade(B, P[i], d, l, l * .255, prof, np.array([.035, .135, .028]) * r.uniform(.85, 1.35), k=.35, fold=.3, roll=r.uniform(-.2, .2), n=14, m=9, seed=900 + s * 40 + j, up=tuple(unit(rx * -.3 + np.array([0, 0, 1]))))
    return B.out(S, "zz", leafmat("zz", .20, .10, .5)), .74
def lily(S):
    B = Bag(); r = R(41); prof = lambda u: np.clip(np.sin(np.pi * u ** .85), 0, 1) ** .85
    for s in range(34):
        a = s * GOLD; f = s / 33; h = .13 + .24 * (1 - f) + .04 * r.random(); o = .04 + .17 * f; rx = np.array([math.cos(a), math.sin(a), 0]); e = rx * o + [0, 0, h]; tube(B, curve(rx * .02, rx * o * .4 + [0, 0, h * .8], e, 12), np.linspace(.0045, .0028, 12), (.10, .25, .05), 7); blade(B, e, rx + [0, 0, 1.15 - 1.0 * f], r.uniform(.19, .25), .040, prof, np.array([.040, .155, .030]) * r.uniform(.85, 1.25), k=r.uniform(.9, 1.5), fold=.28, wave=.07, n=28, m=11, veins=9, seed=1300 + s, roll=r.uniform(-.25, .25))
    W = Bag()
    for s in range(5):
        a = s * 1.35 + .5; rx = np.array([math.cos(a), math.sin(a), 0]); e = rx * (.06 + .035 * s % .11) + [0, 0, .50 + .045 * (s * 2 % 3)]; tube(B, curve(rx * .02, rx * .04 + [0, 0, .3], e, 16), .0030, (.16, .33, .09), 7); blade(W, e - [0, 0, .004], rx * .55 + [0, 0, 1], .115, .036, prof, (.86, .87, .80), k=-.25, fold=.55, n=24, m=13, vein=(.94, 1, .88), seed=s, up=tuple(-rx)); q = np.linspace(0, 1, 12)[:, None]; tube(W, e + rx * .010 + q * (unit(rx * .25 + np.array([0, 0, 1])) * .05), .0055 * np.sqrt(np.clip(1 - (2 * q[:, 0] - 1) ** 6, .01, 1)), (.80, .76, .45), 10)
    w = W.out(S, "flower", leafmat("flower", .5, .30)); return B.out(S, "lily", leafmat("lily", .30, .24, .25)), .60
def cactus(S):
    B = Bag(); D = Bag(); r = R(51)
    for x, y, H, w in ((0, .015, .92, .058), (.095, -.03, .60, .048), (-.085, -.045, .41, .043), (.03, .10, .30, .038)):
        n, k, ribs = 150, 121, 8; t = np.linspace(0, 1, n); a = np.linspace(0, 2 * np.pi, k); T, A = np.meshgrid(t, a, indexing="ij"); cap = np.sqrt(np.clip(1 - np.clip((T * H - (H - w)) / w, 0, 1) ** 2, 0, 1)); rib = np.abs(np.cos(A * ribs / 2)) ** .8; rad = w * cap * (.66 + .34 * rib) * (1 + .035 * np.sin(T * 9 + x * 50)); lean = np.array([x * .18, y * .1]); V = np.stack([x + lean[0] * T + rad * np.cos(A), y + lean[1] * T + rad * np.sin(A), T * H - .01], -1); c = np.array([.075, .20, .095]) * (.62 + .62 * rib[..., None] ** 3) * (1 - .22 * (1 - T[..., None]) ** 3); B.add(V.reshape(-1, 3), grid(n, k), c.reshape(-1, 3))
        for q in range(ribs):
            an = q * 2 * np.pi / ribs
            for h in np.arange(.02, H - .004, .0215):
                cp = math.sqrt(max(0, 1 - max(0, (h - (H - w)) / w) ** 2)); f = h / H; ra = w * cp * (1 + .035 * math.sin(f * 9 + x * 50)); p = np.array([x + lean[0] * f + ra * math.cos(an), y + lean[1] * f + ra * math.sin(an), h - .01]); nr = unit([math.cos(an) * max(cp, .05), math.sin(an) * max(cp, .05), 1 - cp]); uu = np.linspace(-1, 1, 5); tube(D, p + nr * uu[:, None] * .0028, .0034 * np.sqrt(np.clip(1 - uu ** 2, .02, 1)), (.72, .66, .52), 6)
                for z in range(6): dv = unit(nr + .95 * unit(r.normal(size=3))); tube(D, np.stack([p, p + dv * r.uniform(.011, .021)]), np.array([.00055, .00015]), (.78, .70, .52), 4)
    D.out(S, "spines", leafmat("spines", .6, 0)); return B.out(S, "cactus", leafmat("cactus", .55, 0)), .92
def olive(S):
    B = Bag(); r = R(61); bark = (.25, .215, .17); H = .70; t = np.linspace(0, 1, 26); P = np.stack([.035 * np.sin(t * 5), .025 * np.sin(t * 4 + 2) - .02, t * H], 1); tube(B, P, .0165 - .005 * t, bark, 12); top = P[-1]; prof = lambda u: np.clip(np.sin(np.pi * u), 0, 1) ** .75
    for s in range(34):
        a = s * GOLD; f = (s + .5) / 34; el = math.asin(1 - 1.55 * f); dv = np.array([math.cos(a) * math.cos(el), math.sin(a) * math.cos(el), math.sin(el)]); base = P[int(25 * (1 - .22 * f))]; e = top + [0, 0, .20] + dv * np.array([.31, .31, .30]) * r.uniform(.82, 1.08); C = curve(base, (base + e) / 2 + [0, 0, .07], e + [0, 0, -.02], 26); tube(B, C, np.linspace(.0055, .0012, 26), bark, 6); T = unit(np.gradient(C, axis=0)); tw = [(C, T, .28, 17)]
        for z in range(3): i = int(r.uniform(9, 22)); g = unit(T[i] + .9 * unit(r.normal(size=3)) + [0, 0, .1]); q = C[i] + g * np.linspace(0, .13, 12)[:, None] + np.array([0, 0, -.02]) * np.linspace(0, 1, 12)[:, None] ** 2; tube(B, q, np.linspace(.002, .0009, 12), bark, 5); tw.append((q, unit(np.gradient(q, axis=0)), .15, 9))
        for C2, T2, st, M in tw:
            for j in range(M):
                i = int((st + (1 - st) * j / (M - 1)) * (len(C2) - 1)); sd = unit(np.cross(T2[i], unit(r.normal(size=3))))
                for g in (-1, 1): blade(B, C2[i], sd * g + T2[i] * .75, r.uniform(.042, .060), .0068, prof, np.array([.135, .20, .115]) * r.uniform(.75, 1.3), k=r.uniform(-.2, .4), fold=.3, n=7, m=5, seed=int(r.integers(1e9)), roll=r.uniform(-.6, .6))
    return B.out(S, "olive", leafmat("olive", .45, .15)), 1.25
PLANTS = dict(monstera=(monstera, .165, .30), sans=(sansevieria, .135, .23), ficus=(ficus, .165, .30), pothos=(pothos, .135, .21), zz=(zz, .15, .26), lily=(lily, .14, .23), cactus=(cactus, .155, .22), olive=(olive, .165, .30))   # builder, pot radius, pot height
def pot(S, r, h, mat):
    f = [(0, .0), (r * .80, 0), (r * .83, .004), (r * .84, .012)] + [(r * (.84 + .16 * math.sin(u * 1.45)), .012 + u * (h - .020)) for u in np.linspace(.05, 1, 20)] + [(r * 1.002, h - .003), (r * .99, h), (r * .965, h), (r * .953, h - .004), (r * .945, h - .012), (r * .93, h - .05)]
    f = np.array(f); k = 97; a = np.linspace(0, 2 * np.pi, k); V = np.stack([f[:, 0, None] * np.cos(a), f[:, 0, None] * np.sin(a), np.repeat(f[:, 1, None], k, 1)], -1).reshape(-1, 3); o = mesh(S, "pot", V, grid(len(f), k), mat); return o
def soil(S, r, h):
    q = R(3); n = 46; x = np.linspace(-1, 1, n) * r * .94; X, Y = np.meshgrid(x, x); d = np.hypot(X, Y); s = np.minimum(1, r * .94 / np.maximum(d, 1e-6)); Z = h - .034 + .007 * q.random((n, n)) + .004 * np.sin(X * 90) * np.sin(Y * 70); c = np.array([.055, .036, .024]) * q.uniform(.6, 1.5, (n * n, 1)); m = leafmat("soil", .95, 0); return mesh(S, "soil", np.stack([X * s, Y * s, Z], -1).reshape(-1, 3), grid(n, n), m, c)
def plant(S, name, potmat, at=(0, 0, 0), yaw=0):
    fn, r, h = PLANTS[name]; before = set(bpy.data.objects); _, H = fn(S); new = set(bpy.data.objects) - before; M = Matrix.Translation(at) @ Matrix.Rotation(yaw, 4, "Z")
    for o in new: o.matrix_world = M @ Matrix.Translation((0, 0, h - .03))
    p = pot(S, r, h, potmat); g = soil(S, r, h)
    for o in (p, g): o.matrix_world = M
    return list(new) + [g], p, H + h
