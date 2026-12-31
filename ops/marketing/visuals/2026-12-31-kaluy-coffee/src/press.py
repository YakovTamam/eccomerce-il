# python press.py scale spp part parts [f,f,..] : the portafilter. 1 unit = its radius, the mouth is at z = 0
# 0..23 ground coffee fills it, 24..83 the tamper presses (30 a second), 84..107 it locks into the machine, 108..123 coffee gathers under it (the last 8 repeat)
import sys, time; from stage import *; from bean import noise, ss
k, spp, a, n = float(sys.argv[1]), int(sys.argv[2]), int(sys.argv[3]), int(sys.argv[4]); test = len(sys.argv) > 5; fs = [int(v) for v in sys.argv[5].split(",")] if test else list(range(124))[a::n]
S, cam = start(spp, 1); S.cycles.max_bounces = 8; S.render.resolution_x, S.render.resolution_y = int(1040 * k), int(880 * k); out = HERE + ("/pt" if test else "/px"); os.makedirs(out, exist_ok=True)
cam.data.lens = 36 * 13 / 5.2; cam.data.shift_x, cam.data.shift_y = -1.3 / 5.2, .7 / 5.2
def look(e): e = math.radians(e); cam.location = (0, -13 * math.cos(e), 13 * math.sin(e)); cam.rotation_euler = (-Vector(cam.location)).to_track_quat("-Z", "Y").to_euler()
def room():   # what the steel reflects: a dark floor, a warm wall, two tall windows
    t = S.world.node_tree; N = t.nodes.new; g = N("ShaderNodeNewGeometry"); x = N("ShaderNodeSeparateXYZ"); t.links.new(g.outputs["Incoming"], x.inputs[0]); a = N("ShaderNodeMath"); a.operation = "ARCTAN2"; t.links.new(x.outputs[0], a.inputs[0]); t.links.new(x.outputs[1], a.inputs[1]); m = N("ShaderNodeMath"); m.operation = "MULTIPLY_ADD"; m.inputs[1].default_value = 1 / (2 * math.pi); m.inputs[2].default_value = .5; t.links.new(a.outputs[0], m.inputs[0]); r = N("ShaderNodeValToRGB"); e = r.color_ramp.elements; e[0].position = 0; e[0].color = (.30, .27, .25, 1); e[1].position = 1; e[1].color = (.30, .27, .25, 1)
    for p, c in ((.12, .10), (.22, .75), (.27, .72), (.31, .05), (.42, .03), (.50, .20), (.57, .04), (.70, .05), (.76, .55), (.80, .5), (.86, .08)): q = e.new(p); q.color = (c, c * .96, c * .91, 1)
    t.links.new(m.outputs[0], r.inputs[0]); b = t.nodes["Background"]; t.links.new(r.outputs[0], b.inputs[0]); b.inputs[1].default_value = .75
room()
light(S, (-5, -2.5, 4.5), (0, 0, 0), 1.6, 520, (1, .97, .93), 5); light(S, (5.2, -1, 2.6), (0, 0, 0), .9, 380, (1, .98, .95), 5); light(S, (0, 2, 7), (0, 0, 0), 4, 420, (1, .95, .88)); light(S, (0, -7, -1.5), (0, 0, 0), 5, 120, (1, .93, .85), 2); light(S, (-1.5, 6, 2), (-1, 0, 0), 5, 260, (1, .95, .9), 3)
def mat(name, **kw):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes["Principled BSDF"]
    for q, v in kw.items(): b.inputs[q.replace("_", " ")].default_value = v
    return m
def att(m): q = m.node_tree.nodes.new("ShaderNodeAttribute"); q.attribute_name = "col"; m.node_tree.links.new(q.outputs[0], m.node_tree.nodes["Principled BSDF"].inputs[0]); return m
def lathe(name, prof, m, N=160, col=None):
    P = np.array(prof, "f4"); t = np.linspace(0, 2 * np.pi, N, endpoint=False); V = np.stack([P[:, 0:1] * np.cos(t), P[:, 0:1] * np.sin(t), np.repeat(P[:, 1:2], N, 1)], -1).reshape(-1, 3); q = np.arange(len(P) * N).reshape(-1, N); b = np.roll(q, -1, 1); return mesh(S, name, V, np.stack([q[:-1], b[:-1], b[1:], q[1:]], -1).reshape(-1, 4), m, col)
