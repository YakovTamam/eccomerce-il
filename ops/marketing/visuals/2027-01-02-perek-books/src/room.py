# a reading table at night, in a shop full of books. MODE home: five books standing on the table. MODE stage: one book, and room beside it to open.
import sys, time, json; from book import *
t0 = time.time(); W, H = 2880, 1800; SP = int(os.environ.get("SPP", 24)); SC = float(os.environ.get("SC", 1)); MODE = os.environ.get("MODE", "home")
CAM = dict(home=dict(px=29.5, ox=905, oy=1455, dist=150., el=math.radians(13)), stage=dict(px=48.0, ox=850, oy=1215, dist=105., el=math.radians(25)))[MODE]; EL, DIST, PX, OX, OY = CAM["el"], CAM["dist"], CAM["px"], CAM["ox"], CAM["oy"]
def proj(x, y, z): d = np.array([0, -cos(EL), sin(EL)]); u = np.array([0, sin(EL), cos(EL)]); p = np.array([x, y, z]); q = DIST - p @ d; return OX + PX * DIST * x / q, OY - PX * DIST * (p @ u) / q, DIST / q
reset(); setup(); mats(); d = Vector((0, -cos(EL), sin(EL))); scene(W, H, SP, tuple(d * DIST), (0, 0, 0), 50); S = bpy.context.scene; c = S.camera; rb = S.render; rb.threads = int(os.environ.get("CYT", 4)); big = max(W, H); c.data.sensor_width = 36; c.data.lens = 36 * DIST / (big / PX); c.data.shift_x = (.5 - OX / W) * W / big; c.data.shift_y = (OY / H - .5) * H / big; c.data.clip_end = 4000
dof = c.data.dof; dof.use_dof = True; dof.focus_distance = DIST - (4 if MODE == "home" else 1); dof.aperture_fstop = c.data.lens / 50 * (.021 if MODE == "home" else .042); S.cycles.max_bounces = 8; S.cycles.diffuse_bounces = 3; S.cycles.transparent_max_bounces = 12
T = lambda x, y, z=0, a=0: Tr(x, y, z) @ R(a, "Z")
def frame(bx, k=1.):
    k *= SC; rb.resolution_x, rb.resolution_y = round(W * k), round(H * k); rb.resolution_percentage = 100; rb.use_border = bool(bx); rb.use_crop_to_border = bool(bx)
    if bx: rb.border_min_x, rb.border_max_x, rb.border_min_y, rb.border_max_y = bx[0] / W, bx[2] / W, 1 - bx[3] / H, 1 - bx[1] / H
def plank(n, lt, dark, rough=.34, coat=.35):
    m, b = principled(n, **{"Roughness": rough, "Coat Weight": coat, "Coat Roughness": .16}); N, L, b = nodes(m); v = coords(N, L, (.012, .40, .40)); z = noise(N, L, v, 1.6, 9, 1.0); f = noise(N, L, coords(N, L, (.05, 3, 3)), 2.5, 4); L(ramp(N, L, z, [(.30, dark), (.50, lt), (.60, tuple(q * .82 for q in lt)), (.74, lt)]), b.inputs["Base Color"]); bump(N, L, f, b, .10, .02)
