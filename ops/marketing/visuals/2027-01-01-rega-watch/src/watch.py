# "Rega": our own watch. 1 unit = 1 cm, the watch lies on its back, z is up. Nothing here copies an existing model:
# a drop falls at six o'clock, and its ripples run over the whole dial, out of an open window over the balance.
import os
from st import *
R, WIN, WR = 1.95, (0., -.76), .43     # case radius; the window over the balance and its radius
rng = np.random.default_rng(4)
def grp(fn, *a):
    b = set(bpy.data.objects); fn(*a); return [o for o in bpy.data.objects if o not in b]
def nodes(m): return m.node_tree.nodes.new, m.node_tree.links.new, m.node_tree.nodes["Principled BSDF"]
def maths(N, L, op, a, b=None):
    n = N("ShaderNodeMath"); n.operation = op
    for i, v in enumerate((a, b)):
        if v is None: continue
        if isinstance(v, (int, float)): n.inputs[i].default_value = v
        else: L(v, n.inputs[i])
    return n.outputs[0]
def metal(n, c, r=.10, brush=0):       # brush: fine rings around the axis, as a lathe leaves them
    m, b = principled(n, **{"Base Color": (*c, 1), "Metallic": 1., "Roughness": r})
    if brush:
        N, L, b = nodes(m); t = N("ShaderNodeTexCoord"); s = N("ShaderNodeSeparateXYZ"); L(t.outputs["Object"], s.inputs[0]); x, y = s.outputs[0], s.outputs[1]
        if brush == 1: q = maths(N, L, "SQRT", maths(N, L, "ADD", maths(N, L, "MULTIPLY", x, x), maths(N, L, "MULTIPLY", y, y)))
        else: q = x
        c_ = N("ShaderNodeCombineXYZ"); L(q, c_.inputs[0]); z = N("ShaderNodeTexNoise"); z.inputs["Scale"].default_value = 90; z.inputs["Detail"].default_value = 2; L(c_.outputs[0], z.inputs["Vector"]); u = N("ShaderNodeBump"); u.inputs["Strength"].default_value = .16; u.inputs["Distance"].default_value = .002; L(z.outputs[0], u.inputs["Height"]); L(u.outputs[0], b.inputs["Normal"])
def leather(n, c):
    m, b = principled(n, **{"Base Color": (*c, 1), "Roughness": .46, "Specular IOR Level": .45, "Coat Weight": .12, "Coat Roughness": .3}); N, L, b = nodes(m); t = N("ShaderNodeTexCoord"); v = N("ShaderNodeTexVoronoi"); v.inputs["Scale"].default_value = 15; z = N("ShaderNodeTexNoise"); z.inputs["Scale"].default_value = 3.; z.inputs["Detail"].default_value = 8
    for q in (v, z): L(t.outputs["Object"], q.inputs["Vector"])
    r = N("ShaderNodeValToRGB"); e = r.color_ramp; e.elements[0].position = .3; e.elements[0].color = (*[q * .74 for q in c], 1); e.elements[1].position = .72; e.elements[1].color = (*[min(1, q * 1.12) for q in c], 1); L(z.outputs[0], r.inputs[0]); L(r.outputs[0], b.inputs["Base Color"])
    p = N("ShaderNodeBump"); p.inputs["Strength"].default_value = .5; p.inputs["Distance"].default_value = .010; L(v.outputs[0], p.inputs["Height"]); w = N("ShaderNodeBump"); w.inputs["Strength"].default_value = .3; w.inputs["Distance"].default_value = .03; L(z.outputs[0], w.inputs["Height"]); L(p.outputs[0], w.inputs["Normal"]); L(w.outputs[0], b.inputs["Normal"])
