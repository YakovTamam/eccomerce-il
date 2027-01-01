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
h += bl * (.25 + .75 * BAKE) * ss(1.53, 1.47, R - ring) + (.012 * small + .004 * fine) * (.28 + .72 * BAKE) * ss(1.52, 1.46, R - ring)
up = np.clip(h / .30, 0, 1.4); flour = np.clip(field(.05, 21) * 1.4 + field(.012, 22) * .5, 0, 1); toast = np.clip(up * 1.05 + .34 * mid + .20 * small + .3 * big + bl * 3.4 - .12, 0, 1.4) * BAKE
raw = mix(C(.78, .60, .37), C(.86, .72, .50), np.clip(.5 + .4 * mid + .3 * flour, 0, 1)); gold = mix(C(.76, .50, .24), C(.58, .26, .070), ss(.10, .68, toast)); gold = mix(gold, C(.27, .085, .022), ss(.66, 1.15, toast)); col = mix(raw, gold, np.clip(BAKE * 1.6, 0, 1) * np.ones_like(R))
leo = field(.10, 31) * .62 + field(.05, 33) * .34 + bl * 4.2 + up * .25 + .25 * big; burn = ss(-1.05, -.35, u) * ss(.5, .85, BAKE + .001); col = mix(col, C(.20, .055, .016), ss(.42, .80, leo) * burn * .75); spots = ss(.72, 1.02, leo) * burn; col = mix(col, C(.022, .011, .007), spots * .95); col = mix(col, C(.86, .78, .66), flour * .10 * ss(-.9, .2, u) * (1 - spots)); rough = .62 + .1 * small
# ---- sauce: wet, uneven, thin towards the rim
edge = 1.20 + ring * 1.4 + .05 * mid + .03 * small; SAU = next((k for k in ("sauce", "cream", "pesto") if k in LAY.split(",")), ""); in_s = ss(.0, -.07, R - edge) if SAU else np.zeros_like(R); in_s = ss(.0, -.035, R - edge) if SAU == "cream" else in_s
swirl = np.sin(R * 2 * np.pi / .27 - TH + .9 * field(.3, 43)) * ss(.05, .35, R)   # the ladle goes round
sauce_h = in_s * (.022 + .010 * mid + .009 * small + .004 * fine + .010 * swirl * (1 - .6 * BAKE)) if SAU != "cream" else in_s * (.046 + .010 * big + .012 * mid + .017 * swirl * (1 - .7 * BAKE) - .012 * small * (.28 + .5 * BAKE)); h += sauce_h
red = mix(C(.42, .030, .008), C(.60, .085, .018), np.clip(.45 + .5 * small + .3 * mid, 0, 1)); red = mix(red, C(.23, .018, .006), BAKE * .45 * ss(.1, .9, field(.16, 41)))
if SAU == "cream": red = mix(C(.86, .80, .64), C(.94, .90, .79), np.clip(.5 + .5 * swirl + .3 * mid, 0, 1)); red = mix(red, C(.84, .68, .42), BAKE * .62 * np.ones_like(R)); red = mix(red, C(.62, .30, .08), BAKE * .75 * ss(.0, .95, field(.13, 41) + .15 * small)); red = mix(red, C(.10, .07, .04), .9 * ss(1.05, 1.3, field(.014, 42)))
if SAU == "pesto": red = mix(C(.055, .13, .012), C(.16, .27, .035), np.clip(.5 + .6 * small + .35 * fine, 0, 1)); red = mix(red, C(.30, .30, .09), .7 * ss(.7, 1.1, field(.02, 42))); red = mix(red, C(.050, .065, .010), BAKE * .55 * ss(0, .9, field(.16, 41)))
if 1: col = mix(col, red, in_s); rough = mix(rough, .22 + .10 * np.abs(small), in_s)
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
    z = -.05 * pulp + .07 * np.sqrt(seed_) + .012 * np.sin(5 * a + seed) * r - .16 * BAKE * (1 - r ** 3) + BAKE * .035 * np.sin(11 * a + 7 * r + seed) * ss(.3, 1, r); c = mix(C(.62, .055, .018), C(.50, .10, .012), pulp.astype("f4")); c = mix(c, C(.74, .16, .06), (ss(.2, .0, r) * np.ones_like(a)).astype("f4") * .8); c = mix(c, C(.78, .50, .16), ss(.1, .5, seed_).astype("f4") * .8); c = mix(c, C(.42, .012, .006), (ss(.90, .95, r) * np.ones_like(a)).astype("f4")); c = mix(c, C(.10, .015, .006), (ss(.85, 1, r) * ss(-.2, .7, np.sin(a * 2 + seed)) * .85 * BAKE).astype("f4"))
    c = c * np.float32(1 - .32 * BAKE); top = np.stack([px, py, z], -1); nd = 14; ph = np.linspace(0, 1, nd + 1)[1:, None, None] * np.pi / 2; side = np.concatenate([np.cos(ph) * np.cos(a)[None] * (1 + .02 * np.sin(ph * 2)), np.cos(ph) * np.sin(a)[None], -np.sin(ph) * .75 * np.ones_like(a)[None]], 1).transpose(0, 2, 1); P = np.concatenate([top, side]); nn = len(P); I = np.arange(nn * na).reshape(nn, na); I2 = np.roll(I, -1, 1); F = np.stack([I[:-1], I[1:], I2[1:], I2[:-1]], -1).reshape(-1, 4); cs = np.concatenate([c, np.ones((nd, na, 3)) * C(.44, .012, .006)]); rg = np.concatenate([.12 + .2 * seed_, np.full((nd, na), .14)])
    put(mesh(S, "tom", P.reshape(-1, 3), F, flesh, np.clip(cs.reshape(-1, 3), 0, 1), rg.ravel().astype("f4")), x, y, H(x, y) + s * .52, yaw, (q.uniform(-.22, .22), q.uniform(-.22, .22)), s)
