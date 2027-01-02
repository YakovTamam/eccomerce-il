# what people taste in each wine, as small things that turn in the air: out/f_<name>_<frame>.png, 16 frames that sway from side to side, see-through
import sys, os, time; from kit import *; import bmesh
t0 = time.time(); NF = int(os.environ.get("NF", 16)); reset(); scene(300, 300, int(os.environ.get("SPP", 48)), (0, -60, 14), (0, 0, 0), 165); S = bpy.context.scene; S.render.film_transparent = True; S.render.threads = 4; S.render.image_settings.color_mode = "RGBA"; S.cycles.max_bounces = 8; S.view_settings.exposure = -.55
def flat(n, col, rough=.5, **q): return principled(n, **{"Base Color": (*col, 1), "Roughness": rough, **q})
def skin(n, stops, sc, rough=.35, det=4, bu=0, bs=8, rot=None, **q):
    m, _ = principled(n, Roughness=rough, **q); N, L, b = nodes(m); v = coords(N, L); L(ramp(N, L, noise(N, L, v, sc, det, .4), stops), b.inputs["Base Color"])
    if bu: bump(N, L, noise(N, L, v, bs, 3), b, bu, .1)
SS = {"Subsurface Weight": .35, "Subsurface Scale": .5}
skin("plum", [(.35, (.055, .012, .05)), (.6, (.14, .025, .07)), (.8, (.24, .16, .26))], .5, .42, **SS); skin("pepper", [(.3, (.012, .009, .008)), (.7, (.07, .045, .03))], 2.5, .6, bu=1, bs=3); skin("pod", [(.3, (.022, .010, .006)), (.7, (.08, .035, .016))], 2, .35, bu=.5, bs=4); skin("berry", [(.3, (.50, .012, .012)), (.7, (.72, .05, .025))], .5, .25, **SS); flat("seed", (.75, .55, .18), .4); flat("leafg", (.10, .24, .05), .5); flat("stem", (.20, .16, .05), .6); skin("cherry", [(.3, (.22, .004, .012)), (.7, (.42, .015, .02))], .5, .12, **SS)
skin("rose", [(.3, (.62, .10, .14)), (.7, (.80, .30, .32))], .5, .6, **SS); skin("peach", [(.36, (.80, .38, .12)), (.5, (.80, .28, .10)), (.66, (.62, .07, .05))], .22, .65, 2, **{**SS, "Sheen Weight": .6}); skin("rasp", [(.3, (.55, .03, .07)), (.7, (.75, .10, .13))], .6, .35, **SS); skin("lemon", [(.3, (.85, .60, .05)), (.7, (.92, .72, .09))], .6, .38, bu=.6, bs=5, **SS); skin("apple", [(.3, (.26, .46, .05)), (.7, (.48, .64, .11))], .4, .2, **SS); flat("white", (.90, .84, .68), .6); skin("apricot", [(.3, (.88, .40, .06)), (.7, (.85, .26, .04))], .3, .6, **SS); skin("flesh", [(.3, (.92, .48, .08)), (.7, (.90, .38, .05))], .8, .35, **SS); skin("almond", [(.3, (.34, .14, .05)), (.7, (.56, .28, .12))], 1.2, .7, bu=.8, bs=3); skin("orange", [(.3, (.90, .32, .02)), (.7, (.92, .42, .04))], .5, .35, bu=.6, bs=5, **SS)
def pulp(n, a, b): skin(n, [(.3, a), (.7, b)], 1.5, .15, bu=.5, bs=2.5, **{"Subsurface Weight": .6, "Subsurface Scale": .6, "Coat Weight": .6})
pulp("pulpy", (.86, .62, .10), (.95, .80, .28)); pulp("pulpo", (.92, .30, .02), (.96, .48, .05)); pulp("pulpg", (.84, .16, .12), (.93, .32, .24))
def stone(rr, m, g, groove=.16, tip=.1, sc=(1, 1, 1)):      # plum, peach, apricot: a seam down one side, a dip at the top
    u = np.linspace(0, 2 * pi, 72, endpoint=False); rows = []
    for t in np.linspace(.001, pi - .001, 50): q = rr * (1 - groove * np.exp(-((np.angle(np.exp(1j * (u - 4.2)))) / .22) ** 2) * sin(t) - .26 * math.exp(-(t / .28) ** 2) + tip * math.exp(-((pi - t) / .2) ** 2)); rows.append(np.stack([q * sin(t) * np.cos(u), q * sin(t) * np.sin(u), q * cos(t)], 1))
    return loft("st", rows, m, smooth=180, mat=g @ S3(*sc))
