# a bicycle workshop in the afternoon: brick wall, polished concrete, a window, a bench. MODE home: four bicycles. MODE stage: one.
import sys, time, json; from bike import *
t0 = time.time(); W, H = 2880, 1800; SP = int(os.environ.get("SPP", 24)); SC = float(os.environ.get("SC", 1)); MODE = os.environ.get("MODE", "home")
CAM = dict(home=dict(px=4.92, ox=885, oy=1500, dist=720., el=math.radians(6)), stage=dict(px=8.7, ox=860, oy=1490, dist=460., el=math.radians(7)))[MODE]; EL, DIST, PX, OX, OY = CAM["el"], CAM["dist"], CAM["px"], CAM["ox"], CAM["oy"]
def proj(x, y, z): d = np.array([0, -cos(EL), sin(EL)]); u = np.array([0, sin(EL), cos(EL)]); p = np.array([x, y, z]); q = DIST - p @ d; return OX + PX * DIST * x / q, OY - PX * DIST * (p @ u) / q, DIST / q
reset(); setup(); d = Vector((0, -cos(EL), sin(EL))); scene(W, H, SP, tuple(d * DIST), (0, 0, 0), 50); S = bpy.context.scene; c = S.camera; rb = S.render; rb.threads = int(os.environ.get("CYT", 4)); big = max(W, H); c.data.sensor_width = 36; c.data.lens = 36 * DIST / (big / PX); c.data.shift_x = (.5 - OX / W) * W / big; c.data.shift_y = (OY / H - .5) * H / big; c.data.clip_end = 9000
dof = c.data.dof; dof.use_dof = True; dof.focus_distance = DIST - 5; dof.aperture_fstop = c.data.lens / 50 * (.055 if MODE == "home" else .046); S.cycles.max_bounces = 8; S.cycles.diffuse_bounces = 3; S.cycles.transparent_max_bounces = 12
T = lambda x, y, z=0, a=0: Tr(x, y, z) @ R(a, "Z")
def frame(bx, k=1.):
    k *= SC; rb.resolution_x, rb.resolution_y = round(W * k), round(H * k); rb.resolution_percentage = 100; rb.use_border = bool(bx); rb.use_crop_to_border = bool(bx)
    if bx: rb.border_min_x, rb.border_max_x, rb.border_min_y, rb.border_max_y = bx[0] / W, bx[2] / W, 1 - bx[3] / H, 1 - bx[1] / H
def plank(n, lt, dark, rough=.5, coat=.08):
    m, b = principled(n, **{"Roughness": rough, "Coat Weight": coat, "Coat Roughness": .25}); N, L, b = nodes(m); z = noise(N, L, coords(N, L, (.004, .13, .13)), 1.6, 9, 1.0); f = noise(N, L, coords(N, L, (.016, 1, 1)), 2.5, 4); L(ramp(N, L, z, [(.30, dark), (.50, lt), (.60, tuple(q * .86 for q in lt)), (.74, lt)]), b.inputs["Base Color"]); bump(N, L, f, b, .22, .08)
plank("oak", (.36, .20, .09), (.20, .10, .04)); plank("frame_", (.030, .045, .050), (.020, .030, .034), .5); mats()
def brick():
    m, b = principled("brick", **{"Roughness": .92, "Specular IOR Level": .15}); N, L, b = nodes(m); v = coords(N, L, (1, 1, 1), (pi / 2, 0, 0)); w = N("ShaderNodeTexBrick"); L(v, w.inputs["Vector"]); q = w.inputs; q["Scale"].default_value = 1.; q["Brick Width"].default_value = 24.; q["Row Height"].default_value = 7.6; q["Mortar Size"].default_value = .55; q["Mortar Smooth"].default_value = .35; q["Bias"].default_value = -.1
    q["Color1"].default_value = (.150, .050, .030, 1); q["Color2"].default_value = (.088, .029, .019, 1); q["Mortar"].default_value = (.150, .098, .070, 1); z = noise(N, L, coords(N, L), .05, 9, .6); g = noise(N, L, coords(N, L), .7, 7); mx = N("ShaderNodeMix"); mx.data_type = "RGBA"; mx.blend_type = "MULTIPLY"; mx.inputs[0].default_value = .8; L(w.outputs["Color"], mx.inputs[6]); L(ramp(N, L, z, [(.25, (.62, .58, .56)), (.5, (1, 1, 1)), (.75, (1.25, 1.15, 1.05))]), mx.inputs[7]); L(mx.outputs[2], b.inputs["Base Color"])
    iv_ = N("ShaderNodeMath"); iv_.operation = "SUBTRACT"; iv_.inputs[0].default_value = 1; L(w.outputs["Fac"], iv_.inputs[1]); p = bump(N, L, iv_.outputs[0], b, .9, .9); bump(N, L, g, b, .45, .35, p)