def smooth(p, it=3):
    p = np.array(p, "f8")
    for _ in range(it): q = np.empty((2 * len(p) - 2, 2)); q[0::2] = p[:-1] * .75 + p[1:] * .25; q[1::2] = p[:-1] * .25 + p[1:] * .75; p = np.concatenate([p[:1], q, p[-1:]])
    return p
steel = mat("steel", Base_Color=(.78, .76, .73, 1), Metallic=1., Roughness=.2); brushed = mat("brushed", Base_Color=(.70, .68, .65, 1), Metallic=1., Roughness=.34); dark = mat("black", Base_Color=(.02, .018, .016, 1), Roughness=.35)
wood = att(mat("wood", Roughness=.36, Coat_Weight=.35, Coat_Roughness=.2))
def grain(V, ax):   # walnut: long streaks along the handle
    q = np.asarray(V, "f8").copy(); q[:, ax] *= .16; w = noise(q, 5, 3, 4); s = .5 + .5 * np.sin(18 * (q[:, (ax + 1) % 3] + .35 * w)); return np.array([.075, .030, .013]) * (1 - s[:, None]) + np.array([.23, .105, .045]) * s[:, None]
def paint(o, ax):
    V = np.empty(len(o.data.vertices) * 3, "f4"); o.data.vertices.foreach_get("co", V); c = grain(V.reshape(-1, 3), ax); o.data.attributes.new("col", "FLOAT_COLOR", "POINT").data.foreach_set("color", np.column_stack([c, np.ones(len(c))]).astype("f4").ravel())
# the portafilter: a ring, a basket, two ears, a neck and a wooden handle
pf = bpy.data.objects.new("pf", None); S.collection.objects.link(pf); FLOOR = -.52
ring = lathe("ring", smooth([(.90, -.60), (1.03, -.60), (1.07, -.56), (1.07, -.16), (1.02, -.13), (1.02, -.05), (1.05, -.03), (1.05, .0), (.95, .012), (.93, .0), (.915, -.05), (.88, FLOOR + .05), (.84, FLOOR), (0, FLOOR)], 3), steel, 220)
under = lathe("under", smooth([(.90, -.60), (.89, -.54), (.80, -.56), (.70, -.60), (0, -.615)], 3), brushed); parts = [ring, under]
def bar(name, prof, m, ax):   # a lathe laid on its side, pointing along -x from the ring
    o = lathe(name, prof, m, 96); o.rotation_euler = (0, math.radians(-90), 0); o.location = (0, 0, -.34); return o
neck = bar("neck", smooth([(0, .98), (.17, .98), (.15, 1.12), (.125, 1.3), (.15, 1.42), (.215, 1.46), (.215, 1.54), (.0, 1.55)], 3), steel, 0); hand = bar("hand", smooth([(0, 1.53), (.18, 1.53), (.205, 1.62), (.19, 1.9), (.215, 2.5), (.245, 3.0), (.235, 3.3), (.15, 3.42), (0, 3.44)], 3), wood, 2); cap = bar("cap", smooth([(0, 3.40), (.11, 3.41), (.12, 3.46), (.09, 3.49), (0, 3.49)], 2), steel, 0); paint(hand, 2); parts += [neck, hand, cap]
for s in (0, 1):
    bpy.ops.mesh.primitive_cube_add(size=1); o = bpy.context.object; o.scale = (.36, .16, .09); o.location = (0, (1 if s else -1) * 1.08, -.095); b = o.modifiers.new("b", "BEVEL"); b.width = .03; b.segments = 4; o.data.materials.append(steel); parts.append(o)