plank("walnut", (.165, .075, .034), (.060, .025, .012)); plank("case", (.10, .050, .028), (.045, .020, .012), .5, .1)
for i in range(7): rbox(260, 14.9, 4, "walnut", T((i * 53) % 70 - 30, -44 + i * 15, -4), .10, 2)
# --- far: the bookcase, and the window with the night in it
FY = 92; r = np.random.default_rng(21); SPINE = [(.25, .035, .03), (.035, .09, .13), (.05, .11, .06), (.42, .26, .11), (.30, .16, .07), (.10, .06, .045), (.48, .40, .28), (.12, .10, .20), (.36, .10, .05)]
for i, q in enumerate(SPINE): cloth(f"s{i}", q)
WX0, WX1 = (10, 62) if MODE == "stage" else (-2, 52)
rbox(700, 3, 260, "case", T(0, FY + 14, -80), .1, 1); base = -72
def row(x0, x1, z, hh):
    x = x0
    while x < x1 - 5:
        if r.random() < .07: x += r.uniform(3, 9); continue
        n = int(r.integers(2, 7)); m = f"s{r.integers(0, 9)}"; w_ = r.uniform(2.2, 4.6); h = hh * r.uniform(.66, .92); lean = r.random() < .10
        for _ in range(n if r.random() < .5 else 1):
            if x + w_ > x1: break
            hq = h * r.uniform(.97, 1.0); rbox(w_ - .12, 15, hq, m, T(x + w_ / 2, FY + 3 + r.uniform(-1, 1), z) @ (R(-.16, "Y") if lean else I4), .25, 2)
            if r.random() < .6: [rbox(w_ - .10, .3, .35, "foil", T(x + w_ / 2, FY - 4.8, z + hq * q), .05, 1) for q in (.18, .80)]
            x += w_ + (1.8 if lean else 0); m = m if r.random() < .8 else f"s{r.integers(0, 9)}"
for a, b in ((-150, WX0 - 7), (WX1 + 7, 190)):
    for zi in range(6): z = base + zi * 31; rbox(b - a, 20, 2.4, "case", T((a + b) / 2, FY + 2, z - 2.4), .3, 2); row(a + 2, b - 2, z, 28.5)
    for x in np.arange(a, b + 1, (b - a) / (2 if b - a < 130 else 3)): rbox(3, 21, 200, "case", T(x, FY + 1.5, base - 2), .4, 2)
m, b = principled("sky_", **{"Base Color": (0, 0, 0, 1), "Roughness": 1.}); N, L, b = nodes(m); co = N("ShaderNodeTexCoord"); sp = N("ShaderNodeSeparateXYZ"); L(co.outputs["Object"], sp.inputs[0]); mr = N("ShaderNodeMapRange"); mr.inputs[1].default_value = -10; mr.inputs[2].default_value = 75; L(sp.outputs["Z"], mr.inputs[0]); L(ramp(N, L, mr.outputs[0], [(0, (.045, .075, .16)), (.5, (.020, .048, .13)), (1, (.008, .020, .07))]), b.inputs["Emission Color"]); b.inputs["Emission Strength"].default_value = .95
w0, w1 = WX0, WX1; rbox(w1 - w0, .5, 200, "sky_", T((w0 + w1) / 2, FY + 9, -70), .01, 1); [rbox(a, 5, 200, "case", T(x, FY + 1, -70), .4, 2) for x, a in ((w0 - 3, 6), (w1 + 3, 6), ((w0 + w1) / 2, 2.4), (w0 + (w1 - w0) * .25, 1.1), (w0 + (w1 - w0) * .75, 1.1))]; [rbox(w1 - w0, 4, 1.6, "case", T((w0 + w1) / 2, FY + 1, z), .3, 1) for z in (-26, 0, 26, 52)]
for i in range(34): x, z = r.uniform(w0 + 2, w1 - 2), (-44 if MODE == "stage" else -14) + 50 * r.random() ** 1.6; eb(r.uniform(.28, .6), "town" if i % 4 else "town2", T(x, FY + 8.4, z), (1, .2, 1), 10) if i else (light("town", (1, .62, .26), 4), light("town2", (.55, .78, 1), 2.5))
# --- the lamp, at the back on the left
def lampat(x, y, s=1.):
    g = T(x, y) @ S3(s, s, s); lathe("lb", [(0, 0), (7, 0), (7, .7), (5.6, 1.5), (1.1, 2.3), (.75, 4), (.75, 19), (1.3, 19.6), (.7, 20.4), (.5, 30)], "brass", n=64, mat=g); n = 96; R_ = [[(rr * (1 + .016 * cos(i * pi)) * cos(i * 2 * pi / n), rr * (1 + .016 * cos(i * pi)) * sin(i * 2 * pi / n), z) for i in range(n)] for rr, z in ((11.2, 19), (9.6, 24), (8.0, 29), (6.4, 34))]; o = loft("sh", R_, "shade", smooth=20, mat=g); eb(2.2, "bulb", g @ Tr(0, 0, 26), n=24)
    l = bpy.data.lights.new("lamp", "POINT"); l.energy = 30000 * s * s * (1.0 if MODE == "home" else .9); l.color = (1, .66, .34); l.shadow_soft_size = 3.2; q = link(bpy.data.objects.new("lamp", l)); q.matrix_world = g @ Tr(0, 0, 25.5); q.visible_camera = False
