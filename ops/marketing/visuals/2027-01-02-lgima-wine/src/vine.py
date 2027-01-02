# a terrace over a vineyard, an hour before sunset: a table, a glass, and five bottles. In centimetres, the table top is z=0.
# python vine.py look out.png wine pose level [crate] | job <list> : plate, g_<wine>_<level>, b_<wine>_<pose>, s_<wine>_<phase>, c_empty, c_<wine>, m_<slot>
import sys, os, time, json; from kit import *; import bmesh
t0 = time.time(); W, H = 2880, 1800; F, OX, HY, DIST, EYE = 3000., 950, 690, 100., 24.; SP = int(os.environ.get("SPP", 48)); K = float(os.environ.get("K", .6667)); reset(); scene(W, H, SP, (0, -DIST, EYE), (0, 0, EYE), 36 * F / W); S = bpy.context.scene; c = S.camera; rb = S.render; rb.threads = 4; cd = c.data; cd.sensor_width = 100; cd.lens = 100 * F / W; cd.shift_x = .5 - OX / W; cd.shift_y = (HY - H / 2) / W; cd.clip_end = 900000
cd.dof.use_dof = True; cd.dof.focus_distance = 100; cd.dof.aperture_fstop = .1; rb.resolution_x, rb.resolution_y = round(W * K), round(H * K); S.cycles.max_bounces = 14; S.cycles.diffuse_bounces = 3; S.cycles.transmission_bounces = 14; S.cycles.transparent_max_bounces = 20; S.cycles.sample_clamp_indirect = 4; S.cycles.adaptive_threshold = .05; S.view_settings.exposure = float(os.environ.get("EV", .22)); rb.use_persistent_data = True
proj = lambda x, y, z: [round(OX + F * x / (y + DIST), 1), round(HY - F * (z - EYE) / (y + DIST), 1)]
def flat(n, col, rough=.8, **q): return principled(n, **{"Base Color": (*col, 1), "Roughness": rough, **q})
def cloudy(n, a, b, sc=.05, rough=.85, bu=.4, d=.6, det=8, bs=None, **q):
    m, _ = principled(n, Roughness=rough, **q); N, L, b_ = nodes(m); v = coords(N, L); z = noise(N, L, v, sc, det, .6); L(ramp(N, L, z, [(.35, a), (.65, b)]), b_.inputs["Base Color"]); bump(N, L, noise(N, L, v, bs or sc * 3, det, .3), b_, bu, d)
