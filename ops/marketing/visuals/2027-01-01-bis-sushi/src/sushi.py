# "Bis": our own sushi. 1 unit = 1 cm, z is up, every piece stands on z = 0 around (0, 0), its long side along y.
import os
from st import *
rng = np.random.default_rng(11)
def grp(fn, *a): b = set(bpy.data.objects); fn(*a); return [o for o in bpy.data.objects if o not in b]
def nodes(m): return m.node_tree.nodes.new, m.node_tree.links.new, m.node_tree.nodes["Principled BSDF"]
def ramp(N, L, src, stops):
    r = N("ShaderNodeValToRGB"); e = r.color_ramp
    while len(e.elements) < len(stops): e.elements.new(.5)
    for q, (p, c) in zip(e.elements, stops): q.position = p; q.color = (*c, 1)
    L(src, r.inputs[0]); return r.outputs[0]
def bump(N, L, h, b, s, d, prev=None):
    u = N("ShaderNodeBump"); u.inputs["Strength"].default_value = s; u.inputs["Distance"].default_value = d; L(h, u.inputs["Height"])
    if prev: L(prev, u.inputs["Normal"])
    L(u.outputs[0], b.inputs["Normal"]); return u.outputs[0]
def coords(N, L, sc=(1, 1, 1), rot=(0, 0, 0)): t = N("ShaderNodeTexCoord"); p = N("ShaderNodeMapping"); p.inputs["Scale"].default_value = sc; p.inputs["Rotation"].default_value = rot; L(t.outputs["Object"], p.inputs[0]); return p.outputs[0]
def noise(N, L, v, s, det=4, dist=0): z = N("ShaderNodeTexNoise"); z.inputs["Scale"].default_value = s; z.inputs["Detail"].default_value = det; z.inputs["Distortion"].default_value = dist; L(v, z.inputs["Vector"]); return z.outputs[0]
def food(n, c, r=.32, sss=.35, rad=(1, .35, .2), scale=.25, coat=.5): return principled(n, **{"Base Color": (*c, 1), "Roughness": r, "Subsurface Weight": sss, "Subsurface Radius": rad, "Subsurface Scale": scale, "Coat Weight": coat, "Coat Roughness": .12})
def fish(n, flesh, fat, deep, step=.42, line=.16, jag=.5, soft=.5, blood=None, tilt=.5):      # thin seams of fat, bent like the muscle; no two the same width
    m, b = food(n, flesh, .34, .34, scale=.35, coat=.32); N, L, b = nodes(m); t = N("ShaderNodeTexCoord"); o = t.outputs["Object"]; s = N("ShaderNodeSeparateXYZ"); L(o, s.inputs[0]); x, y = s.outputs[0], s.outputs[1]
    M_ = lambda op, a, b_=0.: (lambda q: ([L(v, q.inputs[i]) if hasattr(v, "node") else setattr(q.inputs[i], "default_value", v) for i, v in enumerate((a, b_))], setattr(q, "operation", op), q.outputs[0])[2])(N("ShaderNodeMath"))
    flat = N("ShaderNodeMapping"); flat.inputs["Scale"].default_value = (1, 1, .15); L(o, flat.inputs[0]); v = flat.outputs[0]; big = noise(N, L, v, .55, 2); mid = noise(N, L, v, 2.6, 4)
    bend = M_("MULTIPLY", M_("SQRT", M_("ADD", M_("MULTIPLY", x, x), .18)), tilt * 1.5); q = M_("ADD", M_("ADD", M_("ADD", y, bend), M_("MULTIPLY", x, tilt * .5)), M_("ADD", M_("MULTIPLY", big, 2.2 * jag), M_("MULTIPLY", mid, .42 * jag))); fr = M_("FRACT", M_("DIVIDE", q, step)); d = M_("MULTIPLY", M_("ABSOLUTE", M_("SUBTRACT", fr, .5)), 2.)          # 1 on a seam
    wid = M_("SUBTRACT", 1 - line, M_("MULTIPLY", M_("SUBTRACT", noise(N, L, v, 1.3, 2), .5), line * 2.4)); k = M_("SMOOTHSTEP" if 0 else "MULTIPLY", M_("SUBTRACT", d, wid), 1 / (line * .9)); k.node.use_clamp = True; k = M_("MULTIPLY", k, soft * 2); k.node.use_clamp = True
    mx = lambda f, a, c_: (lambda q_: (setattr(q_, "data_type", "RGBA"), L(f, q_.inputs["Factor"]), [L(v_, q_.inputs[i]) if hasattr(v_, "node") else setattr(q_.inputs[i], "default_value", (*v_, 1)) for i, v_ in ((6, a), (7, c_))], q_.outputs[2])[3])(N("ShaderNodeMix"))
    body = ramp(N, L, noise(N, L, v, 1.1, 5), [(.30, deep), (.62, flesh)]); c = mx(k, body, fat)
    if blood: e = M_("MULTIPLY", M_("SUBTRACT", M_("ADD", x, M_("MULTIPLY", big, .5)), .98), 3.2); e.node.use_clamp = True; c = mx(e, c, blood)
    L(c, b.inputs["Base Color"]); q0 = bump(N, L, k, b, .22, .02); bump(N, L, noise(N, L, coords(N, L, (3, .8, 1), (0, 0, .5)), 5, 5), b, .22, .02, q0)
