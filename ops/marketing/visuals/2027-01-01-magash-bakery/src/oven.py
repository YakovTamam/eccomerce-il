# python oven.py <out folder> <width> <spp> <deck 0..2> <frame list a:b[:c]> [taken, or one number per column: 1,0,2] : one shot, from the whole oven to a tray pulled out of one deck
import sys, math; from stage import *; import items as I; from mathutils import Euler
OUT, W, SPP, DECK, FR = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), int(sys.argv[4]), sys.argv[5]; TAKEN = sys.argv[6] if len(sys.argv) > 6 else ''; TK = [int(x) for x in TAKEN.split(',')] if ',' in TAKEN else [int(TAKEN or 0)] * 3; os.makedirs(OUT, exist_ok=True); LAST = 40
I.LOD = int(os.environ.get("LOD", 2)); S, cam = start(SPP); S.render.resolution_x, S.render.resolution_y = W, int(W * .5625); S.render.film_transparent = False; S.render.image_settings.color_mode = "RGB"; S.cycles.max_bounces = 7; S.view_settings.look = "AgX - Medium High Contrast"; S.world.node_tree.nodes["Background"].inputs[1].default_value = .22
def mt(name, col, rough, metal=0., coat=0., emit=None):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes["Principled BSDF"]; b.inputs["Base Color"].default_value = (*col, 1); b.inputs["Roughness"].default_value = rough; b.inputs["Metallic"].default_value = metal; b.inputs["Coat Weight"].default_value = coat; b.inputs["Coat Roughness"].default_value = .08
    if emit: b.inputs["Emission Color"].default_value = (*emit[0], 1); b.inputs["Emission Strength"].default_value = emit[1]
    return m
def grain(m, scale, amt, rough=0., col=None):   # fine unevenness, so that nothing looks like plastic
    t = m.node_tree; b = t.nodes["Principled BSDF"]; c = t.nodes.new("ShaderNodeTexCoord"); mp = t.nodes.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = scale; n = t.nodes.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = 1; n.inputs["Detail"].default_value = 6; t.links.new(c.outputs["Object"], mp.inputs["Vector"]); t.links.new(mp.outputs["Vector"], n.inputs["Vector"]); bp = t.nodes.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = amt; bp.inputs["Distance"].default_value = .01; t.links.new(n.outputs["Fac"], bp.inputs["Height"]); t.links.new(bp.outputs["Normal"], b.inputs["Normal"])
    if rough: r = t.nodes.new("ShaderNodeMapRange"); r.inputs["To Min"].default_value = max(.05, b.inputs["Roughness"].default_value - rough); r.inputs["To Max"].default_value = b.inputs["Roughness"].default_value + rough; t.links.new(n.outputs["Fac"], r.inputs["Value"]); t.links.new(r.outputs["Result"], b.inputs["Roughness"])
    return m
steel = grain(mt("steel", (.50, .49, .47), .34, 1), (.35, 60, 60), .12, .10); dark = grain(mt("dark", (.035, .034, .033), .45, .7), (9, 9, 9), .15, .1); enamel = grain(mt("enamel", (.80, .70, .52), .30, 0, .6), (4, 4, 4), .05, .04); brass = mt("brass", (.78, .50, .18), .24, 1); stone = grain(mt("stone", (.30, .20, .13), .9), (7, 7, 7), .6); sheet = grain(mt("sheet", (.13, .12, .115), .42, .9), (6, 6, 6), .1, .14)
glass = bpy.data.materials.new("glass"); glass.use_nodes = True; t = glass.node_tree; t.nodes.clear(); o_ = t.nodes.new("ShaderNodeOutputMaterial"); mx = t.nodes.new("ShaderNodeMixShader"); tr = t.nodes.new("ShaderNodeBsdfTransparent"); tr.inputs[0].default_value = (.93, .88, .82, 1); gl = t.nodes.new("ShaderNodeBsdfGlossy"); gl.inputs["Roughness"].default_value = .04; lw = t.nodes.new("ShaderNodeFresnel"); lw.inputs[0].default_value = 1.5; t.links.new(lw.outputs[0], mx.inputs[0]); t.links.new(tr.outputs[0], mx.inputs[1]); t.links.new(gl.outputs[0], mx.inputs[2]); t.links.new(mx.outputs[0], o_.inputs[0])
def box(x0, x1, y0, y1, z0, z1, m, bev=.03, parent=None):
    bpy.ops.mesh.primitive_cube_add(size=1); o = bpy.context.object; o.scale = (x1 - x0, y1 - y0, z1 - z0); o.location = ((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); bpy.ops.object.transform_apply(location=False, scale=True)
    if bev: b = o.modifiers.new("b", "BEVEL"); b.width = bev; b.segments = 3; o.data.shade_smooth(); o.modifiers.new("w", "WEIGHTED_NORMAL")
    o.data.materials.append(m)
    if parent: o.parent = parent
    return o
def rod(a, b, r, m, parent=None):
    a, b = Vector(a), Vector(b); bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=(b - a).length, vertices=40); o = bpy.context.object; o.location = (a + b) / 2; o.rotation_euler = (b - a).to_track_quat("Z", "Y").to_euler(); o.data.shade_auto_smooth() if hasattr(o.data, "shade_auto_smooth") else o.data.shade_smooth(); o.data.materials.append(m)
    if parent: o.parent = parent
    return o