m, b = principled("shade", **{"Base Color": (.82, .62, .36, 1), "Roughness": .9}); t = m.node_tree; N, L = t.nodes.new, t.links.new; tl = N("ShaderNodeBsdfTranslucent"); tl.inputs[0].default_value = (.95, .62, .30, 1); df = N("ShaderNodeBsdfDiffuse"); df.inputs[0].default_value = (.80, .62, .40, 1); mx = N("ShaderNodeMixShader"); mx.inputs[0].default_value = .45; L(df.outputs[0], mx.inputs[1]); L(tl.outputs[0], mx.inputs[2]); L(mx.outputs[0], [n for n in t.nodes if n.type == "OUTPUT_MATERIAL"][0].inputs[0]); light("bulb", (1, .80, .5), 20)
lampat(*((-31, 33, 1.12) if MODE == "home" else (-25.5, 27, .92)))
# --- near: a cup of tea, glasses, a few books that lie about
def cup(x, y, z=0):
    g = T(x, y, z); lathe("sc", [(0, .2), (3.2, .2), (6.6, 1.1), (6.7, 1.3), (3.4, .6), (0, .6)], "china", mat=g); lathe("cp", [(0, .6), (2.2, .6), (3.6, 2.4), (4.2, 5.6), (4.0, 5.6), (3.4, 2.6), (2.0, 1.0), (0, 1.0)], "china", mat=g); lathe("tea", [(0, 4.6), (3.9, 4.6)], "tea", mat=g); tube("hd", [(4.0 + 1.9 * sin(t), 0, 3.3 - 1.4 * cos(t)) for t in np.linspace(.1, pi - .1, 20)], .36, "china", mat=g @ R(-.7, "Z"), up=(0, 1, 0))
principled("china", **{"Base Color": (.70, .66, .58, 1), "Roughness": .18, "Coat Weight": .6}); principled("tea", **{"Base Color": (.22, .06, .012, 1), "Roughness": .03, "Coat Weight": 1.})
def lying(x, y, z, a, k, s=.9): half_ = mats; mt = T(x, y, z, a) @ S3(s, s, s); rbox(15.4, 21.8, .24, k, mt, .07, 2); rbox(15, 21, 2.2, "leaves", mt @ Tr(-.1, 0, .24), .05, 1); rbox(15.4, 21.8, .24, k, mt @ Tr(0, 0, 2.44), .07, 2); rbox(.24, 21.8, 2.68, k, mt @ Tr(7.7, 0, 0), .07, 2); return z + 2.68 * s
# --- light of the room
def lightsof():
    area(120, 90, (-60, -70, 110), (0, 0, 4), 115000 if MODE == "home" else 125000, (1, .80, .60)); area(70, 120, (110, 40, 80), (0, 10, 6), 16000, (.42, .60, 1)); area(200, 30, (-40, 40, 110), (-40, FY, 20), 26000, (1, .66, .38)); w = S.world.node_tree.nodes["Background"]; w.inputs[0].default_value = (.40, .52, .80, 1); w.inputs[1].default_value = .10; S.view_settings.exposure = float(os.environ.get("EXP", .45 if MODE == "home" else .22))
lightsof()
