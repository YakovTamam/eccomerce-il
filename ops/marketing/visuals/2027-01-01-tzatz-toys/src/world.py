# the playroom, late in the afternoon. MODE home: five boxes on the rug and the bench, lids ajar. MODE stage: one box, and room beside it for what comes out.
import sys, time, json; from toys import *
t0 = time.time(); W, H = 2880, 1800; SP = int(os.environ.get("SPP", 24)); SC = float(os.environ.get("SC", 1)); MODE = os.environ.get("MODE", "home")
CAM = dict(home=dict(px=25.5, ox=880, oy=1340, dist=190., el=math.radians(17), at=(0, 0, 0)), stage=dict(px=45.0, ox=880, oy=1270, dist=130., el=math.radians(17), at=(0, 0, 0)))[MODE]; EL, DIST, PX, OX, OY = CAM["el"], CAM["dist"], CAM["px"], CAM["ox"], CAM["oy"]
def proj(x, y, z): d = np.array([0, -cos(EL), sin(EL)]); u = np.array([0, sin(EL), cos(EL)]); p = np.array([x, y, z]); q = DIST - p @ d; return OX + PX * DIST * x / q, OY - PX * DIST * (p @ u) / q, DIST / q
reset(); setup(); mats(); d = Vector((0, -cos(EL), sin(EL))); scene(W, H, SP, tuple(d * DIST), (0, 0, 0), 50); S = bpy.context.scene; c = S.camera; rb = S.render; rb.threads = int(os.environ.get("CYT", 4)); big = max(W, H); c.data.sensor_width = 36; c.data.lens = 36 * DIST / (big / PX); c.data.shift_x = (.5 - OX / W) * W / big; c.data.shift_y = (OY / H - .5) * H / big; c.data.clip_end = 4000
dof = c.data.dof; dof.use_dof = True; dof.focus_distance = DIST; dof.aperture_fstop = c.data.lens / 50 * (.55 if MODE == "home" else .42); S.cycles.max_bounces = 8; S.cycles.diffuse_bounces = 4
T = lambda x, y, z=0, a=0: Tr(x, y, z) @ R(a, "Z")
def frame(bx, k=1.):        # render only this part of the picture, k times as large
    k *= SC; rb.resolution_x, rb.resolution_y = round(W * k), round(H * k); rb.resolution_percentage = 100; rb.use_border = bool(bx); rb.use_crop_to_border = bool(bx)
    if bx: rb.border_min_x, rb.border_max_x, rb.border_min_y, rb.border_max_y = bx[0] / W, bx[2] / W, 1 - bx[3] / H, 1 - bx[1] / H
def text(s, size, m, mt): cu = bpy.data.curves.new("t", "FONT"); cu.body = s[::-1]; cu.font = FONT; cu.size = size; cu.align_x = "CENTER"; cu.align_y = "CENTER"; cu.extrude = .01; cu.materials.append(M[m]); o = link(bpy.data.objects.new("t", cu)); o.matrix_world = mt
FONT = bpy.data.fonts.load(os.path.abspath("he.ttf"))
# --- the room
def plank(n, light, dark, rough=.42, coat=.2):
    m, b = principled(n, **{"Roughness": rough, "Coat Weight": coat, "Coat Roughness": .25}); N, L, b = nodes(m); v = coords(N, L, (.010, .42, .42)); z = noise(N, L, v, 1.5, 9, .9); f = noise(N, L, coords(N, L, (.04, 2.5, 2.5)), 2.5, 4); L(ramp(N, L, z, [(.30, dark), (.50, light), (.60, tuple(q * .88 for q in light)), (.74, light)]), b.inputs["Base Color"]); bump(N, L, f, b, .12, .03)