black = mat("olive", .1, Base_Color=(.022, .012, .016, 1), Roughness=.24, Coat_Weight=.4, Coat_Roughness=.12); pale = mat("olive in", .2, Base_Color=(.045, .022, .018, 1), Roughness=.4)
def olive(x, y, yaw, s, seed):
    q = np.random.default_rng(seed); m = 96; a = np.linspace(0, 2 * np.pi, m, endpoint=False); prof = [(1, -.22), (1.03, 0), (1, .20), (.95, .245), (.60, .25), (.53, .22), (.50, 0), (.53, -.22)]; P = np.array([[(r * (1 + .03 * np.sin(2 * t + seed)) * math.cos(t), r * math.sin(t) * .95, z + .05 * math.sin(2 * t + seed)) for t in a] for r, z in prof]); n = len(prof); I = np.arange(n * m).reshape(n, m); A = np.roll(I, -1, 1); B = np.roll(I, -1, 0); F = np.stack([I, A, np.roll(B, -1, 1), B], -1).reshape(-1, 4)
    ob = mesh(S, "ol", P.reshape(-1, 3), F, black); ob.data.materials.append(pale); ob.data.polygons.foreach_set("material_index", np.repeat([0, 0, 0, 1, 1, 1, 1, 0], m)); ob.modifiers.new("s", "SUBSURF").render_levels = 1; put(ob, x, y, H(x, y) + s * .26, yaw, (q.uniform(-.2, .2), q.uniform(-.2, .2)), s)
MODE = sys.argv[6] if len(sys.argv) > 6 else ""
def shroom(x, y, yaw, s, seed):   # a thin slice of a mushroom
    q = np.random.default_rng(seed); m = 120; t = np.linspace(0, 2 * np.pi, m, endpoint=False); ox, oy = np.cos(t), np.sin(t); cap = np.where(oy > -.25, 1, 0); px = np.where(oy > -.2, ox * 1.0, np.sign(ox) * np.clip(np.abs(ox) / .55, 0, 1) * .27); py = np.where(oy > -.2, oy * .72, -.12 + (oy + .2) * 1.05); nr = 30; r_ = np.linspace(0, 1, nr)[:, None]; X_, Y_ = r_ * px, r_ * py; z = .05 * np.sin(2.2 * X_ + seed) + .10 * (1 - r_ ** 8)
    gill = np.exp(-((np.hypot(X_ * .9, (Y_ + .12) * 1.5) - .52) / .07) ** 2) * (Y_ < .18); c = mix(C(.74, .56, .34), C(.16, .07, .03), np.clip(gill, 0, 1).astype("f4") * .85); capx = (Y_ > -.25) * ss(.80, .95, r_ * np.ones_like(X_)); c = mix(c, C(.24, .10, .035), (capx * .9).astype("f4")); br = np.clip(.55 + .5 * np.sin(X_ * 5 + seed) * np.sin(Y_ * 7 + 2 * seed) + .5 * (r_ > .7), 0, 1); c = mix(c, C(.42, .20, .06), (np.float32(BAKE) * .78 * br).astype("f4")); c = mix(c, C(.10, .04, .015), (np.float32(BAKE) * .7 * ss(.86, 1, r_ * np.ones_like(X_)) * br).astype("f4")); I = np.arange(nr * m).reshape(nr, m); A = np.roll(I, -1, 1); F = np.stack([I[:-1], I[1:], A[1:], A[:-1]], -1).reshape(-1, 4)
    ob = mesh(S, "sh", np.column_stack([X_.ravel(), Y_.ravel(), z.ravel()]), F, fungus, np.clip(c.reshape(-1, 3), 0, 1)); md = ob.modifiers.new("s", "SOLIDIFY"); md.thickness = .16; put(ob, x, y, H(x, y) + s * .12, yaw, (q.uniform(-.2, .2), q.uniform(-.2, .2)), s)
fungus = attr(mat("mushroom", .3, (.05, .03, .02), Roughness=.55), False)
def mozz(x, y, yaw, s, seed):   # a torn piece of fresh mozzarella
    n = 90; q = np.random.default_rng(seed); u = np.linspace(0, np.pi, n)[:, None]; v = np.linspace(0, 2 * np.pi, n)[None]; D = np.stack([np.sin(u) * np.cos(v), np.sin(u) * np.sin(v), np.cos(u) * np.ones_like(v)], -1); d = 1 + sum(.20 / f * np.sin(D @ (q.normal(0, 1, 3) * f) + q.uniform(0, 6)) for f in (1.2, 1.6, 2.2, 2.6, 3.4, 4.5, 6)); P = np.stack([d * np.sin(u) * np.cos(v), d * np.sin(u) * np.sin(v) * .8, d * np.cos(u) * .55], -1); put(mesh(S, "mz", P.reshape(-1, 3), grid(n, n), milk), x, y, H(x, y) + s * .4, yaw, (q.uniform(-.4, .4), q.uniform(-.4, .4)), s)
def strip(P, n, m, F2=True): I = np.arange(n * m).reshape(n, m); return np.stack([I[:-1, :-1], I[:-1, 1:], I[1:, 1:], I[1:, :-1]], -1).reshape(-1, 4) if F2 else None
juicy = attr(mat("juicy", .28, (.06, .03, .03), Roughness=.24, Coat_Weight=.4, Coat_Roughness=.12), False); waxy = attr(mat("waxy", .35, (.05, .04, .025), Roughness=.42), False)
def loop(rad, w, hh, arc, seed, wob):   # a cut ring: around it n, across it m
    q = np.random.default_rng(seed); n, m = 150, 28; t = np.linspace(0, 2 * np.pi * arc, n)[:, None]; k = np.linspace(0, 2 * np.pi, m)[None]; end = np.sqrt(np.clip(np.minimum(t, t[-1] - t) / .06, 0, 1)) if arc < 1 else 1; sx = np.sign(np.cos(k)) * np.abs(np.cos(k)) ** .6 * w * end; sz_ = np.sign(np.sin(k)) * np.abs(np.sin(k)) ** .6 * hh * end; rr_ = rad * (1 + wob * np.sin(2 * t + q.uniform(0, 6)) + wob * .5 * np.sin(3 * t + q.uniform(0, 6))) + sx
    return np.stack([rr_ * np.cos(t), rr_ * np.sin(t), sz_ + wob * .5 * rad * np.sin(2 * t + q.uniform(0, 6)) * np.ones_like(k)], -1), k * np.ones_like(t), n, m