def leaf(l, w, g, m="leafg", wave=0, n=16): u = np.linspace(.001, .999, n); return loft("lf", [np.stack([s * w * np.sin(pi * u ** .8) * (1 + wave * np.abs(np.sin(u * 30)) * abs(s)), u * l, l * (.28 * u - .42 * u * u) + abs(s) * .18 * w * np.sin(pi * u) + .04 * l * np.sin(u * 22) * abs(s) * .5], 1) for s in np.linspace(-1, 1, 9)], m, closed=False, smooth=180, mat=g)
def slice_(R_, rind, pl, n=10, th=1.1):      # a round slice: rind, white, and the chambers
    g = R(1.25, "X"); lathe("rd", [(R_ - .5, -th / 2), (R_ - .1, -th / 2), (R_, -th / 2 + .2), (R_, th / 2 - .2), (R_ - .1, th / 2), (R_ - .5, th / 2)], rind, 90, g); lathe("wh", [(0, -th / 2 + .03), (R_ - .15, -th / 2 + .03), (R_ - .15, th / 2 - .03), (0, th / 2 - .03)], "white", 90, g)
    for i in range(n):
        a0, a1 = 2 * pi * i / n + .05, 2 * pi * (i + 1) / n - .05; am = (a0 + a1) / 2; P = [(.35, am)] + [(R_ - .95, a) for a in np.linspace(a0 + .03, a1 - .03, 9)]
        for s in (-1, 1): z = s * (th / 2 - .03); V = [(r * cos(a), r * sin(a), z) for r, a in P]; cn = np.mean(V, 0) + (0, 0, s * .12); f = [(j, (j + 1) % len(V), len(V)) if s > 0 else ((j + 1) % len(V), j, len(V)) for j in range(len(V))]; mesh("pl", V + [tuple(cn)], f, pl, smooth=80, mat=g)
def strawberry(g, rr=3.6):
    f = lambda t: rr * (.95 * sin(t) ** .8 * (1 - .28 * (t / pi) ** 1.5)); z = lambda t: rr * 1.15 * cos(t) - (.25 * rr if t > 2 else 0) * (t - 2); q = np.linspace(.001, pi - .001, 50); lathe("sb", [(f(t), z(t)) for t in q][::-1], "berry", 72, g, smooth=180); k = 0
    for i in range(95): t = .35 + 2.45 * (i + .5) / 95; a = i * 2.39996; e = .05; nn = Vector((1, 0, -(f(t + e) - f(t - e)) / (z(t + e) - z(t - e)) if abs(z(t + e) - z(t - e)) > 1e-4 else 0)).normalized(); ball("sd", .17, "seed", g @ R(a, "Z") @ Tr(f(t) + .01, 0, z(t)) @ nn.to_track_quat("X", "Z").to_matrix().to_4x4() @ S3(.45, .75, 1.25), 10)
    [leaf(3.0, .6, g @ Tr(0, 0, rr * 1.1) @ R(a, "Z") @ R(-.15, "X")) for a in np.arange(9) * 2 * pi / 9]; tube("sm", [(0, 0, rr * 1.1), (.2, 0, rr * 1.5), (.7, 0, rr * 1.9)], .2, "leafg", n=8, mat=g)