plank("oak", (.36, .185, .085), (.19, .085, .034)); plank("shelf", (.42, .235, .115), (.25, .12, .05)); m, b = principled("wall", **{"Base Color": (.050, .135, .110, 1), "Roughness": .88}); N, L, b = nodes(m); v = coords(N, L); L(ramp(N, L, noise(N, L, v, .035, 5), [(.3, (.040, .112, .092)), (.7, (.062, .155, .126))]), b.inputs["Base Color"]); bump(N, L, noise(N, L, v, .9, 7), b, .16, .12); paint("trim", (.52, .49, .40))
for i in range(22): rbox(420, 13.9, 3, "oak", T((i * 67) % 90 - 45, -110 + i * 14, -3), .12, 2)
WY = 92; rbox(900, 4, 300, "wall", T(0, WY + 2, 0), .1, 1); rbox(900, 2, 11, "trim", T(0, WY - 1, 0), .5, 3)
def yarn(n, c):
    m, b = principled(n, **{"Base Color": (*c, 1), "Roughness": .95, "Sheen Weight": .5, "Sheen Roughness": .5}); N, L, b = nodes(m); v = coords(N, L); z = noise(N, L, v, 2.6, 5); L(ramp(N, L, z, [(.3, tuple(q * .62 for q in c)), (.65, c)]), b.inputs["Base Color"]); bump(N, L, noise(N, L, v, 7, 4), b, .8, .08)
yarn("y0", (.66, .55, .38)); yarn("y1", (.52, .17, .075)); yarn("y2", (.55, .46, .32)); yarn("y3", (.60, .36, .10)); yarn("y4", (.16, .24, .20))
def rug(cx, cy, n, r=1.05):        # a plait of three, sewn round and round
    col = lambda i: "y1" if i in (n - 1, n - 2, n - 7) else "y3" if i in (n - 5,) else "y4" if i in (n - 9, n - 10) else ("y0", "y2")[i % 2]
    for i in range(0, n):
        rad = (i + .35) * r * 1.72; k = max(10, round(rad * 2 * pi / 3.6))
        for q in range(3): a = np.linspace(0, 2 * pi, k * 14, endpoint=False); ph = a * k + q * 2 * pi / 3; tube("yn", np.stack([cx + (rad + .56 * np.sin(ph)) * np.cos(a), cy + (rad + .56 * np.sin(ph)) * np.sin(a), .48 + .26 * np.sin(2 * ph)], 1), .46, col(i), n=7, loop=True)
RZ = 1.0; rug(0, 2, 28 if MODE == "home" else 21)
# --- far: a shelf with what children keep, a garland
SX = -8; SZ = 37 if MODE == "home" else 34; rbox(124, 17, 2.4, "shelf", T(SX, WY - 9, SZ), .3); [rbox(2, 13, 9, "shelf", T(SX + q * 46, WY - 7, SZ - 9), .4) for q in (-1, 1)]
def far(z, y):
    X = SX - 57; cols = ["red", "must", "cream", "teal", "blush", "night", "cream", "must", "red", "teal"]
    for i, m in enumerate(cols): w = 2.4 + (i * 7 % 4) * .55; h = 17 + (i * 5 % 4) * 2.2; rbox(w, 12, h, m, T(X + w / 2, y, z) @ R(0 if i < 9 else -.17, "Y"), .25, 2); X += w + .25
    X = SX - 20; [disc(6.2 - i * .9, 2.5, m, Tr(X, y, z + i * 2.5), .7) for i, m in enumerate(("teal", "must", "red", "blush", "cream"))]; eb(2.3, "red", Tr(X, y, z + 14.2))
    X = SX + 1; rbox(13, 9, 11, "cream", T(X, y, z), .3); mesh("roof", [(-7.6, -5.4, 0), (7.6, -5.4, 0), (7.6, 5.4, 0), (-7.6, 5.4, 0), (0, -5.4, 7), (0, 5.4, 7)], [(0, 1, 4), (1, 2, 5, 4), (2, 3, 5), (3, 0, 4, 5), (3, 2, 1, 0)], "red", mat=T(X, y, z + 11)); rbox(3, .4, 5.4, "teal", T(X - 2.6, y - 4.5, z), .15); rbox(3, .4, 3, "must", T(X + 2.8, y - 4.5, z + 4.2), .1)
    X = SX + 21; lathe("pot", [(0, 0), (4, 0), (5, 8), (4.5, 8), (4.2, 7), (0, 7)], "blush", mat=Tr(X, y, z)); g = np.random.default_rng(4)
    for i in range(20): a = i * 2.4; el = g.uniform(.5, 1.35); ln = g.uniform(9, 15); dr = np.array([cos(a) * cos(el), sin(a) * cos(el), sin(el)]); P = [np.array([0, 0, 7]) + dr * ln * t - np.array([0, 0, 5.5 * t * t]) for t in np.linspace(0, 1, 12)]; tube("lf", P, .1 + 1.15 * np.sin(np.linspace(.05, pi * .97, 12)) ** 1.2, "leaf", n=10, mat=Tr(X, y, z), up=(dr[1], -dr[0], .2))
    X = SX + 41; eb(7, "night", Tr(X, y, z + 11)); disc(4.5, 1.6, "beech", Tr(X, y, z)); tube("arc", [(7.8 * cos(t), 0, 7.8 * sin(t)) for t in np.linspace(-1.9, 1.4, 40)], .35, "brassy", mat=Tr(X, y, z + 11), up=(0, 1, 0)); [eb(r, "must", Tr(X + dx, y - 6.2, z + 11 + dz), (1, .3, 1), 20) for r, dx, dz in ((.7, -2, 2.5), (.5, 2, 1), (.55, 0, -2.5), (.45, 3, 4), (.4, -4, -1))]