def onion(x, y, yaw, s, seed):
    q = np.random.default_rng(seed); P, k, n, m = loop(1, .095, .15, q.uniform(.62, .97), seed, .10); out = ss(-.75, .30, np.cos(k)); c = mix(C(.78, .46, .52), C(.20, .010, .085), out.astype("f4")); c = mix(c, C(.42, .16, .10), np.float32(BAKE * .5) * np.ones_like(k, "f4")); c = mix(c, C(.10, .025, .02), (BAKE * .6 * ss(.55, 1, np.sin(k) * .6 + .5 * np.sin(np.linspace(0, 9, n)[:, None] + seed))).astype("f4")); put(mesh(S, "on", P.reshape(-1, 3), strip(0, n, m), juicy, np.clip(c.reshape(-1, 3), 0, 1)), x, y, H(x, y) + s * .16, yaw, (q.uniform(-.1, .1), q.uniform(-.1, .1)), s)
def chili(x, y, yaw, s, seed):
    q = np.random.default_rng(seed); P, k, n, m = loop(.86, .14, .22, 1, seed, .05); c = mix(C(.62, .085, .02), C(.50, .010, .004), ss(-.2, .5, np.cos(k)).astype("f4")); c = c * np.float32(1 - .35 * BAKE); c = mix(c, C(.06, .006, .004), (BAKE * .7 * ss(.1, 1, np.sin(k))).astype("f4")); put(mesh(S, "ch", P.reshape(-1, 3), strip(0, n, m), juicy, np.clip(c.reshape(-1, 3), 0, 1)), x, y, H(x, y) + s * .24, yaw, (q.uniform(-.25, .25), q.uniform(-.25, .25)), s)
    for _ in range(int(q.integers(1, 4))): a = q.uniform(0, 6.283); bpy.ops.mesh.primitive_uv_sphere_add(segments=20, ring_count=12, radius=1); e = bpy.context.object; e.name = "chs"; e.data.materials.append(seedm); e.scale = (s * .20, s * .16, s * .07); e.location = (x + math.cos(a) * s * .52, y + math.sin(a) * s * .52, H(x, y) + s * .22); e.rotation_euler = (0, .2, a); bpy.ops.object.shade_smooth()
seedm = mat("seed", .3, (.05, .04, .02), Base_Color=(.80, .60, .28, 1), Roughness=.4)
def slab(name, outline, s, x, y, z, yaw, tilt, cfun, bend, thick, m_, nr=40):   # a thin slice with any outline: outline(t) -> radius
    t = np.linspace(0, 2 * np.pi, 160, endpoint=False)[None]; r_ = np.linspace(1e-4, 1, nr)[:, None]; o_ = outline(t); X_, Y_ = r_ * o_[0], r_ * o_[1]; Z = bend(X_, Y_); I = np.arange(nr * 160).reshape(nr, 160); A = np.roll(I, -1, 1); F = np.stack([I[:-1], I[1:], A[1:], A[:-1]], -1).reshape(-1, 4); ob = mesh(S, name, np.column_stack([X_.ravel(), Y_.ravel(), Z.ravel()]), F, m_, np.clip(cfun(r_ * np.ones_like(t), X_, Y_).reshape(-1, 3), 0, 1)); md = ob.modifiers.new("s", "SOLIDIFY"); md.thickness = thick; put(ob, x, y, z, yaw, tilt, s)
def garlic(x, y, yaw, s, seed):
    q = np.random.default_rng(seed); g = q.uniform(.8, 1.1); f = lambda r_, X_, Y_: mix(mix(C(.80, .62, .30), C(.66, .45, .16), (np.exp(-((X_) / .10) ** 2) * ss(.7, .3, r_)).astype("f4") * .7), C(.46, .19, .04), (np.float32(BAKE) * ss(.25, .95, r_)).astype("f4") * .85); slab("ga", lambda t: (np.cos(t) * .62 * g * (1 - .32 * np.sin(t)), np.sin(t) * 1.0), s, x, y, H(x, y) + s * .16, yaw, (q.uniform(-.2, .2), q.uniform(-.2, .2)), f, lambda X_, Y_: .06 * X_ * X_ * q.uniform(-1, 1), .13, waxy)
def parmesan(x, y, yaw, s, seed):
    q = np.random.default_rng(seed); a, b, c1, c2 = q.uniform(.38, .6), q.uniform(.5, 1.1), q.uniform(0, 6), q.uniform(0, 6); f = lambda r_, X_, Y_: mix(C(.76, .52, .19), C(.83, .61, .27), np.clip(.5 + .3 * np.sin(X_ * 7 + c1) + .25 * np.sin(Y_ * 31 + 3 * np.sin(X_ * 5)), 0, 1).astype("f4")); slab("pa", lambda t: (np.cos(t) * (1 + .10 * np.sin(5 * t + c1) + .05 * np.sin(11 * t + c2)), np.sin(t) * a * (1 + .14 * np.sin(4 * t + c2) + .06 * np.sin(13 * t))), s, x, y, H(x, y) + s * .10, yaw, (q.uniform(-.15, .15), q.uniform(-.15, .15)), f, lambda X_, Y_: b * .42 * X_ * X_ + .05 * np.sin(6 * X_ + c1), .035, waxy)
