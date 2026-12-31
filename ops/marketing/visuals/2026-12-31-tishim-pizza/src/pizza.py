# python pizza.py <out.png> <pixels> <samples> <bake 0..1> [layers] : a pizza from above. 1 unit = 10 cm. Our own model, made of height fields
import sys, os, math, numpy as np; OUT, PX, SPP, BAKE = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), float(sys.argv[4]); LAY = sys.argv[5] if len(sys.argv) > 5 else "sauce,cheese,basil,tomato,olive"
sys.path.insert(0, "../coffee"); from stage import *
S, cam = start(SPP); S.render.resolution_x = S.render.resolution_y = PX; cam.data.type = "ORTHO"; cam.data.ortho_scale = 3.5; cam.location = (0, 0, 10)
S.view_settings.look = "AgX - High Contrast"; S.world.node_tree.nodes["Background"].inputs[1].default_value = .22
N = 1000; L = 1.72; ax = np.linspace(-L, L, N, dtype="f4"); X, Y = np.meshgrid(ax, ax); R = np.hypot(X, Y); TH = np.arctan2(Y, X); rng = np.random.default_rng(11)
def field(size, seed, sharp=2.):   # smooth noise, about -1..1, bumps of the given size
    q = np.random.default_rng(seed).normal(0, 1, (N, N)); f = np.fft.fftfreq(N, 2 * L / N); k = np.hypot(*np.meshgrid(f, f)); g = np.fft.ifft2(np.fft.fft2(q) * np.exp(-(k * size) ** sharp)).real; return (g / g.std()).astype("f4") * .5
ss = lambda a, b, x: (lambda u: u * u * (3 - 2 * u))(np.clip((x - a) / (b - a), 0, 1)); mix = lambda a, b, t: a + (b - a) * (t[..., None] if np.ndim(t) == 2 and np.ndim(a + b) != 0 and np.size(a) == 3 or np.ndim(a) == 3 else t)
C = lambda *v: np.array(v, "f4")
# ---- dough: a flat middle, a proud uneven rim, blisters
RING = ((2, .4, .018), (3, 2., .02), (5, 1.1, .012), (9, 3., .007)); ring = sum(np.cos(k * TH + p) * a for k, p, a in RING); big, mid, small, fine = field(.55, 1), field(.2, 2), field(.075, 3), field(.028, 4)
wide = .185 + .035 * np.cos(3 * TH + 1) + .03 * np.cos(7 * TH + 2.2) + .02 * np.cos(13 * TH); rc = 1.50 + ring - wide; u = (R - rc) / wide; tall = (.24 + .05 * np.cos(4 * TH + .5) + .045 * np.cos(9 * TH + 1.7) + .03 * mid) * (.62 + .38 * BAKE)
rim = tall * np.sqrt(np.clip(1 - u * u, 0, 1)) ** 1.15; base = .055 * ss(1.50, 1.44, R - ring); h = np.maximum(base, rim); h = h + .03 * ss(-1.7, -.6, u) * ss(.2, -.4, u)
bl = np.zeros_like(R); q = np.random.default_rng(5)
for _ in range(150):
    a = q.uniform(-math.pi, math.pi); r = 1.5 - q.uniform(.03, .36); s = .035 + .085 * q.random() ** 2.4; d = np.hypot((X - r * math.cos(a)) * (1 + .3 * q.random()), Y - r * math.sin(a)) / s; bl = np.maximum(bl, s * .62 * np.sqrt(np.clip(1 - d * d, 0, 1)))