def cherry(c, top): g = Tr(*c); stone(2.5, "cherry", g, .05, 0); p = np.array(c, float) + (0, 0, 2.0); m_ = (p + top) / 2 + np.array([(c[0] - top[0]) * .35, 0, 1.2]); q = np.linspace(0, 1, 20)[:, None]; tube("ch", (1 - q) ** 2 * p + 2 * q * (1 - q) * m_ + q * q * np.array(top, float), .13, "leafg", n=8)
def make(n):
    r = np.random.default_rng(len(n))
    if n == "plum": stone(4.6, "plum", R(.35, "Y"), .07, .06, (1, 1, 1.12)); tube("s", [(-.6, 0, 3.6), (-1.0, 0, 5.4), (-.8, 0, 6.2)], .2, "stem", n=8, mat=R(.5, "Y")); leaf(4.4, 1.3, R(.5, "Y") @ Tr(-.9, 0, 5.4) @ R(-1.2, "Z"))
    if n == "pepper": [eb(rr, "pepper", Tr(*p), (1, 1, .95), 40).modifiers.new("d", "DISPLACE").__setattr__("strength", 0) for p, rr in (((-3.4, 0, 1.6), 1.5), ((.6, -1, 3.4), 1.35), ((3.4, .6, .8), 1.55), ((-.6, 1, -.4), 1.4), ((1.6, -1.4, -3), 1.5), ((-3, .5, -3), 1.3))]
    if n == "vanilla": [tube("v", [(x + .5 * sin(t * 2.2 + k), .6 * sin(t + k), 6.2 * t) for t in np.linspace(-1, 1, 30)], np.interp(np.linspace(0, 1, 30), (0, .08, .9, 1), (.15, .46, .42, .15)), "pod", n=10, mat=R(a, "Y")) for x, a, k in ((-.5, .55, 0), (.5, .25, 2), (.2, .9, 4))]
    if n == "strawberry": strawberry(R(.3, "Y"), 3.6)
    if n == "cherry": cherry((-2.5, 0, -2.4), (.4, 0, 5.4)); cherry((2.7, .6, -3.1), (.4, 0, 5.4)); leaf(4.2, 1.2, Tr(.4, 0, 5.2) @ R(-1.1, "Z"))
    if n == "rose":
        for k, (x, y, z, a, b) in enumerate(((-2.4, 0, 1.5, .2, .4), (2.2, .5, 2.6, 2.4, -.5), (.2, -.6, -2.2, 4.1, .9), (3.4, 0, -2.4, 5.3, .1))): u = np.linspace(-1, 1, 17); loft("pt", [np.stack([2.9 * u * math.sqrt(max(0, 1 - (v * .92) ** 2)) * (1 + .1 * v), np.full(17, 2.9 * v), .32 * 2.9 * (u * u + .7 * v * v) + .12 * np.sin(u * 5 + v * 3 + k)], 1) for v in np.linspace(-1, 1, 15)], "rose", closed=False, smooth=180, mat=Tr(x, y, z) @ R(a, "Z") @ R(1.1 + b, "X") @ R(b, "Y"))
    if n == "peach": stone(4.9, "peach", R(.3, "Y"), .10, .07); tube("s", [(0, 0, 3.4), (.2, 0, 4.8)], .28, "stem", n=8, mat=R(.3, "Y")); leaf(5, 1.1, R(.3, "Y") @ Tr(0, 0, 4.2) @ R(-1.3, "Z"))
    if n == "grapefruit": slice_(5.4, "apricot", "pulpg", 11, 1.3)
    if n == "raspberry":
        for cx, cz, s in ((-2.2, 1.4, 1.), (2.6, -1.8, .9)):
            g = Tr(cx, 0, cz) @ R(.4 * (1 if cx < 0 else -1), "Y") @ S3(s, s, s); i = 0
            for t in np.linspace(.35, 2.9, 8):
                R0 = 2.5 * sin(min(t, 1.9) if t < 1.9 else t * .82 + .34) ** .9; m_ = max(3, int(2 * pi * R0 / 1.12)); [ball("rb", .66, "rasp", g @ Tr(R0 * cos(a), R0 * sin(a), 2.9 * cos(t)), 20) for a in np.arange(m_) * 2 * pi / m_ + i * .3]; i += 1
            ball("rc", 2.1, "rasp", g, 24); [leaf(1.9, .4, g @ Tr(0, 0, 2.9) @ R(a, "Z")) for a in np.arange(5) * 2 * pi / 5]
    if n == "lemon": g = R(.9, "Y"); lathe("lm", [(0, -5.6), (.5, -5.5), (.9, -4.9), (2.2, -4.0), (3.4, -2.2), (3.75, 0), (3.4, 2.2), (2.2, 4.0), (1.0, 4.8), (.7, 5.2), (0, 5.3)], "lemon", 80, g, smooth=180).modifiers.new("s", "SUBSURF").levels = 1; leaf(5, 1.3, g @ Tr(0, 0, 5) @ R(-1.5, "Z"))
    if n == "apple": u = np.linspace(.001, pi - .001, 60); lathe("ap", [(4.9 * sin(t) * (1 + .05 * cos(t)), 4.5 * cos(t) * (1 - .0 * t) - 1.5 * math.exp(-(t / .42) ** 2) + .9 * math.exp(-((pi - t) / .35) ** 2)) for t in u][::-1], "apple", 90, R(.25, "Y"), smooth=180); tube("s", [(0, 0, 2.9), (.1, 0, 4.4), (.6, 0, 5.7)], .19, "stem", n=8, mat=R(.25, "Y")); leaf(4.2, 1.2, R(.25, "Y") @ Tr(.2, 0, 4.7) @ R(-1.3, "Z"))
    if n == "mint": g = R(.25, "Y"); tube("s", [(0, 0, -5.5), (.2, 0, 0), (0, 0, 4.5)], .2, "leafg", n=8, mat=g); [leaf(l, l * .34, g @ Tr(0, 0, z) @ R(a + s * pi / 2, "Z") @ R(.35, "X"), wave=.10, n=40) for z, l, a in ((-3, 4.8, .2), (0, 4.6, 1.7), (2.6, 3.6, .3), (4.2, 2.3, 1.8)) for s in (-1, 1)]
    if n == "apricot":
        g = Tr(-1.6, 0, .6) @ R(1.15, "X") @ R(.2, "Y"); a = np.linspace(0, pi / 2, 20); lathe("ah", [(0, .25), (3.9, .12), (4.15, 0)] + [(4.2 * cos(t), -4.0 * sin(t)) for t in a[1:]], "flesh", 80, g, smooth=40); lathe("as", [(4.14, .02)] + [(4.24 * cos(t), -4.04 * sin(t)) for t in a], "apricot", 80, g, smooth=80); eb(1.9, "almond", g @ Tr(0, 0, .3), (1.15, .9, .55), 40); stone(2.6, "apricot", Tr(4.2, 1.5, -3.2) @ R(.5, "Y"), .12, .05)
    if n == "orange": slice_(5.2, "orange", "pulpo", 10, 1.2)
    if n == "almond": [lathe("al", [(1.75 * sin(t) ** .85 * (1 - .32 * cos(t)) + .001, 3.2 * cos(t)) for t in np.linspace(.001, pi - .001, 40)][::-1], "almond", 60, Tr(x, 0, z) @ R(a, "Y") @ S3(1, .55, 1), smooth=180) for x, z, a in ((-2.9, 1.4, .5), (2.1, 2.4, -.7), (.9, -2.9, 1.5))]