def rocket(x, y, yaw, s, seed):   # rocket: a long leaf with lobes
    q = np.random.default_rng(seed); nu, nv = 150, 41; u = np.linspace(0, 1, nu)[:, None]; v = np.linspace(-1, 1, nv)[None]; ph = q.uniform(0, 1); lob = np.abs(np.sin(np.pi * (u * 4.6 + ph))) ** 1.4; w = np.where(u < .30, .018 + 0 * u, 0) + ss(.24, .40, u) * (.045 + .19 * lob * ss(1.02, .55, u) + .15 * np.exp(-((u - .84) / .13) ** 2)) * np.sqrt(np.clip((1 - u) / .10, 0, 1)); bend = q.uniform(-.5, .5); ly = v * w; b = np.abs(v); z = .5 * w * b ** 2 + .05 * np.sin(8 * u + 5 * v * w + ph * 6) - .16 * (u - .5) ** 2 - .008 * np.exp(-(b * w / .012) ** 2); lx = u - .5; yy = ly + bend * .35 * (u - .5) ** 2; c = mix(C(.050, .150, .014), C(.095, .235, .028), np.clip(.5 + .5 * np.sin(40 * u + 9 * b), 0, 1).astype("f4") * .6); c = mix(c, C(.38, .50, .20), (np.exp(-(b * w / .011) ** 2) * ss(.95, .2, u)).astype("f4") * .85)
    ob = mesh(S, "ro", np.column_stack([(lx * np.ones_like(v)).ravel(), yy.ravel(), z.ravel()]), grid(nu, nv), green, np.clip(c.reshape(-1, 3), 0, 1)); md = ob.modifiers.new("s", "SOLIDIFY"); md.thickness = .006; put(ob, x, y, H(x, y) + .07 * s + .02, yaw, (q.uniform(-.25, .25), q.uniform(-.12, .12)), s)
def burrata(x, y, yaw, s, seed):   # a ball that sat down, gathered into a knot
    n, m = 220, 300; u = (np.linspace(0, 1, n)[:, None] ** 1.5) * np.pi; v = np.linspace(0, 2 * np.pi, m)[None]; q = np.random.default_rng(seed); ph = q.uniform(0, 6, 4); fold = sum(np.cos(k * v + p + 1.4 * np.sin(u * 1.2)) * a for k, p, a in ((9, ph[0], .5), (14, ph[1], .35), (5, ph[2], .5))); near = np.exp(-(u / .75) ** 2); d = 1 + near * .085 * fold + .02 * np.sin(2 * v + ph[3]) * np.sin(u) + .012 * np.cos(3 * v) * np.sin(u); rad = np.sin(u) * d; z = np.cos(u) * .62 - .10 * np.exp(-(u / .34) ** 2) + .34 * np.exp(-(u / .15) ** 2) * (1 + .12 * fold); rad = rad * (1 - .45 * np.exp(-((u - .22) / .09) ** 2)); c = mix(C(.86, .74, .52), C(.62, .44, .20), (near * np.clip(-fold * 1.1, 0, 1)).astype("f4") * .7); put(mesh(S, "bu", np.stack([rad * np.cos(v), rad * np.sin(v), z], -1).reshape(-1, 3), grid(n, m), curd, np.clip(c.reshape(-1, 3), 0, 1)), x, y, H(x, y) + s * .55, yaw, (0, 0), s)
curd = attr(mat("curd", .45, (.06, .045, .03), Roughness=.26, Coat_Weight=.35, Coat_Roughness=.12), False)
def melted(x, y, yaw, s, seed):   # the same piece of mozzarella after the oven
    q = np.random.default_rng(seed); nr, na = 90, 240; r_ = np.linspace(1e-4, 1, nr)[:, None]; a = np.linspace(0, 2 * np.pi, na, endpoint=False)[None]; out = 1 + sum(q.uniform(-.42, .42) / k ** 1.35 * np.sin(k * a + q.uniform(0, 6)) for k in range(2, 9)); X_, Y_ = r_ * out * np.cos(a), r_ * out * np.sin(a); f = lambda k, sd: samp(field(k, sd), X_ * .55 + (seed % 5) * .2 - .4, Y_ * .55 + (seed % 3) * .3 - .3); b1, b2, b3 = f(.10, 81), f(.035, 82), f(.17, 83); z = .30 * np.sqrt(np.clip(1 - r_ ** 3.2, 0, 1)) * (1 + .20 * b3 + .02 * b1) + .02 * b3; z[-1] = -.05
    c = mix(C(.80, .62, .32), C(.88, .74, .48), np.clip(.5 + b3, 0, 1).astype("f4")); c = mix(c, C(.84, .45, .17), (ss(.80, 1, r_) * np.ones_like(a)).astype("f4") * .7); br = ss(.25, 1.0, b3 * .75 + b1 * .35 + .12) * BAKE; c = mix(c, C(.62, .27, .055), br.astype("f4") * .7); c = mix(c, C(.18, .06, .02), (ss(.85, 1.25, br + .25 * b1)).astype("f4") * .6); I = np.arange(nr * na).reshape(nr, na); A = np.roll(I, -1, 1); put(mesh(S, "mt", np.column_stack([X_.ravel(), Y_.ravel(), z.ravel()]), np.stack([I[:-1], I[1:], A[1:], A[:-1]], -1).reshape(-1, 4), curd, np.clip(c.reshape(-1, 3), 0, 1)), x, y, H(x, y), yaw, (0, 0), s * 1.42)
milk = mat("mozzarella", .5, (.06, .045, .03), Base_Color=(.86, .74, .52, 1), Roughness=.36, Coat_Weight=.3, Coat_Roughness=.1)
# ---- the special pizzas: what the classic ones do not need
def eggplant(x, y, yaw, s, seed):   # a fried round slice, soft in the middle, dark skin
    q = np.random.default_rng(seed); p = q.uniform(0, 6, 8); k = q.uniform(.86, 1.0)
    def f(r_, X_, Y_):
        n1 = .5 + .25 * np.sin(5 * X_ + p[0] + 2 * np.sin(3 * Y_ + p[1])) + .25 * np.sin(6 * Y_ + p[2] + 2 * np.sin(4 * X_ + p[3])); n2 = .5 + .5 * np.sin(23 * X_ + 3 * np.sin(9 * Y_ + p[4])) * np.sin(21 * Y_ + 3 * np.sin(8 * X_ + p[5])); c = mix(C(.50, .245, .060), C(.215, .070, .014), np.clip(n1 * .8 + .55 * ss(.5, .95, r_) + .25 * BAKE, 0, 1).astype("f4")); a = np.arctan2(Y_, X_); sd = ss(.72, .95, np.abs(np.sin(8 * a + p[6] + 1.5 * np.sin(6 * r_)))) * np.exp(-((r_ - .56) / .16) ** 2) * ss(.45, .7, n2); c = mix(c, C(.16, .055, .015), sd.astype("f4") * .85); c = mix(c, C(.10, .035, .012), (ss(.72, 1, n1 * n2 + .35 * r_) * .6).astype("f4")); return mix(c, C(.020, .007, .014), ss(.93, .965, r_).astype("f4"))
    slab("ga", lambda t: (np.cos(t) * k * (1 + .03 * np.sin(3 * t + p[7])), np.sin(t) * (1 + .03 * np.sin(2 * t + p[1]))), s, x, y, H(x, y) + s * .27, yaw, (q.uniform(-.07, .07), q.uniform(-.07, .07)), f, lambda X_, Y_: .07 * np.sin(2.6 * X_ + p[0]) * np.sin(2.2 * Y_ + p[2]) + .018 * np.sin(13 * X_ + p[3]) * np.sin(12 * Y_ + p[4]) - .05 * np.hypot(X_, Y_) ** 8, .13, oily, 70)