# ---- the oven: x sideways, y into the wall, the front face at y = 0, decks 2.5 apart, the middle one's floor at z = 0
PX, HO, HW, DP = 2.5, 1.42, 3.25, 5.2; FL = [PX, 0, -PX]; X0 = 4.15
for z in FL:
    box(-X0, X0, -.06, .5, z - (PX - HO) + .0, z - .10, enamel, .04); box(-X0, -HW, -.06, .5, z - .12, z + HO, enamel, .04); box(HW, X0, -.06, .5, z - .12, z + HO, enamel, .04)
    for a in ((-HW - .07, -HW), (HW, HW + .07)): box(*a, -.10, .4, z - .17, z + HO + .07, steel, .015)
    box(-HW - .07, HW + .07, -.10, .4, z - .17, z - .10, steel, .015); box(-HW - .07, HW + .07, -.10, .4, z + HO, z + HO + .07, steel, .015)
    box(-HW, HW, .0, DP, z - .14, z - .04, stone, 0); box(-HW, HW, .0, DP, z + HO, z + HO + .1, stone, 0); box(-HW - .1, -HW, .0, DP, z - .1, z + HO + .1, stone, 0); box(HW, HW + .1, .0, DP, z - .1, z + HO + .1, stone, 0); box(-HW, HW, DP, DP + .1, z - .1, z + HO + .1, stone, 0)
    for y, e in ((.5, 70), (3.2, 150)): d = bpy.data.lights.new("in", "AREA"); d.energy = e; d.color = (1, .50, .17); d.shape = "RECTANGLE"; d.size = 5.6; d.size_y = .5; l = bpy.data.objects.new("in", d); S.collection.objects.link(l); l.location = (0, y, z + HO - .03)
    for k, (x, r) in enumerate(((-3.70, .17), (3.70, .17))):    # knobs
        rod((x, -.06, z + .95), (x, -.20, z + .95), r, steel); rod((x, -.20, z + .95), (x, -.30, z + .95), r * .72, dark); box(x - .012, x + .012, -.305, -.29, z + .95, z + .95 + r * .62, enamel, 0)
    rod((3.70, -.06, z + .45), (3.70, -.085, z + .45), .045, mt("lamp", (1, .4, .05), .4, emit=((1, .33, .04), 9 if z == FL[DECK] else 2.5)))
top = FL[0] + PX + .0; box(-X0 - .05, X0 + .05, -.12, .5, top - 1.08 + .07, top - .2, enamel, .05); box(-X0 - .12, X0 + .12, -.2, .5, top - .2, top - .06, steel, .03); box(-X0, X0, -.06, .5, FL[2] - 7, FL[2] - PX + HO + .0, enamel, .04)
# ---- tiles round it
tile = []; q = np.random.default_rng(4)
for c in ((.012, .085, .058), (.016, .105, .070), (.010, .070, .050), (.022, .120, .078)): tile.append(mt("tile", c, .10, 0, .8))
tw, th = 1.5, .75; proto = []
for m in tile: o = box(-tw / 2 + .025, tw / 2 - .025, -.06, .1, -th / 2 + .025, th / 2 - .025, m, .03); o.location = (0, 60, 0); proto.append(o)
for j in range(-20, 12):
    for i in range(-9, 10):
        x = (i + .5 * (j % 2)) * tw; z = j * th
        if abs(x) < X0 and z < top - .5: continue
        p = proto[q.integers(4)]; o = bpy.data.objects.new("t", p.data); S.collection.objects.link(o); o.location = (x, .22 + q.normal(0, .004), z); o.rotation_euler = (q.normal(0, .010), 0, q.normal(0, .010))
        for md in p.modifiers: n = o.modifiers.new(md.name, md.type); (setattr(n, "width", .03), setattr(n, "segments", 3)) if md.type == "BEVEL" else None
