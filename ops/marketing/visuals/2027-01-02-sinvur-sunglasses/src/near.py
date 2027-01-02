# the kiosk: a counter of bleached planks under a striped awning, and the beach behind it (far.py). MODE home: a stand with four pairs. MODE stage: one pair on a block of driftwood
import sys, time, json; from specs import *; from PIL import Image
t0 = time.time(); W, H = 2880, 1800; SP = int(os.environ.get("SPP", 24)); SC = float(os.environ.get("SC", 1)); MODE = os.environ.get("MODE", "home"); HZ = 800
CAM = dict(home=dict(px=50., ox=885, oy=1560, dist=112.), stage=dict(px=102., ox=850, oy=1440, dist=72.))[MODE]; DIST, PX, OX, OY = CAM["dist"], CAM["px"], CAM["ox"], CAM["oy"]; EL = math.atan((OY - HZ) / PX / DIST)      # the horizon of the beach is the horizon here
DV, UV = np.array([0, -cos(EL), sin(EL)]), np.array([0, sin(EL), cos(EL)])
def proj(x, y, z): p = np.array([x, y, z]); q = DIST - p @ DV; return OX + PX * DIST * x / q, OY - PX * DIST * (p @ UV) / q, DIST / q
reset(); d = Vector(DV); scene(W, H, SP, tuple(d * DIST), (0, 0, 0), 50); S = bpy.context.scene; c = S.camera; rb = S.render; rb.threads = int(os.environ.get("CYT", 4)); c.data.sensor_width = 36; c.data.lens = 36 * DIST / (W / PX); c.data.shift_x = (.5 - OX / W); c.data.shift_y = (OY / H - .5) * H / W; c.data.clip_end = 9000
dof = c.data.dof; dof.use_dof = True; dof.focus_distance = DIST - (2 if MODE == "home" else 0); dof.aperture_fstop = c.data.lens / 50 * .55; S.cycles.max_bounces = 12; S.cycles.transparent_max_bounces = 12; rb.film_transparent = True; rb.image_settings.color_mode = "RGBA"
T = lambda x, y, z=0, a=0: Tr(x, y, z) @ R(a, "Z")
def frame(bx, k=1.):
    k *= SC; rb.resolution_x, rb.resolution_y = round(W * k), round(H * k); rb.resolution_percentage = 100; rb.use_border = bool(bx); rb.use_crop_to_border = bool(bx)
    if bx: rb.border_min_x, rb.border_max_x, rb.border_min_y, rb.border_max_y = bx[0] / W, bx[2] / W, 1 - bx[3] / H, 1 - bx[1] / H
spec_mats()
def plank(n, lt, dark, rough=.8, s=1.): m, b = principled(n, **{"Roughness": rough}); N, L, b = nodes(m); z = noise(N, L, coords(N, L, (.05 * s, 1.1 * s, 1.1 * s)), 1.9, 10, .8); L(ramp(N, L, z, [(.28, dark), (.44, lt), (.60, tuple(q * .82 for q in lt)), (.70, lt), (.80, tuple(q * .6 for q in lt))]), b.inputs["Base Color"]); bump(N, L, z, b, .55, .10)
plank("bleach", (.52, .44, .34), (.20, .15, .10)); plank("bleach2", (.46, .39, .30), (.17, .12, .08)); plank("drift", (.30, .21, .14), (.10, .065, .04)); principled("cream", **{"Base Color": (.80, .70, .52, 1), "Roughness": .85}); principled("coral", **{"Base Color": (.66, .12, .055, 1), "Roughness": .85}); principled("shell", **{"Base Color": (.82, .62, .48, 1), "Roughness": .45}); principled("grain", **{"Base Color": (.62, .44, .27, 1), "Roughness": .8}); principled("rope", **{"Base Color": (.55, .40, .22, 1), "Roughness": .9})
m, b = principled("lensg", **{}); N, L, b = nodes(m); tr = N("ShaderNodeBsdfTransparent"); tr.inputs[0].default_value = (.50, .40, .30, 1); L(tr.outputs[0], m.node_tree.nodes["Material Output"].inputs[0])
m, b = principled("maskw", **{}); N, L, b = nodes(m); em = N("ShaderNodeEmission"); L(em.outputs[0], m.node_tree.nodes["Material Output"].inputs[0])
def group(f, g): B4 = set(bpy.data.objects); f(); bpy.context.view_layer.update(); new = set(bpy.data.objects) - B4; [setattr(o, "matrix_world", g @ o.matrix_world) for o in new]; return new
def counter(y0, y1, n, x=90): w = (y1 - y0) / n; [rbox(2 * x, w - .14, 2, ("bleach", "bleach2")[i % 2], T((i * 37) % 11 - 5, y0 + (i + .5) * w, -2), .12, 3) for i in range(n)]
def sand(n, x0, x1, y0, y1, seed=1):
    r = np.random.default_rng(seed); p = ball("gr", .045, "grain", Tr(0, 0, -50), 6); hub = r.uniform((x0, y0), (x1, y1), (7, 2))
    for i in range(n): q = hub[i % 7] + r.normal(0, (4, 1.6)); inst(p, Tr(q[0], q[1], .03) @ S3(*(r.uniform(.5, 1.5),) * 3))