def egg(x, y, yaw, s, seed):   # a slice of a hard-boiled egg, the yolk still a little soft
    q = np.random.default_rng(seed); p = q.uniform(0, 6, 4); yr = q.uniform(.50, .58); ox = q.uniform(-.05, .05)
    def f(r_, X_, Y_): d = np.hypot(X_ - ox, Y_ + .08) / yr; yk = mix(C(.86, .24, .006), C(.90, .42, .035), ss(.45, 1.0, d + .06 * np.sin(9 * X_ + p[0])).astype("f4")); return mix(mix(C(.88, .84, .74), C(.80, .74, .60), ss(.9, 1, r_).astype("f4") * .6), yk, ss(1.03, .97, d).astype("f4"))
    slab("ga", lambda t: (np.cos(t) * .80 * (1 - .10 * np.sin(t)), np.sin(t)), s, x, y, H(x, y) + s * .20, yaw, (q.uniform(-.16, .16), q.uniform(-.16, .16)), f, lambda X_, Y_: .07 * np.sqrt(np.clip(1 - (np.hypot(X_ - ox, Y_ + .08) / yr) ** 2, 0, 1)) - .09 * (np.hypot(X_ / .8, Y_)) ** 10, .22, satin, 90)
def parsley(x, y, yaw, s, seed):   # a flat leaf in three parts with teeth
    q = np.random.default_rng(seed); p = q.uniform(0, 6, 3)
    def o_(t): r = .30 + .70 * np.abs(np.cos(1.5 * (t - np.pi / 2))) ** .75 * (1 + .0 * t); r = r * (1 + .10 * np.sign(np.sin(21 * t + p[0])) * np.abs(np.sin(21 * t + p[0])) ** .6); return np.cos(t) * r, np.sin(t) * r
    slab("ro", o_, s, x, y, H(x, y) + .035, yaw, (q.uniform(-.3, .3), q.uniform(-.3, .3)), lambda r_, X_, Y_: mix(C(.040, .135, .012), C(.085, .215, .024), np.clip(.5 + .5 * np.sin(9 * X_ + p[1]) * np.sin(8 * Y_), 0, 1).astype("f4")), lambda X_, Y_: .22 * np.sin(2.4 * X_ + p[1]) * np.cos(2.1 * Y_ + p[2]) + .03 * np.sin(11 * np.arctan2(Y_, X_)) * np.hypot(X_, Y_), .05, green, 40)
def disc_(hue1, hue2, edge, burnt, th):   # potato and sweet potato: thin rounds, crisp at the rim after the oven
    def fn(x, y, yaw, s, seed):
        q = np.random.default_rng(seed); p = q.uniform(0, 6, 7); k = q.uniform(.78, .98)
        def f(r_, X_, Y_): n1 = .5 + .28 * np.sin(6 * X_ + p[0] + 2 * np.sin(4 * Y_ + p[1])) + .22 * np.sin(8 * Y_ + p[2] + 2 * np.sin(5 * X_)); c = mix(hue1, hue2, np.clip(n1, 0, 1).astype("f4")); c = mix(c, hue2 * .8, (np.exp(-((r_ - .84) / .03) ** 2) * .5).astype("f4")); c = mix(c, burnt, (BAKE * np.clip(ss(.66, 1.0, r_ + .22 * (n1 - .5)) * .95 + .5 * ss(.72, .95, n1), 0, 1)).astype("f4")); c = mix(c, C(.07, .025, .010), (BAKE * .75 * ss(.93, 1.05, r_ + .18 * (n1 - .5))).astype("f4")); return mix(c, edge, ss(.95, .98, r_).astype("f4") * (1 - .6 * BAKE))
        slab("ga", lambda t: (np.cos(t) * k * (1 + .04 * np.sin(2 * t + p[3])), np.sin(t) * (1 + .04 * np.sin(3 * t + p[4]))), s, x, y, H(x, y) + s * .27, yaw, (q.uniform(-.09, .09), q.uniform(-.09, .09)), f, lambda X_, Y_: (.05 + .09 * BAKE) * np.sin(2.3 * X_ + p[5]) * np.sin(2.5 * Y_ + p[6]) + .05 * BAKE * np.hypot(X_, Y_) ** 4, th, oily, 60)
    return fn
oily = attr(mat("oily", .22, (.05, .03, .015), Roughness=.40, Coat_Weight=.45, Coat_Roughness=.16), False); satin = attr(mat("satin", .4, (.05, .04, .03), Roughness=.34, Coat_Weight=.3, Coat_Roughness=.15), False)
potato = disc_(C(.80, .62, .28), C(.86, .71, .40), C(.42, .25, .10), C(.56, .24, .050), .10); sweet = disc_(C(.80, .235, .018), C(.88, .33, .040), C(.28, .07, .03), C(.42, .090, .012), .15)
def scallion(x, y, yaw, s, seed):   # a cut ring of green onion, one inside the other
    q = np.random.default_rng(seed); g = q.uniform(0, 1)
    for rad, wob in ((1, .07), (.52, .10)): P, k, n, m = loop(rad, .13, .42, 1, seed + int(rad * 10), wob); c = mix(mix(C(.10, .27, .018), C(.34, .48, .11), np.float32(g) * np.ones_like(k, "f4")), C(.56, .66, .26), ss(.2, -.6, np.cos(k)).astype("f4") * .8); put(mesh(S, "on", P.reshape(-1, 3), strip(0, n, m), juicy, np.clip(c.reshape(-1, 3), 0, 1)), x, y, H(x, y) + s * .44, yaw, (q.uniform(-.5, .5), q.uniform(-.5, .5)), s)