def grain(n, a, b, rough=.4, sc=(.05, 1, 1), s=.35, bu=.25, coat=.15): m, _ = principled(n, **{"Roughness": rough, "Coat Weight": coat}); N, L, q = nodes(m); z = noise(N, L, coords(N, L, sc), s, 9, 1.4); L(ramp(N, L, z, [(.3, a), (.48, b), (.60, tuple(v * .62 for v in b)), (.74, b)]), q.inputs["Base Color"]); bump(N, L, z, q, bu, .12)
box = lambda a, b, m, r=.4: rbox(b[0] - a[0], b[1] - a[1], b[2] - a[2], m, Tr((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, a[2]), min(r, *(abs(b[i] - a[i]) * .45 for i in range(3))), 3)
def em(n, stops, e, sc): m, _ = principled(n); N, L, b = nodes(m); q = N("ShaderNodeEmission"); L(ramp(N, L, noise(N, L, coords(N, L), sc, 5), stops), q.inputs[0]); q.inputs[1].default_value = e; L(q.outputs[0], m.node_tree.nodes["Material Output"].inputs[0])
# ---- materials
cloudy("rock", (.36, .30, .22), (.60, .51, .39), .10, .9, .9, 1., 9, .22); grain("oak", (.060, .027, .012), (.20, .098, .045), .38); grain("pine", (.44, .28, .15), (.62, .43, .25), .6, (.05, 1, 1), .5, .2, .05); grain("rust", (.10, .055, .03), (.17, .10, .06), .7); cloudy("clay", (.38, .17, .09), (.50, .25, .15), .3, .8, .3, .1); cloudy("earth", (.20, .13, .07), (.33, .24, .12), .004, .95, .3, 4, 8); cloudy("plast", (.66, .56, .42), (.76, .67, .52), .004); flat("tile", (.45, .17, .09)); flat("cyp", (.035, .060, .028), .9); flat("steel", (.62, .60, .57), .25, Metallic=1.); flat("stemw", (.16, .095, .04), .8)
cloudy("corkm", (.46, .29, .16), (.66, .46, .28), 1.6, .85, .4, .05, 6)
def leafy(n, stops, sc, tr=.5):
    m, _ = principled(n); N, L, b = nodes(m); col = ramp(N, L, noise(N, L, coords(N, L), sc, 3), stops); L(col, b.inputs["Base Color"]); b.inputs["Roughness"].default_value = .5; t = N("ShaderNodeBsdfTranslucent"); hs = N("ShaderNodeHueSaturation"); hs.inputs["Value"].default_value = 1.9; L(col, hs.inputs["Color"]); L(hs.outputs[0], t.inputs[0]); mx = N("ShaderNodeMixShader"); mx.inputs[0].default_value = tr; L(b.outputs[0], mx.inputs[1]); L(t.outputs[0], mx.inputs[2]); L(mx.outputs[0], m.node_tree.nodes["Material Output"].inputs[0])
leafy("leaf", [(.3, (.075, .14, .026)), (.55, (.15, .20, .034)), (.75, (.32, .22, .035))], .08); leafy("vines", [(.3, (.070, .13, .024)), (.55, (.13, .18, .030)), (.72, (.30, .20, .035))], .0025); leafy("grass", [(.35, (.20, .18, .06)), (.65, (.34, .27, .10))], .01, .2)
def clear(n, tint, ior, vol=None, dens=0, sh=(.94, .95, .94)):      # light goes through it and colours what is behind
    m, b = principled(n, **{"Base Color": (*tint, 1), "Roughness": 0, "Transmission Weight": 1, "IOR": ior}); N, L, b = nodes(m); lp = N("ShaderNodeLightPath"); tp = N("ShaderNodeBsdfTransparent"); tp.inputs[0].default_value = (*sh, 1); mx = N("ShaderNodeMixShader"); mm = N("ShaderNodeMath"); mm.operation = "MAXIMUM"; L(lp.outputs["Is Shadow Ray"], mm.inputs[0]); L(lp.outputs["Is Diffuse Ray"], mm.inputs[1]); L(mm.outputs[0], mx.inputs[0]); L(b.outputs[0], mx.inputs[1]); L(tp.outputs[0], mx.inputs[2]); o = m.node_tree.nodes["Material Output"]; L(mx.outputs[0], o.inputs[0])
    if vol: v = N("ShaderNodeVolumeAbsorption"); v.inputs[0].default_value = (*vol, 1); v.inputs[1].default_value = dens; L(v.outputs[0], o.inputs[1])
clear("glass", (1, 1, 1), 1.28); clear("green", (.50, .62, .36), 1.45, sh=(.25, .34, .14)); clear("olive", (.80, .88, .66), 1.45, sh=(.6, .7, .45)); clear("flint", (.97, .98, .96), 1.45)
# name: the glass, the wine (what passes one unit, how dense), capsule
WINES = dict(bazelet=("green", (.60, .018, .050), .75, (.055, .040, .045)), shvil=("green", (.86, .060, .085), .46, (.36, .035, .05)), shkia=("flint", (.97, .47, .42), .24, (.80, .36, .33)), tal=("olive", (.97, .89, .42), .24, (.62, .56, .20)), inbar=("flint", (1., .66, .10), .50, (.60, .28, .06)))
for k, (g, v, d, cap) in WINES.items():
    clear("w_" + k, (1, 1, 1), 1.33, v, d, sh=(1, 1, 1)); flat("s_" + k, dict(bazelet=(.20, .008, .025), shvil=(.50, .02, .04), shkia=(.90, .36, .32), tal=(.86, .76, .36), inbar=(.85, .36, .05))[k], .06, **{"Transmission Weight": .55, "IOR": 1.33, "Coat Weight": .5}); flat("cap_" + k, cap, .35, **{"Metallic": .5}); m, b = principled("lab_" + k, Roughness=.75); N, L, b = nodes(m); t = N("ShaderNodeTexImage"); t.image = bpy.data.images.load(os.path.abspath(f"out/label_{k}.png")); uv = N("ShaderNodeUVMap"); L(uv.outputs[0], t.inputs[0]); L(t.outputs[0], b.inputs["Base Color"])
# ---- the land
def quads(V, m, k=4, smooth=180): V = np.asarray(V).reshape(-1, 3); return mesh("q", V, np.arange(len(V)).reshape(-1, k), m, smooth=smooth)
def leaves(C, sz, m, r, up=.5):      # many folded leaves, one mesh
    n = len(C); a = r.uniform(0, 2 * pi, n); b_ = r.uniform(-1, 1, n) * 1.2; u = np.stack([np.cos(a), np.sin(a), np.zeros(n)], 1); w = np.stack([-np.sin(a) * np.cos(b_), np.cos(a) * np.cos(b_), np.sin(b_)], 1); s = (sz * r.uniform(.6, 1.3, n))[:, None]; f = np.cross(u, w) * s * .25; C = np.asarray(C); return quads(np.stack([C - w * s, C + u * s * .9 + f, C + w * s, C - w * s, C + w * s, C - u * s * .9 + f], 1).reshape(-1, 3), m, 3)
gz = lambda y: np.where(np.asarray(y) < 2500, -200 - .1 * (np.asarray(y) - 300), -420 + .078 * (np.asarray(y) - 2500)); xs = np.array([-60000, 60000.]); mesh("land", [(x, y, gz(y)) for y in (80, 2500, 12500) for x in xs], [(0, 1, 3, 2), (2, 3, 5, 4)], "grass"); r = np.random.default_rng(3); C = []
for k in range(-24, 27):
    x0 = k * 260 + 90; n = 9000; y = 3000 + 6700 * r.random(n) ** 1.25; x = x0 + r.normal(0, 26, n) + .10 * (y - 300); h = r.beta(2.2, 1.6, n) * 125 + 45 + 14 * np.sin(y * .05 + k); C.append(np.stack([x, y, gz(y) + h], 1)); [box((x0 + .1 * (yy - 300) - 4, yy, gz(yy)), (x0 + .1 * (yy - 300) + 4, yy + 8, gz(yy) + 175), "stemw", .5) for yy in range(3300, 7000, 700)] if abs(k) < 18 else 0
C = np.concatenate(C); leaves(C, 14 + C[:, 1] * .0016, "vines", r)
def hill(y, z, amp, stops, seed, e=1.): rr = np.random.default_rng(seed); xs = np.linspace(-.6 * y, .9 * y, 200); zs = z + amp * sum(np.sin(xs / y * f + rr.uniform(0, 6)) / (1 + f * .16) for f in (4, 9, 19, 43)); em(f"hill{seed}", stops, e, 9 / y); mesh("hl", [(x, y, v) for x, v in zip(xs, zs)] + [(x, y, -9000) for x in xs], [(i, i + 200, i + 201, i + 1) for i in range(199)], f"hill{seed}"); return lambda x: float(np.interp(x, xs, zs))
hill(90000, 1500, 2600, [(.3, (.62, .50, .47)), (.7, (.68, .55, .49))], 2); hill(52000, -900, 1900, [(.3, (.42, .37, .30)), (.7, (.52, .44, .32))], 5); h2 = hill(24000, -2000, 700, [(.35, (.20, .23, .11)), (.5, (.33, .29, .13)), (.65, (.24, .25, .12))], 9)
# a farm house among cypresses
def house(x, y, z, w, d, h): box((x - w / 2, y, z - 300), (x + w / 2, y + d, z + h), "plast", 2); quads([[(x - w / 2 - 20, y - 20, z + h), (x + w / 2 + 20, y - 20, z + h), (x + w / 2 - 30, y + d / 2, z + h + 130), (x - w / 2 + 30, y + d / 2, z + h + 130)], [(x - w / 2 - 20, y + d, z + h), (x - w / 2 - 20, y - 20, z + h), (x - w / 2 + 30, y + d / 2, z + h + 130), (x - w / 2 + 30, y + d / 2, z + h + 131)], [(x + w / 2 + 20, y - 20, z + h), (x + w / 2 + 20, y + d, z + h), (x + w / 2 - 30, y + d / 2, z + h + 130), (x + w / 2 - 30, y + d / 2, z + h + 131)]], "tile"); [box((x + q, y - 4, z + 60), (x + q + 60, y + 2, z + 190), "stemw", 1) for q in np.arange(-w / 2 + 70, w / 2 - 90, 170)]
hx, hy = -700, 9800; house(hx, hy, gz(hy) + 40, 900, 600, 320); house(hx + 620, hy + 100, gz(hy) + 40, 460, 500, 230); [lathe("cy", [(0, 0), (60 * s, 60), (75 * s, 250 * s), (45 * s, 620 * s), (0, 900 * s)], "cyp", 14, Tr(hx + q, hy - 60 + 30 * s, gz(hy) + 30), smooth=180) for q, s in ((-640, 1.), (-760, .8), (980, 1.05), (1120, .9), (1260, .7), (300, .6))]
# ---- the terrace: a dry stone wall, a table of old boards
r = np.random.default_rng(8); x = -95
while x < 190: w = r.uniform(17, 30); box((x, 62, 1 + r.uniform(-.8, .8)), (x + w - .5, 88, 7.5 + r.uniform(-.5, .5)), "rock", 1.4); z = 1; [box((x + r.uniform(-5, 5), 65 + r.uniform(-1, 1), q - 11), (x + w + r.uniform(-4, 4), 86, q - .5), "rock", 1.6) for q in (1, -10, -21, -32)]; x += w
mesh("floor", [(-200, -200, -76), (260, -200, -76), (260, 66, -76), (-200, 66, -76)], [(0, 1, 2, 3)], "rock")
for i, y in enumerate(np.linspace(-44, 27, 6)): box((-90, y, -5), (130, y + 13.9, 0), "oak", .4).location.x += i * 9
def leafshape(l, g, m="leaf"): a = np.linspace(0, 2 * pi, 60, endpoint=False); q = l * .52 * (1 + .20 * np.cos(5 * a) + .07 * np.cos(15 * a)) * (1 - .35 * np.exp(-((a - pi) / .22) ** 2)); rings = [np.stack([q * t * np.cos(a) + l * .35, q * t * np.sin(a), .10 * l * np.cos(5 * a) * t * t - .16 * l * t * t], 1) for t in (.02, .35, .7, 1)]; return loft("lf", rings, m, smooth=180, mat=g)
def grapes(g, n, rr, m, seed, L=11, sq=1):      # a bunch hangs from its stem
    q = np.random.default_rng(seed); P = []
    while len(P) < n:
        t = q.random(); w = 3.6 * (1 - t) ** .7 + .7; a = q.uniform(0, 2 * pi); d = w * math.sqrt(q.random()); p = np.array([d * cos(a), d * sin(a), -1 - t * L])
        if all(np.linalg.norm(p - o) > rr * 1.72 for o in P[-400:]): P.append(p)
        elif q.random() < .002: break
    b = ball("gr", rr, m, g @ Tr(P[0][0] * sq, *P[0][1:]), 24); [inst(b, g @ Tr(p[0] * sq, *p[1:]) @ S3(1, 1, 1.08)) for p in P[1:]]; tube("gs", [(0, 0, 2.5), (.1, 0, 0), (0, 0, -L * .8)], .22, "stemw", n=7, mat=g)
m, b = principled("grape", **{"Base Color": (.060, .018, .060, 1), "Roughness": .38, "Subsurface Weight": .3, "Subsurface Scale": .5, "Coat Weight": .2}); N, L, b = nodes(m); L(ramp(N, L, noise(N, L, coords(N, L), 1.6, 4), [(.35, (.045, .012, .045)), (.7, (.15, .09, .17))]), b.inputs["Base Color"])
r = np.random.default_rng(21)
for x0, x1, y, z, n in ((-44, -8, 26, 45, 24), (14, 60, 30, 46.5, 34), (-60, 70, 60, 58, 50)):
    tube("cane", [(x0 - 6, y, z + 1), (x0 * .6 + x1 * .4, y + 2, z - .6), (x1, y, z + .8)], .5, "stemw", n=8)
    for _ in range(n): x = r.uniform(x0, x1); l = r.uniform(5, 8.5); leafshape(l, Tr(x, y + r.uniform(-5, 5), z + r.uniform(-4.2, 2)) @ R(r.uniform(0, 2 * pi), "Z") @ R(r.uniform(.3, 1.3), "Y") @ R(r.uniform(-.5, .5), "X"))
grapes(Tr(33, 24, 44), 62, .95, "grape", 2); tube("tn", [(-31 + .9 * cos(t), 24 + .9 * sin(t), 43 - t * .32) for t in np.linspace(0, 17, 90)], .09, "leaf", n=6)
TABLE0 = set(bpy.data.objects)
# on the table: a bunch of grapes on a board, the cork, the corkscrew
g = Tr(25, 6, 0) @ R(-.2, "Z"); rbox(21, 13, 1.5, "rust", g, .5, 4); grapes(g @ Tr(-6.5, 0, 3.4) @ R(-pi / 2 + .05, "Y") , 64, .98, "grape", 5, 11.5, .6); leafshape(8, g @ Tr(-5, 3, 3.6) @ R(2.2, "Z") @ R(-.25, "Y"))
g = Tr(17.5, -9.5, 1.1) @ R(.5, "Z") @ R(pi / 2, "Y"); lathe("ck", [(0, -2.2), (1.05, -2.2), (1.12, -2.1), (1.12, 2.1), (1.05, 2.2), (0, 2.2)], "corkm", 40, g, smooth=50)
g = Tr(8.5, -14.5, 1.0) @ R(.12, "Z"); tube("sc", [(-5 + .09 * t, .42 * sin(t * 2.1), .42 * cos(t * 2.1)) for t in np.linspace(0, 58, 300)], .13, "steel", n=8, mat=g); tube("sh", [(.1, 0, 0), (2.4, 0, 0)], .28, "steel", n=10, mat=g); lathe("hd", [(0, -4.6), (.7, -4.5), (1.15, -3.4), (.95, -1), (1.05, 0), (.95, 1), (1.15, 3.4), (.7, 4.5), (0, 4.6)], "pine", 40, g @ Tr(3.2, 0, .15) @ R(pi / 2, "X"), smooth=60)
# ---- the glass
_lathe = lathe
def lathe(*a, **k): o = _lathe(*a, **k); b = bmesh.new(); b.from_mesh(o.data); v0 = b.calc_volume(signed=True); (v0 < 0) and (bmesh.ops.reverse_faces(b, faces=b.faces), b.to_mesh(o.data)); b.free(); return o      # the outside must be outside, or glass looks thick
GX, T = 7.5, .02; IN = [(.0, 9.55), (1.2, 9.75), (2.7, 10.7), (3.8, 12.2), (4.45, 14.2), (4.5, 16), (4.2, 18.4), (3.75, 20.8), (3.45, 23)]; q = np.linspace(0, 1, 60)
def smoothp(P, n=60): from scipy.interpolate import PchipInterpolator, CubicSpline; P = np.array(P, float); t = np.r_[0, np.cumsum(np.hypot(*np.diff(P, axis=0).T))]; s = CubicSpline(t, P); return [tuple(v) for v in s(np.linspace(0, t[-1], n))]
inner = smoothp(IN); inner[0] = (0, IN[0][1]); inner = [(max(0, a), b_) for a, b_ in inner]; ou = [(a + .075, b_) for a, b_ in reversed(inner) if b_ > 10.2]; outer = ou + smoothp([ou[-1], (1.15, 9.55), (.62, 8.6), (.40, 7), (.36, 5), (.36, 3), (.55, 1.2), (1.4, .58), (3.4, .30), (4.0, .22)], 70)
GLASS = [lathe("gl", inner + [(3.49, 23.04)] + outer + [(4.05, .12), (3.95, 0), (0, 0)], "glass", 128, Tr(GX, 0, T), smooth=70)]; LV = [round(10.4 + i * (15.0 - 10.4) / 8, 3) for i in range(9)]
def wineglass(k, z):      # the wine up to z, just touching into the glass, and climbing a little at the edge
    P = [(a + .03 if a > 0 else 0, b_ - .03) for a, b_ in inner if b_ < z]; rr = float(np.interp(z, [b_ for _, b_ in inner], [a for a, _ in inner])); return lathe("wg", P + [(rr + .03, z + .06), (rr - .10, z - .02), (rr - .35, z - .06), (rr * .5, z - .07), (0, z - .07)], "w_" + k, 128, Tr(GX, 0, T), smooth=60)
# ---- the bottles
BO = [(0, 1.6), (1.6, 1.2), (2.9, .35), (3.3, 0), (3.6, .1), (3.8, .5), (3.82, 1), (3.82, 17.6), (3.72, 18.9), (3.2, 20.4), (2.3, 21.8), (1.65, 23.2), (1.48, 24.6), (1.42, 29)]; BL = [(1.62, 29.05), (1.66, 29.5), (1.58, 30.0), (1.2, 30.1)]; BI = [(1.0, 29.9), (1.02, 24.6), (1.3, 23.0), (2.0, 21.6), (2.95, 20.2), (3.42, 18.8), (3.5, 17.6), (3.5, 1.4), (3.2, .9), (2.6, 1.0), (1.5, 1.7), (0, 2.1)]; BH = 30.1
def bottle(k, g, sealed=False, level=None):
    gl, _, _, _ = WINES[k]; o = [lathe("bt", BO + BL + BI, gl, 96, g, smooth=40)]
    a = np.linspace(-1.28, 1.28, 60); me = loft("lb", [np.stack([3.86 * np.sin(a), -3.86 * np.cos(a), np.full(60, z)], 1) for z in (5.2, 14.4)], "lab_" + k, closed=False, smooth=180, mat=g); uv = me.data.uv_layers.new(); co = [v.co for v in me.data.vertices]
    for l in me.data.loops: v = co[l.vertex_index]; uv.data[l.index].uv = (math.atan2(v.x, -v.y) / 2.56 + .5, (v.z - 5.2) / 9.2)
    o.append(me); cp = [(1.70, 23.35), (1.56, 24.6), (1.49, 27), (1.49, 28.4)] if not sealed else [(1.70, 23.35), (1.56, 24.6), (1.50, 28.9), (1.70, 29.0), (1.74, 29.6), (1.66, 30.1), (1.45, 30.2), (0, 30.2)]; o.append(lathe("cp", cp, "cap_" + k, 64, g, smooth=35)); o[-1].modifiers.new("s", "SOLIDIFY").thickness = .05
    V = [(a + .03 if a else 0, z) for a, z in BI[1:]]; lq = lathe("lq", [(0, 25.2), (1.0, 25.2)] + [v for v in V if v[1] < 25] , "w_" + k, 72, g, smooth=60)
    bm = bmesh.new(); bm.from_mesh(lq.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); up = (g.to_3x3().inverted() @ Vector((0, 0, 1))).normalized(); full = abs(bm.calc_volume()); hs = [v.co.dot(up) for v in bm.verts]; lo, hi = min(hs), max(hs)
    def cut(h): q = bm.copy(); bmesh.ops.bisect_plane(q, geom=q.verts[:] + q.edges[:] + q.faces[:], plane_co=up * h, plane_no=up, clear_outer=True); bmesh.ops.holes_fill(q, edges=[e for e in q.edges if e.is_boundary], sides=0); return q
    for _ in range(14):
        h = (lo + hi) / 2; q = cut(h); v = abs(q.calc_volume()); q.free()
        if v < full * (level or .93): lo = h
        else: hi = h
    q = cut(h); q.to_mesh(lq.data); q.free(); lq.data.set_sharp_from_angle(angle=.6); o.append(lq); return o
NP = 12; sm = lambda t: (lambda t: t * t * (3 - 2 * t))(min(1, max(0, t))); MOUTH = (GX - 3.0, 26.6)
def pose(p):
    th = math.radians(104) * sm((p - .25) / .75); P = [np.array(v, float) for v in ((-14, BH), (-8, 42), (2, 42), (MOUTH[0], MOUTH[1]))]; u = p ** 1.15; m_ = (1 - u) ** 3 * P[0] + 3 * u * (1 - u) ** 2 * P[1] + 3 * u * u * (1 - u) * P[2] + u ** 3 * P[3]; b_ = m_ - BH * np.array([sin(th), cos(th)]); return Tr(b_[0], 0, max(T, b_[1])) @ R(th, "Y")
def stream(k, ph):      # from the lip down into the glass, never quite the same twice
    rr = np.random.default_rng(40 + ph); x0, z0 = MOUTH[0] + .55, MOUTH[1] - 1.0; u = np.linspace(0, 1, 46); z = z0 - u * (z0 - 10.4); x = x0 + 2.35 * u ** .55; a = np.linspace(0, 2 * pi, 28, endpoint=False); f = rr.uniform(0, 6, 6); rad = .50 - .24 * u ** .5; rings = [np.stack([x_ + r_ * (1 + .16 * np.sin(a * 2 + 9 * q + f[0]) + .09 * np.sin(a * 3 - 21 * q + f[1]) + .07 * np.sin(31 * q + f[2])) * np.cos(a) + .05 * np.sin(14 * q + f[3]), r_ * (1 + .2 * np.sin(a * 2 + 8 * q + f[4])) * np.sin(a), np.full(28, z_)], 1) for x_, z_, r_, q in zip(x, z, rad, u)]; return [loft("st", rings, "s_" + k, caps=True, smooth=180)]
# ---- the crate: six bottles on wood wool
def crate():
    o0 = set(bpy.data.objects); g = CG; X, Y, Z = 51, 34, 11.5
    rbox(X, 1.2, 11.6, "pine", g @ Tr(0, -Y / 2, 0), .15, 2); rbox(X, 1.2, 11.6, "pine", g @ Tr(0, Y / 2, 0), .15, 2)
    for z in (0, 6): 0; [rbox(1.2, Y - 1.2, 5.6, "pine", g @ Tr(s * (X / 2 - .6), 0, z), .15, 2) for s in (-1, 1)]
    rbox(X, Y, .8, "pine", g, .1, 2); [rbox(2, 2, 11.2, "pine", g @ Tr(a * (X / 2 - 2.2), b * (Y / 2 - 1.6), .4), .1, 2) for a in (-1, 1) for b in (-1, 1)]
    q = np.random.default_rng(6); flat("wool", (.66, .50, .28), .8); [tube("wl", (lambda p, a: [(max(-24, min(24, p[0] + 4.5 * t * cos(a + t) + .5 * sin(t * 5))), max(-15.6, min(15.6, p[1] + 4.5 * t * sin(a + t))), max(1, p[2] + .7 * sin(t * 4 + a))) for t in np.linspace(-1, 1, 12)])((q.uniform(-22, 22), q.uniform(-14, 14), q.uniform(1, 3.4)), q.uniform(0, 6)), .10, "wool", n=4, mat=g, caps=False) for _ in range(1500)]; return [o for o in bpy.data.objects if o not in o0]
CG = Tr(1, -6, 0) @ R(.06, "Z")
def slot(i): return CG @ Tr(-20 + 8 * i, -15.1, 6.3) @ R(-pi / 2, "X") @ R(pi, "Z") @ R(pi, "Z")
def cratecam():
    c.location = (1, -88, 78); c.rotation_euler = (Vector((1, -3, 2)) - c.location).to_track_quat("-Z", "Y").to_euler(); cd.dof.focus_distance = 112; cd.shift_y = 0; cd.shift_x = .5 - 960 / W; cd.lens = 100 * 3000 / W
def see(p): bpy.context.view_layer.update(); from bpy_extras.object_utils import world_to_camera_view as wc; v = wc(S, c, Vector(p)); return [round(v.x * W, 1), round((1 - v.y) * H, 1)]
# ---- the light: a low sun from behind, the sky, and what the terrace gives back
sl = bpy.data.lights.new("sun", "SUN"); sl.energy = 17; sl.color = (1, .66, .36); sl.angle = .02; so = link(bpy.data.objects.new("sun", sl)); so.rotation_euler = Vector((.66, -.60, -.34)).to_track_quat("-Z", "Y").to_euler()
area(150, 90, (30, -150, 110), (0, 0, 5), 62000, (1, .84, .66)); w = S.world.node_tree; N, L = w.nodes.new, w.links.new; tc = N("ShaderNodeTexCoord"); sx = N("ShaderNodeSeparateXYZ"); L(tc.outputs["Generated"], sx.inputs[0]); L(ramp(N, L, sx.outputs[2], [(0, (1.7, 1.0, .50)), (.06, (1.6, 1.08, .68)), (.19, (.86, .92, 1.0)), (.45, (.34, .50, .80))]), w.nodes["Background"].inputs[0]); w.nodes["Background"].inputs[1].default_value = .62
hide = lambda o, v=True: [setattr(q, "hide_render", v) for q in o]; drop = lambda o: [bpy.data.objects.remove(q, do_unlink=True) for q in o]
PROPS = [o for o in bpy.data.objects if o not in TABLE0 and o.type == "MESH" and o not in GLASS]
def region(b): rb.use_border = b is not None; rb.use_crop_to_border = False; (b and [setattr(rb, f"border_{n}", v) for n, v in zip(("min_x", "max_x", "min_y", "max_y"), (b[0] / W, b[2] / W, 1 - b[3] / H, 1 - b[1] / H))])
REG = dict(g=(960, 660, 2040, 1800), b=(0, 0, 2040, 1800), s=(1020, 560, 1280, 1170)); json.dump(dict(W=W, H=H, levels=[proj(GX, 0, T + z) + [round(30 * float(np.interp(z, [b_ for _, b_ in inner], [a for a, _ in inner])), 1)] for z in LV], rim=proj(GX, 0, T + 23), mouth=proj(MOUTH[0], 0, MOUTH[1]), reg=REG, NP=NP), open("out/geo.json", "w"))
def do(n):
    k = n.split("_"); region(None)
    if k[0] == "plate": shoot(os.path.abspath(f"out/{n}.png"))
    if k[0] == "g": o = wineglass(k[1], LV[int(k[2])]); region(REG["g"] if k[2] == "8" else (990, 660, 1365, 1455)); shoot(os.path.abspath(f"out/{n}.png")); drop([o])
    if k[0] == "b": o = bottle(k[1], pose(int(k[2]) / (NP - 1))); region(REG["b"]); shoot(os.path.abspath(f"out/{n}.png")); drop(o)
    if k[0] == "s": hide(GLASS); o = stream(k[1], int(k[2])) if k[1] != "none" else []; region(REG["s"]); shoot(os.path.abspath(f"out/{n}.png")); drop(o); hide(GLASS, False)
    if k[0] == "c":
        global CR
        if "CR" not in globals(): CR = crate(); hide(GLASS + PROPS); cratecam(); q = [see(CG @ Vector(p)) for p in ((-16, -17.65, 10.9), (16, -17.65, 10.9), (16, -17.65, .8), (-16, -17.65, .8))]; json.dump(dict(text=q, slots=[see(slot(i) @ Vector((0, -3.8, 14))) for i in range(6)], x=[[see(CG @ Vector((-20 + 8 * i + e, y, 9)))[0] for e in (-4, 4) for y in (-16, 16)] for i in range(6)]), open("out/crate.json", "w"))
        o = [] if k[1] == "empty" else sum([bottle(k[1], slot(i), True) for i in range(6)], []); shoot(os.path.abspath(f"out/{n}.png")); drop(o)
a = sys.argv[1]
if a == "look":
    _, _, f, k, p, lv = sys.argv[:6]
    if p != "-": bottle(k, pose(float(p)))
    if lv != "-": wineglass(k, float(lv)); stream(k, 1) if p == "1" else 0
    shoot(os.path.abspath(f))
if a == "job":
    for n in sys.argv[2].split(","):
        if not os.path.exists(f"out/{n}.png"): do(n); print("DONE", n, round(time.time() - t0), flush=True)
print("TIME", round(time.time() - t0))