brick()
m, b = principled("floor", **{"Roughness": .3, "Coat Weight": .25, "Coat Roughness": .12}); N, L, b = nodes(m); z = noise(N, L, coords(N, L), .012, 10, .9); f = noise(N, L, coords(N, L), .5, 8); L(ramp(N, L, z, [(.30, (.15, .125, .105)), (.5, (.215, .185, .155)), (.72, (.27, .235, .20))]), b.inputs["Base Color"]); L(ramp(N, L, z, [(.3, (.42,) * 3), (.7, (.26,) * 3)]), b.inputs["Roughness"]); bump(N, L, f, b, .05, .1)
for n, c_, ro in (("tin_g", (.03, .10, .07), .35), ("tin_r", (.40, .05, .025), .35), ("tin_y", (.60, .34, .05), .35), ("tin_b", (.05, .15, .22), .35), ("white", (.72, .68, .60), .6), ("dark", (.02, .018, .016), .9), ("paper", (.70, .62, .48), .9)): principled(n, **{"Base Color": (*c_, 1), "Roughness": ro})
FY = 62 if MODE == "home" else 175; mesh("fl", [(-1500, -700, 0), (1500, -700, 0), (1500, FY + 1, 0), (-1500, FY + 1, 0)], [(0, 1, 2, 3)], "floor")
for z in (-120, 0, 160, 480): pass
mesh("wall", [(-1500, 0, 0), (1500, 0, 0), (1500, 0, 620), (-1500, 0, 620)], [(0, 1, 2, 3)], "brick", mat=T(0, FY)); rbox(3000, 2.5, 13, "frame_", T(0, FY - 1.2), .5, 2)
def sky(): m, b = principled("gard", **{"Base Color": (0, 0, 0, 1)}); N, L, b = nodes(m); z = noise(N, L, coords(N, L), .016, 5, .7); L(ramp(N, L, z, [(.30, (.16, .20, .06)), (.44, (.48, .48, .16)), (.56, (.90, .78, .46)), (.68, (1., .93, .76))]), b.inputs["Emission Color"]); b.inputs["Emission Strength"].default_value = 1.7
def window(x0, x1, z0, z1):
    rbox(x1 - x0, .5, z1 - z0, "gard", T((x0 + x1) / 2, FY - .6, z0), .01, 1); n = max(2, round((x1 - x0) / 42)); [rbox(5 if i in (0, n) else 2.6, 6, z1 - z0, "frame_", T(x0 + (x1 - x0) * i / n, FY - 2, z0), .4, 2) for i in range(n + 1)]; [rbox(x1 - x0 + 2, 5, 2.6, "frame_", T((x0 + x1) / 2, FY - 2, z), .3, 1) for z in np.arange(z0, z1 + 1, (z1 - z0) / max(2, round((z1 - z0) / 46)))]; rbox(x1 - x0 + 16, 20, 5, "oak", T((x0 + x1) / 2, FY - 8, z0 - 5), .6, 2)