h += bl * (.25 + .75 * BAKE) * ss(1.53, 1.47, R - ring) + (.012 * small + .004 * fine) * ss(1.52, 1.46, R - ring)
up = np.clip(h / .30, 0, 1.4); flour = np.clip(field(.05, 21) * 1.4 + field(.012, 22) * .5, 0, 1); toast = np.clip(up * 1.05 + .34 * mid + .20 * small + .3 * big + bl * 3.4 - .12, 0, 1.4) * BAKE
raw = mix(C(.78, .60, .37), C(.86, .72, .50), np.clip(.5 + .4 * mid + .3 * flour, 0, 1)); gold = mix(C(.76, .50, .24), C(.58, .26, .070), ss(.10, .68, toast)); gold = mix(gold, C(.27, .085, .022), ss(.66, 1.15, toast)); col = mix(raw, gold, np.clip(BAKE * 1.6, 0, 1) * np.ones_like(R))
leo = field(.10, 31) * .62 + field(.05, 33) * .34 + bl * 4.2 + up * .25 + .25 * big; burn = ss(-1.05, -.35, u) * ss(.5, .85, BAKE + .001); col = mix(col, C(.20, .055, .016), ss(.42, .80, leo) * burn * .75); spots = ss(.72, 1.02, leo) * burn; col = mix(col, C(.022, .011, .007), spots * .95); col = mix(col, C(.86, .78, .66), flour * .10 * ss(-.9, .2, u) * (1 - spots)); rough = .62 + .1 * small
# ---- sauce: wet, uneven, thin towards the rim
edge = 1.20 + ring * 1.4 + .05 * mid + .03 * small; in_s = ss(.0, -.07, R - edge) if "sauce" in LAY else np.zeros_like(R); sauce_h = in_s * (.022 + .010 * mid + .009 * small + .004 * fine); h += sauce_h
red = mix(C(.42, .030, .008), C(.60, .085, .018), np.clip(.45 + .5 * small + .3 * mid, 0, 1)); red = mix(red, C(.23, .018, .006), BAKE * .45 * ss(.1, .9, field(.16, 41))); col = mix(col, red, in_s); rough = mix(rough, .22 + .10 * np.abs(small), in_s)
# ---- mozzarella: torn pieces that slump and run together
melt = np.zeros_like(R)
if "cheese" in LAY:
    pts = []; q = np.random.default_rng(8)
    while len(pts) < 23:
        p = q.uniform(-1.06, 1.06, 2)
        if np.hypot(*p) < 1.04 and all(np.hypot(*(p - o)) > .30 for o in pts): pts.append(p)
    wx, wy = X + .045 * field(.16, 51) + .02 * small, Y + .045 * field(.16, 52) + .02 * mid
    for p in pts: s = q.uniform(.135, .215); a = q.uniform(0, 3.14); e = q.uniform(.75, 1.2); dx, dy = wx - p[0], wy - p[1]; d = np.hypot((dx * math.cos(a) + dy * math.sin(a)) * e, (-dx * math.sin(a) + dy * math.cos(a)) / e); melt += np.exp(-(d / s) ** 2 * 1.25)
    k = ss(.33, .62, melt); thick = np.sqrt(np.clip((melt - .33) / .9, 0, 1)); lump = .050 * thick * (1 - .35 * BAKE) + (1 - BAKE) * .05 * k; h -= k * sauce_h * .8; h += k * (lump + .010 * mid * BAKE + .0018 * small * BAKE); q2 = np.zeros_like(R)
    for _ in range(90):
        x, y = q.uniform(-1.1, 1.1, 2); s = .018 + .04 * q.random() ** 2; d = np.hypot(X - x, Y - y) / s; q2 = np.maximum(q2, s * .5 * np.sqrt(np.clip(1 - d * d, 0, 1)))
    h += q2 * k * BAKE; white = mix(C(.86, .74, .50), C(.92, .84, .66), np.clip(.5 + mid, 0, 1)); thin = mix(C(.86, .50, .22), white, ss(.0, .5, thick) * np.ones_like(R)); white = mix(white, thin, BAKE * .9 * np.ones_like(R)); brown = ss(.22, .85, field(.10, 61) * .7 + field(.035, 62) * .3 + q2 * 9 + thick * .25) * BAKE; white = mix(white, C(.62, .27, .055), brown * .80); white = mix(white, C(.20, .07, .02), ss(.8, 1.2, brown + field(.03, 63) * .3) * .5)
    col = mix(col, white, k); rough = mix(rough, .30 + .12 * np.abs(small), k); oil = ss(.55, .9, field(.09, 71) + .25 * k) * in_s * BAKE; col = mix(col, col * C(1.05, .72, .35), oil * .6); rough = mix(rough, .07, oil * .85)
