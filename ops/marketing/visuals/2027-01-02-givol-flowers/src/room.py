# a flower workshop in the morning: a worktable, buckets by the window, sun on the plaster. MODE home: four bouquets. MODE stage: one.
import sys, time, json; from flora import *
t0 = time.time(); W, H = 2880, 1800; SP = int(os.environ.get("SPP", 24)); SC = float(os.environ.get("SC", 1)); MODE = os.environ.get("MODE", "home")
CAM = dict(home=dict(px=24.3, ox=880, oy=1400, dist=190., el=math.radians(11)), stage=dict(px=33.0, ox=850, oy=1510, dist=150., el=math.radians(11)))[MODE]; EL, DIST, PX, OX, OY = CAM["el"], CAM["dist"], CAM["px"], CAM["ox"], CAM["oy"]
def proj(x, y, z): d = np.array([0, -cos(EL), sin(EL)]); u = np.array([0, sin(EL), cos(EL)]); p = np.array([x, y, z]); q = DIST - p @ d; return OX + PX * DIST * x / q, OY - PX * DIST * (p @ u) / q, DIST / q
reset(); setup(); fmats(); d = Vector((0, -cos(EL), sin(EL))); scene(W, H, SP, tuple(d * DIST), (0, 0, 0), 50); S = bpy.context.scene; c = S.camera; rb = S.render; rb.threads = int(os.environ.get("CYT", 4)); big = max(W, H); c.data.sensor_width = 36; c.data.lens = 36 * DIST / (big / PX); c.data.shift_x = (.5 - OX / W) * W / big; c.data.shift_y = (OY / H - .5) * H / big; c.data.clip_end = 6000
dof = c.data.dof; dof.use_dof = True; dof.focus_distance = DIST - 2; dof.aperture_fstop = c.data.lens / 50 * (.030 if MODE == "home" else .034); S.cycles.max_bounces = 8; S.cycles.diffuse_bounces = 3; S.cycles.transparent_max_bounces = 12
T = lambda x, y, z=0, a=0: Tr(x, y, z) @ R(a, "Z")
def frame(bx, k=1.):
    k *= SC; rb.resolution_x, rb.resolution_y = round(W * k), round(H * k); rb.resolution_percentage = 100; rb.use_border = bool(bx); rb.use_crop_to_border = bool(bx)
    if bx: rb.border_min_x, rb.border_max_x, rb.border_min_y, rb.border_max_y = bx[0] / W, bx[2] / W, 1 - bx[3] / H, 1 - bx[1] / H
def plank(n, lt, dark, rough=.5, coat=.08):
    m, b = principled(n, **{"Roughness": rough, "Coat Weight": coat, "Coat Roughness": .25}); N, L, b = nodes(m); z = noise(N, L, coords(N, L, (.012, .40, .40)), 1.6, 9, 1.0); f = noise(N, L, coords(N, L, (.05, 3, 3)), 2.5, 4); L(ramp(N, L, z, [(.30, dark), (.50, lt), (.60, tuple(q * .86 for q in lt)), (.74, lt)]), b.inputs["Base Color"]); bump(N, L, f, b, .22, .03)