def water(n, c, deep):                 # the dial: lacquer over ripples that start at the window
    m, b = principled(n, **{"Base Color": (*c, 1), "Metallic": .72, "Roughness": .30, "Coat Weight": 1., "Coat Roughness": .03}); N, L, b = nodes(m); t = N("ShaderNodeTexCoord"); s = N("ShaderNodeSeparateXYZ"); L(t.outputs["Object"], s.inputs[0]); x = maths(N, L, "SUBTRACT", s.outputs[0], WIN[0]); y = maths(N, L, "SUBTRACT", s.outputs[1], WIN[1])
    d = maths(N, L, "SQRT", maths(N, L, "ADD", maths(N, L, "MULTIPLY", x, x), maths(N, L, "MULTIPLY", y, y))); h = maths(N, L, "SINE", maths(N, L, "MULTIPLY", maths(N, L, "POWER", d, .86), 2 * pi / .118)); u = N("ShaderNodeBump"); u.inputs["Strength"].default_value = .62; u.inputs["Distance"].default_value = .015; L(h, u.inputs["Height"]); L(u.outputs[0], b.inputs["Normal"])
    r = N("ShaderNodeValToRGB"); e = r.color_ramp; e.elements[0].position = .25; e.elements[0].color = (*c, 1); e.elements[1].position = 1.; e.elements[1].color = (*deep, 1); q = maths(N, L, "DIVIDE", d, 2.5); L(q, r.inputs[0]); L(r.outputs[0], b.inputs["Base Color"])
METAL = dict(steel=(.80, .81, .83), gold=(.93, .60, .30), dark=(.045, .046, .052)); DIAL = dict(sea=((.035, .20, .26), (.004, .025, .045)), copper=((.62, .26, .13), (.13, .035, .016)), night=((.035, .037, .045), (.006, .006, .009)), milk=((.84, .79, .70), (.52, .47, .40)))
STRAP = dict(cognac=(.30, .105, .032), coal=(.016, .015, .015), forest=(.022, .058, .036), sand=(.46, .34, .22))
def mats():
    setup(); [metal(k, c, .17 if k == "dark" else .085) for k, c in METAL.items()]; [metal(k + "_b", c, .30 if k == "dark" else .22, 1) for k, c in METAL.items()]; [water(k, *c) for k, c in DIAL.items()]; [leather("s_" + k, c) for k, c in STRAP.items()]
    metal("nickel", (.74, .73, .70), .20, 2); metal("plate", (.55, .53, .49), .34); metal("brassg", (.90, .62, .28), .14, 1); metal("blued", (.035, .07, .32), .12); principled("rubyj", **{"Base Color": (.62, .01, .06, 1), "Roughness": .05, "Coat Weight": 1.}); principled("thread", **{"Base Color": (.72, .62, .46, 1), "Roughness": .8}); principled("lume", **{"Base Color": (.86, .88, .80, 1), "Roughness": .5})
    g = bpy.data.materials.new("glass"); g.use_nodes = True; t = g.node_tree; t.nodes.clear(); N = t.nodes.new; f = N("ShaderNodeFresnel"); f.inputs[0].default_value = 1.33; a = N("ShaderNodeBsdfTransparent"); b = N("ShaderNodeBsdfGlossy"); b.inputs["Roughness"].default_value = .01; x = N("ShaderNodeMixShader"); t.links.new(f.outputs[0], x.inputs[0]); t.links.new(a.outputs[0], x.inputs[1]); t.links.new(b.outputs[0], x.inputs[2]); t.links.new(x.outputs[0], N("ShaderNodeOutputMaterial").inputs[0]); M["glass"] = g
    [metal(k + "_m", c, .32) for k, c in METAL.items()]
def lug(m, sx, sy):                    # one horn: leaves the case along its curve, then bends down to the wrist
    t = np.linspace(0, 1, 22)[:, None]; P0, P1, P2 = np.array([1.06 * sx, 1.56 * sy, .40]), np.array([1.16 * sx, 2.05 * sy, .50]), np.array([1.06 * sx, 2.52 * sy, .10]); P = (1 - t) ** 2 * P0 + 2 * t * (1 - t) * P1 + t * t * P2; rings = []
    for q, k in zip(P, t[:, 0]):
        w, h = .30 - .07 * k, .27 - .14 * k; w, h = (w * (1 - .0), h) if k < .97 else (w * .8, h * .75); a = np.linspace(0, 2 * pi, 40, endpoint=False); c, s = np.cos(a), np.sin(a); e = .38; rings.append(np.stack([q[0] + w / 1.55 * np.sign(c) * np.abs(c) ** e, np.full(40, q[1]), q[2] + h / 1.3 * np.sign(s) * np.abs(s) ** e], 1))
    loft("lug", rings, m, caps=True, smooth=35)