gr = mt("grout", (.10, .13, .11), .9); box(-16, -X0 + .1, .24, .4, -16, 10, gr, 0); box(X0 - .1, 16, .24, .4, -16, 10, gr, 0); box(-X0, X0, .24, .4, top - .6, 10, gr, 0)
box(-20, 20, -20, 1, -11, -10.9, mt('floor', (.09, .085, .08), .5), 0)
# ---- doors: glass, hinged at the top, they swing in
doors = []
for z in FL:
    e = bpy.data.objects.new("door", None); S.collection.objects.link(e); e.location = (0, .05, z + HO - .02); h = HO - .05
    box(-HW + .02, HW - .02, -.05, .05, -.16, 0, steel, .02, e); box(-HW + .02, HW - .02, -.05, .05, -h, -h + .16, steel, .02, e); box(-HW + .02, -HW + .2, -.05, .05, -h, 0, steel, .02, e); box(HW - .2, HW - .02, -.05, .05, -h, 0, steel, .02, e); g = box(-HW + .2, HW - .2, -.01, .01, -h + .15, -.15, glass, 0, e)
    rod((-1.5, -.24, -h + .08), (1.5, -.24, -h + .08), .045, brass, e); [rod((x, -.05, -h + .08), (x, -.24, -h + .08), .035, brass, e) for x in (-1.35, 1.35)]; doors.append(e)
# ---- trays with what is baked on them
TW, TD = 2.95, 2.0; L = I.C
def paper(par):
    nu, nv = 220, 160; x = np.linspace(-TW + .16, TW - .16, nu); y = np.linspace(-TD + .10, TD - .12, nv); X, Y = np.meshgrid(x, y, indexing="ij"); P = np.stack([X, Y, 0 * X], -1); ed = np.maximum(I.ss(TW - .55, TW - .1, np.abs(X)), I.ss(TD - .45, TD - .05, np.abs(Y))); Z = .052 + .008 * np.clip(I.noise(P, .9, 7), -1.2, 2) + .07 * ed * (.4 + .6 * np.clip(I.noise(P, .8, 8) + .4, 0, 1.3)) + .002 * I.noise(P, .2, 9); col = I.mix(I.C(.72, .60, .42), I.C(.60, .45, .27), np.clip(.35 + .4 * I.noise(P, .7, 10) + .2 * ed, 0, 1)); o = I.solid(S, "paper", np.stack([X, Y, Z], -1).astype("f4"), col, .78, "crust", False); o.parent = par
def tray(z):
    e = bpy.data.objects.new("tray", None); S.collection.objects.link(e); e.location = (0, 2.55, z + .05); box(-TW, TW, -TD, TD, 0, .03, sheet, 0, e)
    for a in ((-TW - .03, TW + .03, -TD - .05, -TD, 0, .20), (-TW - .03, TW + .03, TD, TD + .05, 0, .20), (-TW - .05, -TW, -TD, TD, 0, .20), (TW, TW + .05, -TD, TD, 0, .20)): box(*a, sheet, .018, e)
    rod((-TW - .03, -TD - .03, .20), (TW + .03, -TD - .03, .20), .035, sheet, e); paper(e); return e
trays = [tray(z) for z in FL]; cache = {}
def drop(key, make, par, x, y, yaw, s=1.):
    if key not in cache: r = make(); cache[key] = r if isinstance(r, list) else [r]; [setattr(o, "location", (0, 80, 0)) for o in cache[key]]
    for o in cache[key]: c = bpy.data.objects.new("i", o.data); S.collection.objects.link(c); c.parent = par; c.location = (x, y, .06); c.rotation_euler = (0, 0, yaw); c.scale = (s,) * 3