m, b = principled("leaf", **{"Base Color": (.10, .22, .07, 1), "Roughness": .5}); far(SZ + 2.4, WY - 9)
# --- near: blocks left on the floor
for x, y, a, m, z in ((39, -25, .4, "red", 0), (45.2, -22, -.3, "must", 0), (41.5, -23.5, .15, "teal", 5), (53, -29, .8, "beech", 0)) if MODE == "home" else ((-27, -26, .5, "must", 0),): rbox(5, 5, 5, m, T(x, y, z, a), .45)
# --- the light of the window: low sun through the panes, and the sky
def sun():
    l = bpy.data.lights.new("sun", "SUN"); l.energy = 7.0 if MODE == "home" else 5.6; l.angle = .022; l.color = (1, .76, .50); o = link(bpy.data.objects.new("sun", l)); v = Vector((.80, .62, -.42)).normalized(); o.rotation_euler = v.to_track_quat("-Z", "Y").to_euler()
    # a wall with a window in it, where the camera does not look; u runs along the wall, z up
    C = Vector((-150, -60, 0)); ax = Vector((.62, -.80, 0)).normalized(); G = []
    def q(u0, u1, z0, z1): mesh("gobo", [tuple(C + ax * u + Vector((0, 0, z))) for u, z in ((u0, z0), (u1, z0), (u1, z1), (u0, z1))], [(0, 1, 2, 3)], "night"); bpy.context.scene.objects[-1].visible_camera = False
    u0, u1, z0, z1 = WIN; q(-500, u0, -50, 500); q(u1, 500, -50, 500); q(u0, u1, -50, z0); q(u0, u1, z1, 500); n, k = 3, 3
    for i in range(1, n): u = u0 + (u1 - u0) * i / n; q(u - 2.2, u + 2.2, z0, z1)
    for i in range(1, k): z = z0 + (z1 - z0) * i / k; q(u0, u1, z - 2.2, z + 2.2)