def case(m, closed=True):
    if closed: lathe("back", [(0, 0), (1.45, 0), (1.5, .03), (1.62, .07), (1.62, .10)], m, n=160, smooth=30)
    # a waist in the side of the case: two polished edges and a hollow between them
    lathe("mid", [(1.55, .07), (1.80, .09), (1.91, .15), (1.93, .19), (1.855, .27), (1.83, .36), (1.855, .45), (1.935, .53), (R, .565), (1.93, .60), (1.72, .615), (1.70, .60), (1.70, .34), (0, .33)], m, n=256, smooth=28)
    for sx in (-1, 1):
        for sy in (-1, 1): lug(m, sx, sy)
    for sy in () if closed else (-1, 1): tube("bar", [(-1.05, 2.33 * sy, .20), (0, 2.33 * sy, .20), (1.05, 2.33 * sy, .20)], .05, m, n=16)
    a = np.linspace(0, 2 * pi, 192, endpoint=False); k = 1 + .045 * np.cos(a * 24); rings = []; X = Matrix.Translation((1.90, 0, .36)) @ Matrix.Rotation(pi / 2, 4, "Y")
    for r, z, f in ((.0, .0, 0), (.13, .0, 0), (.13, .07, 0), (.235, .08, .6), (.25, .10, 1), (.25, .29, 1), (.235, .31, .6), (.20, .325, 0), (0, .345, 0)): q = r * (1 + (k - 1) * f); rings.append(np.stack([q * np.cos(a), q * np.sin(a), np.full(192, z)], 1))
    loft("crown", rings, m, smooth=30, mat=X)
def bezel(m):
    lathe("bez", [(1.70, .60), (1.90, .605), (1.915, .63), (1.90, .665), (1.80, .76), (1.755, .782), (1.70, .785), (1.675, .765), (1.655, .69), (1.655, .60)], m, n=256, smooth=26); lathe("rehaut", [(1.655, .70), (1.60, .52), (1.60, .50)], m + "_b", n=200, smooth=30)
def crystal(): r = np.linspace(0, 1.69, 40); z = lambda q: .765 + .10 * (1 - (q / 1.69) ** 2); lathe("cry", [(q, z(q)) for q in r], "glass", n=200, smooth=60)
def baton(m, ang, r0, r1, w, h=.045, z=.505):     # an applied marker with a roof: one side catches the light, the other does not
    V = [(-w, r0, 0), (w, r0, 0), (w, r1, 0), (-w, r1, 0), (-w, r0, h * .45), (w, r0, h * .45), (w, r1, h * .45), (-w, r1, h * .45), (0, r0 + w * .9, h), (0, r1 - w * .9, h)]; F = [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 8), (5, 6, 9, 8), (6, 7, 9), (7, 4, 8, 9)]
    return mesh("bat", V, F, m, mat=Matrix.Rotation(-ang, 4, "Z") @ Matrix.Translation((0, 0, z)))
def word(s, size, loc, m, d=.006): cu = bpy.data.curves.new("t", "FONT"); cu.body = s[::-1]; cu.font = bpy.data.fonts.load(os.path.abspath("he.ttf"), check_existing=True); cu.size = size; cu.align_x = "CENTER"; cu.extrude = d; cu.bevel_depth = .0015; cu.materials.append(M[m]); o = link(bpy.data.objects.new("t", cu)); o.location = loc; return o
def dial(k, m=None):
    a = np.linspace(0, 2 * pi, 360, endpoint=False); ci = lambda r, c=(0, 0), z=.505: np.stack([c[0] + r * np.cos(a), c[1] + r * np.sin(a), np.full(360, z)], 1); A, B = ci(1.63), ci(WR, WIN); loft("dial", [A * (1 - t) + B * t for t in np.linspace(0, 1, 30)], k, smooth=60); loft("dside", [ci(1.63), ci(1.63, z=.46)], k, smooth=30)
