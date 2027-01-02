# a stone house at dusk, and the candles on its table. In centimetres, the table top is z=0. Every light is its own picture, and the site adds them up.
# python room.py look out.png [light,light..] | light <name> out.exr | mask out.png | geo
import sys, os, time, json; from kit import *
t0 = time.time(); W, H = 2880, 1800; F, OX, HY, DIST, EYE = 3000., 950, 560, 120., 42.; SP = int(os.environ.get("SPP", 48)); K = float(os.environ.get("K", .6667)); reset(); scene(W, H, SP, (0, -DIST, EYE), (0, 0, EYE), 36 * F / W); S = bpy.context.scene; c = S.camera; rb = S.render; rb.threads = int(os.environ.get("CYT", 4)); cd = c.data; cd.sensor_width = 100; cd.lens = 100 * F / W; cd.shift_x = .5 - OX / W; cd.shift_y = (HY - H / 2) / W; cd.clip_end = 90000
cd.dof.use_dof = True; cd.dof.focus_distance = 122; cd.dof.aperture_fstop = cd.lens / 1000 / 2.0 if cd.lens / 2000 >= .1 else .1; rb.resolution_x, rb.resolution_y = round(W * K), round(H * K); S.cycles.max_bounces = 10; S.cycles.diffuse_bounces = 5; S.cycles.transmission_bounces = 10; S.cycles.transparent_max_bounces = 16; S.cycles.sample_clamp_indirect = 4
proj = lambda x, y, z: [round(OX + F * x / (y + DIST), 1), round(HY - F * (z - EYE) / (y + DIST), 1), round(F / (y + DIST), 2)]
def flat(n, col, rough=.8, **q): return principled(n, **{"Base Color": (*col, 1), "Roughness": rough, **q})
def cloudy(n, a, b, sc=.05, rough=.85, bu=.4, d=.6, det=8, bs=None, **q):
    m, _ = principled(n, Roughness=rough, **q); N, L, b_ = nodes(m); v = coords(N, L); z = noise(N, L, v, sc, det, .6); L(ramp(N, L, z, [(.35, a), (.65, b)]), b_.inputs["Base Color"]); bump(N, L, noise(N, L, v, bs or sc * 3, det, .3), b_, bu, d)