def lump(x, y, z, r, seed, m_, cf, flat=.75, rough_=.20, nn=70):   # a crumb: a ball that broke
    q = np.random.default_rng(seed); u = np.linspace(0, np.pi, nn)[:, None]; v = np.linspace(0, 2 * np.pi, nn)[None]; D = np.stack([np.sin(u) * np.cos(v), np.sin(u) * np.sin(v), np.cos(u) * np.ones_like(v)], -1); w = [(D @ (q.normal(0, 1, 3) * f) + q.uniform(0, 6), f) for f in (1.2, 1.7, 2.4, 3.5, 5, 8, 12, 17)]; d = 1 + sum(rough_ * 1.1 / f ** .8 * np.sin(a) for a, f in w); P = D * d[..., None] * [1, .85, flat]; put(mesh(S, "mz", P.reshape(-1, 3), grid(nn, nn), m_, np.clip(cf(D, d, [a for a, _ in w]).reshape(-1, 3), 0, 1)), x, y, z, q.uniform(0, 6), (q.uniform(-.4, .4), q.uniform(-.4, .4)), r)
def goat(x, y, yaw, s, seed):
    q = np.random.default_rng(seed)
    for i in range(4): a = q.uniform(0, 6.28); r = s * q.uniform(.35, .62); lump(x + s * .62 * math.cos(a) * (i > 0), y + s * .62 * math.sin(a) * (i > 0), H(x, y) + r * .55, r, seed * 9 + i, satin, lambda D, d, w: mix(C(.88, .84, .74), C(.78, .70, .54), np.clip((1.02 - d) * 4, 0, 1).astype("f4") * .6), .8, .24)
def gorgonzola(x, y, yaw, s, seed):
    f = lambda D, d, w: mix(mix(C(.84, .74, .50), C(.80, .55, .22), np.float32(BAKE * .55) * np.clip(.5 + .5 * np.sin(w[2]), 0, 1).astype("f4")), mix(C(.035, .095, .115), C(.06, .10, .06), np.float32(BAKE) * np.ones_like(d, "f4")), ss(.25, .8, np.sin(w[3] * 1.3 + 1.5 * np.sin(w[1]))).astype("f4") * .88); q = np.random.default_rng(seed)
    for i in range(3 if not BAKE else 2): a = q.uniform(0, 6.28); r = s * q.uniform(.55, .85) * (1 + .25 * BAKE); lump(x + s * .6 * math.cos(a) * (i > 0), y + s * .6 * math.sin(a) * (i > 0), H(x, y) + r * (.5 - .32 * BAKE), r, seed * 9 + i, satin if not BAKE else curd, f, .75 - .42 * BAKE, .22 - .08 * BAKE)
def walnut(x, y, yaw, s, seed):   # half a walnut: two lobes, folded like a brain
    q = np.random.default_rng(seed); n = 150; u = np.linspace(0, np.pi, n)[:, None]; v = np.linspace(0, 2 * np.pi, n)[None]; D = np.stack([np.sin(u) * np.cos(v), np.sin(u) * np.sin(v), np.cos(u) * np.ones_like(v)], -1); p = q.uniform(0, 6, 8); X_, Y_ = D[..., 0], D[..., 1]; fold = np.abs(np.sin(6 * X_ + p[0] + 2.2 * np.sin(4 * Y_ + p[1]) + 1.2 * np.sin(7 * X_ + p[2]))) * .6 + .4 * np.abs(np.sin(7 * Y_ + p[3] + 2.0 * np.sin(5 * X_ + p[4]))); gap = np.exp(-(X_ / .13) ** 2); d = .84 + .20 * fold ** .7 - .30 * gap; P = D * d[..., None] * [1.0, 1.10, .62]; c = mix(C(.20, .080, .022), C(.60, .36, .15), np.clip(fold ** 1.1 - gap * .7, 0, 1).astype("f4")); put(mesh(S, "mz", P.reshape(-1, 3), grid(n, n), waxy, c.reshape(-1, 3)), x, y, H(x, y) + s * .45, yaw, (q.uniform(-.35, .35), q.uniform(-.35, .35)), s)
def pistachio(x, y, yaw, s, seed):
    q = np.random.default_rng(seed)
    for i in range(6): a = q.uniform(0, 6.28); e = s * 2.1 * math.sqrt(q.random()); r = s * q.uniform(.45, 1.0); sk = q.random() < .3; lump(x + e * math.cos(a), y + e * math.sin(a), H(x, y) + r * .6, r, seed * 9 + i, waxy, lambda D, d, w: mix(mix(C(.30, .40, .055), C(.46, .50, .13), np.clip(.5 + .5 * np.sin(w[3]), 0, 1).astype("f4")), C(.17, .065, .060), (ss(.1, .5, np.sin(w[0])) * sk).astype("f4") * .85), .7, .32, 44)
