# the dressing table behind the stage: a mirror with bulbs around it, and lipsticks in front of it. The glass is a real mirror: far.py is a picture that stands behind the camera, and only the mirror sees it. MODE home: the whole mirror. MODE stage: close to one lipstick
import sys, time, json; from kit import *
t0 = time.time(); W, H = 2880, 1800; SP = int(os.environ.get("SPP", 24)); SC = float(os.environ.get("SC", 1)); MODE = os.environ.get("MODE", "home")
CAM = dict(home=dict(px=62., ox=880, oy=1590, dist=100.), stage=dict(px=138., ox=1400, oy=1500, dist=72.))[MODE]; DIST, PX, OX, OY = CAM["dist"], CAM["px"], CAM["ox"], CAM["oy"]; EL = .15; MX, MY = (0, 7.5) if MODE == "home" else (2.7, 7.5)
DV, UV = np.array([0, -cos(EL), sin(EL)]), np.array([0, sin(EL), cos(EL)])
def proj(x, y, z): p = np.array([x, y, z]); q = DIST - p @ DV; return OX + PX * DIST * x / q, OY - PX * DIST * (p @ UV) / q, DIST / q
reset(); setup(); d = Vector(DV); scene(W, H, SP, tuple(d * DIST), (0, 0, 0), 50); S = bpy.context.scene; c = S.camera; rb = S.render; rb.threads = int(os.environ.get("CYT", 4)); c.data.sensor_width = 36; c.data.lens = 36 * DIST / (W / PX); c.data.shift_x = (.5 - OX / W); c.data.shift_y = (OY / H - .5) * H / W; c.data.clip_end = 9000
S.cycles.max_bounces = 10; S.cycles.transparent_max_bounces = 12; rb.film_transparent = True; rb.image_settings.color_mode = "RGBA"; S.cycles.glossy_bounces = 6
T = lambda x, y, z=0, a=0: Tr(x, y, z) @ R(a, "Z")
def frame(bx, k=1.):
    k *= SC; rb.resolution_x, rb.resolution_y = round(W * k), round(H * k); rb.resolution_percentage = 100; rb.use_border = bool(bx); rb.use_crop_to_border = bool(bx)
    if bx: rb.border_min_x, rb.border_max_x, rb.border_min_y, rb.border_max_y = bx[0] / W, bx[2] / W, 1 - bx[3] / H, 1 - bx[1] / H