WIN = (-27, 68, 42, 196) if MODE == "home" else (-27, 63, 48, 192)
sun(); area(150, 130, (-120, -90, 120), (0, 10, 5), 62000, (1, .90, .78)); area(160, 90, (110, -120, 130), (0, 0, 10), 17000, (.74, .86, 1)); w = S.world.node_tree.nodes["Background"]; w.inputs[0].default_value = (.72, .80, .92, 1); w.inputs[1].default_value = .22; S.view_settings.exposure = float(os.environ.get("EXP", .18))
# --- a box of board: body, lid, and a star on the front. The name of the child comes on the front in the browser
BW, BD, BH, LH = 17.5, 15.5, 12.5, 4.0
def board(n, c): m, b = principled(n, **{"Base Color": (*c, 1), "Roughness": .62, "Sheen Weight": .15}); N, L, b = nodes(m); z = noise(N, L, coords(N, L, (1, 1, 3)), 3.2, 6); L(ramp(N, L, z, [(.35, tuple(q * .90 for q in c)), (.65, c)]), b.inputs["Base Color"]); bump(N, L, z, b, .12, .02)
BOX = dict(bear=(.66, .33, .11), rabbit=(.33, .42, .28), robot=(.60, .13, .055), elephant=(.72, .52, .22), whale=(.10, .27, .33)); [board("b_" + k, v) for k, v in BOX.items()]; [board("l_" + k, tuple(min(1, q * 1.0 + .0) for q in v)) for k, v in BOX.items()]; board("kraft", (.56, .40, .24)); board("label", (.82, .74, .58)); yarn("tissue", (.80, .72, .58))
def wallbox(w, d, h, t, m, inner, mt, flip=False):
    for sx, sy, ww, dd in ((0, -1, w, t), (0, 1, w, t), (-1, 0, t, d - 2 * t), (1, 0, t, d - 2 * t)): rbox(ww, dd, h, m, mt @ Tr(sx * (w - t) / 2, sy * (d - t) / 2, 0), .12, 3)
    rbox(w - .1, d - .1, .35, m, mt @ Tr(0, 0, h - .35 if flip else 0), .1, 2)
    for sx, sy, ww, dd in ((0, -1, w - 2 * t, .06), (0, 1, w - 2 * t, .06), (-1, 0, .06, d - 2 * t), (1, 0, .06, d - 2 * t)): rbox(ww, dd, h - .5, inner, mt @ Tr(sx * (w / 2 - t - .03), sy * (d / 2 - t - .03), .1 if flip else .36), .01, 1)
def star(r, mt, m): mesh("star", [(0, -.05, 0)] + [(q * sin(i * pi / 5), -.02, q * cos(i * pi / 5)) for i in range(10) for q in ((r if i % 2 == 0 else r * .46),)], [(0, 1 + (i + 1) % 10, 1 + i) for i in range(10)], m, mat=mt)
def body(k, mt): wallbox(BW, BD, BH, .45, "b_" + k, "kraft", mt); F = mt @ Tr(0, -BD / 2 - .05, 0); [star(s, F @ Tr(x, 0, z) @ R(a, "Y"), "label") for x, z, s, a in ((-6.6, 2.2, .8, .2), (6.7, 2.4, .7, -.3), (-6.9, 8.4, .55, .5), (6.9, 8.0, .6, .1))]
def lid(k, mt): wallbox(BW + 1.0, BD + 1.0, LH, .42, "l_" + k, "kraft", mt, True); rbox(BW + 1.06, BD + 1.06, .5, "label", mt @ Tr(0, 0, .25), .12, 2)
def nest(mt, z=5.5, seed=1):       # thin paper, crumpled
    g = np.random.default_rng(seed); n = 46; U = np.linspace(-1, 1, n); X, Y = np.meshgrid(U, U, indexing="ij"); Z = sum(np.abs(np.sin(X * g.uniform(2, 7) + Y * g.uniform(-7, 7) + g.uniform(0, 6))) * .55 for _ in range(6)); V = np.stack([X * (BW / 2 - .6), Y * (BD / 2 - .6), Z + z - 1.6], 2).reshape(-1, 3); mesh("nest", V, [(i * n + j, (i + 1) * n + j, (i + 1) * n + j + 1, i * n + j + 1) for i in range(n - 1) for j in range(n - 1)], "label", smooth=35, mat=mt)