def rosemary(x, y, yaw, s, seed):
    q = np.random.default_rng(seed); cv, sv = math.cos(yaw), math.sin(yaw); bend = q.uniform(-.35, .35); V, F_, K_ = [], [], []; nb = 0; nu, nv = 14, 8; I = np.arange(nu * nv).reshape(nu, nv); J_ = np.roll(I, -1, 1); qd = np.stack([I[:-1], J_[:-1], J_[1:], I[1:]], -1).reshape(-1, 4)
    def spike(a, b, w, col):
        nonlocal nb
        a, b = np.array(a), np.array(b); t = np.linspace(0, 1, nu)[:, None]; d = b - a; d1 = d / np.linalg.norm(d); e1 = np.cross(d1, [0, 0, 1.]); e1 /= np.linalg.norm(e1) + 1e-9; e2 = np.cross(d1, e1); r = w * np.sqrt(np.clip(np.sin(np.pi * np.clip(t * .97 + .015, 0, 1)), 0, 1)); k = np.linspace(0, 2 * np.pi, nv, endpoint=False)[None]; arc = .10 * np.linalg.norm(d) * np.sin(np.pi * t); P = a + d * t[..., None] + (r * np.cos(k))[..., None] * e1 + (r * .6 * np.sin(k) + arc)[..., None] * e2 * -1; V.append(P.reshape(-1, 3)); F_.append(qd + nb); K_.append(np.tile(col, (nu * nv, 1))); nb += nu * nv
    at = lambda t: (t - .5, bend * (t - .5) ** 2, .10 + .05 * math.sin(3 * t)); [spike(at(i / 7), at((i + 1.25) / 7), .016, C(.20, .13, .05)) for i in range(7)]
    for i in range(40): t = .06 + .92 * i / 40; sd = 1 if i % 2 else -1; L_ = .24 * (1 - .45 * t) * q.uniform(.8, 1.1); a = at(t); an = sd * q.uniform(.55, 1.0); spike(a, (a[0] + L_ * math.cos(an), a[1] + L_ * math.sin(an), a[2] + q.uniform(-.05, .10)), .018, mix(C(.045, .095, .022), C(.115, .165, .060), np.float32(q.random())))
    put(mesh(S, "ro", np.concatenate(V), np.concatenate(F_), green, np.clip(np.concatenate(K_), 0, 1)), x, y, H(x, y), yaw, (0, 0), s)
LIQ = dict(tahini=mat("tahini", .25, (.05, .035, .02), Base_Color=(.72, .55, .34, 1), Roughness=.34, Coat_Weight=.5, Coat_Roughness=.12), amba=mat("amba", .2, (.06, .03, .005), Base_Color=(.66, .25, .012, 1), Roughness=.25, Coat_Weight=.7, Coat_Roughness=.08), silan=mat("silan", 0, Base_Color=(.050, .013, .003, 1), Roughness=.10, Coat_Weight=1., Coat_Roughness=.03), honey=mat("honey", .15, (.10, .05, .01), Base_Color=(.72, .27, .018, 1), Roughness=.08, Coat_Weight=1., Coat_Roughness=.03))
def drizzle(kind):   # a thread poured back and forth over the whole pizza; variant 1 only over one half
    wd = dict(tahini=.034, amba=.022, silan=.021, honey=.020)[kind]; lp = dict(tahini=.15, amba=.20, silan=.24, honey=.13)[kind]; ph = dict(tahini=.3, amba=2.1, silan=4.0, honey=5.2)[kind]; turn = dict(tahini=.35, amba=1.25, silan=-.55, honey=.9)[kind]
    def fn(x, y, yaw, s, seed):
        half = seed == 4; q = np.random.default_rng(len(kind) * 7); nl = dict(tahini=9, amba=7, silan=8, honey=10)[kind]; t = np.linspace(0, nl, 5200); zig = np.sin(np.pi * t); lane = (t / nl - .5) * 2.05 + .055 * np.sin(2 * np.pi * t + .6); reach = np.sqrt(np.clip(1.16 ** 2 - lane ** 2, .05, 9)); a = zig * reach * (.90 + .14 * np.sin(1.7 * t + ph)) + .045 * np.sin(5.1 * t + ph) + .02 * np.sin(11.3 * t); b_ = lane + lp * np.cos(np.pi * t) + .06 * np.sin(2.3 * t + ph) + .022 * np.sin(8.7 * t + ph) + .012 * np.sin(19 * t); px_ = a * math.cos(turn) - b_ * math.sin(turn); py_ = a * math.sin(turn) + b_ * math.cos(turn); w_ = wd * (.62 + .50 * np.sin(1.9 * t + ph) ** 2 + .40 * np.abs(zig) ** 6 + .16 * np.sin(13 * t) + .10 * np.sin(31 * t + ph)); n = 1500; g = np.linspace(-1.3, 1.3, n); Z = np.zeros((n, n), "f4"); R_ = int(.11 / (2.6 / n)) + 1
        for i in range(0, len(t), 2):
            if half and px_[i] < .12: continue
            ci, cj = int((px_[i] + 1.3) / 2.6 * (n - 1)), int((py_[i] + 1.3) / 2.6 * (n - 1)); sl = (slice(max(0, cj - R_), cj + R_ + 1), slice(max(0, ci - R_), ci + R_ + 1)); d2 = (g[sl[1]][None] - px_[i]) ** 2 + (g[sl[0]][:, None] - py_[i]) ** 2; Z[sl] = np.maximum(Z[sl], np.sqrt(np.clip(w_[i] ** 2 - d2, 0, None)))
        for _ in range(16):
            a_ = q.uniform(0, 6.28); r0 = 1.1 * math.sqrt(q.random()); dx, dy = r0 * math.cos(a_), r0 * math.sin(a_)
            if half and dx < .15: continue
            Z = np.maximum(Z, np.sqrt(np.clip((wd * q.uniform(.4, 1.0)) ** 2 - (g[None] - dx) ** 2 - (g[:, None] - dy) ** 2, 0, None)))
        from scipy.ndimage import gaussian_filter as G_; Z = G_(Z, 2.6); ids = np.arange(n * n).reshape(n, n); ok = Z > .004; fk = ok[:-1, :-1] | ok[1:, :-1] | ok[:-1, 1:] | ok[1:, 1:]; F = np.stack([ids[:-1, :-1], ids[:-1, 1:], ids[1:, 1:], ids[1:, :-1]], -1)[fk]; us, inv = np.unique(F, return_inverse=True); gx_, gy_ = np.meshgrid(g, g); ob = mesh(S, "liq", np.column_stack([gx_.ravel()[us], gy_.ravel()[us], Z.ravel()[us] * .62]), inv.reshape(-1, 4), LIQ[kind]); ob.location = (0, 0, .03)
    return fn