# the height field on a round mesh: a clean edge that closes under the crust
def samp(F, x, y): fx = np.clip((x + L) / (2 * L) * (N - 1), 0, N - 1.001); fy = np.clip((y + L) / (2 * L) * (N - 1), 0, N - 1.001); a, b = fx.astype(int), fy.astype(int); u, v = fx - a, fy - b; e = (lambda q: q[..., None]) if F.ndim == 3 else (lambda q: q); return F[b, a] * e((1 - u) * (1 - v)) + F[b, a + 1] * e(u * (1 - v)) + F[b + 1, a] * e((1 - u) * v) + F[b + 1, a + 1] * e(u * v)
nt, nr = 1500, 620; t = np.linspace(0, 2 * np.pi, nt, endpoint=False); re = 1.5 + sum(np.cos(k * t + p) * a for k, p, a in RING) + .0025 * np.cos(17 * t + 1) + .0015 * np.cos(29 * t); f = np.linspace(1e-6, 1, nr)[:, None] ** .8; px, py = f * re * np.cos(t), f * re * np.sin(t); hz = samp(h, px * .992, py * .992) + .05; hz[-1] = .05; under = np.stack([px[-1] * .96, py[-1] * .96, np.zeros(nt)], -1)[None]
P = np.concatenate([np.stack([px, py, hz], -1), under]).reshape(-1, 3); I = np.arange((nr + 1) * nt).reshape(nr + 1, nt); J = np.roll(I, -1, 1); Q = np.stack([I[:-1], I[1:], J[1:], J[:-1]], -1).reshape(-1, 4); cc = samp(col, px * .985, py * .985); cc = np.concatenate([cc, cc[-1:] * .5]).reshape(-1, 3); rr = samp(rough, px, py); rr = np.concatenate([rr, rr[-1:]]).ravel(); h = h + .05
o = mesh(S, "pizza", P, Q, None, np.clip(cc, 0, 1), rr.astype("f4"))
def mat(name, sss=0., rad=(.1, .04, .02), **kw):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes["Principled BSDF"]; b.inputs["Subsurface Weight"].default_value = sss; b.inputs["Subsurface Radius"].default_value = rad; b.inputs["Subsurface Scale"].default_value = 1
    for k, v in kw.items(): b.inputs[k.replace("_", " ")].default_value = v
    return m
def attr(m, r=True):
    t = m.node_tree; b = t.nodes["Principled BSDF"]; a = t.nodes.new("ShaderNodeAttribute"); a.attribute_name = "col"; t.links.new(a.outputs["Color"], b.inputs["Base Color"])
    if r: a = t.nodes.new("ShaderNodeAttribute"); a.attribute_name = "rgh"; t.links.new(a.outputs["Fac"], b.inputs["Roughness"])
    return m
o.data.materials.append(attr(mat("body", .22, (.06, .03, .015))))
H = lambda x, y: float(h[int(np.clip((y + L) / (2 * L) * (N - 1), 0, N - 1)), int(np.clip((x + L) / (2 * L) * (N - 1), 0, N - 1))])
def grid(nu, nv): I = np.arange(nu * nv).reshape(nu, nv); return np.stack([I[:-1, :-1], I[:-1, 1:], I[1:, 1:], I[1:, :-1]], -1).reshape(-1, 4)
def put(ob, x, y, z, yaw, tilt=(0, 0), s=1): ob.location = (x, y, z); ob.rotation_euler = (tilt[0], tilt[1], yaw); ob.scale = (s,) * 3
green = attr(mat("leaf", .12, (.02, .05, .01), Roughness=.50, Coat_Weight=.10, Coat_Roughness=.35), False); green.use_backface_culling = False
def leaf(x, y, yaw, s, seed):   # basil: cupped, the skin puffs up between the veins
    q = np.random.default_rng(seed); nu, nv = 90, 61; u = np.linspace(0, 1, nu)[:, None]; v = np.linspace(-1, 1, nv)[None]; w = .37 * np.sin(np.pi * u ** .80) ** .78 * (1 - .18 * u); lx = u - .45; ly = v * w; b = np.abs(v); vein = np.abs(((u - .16 * b * (1 - .4 * u)) * 4.6) % 1 - .5) * 2
    puff = .034 * (.45 + .55 * np.sin(np.pi * np.clip(vein * .5 + .25 * np.sin(3 * u + 2 * b + seed), 0, 1))) * np.sin(np.pi * np.clip(b, 0, 1)) ** .6; curl = q.uniform(.5, 1.0); z = puff + .42 * w * b ** 2 * curl - .16 * (u - .45) ** 2 * q.uniform(.6, 2.2) + .012 * np.sin(9 * u + q.uniform(0, 6)) * v - .02 * np.exp(-(b / .05) ** 2)
    line = np.maximum(np.exp(-(b / .035) ** 2) * np.ones_like(vein), np.exp(-((1 - np.abs(vein * 2 - 1) - 0) ** 2) * 0) * np.exp(-(np.minimum(vein, 1) / .10) ** 2) * .22); c = mix(C(.020, .085, .008), C(.055, .165, .016), np.clip(puff / .034, 0, 1).astype("f4")); c = mix(c, C(.20, .33, .07), line.astype("f4") * .75); c = c * (1 - .35 * BAKE)
    P = np.column_stack([(lx * np.ones_like(v)).ravel(), ly.ravel(), z.ravel()]); ob = mesh(S, "leaf", P, grid(nu, nv), green, np.clip(c.reshape(-1, 3), 0, 1)); md = ob.modifiers.new("s", "SOLIDIFY"); md.thickness = .006; put(ob, x, y, H(x, y) + .05, yaw, (q.uniform(-.15, .15), q.uniform(-.15, .15)), s)