def group(f, g): B4 = set(bpy.data.objects); f(); bpy.context.view_layer.update(); [setattr(o, "matrix_world", g @ o.matrix_world) for o in set(bpy.data.objects) - B4]
def hungwheel(x, z, ty="black", s=1.): group(lambda: wheel(ty, "r"), T(x, FY - 6, z) @ S3(s, s, s) @ Tr(0, 0, -AX[1])); rbox(2, 9, 2, "iron", T(x, FY - 5, z + 29 * s), .3, 2)
def tin(x, y, z, r, h, m): disc(r, h, m, T(x, y, z), .3, 40); disc(r + .25, 1.2, "alu", T(x, y, z + h - .6), .3, 40)
def bench(x0, x1):
    y = FY - 32; rbox(x1 - x0, 60, 6, "oak", T((x0 + x1) / 2, y, 84), .6, 3); [rbox(8, 8, 84, "oak", T(x, y + q), .5, 2) for x in (x0 + 10, x1 - 10) for q in (-24, 22)]; rbox(x1 - x0 - 16, 48, 3.5, "oak", T((x0 + x1) / 2, y, 26), .4, 2); [rbox(44, 40, 20, "frame_" if i % 2 else "tin_g", T(x0 + 42 + i * 56, y, 29.5), 1, 3) for i in range(int((x1 - x0 - 40) // 56))]
def tools(x0, z0, n=7):      # hung in a row on a board
    rbox(n * 15 + 14, 2.4, 58, "oak", T(x0 + n * 7.5, FY - 1.6, z0), .5, 2)
    for i in range(n):
        x = x0 + 7 + i * 15; h = 24 + (i * 7) % 17; g = T(x, FY - 4, z0 + 50 - h); k = i % 3
        if k == 0: rbox(2.4, 1, h - 5, "chrome", g @ Tr(0, 0, 3), .3, 2); [lathe("wr", [(1.6, -.6), (3.3, -.6), (3.3, .6), (1.6, .6), (1.6, -.6)], "chrome", n=32, mat=g @ Tr(0, 0, zz) @ YX) for zz in (1, h)]
        elif k == 1: disc(.55, h * .55, "chrome", g, .1, 14); disc(1.7, h * .42, "red" if i % 2 else "tin_y", g @ Tr(0, 0, h * .55), .6, 24)
        else: [tube("pl", bez([(q * 2.6, 0, 0), (q * 2.2, 0, h * .4), (q * .5, 0, h * .7)]), 1., "red", n=12, mat=g) for q in (1, -1)]; [tube("pj", [(q * -.6, 0, h * .68), (q * -1.2, 0, h * .85), (q * -.2, 0, h)], [1.3, 1.1, .5], "iron", n=12, mat=g) for q in (1, -1)]
def pump(x, y): g = T(x, y); rbox(24, 9, 2.2, "iron", g, .8, 3); disc(2.3, 46, "tin_r", g @ Tr(0, 0, 2), .3, 36); disc(.8, 12, "chrome", g @ Tr(0, 0, 47), .1, 16); tube("ph", [(-13, 0, 60), (13, 0, 60)], 1.5, "oak", n=20, mat=g); disc(3.6, 2.6, "white", g @ Tr(0, -3.5, 7) @ YX, .3, 32); tube("hose", bez([(2, 0, 4), (11, -4, 7), (15, -5, 24), (9, -4, 44), (4, -3, 38), (3.2, -2.6, 24)], 50), .55, "black", n=10, mat=g)
def crate(x, y, a=0):
    g = T(x, y, 0, a); [rbox(46, 1.4, 8.6, "oak", g @ Tr(0, s * 15, 1 + i * 9.6), .3, 2) for s in (1, -1) for i in range(3)]; [rbox(1.4, 29, 8.6, "oak", g @ Tr(s * 22.3, 0, 1 + i * 9.6), .3, 2) for s in (1, -1) for i in range(3)]; rbox(44, 29, 1.4, "oak", g @ Tr(0, 0, .6), .2, 1)
def lightsof():
    sun = bpy.data.lights.new("sun", "SUN"); sun.energy = 5.6; sun.angle = .012; sun.color = (1, .80, .56); o = link(bpy.data.objects.new("sun", sun)); v = Vector((.78, .80, -.56)).normalized(); o.rotation_euler = v.to_track_quat("-Z", "Y").to_euler()
    G = []; gx = Vector(AIM) - v * 1100; X = v.cross(Vector((0, 0, 1))).normalized(); Y = X.cross(v).normalized(); M_ = Matrix([[X[i], Y[i], v[i], gx[i]] for i in range(3)] + [[0, 0, 0, 1]])
    for a, b_, w, h in GOBO: G.append(rbox(w, h, 2, "dark", M_ @ Tr(a, b_), .05, 1))
    for g in G: g.name = "gobo"; g.visible_camera = False; g.visible_diffuse = False; g.visible_glossy = False
    area(420, 340, (-520, -260, 330), (0, 10, 60), 2300000, (.93, .95, 1)); area(460, 240, (260, -560, 380), (0, 0, 60), 900000, (1, .93, .84)); w = S.world.node_tree.nodes["Background"]; w.inputs[0].default_value = (.95, .88, .80, 1); w.inputs[1].default_value = .34; S.view_settings.exposure = float(os.environ.get("EXP", 0))
AIM = (40, 0, 130) if MODE == "home" else (40, 0, 90); big_ = 3000; w_, h_ = (300, 180) if MODE == "home" else (240, 150)
GOBO = [(-big_ / 2 - w_, 0, big_, 5000), (big_ / 2 + w_, 0, big_, 5000), (0, big_ / 2 + h_, 2 * w_ + 200, big_), (0, -big_ / 2 - h_, 2 * w_ + 200, big_)] + [(x, 0, 11, 700) for x in np.linspace(-w_, w_, 5)[1:-1]] + [(0, y, 2 * w_, 11) for y in np.linspace(-h_, h_, 4)[1:-1]]
sky()
if MODE == "home":
    HOOK = dict(pardes=(-88, 150), maslul=(92, 150)); STAND = dict(shdera=(-83, -40), namal=(97, -40)); pump(187, -14); rbox(374, 15, 3.4, "oak", T(3, FY - 9, 146.5), .5, 3); [rbox(2.4, 22, 2.4, "iron", T(q, FY - 11, 144), .3, 2) for q in (-158, -88, -18, 24, 94, 164)]
elif not os.environ.get("BARE"):
    window(-196, -74, 96, 236); bench(-210, 62); tools(-54, 132, 7); hungwheel(96, 166, "tan"); hungwheel(172, 190, "black"); [tin(-196 + i * 17, FY - 34 + (i % 2) * 8, 90, 6 + i % 3, 14 + (i * 5) % 9, ("tin_y", "tin_r", "tin_b", "white")[i % 4]) for i in range(5)]; crate(-96, 62, .2)
lightsof()
