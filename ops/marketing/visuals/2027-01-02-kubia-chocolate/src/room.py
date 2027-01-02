# a chocolate maker's kitchen in the late afternoon: glazed tiles, a stone counter, copper. MODE home: four bars. MODE stage: one.
import sys, time, json; from bar import *; from PIL import Image, ImageDraw, ImageFont
t0 = time.time(); W, H = 2880, 1800; SP = int(os.environ.get("SPP", 24)); SC = float(os.environ.get("SC", 1)); MODE = os.environ.get("MODE", "home")
CAM = dict(home=dict(px=46.5, ox=925, oy=1500, dist=128., el=math.radians(13)), stage=dict(px=78., ox=850, oy=1470, dist=96., el=math.radians(23)))[MODE]; EL, DIST, PX, OX, OY = CAM["el"], CAM["dist"], CAM["px"], CAM["ox"], CAM["oy"]
DV, UV = np.array([0, -cos(EL), sin(EL)]), np.array([0, sin(EL), cos(EL)])
def proj(x, y, z): p = np.array([x, y, z]); q = DIST - p @ DV; return OX + PX * DIST * x / q, OY - PX * DIST * (p @ UV) / q, DIST / q
def unproj(X, Y, near): q = DIST / near; return np.array([(X - OX) / PX / near, 0, 0]) + DV * (DIST - q) + UV * ((OY - Y) / PX / near)      # the place that is drawn at X, Y and is `near` times larger
reset(); setup(); d = Vector(DV); scene(W, H, SP, tuple(d * DIST), (0, 0, 0), 50); S = bpy.context.scene; c = S.camera; rb = S.render; rb.threads = int(os.environ.get("CYT", 4)); big = max(W, H); c.data.sensor_width = 36; c.data.lens = 36 * DIST / (big / PX); c.data.shift_x = (.5 - OX / W) * W / big; c.data.shift_y = (OY / H - .5) * H / big; c.data.clip_end = 9000
dof = c.data.dof; dof.use_dof = True; dof.focus_distance = DIST - 4; dof.aperture_fstop = c.data.lens / 50 * (.34 if MODE == "home" else .30); S.cycles.max_bounces = 9; S.cycles.diffuse_bounces = 3; S.cycles.transparent_max_bounces = 12
T = lambda x, y, z=0, a=0: Tr(x, y, z) @ R(a, "Z")
def frame(bx, k=1.):
    k *= SC; rb.resolution_x, rb.resolution_y = round(W * k), round(H * k); rb.resolution_percentage = 100; rb.use_border = bool(bx); rb.use_crop_to_border = bool(bx)
    if bx: rb.border_min_x, rb.border_max_x, rb.border_min_y, rb.border_max_y = bx[0] / W, bx[2] / W, 1 - bx[3] / H, 1 - bx[1] / H
mats()
def plank(n, lt, dark, rough=.42, coat=.15, s=1.):
    m, b = principled(n, **{"Roughness": rough, "Coat Weight": coat, "Coat Roughness": .2}); N, L, b = nodes(m); z = noise(N, L, coords(N, L, (.05 * s, .8 * s, .8 * s)), 1.6, 9, 1.0); L(ramp(N, L, z, [(.30, dark), (.50, lt), (.60, tuple(q * .8 for q in lt)), (.74, lt)]), b.inputs["Base Color"]); bump(N, L, noise(N, L, coords(N, L, (.2, 6, 6)), 2.5, 4), b, .18, .02)