NAMES = "plum pepper vanilla strawberry cherry rose peach grapefruit raspberry lemon apple mint apricot orange almond".split()
l = bpy.data.lights.new("s", "SUN"); l.energy = 9; l.color = (1, .72, .44); l.angle = .05; o = link(bpy.data.objects.new("s", l)); o.rotation_euler = Vector((.62, .05, -.62)).to_track_quat("-Z", "Y").to_euler(); area(40, 40, (20, -50, 20), (0, 0, 0), 17000, (1, .93, .85)); area(20, 40, (-30, 30, 10), (0, 0, 0), 22000, (1, .80, .55)); bg = S.world.node_tree.nodes["Background"]; bg.inputs[0].default_value = (.95, .85, .72, 1); bg.inputs[1].default_value = .4; KEEP = set(bpy.data.objects)
for n in (sys.argv[1].split(",") if len(sys.argv) > 1 else NAMES):
    make(n); E = bpy.data.objects.new("e", None); link(E)
    for o in list(bpy.data.objects):
        if o not in KEEP and o is not E: o.parent = E
    for f in range(NF):
        fn = os.path.abspath(f"out/f_{n}_{f}.png")
        if not os.path.exists(fn): a = -1 + 2 * f / max(1, NF - 1); E.rotation_euler = (.10 * a, .06 * a, .62 * a); shoot(fn)
    [bpy.data.objects.remove(o, do_unlink=True) for o in list(bpy.data.objects) if o not in KEEP]; print("DONE", n, round(time.time() - t0), flush=True)