NEW = dict(eggplant=(eggplant, .33), egg=(egg, .25), parsley=(parsley, .13), potato=(potato, .25), sweet=(sweet, .24), scallion=(scallion, .055), goat=(goat, .11), gorgonzola=(gorgonzola, .12), walnut=(walnut, .135), pistachio=(pistachio, .040), rosemary=(rosemary, .46), **{k: (drizzle(k), 1.) for k in LIQ})
MAKE = dict(basil=(leaf, .52), tomato=(tomato, .13), olive=(olive, .085), mushroom=(shroom, .19), cheese=(mozz, .17), onion=(onion, .20), chili=(chili, .075), garlic=(garlic, .085), parmesan=(parmesan, .17), rocket=(rocket, .62), burrata=(burrata, .40))
WIN = dict(basil=.92, tomato=.50, olive=.36, mushroom=.62, cheese=.86, onion=.72, chili=.34, garlic=.34, parmesan=.62, rocket=.98, burrata=1.36)   # how much of the table a single picture shows, in units
MAKE.update(NEW); WIN.update(eggplant=1.06, egg=.86, parsley=.50, potato=.86, sweet=.84, scallion=.26, goat=.50, gorgonzola=.56, walnut=.52, pistachio=.38, rosemary=.74, tahini=3., amba=3., silan=3., honey=3.); OVEN = ("eggplant", "potato", "sweet", "gorgonzola")
if MODE:
    o.hide_render = True; kind, how = MODE.split(":"); fn, sz = MAKE[kind]
    if how == "spr":   # single pictures with their shadow: raw and, for what goes in the oven, baked
        def lights(): light(S, (-4.6, 3.8, 3.6), (0, 0, 0), 2.2, 520, (1, .94, .85)); light(S, (4.5, 2.5, 5), (0, 0, 0), 4, 120, (.92, .96, 1)); light(S, (1, -5, 3.0), (0, 0, 0), 3, 90, (1, .95, .9))
        h[:] = 0; cam.data.ortho_scale = WIN[kind]; S.render.resolution_x = S.render.resolution_y = round(WIN[kind] * PX); lights(); bpy.ops.mesh.primitive_plane_add(size=12); bpy.context.object.location.z = -.004; bpy.context.object.is_shadow_catcher = True; keep_ = set(S.collection.objects); after = kind in ("basil", "rocket", "burrata", "parmesan") or kind in NEW and kind not in OVEN
        for v_ in range(1 if kind == "burrata" else 2 if kind in LIQ else int(os.environ.get("VARS", 5))):
            for bk in ((0,) if after else (0, 1)):
                BAKE = float(bk); q = np.random.default_rng(v_ * 7 + 3); sz_ = sz * q.uniform(.9, 1.1); (melted if kind == "cheese" and bk else fn)(0, 0, v_ * 1.3, sz_, v_ + 3); S.render.filepath = os.path.abspath(f"{OUT}/{kind}_{v_}{'ab'[bk]}.png"); bpy.ops.render.render(write_still=True); [bpy.data.objects.remove(o_) for o_ in list(S.collection.objects) if o_ not in keep_]
        print("DONE", kind); sys.exit()
    if how == "one": h[:] = .6; fn(0, 0, .6, sz, int(3)); cam.data.ortho_scale = sz * 3
    else:   # a bowl, seen from above, full
        RB = .60; stone = mat("bowl", Base_Color=(.80, .74, .64, 1), Roughness=.32, Coat_Weight=.5, Coat_Roughness=.1); pr = [(0, .0), (.30, .0), (.42, .05), (.56, .22), (RB, .38), (RB, .41), (RB - .035, .41), (RB - .07, .36), (.46, .16), (.34, .09), (0, .08)]; m = 160; a = np.linspace(0, 2 * np.pi, m, endpoint=False); P = np.array([[(r_ * math.cos(b), r_ * math.sin(b), z) for b in a] for r_, z in pr]); I = np.arange(len(pr) * m).reshape(len(pr), m); A = np.roll(I, -1, 1); bo = mesh(S, "bowl", P.reshape(-1, 3), np.stack([I[:-1], A[:-1], A[1:], I[1:]], -1).reshape(-1, 4), stone); bo.modifiers.new("s", "SUBSURF").render_levels = 2; cam.data.ortho_scale = 1.6
        q = np.random.default_rng(4); step = sz * dict(basil=.55, rocket=.42, onion=.75, burrata=1.0, eggplant=.55, egg=.75, potato=.6, sweet=.62, parsley=.7, rosemary=.28, goat=1.1, gorgonzola=1.05, pistachio=2.2).get(kind, .95); lev = 0
        if kind == 'burrata': h[:] = .10; fn(0, 0, .6, .40, 7)
        if kind in LIQ: nn_ = 260; uu, vv = np.meshgrid(np.linspace(-.55, .55, nn_), np.linspace(-.55, .55, nn_)); rd = np.hypot(uu, vv); aa = np.arctan2(vv, uu); zz_ = .30 + .014 * np.sin(rd * 46 - aa) * np.exp(-(rd / .26) ** 2) + .035 * ss(.44, .54, rd); mesh(S, "liq", np.column_stack([uu.ravel(), vv.ravel(), zz_.ravel()]), grid(nn_, nn_)[np.hypot(uu, vv)[:-1, :-1].ravel() < .525], LIQ[kind])
        slabs = kind in ('eggplant', 'egg', 'potato', 'sweet'); sz = sz * (.80 if slabs else 1)   # wide slices lie inside the rim
        for zz, rad in (((.13, .40 - sz), (.19, .46 - sz), (.25, .49 - sz), (.30, .515 - sz), (.35, .53 - sz), (.395, .54 - sz)) if slabs else () if kind == 'burrata' or kind in LIQ else ((.12, .36), (.20, .42), (.28, .44), (.35, .38))):
            pts = []; h[:] = zz
            for _ in range(4000):
                p_ = q.uniform(-rad, rad, 2)
                if np.hypot(*p_) < rad and all(np.hypot(*(p_ - e)) > step * (.80 if slabs else 1.25) for e in pts): pts.append(p_)
            [fn(*p_, q.uniform(0, 6.283), sz * q.uniform(.9, 1.1), int(q.integers(1e6))) for p_ in pts]
        for ob in [o_ for o_ in S.collection.objects if o_.type == "MESH" and o_.name[:2] in ("le", "to", "ol", "sh", "mz", "on", "ch", "ga", "pa", "ro")]: ob.rotation_euler = (ob.rotation_euler[0] * 1.8, ob.rotation_euler[1] * 1.8, ob.rotation_euler[2])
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
