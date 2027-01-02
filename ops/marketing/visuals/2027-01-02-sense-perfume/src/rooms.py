# the four rooms around the table, in metres, each seen from the middle of the table: a quarter of the circle each. python rooms.py <0..3> out/room_k.exr. The room looks along +Y; a wooden post stands where two rooms meet
import sys, os, time; from kit import *
t0 = time.time(); k = int(sys.argv[1]); SP = int(os.environ.get("SPP", 48)); PPD = float(os.environ.get("PPD", 32)); reset(); scene(100, 100, SP, (0, 0, .85), (0, 5, .85), 30); S = bpy.context.scene; c = S.camera; rb = S.render; rb.threads = int(os.environ.get("CYT", 4)); rng = np.random.default_rng(20 + k)
c.data.type = "PANO"; c.data.panorama_type = "EQUIRECTANGULAR"; c.data.clip_start = .02; c.data.clip_end = 900; rb.resolution_x, rb.resolution_y = round(360 * PPD), round(180 * PPD); rb.use_border = rb.use_crop_to_border = True; rb.border_min_x, rb.border_max_x, rb.border_min_y, rb.border_max_y = .375, .625, 50 / 180, 135 / 180      # 90 degrees wide, from 40 below to 45 above
S.cycles.max_bounces = 8; S.cycles.diffuse_bounces = 4; S.cycles.transparent_max_bounces = 16; bg = S.world.node_tree.nodes["Background"]
def flat(n, col, rough=.8, **q): return principled(n, **{"Base Color": (*col, 1), "Roughness": rough, **q})
def cloudy(n, a, b, sc=1.2, rough=.85, bu=.2, det=8): m, _ = principled(n, Roughness=rough); N, L, q = nodes(m); z = noise(N, L, coords(N, L), sc, det, .6); L(ramp(N, L, z, [(.35, a), (.65, b)]), q.inputs["Base Color"]); bump(N, L, z, q, bu, .02)
def grain(n, a, b, rough=.35, sc=(1, 1, .08), s=14): m, _ = principled(n, **{"Roughness": rough, "Coat Weight": .2}); N, L, q = nodes(m); z = noise(N, L, coords(N, L, sc), s, 7, 1.2); L(ramp(N, L, z, [(.3, a), (.5, b), (.62, tuple(v * .75 for v in b)), (.74, b)]), q.inputs["Base Color"]); bump(N, L, z, q, .1, .004)
def em(n, col, e): m, _ = principled(n); N, L, b = nodes(m); q = N("ShaderNodeEmission"); q.inputs[0].default_value = (*col, 1); q.inputs[1].default_value = e; L(q.outputs[0], m.node_tree.nodes["Material Output"].inputs[0])
def sky(n, stops, e, y=60, w=200, z0=-40, z1=70):      # a far screen, its colour goes by height
    m, _ = principled(n); N, L, b = nodes(m); t = N("ShaderNodeTexCoord"); s = N("ShaderNodeSeparateXYZ"); L(t.outputs["Generated"], s.inputs[0]); q = N("ShaderNodeEmission"); q.inputs[1].default_value = e; L(ramp(N, L, s.outputs[2], stops), q.inputs[0]); L(q.outputs[0], m.node_tree.nodes["Material Output"].inputs[0]); mesh("sky", [(-w, y, z0), (w, y, z0), (w, y, z1), (-w, y, z1)], [(0, 1, 2, 3)], n)