plank("walnut2", (.16, .072, .032), (.065, .028, .013)); plank("oak", (.36, .20, .09), (.20, .10, .04))
m, b = principled("copper", **{"Base Color": (.82, .36, .18, 1), "Metallic": 1., "Roughness": .17}); N, L, b = nodes(m); L(ramp(N, L, noise(N, L, coords(N, L), .5, 6), [(.3, (.12,) * 3), (.7, (.30,) * 3)]), b.inputs["Roughness"]); v = N("ShaderNodeTexVoronoi"); v.inputs["Scale"].default_value = .75; L(coords(N, L), v.inputs["Vector"]); bump(N, L, v.outputs["Distance"], b, .12, .12)
m, b = principled("stone", **{"Roughness": .3, "Coat Weight": .3, "Coat Roughness": .1}); N, L, b = nodes(m); v = N("ShaderNodeTexVoronoi"); v.inputs["Scale"].default_value = .9; L(coords(N, L), v.inputs["Vector"]); s = N("ShaderNodeSeparateColor"); L(v.outputs["Color"], s.inputs[0]); col = ramp(N, L, s.outputs[0], [(.0, (.60, .52, .42)), (.45, (.66, .59, .49)), (.72, (.50, .40, .30)), (.86, (.72, .67, .58)), (1., (.34, .24, .17))]); mx = N("ShaderNodeMix"); mx.data_type = "RGBA"; L(ramp(N, L, v.outputs["Distance"], [(.22, (1, 1, 1)), (.34, (0, 0, 0))]), mx.inputs[0]); mx.inputs[6].default_value = (.66, .60, .51, 1); L(col, mx.inputs[7]); L(mx.outputs[2], b.inputs["Base Color"]); L(ramp(N, L, noise(N, L, coords(N, L), .2, 7), [(.3, (.42,) * 3), (.7, (.24,) * 3)]), b.inputs["Roughness"])
TILE = [(.012, .115, .110), (.016, .145, .135), (.010, .095, .098), (.022, .175, .155), (.014, .125, .125)]
for i, q in enumerate(TILE): m, b = principled(f"tile{i}", **{"Roughness": .13, "Coat Weight": .7, "Coat Roughness": .05}); N, L, b = nodes(m); L(ramp(N, L, noise(N, L, coords(N, L), .28, 6, .5), [(.3, tuple(p * .7 for p in q)), (.7, tuple(p * 1.35 for p in q))]), b.inputs["Base Color"]); bump(N, L, noise(N, L, coords(N, L), .22, 3), b, .35, .35)
for n, c_, ro in (("grout", (.33, .33, .29), .9), ("dark", (.02, .018, .016), .9), ("iron", (.02, .02, .02), .4), ("pap_gold", (.62, .33, .045), .6), ("pap_red", (.44, .060, .030), .6), ("pap_pink", (.72, .36, .30), .6), ("pap_cream", (.74, .64, .47), .65), ("frame_", (.70, .64, .53), .5)): principled(n, **{"Base Color": (*c_, 1), "Roughness": ro})
principled("foil", **{"Base Color": (.86, .60, .30, 1), "Metallic": 1., "Roughness": .25}); principled("glassy", **{"Base Color": (.93, .96, .95, 1), "Roughness": .02, "Transmission Weight": 1., "IOR": 1.45}); principled("melt", **{"Base Color": (.060, .020, .009, 1), "Roughness": .08, "Coat Weight": .8, "Coat Roughness": .03})
WY = 50. if MODE == "home" else 46.; TZ = -.0; rr = np.random.default_rng(4); ts = 10.4; proto = {}
for i in range(-13, 14):
    for j in range(0, 8):
        k = int(rr.integers(0, 5)); g = Tr(i * ts, WY, j * ts + .2) @ Tr(0, 0, 5) @ R(rr.normal(0, .010), "X") @ R(rr.normal(0, .010), "Z") @ Tr(0, 0, -5); off = Vector((rr.uniform(-50, 50), 0, rr.uniform(-50, 50)))
        if (k, i % 3) not in proto: o = rbox(ts - .32, .9, ts - .32, f"tile{k}", g, .32, 4); proto[(k, i % 3)] = o
        else: q = inst(proto[(k, i % 3)], g); m_ = q.modifiers.new("b", "BEVEL"); m_.width = .32; m_.segments = 4