def wood(n, lt, dark, rough=.3, s=1., coat=.5): m, b = principled(n, **{"Roughness": rough, "Coat Weight": coat, "Coat Roughness": .12}); N, L, b = nodes(m); z = noise(N, L, coords(N, L, (.06 * s, 1.0 * s, 1.0 * s)), 1.6, 9, 1.1); L(ramp(N, L, z, [(.28, dark), (.46, lt), (.60, tuple(q * .7 for q in lt)), (.72, lt)]), b.inputs["Base Color"]); bump(N, L, z, b, .12, .03)
wood("table", (.20, .085, .040), (.055, .020, .010), .34); wood("rail", (.26, .115, .050), (.085, .032, .014), .30, 1.3)
SKIN = dict(brass=((.86, .60, .27), 1, .20), black=((.010, .009, .010), 0, .16), ivory=((.78, .68, .52), 0, .24))
for k, (c_, me, ro) in SKIN.items(): principled("s_" + k, **{"Base Color": (*c_, 1), "Metallic": me, "Roughness": ro, "Coat Weight": 0 if me else .6, "Coat Roughness": .06})
principled("collar", **{"Base Color": (.90, .66, .32, 1), "Metallic": 1, "Roughness": .14}); principled("bulw", **{"Base Color": (.8, .8, .8, 1), "Roughness": 1, "Specular IOR Level": 0}); principled("bulg", **{"Base Color": (0, 0, 0, 1), "Roughness": .22, "Specular IOR Level": .7, "Coat Weight": .5, "Coat Roughness": .08})
principled("bristle", **{"Base Color": (.16, .075, .04, 1), "Roughness": .6, "Sheen Weight": .5}); principled("pinkb", **{"Base Color": (.72, .36, .32, 1), "Roughness": .6}); principled("puff", **{"Base Color": (.86, .62, .56, 1), "Roughness": 1, "Sheen Weight": 1}); principled("powder", **{"Base Color": (.80, .56, .44, 1), "Roughness": 1}); principled("jar", **{"Base Color": (.97, .99, .98, 1), "Roughness": 0, "IOR": 1.45, "Transmission Weight": 1})
m, b = principled("lit", **{}); N, L, b = nodes(m); em = N("ShaderNodeEmission"); em.inputs[0].default_value = (1, .74, .42, 1); em.inputs[1].default_value = 9; L(em.outputs[0], m.node_tree.nodes["Material Output"].inputs[0])
def group(f, g): B4 = set(bpy.data.objects); f(); bpy.context.view_layer.update(); new = set(bpy.data.objects) - B4; [setattr(o, "matrix_world", g @ o.matrix_world) for o in new]; return new
def bar(x0, z0, x1, z1, dp, m="rail", y=0, r=.28): return rbox(abs(x1 - x0), dp, abs(z1 - z0), m, T(MX + (x0 + x1) / 2, MY + y, min(z0, z1)), r, 4)
GX, GZ0, GZ1, RW = 9.7, 2.6, 21.6, 3.9          # half the glass, its bottom and top, the width of the frame
def mirror():
    bar(-GX - RW, .25, -GX, GZ1 + RW, 2.2); bar(GX, .25, GX + RW, GZ1 + RW, 2.2); bar(-GX + .02, GZ1, GX - .02, GZ1 + RW, 2.15); bar(-GX + .02, .25, GX - .02, GZ0, 2.15)
    for a, b_ in (((-GX - .02, GZ0 - .1), (-GX + .28, GZ1 + .1)), ((GX - .28, GZ0 - .1), (GX + .02, GZ1 + .1)), ((-GX, GZ1 - .28), (GX, GZ1 + .02)), ((-GX, GZ0 - .02), (GX, GZ0 + .28))): bar(*a, *b_, .5, "collar", -1.0, .10)
    for s in (-1, 1): rbox(6, 5.5, .5, "rail", T(MX + s * (GX - 1), MY + .2, 0), .2, 3)
    P = [(s * (GX + RW / 2), z) for s in (-1, 1) for z in (3.2, 8.6, 14.0, 19.4)] + [(x, GZ1 + RW / 2) for x in (-GX - RW / 2, -5.8, 0, 5.8, GX + RW / 2)]
    for x, z in P:
        g = Tr(MX + x, MY - 1.1, z) @ R(pi / 2, "X"); lathe("sock", [(0, 0), (1.05, 0), (1.05, .25), (.78, .42), (.72, .75), (0, .75)], "collar", 40, g); ball("bulb", 1.22, "lit", g @ Tr(0, 0, 1.75), 40); lathe("neck", [(.55, .6), (.62, .8), (.9, 1.1)], "lit", 32, g)
        l = bpy.data.lights.new("p", "POINT"); l.energy = 620; l.color = (1, .76, .48); l.shadow_soft_size = 1.2; o = link(bpy.data.objects.new("p", l)); o.location = (MX + x, MY - 4.2, z); o.visible_camera = False
    principled("glass", **{"Base Color": (.90, .93, .92, 1), "Metallic": 1, "Roughness": 0}); mesh("glass", [(MX - GX, MY - .55, GZ0), (MX + GX, MY - .55, GZ0), (MX + GX, MY - .55, GZ1), (MX - GX, MY - .55, GZ1)], [(0, 1, 2, 3)], "glass")
def behind(w, x, z, y=-200, blur=6):               # the room behind the camera, as the mirror sees it: a soft picture, seen by nothing else
    from scipy.ndimage import gaussian_filter; im = bpy.data.images.load(os.path.abspath("out/far.exr")); iw, ih = im.size; a = np.empty(iw * ih * 4, "f4"); im.pixels.foreach_get(a); a = a.reshape(ih, iw, 4)[..., :3]; a = np.stack([gaussian_filter(np.minimum(a[..., i], 30), blur * iw / 2880) for i in range(3)] + [np.ones((ih, iw))], 2).astype("f4"); q = bpy.data.images.new("soft", iw, ih, float_buffer=True); q.pixels.foreach_set(a.ravel()); q.pack() if False else None
    m, b = principled("card"); N, L, b = nodes(m); t = N("ShaderNodeTexImage"); t.image = q; e = N("ShaderNodeEmission"); L(t.outputs[0], e.inputs[0]); L(e.outputs[0], m.node_tree.nodes["Material Output"].inputs[0]); h = w * ih / iw; o = mesh("card", [(x - w / 2, y, z - h / 2), (x + w / 2, y, z - h / 2), (x + w / 2, y, z + h / 2), (x - w / 2, y, z + h / 2)], [(0, 1, 2, 3)], "card"); uv = o.data.uv_layers.new(); [setattr(uv.data[i], "uv", p) for i, p in enumerate(((0, 0), (1, 0), (1, 1), (0, 1)))]; o.visible_camera = o.visible_diffuse = o.visible_shadow = o.visible_transmission = False