for o in parts: o.parent = pf
# the tamper
tm = bpy.data.objects.new("tm", None); S.collection.objects.link(tm)
base = lathe("base", smooth([(0, 0), (.86, 0), (.885, .02), (.885, .20), (.86, .25), (.5, .30), (.2, .36), (.15, .46), (.15, .62), (0, .62)], 3), steel, 200); knob = lathe("knob", smooth([(0, .56), (.17, .56), (.20, .64), (.17, .80), (.20, 1.05), (.34, 1.30), (.36, 1.52), (.26, 1.70), (0, 1.74)], 3), wood, 120); paint(knob, 2); disc = lathe("disc", smooth([(0, 1.725), (.10, 1.735), (.10, 1.75), (0, 1.752)], 2), steel, 64)
for o in (base, knob, disc): o.parent = tm
# the machine's head
gh = lathe("head", smooth([(0, .03), (.93, .03), (1.10, .03), (1.17, .0), (1.20, -.10), (1.20, .30), (1.12, .38), (1.12, .52), (1.02, .60), (.92, .70), (.92, 4.6), (0, 4.6)], 3), steel, 220); band = lathe("band", smooth([(1.10, .39), (1.135, .40), (1.135, .50), (1.10, .51)], 2), dark, 200); band.parent = gh
# ground coffee: a rough surface covered in loose grains
rng = np.random.default_rng(5); coffee = att(mat("coffee", Roughness=.78, Specular_IOR_Level=.25)); NG = 26000; gu = rng.random((NG, 2)); gs = rng.random((NG, 4)); I = np.array([[0, 0, 1], [.94, 0, -.33], [-.47, .82, -.33], [-.47, -.82, -.33]]); IF = np.array([[0, 1, 2], [0, 2, 3], [0, 3, 1], [1, 3, 2]])
def height(X, Y, lv, press, flat):   # lv 0..1 how full, press = height of the tamper face or None
    R = np.hypot(X, Y); lump = noise(np.column_stack([X.ravel(), Y.ravel(), np.zeros(X.size)]), 3.2, 7, 4).reshape(X.shape); z = FLOOR + .01 + lv * (.36 + .56 * np.exp(-(R / .50) ** 2)) + .05 * lump * lv; z = np.where(R > .80, z - (R - .80) * .25 * lv, z)
    return z if press is None else np.minimum(z, press) * (1 - flat) + press * flat
def grounds(lv, press=None, flat=0.):
    if lv <= .01: return []
    r = np.linspace(0, .885, 150); t = np.linspace(0, 2 * np.pi, 420, endpoint=False); R, T = np.meshgrid(r, t, indexing="ij"); X, Y = R * np.cos(T), R * np.sin(T); z = height(X, Y, lv, press, flat); fine = noise(np.column_stack([X.ravel(), Y.ravel(), np.zeros(X.size)]), 38, 2, 3).reshape(X.shape); z = z + fine * (.012 * (1 - .75 * flat)); c = np.array([.070, .029, .012]) * (1 + .55 * fine[..., None]); g = np.arange(X.size).reshape(X.shape); b = np.roll(g, -1, 1)
    obs = [mesh(S, "ground", np.stack([X, Y, z], -1).reshape(-1, 3), np.stack([g[:-1], g[1:], b[1:], b[:-1]], -1).reshape(-1, 4), coffee, np.clip(c, .004, 1).reshape(-1, 3))]
    m = int(NG * min(1, .25 + lv)) if flat < .5 else int(NG * .45); rr = np.sqrt(gu[:m, 0]) * .875; th = gu[:m, 1] * 2 * np.pi; X, Y = rr * np.cos(th), rr * np.sin(th); z = height(X, Y, lv, press, flat); sz = (.006 + .017 * gs[:m, 0] ** 3) * (1 - .45 * flat); ang = gs[:m, 1] * 6.28; tl = gs[:m, 2] * 3; P = I[None] * sz[:, None, None]; ca, sa = np.cos(ang)[:, None], np.sin(ang)[:, None]; ct, st = np.cos(tl)[:, None], np.sin(tl)[:, None]; x, y, w = P[..., 0], P[..., 1], P[..., 2]; y, w = y * ct - w * st, y * st + w * ct; x, y = x * ca - y * sa, x * sa + y * ca
    V = np.stack([x + X[:, None], y + Y[:, None], w * (1 - .7 * flat) + z[:, None] + sz[:, None] * .35 * (1 - flat)], -1).reshape(-1, 3); F = (IF[None] + np.arange(m)[:, None, None] * 4).reshape(-1, 3); c = np.repeat(np.array([.082, .034, .014])[None] * (.45 + 1.25 * gs[:m, 3:4]), 4, 0); obs.append(mesh(S, "grains", V, F, coffee, c)); [setattr(p, "use_smooth", False) for p in ()]; return obs