def mats():
    m, b = food("rice", (.90, .88, .83), .30, .45, (1, .9, .75), .10, .4)
    fish("salmon", (.92, .215, .068), (.96, .58, .36), (.80, .140, .028)); fish("tuna", (.40, .020, .024), (.58, .10, .085), (.27, .009, .013), .55, .10, .8, .22); fish("yellow", (.80, .50, .40), (.86, .66, .56), (.72, .36, .27), .60, .20, .8, .32, (.42, .045, .035))
    fish("salmonc", (.92, .215, .068), (.95, .50, .30), (.82, .15, .03), .55, .12, .3, .4)
    m, b = food("egg", (.88, .53, .085), .42, .4, (1, .6, .15), .3, .25); N, L, b = nodes(m); v = coords(N, L, (.4, .12, 3.4)); z = noise(N, L, v, 2.2, 5, .5); L(ramp(N, L, z, [(.32, (.72, .33, .035)), (.5, (.90, .55, .09)), (.75, (.95, .68, .20))]), b.inputs["Base Color"]); bump(N, L, noise(N, L, coords(N, L), 7, 5), b, .25, .02)
    m, b = principled("nori", **{"Base Color": (.008, .014, .009, 1), "Roughness": .42, "Coat Weight": .25, "Coat Roughness": .25}); N, L, b = nodes(m); v = coords(N, L); z = noise(N, L, v, 9, 8); L(ramp(N, L, z, [(.35, (.004, .008, .005)), (.75, (.022, .036, .018))]), b.inputs["Base Color"]); bump(N, L, z, b, .5, .03)
    m, b = food("avo", (.42, .50, .10), .35, .35, (.7, .9, .2), .2, .3); N, L, b = nodes(m); z = noise(N, L, coords(N, L), 1.6, 3); L(ramp(N, L, z, [(.35, (.52, .56, .17)), (.68, (.30, .43, .065))]), b.inputs["Base Color"])
    m, b = food("cuke", (.50, .64, .30), .25, .5, (.6, 1, .4), .25, .5); food("cukeskin", (.025, .10, .02), .25, .1); food("sweet", (.88, .33, .035), .38, .5, (1, .5, .1), .25, .3)
    m, b = food("crisp", (.66, .33, .09), .45, .3, (1, .5, .2), .1, .25); N, L, b = nodes(m); z = noise(N, L, coords(N, L), 6, 8); L(ramp(N, L, z, [(.35, (.48, .19, .035)), (.7, (.80, .49, .17))]), b.inputs["Base Color"]); bump(N, L, z, b, .9, .09)
    g, b = principled("roe", **{"Base Color": (.92, .145, .012, 1), "Roughness": .05, "Transmission Weight": .55, "IOR": 1.36, "Subsurface Weight": .45, "Subsurface Radius": (1, .25, .05), "Subsurface Scale": .3, "Coat Weight": 1, "Coat Roughness": .02}); principled("yolk", **{"Base Color": (.80, .05, .005, 1), "Roughness": .4})
    food("sesame", (.76, .58, .34), .4, .2); food("sesameb", (.012, .011, .010), .35, 0)
def merge(name, V0, F0, mats4, m):                  # many copies in one mesh
    V0 = np.c_[np.array(V0, float), np.ones(len(V0))]; n = len(V0); V = np.concatenate([(np.array(a) @ V0.T).T[:, :3] for a in mats4]); F0 = np.array(F0); F = (F0[None] + np.arange(len(mats4))[:, None, None] * n).reshape(-1, F0.shape[1]); return mesh(name, V, F, m, smooth=180)