def grain(n, a, b, rough=.4, sc=(.05, 1, 1), s=.35, bu=.25, coat=.15): m, _ = principled(n, **{"Roughness": rough, "Coat Weight": coat}); N, L, q = nodes(m); z = noise(N, L, coords(N, L, sc), s, 9, 1.4); L(ramp(N, L, z, [(.3, a), (.48, b), (.60, tuple(v * .62 for v in b)), (.74, b)]), q.inputs["Base Color"]); bump(N, L, z, q, bu, .12)
box = lambda a, b, m, r=.4: rbox(b[0] - a[0], b[1] - a[1], b[2] - a[2], m, Tr((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, a[2]), min(r, *(abs(b[i] - a[i]) * .45 for i in range(3))), 3)
def archwall(xa, xb, z0, H, ops, y, th, m):
    V, F_ = [], []
    def hexa(x0, x1, za0, za1, zb0, zb1): n = len(V); V.extend([(x0, y, za0), (x1, y, za1), (x1, y, zb1), (x0, y, zb0), (x0, y + th, za0), (x1, y + th, za1), (x1, y + th, zb1), (x0, y + th, zb0)]); F_.extend([(n, n + 1, n + 2, n + 3), (n + 5, n + 4, n + 7, n + 6), (n + 4, n + 5, n + 1, n), (n + 3, n + 2, n + 6, n + 7)])
    x = xa
    for x0, x1, si, sp in ops:
        hexa(x, x0, z0, z0, H, H); r = (x1 - x0) / 2; cx = (x0 + x1) / 2; hexa(x0, x1, z0, z0, si, si); q = -np.cos(np.linspace(0, pi, 65)) * r + cx; z = sp + np.sqrt(np.maximum(0, r * r - (q - cx) ** 2))
        for i in range(64): hexa(q[i], q[i + 1], z[i], z[i + 1], H, H)
        mesh("jam", [(x0, y, si), (x0, y + th, si), (x0, y + th, sp), (x0, y, sp), (x1, y, si), (x1, y + th, si), (x1, y + th, sp), (x1, y, sp)], [(0, 1, 2, 3), (5, 4, 7, 6)], m); x = x1
    hexa(x, xb, z0, z0, H, H); mesh("wall", V, F_, m, smooth=None)
# ---- materials
cloudy("lime", (.50, .42, .33), (.64, .55, .44), .045, .95, .9, 1.1, 9, .10); cloudy("rock", (.34, .27, .20), (.56, .46, .35), .12, .9, 1., 1.2, 9, .22); grain("oak", (.055, .024, .011), (.20, .095, .045), .42); grain("dark", (.030, .013, .007), (.095, .042, .020), .5); cloudy("linen", (.50, .44, .36), (.60, .53, .44), .8, .95, .5, .06, 4, 3.5, **{"Sheen Weight": .4}); cloudy("clay", (.33, .14, .075), (.45, .21, .12), .3, .8, .3, .1)
cloudy("glaze", (.14, .17, .16), (.26, .29, .26), .25, .32, .15, .1, **{"Coat Weight": .3}); flat("iron", (.035, .032, .030), .5, **{"Metallic": .6}); flat("brass", (.80, .53, .22), .24, **{"Metallic": 1.}); flat("wick", (.60, .55, .46), .9); flat("char", (.015, .012, .010), .9); flat("paper", (.66, .61, .53), .8); flat("card", (.80, .76, .68), .8); flat("ribbon", (.30, .060, .045), .5, **{"Sheen Weight": .5}); flat("green", (.055, .085, .040), .5); flat("head", (.35, .035, .022), .7); flat("stick", (.62, .44, .25), .8)
flat("cup", (.74, .69, .61), .35, **{"Coat Weight": .2}); flat("wax", (.80, .76, .69), .42, **{"Subsurface Weight": .75, "Subsurface Scale": 1.0, "Subsurface Radius": (1.5, .85, .45), "Coat Weight": .15, "Coat Roughness": .3})
m, b = principled("glass", **{"Base Color": (1, 1, 1, 1), "Roughness": 0, "Transmission Weight": 1, "IOR": 1.18}); N, L, b = nodes(m); lp = N("ShaderNodeLightPath"); tp = N("ShaderNodeBsdfTransparent"); tp.inputs[0].default_value = (.95, .96, .95, 1); mx = N("ShaderNodeMixShader"); mm = N("ShaderNodeMath"); mm.operation = "MAXIMUM"; L(lp.outputs["Is Shadow Ray"], mm.inputs[0]); L(lp.outputs["Is Diffuse Ray"], mm.inputs[1]); L(mm.outputs[0], mx.inputs[0]); L(b.outputs[0], mx.inputs[1]); L(tp.outputs[0], mx.inputs[2]); L(mx.outputs[0], m.node_tree.nodes["Material Output"].inputs[0])
WAX, LIGHTS, FL = {}, {}, {}      # what can be coloured, what gives light, where the flames stand
def flame(k, x, y, z, e, s=1., r=.55): l = bpy.data.lights.new(k, "POINT"); l.energy = e; l.color = (1, .47, .155); l.shadow_soft_size = r; l.use_nodes = True; lt = l.node_tree; ff = lt.nodes.new('ShaderNodeLightFalloff'); ff.inputs[0].default_value = 1; ff.inputs[1].default_value = 60; lt.links.new(ff.outputs[0], lt.nodes['Emission'].inputs[1]); l.energy = e * 42; o = link(bpy.data.objects.new(k, l)); o.location = (x, y, z + 1.5 * s); o.visible_camera = False; LIGHTS.setdefault(k, []).append(o); FL.setdefault(k, []).append([*proj(x, y, z), s])
def wick(x, y, z, h=1.0): tube("wk", [(x, y, z - .4), (x + .02, y, z + h * .5), (x + .10, y, z + h)], .11, "wick", n=8); tube("wk", [(x + .06, y, z + h * .7), (x + .12, y, z + h + .06)], .125, "char", n=8)
def own(k, o): WAX.setdefault(k, []).append(o); return o
def pillar(k, x, y, z, r, h, e, s=1.1):
    a = np.linspace(0, pi / 2, 8); pr = [(0, 0), (r - .25, 0), (r, .25)] + [(r + .02 * sin(q * 9), q * h) for q in (.2, .4, .6, .8)] + [(r, h - .35)] + [(r - .35 * (1 - cos(q)), h - .35 + .35 * sin(q)) for q in a] + [(r - .6, h - .05), (r * .6, h - .38), (r * .25, h - .55), (0, h - .58)]
    own(k, lathe("px", pr, "wax", 90, Tr(x, y, z), smooth=60)); wick(x, y, z + h - .58, 1.15); flame(k, x + .05, y, z + h + .45, e, s)
# ---- the room
WY = 86; archwall(-190, 190, -80, 130, [(-38, 4, 9, 50), (20, 46, 31, 45)], WY, 34, "lime")
box((-46, WY - 3, 5.2), (12, WY + 36, 9), "rock", 1.2)      # the sill
for cx, r, sp, n in ((-17, 21, 50, 11), (33, 13, 45, 9)):      # the stones of the arches
    for i in range(n): a0, a1 = pi * i / n + .012, pi * (i + 1) / n - .012; d = rng.uniform(7, 9.5) if r > 15 else rng.uniform(4.6, 6); P = [(cx + q * cos(v), yy, sp + q * sin(v)) for yy in (WY - rng.uniform(.9, 1.8), WY + 8) for q, v in ((r - .4, a0), (r + d, a0), (r + d, a1), (r - .4, a1))]; o = mesh("vs", P, [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], "rock", smooth=50); q = o.modifiers.new("b", "BEVEL"); q.width = .8; q.segments = 3
    z = sp - .4
    while z > (9 if r > 15 else 31) + 3:
        h = rng.uniform(7, 11) if r > 15 else rng.uniform(4, 5.5); h = min(h, z - (9 if r > 15 else 31)); [box((cx + s * (r + (rng.uniform(6, 11) if s > 0 else 0)) - (0 if s > 0 else rng.uniform(6, 11)) if s < 0 else cx + r - .4, WY - rng.uniform(.9, 1.8), z - h + .3), (cx - r + .4 if s < 0 else cx + r + rng.uniform(5, 9), WY + 8, z), "rock", .8) for s in (-1, 1)]; z -= h
mesh("nb", [(16, WY + 20, 28), (50, WY + 20, 28), (50, WY + 20, 62), (16, WY + 20, 62)], [(0, 1, 2, 3)], "lime"); box((17, WY - 1.5, 29), (49, WY + 24, 31), "rock", .6)
box((-190, WY - 24, 99), (190, WY - 4, 116), "dark", 1.5); [box((x, -160, 104), (x + 13, WY, 118), "dark", 1.5) for x in (-92, 30, 148)]; mesh("ce", [(-190, -200, 119), (190, -200, 119), (190, WY, 119), (-190, WY, 119)], [(0, 1, 2, 3)], "dark"); mesh("fl", [(-190, -200, -76), (190, -200, -76), (190, WY, -76), (-190, WY, -76)], [(0, 1, 2, 3)], "rock")
[mesh("sw", [(x, -200, -80), (x, WY, -80), (x, WY, 130), (x, -200, 130)], [(0, 1, 2, 3)], "lime") for x in (-120, 150)]
for a, b_ in (((-38, WY + 24, 9), (-35.6, WY + 27, 73)), ((1.6, WY + 24, 9), (4, WY + 27, 73)), ((-18.2, WY + 24, 9), (-15.8, WY + 27, 73)), ((-38, WY + 24, 9), (4, WY + 27, 11.6)), ((-38, WY + 24, 46), (4, WY + 27, 48))): box(a, b_, "dark", .4)
# what is outside: the last light, hills, a village that turns on its lamps
def em(n, col, e): m, _ = principled(n); N, L, b = nodes(m); q = N("ShaderNodeEmission"); q.inputs[0].default_value = (*col, 1); q.inputs[1].default_value = e; L(q.outputs[0], m.node_tree.nodes["Material Output"].inputs[0]); return q
q = em("sky", (1, 1, 1), 1.0); m = M["sky"]; N, L, b = nodes(m); tc = N("ShaderNodeTexCoord"); sx = N("ShaderNodeSeparateXYZ"); L(tc.outputs["Generated"], sx.inputs[0]); L(ramp(N, L, sx.outputs[2], [(.36, (.62, .30, .20)), (.43, (.42, .30, .34)), (.52, (.15, .21, .40)), (.75, (.045, .085, .23))]), q.inputs[0]); mesh("sk", [(-9000, 9000, -3000), (9000, 9000, -3000), (9000, 9000, 5000), (-9000, 9000, 5000)], [(0, 1, 2, 3)], "sky")
em("hill0", (.085, .10, .19), 1); em("hill1", (.040, .050, .095), 1); em("hill2", (.014, .019, .034), 1); em("lamp", (1, .56, .20), 9)
def hill(y, z, amp, m, seed): r = np.random.default_rng(seed); xs = np.linspace(-.55 * y, .35 * y, 120); zs = z + amp * sum(np.sin(xs / y * f + r.uniform(0, 6)) / (1 + f * .12) for f in (5, 11, 23, 47)); mesh("hl", [(x, y, v) for x, v in zip(xs, zs)] + [(x, y, -4000) for x in xs], [(i, i + 120, i + 121, i + 1) for i in range(119)], m); return lambda x: float(np.interp(x, xs, zs))
hill(8000, 120, 230, "hill0", 2); h1 = hill(5000, -60, 190, "hill1", 5); hill(1500, -45, 26, "hill2", 9); r_ = np.random.default_rng(4)
for _ in range(46): x = r_.normal(-720, 330); ball("lm", r_.uniform(5, 9), "lamp", Tr(x, 4900, h1(x) - r_.uniform(15, 210)), 8)
# ---- the table and what is on it
for i, y in enumerate(np.linspace(-42, 30, 5)): box((-78, y, -5), (112, y + 14.25, 0), "oak", .35).location.x += i * 7
n = 170; X, Y = np.meshgrid(np.linspace(-70, 84, n), np.linspace(-15, 25, 90), indexing="ij"); Z = .28 + .10 * np.sin(X * .21 + 1.3 * np.sin(Y * .11)) * np.sin(Y * .16 + .05 * X) ** 2 + .22 * np.exp(-((Y - 6 - 3 * np.sin(X * .06)) / 1.1) ** 2) * (np.sin(X * .05 + 1) > .2); mesh("run", np.stack([X, Y + .5 * np.sin(X * .09), Z], 2).reshape(-1, 3), [(i * 90 + j, (i + 1) * 90 + j, (i + 1) * 90 + j + 1, i * 90 + j + 1) for i in range(n - 1) for j in range(89)], "linen", smooth=180).modifiers.new("s", "SOLIDIFY").thickness = .22
T = .38
def stick(x, y, h): lathe("cs", [(0, 0), (4.6, 0), (4.9, .25), (4.7, .7), (3.2, 1.1), (1.4, 1.9), (.85, 2.8), (.75, h * .45), (1.25, h * .5), (1.35, h * .55), (.8, h * .6), (.7, h - 2.6), (1.2, h - 2.1), (2.5, h - 1.9), (2.6, h - 1.6), (1.6, h - 1.4), (1.5, h), (1.15, h), (1.15, h - 1.2), (0, h - 1.2)], "brass", 90, Tr(x, y, T), smooth=50)
for x, y, h in ((-26, 17, 13), (-15, 23, 17.5)): stick(x, y, h); z = T + h - 1.2; own("taper", lathe("tp", [(0, 0), (1.12, 0), (1.10, 6), (1.02, 14), (.90, 21), (.72, 22.4), (.3, 23), (0, 23.05)], "wax", 60, Tr(x, y, z), smooth=70)); wick(x, y, z + 23, .9); flame("taper", x + .05, y, z + 23.6, 190, 1.15)
pillar("tall", -3.5, 11, T, 3.9, 18, 330, 1.25); pillar("short", 6.5, 3, T, 3.9, 9, 300, 1.15)
g = Tr(-24.5, -4, T); lathe("jg", [(0, 0), (4.2, 0), (4.5, .35), (4.5, 9.2), (4.42, 9.3), (4.28, 9.2), (4.28, 1.0), (4.0, .7), (0, .7)], "glass", 100, g, smooth=50); own("jar", lathe("jw", [(0, .74), (3.9, .74), (4.22, 1.1), (4.22, 5.6), (4.1, 5.52), (2, 5.4), (0, 5.38)], "wax", 90, g, smooth=50)); wick(-24.5, -4, T + 5.38); flame("jar", -24.45, -4, T + 6.3, 300, 1.1)
g = Tr(-9, -6, T); lathe("bw", [(0, 0), (4.2, 0), (4.4, .5), (6.6, 2.3), (7.8, 4.6), (8.0, 5.5), (7.8, 5.6), (7.5, 5.3), (7.3, 4.6), (0, 4.0)], "glaze", 110, g, smooth=60); own("bowl", lathe("bx", [(0, 4.55), (5, 4.6), (7.2, 4.72), (7.28, 4.62)], "wax", 90, g, smooth=60)); [(wick(-9 + 3.5 * cos(a), -6 + 3.0 * sin(a), T + 4.6, .8), flame("bowl", -8.95 + 3.5 * cos(a), -6 + 3.0 * sin(a), T + 5.4, 120, .85)) for a in (-1.2, .95, 3.0)]
# in the window a lantern, in the niche five small ones
x, y, z = -8, WY + 9, 9; lathe("lb", [(0, 0), (7.2, 0), (7.2, .8), (6.6, 1.2), (0, 1.2)], "iron", 8, Tr(x, y, z), smooth=20); [tube("lp", [(x + 6.3 * cos(a), y + 6.3 * sin(a), z + 1), (x + 6.3 * cos(a), y + 6.3 * sin(a), z + 19)], .42, "iron", n=8) for a in np.arange(8) * pi / 4]; lathe("lg", [(5.9, 1.2), (5.9, 19)], "glass", 8, Tr(x, y, z), smooth=20).modifiers.new("s", "SOLIDIFY").thickness = .2; lathe("lr", [(7.4, 18.8), (7.2, 19.6), (3.4, 23.5), (2.6, 23.8), (2.4, 25.5), (0, 26)], "iron", 8, Tr(x, y, z), smooth=20); tube("lh", [(x + 4.2 * cos(a), y, z + 27 + 4.2 * sin(a)) for a in np.linspace(-.5, pi + .5, 30)], .32, "iron", n=8, up=(0, 1, 0)); pillar("lantern", x, y, z + 1.2, 3.3, 9.5, 420, 1.1)
for i, x in enumerate((23.6, 28.2, 33.1, 37.8, 42.6)): yy = WY + (4.5, 9, 5, 9.5, 4.8)[i]; g = Tr(x, yy, 31); own("niche", lathe("tc", [(0, 0), (1.5, 0), (2.05, .9), (2.2, 2.3), (2.05, 2.35), (1.9, 1.9), (0, 1.9)], "cup", 48, g)); own("niche", lathe("tx", [(0, 1.98), (1.93, 2.02)], "wax", 40, g)); wick(x, yy, 32.95, .5); flame("niche", x + .05, yy, 33.4, 62, .75)
# the gift box, its card, the matches, a little green
g = Tr(22.5, 9, T) @ R(-.16, "Z"); own("box", rbox(17, 12, 7.4, "paper", g, .25, 3)); own("box", rbox(17.6, 12.6, 3.1, "paper", g @ Tr(0, 0, 5.6), .25, 3)); [rbox(w, d, 8.84, "ribbon", g @ Tr(x, y, -.03), .1, 2) for w, d, x, y in ((1.5, 12.8, -2.5, 0), (17.8, 1.5, 0, 0))]
for s in (-1, 1): a = np.linspace(0, 2 * pi, 40); P = [(-2.5 + s * (2.5 - 2.5 * cos(v)), 0 + .9 * sin(v) * .4, 8.9 + 1.7 * sin(v) * (1 if s else 1) * .8 + .9 * (1 - cos(v)) * .5) for v in a]; n = len(P); mesh("bow", [(p[0], p[1] + w, p[2]) for p in P for w in (-.7, .7)], [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(n - 1)], "ribbon", smooth=180, mat=g).modifiers.new("s", "SOLIDIFY").thickness = .08
ball("kn", .8, "ribbon", g @ Tr(-2.5, 0, 9.1) @ S3(1, 1.1, .7), 24)
CARD = Tr(24.5, -4.2, T) @ R(-.10, "Z") @ R(-.30, "X"); rbox(12.5, .14, 7.4, "card", CARD, .05, 2); card = [proj(*(CARD @ Vector((x, -.08, z)))) for x, z in ((-5.9, 7.0), (5.9, 7.0), (5.9, .5), (-5.9, .5))]
g = Tr(10.5, -9.5, 0) @ R(.35, "Z"); rbox(5.6, 3.6, 1.5, "paper", g, .08, 2); rbox(5.62, .10, 1.1, "dark", g @ Tr(0, -1.8, .2), .02, 1); rbox(3.4, 2.0, .06, "ribbon", g @ Tr(0, 0, 1.48), .02, 1)
for x, y, a in ((16.8, -12.2, .5), (18.2, -11.0, .15)): h = Tr(x, y, .16) @ R(a, "Z"); rbox(4.6, .24, .22, "stick", h, .03, 1); ball("mh", .24, "head", h @ Tr(2.35, 0, .11) @ S3(1.5, 1, 1), 14)
def leaf(l, m, g, w=.18, bend=.2): u = np.linspace(0, 1, 14); rows = [np.stack([s * w * l * np.sin(pi * u ** .85) ** .9, u * l, bend * l * (u - u * u * 1.5) + abs(s) * .08 * l * np.sin(pi * u)], 1) for s in np.linspace(-1, 1, 7)]; return loft("leaf", rows, m, closed=False, smooth=180, mat=g)
def sprig(x, y, a, l, seed): r = np.random.default_rng(seed); g = Tr(x, y, T + .3) @ R(a, "Z"); tube("sp", [(0, 0, 0), (l * .3, .6, .5), (l * .7, -.4, .7), (l, .5, .4)], np.linspace(.17, .06, 4), "stick", n=7, mat=g); [leaf(r.uniform(2.6, 3.9), "green", g @ Tr(l * q, .1, .5) @ R(s * r.uniform(.5, 1.0) - pi / 2, "Z") @ R(r.uniform(-.1, .4), "X")) for q in np.linspace(.1, 1, 11) for s in (-1, 1)]
sprig(-37, 4, .25, 13, 1); sprig(33, -12, 2.9, 12, 2); sprig(-20, 9, .1, 11, 3)
# under the words, quiet things: a shelf with jars, herbs on the beam
box((62, WY - 15, 36), (118, WY, 38.5), "dark", .5); [lathe("jr", [(0, 0), (r * .7, 0), (r, h * .35), (r * .9, h * .7), (r * .5, h * .85), (r * .55, h), (r * .45, h), (0, h * .8)], m, 60, Tr(x, WY - 8, 38.5)) for x, r, h, m in ((70, 5, 15, "clay"), (83, 6, 11, "glaze"), (96, 4, 18, "lime"), (108, 5.5, 13, "clay"))]
for j, x in enumerate((-60, -51, 54)):
    r = np.random.default_rng(j); tube("st", [(x, WY - 14, 99), (x, WY - 14, 88)], .3, "stick", n=6); [(tube("hb", [(x, WY - 14, 88), (x + a * .5, WY - 14 + b * .5, 78), (x + a, WY - 14 + b, 66 - j * 2)], .12, "stick", n=5), [leaf(r.uniform(2.5, 4), "green", Tr(x + a * q, WY - 14 + b * q, 88 - 22 * q) @ R(r.uniform(0, 6), "Z") @ R(-1.0, "X"), .22) for q in np.linspace(.35, 1, 7)]) for a, b in r.normal(0, 3.2, (9, 2))]
# ---- the light that is there before anybody lights anything
DUSK = [area(46, 60, (-17, WY + 40, 46), (-5, 0, 0), 30000, (.34, .50, 1)), area(120, 70, (-90, -130, 90), (0, 20, 5), 52000, (.40, .52, 1)), area(20, 90, (-118, -10, 50), (0, 10, 0), 16000, (.42, .55, 1))]; bg = S.world.node_tree.nodes["Background"]; bg.inputs[0].default_value = (.30, .42, .9, 1); bg.inputs[1].default_value = .03; NIGHT = [o for o in bpy.data.objects if o.data and o.type == "MESH" and o.data.materials and o.data.materials[0].name in ("sky", "hill0", "hill1", "hill2", "lamp")]
def only(names):
    d = "dusk" in names; [setattr(o, "hide_render", not d) for o in DUSK]; bg.inputs[1].default_value = .03 * d; [setattr(o, "hide_render", k not in names) for k, v in LIGHTS.items() for o in v]
    for n, e in (("sky", 1.), ("hill0", 1), ("hill1", 1), ("hill2", 1), ("lamp", 9)): [setattr(q.inputs[1], "default_value", e * d) for q in M[n].node_tree.nodes if q.type == "EMISSION"]
json.dump(dict(flames=FL, card=card, boxes={k: [min(v) for v in ()] for k in ()}), open("out/geo.json", "w"))
NAMES = ["dusk"] + list(LIGHTS); a = sys.argv[1]
if a == "look": only(sys.argv[3].split(",") if len(sys.argv) > 3 else NAMES); shoot(os.path.abspath(sys.argv[2]))
if a == "light":
    rb.image_settings.file_format = "OPEN_EXR"; rb.image_settings.color_depth = "16"
    for n in sys.argv[2].split(","):
        f = os.path.abspath(f"out/L_{n}.exr")
        if not os.path.exists(f): only([n]); shoot(f); print("DONE", n, round(time.time() - t0), flush=True)
if a == "mask":      # which wax is where: one grey step for each
    S.cycles.samples = 16; S.cycles.use_denoising = False; S.view_settings.view_transform = "Raw"; S.view_settings.look = "None"; flat("black", (0, 0, 0)); em("black", (0, 0, 0), 0); ks = list(WAX); only([]); S.cycles.max_bounces = 0
    for o in bpy.data.objects:
        if o.type == "MESH": o.data.materials[0] = M["black"]; o.hide_render = o.name.startswith(("jg", "lg"))
    rb.image_settings.color_mode = "BW"
    for k in ks:
        em("on", (1, 1, 1), 1); [o.data.materials.__setitem__(0, M["on"]) for o in WAX[k]]; shoot(os.path.abspath(f"out/M_{k}.png")); [o.data.materials.__setitem__(0, M["black"]) for o in WAX[k]]
print("TIME", round(time.time() - t0))