box = lambda a, b, m, r=.006: rbox(b[0] - a[0], b[1] - a[1], b[2] - a[2], m, Tr((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, a[2]), min(r, *(abs(b[i] - a[i]) * .45 for i in range(3))), 2)
def sun(dirn, p, ang, col): l = bpy.data.lights.new("s", "SUN"); l.energy = p; l.angle = ang; l.color = col; o = link(bpy.data.objects.new("s", l)); o.rotation_euler = Vector(dirn).to_track_quat("-Z", "Y").to_euler()
def point(p, e, col, r=.05): l = bpy.data.lights.new("p", "POINT"); l.energy = e; l.color = col; l.shadow_soft_size = r; o = link(bpy.data.objects.new("p", l)); o.location = p; o.visible_camera = False
def archwall(xa, xb, H, ops, y, th, m, trim=None):      # a wall with arched openings (x0, x1, sill, spring)
    V, F = [], []
    def hexa(x0, x1, za0, za1, zb0, zb1): n = len(V); V.extend([(x0, y, za0), (x1, y, za1), (x1, y, zb1), (x0, y, zb0), (x0, y + th, za0), (x1, y + th, za1), (x1, y + th, zb1), (x0, y + th, zb0)]); F.extend([(n, n + 1, n + 2, n + 3), (n + 5, n + 4, n + 7, n + 6), (n, n + 4, n + 5, n + 1), (n + 3, n + 2, n + 6, n + 7)])
    x = xa
    for x0, x1, si, sp in ops:
        hexa(x, x0, 0, 0, H, H); r = (x1 - x0) / 2; cx = (x0 + x1) / 2
        if si > 0: hexa(x0, x1, 0, 0, si, si)
        q = -np.cos(np.linspace(0, pi, 49)) * r + cx; z = sp + np.sqrt(np.maximum(0, r * r - (q - cx) ** 2))
        for i in range(48): hexa(q[i], q[i + 1], z[i], z[i + 1], H, H)
        mesh("jam", [(x0, y, si), (x0, y + th, si), (x0, y + th, sp), (x0, y, sp), (x1, y, si), (x1, y + th, si), (x1, y + th, sp), (x1, y, sp)], [(0, 1, 2, 3), (5, 4, 7, 6)], m); x = x1
        if trim: a = np.linspace(0, pi, 60); P = [(x0 - .03, y - .02, si)] + [(cx - (r + .03) * cos(v), y - .02, sp + (r + .03) * sin(v)) for v in a] + [(x1 + .03, y - .02, si)]; tube("trim", P, .035, trim, n=10, up=(0, 1, 0))
    hexa(x, xb, 0, 0, H, H); mesh("wall", V, F, m, smooth=None)
def drape(x0, x1, y, z0, z1, m, folds, amp, seed=0, pinch=None):
    r = np.random.default_rng(seed); u = np.linspace(0, 1, 260); f = r.uniform(.85, 1.15, 3); rows = []
    for q in np.linspace(0, 1, 30):
        kx = 1 if pinch is None else 1 - .62 * math.exp(-((q - .38) / .16) ** 2); rows.append(np.stack([x0 + (x1 - x0) * ((u - (pinch or 0)) * kx + (pinch or 0)), y + amp * (.6 + .4 * (1 - q)) * (np.sin(u * folds * 2 * pi * f[0]) + .35 * np.sin(u * folds * 3.3 * pi * f[1] + q * 1.4)), np.full(260, z0 + (z1 - z0) * q)], 1))
    loft("cl", rows, m, closed=False, smooth=180)
def leaves(n, c_, rad, size, m, sq=(1, 1, 1), shell=.35, seed=0):      # a cloud of leaves, in one mesh
    r = np.random.default_rng(seed); d = r.normal(size=(n, 3)); d /= np.linalg.norm(d, axis=1)[:, None]; lump = 1 + .16 * np.sin(d[:, 0] * 5 + seed) * np.cos(d[:, 2] * 4) + .1 * np.sin(d[:, 1] * 9); p = d * (rad * lump * (1 - shell * r.random(n) ** 1.6))[:, None] * np.array(sq) + np.array(c_)
    a = np.cross(d, r.normal(size=(n, 3))); a /= np.linalg.norm(a, axis=1)[:, None]; nn = d * .7 + r.normal(size=(n, 3)) * .55; b = np.cross(a, nn); b /= np.linalg.norm(b, axis=1)[:, None]; s = size * r.uniform(.7, 1.25, n)[:, None]; w = nn / np.linalg.norm(nn, axis=1)[:, None] * s * .12
    V = np.stack([p - a * s, p - a * s * .2 + b * s * .36 + w, p + a * s, p - a * s * .2 - b * s * .36 + w], 1).reshape(-1, 3); return mesh("lv", V, [(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 3) for i in range(n)], m)
def foliage(n, a, b): m, _ = principled(n, **{"Roughness": .42, "Transmission Weight": 0}); N, L, q = nodes(m); z = noise(N, L, coords(N, L), 3.2, 3); L(ramp(N, L, z, [(.35, a), (.65, b)]), q.inputs["Base Color"]); q.inputs["Subsurface Weight"].default_value = 0
grain("post", (.045, .018, .008), (.15, .062, .026), .32); flat("brass", (.80, .54, .24), .28, Metallic=1.); flat("iron", (.04, .038, .035), .45)
for s in (-1, 1): g = Tr(s * 1.62, 1.62, 0) @ R(pi / 4, "Z"); rbox(.17, .17, 3.2, "post", g, .012, 3); [rbox(.19, .19, .03, "brass", g @ Tr(0, 0, z), .005, 2) for z in (.34, 1.30)]
def sides(ml, mr, H=3.0):      # the two walls from the posts outwards
    for s, m in ((-1, ml), (1, mr)): a, b = np.array([1.68, 1.68]), np.array([6.2, 6.2]); mesh("sd", [(s * a[0], a[1], 0), (s * b[0], b[1], 0), (s * b[0], b[1], H), (s * a[0], a[1], H)], [(0, 1, 2, 3)], m)
if k == 0:      # morning: a bedroom, and the sun comes through the curtain
    cloudy("wall", (.62, .52, .42), (.72, .62, .51), 1.1, .9, .25); cloudy("linen", (.74, .69, .62), (.84, .80, .73), 9, .95, .2); cloudy("blush", (.58, .36, .27), (.66, .43, .33), 7, .95, .2); grain("floor", (.20, .11, .055), (.36, .22, .12), .4, (.1, 1, 1), 5); flat("white", (.80, .76, .70), .5); cloudy("clay", (.42, .20, .11), (.52, .27, .16), 6); foliage("olive", (.10, .14, .055), (.20, .24, .11))
    m, b = principled("sheer", **{"Base Color": (.92, .86, .77, 1), "Roughness": .9}); N, L, b = nodes(m); tr = N("ShaderNodeBsdfTranslucent"); tr.inputs[0].default_value = (.95, .88, .78, 1); tp = N("ShaderNodeBsdfTransparent"); a1 = N("ShaderNodeMixShader"); a1.inputs[0].default_value = .62; L(b.outputs[0], a1.inputs[1]); L(tr.outputs[0], a1.inputs[2]); a2 = N("ShaderNodeMixShader"); a2.inputs[0].default_value = .30; L(a1.outputs[0], a2.inputs[1]); L(tp.outputs[0], a2.inputs[2]); L(a2.outputs[0], m.node_tree.nodes["Material Output"].inputs[0])
    sky("dawn", [(.36, (.95, .72, .50)), (.46, (1, .88, .72)), (.7, (.70, .82, .95))], 2.6); archwall(-6, 6, 3, [(.22, 1.52, .42, 1.45)], 4.6, .28, "wall", "white"); sides("wall", "wall"); box((-7, -1, -.1), (7, 8, 0), "floor"); box((-7, 1.2, 3), (7, 5, 3.1), "white")
    for x in (.87,): box((x - .018, 4.72, .42), (x + .018, 4.76, 2.1), "white")
    for z in (.95, 1.45): box((.22, 4.72, z - .015), (1.52, 4.76, z + .015), "white")
    box((.14, 4.44, .36), (1.60, 4.66, .42), "white"); tube("rod", [(-.15, 4.42, 2.28), (1.9, 4.42, 2.28)], .016, "brass"); drape(-.10, .52, 4.40, .03, 2.27, "sheer", 9, .035, 1); drape(1.20, 1.86, 4.40, .03, 2.27, "sheer", 9, .035, 2)
    # the bed
    box((-2.5, 2.75, .08), (-.55, 4.5, .30), "post", .02); box((-2.55, 4.44, 0), (-.50, 4.56, 1.12), "blush", .05); rbox(1.86, 1.66, .24, "linen", Tr(-1.52, 3.62, .28), .07, 6)
    def quilt(x0, x1, y0, y1, z, m, amp, seed, drop=.28):
        n = 150; X, Y = np.meshgrid(np.linspace(0, 1, n), np.linspace(0, 1, n), indexing="ij"); r = np.random.default_rng(seed); Z = np.zeros_like(X)
        for _ in range(16): a = r.uniform(0, pi); f = r.uniform(2, 7); Z += (1 - np.abs(np.sin((X * cos(a) + Y * sin(a)) * f + r.uniform(0, 6) + .5 * np.sin(Y * 5 + _)))) ** 3 / (1 + f * .25)
        ed = np.minimum(np.clip((1 - X) / .12, 0, 1), np.clip(Y / .10, 0, 1)); Z = z + amp * Z / Z.max() - drop * (1 - np.sqrt(np.clip(1 - (1 - ed) ** 2, 0, 1))); mesh("q", np.stack([x0 + (x1 - x0) * X, y0 + (y1 - y0) * Y, Z], 2).reshape(-1, 3), [(i * n + j, (i + 1) * n + j, (i + 1) * n + j + 1, i * n + j + 1) for i in range(n - 1) for j in range(n - 1)], m, smooth=180)
    quilt(-2.5, -.50, 2.66, 4.0, .54, "linen", .11, 3); quilt(-2.5, -.46, 2.62, 3.18, .60, "blush", .09, 5, .34)
    for x, y, z, m, a in ((-1.9, 4.26, .70, "linen", .35), (-1.1, 4.26, .70, "linen", .32), (-1.45, 4.08, .68, "blush", .42)): ball("pl", .33, m, Tr(x, y, z) @ R(-.95, "X") @ R(a * .2, "Y") @ S3(1.0, .72, .30), 48)
    # by the bed
    box((-.40, 4.10, .50), (.06, 4.50, .54), "post", .01); [box((x - .015, y - .015, 0), (x + .015, y + .015, .5), "post") for x in (-.37, .03) for y in (4.13, 4.47)]; g = Tr(-.17, 4.30, .54); lathe("vase", [(0, 0), (.055, 0), (.085, .06), (.075, .15), (.032, .22), (.04, .25), (.03, .25), (.022, .21), (0, .2)], "clay", 48, g)
    for i in range(7): a = i * .9; p = [(-.17 + .30 * q * q * cos(a), 4.30 + .22 * q * q * sin(a), .76 + .62 * q * (1 - .18 * (i % 3))) for q in np.linspace(0, 1, 14)]; tube("tw", p, .004, "post", n=6); [leaves(5, p[j], .05, .05, "olive", seed=i * 20 + j, shell=.9) for j in range(4, 14)]
    sun((-.95, -1, -.62), 17, .02, (1, .80, .56)); area(1.2, 1.7, (.87, 5.3, 1.5), (.5, 3, .8), 170, (1, .84, .66)); area(3, 2, (.8, -.8, 2.4), (0, 4, .6), 95, (1, .91, .82)); bg.inputs[0].default_value = (1, .92, .84, 1); bg.inputs[1].default_value = .20
if k == 1:      # noon: an arch that opens to an orange grove
    cloudy("wall", (.70, .62, .50), (.80, .72, .60), 1.3, .92, .35); cloudy("tile", (.36, .15, .075), (.48, .22, .12), 3, .6, .2); cloudy("grass", (.10, .13, .030), (.20, .21, .065), 1.5, .95, .5); foliage("leaf", (.022, .065, .010), (.060, .135, .024)); flat("fruit", (.90, .26, .010), .38); cloudy("bark", (.07, .045, .028), (.13, .09, .06), 9); cloudy("clay", (.46, .19, .095), (.56, .26, .145), 5); cloudy("hill", (.13, .19, .12), (.20, .25, .15), .2); flat("white", (.80, .76, .70), .5)
    sky("noon", [(.36, (.80, .88, .93)), (.5, (.42, .66, .90)), (.9, (.16, .40, .78))], 1.9, 90, 300); archwall(-6, 6, 3, [(-1.25, 1.45, 0, .98)], 2.7, .34, "wall"); sides("wall", "wall"); box((-7, -1, -.1), (7, 3.1, 0), "tile"); box((-7, 1.2, 3), (7, 3, 3.1), "post")
    for x in np.arange(-3, 3.1, .3): box((x - .004, 0, -.005), (x + .004, 3.04, .0015), "bark"); 
    for y in np.arange(.5, 3.1, .3): box((-4, y - .004, -.005), (4, y + .004, .0015), "bark")
    n = 60; gx, gy = np.meshgrid(np.linspace(-40, 40, n), np.linspace(3.0, 80, n), indexing="ij"); gz = -.12 + .05 * np.sin(gx * 1.3) * np.cos(gy) ; mesh("gr", np.stack([gx, gy, gz], 2).reshape(-1, 3), [(i * n + j, (i + 1) * n + j, (i + 1) * n + j + 1, i * n + j + 1) for i in range(n - 1) for j in range(n - 1)], "grass", smooth=180)
    ball("hl", 1, "hill", Tr(14, 84, -6) @ S3(60, 10, 13)); ball("hl", 1, "hill", Tr(-40, 86, -6) @ S3(50, 9, 10.5))
    T1 = leaves(7000, (0, 0, 0), 1.05, .085, "leaf", (1, 1, .92), .5, 1); T2 = leaves(7000, (0, 0, 0), 1.05, .085, "leaf", (1.08, .95, 1), .5, 2); D = ball("dk", .78, "leaf", Tr(0, 0, -50)); O = ball("or", .058, "fruit", Tr(0, 0, -50), 20); T1.location.z = T2.location.z = -50; first = True
    for i, (x, y) in enumerate([(-1.55, 6.2), (1.75, 5.9), (-1.9, 9.2), (2.2, 9.0), (-2.2, 12.5), (2.7, 12.3), (-2.6, 16.5), (3.2, 16), (-5, 8), (5.4, 8), (-6, 14), (7, 13), (-.4, 21), (1.3, 24), (-3.2, 24), (4.6, 23), (-9, 22), (10, 22), (-1.9, 30), (.6, 33), (2.6, 32), (-6, 30), (7, 31)]):
        s = rng.uniform(.92, 1.12) * (1.5 if y > 20 else 1); z = 1.52 * s; inst((T1, T2)[i % 2], Tr(x, y, z) @ R(rng.uniform(0, 6), "Z") @ S3(s, s, s)); inst(D, Tr(x, y, z) @ S3(s, s, s * .9)); tube("tr", [(x, y, -.15), (x + .04, y, .4), (x - .02, y, 1.1)], [.09, .07, .05], "bark", n=10)
        for _ in range(46 if y < 13 else 20): d = rng.normal(size=3); d /= np.linalg.norm(d); d[1] = -abs(d[1]); q = d * np.array([1.0, 1.0, .9]) * s * 1.02; inst(O, Tr(x + q[0], y + q[1], z + q[2]) @ S3(s, s, s))
    for x, s in ((-1.02, 1), (1.30, .8)): g = Tr(x, 2.42, 0) @ S3(s, s, s); lathe("pot", [(0, 0), (.13, 0), (.19, .30), (.215, .30), (.215, .36), (.185, .36), (.18, .32), (0, .32)], "clay", 56, g); tube("ts", [(x, 2.42, .3 * s), (x, 2.42, .62 * s)], .016, "bark", n=8); leaves(1500, (x, 2.42, .86 * s), .27 * s, .05, "leaf", seed=int(40 + x * 3), shell=.5); ball("dk2", .2 * s, "leaf", Tr(x, 2.42, .86 * s)); [inst(O, Tr(x + .25 * s * cos(a), 2.42 + .25 * s * sin(a), .86 * s + .16 * s * sin(a * 2.3)) @ S3(.62, .62, .62)) for a in (3.6, 4.3, 4.9, 5.6, 6.1)]
    sun((-.50, .42, -1.0), 5.2, .01, (1, .95, .86)); area(4, 3, (0, -.5, 2.7), (0, 3, .6), 60, (.95, .96, 1)); bg.inputs[0].default_value = (.60, .76, 1, 1); bg.inputs[1].default_value = .55
if k == 2:      # evening: books, a lamp and a fire
    grain("shelf", (.050, .018, .008), (.24, .10, .042), .30); cloudy("wall", (.10, .030, .022), (.15, .046, .034), 1.2); grain("floor", (.05, .020, .009), (.15, .065, .028), .25, (.1, 1, 1), 5); cloudy("leather", (.17, .050, .018), (.26, .085, .030), 8, .38, .25); cloudy("stone", (.34, .28, .21), (.44, .37, .29), 4, .7, .2); cloudy("rug", (.22, .035, .025), (.30, .07, .04), 9, 1); flat("soot", (.012, .010, .009), .95); em("shade", (1, .58, .26), 3.4); em("ember", (1, .17, .02), 14); em("flame", (1, .40, .075), 16)
    for i, q in enumerate(((.20, .025, .020), (.035, .075, .060), (.040, .050, .11), (.34, .22, .11), (.15, .070, .030), (.46, .36, .22), (.09, .020, .045), (.05, .045, .040))): flat(f"bk{i}", q, .55)
    YB = 4.5; archwall(-6, 6, 3, [(.34, 1.42, .06, .52)], YB - .30, .30, "stone"); sides("wall", "wall"); box((-7, -1, -.1), (7, 6, 0), "floor"); box((-7, 1.2, 3), (7, 5, 3.1), "shelf"); box((.2, YB, 0), (1.6, YB + .1, 1.5), "soot"); box((.10, YB - .46, 1.16), (1.66, YB - .22, 1.24), "shelf", .01); box((.2, YB - .7, 0), (1.56, YB - .28, .06), "stone", .01)
    def shelves(x0, x1, z0, z1, rows):
        y = YB - .34; box((x0, y, z0), (x1, y + .02, z1), "soot"); [box((x, y - .30, z0), (x + .04, y + .02, z1), "shelf") for x in np.linspace(x0, x1 - .04, max(2, round((x1 - x0) / .85) + 1))]; h = (z1 - z0) / rows
        for i in range(rows + 1): box((x0, y - .31, z0 + i * h - .016), (x1, y + .02, z0 + i * h + .016), "shelf")
        for i in range(rows):
            x = x0 + .06
            while x < x1 - .07:
                w = rng.uniform(.018, .050); hh = h * rng.uniform(.62, .88); u = rng.random()
                if u < .05: x += rng.uniform(.06, .16); continue
                le = rng.uniform(-.14, .14) if u < .12 else 0; g = Tr(x + w / 2, y - .15 + rng.uniform(-.02, .02), z0 + i * h + .017) @ R(le, "Y"); q = rng.integers(0, 8); rbox(w, .19, hh, f"bk{q}", g, .004, 2)
                if rng.random() < .55: [rbox(w + .002, .004, .008, "brass", g @ Tr(0, -.0955, hh * v), .001, 1) for v in (.18, .80)]
                x += w + .002
    shelves(-3.2, .06, .05, 2.6, 7); shelves(1.72, 3.4, .05, 2.6, 7); shelves(.06, 1.72, 1.56, 2.6, 3)
    for x, z, h in ((.35, 1.24, .17), (.47, 1.24, .12)): lathe("cs", [(0, 0), (.035, 0), (.035, .01), (.008, .02), (.008, h), (.022, h + .01), (0, h + .01)], "brass", 32, Tr(x, YB - .36, z)); lathe("cd", [(0, 0), (.010, 0), (.010, .09), (0, .09)], "bk5", 20, Tr(x, YB - .36, z + h)); ball("cf", .012, "flame", Tr(x, YB - .36, z + h + .115) @ S3(.7, .7, 1.9), 16)
    box((1.0, YB - .34, 1.27), (1.40, YB - .32, 1.52), "brass"); box((1.03, YB - .345, 1.30), (1.37, YB - .33, 1.49), "bk1")
    for a, x, z in ((.15, .88, .14), (-.35, .80, .17), (.5, .98, .20)): g = Tr(x, YB - .12, z) @ R(a, "Y") @ R(pi / 2, "Y"); tube("lg", [(0, 0, q) for q in (-.28, 0, .28)], .048, "soot", n=14, mat=g)
    for i in range(26): x = .88 + rng.normal() * .13; h = rng.uniform(.10, .34) * math.exp(-((x - .88) / .2) ** 2); z0 = .17; tube("fl", [(x + .02 * sin(q * 5 + i), YB - .12 + rng.uniform(-.05, .05), z0 + h * q) for q in np.linspace(0, 1, 10)], [.030 * sin(pi * min(1, .25 + q * .75)) + .001 for q in np.linspace(0, 1, 10)], "flame", n=10)
    for i in range(30): ball("em", rng.uniform(.012, .026), "ember", Tr(.88 + rng.normal() * .16, YB - .16 + rng.normal() * .05, .09), 10)
    point((.88, YB - .30, .34), 34, (1, .42, .12), .12)
    # the chair
    g = Tr(-.98, 3.15, 0) @ R(.62, "Z"); rbox(.74, .70, .17, "leather", g @ Tr(0, 0, .22), .05, 6); rbox(.56, .58, .14, "leather", g @ Tr(0, -.05, .38), .06, 7); rbox(.66, .17, .78, "leather", g @ Tr(0, .30, .30) @ R(-.16, "X"), .08, 8); [rbox(.15, .66, .36, "leather", g @ Tr(s * .33, -.02, .24), .07, 7) for s in (-1, 1)]; [tube("ft", [(0, 0, 0), (0, 0, .22)], .018, "post", mat=g @ Tr(a, b, 0)) for a in (-.3, .3) for b in (-.28, .28)]; [ball("bt", .012, "brass", g @ Tr(x, .195 - (z - .6) * .0, z) , 12) for x in (-.14, .14) for z in (.62, .82)]
    lathe("lb", [(0, 0), (.14, 0), (.14, .02), (.012, .035), (.012, 1.32), (0, 1.32)], "brass", 40, Tr(-.34, 3.72, 0)); lathe("ls", [(.10, 1.62), (.19, 1.30)], "shade", 56, Tr(-.34, 3.72, 0)); point((-.34, 3.72, 1.42), 24, (1, .62, .32), .06); point((-.34, 3.3, 1.25), 24, (1, .62, .32), .1)
    lathe("rg", [(0, .004), (1.3, .004), (1.3, .012), (0, .012)], "rug", 80, Tr(-.2, 3.0, 0)); area(2, 1.6, (-.6, -.5, 2.5), (-.2, 4, .8), 75, (1, .66, .42)); bg.inputs[0].default_value = (1, .60, .40, 1); bg.inputs[1].default_value = .09
if k == 3:      # night: a roof above the city
    cloudy("wall", (.13, .125, .14), (.19, .18, .195), 1.2, .9, .4); grain("deck", (.045, .026, .018), (.12, .070, .045), .5, (1, .08, 1), 6); foliage("leaf", (.018, .05, .020), (.045, .10, .040)); flat("petal", (.86, .84, .78), .6); cloudy("clay", (.16, .075, .05), (.22, .11, .07), 5); em("bulb", (1, .62, .28), 30); em("flame", (1, .50, .16), 24); em("moon", (1, .95, .84), 7); cloudy("cush", (.05, .09, .20), (.08, .13, .26), 8); m, b = principled("glass", **{"Base Color": (1, 1, 1, 1), "Roughness": 0, "Transmission Weight": 1, "IOR": 1.1})
    sky("night", [(.30, (.30, .17, .16)), (.40, (.12, .11, .20)), (.52, (.030, .045, .12)), (.9, (.006, .010, .036))], 1.0, 400, 900, -200, 330); box((-7, -1, -.1), (7, 3.4, 0), "deck"); box((-7, 3.1, 0), (7, 3.34, .58), "wall", .01); box((-7, 3.06, .58), (7, 3.38, .63), "wall", .01); sides("wall", "wall", .6)
    m, _ = principled("town", Roughness=.9); N, L, b = nodes(m); t = N("ShaderNodeTexCoord"); mp = N("ShaderNodeMapping"); mp.inputs["Scale"].default_value = (1 / 1.9, 1 / 1.9, 1 / 2.2); L(t.outputs["Object"], mp.inputs[0]); wn = N("ShaderNodeTexWhiteNoise"); fl = N("ShaderNodeVectorMath"); fl.operation = "FLOOR"; L(mp.outputs[0], fl.inputs[0]); L(fl.outputs[0], wn.inputs[0]); fr = N("ShaderNodeVectorMath"); fr.operation = "FRACTION"; L(mp.outputs[0], fr.inputs[0]); s = N("ShaderNodeSeparateXYZ"); L(fr.outputs[0], s.inputs[0])
    def mth(op, a, v): q = N("ShaderNodeMath"); q.operation = op; L(a, q.inputs[0]); (L(v, q.inputs[1]) if hasattr(v, "links") else setattr(q.inputs[1], "default_value", v)); return q.outputs[0]
    win = mth("MULTIPLY", mth("MULTIPLY", mth("GREATER_THAN", s.outputs[0], .30), mth("LESS_THAN", s.outputs[0], .74)), mth("MULTIPLY", mth("GREATER_THAN", s.outputs[2], .30), mth("LESS_THAN", s.outputs[2], .72))); lit = mth("GREATER_THAN", wn.outputs[0], .62); b.inputs["Base Color"].default_value = (.035, .035, .050, 1); L(ramp(N, L, wn.outputs[0], [(.62, (1, .48, .17)), (.82, (1, .70, .38)), (.95, (.62, .78, 1))]), b.inputs["Emission Color"]); L(mth("MULTIPLY", mth("MULTIPLY", win, lit), 1.5), b.inputs["Emission Strength"])
    for i in range(300): d = rng.uniform(110, 300); az = rng.uniform(-.85, .85); w = rng.uniform(11, 26); h = rng.uniform(-9, 2) + (rng.uniform(4, 22) if rng.random() < .30 else 0) * d / 110; g = Tr(d * math.tan(az), d, -42) @ R(rng.uniform(-.3, .3), "Z"); o = mesh("bd", [(x * w / 2, y * w / 2, z) for z in (0, 42 + h) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))], [(4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], "town", mat=g)
    ball("moon", 9, "moon", Tr(66, 380, 66), 40)
    for y, z, sg, x0, ph in ((2.45, 1.72, .30, -2.5, 0), (3.0, 1.98, .26, -2.2, .3)):      # bulbs on a cord
        q = np.linspace(0, 1, 60); P = [(x0 + 5 * v, y + .1 * v, z - sg * (1 - (((v * 2 + ph) % 1) * 2 - 1) ** 2)) for v in q]; tube("cord", P, .005, "iron", n=6)
        for v in np.arange(.03, 1, .062): zz = z - sg * (1 - (((v * 2 + ph) % 1) * 2 - 1) ** 2); p = (x0 + 5 * v, y + .1 * v, zz); lathe("sk", [(0, 0), (.013, 0), (.013, -.03), (0, -.03)], "iron", 14, Tr(*p)); ball("bb", .024, "bulb", Tr(p[0], p[1], zz - .052) @ S3(1, 1, 1.2), 20)
        [point((x, y, z - .3), 7, (1, .64, .32), .05) for x in (-1.6, -.5, .6, 1.7)]
    for x, h in ((.50, .21), (.66, .15), (-.02, .12)): g = Tr(x, 3.2, .63); lathe("ln", [(.055, .004), (.055, h + .05)], "glass", 40, g); lathe("lb", [(0, 0), (.06, 0), (.06, .008), (0, .008)], "brass", 40, g); lathe("cd", [(0, .008), (.026, .008), (.026, h * .55), (0, h * .55)], "petal", 30, g); ball("fl", .010, "flame", g @ Tr(0, 0, h * .55 + .022) @ S3(.8, .8, 2), 14); point((x, 3.12, .63 + h * .8), 2.2, (1, .55, .22), .02)
    g = Tr(-.92, 2.72, 0); lathe("pot", [(0, 0), (.17, 0), (.23, .36), (.26, .36), (.26, .42), (.22, .42), (.21, .38), (0, .38)], "clay", 56, g); leaves(3600, (-.92, 2.72, .88), .50, .050, "leaf", (1, .85, 1), .6, 9); ball("dk", .34, "leaf", Tr(-.92, 2.72, .86)); r = np.random.default_rng(5)
    for _ in range(95):      # jasmine
        d = r.normal(size=3); d /= np.linalg.norm(d); d[1] = -abs(d[1]); p = np.array([-.92, 2.72, .88]) + d * np.array([.50, .43, .50]) * r.uniform(.96, 1.08); G = place(p, d, (1, 0, .2)); V = []; F = []
        for j in range(5): a = j * 2 * pi / 5; n0 = len(V); V += [(0, 0, 0), (.020 * cos(a - .35), .020 * sin(a - .35), .006), (.034 * cos(a), .034 * sin(a), .002), (.020 * cos(a + .35), .020 * sin(a + .35), .006)]; F.append((n0, n0 + 1, n0 + 2, n0 + 3))
        mesh("jf", V, F, "petal", mat=G)
    box((1.0, 2.35, 0), (2.6, 3.02, .32), "deck", .01); rbox(1.5, .6, .13, "cush", Tr(1.82, 2.68, .32), .05, 6); rbox(.46, .14, .38, "cush", Tr(1.42, 2.90, .44) @ R(-.25, "X"), .06, 7); area(2, 2, (.5, -.6, 2.4), (0, 3, .7), 26, (1, .74, .5)); bg.inputs[0].default_value = (.10, .15, .36, 1); bg.inputs[1].default_value = .28
rb.image_settings.file_format = "OPEN_EXR"; rb.image_settings.color_depth = "16"; shoot(sys.argv[2])
if os.environ.get("PNG"): rb.image_settings.file_format = "PNG"; bpy.data.images["Render Result"].save_render(os.environ["PNG"])
print("DONE", round(time.time() - t0))