def pill(nu=9, nv=7, p=1.):                           # a grain: longer than wide, blunt at the ends
    V = []; F = []
    for i in range(nv):
        t = -pi / 2 + pi * i / (nv - 1); r = max(.02, math.cos(t)) ** .75
        for j in range(nu): a = 2 * pi * j / nu; V.append((math.sin(t), r * math.cos(a) * p, r * math.sin(a) * p))
    for i in range(nv - 1):
        for j in range(nu): F.append((i * nu + j, i * nu + (j + 1) % nu, (i + 1) * nu + (j + 1) % nu, (i + 1) * nu + j))
    return V, F
GR = pill()
def grains(P, Nn, m="rice", L=.265, w=.108, sink=.3, jit=.35, along=None):     # one grain on every point, lying on the surface
    out = []
    for p, n in zip(P, Nn):
        n = np.array(n, float) + rng.normal(0, jit * .5, 3); n /= np.linalg.norm(n); x = rng.normal(size=3) if along is None else np.array(along) + rng.normal(0, .5, 3); k = rng.uniform(.88, 1.12); out.append(place(np.array(p) - n * w * sink, n, x, (L * k, w * k, w * k * .92)))
    return merge("grains", *GR, out, m)
def spread(P, Nn, d):                                 # throw away points that are too close to one another
    keep = []; cell = {}
    for i in rng.permutation(len(P)):
        k = tuple(np.floor(P[i] / d).astype(int)); near = [q for a in (-1, 0, 1) for b in (-1, 0, 1) for c in (-1, 0, 1) for q in cell.get((k[0] + a, k[1] + b, k[2] + c), [])]
        if all(np.sum((P[i] - P[q]) ** 2) > d * d for q in near): keep.append(i); cell.setdefault(k, []).append(i)
    return P[keep], Nn[keep]
def block(hx, hy, hz, e=3.2, n=9000):                 # points on a soft rounded block standing on z = 0
    U = rng.normal(size=(n, 3)); U /= np.linalg.norm(U, axis=1)[:, None]; r = (np.abs(U) ** e).sum(1) ** (-1 / e); Q = U * r[:, None]; G = np.sign(Q) * np.abs(Q) ** (e - 1) / np.array([hx, hy, hz]); G /= np.linalg.norm(G, axis=1)[:, None]; return Q * np.array([hx, hy, hz]) + [0, 0, hz], G