plank("oak", (.40, .255, .145), (.25, .145, .075)); plank("frame_", (.10, .145, .115), (.075, .11, .09), .5)
m, b = principled("plaster", **{"Roughness": .95, "Specular IOR Level": .1}); N, L, b = nodes(m); v = coords(N, L); z = noise(N, L, v, .035, 9, .8); L(ramp(N, L, z, [(.28, (.285, .365, .285)), (.52, (.365, .445, .350)), (.74, (.430, .505, .405))]), b.inputs["Base Color"]); bump(N, L, noise(N, L, v, .22, 8, .4), b, .35, .5)
def metal(n, c, rough): m, b = principled(n, **{"Metallic": 1., "Roughness": rough}); N, L, b = nodes(m); z = noise(N, L, coords(N, L), .35, 6, .5); L(ramp(N, L, z, [(.35, tuple(q * .62 for q in c)), (.65, c)]), b.inputs["Base Color"]); bump(N, L, z, b, .1, .1)
metal("zinc", (.50, .53, .54), .42); metal("steel", (.62, .62, .62), .2)
def glaze(n, c, lip=(.50, .36, .22), rough=.22): m, b = principled(n, **{"Roughness": rough, "Coat Weight": .7, "Coat Roughness": .08}); N, L, b = nodes(m); z = noise(N, L, coords(N, L, (1, 1, 1.6)), .30, 7, .5); q = noise(N, L, coords(N, L), 6, 3); L(ramp(N, L, z, [(.32, tuple(x * .74 for x in c)), (.62, c)]), b.inputs["Base Color"]); bump(N, L, q, b, .06, .03)
glaze("gl_cream", (.70, .63, .50)); glaze("gl_ink", (.045, .085, .12)); glaze("gl_ocre", (.50, .25, .07)); glaze("gl_sage", (.23, .32, .26)); glaze("terra", (.42, .17, .085), rough=.8)
principled("twine", **{"Base Color": (.50, .34, .17, 1), "Roughness": .95}); principled("handle", **{"Base Color": (.33, .045, .030, 1), "Roughness": .35, "Coat Weight": .5}); principled("dark", **{"Base Color": (.02, .03, .02, 1), "Roughness": .9})
# --- the table
for i in range(6): rbox(330, 15.9, 5, "oak", T((i * 47) % 70 - 30, -52 + i * 16, -5), .22, 3)
# --- far: the plaster wall, the window, the bench with the buckets
FY = 105; rbox(1000, 6, 420, "plaster", T(0, FY + 3, -130), .1, 1); WX0, WX1 = (-118, -34) if MODE == "home" else (-84, -22)
def sky():
    m, b = principled("gard", **{"Base Color": (0, 0, 0, 1)}); N, L, b = nodes(m); z = noise(N, L, coords(N, L), .055, 5, .7); L(ramp(N, L, z, [(.30, (.10, .20, .06)), (.44, (.30, .46, .16)), (.56, (.72, .80, .52)), (.68, (.95, .96, .92))]), b.inputs["Emission Color"]); b.inputs["Emission Strength"].default_value = 2.1
sky(); w0, w1 = WX0, WX1; zb = 8; rbox(w1 - w0, .5, 190, "gard", T((w0 + w1) / 2, FY - .6, zb), .01, 1); [rbox(a, 5, 190, "frame_", T(x, FY - 2, zb), .4, 2) for x, a in ((w0 - 2.5, 6), (w1 + 2.5, 6), (w0 + (w1 - w0) / 3, 2.), (w0 + (w1 - w0) * 2 / 3, 2.))]; [rbox(w1 - w0 + 2, 4.4, 2.2, "frame_", T((w0 + w1) / 2, FY - 2, z), .3, 1) for z in (34, 62, 90)]; rbox(w1 - w0 + 14, 14, 4, "frame_", T((w0 + w1) / 2, FY - 5, zb - 4), .5, 2)
BZ = -26; rbox(260, 40, 5, "oak", T(-100 if MODE == "home" else -95, FY - 24, BZ - 5), .4, 2); INST = {}
def put(k, mt, v=0):     # many flowers from few: the same meshes, set down again
    if (k, v) not in INST: INST[k, v] = [o.data for o in (lambda B, r: (FL[k](B, r), B.build()))(Buf(), np.random.default_rng(50 + v + list(FL).index(k)))[1]]; [bpy.data.objects.remove(o) for o in list(bpy.data.objects) if o.data in INST[k, v]]
    for me in INST[k, v]: o = link(bpy.data.objects.new("i", me)); o.matrix_world = mt
def bucket(x, y, z, k, n, h=26, r0=11, seed=0, m="zinc"):
    r = np.random.default_rng(seed); g = T(x, y, z); lathe("bk", [(0, .3), (r0 * .78, .3), (r0 * .80, 0), (r0 * .84, .6), (r0 * .92, h * .6), (r0 * .95, h * .62), (r0 * .93, h * .64), (r0, h), (r0 + .5, h + .3), (r0 + .2, h + .6), (r0 - .4, h), (r0 * .88, h * .5), (0, h * .5)], m, n=64, mat=g)
    for i in range(n):
        a = i * GA; q = math.sqrt((i + .4) / n); R0 = r0 * 1.35; p = (x + R0 * q * cos(a), y + R0 * q * sin(a) * .8, z + h + 15 - 7 * q * q + r.uniform(-1.5, 1.5) + UP[k] * .9); put(k, place(p, (q * cos(a) * .5, q * sin(a) * .5 - FACE[k] * .8, 1)) @ RZ(r.uniform(0, 6)), i % 2); tube("st", [(x + r0 * .5 * q * cos(a), y + r0 * .5 * q * sin(a), z + h * .6), (p[0] * .7 + x * .3, p[1] * .7 + y * .3, p[2] - 8), (p[0], p[1], p[2] - 1)], .2, "gstem", n=6)