flesh = attr(mat("tomato", .35, (.10, .02, .01), Coat_Weight=.6, Coat_Roughness=.05), True)
def tomato(x, y, yaw, s, seed):   # a cherry tomato cut in half, face up
    q = np.random.default_rng(seed); nr, na = 46, 120; r = np.linspace(0, 1, nr)[:, None]; a = np.linspace(0, 2 * np.pi, na, endpoint=False)[None]; nb = 3; cell = np.abs(np.cos(a * nb / 2 + .3)); pulp = ss(.18, .34, r) * ss(.84, .72, r) * ss(.22, .5, cell); px, py = r * np.cos(a), r * np.sin(a); seed_ = np.zeros_like(pulp)
    for _ in range(24):
        sa = q.uniform(0, 6.283); sr = q.uniform(.38, .68)
        if abs(math.cos(sa * nb / 2 + .3)) > .45: dx, dy = px - sr * math.cos(sa), py - sr * math.sin(sa); al = dx * math.cos(sa) + dy * math.sin(sa); ac = -dx * math.sin(sa) + dy * math.cos(sa); seed_ = np.maximum(seed_, np.clip(1 - np.hypot(al / .10, ac / .055), 0, 1))
    z = -.05 * pulp + .07 * np.sqrt(seed_) + .012 * np.sin(5 * a + seed) * r - .06 * BAKE * (1 - r ** 3); c = mix(C(.62, .055, .018), C(.50, .10, .012), pulp.astype("f4")); c = mix(c, C(.74, .16, .06), (ss(.2, .0, r) * np.ones_like(a)).astype("f4") * .8); c = mix(c, C(.78, .50, .16), ss(.1, .5, seed_).astype("f4") * .8); c = mix(c, C(.42, .012, .006), (ss(.90, .95, r) * np.ones_like(a)).astype("f4")); c = mix(c, C(.10, .015, .006), (ss(.85, 1, r) * (np.sin(a * 2 + seed) > .1) * .6 * BAKE).astype("f4"))
    top = np.stack([px, py, z], -1); nd = 14; ph = np.linspace(0, 1, nd + 1)[1:, None, None] * np.pi / 2; side = np.concatenate([np.cos(ph) * np.cos(a)[None] * (1 + .02 * np.sin(ph * 2)), np.cos(ph) * np.sin(a)[None], -np.sin(ph) * .75 * np.ones_like(a)[None]], 1).transpose(0, 2, 1); P = np.concatenate([top, side]); nn = len(P); I = np.arange(nn * na).reshape(nn, na); I2 = np.roll(I, -1, 1); F = np.stack([I[:-1], I[1:], I2[1:], I2[:-1]], -1).reshape(-1, 4); cs = np.concatenate([c, np.ones((nd, na, 3)) * C(.44, .012, .006)]); rg = np.concatenate([.12 + .2 * seed_, np.full((nd, na), .14)])
    put(mesh(S, "tom", P.reshape(-1, 3), F, flesh, np.clip(cs.reshape(-1, 3), 0, 1), rg.ravel().astype("f4")), x, y, H(x, y) + s * .52, yaw, (q.uniform(-.22, .22), q.uniform(-.22, .22)), s)