def wall():                                         # the wall the table stands against, with what people leave there
    m, b = principled("pinkwall", Roughness=.9); N, L, b = nodes(m); z = noise(N, L, coords(N, L), .09, 9, .8); L(ramp(N, L, z, [(.32, (.30, .135, .115)), (.55, (.40, .19, .155)), (.72, (.34, .155, .13))]), b.inputs["Base Color"]); f = noise(N, L, coords(N, L), 1.6, 6); bump(N, L, f, b, .35, .12); rbox(240, 1, 90, "pinkwall", T(0, 24, -10), .05, 2)
    for n, c_ in (("card1", (.70, .60, .45)), ("card2", (.10, .09, .09)), ("card3", (.12, .22, .20)), ("card4", (.62, .30, .10))): principled(n, **{"Base Color": (*c_, 1), "Roughness": .6})
    for x, z, w, h, a, m, n in ((-22, 17, 7, 9.5, .06, "card1", "card2"), (-23, 6, 6, 8, -.05, "card1", "card3"), (23.5, 21, 7, 9, -.07, "card1", "card3"), (24, 8.5, 8, 5.6, .05, "card1", "card4"), (32.5, 15, 6.5, 9, .04, "card1", "card2")): g = Tr(x, 23.4, z) @ R(a, "Y"); rbox(w, .06, h, m, g, .02, 2); rbox(w - 1, .06, h - 1.6, n, g @ Tr(0, -.05, .9), .02, 2); ball("pin", .28, "collar", g @ Tr(0, -.2, h - .4), 20)
def table(): rbox(150, 60, 3, "table", T(0, -8, -3), .35, 4)
def light(k=1.):
    bg = S.world.node_tree.nodes["Background"]; bg.inputs[0].default_value = (.42, .30, .26, 1); bg.inputs[1].default_value = .32 * k
    area(40, 30, (-46, -50, 44), (0, 0, 5), 21000 * k, (1, .90, .80)); area(5, 34, (34, -26, 16), (0, 0, 5), 4200 * k, (1, .80, .74)); area(7, 30, (-30, -30, 12), (0, 0, 5), 3600 * k, (1, .9, .82))
def bullet(m, rr=.66, h=2.5, z=3.95, cut=1.0):      # cut on a slant and rounded, the way a new one looks
    a = np.linspace(0, 2 * pi, 72, endpoint=False); X, Y = np.cos(a), np.sin(a); top = lambda q: h - .55 + cut * q * (X * .55 - Y * .83) * rr * 1.25; rows = [np.stack([rr * X, rr * Y, np.full(72, z - .5)], 1)]
    for q, dz in ((1, -.34), (.995, -.22), (.965, -.11), (.90, -.03), (.80, .02), (.62, .045), (.4, .055), (.2, .06), (.02, .06)): rows.append(np.stack([rr * X * q, rr * Y * q, z + top(q) + dz], 1))
    return loft("bullet", rows, m, smooth=80)
def lipbody(k):                                   # a square case, a ring, and the round cup that holds the colour
    rbox(2.1, 2.1, 2.9, "s_" + k, I4, .16, 5); rbox(2.16, 2.16, .22, "collar", Tr(0, 0, 2.86), .06, 3); rbox(1.78, 1.78, .75, "s_" + k, Tr(0, 0, 3.05), .12, 4); lathe("cup", [(.80, 3.7), (.80, 4.42), (.765, 4.47), (.72, 4.45), (.70, 4.2), (.70, 3.8)], "collar", 72)
CAPH = 5.1
def cap(k): rbox(2.16, 2.16, CAPH, "s_" + k, I4, .17, 5); rbox(2.2, 2.2, .2, "collar", Tr(0, 0, .0), .06, 3)