# three columns on every tray, the first to be taken lies in front
def column(d, j, par, taken):
    q = np.random.default_rng(d * 10 + j); cx = (-1.95, 0, 1.95)[j]
    if d == 0:
        if j == 1: pos = [(cx - .0, -.95), (cx + .05, .95)]
        elif j == 0: pos = [(cx - .0, -.95), (cx - .0, .95)]
        else: pos = [(cx - .36, 0), (cx + .40, 0)]
        for k, (x, y) in enumerate(pos):
            if k < taken: continue
            if j == 0: drop("sour", lambda: I.sourdough(S), par, x, y, (.12, 2.95)[k], .74)
            elif j == 1: drop("chal", lambda: I.challah(S, "sesame"), par, x, y, (-.08, 3.3)[k], .60)
            else: drop("bag", lambda: I.baguette(S), par, x, y, (1.52, 1.62)[k], .70)
    elif d == 1:
        for k, (a, b) in enumerate(((-.42, -1.30), (.46, -1.12), (-.46, -.02), (.44, .22), (-.42, 1.25), (.46, 1.42))):
            if k < taken: continue
            x, y, yaw = cx + a * (1.0 if j != 1 else 1.02), b, q.uniform(-.35, .35); v = k % 3 + 1
            if j == 0: drop(f"cr{v}", lambda: I.croissant(S, v), par, x, y, yaw + .2, .52)
            elif j == 1: drop(f"ci{v}", lambda: I.cinnamon(S, v), par, x, y, yaw * 6, .70)
            else: drop(f"pa{v}", lambda: I.painchoc(S, v), par, x, y, yaw + 1.35, .62)
    else:
        for k in range(9):
            if k < taken: continue
            a, b = (k % 3 - 1) * .58, (k // 3 - 1) * 1.16 + (.22 if k % 3 == 1 else 0) - .08; x, y, yaw = cx + a + q.normal(0, .02), b + q.normal(0, .03), q.uniform(-3, 3); v = k % 3 + 1
            if j == 0: drop(f"ck{v}", lambda: I.cookie(S, v), par, x, y, yaw, .62)
            elif j == 1: drop(f"ru{v}", lambda: I.rugelach(S, v), par, x, y, yaw * .15 + .9, .60)
            else: drop(f"ta{v}", lambda: I.tahini(S, v), par, x, y, yaw, .80)
for d in range(3):
    for j in range(3): column(d, j, trays[d], TK[j] if d == DECK else 0)
# ---- light: a window on the left, a soft fill, the ovens themselves
light(S, (-11, -6.5, 7.0), (0, -1, 0), 4.2, 1750, (1, .95, .87), 5); light(S, (8, -8, 3), (0, 0, 0), 6, 330, (.86, .94, 1), 5).visible_glossy = False; light(S, (0, -9, 9), (0, 0, 0), 7, 300, (1, .97, .92), 3)
ez = lambda u: (lambda u: u * u * u * (u * (u * 6 - 15) + 10))(min(1, max(0, u)))
def setf(f):
    z = FL[DECK]; c = ez(f / 30); A, At = Vector((3.3, -16.4, 2.1)), Vector((3.3, 0, .45)); B, Bt = Vector((0, -8.9, z + 6.0)), Vector((0, -1.9, z + .10)); cam.location = A.lerp(B, c); cam.rotation_euler = (At.lerp(Bt, c) - cam.location).to_track_quat("-Z", "Y").to_euler(); cam.data.lens = 36 + (31.5 - 36) * c; cam.data.sensor_width = 36; cam.data.shift_x = .145 * c; cam.data.shift_y = -.01 * c
    doors[DECK].rotation_euler[0] = ez((f - 9) / 11) * math.radians(86); trays[DECK].location.y = 2.55 - 4.75 * ez((f - 15) / 25)
a = [int(v) for v in FR.split(":")]
for f in (range(*a) if len(a) > 1 else a):
    setf(f); S.render.filepath = os.path.abspath(f"{OUT}/{DECK}_{f:02d}" + (f"_t{TAKEN}".replace(",", "") if TAKEN else "") + ".png"); bpy.ops.render.render(write_still=True); print("DONE", f, flush=True)