black = mat("olive", .1, Base_Color=(.022, .012, .016, 1), Roughness=.24, Coat_Weight=.4, Coat_Roughness=.12); pale = mat("olive in", .2, Base_Color=(.045, .022, .018, 1), Roughness=.4)
def olive(x, y, yaw, s, seed):
    q = np.random.default_rng(seed); m = 96; a = np.linspace(0, 2 * np.pi, m, endpoint=False); prof = [(1, -.22), (1.03, 0), (1, .20), (.95, .245), (.60, .25), (.53, .22), (.50, 0), (.53, -.22)]; P = np.array([[(r * (1 + .03 * np.sin(2 * t + seed)) * math.cos(t), r * math.sin(t) * .95, z + .05 * math.sin(2 * t + seed)) for t in a] for r, z in prof]); n = len(prof); I = np.arange(n * m).reshape(n, m); A = np.roll(I, -1, 1); B = np.roll(I, -1, 0); F = np.stack([I, A, np.roll(B, -1, 1), B], -1).reshape(-1, 4)
    ob = mesh(S, "ol", P.reshape(-1, 3), F, black); ob.data.materials.append(pale); ob.data.polygons.foreach_set("material_index", np.repeat([0, 0, 0, 1, 1, 1, 1, 0], m)); ob.modifiers.new("s", "SUBSURF").render_levels = 1; put(ob, x, y, H(x, y) + s * .26, yaw, (q.uniform(-.2, .2), q.uniform(-.2, .2)), s)
MODE = sys.argv[6] if len(sys.argv) > 6 else ""
def shroom(x, y, yaw, s, seed):   # a thin slice of a mushroom
    q = np.random.default_rng(seed); m = 120; t = np.linspace(0, 2 * np.pi, m, endpoint=False); ox, oy = np.cos(t), np.sin(t); cap = np.where(oy > -.25, 1, 0); px = np.where(oy > -.2, ox * 1.0, np.sign(ox) * np.clip(np.abs(ox) / .55, 0, 1) * .27); py = np.where(oy > -.2, oy * .72, -.12 + (oy + .2) * 1.05); nr = 30; r_ = np.linspace(0, 1, nr)[:, None]; X_, Y_ = r_ * px, r_ * py; z = .05 * np.sin(2.2 * X_ + seed) + .10 * (1 - r_ ** 8)
    gill = np.exp(-((np.hypot(X_ * .9, (Y_ + .12) * 1.5) - .52) / .07) ** 2) * (Y_ < .18); c = mix(C(.80, .70, .54), C(.22, .11, .05), np.clip(gill, 0, 1).astype("f4") * .75); c = mix(c, C(.42, .24, .12), ss(.84, .97, r_ * np.ones_like(X_)).astype("f4") * .8); c = mix(c, C(.60, .36, .15), np.float32(BAKE * .45) * np.ones_like(X_, "f4")); I = np.arange(nr * m).reshape(nr, m); A = np.roll(I, -1, 1); F = np.stack([I[:-1], I[1:], A[1:], A[:-1]], -1).reshape(-1, 4)
    ob = mesh(S, "sh", np.column_stack([X_.ravel(), Y_.ravel(), z.ravel()]), F, fungus, np.clip(c.reshape(-1, 3), 0, 1)); md = ob.modifiers.new("s", "SOLIDIFY"); md.thickness = .16; put(ob, x, y, H(x, y) + s * .12, yaw, (q.uniform(-.2, .2), q.uniform(-.2, .2)), s)
fungus = attr(mat("mushroom", .3, (.05, .03, .02), Roughness=.55), False)
def mozz(x, y, yaw, s, seed):   # a torn piece of fresh mozzarella
    n = 90; q = np.random.default_rng(seed); u = np.linspace(0, np.pi, n)[:, None]; v = np.linspace(0, 2 * np.pi, n)[None]; D = np.stack([np.sin(u) * np.cos(v), np.sin(u) * np.sin(v), np.cos(u) * np.ones_like(v)], -1); d = 1 + sum(.20 / f * np.sin(D @ (q.normal(0, 1, 3) * f) + q.uniform(0, 6)) for f in (1.2, 1.6, 2.2, 2.6, 3.4, 4.5, 6)); P = np.stack([d * np.sin(u) * np.cos(v), d * np.sin(u) * np.sin(v) * .8, d * np.cos(u) * .55], -1); put(mesh(S, "mz", P.reshape(-1, 3), grid(n, n), milk), x, y, H(x, y) + s * .4, yaw, (q.uniform(-.4, .4), q.uniform(-.4, .4)), s)