def marks(m):
    lathe("wring", [(WR - .005, .47), (WR - .005, .525), (WR + .012, .538), (WR + .045, .535), (WR + .055, .506)], m, n=160, mat=Matrix.Translation((*WIN, 0)), smooth=40)
    for i in range(12):
        an = i * pi / 6
        if i == 0: [setattr(baton(m, 0, 1.10, 1.46, .032), "location", (s * .058, 0, .505)) for s in (-1, 1)]
        elif i == 6: continue
        else: baton(m, an, 1.10 if i % 3 == 0 else 1.18, 1.46, .036 if i % 3 == 0 else .028)
    for i in range(60):
        an = i * pi / 30; p = (1.545 * math.sin(an), 1.545 * math.cos(an)); r = .017 if i % 5 == 0 else .0085; lathe("dot", [(0, .512), (r * .8, .512), (r, .505)], "lume" if i % 5 == 0 else m, n=20, mat=Matrix.Translation((*p, 0)))
    word("רגע", .33, (0, .56, .508), m)
def hand(m, kind):
    if kind == "s": tube("sec", [(0, -.42, 0), (0, 0, 0), (0, 1.50, 0)], [.012, .010, .004], m, n=10); lathe("c", [(0, -.01), (.045, -.01), (.045, .02), (0, .03)], m, n=40); lathe("cw", [(.03, -.008), (.055, -.008), (.055, .010), (.03, .010)], m, n=40, mat=Matrix.Translation((0, -.42, 0))); return
    L0, w = (.98, .062) if kind == "h" else (1.42, .046); P = [(0, -.22), (w * .55, -.20), (w * .6, 0), (w, L0 * .62), (0, L0)]; V = [(x, y, 0) for x, y in P] + [(-x, y, 0) for x, y in P[1:4]] + [(0, -.16, .030), (0, L0 * .62, .034), (0, 0, .032)]
    F = [(0, 1, 8), (1, 2, 10, 8), (2, 3, 9, 10), (3, 4, 9), (0, 8, 5), (5, 8, 10, 6), (6, 10, 9, 7), (7, 9, 4)]; mesh("hand", V, F, m); lathe("hub", [(0, .05), (.07, .05), (.085, .035), (.085, 0)], m, n=60, smooth=30)
def gear(r, n, m, at, z, h=.03, sp=5):
    a = np.linspace(0, 2 * pi, n * 8, endpoint=False); k = r + .03 * np.clip(np.cos(a * n) * 2.2, -1, 1); i0 = r * .80; rg = lambda q, zz: np.stack([q * np.cos(a), q * np.sin(a), np.full(len(a), zz)], 1); X = Matrix.Translation((*at, z)); loft("gear", [rg(np.full(len(a), i0), 0), rg(k, 0), rg(k, h), rg(np.full(len(a), i0), h)], m, loop=True, smooth=30, mat=X)
    for j in range(sp): q = 2 * pi * j / sp; c, s = math.cos(q), math.sin(q); tube("sp", [(0, 0, h / 2), (c * i0 * .5, s * i0 * .5, h / 2), (c * i0 * 1.02, s * i0 * 1.02, h / 2)], [.05 * r + .012, .03 * r + .008, .04 * r + .010], m, n=12, mat=X)
    lathe("hub", [(0, h + .03), (r * .15, h + .03), (r * .17, 0)], m, n=40, mat=X, smooth=30); lathe("jw", [(0, h + .055), (.028, h + .05), (.032, h + .03)], "rubyj", n=24, mat=X)
def plateof(pts, z, h, m, r=.05):     # a bridge: a rounded polygon with a polished edge
    from scipy.ndimage import gaussian_filter1d as gf
    P = np.array(pts, float); Q = []
    for i in range(len(P)): Q += list(P[i] + (P[(i + 1) % len(P)] - P[i]) * np.linspace(0, 1, 60, endpoint=False)[:, None])
    Q = gf(np.array(Q), 9, axis=0, mode="wrap"); c = Q.mean(0); n = Q - c; n /= np.linalg.norm(n, axis=1)[:, None]; g = lambda o, zz: np.c_[Q - n * o, np.full(len(Q), zz)]; loft("br", [g(0, z), g(0, z + h - .02), g(.022, z + h)], m[1], smooth=25); loft("bt", [g(.022, z + h), np.c_[np.tile(c, (len(Q), 1)), np.full(len(Q), z + h)]], m[0], smooth=20)