principled("gstem", **{"Base Color": (.06, .13, .04, 1), "Roughness": .6})
HB = [(-150, "delph", 9, 30, 11), (-122, "euca", 9, 28, 12), (-92, "peony", 13, 22, 12), (-62, "tulip", 15, 24, 11), (-33, "delph", 9, 30, 10.5), (-5, "chamo", 11, 20, 11), (21, "rose", 14, 24, 11)]
for i, (x, k, n, h, r0) in enumerate([] if os.environ.get("BARE") else HB if MODE == "home" else [(-82, "euca", 8, 28, 12), (-54, "peony", 12, 22, 12), (-27, "delph", 9, 29, 10.5), (-1, "rose", 14, 23, 11)]): bucket(x, FY - 26 + (i % 2) * 5, BZ, k, n, h, r0, i, "zinc" if i % 3 else "gl_ink")
# --- near: what lies on a florist's table
def spool(x, y, a=0): g = T(x, y, 0, a); [disc(3.4, .6, "oak", g @ Tr(0, 0, z), .1) for z in (0, 6.2)]; [tube("tw", [(2.3 * cos(t) * k, 2.3 * sin(t) * k, .8 + 5.2 * t / (2 * pi * 17)) for t in np.linspace(0, 2 * pi * 17, 700)], .17, "twine", n=6, mat=g) for k in (1,)]; tube("tl", [(2.4, 0, 3), (5, -1.5, .4), (8, -3.5, .17), (11, -2.2, .17), (13.5, -4, .17)], .16, "twine", n=6, mat=g); disc(2.2, 6, "twine", g @ Tr(0, 0, .5))
def snips(x, y, a):
    g = T(x, y, .5, a)
    for s in (-1, 1): tube("h", [(s * .5, 0, 0), (s * 1.6, -2.5, 0), (s * 2.4, -6, 0), (s * 1.9, -10, 0), (s * .9, -11.6, 0)], [.5, .62, .66, .6, .4], "handle", n=12, mat=g); loft("bl", [[(s * (.1 + w * .0) + s * w * k, y_, zz) for k, zz in ((-.15, 0), (1, .0), (1, .22), (-.15, .22))] for y_, w in ((0, 1.0), (2.5, .95), (5, .55), (6.6, .08))], "steel", caps=True, mat=g @ Tr(0, 0, .06 * s))
    disc(.55, .8, "steel", g @ Tr(0, 0, -.25), .1)
# --- the morning: sun through a window that stands behind us on the left, and the soft sky
def lightsof():
    sun = bpy.data.lights.new("sun", "SUN"); sun.energy = 4.6; sun.angle = .014; sun.color = (1, .86, .66); o = link(bpy.data.objects.new("sun", sun)); v = Vector((.80, .86, -.50)).normalized(); o.rotation_euler = v.to_track_quat("-Z", "Y").to_euler()
    G = []; gx = Vector((0, 0, 0)) - v * 330; X = v.cross(Vector((0, 0, 1))).normalized(); Y = X.cross(v).normalized(); M_ = Matrix([[X[i], Y[i], v[i], gx[i]] for i in range(3)] + [[0, 0, 0, 1]])
    for a, b_, w, h in GOBO: G.append(rbox(w, h, 1, "dark", M_ @ Tr(a, b_), .05, 1))
    r = np.random.default_rng(4)
    for i in range(70): G.append(disc(r.uniform(2, 5), .2, "dark", M_ @ Tr(r.uniform(40, 130), r.uniform(25, 85), -12) @ S3(1, r.uniform(.4, .8), 1) @ R(r.uniform(0, 3), "Z"), .05, 12))
    for g in G: g.name = "gobo"; g.visible_camera = False; g.visible_diffuse = False; g.visible_glossy = False
    area(150, 130, (-190, -40, 95), (0, 10, 15), 290000, (.88, .95, 1)); area(160, 90, (70, -170, 120), (0, 0, 15), 70000, (1, .94, .86)); w = S.world.node_tree.nodes["Background"]; w.inputs[0].default_value = (.78, .88, 1, 1); w.inputs[1].default_value = .36; S.view_settings.exposure = float(os.environ.get("EXP", 0))
big_ = 900; GOBO = [(-big_ / 2 - 75, 0, big_, 1600), (big_ / 2 + 125, 0, big_, 1600), (25, big_ / 2 + 105, 400, big_), (25, -big_ / 2 - 48, 400, big_)] + [(x, 28, 5, 170) for x in (-25, 25, 75)] + [(25, y, 210, 5) for y in (-6, 42)]
lightsof()