milk = mat("mozzarella", .5, (.06, .045, .03), Base_Color=(.93, .84, .66, 1), Roughness=.34, Coat_Weight=.3, Coat_Roughness=.1)
MAKE = dict(basil=(leaf, .52), tomato=(tomato, .13), olive=(olive, .085), mushroom=(shroom, .19), cheese=(mozz, .17))
if MODE:
    o.hide_render = True; kind, how = MODE.split(":"); fn, sz = MAKE[kind]
    if how == "one": h[:] = .6; fn(0, 0, .6, sz, int(3)); cam.data.ortho_scale = sz * 3
    else:   # a bowl, seen from above, full
        RB = .60; stone = mat("bowl", Base_Color=(.80, .74, .64, 1), Roughness=.32, Coat_Weight=.5, Coat_Roughness=.1); pr = [(0, .0), (.30, .0), (.42, .05), (.56, .22), (RB, .38), (RB, .41), (RB - .035, .41), (RB - .07, .36), (.46, .16), (.34, .09), (0, .08)]; m = 160; a = np.linspace(0, 2 * np.pi, m, endpoint=False); P = np.array([[(r_ * math.cos(b), r_ * math.sin(b), z) for b in a] for r_, z in pr]); I = np.arange(len(pr) * m).reshape(len(pr), m); A = np.roll(I, -1, 1); bo = mesh(S, "bowl", P.reshape(-1, 3), np.stack([I[:-1], A[:-1], A[1:], I[1:]], -1).reshape(-1, 4), stone); bo.modifiers.new("s", "SUBSURF").render_levels = 2; cam.data.ortho_scale = 1.6
        q = np.random.default_rng(4); step = sz * (.95 if kind != "basil" else .55); lev = 0
        for zz, rad in ((.12, .36), (.20, .42), (.28, .44), (.35, .38)):
            pts = []; h[:] = zz
            for _ in range(4000):
                p_ = q.uniform(-rad, rad, 2)
                if np.hypot(*p_) < rad and all(np.hypot(*(p_ - e)) > step * 1.25 for e in pts): pts.append(p_)
            [fn(*p_, q.uniform(0, 6.283), sz * q.uniform(.9, 1.1), int(q.integers(1e6))) for p_ in pts]
        for ob in [o_ for o_ in S.collection.objects if o_.type == "MESH" and o_.name[:2] in ("le", "to", "ol", "sh", "mz")]: ob.rotation_euler = (ob.rotation_euler[0] * 1.8, ob.rotation_euler[1] * 1.8, ob.rotation_euler[2])
    LAY = ""
q = np.random.default_rng(23); used = []
def spots_(n, gap, rmax=1.02):
    out = []
    for _ in range(6000):
        p = q.uniform(-rmax, rmax, 2)
        if np.hypot(*p) < rmax and all(np.hypot(*(p - o)) > gap for o in out) and all(np.hypot(*(p - o)) > d for o, d in used): out.append(p)
        if len(out) == n: break
    used.extend((p, gap * .55) for p in out); return out
if "tomato" in LAY: [tomato(*p, q.uniform(0, 6), q.uniform(.115, .145), i) for i, p in enumerate(spots_(9, .42))]
if "mushroom" in LAY: [shroom(*p, q.uniform(0, 6), q.uniform(.15, .185), i) for i, p in enumerate(spots_(9, .4))]
if "olive" in LAY: [olive(*p, q.uniform(0, 6), q.uniform(.075, .09), i) for i, p in enumerate(spots_(13, .3))]
if "basil" in LAY: [leaf(*p, q.uniform(0, 6), q.uniform(.42, .60), i) for i, p in enumerate(spots_(7, .5, .85))]
bpy.ops.mesh.primitive_plane_add(size=12); g = bpy.context.object; g.location.z = -.004; g.is_shadow_catcher = True
light(S, (-4.6, 3.8, 3.6), (0, 0, 0), 2.2, 520, (1, .94, .85)); light(S, (4.5, 2.5, 5), (0, 0, 0), 4, 120, (.92, .96, 1)); light(S, (1, -5, 3.0), (0, 0, 0), 3, 90, (1, .95, .9))
S.render.filepath = os.path.abspath(OUT); bpy.ops.render.render(write_still=True); print("DONE", OUT)