def screw(x, y, z, m="blued"): X = Matrix.Translation((x, y, z)) @ Matrix.Rotation(rng.uniform(0, 3), 4, "Z"); lathe("scr", [(0, .022), (.048, .022), (.056, .014), (.056, 0)], m, n=32, mat=X, smooth=30); mesh("slot", [(-.05, -.007, .0225), (.05, -.007, .0225), (.05, .007, .0225), (-.05, .007, .0225)], [(0, 1, 2, 3)], "onyx", mat=X)
def movement():
    lathe("pl", [(0, .34), (1.60, .34), (1.62, .32), (1.62, .24), (0, .24)], "plate", n=200, smooth=30); o = None
    for r in np.arange(.06, 1.6, .105):                                  # perlage: rows of small overlapping circles
        for a in np.linspace(0, 2 * pi, max(6, int(2 * pi * r / .10)), endpoint=False): X = Matrix.Translation((r * math.cos(a), r * math.sin(a), .3402 + .0008 * (a % .7))); o = lathe("pg", [(.0, .0008), (.030, .0), (.066, .0012)], "nickel", n=20, mat=X, smooth=180) if o is None else inst(o, X)
    gear(.52, 72, "brassg", (-.72, .62), .36); gear(.34, 48, "brassg", (.10, .28), .41); gear(.30, 44, "brassg", (-.62, -.24), .39); gear(.22, 30, "nickel", (.66, -.26), .38, sp=4); gear(.40, 60, "nickel", (.78, .74), .36, sp=6)
    plateof([(-1.5, .30), (-1.15, .98), (-.45, 1.5), (-.10, 1.42), (-.42, .92), (-.52, .42), (-1.0, .10)], .40, .075, ("nickel", "steel")); plateof([(.20, 1.48), (.95, 1.22), (1.46, .62), (1.52, .05), (1.10, .05), (.92, .62), (.42, .92)], .40, .075, ("nickel", "steel")); plateof([(-1.46, -.42), (-1.15, -.98), (-.62, -1.38), (-.52, -1.0), (-.86, -.62), (-.66, -.10), (-1.1, -.12)], .40, .075, ("nickel", "steel")); plateof([(.62, -1.40), (1.18, -.96), (1.48, -.38), (1.02, -.16), (.50, -.10), (.60, -.50), (.84, -.86)], .40, .075, ("nickel", "steel"))
    for x, y in ((-1.18, .52), (-.42, 1.26), (1.22, .52), (.50, 1.18), (-1.16, -.66), (-.72, -1.14), (1.18, -.56), (.80, -1.12)): screw(x, y, .475)
    for x, y in ((-.92, .36), (.96, .98), (-.86, -.34), (.84, -.38)): lathe("jb", [(0, .478), (.05, .482), (.065, .476)], "rubyj", n=28, mat=Matrix.Translation((x, y, 0))); lathe("jr", [(.065, .476), (.085, .486), (.10, .476)], "gold", n=28, mat=Matrix.Translation((x, y, 0)))
def balance():
    X = (*WIN, 0); tube("rim", [(.33 * math.cos(a), .33 * math.sin(a), .40) for a in np.linspace(0, 2 * pi, 120, endpoint=False)], .026, "brassg", n=14, loop=True); [tube("arm", [(-.33 * math.cos(q), -.33 * math.sin(q), .40), (0, 0, .40), (.33 * math.cos(q), .33 * math.sin(q), .40)], .016, "brassg", n=10) for q in (.3, .3 + pi / 2)]
    for i in range(8): q = i * pi / 4 + .69; ball("w", .022, "gold", Matrix.Translation((.362 * math.cos(q), .362 * math.sin(q), .40)), 16)
    t = np.linspace(0, 7 * 2 * pi, 700); r = .05 + t / t[-1] * .18; tube("hair", np.stack([r * np.cos(t), r * np.sin(t), np.full(700, .43)], 1), .0035, "blued", n=6); lathe("bj", [(0, .47), (.03, .465), (.034, .44)], "rubyj", n=24); lathe("bs", [(.034, .45), (.06, .455), (.06, .42)], "gold", n=30)