mesh("grout", [(-170, WY, -5), (170, WY, -5), (170, WY, 100), (-170, WY, 100)], [(0, 1, 2, 3)], "grout"); CF = -24 if MODE == "home" else -60
rbox(340, WY - CF, 4, "stone", T(0, (WY + CF) / 2, -4), .5, 5)
def sky(): m, b = principled("gard", **{"Base Color": (0, 0, 0, 1)}); N, L, b = nodes(m); z = noise(N, L, coords(N, L), .06, 5, .7); L(ramp(N, L, z, [(.30, (.30, .24, .08)), (.44, (.70, .52, .20)), (.56, (1., .78, .42)), (.68, (1., .90, .66))]), b.inputs["Emission Color"]); b.inputs["Emission Strength"].default_value = 1.9
sky()
def window(x0, x1, z0, z1): rbox(x1 - x0, .4, z1 - z0, "gard", T((x0 + x1) / 2, WY - .9, z0), .01, 1); [rbox(2.4 if x in (x0, x1) else 1.3, 3, z1 - z0, "frame_", T(x, WY - 1.8, z0), .2, 2) for x in np.linspace(x0, x1, 3)]; [rbox(x1 - x0 + 2, 3, 1.5, "frame_", T((x0 + x1) / 2, WY - 1.8, z), .2, 2) for z in np.linspace(z0, z1, 3)]; rbox(x1 - x0 + 8, 9, 2, "stone", T((x0 + x1) / 2, WY - 3.5, z0 - 2), .3, 2)
def pan(x, z, r, h, y=None): g = Tr(x, y or WY - 3 - h * .2, z) @ R(pi / 2, "X"); lathe("pan", [(0, 0), (r * .93, 0), (r, r * .08), (r * 1.02, h), (r * .99, h), (r * .95, r * .1), (0, .25)], "copper", n=72, mat=g, smooth=50); tube("ph", [(0, r * 1.0, h * .8), (0, r * 1.5, h * .8 + .6), (0, r * 2.3, h * .8 + .5)], .45, "iron", n=10, mat=g); tube("hook", [(0, r * 2.3, h * .8 + .5), (0, r * 2.4, h * .8 - .6), (0, r * 2.3, h * .8 - 1.4)], .22, "iron", n=8, mat=g)
def bowl(x, y, r=7): g = T(x, y); lathe("bowl", [(0, 0), (r * .5, 0), (r * .86, r * .28), (r, r * .78), (r * 1.06, r * .82), (r * 1.02, r * .84), (r * .96, r * .8), (r * .82, r * .32), (0, r * .1)], "copper", n=96, mat=g, smooth=60); disc(r * .93, .2, "melt", g @ Tr(0, 0, r * .60), .05, 72); tube("spat", bez([(r * .1, 0, r * .55), (r * .7, r * .1, r * 1.0), (r * 1.6, r * .25, r * 1.55)], 30), np.linspace(.75, .4, 30), "oak", n=16, mat=g)
def jar(x, y, r, h, m, z=0): g = T(x, y, z); lathe("jar", [(0, 0), (r, 0), (r, h), (r * .8, h + .8), (r * .8, h + 1.6), (r * .72, h + 1.6), (r * .72, h + .6), (r * .92, h - .1), (r * .92, .3), (0, .3)], "glassy", n=64, mat=g, smooth=40).visible_shadow = False; disc(r * .9, h * .72, m, g @ Tr(0, 0, .35), .2, 40); disc(r * .84, 1.6, "oak", g @ Tr(0, 0, h + 1.5), .3, 40)
def label(text, w, h, g, bg=(236, 222, 190), fg=(46, 20, 10)):
    f = f"out/lab_{abs(hash(text)) % 99999}.png"; im = Image.new("RGB", (int(w * 120), int(h * 120)), bg); dr = ImageDraw.Draw(im); dr.rectangle([14, 14, im.width - 15, im.height - 15], outline=(176, 120, 52), width=7); ft = ImageFont.truetype("fonts/suez.ttf", int(h * 62)); t = text; bb = dr.textbbox((0, 0), t, font=ft); s = min(1, (im.width - 70) / (bb[2] - bb[0])); ft = ImageFont.truetype("fonts/suez.ttf", int(h * 62 * s)); bb = dr.textbbox((0, 0), t, font=ft); dr.text(((im.width - bb[2] - bb[0]) / 2, (im.height - bb[3] - bb[1]) / 2), t, font=ft, fill=fg); im.save(f)
    n = f"lab{len(M)}"; m, b = principled(n, **{"Roughness": .7}); N, L, b = nodes(m); i = N("ShaderNodeTexImage"); i.image = bpy.data.images.load(os.path.abspath(f)); L(i.outputs[0], b.inputs["Base Color"]); o = mesh("lab", [(-w / 2, -h / 2, 0), (w / 2, -h / 2, 0), (w / 2, h / 2, 0), (-w / 2, h / 2, 0)], [(0, 1, 2, 3)], n, mat=g); u = o.data.uv_layers.new(); [setattr(u.data[k], "uv", q) for k, q in enumerate([(0, 0), (1, 0), (1, 1), (0, 1)])]; return o