lin = lambda h: np.array([((int(h[i:i + 2], 16) / 255 + .055) / 1.055) ** 2.4 for i in (0, 2, 4)]); DARK, CR = lin("2a1108"), lin("c07a3c"); wet = att(mat("wet", Roughness=.1, Coat_Weight=.5)); PUCK = -.24
def cone(f):   # coffee beads under the basket, runs together and falls as one thread
    g = min(1, (f + 1) / 8); ph = (f - 8) / 8 * 2 * np.pi if f >= 8 else 0; zs = -.612; L = .92 * ss(.25, 1, g); s = np.linspace(0, 1, 160); z = zs - s * max(L, .05); R0 = .72 * ss(0, .55, g); d = zs - z; rad = .066 + (R0 - .066) * np.exp(-(d / .105) ** 1.15); rad = rad * (1 - ss(.93, 1, s) * (1 if g < 1 else 0)); t = np.linspace(0, 2 * np.pi, 96, endpoint=False); Z, T = np.meshgrid(z, t, indexing="ij"); D = zs - Z; W = 1 + ss(.02, .2, D) * .16 * np.sin(2 * T + Z * 9 + ph) + .05 * np.sin(5 * T) * np.exp(-D * 9); R = rad[:, None] * W; m = .5 + .5 * np.sin(T * 4 + Z * 7 + ph); c = DARK * 1.5 + (CR - DARK) * (.22 + .5 * m)[..., None]; q = np.arange(Z.size).reshape(Z.shape); b = np.roll(q, -1, 1); return [mesh(S, "cone", np.stack([R * np.cos(T), R * np.sin(T), Z], -1).reshape(-1, 3), np.stack([q[:-1], q[1:], b[1:], b[:-1]], -1).reshape(-1, 4), wet, np.clip(c, 0, 1).reshape(-1, 3))]
for f in fs:
    t0 = time.time(); p = f"{out}/{f:03d}.png"
    if not test and os.path.exists(p): continue
    look(33); pf.rotation_euler = (0, 0, math.radians(-24)); tm.location = (0, 0, 9); gh.location = (0, 0, 9); obs = []
    if f < 24: obs = grounds(ss(-.02, 1.02, f / 23) if f else 0)
    elif f < 84:   # down in .7 s, press for .5 s with a small turn, up again
        s = (f - 24) / 30; z = 3.4 - (3.4 - .26) * ss(0, .72, s) - (.26 - PUCK) * ss(.66, 1.12, s) + 3.7 * ss(1.38, 2.0, s) ** 1.2; tm.location = (0, 0, z); tm.rotation_euler = (0, 0, math.radians(-30 + 70 * ss(.8, 1.35, s))); low = z if s < 1.2 else PUCK; obs = grounds(1, max(PUCK, low), ss(.70, 1.12, s))
    else:
        s = ss(0, 1, (f - 84) / 23); look(33 - 28 * ss(0, .75, (f - 84) / 23)); gh.location = (0, 0, 3.6 * (1 - ss(.0, .72, (f - 84) / 23))); pf.rotation_euler = (0, 0, math.radians(-24 + 30 * ss(.6, 1, (f - 84) / 23))); obs = grounds(1, PUCK, 1.) if f < 108 else cone(f - 108)
    for o in (tm, gh): [setattr(c, "hide_render", o.location.z > 8) for c in [o, *o.children]]
    S.render.filepath = p; bpy.ops.render.render(write_still=True); [bpy.data.objects.remove(o) for o in obs]; print("DONE", f, round(time.time() - t0, 1), flush=True)