def strap(k):
    s_ = "s_" + k
    def half(sy, ln, hole):
        y = np.linspace(2.01, 2.20 + ln, 120); rings = []; w = lambda q: .99 - .20 * np.clip((q - 2.2) / 5, 0, 1) ** .8
        for q in y:
            k_ = max(0, (q - 2.2) / ln); ww = w(q); tip = (2.2 + ln - q) / .75
            if hole and tip < 1: ww *= math.sqrt(max(1e-4, 1 - (1 - tip) ** 2.2)) * .995 + .005
            z = .06 + .17 * math.exp(-((q - 2.2) / .55) ** 2) + .05 * math.sin(k_ * 5) ** 2; th = .115 + .10 * math.exp(-((q - 2.2) / .7) ** 2); a = np.linspace(0, 2 * pi, 64, endpoint=False); c, s = np.cos(a), np.sin(a); rings.append(np.stack([ww * np.sign(c) * np.abs(c) ** .30, np.full(64, q * sy), z + th * np.sign(s) * np.abs(s) ** .55 * (1 + .25 * np.cos(np.clip(c, -1, 1) * pi / 2) * (s > 0))], 1))
        loft("st", rings, s_, caps=True, smooth=60); o = None
        for q in np.arange(2.34, 2.2 + ln - (.85 if hole else .5), .17):
            for sx in (-1, 1):
                i = int((q - 2.01) / (ln + .19) * 119); top = rings[i][:, 2].max(); mt = Matrix.Translation((sx * (w(q) - .13), q * sy, top - .024)); o = tube("th", [(0, -.05, -.02), (0, -.02, .006), (0, .02, .006), (0, .05, -.02)], .0125, "thread", n=8, mat=mt) if o is None else inst(o, mt)
        if hole:
            for j in range(6): q = 2.2 + ln - 1.5 - j * .62; i = int((q - 2.01) / (ln + .19) * 119); lathe("hl", [(0, 0), (.055, 0), (.075, .006)], "onyx", n=24, mat=Matrix.Translation((0, q * sy, rings[i][:, 2].max() + .002)))
    half(1, 6.2, False); half(-1, 9.6, True)
    for y0 in (7.55, 7.0): a_ = np.linspace(0, 2 * pi, 64, endpoint=False); c, s = np.cos(a_), np.sin(a_); loft("lp", [np.stack([.90 * np.sign(c) * np.abs(c) ** .3, np.full(64, y0 + o_), .17 + e * np.sign(s) * np.abs(s) ** .5], 1) for o_, e in ((-.13, .15), (-.11, .175), (.11, .175), (.13, .15))], s_, smooth=50)
def buckle(m):
    yb = 8.45                          # the buckle sits above twelve
    a = .92; P = [(-a, yb, .16), (-a, yb + .62, .16), (-a + .12, yb + .80, .16), (a - .12, yb + .80, .16), (a, yb + .62, .16), (a, yb, .16)]; Q = []
    for i in range(6): Q += [tuple(np.array(P[i]) * (1 - t) + np.array(P[(i + 1) % 6]) * t) for t in np.linspace(0, 1, 16, endpoint=False)]
    tube("bk", Q, .065, m, n=16, loop=True); tube("pin", [(0, yb, .25), (0, yb + .4, .27), (0, yb + .86, .24)], [.05, .045, .032], m, n=14)
def backside(m):                       # the watch turned over: a screwed back with a quiet field for the engraving
    lathe("bk", [(0, 0), (.03, 0), (1.16, 0), (1.18, -.014)], m + "_m", n=200, smooth=25); lathe("bk", [(1.18, -.014), (1.23, -.014), (1.25, 0), (1.50, .0), (1.56, .03), (1.62, .07), (1.62, .10)], m, n=200, smooth=25)
    for i in range(6): a = i * pi / 3 + .3; o = tube("nt", [(1.33 * math.cos(a) - .07 * math.sin(a), 1.33 * math.sin(a) + .07 * math.cos(a), -.002), (1.33 * math.cos(a), 1.33 * math.sin(a), -.002), (1.33 * math.cos(a) + .07 * math.sin(a), 1.33 * math.sin(a) - .07 * math.cos(a), -.002)], .03, "onyx", n=10)