SW, SD, SH = 15.0, 11.3, 2.0
def sleeve(m, g, w=SW, text=None):        # a paper sleeve, open at its two ends, lying where the bar lies
    a, t, n = .25, .05, 6; out = []
    for s, (hw, hh) in ((1, (SD / 2, SH / 2)), (-1, (SD / 2 - t, SH / 2 - t))): out.append([(0, sy * (hw - a) + a * cos(q), sz * (hh - a) + a * sin(q) + SH / 2 - .1) for sy, sz, q0 in ((1, 1, 0), (-1, 1, pi / 2), (-1, -1, pi), (1, -1, 1.5 * pi)) for q in np.linspace(q0, q0 + pi / 2, n)])
    R_ = lambda r, x: [(x, p[1], p[2]) for p in r]; loft("sl", [R_(out[0], -w / 2), R_(out[0], w / 2), R_(out[1], w / 2), R_(out[1], -w / 2)], m, loop=True, smooth=50, mat=g); [rbox(w, .22, .012, "foil", g @ Tr(0, y, SH - .1), .004, 1) for y in (-SD / 2 + .9, SD / 2 - .9)]
    if text: label(text, min(w * .72, 8.6), 3.6, g @ Tr(0, 0, SH - .07))
def group(f, g): B4 = set(bpy.data.objects); f(); bpy.context.view_layer.update(); new = set(bpy.data.objects) - B4; [setattr(o, "matrix_world", g @ o.matrix_world) for o in new]; return new
def scatter(x, y, items, seed=0, s=3.):
    r = np.random.default_rng(seed)
    for k in items: a, q = r.uniform(0, 6.3), s * r.uniform(.2, 1) ** .5; g = T(x + q * cos(a), y + q * sin(a), 0, r.uniform(0, 6.3)); dict(h=lambda: hazelnut(g @ Tr(0, 0, .74) @ R(r.uniform(.7, 1.9), "X")), p=lambda: pistachio(g @ Tr(0, 0, .45)), r=lambda: raspberry(g @ Tr(0, 0, .75) @ R(1.35, "X") @ Tr(0, 0, -.6)))[k]()
def lightsof():
    sun = bpy.data.lights.new("sun", "SUN"); sun.energy = 5.2; sun.angle = .014; sun.color = (1, .80, .56); o = link(bpy.data.objects.new("sun", sun)); v = Vector((.80, .52, -.52)).normalized(); o.rotation_euler = v.to_track_quat("-Z", "Y").to_euler()
    gx = Vector(AIM) - v * 260; X = v.cross(Vector((0, 0, 1))).normalized(); Y = X.cross(v).normalized(); M_ = Matrix([[X[i], Y[i], v[i], gx[i]] for i in range(3)] + [[0, 0, 0, 1]]); G = [rbox(w, h, .5, "dark", M_ @ Tr(a, b_), .01, 1) for a, b_, w, h in GOBO]
    for g in G: g.name = "gobo"; g.visible_camera = False; g.visible_diffuse = False; g.visible_glossy = False
    area(60, 60, (-85, -30, 60), (0, 0, 6), 62000, (1, .93, .84)); area(70, 30, (50, -90, 75), (0, 0, 5), 42000, (1, .95, .88)); area(4, 46, (-30, 24, 46), (0, 0, 6), 5200, (1, .9, .74)); w = S.world.node_tree.nodes["Background"]; w.inputs[0].default_value = (.85, .90, .92, 1); w.inputs[1].default_value = .32; S.view_settings.exposure = float(os.environ.get("EXP", 0))
AIM = (-3, 0, 12) if MODE == "home" else (-2, 0, 6); w_, h_ = (26, 19) if MODE == "home" else (19, 15); BG = 600
GOBO = [(-BG / 2 - w_, 0, BG, 900), (BG / 2 + w_, 0, BG, 900), (0, BG / 2 + h_, 2 * w_ + 9, BG), (0, -BG / 2 - h_, 2 * w_ + 9, BG)] + [(x, 0, 1.5, 140) for x in np.linspace(-w_, w_, 4)[1:-1]] + [(0, 0, 2 * w_, 1.5)]
if MODE == "home": pan(33, 27, 6.6, 4); pan(49, 29, 5.2, 3.6); rbox(60, 1.2, 1.2, "copper", T(52, WY - 2.2, 43.4), .3, 2); bowl(33, 27, 7.4); jar(47, 30, 4, 8.5, "haz")
elif not os.environ.get("BARE"): window(-47, -17, 13, 52); pan(5, 26, 6.6, 4); pan(21, 28, 5.2, 3.6); pan(35, 30, 4.2, 3.2); rbox(54, 1.2, 1.2, "copper", T(20, WY - 2.2, 43), .3, 2); bowl(-15.5, 21, 7.2); jar(20, 27, 4, 8.5, "haz"); jar(29, 30, 3.5, 7, "nutg")
lightsof()