def superblock(name, hx, hy, hz, m, e=3.2, z=None, n=56):
    rings = []
    for t in np.linspace(-pi / 2 + .03, pi / 2 - .03, n // 2):
        s, c = math.sin(t), math.cos(t); a = np.linspace(0, 2 * pi, n, endpoint=False); f = lambda q, k: np.sign(q) * np.abs(q) ** (2 / e); rings.append(np.stack([hx * f(np.cos(a), e) * f(c, e), hy * f(np.sin(a), e) * f(c, e), np.full(n, hz * f(s, e) + (hz if z is None else z))], 1))
    return loft(name, rings, m, caps=True, smooth=70)
def ricebed(hx=1.22, hy=2.75, hz=.95): superblock("bed", hx * .93, hy * .95, hz * .93, "rice"); P, G = block(hx, hy, hz); P, G = spread(P, G, .185); grains(P, G)
def slab(m, w=1.62, l=3.7, t=.34, top=1.86, droop=1.25, n=(34, 90), wob=.06, seed=0):   # a slice of fish lying over the rice
    r = np.random.default_rng(seed); ph = r.uniform(0, 6, 6); rings = []
    for v in np.linspace(-1, 1, n[1]):
        y = l * v * (1 - .03 * v * v); end = (1 - abs(v) ** 7) ** .5; W = w * (.80 + .20 * end) * (1 + .05 * math.sin(v * 2.3 + ph[0])) * (1 - .16 * max(0, v) ** 2); tt = t * (.50 + .50 * end) * (1 - .25 * abs(v) ** 3)
        fall = -droop * max(0, abs(y) - 2.2) ** 1.7 * .42; a = np.linspace(0, 2 * pi, n[0] * 2, endpoint=False); q = []
        for b in a:
            x = W * np.sign(math.cos(b)) * abs(math.cos(b)) ** .62; zz = tt / 2 * np.sign(math.sin(b)) * abs(math.sin(b)) ** .7; side = -.62 * max(0, abs(x) - .75) ** 2; q.append((x + .10 * math.sin(y * 1.1 + ph[1]), y + .14 * x * (1 if seed % 2 else -1), top + zz + side + fall + wob * math.sin(x * 2.2 + y * 1.3 + ph[2]) * (abs(x) / W)))
        rings.append(q)
    return loft("slab", rings, m, caps=True, smooth=75)
def nigiri(m, seed): ricebed(); slab(m, seed=seed)
def tamago():
    ricebed(); q = superblock("egg", 1.50, 3.05, .58, "egg", e=7, z=2.22); rings = []
    for y in (-.42, -.40, .40, .42): a = np.linspace(-pi * .5 - .55, pi * 1.5 + .55 - 2 * pi * 0, 60); e = 5; rings.append([(1.60 * np.sign(math.cos(b)) * abs(math.cos(b)) ** (2 / e), y * 1. + .0, 1.42 + 1.46 * np.sign(math.sin(b)) * abs(math.sin(b)) ** (2 / e)) for b in np.linspace(0, 2 * pi, 90, endpoint=False)])
    o = loft("belt", rings, "nori", smooth=40); s = o.modifiers.new("s", "SOLIDIFY"); s.thickness = .035
def wallring(hx, hy, h, m="nori", z=0, t=.05, e=2.6, wob=.0):
    a = np.linspace(0, 2 * pi, 120, endpoint=False); f = lambda q: np.sign(q) * np.abs(q) ** (2 / e); B = np.stack([hx * f(np.cos(a)), hy * f(np.sin(a))], 1); up = lambda k: z + h * k + (wob * np.sin(a * 5 + .6) if k == 1 else 0); rings = []
    for s, k in ((1, 0), (1, .5), (1, 1), (1 - t / hx, 1), (1 - t / hx, .5), (1 - t / hx, 0)): rings.append(np.stack([B[:, 0] * s, B[:, 1] * (1 - (1 - s) * hx / hy), np.broadcast_to(up(k), 120)], 1))
    return loft("wall", rings, m, smooth=50, loop=True)
def gunkan():
    wallring(1.45, 2.55, 2.55, wob=.05); superblock("bed", 1.36, 2.45, .95, "rice"); V, F = [], []; P = []; tries = 0
    for lay, (z, n) in enumerate(((2.15, 46), (2.50, 42), (2.84, 24))):
        k = 1 - .16 * lay
        for _ in range(900):
            a, r = rng.uniform(0, 2 * pi), math.sqrt(rng.uniform(0, 1)); p = np.array([1.16 * k * r * math.cos(a), 2.22 * k * r * math.sin(a), z + rng.uniform(-.06, .06)])
            if all(np.sum((p - q) ** 2) > .50 ** 2 for q in P): P.append(p)
    o = None; y0 = None
    for p in P:
        s = rng.uniform(.94, 1.08); mt = Matrix.Translation(p) @ Matrix.Scale(s, 4); o = ball("roe", .285, "roe", n=28, mat=mt) if o is None else inst(o, mt); my = Matrix.Translation(np.array(p) + rng.normal(0, .07, 3)); y0 = ball("yk", .09, "yolk", n=14, mat=my) if y0 is None else inst(y0, my)
def stick(cx, cy, w, d, h, m, r=.5, tw=0., top=.03):   # one strip of filling, cut flat at the top
    a = np.linspace(0, 2 * pi, 40, endpoint=False); e = 2 / (2 + 6 * (1 - r)); f = lambda q: np.sign(q) * np.abs(q) ** e; c, s = math.cos(tw), math.sin(tw); B = [(w / 2 * x, d / 2 * y) for x, y in zip(f(np.cos(a)), f(np.sin(a)))]; B = [(cx + x * c - y * s, cy + x * s + y * c) for x, y in B]
    return loft("st", [[(cx + (x - cx) * k, cy + (y - cy) * k, z) for x, y in B] for k, z in ((1, .05), (1, h + top - .05), (.93, h + top), (.5, h + top + .015), (.02, h + top + .02))], m, caps=True, smooth=45)
def topgrains(r0, r1, h, d=.178):                      # the cut face of the rice
    n = 5000; a = rng.uniform(0, 2 * pi, n); r = np.sqrt(rng.uniform(r0 ** 2, r1 ** 2, n)); P = np.stack([r * np.cos(a), r * np.sin(a), np.full(n, h)], 1); P, G = spread(P, np.tile([0., 0, 1], (n, 1)), d); grains(P, G, sink=.5, L=.235, w=.10, jit=.35)
def roll(kind, thin=False, c=(0, 0), rot=0.):
    b = set(bpy.data.objects)
    if thin:
        R, h = 1.42, 2.5; wallring(R, R, h, e=2.05, t=.05, wob=.02); lathe("rb", [(0, .05), (R - .06, .05), (R - .06, h - .10), (0, h - .10)], "rice", smooth=40); topgrains(.45, R - .24, h - .07)
        if kind == "tuna": stick(0, 0, 1.34, 1.2, h, "tuna", .35, .3)
        if kind == "cuke": stick(.05, 0, 1.34, 1.14, h, "cuke", .4, .2); stick(.02, .52, 1.2, .17, h + .01, "cukeskin", .3, .2)
        if kind == "avo": stick(0, .03, 1.36, 1.22, h, "avo", .55, -.3)
    else:                                              # inside out: rice and sesame outside, the seaweed within
        R, h = 2.02, 2.35; lathe("rb", [(0, .05), (R - .10, .05), (R - .05, h / 2), (R - .10, h - .08), (0, h - .08)], "rice", smooth=60); n = 9000; a = rng.uniform(0, 2 * pi, n); z = rng.uniform(.08, h - .06, n); P = np.stack([R * np.cos(a) * 1, R * np.sin(a), z], 1); G = np.stack([np.cos(a), np.sin(a), 0 * a], 1); P, G = spread(P, G, .185); grains(P, G); topgrains(1.58, R - .02, h - .05)
        o = wallring(1.50, 1.44, h + .02, e=2.15, t=.055, wob=.02); lathe("in", [(0, .05), (1.42, .05), (1.42, h - .09), (0, h - .09)], "rice", smooth=40); topgrains(.0, 1.30, h - .07)
        if kind == "salmon": stick(-.46, .38, 1.34, 1.16, h, "salmonc", .4, .2); stick(.62, .34, .84, 1.22, h, "avo", .55, -.25); stick(.05, -.62, 1.55, .66, h, "cuke", .4, .05); stick(.05, -.95, 1.3, .13, h + .01, "cukeskin", .3, .05)
        if kind == "sweet": stick(-.55, .05, 1.16, 1.55, h, "crisp", .45, .2); stick(-.55, .05, .90, 1.28, h + .03, "sweet", .45, .2); stick(.62, .08, 1.02, 1.42, h, "crisp", .45, -.2); stick(.62, .08, .78, 1.16, h + .03, "sweet", .45, -.2)
        n = 420 if kind == "salmon" else 260; a = rng.uniform(0, 2 * pi, n); z = rng.uniform(.15, h - .1, n); r = R + .10; P = np.stack([r * np.cos(a), r * np.sin(a), z], 1); G = np.stack([np.cos(a), np.sin(a), 0 * a], 1); P, G = spread(P, G, .34); grains(P, G, "sesame" if kind == "salmon" else "sesameb", .165, .085, .1, .3); n = 90; a = rng.uniform(0, 2 * pi, n); r = np.sqrt(rng.uniform(1.62 ** 2, (R - .05) ** 2, n)); P = np.stack([r * np.cos(a), r * np.sin(a), np.full(n, h + .04)], 1); P, G = spread(P, np.tile([0., 0, 1], (n, 1)), .3); grains(P, G, "sesame" if kind == "salmon" else "sesameb", .165, .085, .1, .3)
    X = Matrix.Translation((c[0], c[1], 0)) @ Matrix.Rotation(rot, 4, "Z") @ Matrix.Diagonal((1, 1, 1, 1) if thin else (.90, .90, .96, 1)); bpy.context.view_layer.update()
    for o in set(bpy.data.objects) - b: o.matrix_world = X @ o.matrix_world
def pair(kind, thin=False):
    q = 1.66 if thin else 1.93; roll(kind, thin, (-.28 if thin else -.05, q), .4); roll(kind, thin, (.28 if thin else .05, -q), 2.3)
KINDS = dict(salmon=lambda: nigiri("salmon", 1), tuna=lambda: nigiri("tuna", 4), yellow=lambda: nigiri("yellow", 3), egg=tamago, roe=gunkan, rsalmon=lambda: pair("salmon"), rtuna=lambda: pair("tuna", True), rcuke=lambda: pair("cuke", True), ravo=lambda: pair("avo", True), rsweet=lambda: pair("sweet"))
CACHE = {}
def piece(k, mt):                                      # a portion; copies share their meshes
    if k not in CACHE: bpy.context.view_layer.update(); obs = grp(KINDS[k]); bpy.context.view_layer.update(); CACHE[k] = [(o, o.matrix_world.copy()) for o in obs]; [setattr(o, "matrix_world", mt @ o.matrix_world) for o in obs]; return obs
    return [(lambda q: (setattr(q, "matrix_world", mt @ m), [q.modifiers.new(x.name, x.type) and setattr(q.modifiers[-1], "thickness", x.thickness) for x in o.modifiers], q)[2])(link(bpy.data.objects.new(o.name, o.data))) for o, m in CACHE[k]]