def shell(g, s=1.):
    g = g @ Tr(0, 0, .35 * s) @ R(.62, "X")
    a = np.linspace(-1.15, 1.15, 90); rows = [[(q * 1.5 * sin(t) * (1 + .02 * cos(t * 30)), q * 1.6 * cos(t) - .2, .55 * sin(q * pi * .78) * (cos(t) * .6 + .4) + .05 * q * cos(t * 30)) for t in a] for q in np.linspace(.02, 1, 18)]; loft("shell", rows, "shell", closed=False, smooth=80, mat=g @ S3(s, s, s)); None
def awning(y, z, n=22, w=6.2):                     # the edge of the awning, in front of everything
    for i in range(n):
        x = (i - n / 2) * w; u = np.linspace(0, 1, 14); rows = [np.stack([x + u * w, np.full(14, y + .6 * sin(i * 1.7) * q) + .5 * np.sin(u * pi) * q, z - q * (3.2 + 1.9 * np.sin(u * pi))], 1) for q in np.linspace(0, 1, 8)]; loft("aw", rows, ("coral", "cream")[i % 2], closed=False, smooth=80); loft("aw2", [np.stack([x + u * w, np.full(14, y + 30 * q), np.full(14, z + 9 * q)], 1) for q in (0, 1)], ("coral", "cream")[i % 2], closed=False, smooth=80)
def light():
    sun = bpy.data.lights.new("s", "SUN"); sun.energy = 5.6; sun.angle = .018; sun.color = (1, .82, .58); o = link(bpy.data.objects.new("s", sun)); o.rotation_euler = Vector((.42, -1, -.66)).normalized().to_track_quat("-Z", "Y").to_euler()
    w = S.world; t = w.node_tree; N, L = t.nodes.new, t.links.new; tc = N("ShaderNodeTexCoord"); sp = N("ShaderNodeSeparateXYZ"); L(tc.outputs["Generated"], sp.inputs[0]); L(ramp(N, L, sp.outputs[2], [(0, (.50, .36, .22)), (.49, (.62, .46, .30)), (.5, (.90, .82, .66)), (.56, (.55, .72, .82)), (.8, (.22, .44, .70))]), t.nodes["Background"].inputs[0]); mr = None; t.nodes["Background"].inputs[1].default_value = .75
    sc = sp; area(80, 40, (-50, -100, 60), (0, 0, 6), 90000, (1, .92, .80)); area(9, 50, (60, -40, 40), (0, 0, 6), 15000, (1, .96, .9)); S.view_settings.exposure = float(os.environ.get("EXP", 0))
def far(f="out/far.png", blur=7):
    from PIL import ImageFilter; i = Image.open(f).convert("RGB").resize((W, H), 1); return i.filter(ImageFilter.GaussianBlur(blur)) if blur else i
