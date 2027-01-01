# python shop.py <px wide> <spp> <cone|cup|tub2|tub4> [mask] : the gelato shop round the product. The page paints the tiles in the colour of the flavour through the mask.
# rubik700.ttf beside it is rubik-hebrew-700-normal.woff2 of @fontsource/rubik, saved as ttf with fontTools
# The camera meets the product's own (200 pixels a unit, 9 or 52 degrees down) in the plane of the product, and has perspective behind and before it.
from lib import *
import runpy
PX, spp, kind = int(sys.argv[1]), int(sys.argv[2]), sys.argv[3]; MASK = "mask" in sys.argv; sys.argv = ["parts.py", "1", "1"]; P = runpy.run_path("parts.py"); plain, lathe, cup = P["plain"], P["lathe"], P["cup"]; pi = math.pi
TUB = kind.startswith("tub"); FLOOR = -1.05 if TUB else -3.75; W0, H0, CX, CY = 22., 12.3, 2.5, 1.5; DIST = 48.; rng = np.random.default_rng(3)
at = (0, 0, -.2) if TUB else (0, 0, -.55); S, cam = setup(PX, round(PX * H0 / W0), at, spp, 1., math.radians(52) if TUB else TILT)
d = Vector((0, -math.cos(math.radians(52) if TUB else TILT), math.sin(math.radians(52) if TUB else TILT))); cam.location = Vector(at) + d * DIST; c = cam.data; c.type = "PERSP"; c.sensor_fit = "HORIZONTAL"; c.sensor_width = 36; c.lens = 36 * DIST / W0; c.shift_x = CX / W0; c.shift_y = CY / W0; c.clip_end = 400
c.dof.use_dof = True; c.dof.focus_distance = DIST; c.dof.aperture_fstop = (c.lens / 1000) / (.9 if TUB else 1.15)   # a wide lens: the far wall goes soft
for o in [o for o in S.objects if o.type == "LIGHT"]: bpy.data.objects.remove(o)
def noisy(m, scale, amount, bump, dist, stretch=(1, 1, 1), detail=6):
    t = m.node_tree; N, L = t.nodes.new, t.links.new; b = t.nodes["Principled BSDF"]; col = np.array(b.inputs["Base Color"].default_value[:3]); g_ = N("ShaderNodeTexCoord"); p = N("ShaderNodeMapping"); p.inputs["Scale"].default_value = stretch; L(g_.outputs["Object"], p.inputs[0]); n = N("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = scale; n.inputs["Detail"].default_value = detail; L(p.outputs[0], n.inputs["Vector"]); r = N("ShaderNodeValToRGB"); r.color_ramp.elements[0].position = .3; r.color_ramp.elements[1].position = .7
    r.color_ramp.elements[0].color = (*(col * (1 - amount)), 1); r.color_ramp.elements[1].color = (*np.minimum(col * (1 + amount), 1), 1); L(n.outputs[0], r.inputs[0]); L(r.outputs[0], b.inputs["Base Color"])
    if bump: u = N("ShaderNodeBump"); u.inputs["Strength"].default_value = bump; u.inputs["Distance"].default_value = dist; L(n.outputs[0], u.inputs["Height"]); L(u.outputs[0], b.inputs["Normal"])
    return m
def terrazzo():   # pale stone with chips of other stones, polished
    m = plain("terrazzo", (.74, .70, .64), .16, coat=.4); t = m.node_tree; N, L = t.nodes.new, t.links.new; b = t.nodes["Principled BSDF"]; g_ = N("ShaderNodeTexCoord"); prev = None
    for sc, lim, cols in ((2.6, .30, ((.42, .20, .13), (.16, .15, .14), (.62, .44, .26), (.86, .84, .80))), (6.5, .27, ((.25, .22, .20), (.60, .36, .24), (.85, .83, .79), (.36, .40, .34)))):
        v = N("ShaderNodeTexVoronoi"); v.inputs["Scale"].default_value = sc; L(g_.outputs["Object"], v.inputs["Vector"]); n = N("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = sc * 3; L(g_.outputs["Object"], n.inputs["Vector"]); a = N("ShaderNodeMath"); a.operation = "MULTIPLY_ADD"; a.inputs[1].default_value = .35; L(n.outputs[0], a.inputs[0]); L(v.outputs["Distance"], a.inputs[2]); k = N("ShaderNodeMath"); k.operation = "LESS_THAN"; k.inputs[1].default_value = lim + .16; L(a.outputs[0], k.inputs[0])
        r = N("ShaderNodeValToRGB"); r.color_ramp.interpolation = "CONSTANT"; e = r.color_ramp.elements
        while len(e) < 4: e.new(.5)
        for i in range(4): e[i].position = i / 4; e[i].color = (*[q + (w - q) * (.50 if TUB else .22) for q, w in zip(cols[i], (.74, .70, .64))], 1)
        s = N("ShaderNodeSeparateColor"); L(v.outputs["Color"], s.inputs[0]); L(s.outputs[0], r.inputs[0]); x = N("ShaderNodeMix"); x.data_type = "RGBA"; L(k.outputs[0], x.inputs[0]); x.inputs[6].default_value = (.74, .70, .64, 1); L(r.outputs[0], x.inputs[7])
        if prev: L(prev.outputs[2], x.inputs[6])
        prev = x
    L(prev.outputs[2], b.inputs["Base Color"]); return m
def box(a, b, m, bev=.03, rz=0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=[(p + q) / 2 for p, q in zip(a, b)]); o = bpy.context.object; o.scale = [abs(q - p) for p, q in zip(a, b)]; bpy.ops.object.transform_apply(location=False, rotation=False, scale=True); e = o.modifiers.new("b", "BEVEL"); e.width = bev; e.segments = 3; o.data.materials.append(m); o.rotation_euler.z = rz; bpy.ops.object.shade_smooth_by_angle(angle=.6); return o
def turn(prof, m, loc, rot=(0, 0, 0), k=1.):
    o = lathe(S, [(max(r, .001), z) for r, z in prof], m, n=96); o.location = loc; o.rotation_euler = rot; o.scale = (k, k, k); return o
stone = terrazzo(); steel = plain("steel", (.72, .72, .71), .20, 1.); brass = plain("brass", (.80, .53, .22), .22, 1.); dark = plain("dark", (.05, .04, .04), .4); oak = noisy(plain("oak", (.42, .22, .10), .45), .7, .28, .15, .02, (.5, 5, 5)); tile = noisy(plain("tile", (.78, .78, .78), .16, coat=.5), .6, .05, .10, .04); paper = plain("cup", (.88, .84, .77), .6); red = plain("red", (.80, .07, .10), .5); wafer = noisy(plain("waf", (.60, .31, .11), .6), 5, .25, .5, .03)
def cups(x, y, z, n, k=1.):
    for i in range(n): turn([(1.28, -1.4), (1.70, 0), (1.76, .04), (1.72, .07), (1.62, 0), (1.2, -1.3)], paper, (x, y, z + k * (1.4 + i * .34)), k=k); turn([(1.53, -.62), (1.64, -.24)], red, (x, y, z + k * (1.4 + i * .34)), k=k * 1.004)
def crock(x, y, z, k=1.):
    turn([(0, 0), (1.5, 0), (1.6, .1), (1.6, 2.6), (1.68, 2.7), (1.6, 2.8), (1.45, 2.7), (1.45, .2), (0, .2)], plain("crock", (.86, .83, .78), .25, coat=.5), (x, y, z), k=k)
    for i in range(9):
        a = i * 2.4; r = .28 * i ** .5; o = turn([(.06, 0), (.72, 3.6), (.76, 3.62), (.68, 3.6), (.0, .2)], wafer, (x + k * r * math.cos(a), y + k * r * math.sin(a), z + k * .9), (.16 * math.sin(a), -.16 * math.cos(a), a), k)
def lid(x, y, r=1.75):   # the steel lids of a pozzetti counter, the gelato stays cold under them
    turn([(r + .22, .0), (r + .22, .05), (r + .1, .09), (r + .05, .05), (r + .03, .02)], steel, (x, y, FLOOR)); turn([(r, .03), (r, .20), (r - .06, .26), (r - .5, .33), (.34, .40), (.22, .44), (.16, .60), (.26, .74), (.32, .86), (.24, .97), (0, 1.0)], steel, (x, y, FLOOR))
NAMES = dict(straw="תות", pist="פיסטוק", choco="שוקולד מריר", vanil="וניל", lemon="לימון", mango="מנגו", coff="קפה", cookie="עוגיות"); MADE = {}; FONT = bpy.data.fonts.load(os.path.abspath("rubik700.ttf")); LANE = None
def pan(f, x, y, tilt, sign=True):   # an open steel pan with its gelato heaped in folds, and the name on a card in front
    global LANE
    if f in MADE:
        x0, obs = MADE[f]
        for o in obs: c_ = o.copy(); c_.location.x += x - x0; S.collection.objects.link(c_)
        return
    first = set(bpy.data.objects)
    if LANE is None: a = sys.argv; sys.argv = ["tub.py", "1", "1"]; LANE = runpy.run_path("tub.py")["lane"]; sys.argv = a
    old = set(bpy.data.objects); LANE(S, f); new = [o for o in set(bpy.data.objects) - old]; Hh = .62 if TUB else .98; e_ = Vector((x, y, FLOOR + .42))
    def up(px, py): return Hh * max(0, 1 - (py / 1.66) ** 2) ** .62 * max(0, 1 - abs(px * 2.02) ** 3.2) ** .5
    for o in new:
        if o.name.startswith("lane"):
            n_ = len(o.data.vertices); V = np.empty(n_ * 3, "f4"); o.data.vertices.foreach_get("co", V); V = V.reshape(-1, 3); V[:, 2] += Hh * np.clip(1 - (V[:, 1] / 1.66) ** 2, 0, 1) ** .62 * np.clip(1 - np.abs(V[:, 0] * 2.02) ** 3.2, 0, 1) ** .5; V *= np.array((1.16, .62, 1), "f4"); o.data.vertices.foreach_set("co", V.ravel()); o.data.update(); o.location = e_
        else: p = o.location.copy(); o.location = e_ + Vector((p.x * 1.16, p.y * .62, p.z + up(p.x, p.y)))
    for a, b in (((-.64, -1.08, 0), (-.59, 1.08, .46)), ((.59, -1.08, 0), (.64, 1.08, .46)), ((-.64, -1.10, 0), (.64, -1.05, .46)), ((-.64, 1.05, 0), (.64, 1.10, .46))): box([p + q for p, q in zip((x, y, FLOOR), a)], [p + q for p, q in zip((x, y, FLOOR), b)], steel, .02)
    bpy.context.view_layer.update(); MADE[f] = (x, list(set(bpy.data.objects) - first))
    if sign:
        M = Matrix.Translation((x, y - 1.32, FLOOR + .25)) @ Matrix.Rotation(tilt, 4, "X"); c_ = box((-.6, -.215, -.02), (.6, .215, .02), card, .015); c_.matrix_world = M; c_.location = M.to_translation()
        t = bpy.data.curves.new("t", "FONT"); t.body = NAMES[f][::-1]; t.font = FONT; t.size = .37; t.align_x = "CENTER"; t.align_y = "CENTER"; o = bpy.data.objects.new("t", t); S.collection.objects.link(o); o.matrix_world = M @ Matrix.Translation((0, .0, .024)); t.materials.append(ink); bpy.context.view_layer.update(); k_ = min(1, 1.1 / max(o.dimensions.x, .01)); t.size = .37 * k_
card, ink = plain("card", (.92, .87, .77), .6), plain("ink", (.02, .006, .012), .6)
def lamp(x, y, z, r, e):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=64, ring_count=32, radius=r, location=(x, y, z)); o = bpy.context.object; bpy.ops.object.shade_smooth(); m = bpy.data.materials.new("glow"); m.use_nodes = True; b = m.node_tree.nodes["Principled BSDF"]; b.inputs["Base Color"].default_value = (.95, .9, .8, 1); b.inputs["Emission Color"].default_value = (1, .74, .44, 1); b.inputs["Emission Strength"].default_value = e; o.data.materials.append(m); turn([(.02, 1.5), (.3, .45), (.42, .2), (.42, 0)], brass, (x, y, z + r * .9)); turn([(.045, 0), (.045, 30)], brass, (x, y, z + r + 1))
def sun(S, D, to, e, cols, rows):   # the afternoon through the panes of the shop window, which stands out of the picture
    l = bpy.data.lights.new("sun", "SUN"); l.energy = e; l.color = (1, .80, .54); l.angle = .03; o = bpy.data.objects.new("sun", l); S.collection.objects.link(o); o.rotation_euler = D.to_track_quat("-Z", "Y").to_euler(); q0 = Vector(to) - D * 40; X = Vector((D.y, -D.x, 0)).normalized(); Y = X.cross(D).normalized(); m = plain("frame", (.1, .1, .1))
    def shade(a, b, c_, e_): k = bpy.data.meshes.new("s"); k.from_pydata([tuple(q0 + X * p + Y * q) for p, q in ((a, c_), (b, c_), (b, e_), (a, e_))], [], [(0, 1, 2, 3)]); k.materials.append(m); o = bpy.data.objects.new("s", k); S.collection.objects.link(o); o.visible_camera = o.visible_glossy = o.visible_diffuse = False
    for v, f in ((cols, lambda a, b: shade(a, b, -90, 90)), (rows, lambda a, b: shade(-90, 90, a, b))):
        ed = [-90, *[q for w in v for q in w], 90]
        for i in range(0, len(ed), 2): f(ed[i], ed[i + 1])
area = lambda a, t, s, e, col, sy=None: light(S, a, t, s, e, col, sy)
if not TUB:
    K = list(NAMES); xs = [8.35, 7.0, 5.65, 4.3, 2.95, 1.6, -1.6, -2.95]   # read from the right; the cone stands in the gap
    for f, x in zip(K, xs): pan(f, x, 2.2, math.radians(68))
    for f, x in zip(("straw", "pist", "choco", "vanil", "cookie", "coff", "mango"), (-4.3, -5.65, -7.0, -8.35, 9.7, 11.05, 12.4)): pan(f, x, 2.2, 0, False)
    box((-30, -5.2, FLOOR - 1.2), (40, 8.0, FLOOR), stone, .14); tone = tile
    Yw, tw, th = 17., 1.05, 3.4
    t0 = box((.035, Yw, .035), (tw - .035, Yw + .5, th - .035), tile, .07); p0 = t0.location.copy()
    for i in range(-22, 32):
        for j in range(-6, 6): o = t0.copy(); S.collection.objects.link(o); o.location = p0 + Vector((i * tw, .012 * rng.standard_normal(), j * th + (th / 2 if i % 2 else 0)))
    bpy.data.objects.remove(t0)
    box((-30, Yw + .2, -30), (40, Yw + .6, 30), plain("grout", (.66, .66, .66), .9), .01)
    box((-17, Yw - 3.0, -.55), (-1.6, Yw, -.20), oak, .05)   # a shelf with the paper cups and the cones
    for x in (-15, -8.8, -2.6): box((x - .06, Yw - 2.6, -1.5), (x + .06, Yw, -.55), brass, .02)
    cups(-12.8, Yw - 1.5, -.2, 6, .78); cups(-9.6, Yw - 1.5, -.2, 9, .78); crock(-5.9, Yw - 1.5, -.2, .92)
    lamp(3.9, 9.5, 1.15, 1.0, 5.5); lamp(15.2, 9.5, 1.15, 1.0, 5.5); lamp(-7.4, 9.5, 1.15, 1.0, 5.5)
    # near the glass: a jar of spoons at the edge of the picture
    turn([(0, 0), (.85, 0), (.95, .1), (1.05, 2.0), (1.0, 2.04), (.9, .2), (0, .15)], plain("jar", (.86, .83, .78), .2, coat=.6), (10.9, -2.6, FLOOR))
    for i in range(8): a = i * 2.4; o = box((-.13, -.03, 0), (.13, .03, 3.0), oak, .02); o.location = (10.9 + .35 * math.cos(a), -2.6 + .35 * math.sin(a), FLOOR + 1.7); o.rotation_euler = (.16 * math.sin(a), .2 * math.cos(a), a)
    area((-10, -9, 11), (0, 0, -1), 4, 3700, (1, .93, .83)); area((7, 3, 15), (6, 17, 1), 5, 1700, (1, .92, .80)); S.world.node_tree.nodes["Background"].inputs[1].default_value = .15
    sun(S, Vector((.62, .66, -.42)).normalized(), (5.4, 17, 2.0), 6.5, ((-3.4, -.25), (.25, 3.4)), ((-4.6, -.2), (.2, 4.6)))
else:
    L = int(kind[3]); box((-40, -30, FLOOR - 1.2), (50, 30, FLOOR), stone, .1); tone = noisy(plain("cloth", (.80, .80, .80), .95), 9, .04, .5, .02)   # the box stands on a folded cloth in the flavour's colour
    n, hw, hd = 130, L / 2 + 1.5, 2.45; u, v = np.meshgrid(np.linspace(-1, 1, n), np.linspace(-1, 1, n), indexing="ij"); z = FLOOR + .03 + .035 * (1 + g.noise(np.stack([u * hw, v * hd * .4, 0 * u], -1), 1.1, 4)).clip(0, 2) ; mesh(S, "cloth", np.stack([u * hw + .35 + .05 * np.sin(v * 5), v * hd - .1 + .05 * np.sin(u * 6), z], -1).reshape(-1, 3), g.quads(n, n, False), tone).modifiers.new("s", "SOLIDIFY").thickness = -.05
    for i, f in enumerate(NAMES): pan(f, 3.1 - i * 1.36, 3.95, math.radians(34))
    for i, (x, y, a) in enumerate(((L / 2 + 2.6, -2.2, .5), (L / 2 + 3.1, -2.6, .22))): box((x - .16, y - 1.5, FLOOR), (x + .16, y + 1.5, FLOOR + .07), oak, .03, a).location.z += .08 * i
    area((-9, -9, 13), (0, 0, -1), 6, 3600, (1, .95, .88)); area((12, 4, 12), (5, 0, -1), 7, 700, (1, .92, .82)).visible_glossy = False; S.world.node_tree.nodes["Background"].inputs[1].default_value = .16
    sun(S, Vector((.62, .5, -.72)).normalized(), (7.0, .5, FLOOR), 4.2, ((-3.6, -.25), (.25, 3.6)), ((-5, -.2), (.2, 5)))
S.world.node_tree.nodes["Background"].inputs[0].default_value = (1, .95, .88, 1)
if not MASK:   # the product itself is not in the picture, only its shadow and its light on the stone
    before = set(bpy.data.objects)
    if TUB: runpy.run_path("tub.py")["box"](S, int(kind[3]), False)
    else:
        R = runpy; dz = FLOOR + 1.42
        if kind == "cone":
            g.cone(S); lathe(S, [(.001, -3.6), (.40, -3.6), (.40, -2.56), (.66, -2.50), (.75, -2.58), (.78, -3.69), (.70, FLOOR), (.001, FLOOR)], plain("s", (.9, .87, .82), .35)); balls = [(0, 0, .42), (0, .1, 1.58)]
        else: cup(S, False); [setattr(o, "location", (0, 0, dz)) for o in set(bpy.data.objects) - before]; balls = [(-.62, 0, .1 + dz), (.62, 0, .1 + dz), (0, .1, 1 + dz)]
        for b in balls: bpy.ops.mesh.primitive_uv_sphere_add(segments=64, ring_count=32, radius=1.02, location=b)
    for o in set(bpy.data.objects) - before: o.visible_camera = False
else:
    def flat(v): m = bpy.data.materials.new("f"); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); e = t.nodes.new("ShaderNodeEmission"); e.inputs[0].default_value = (v, v, v, 1); t.links.new(e.outputs[0], t.nodes.new("ShaderNodeOutputMaterial").inputs[0]); return m
    on, off = flat(1), flat(0)
    for dt in {o.data for o in S.objects if o.type in ("MESH", "FONT")}:   # copies share their mesh, so each mesh once
        w = dt.materials and (dt.materials[0] == tone or dt.materials[0].name.startswith("grout")); dt.materials.clear(); dt.materials.append(on if w else off)
    for o in S.objects:
        if o.type == "LIGHT": o.hide_render = True
    S.world.node_tree.nodes["Background"].inputs[1].default_value = 0; S.view_settings.view_transform = "Raw"; S.view_settings.look = "None"; S.cycles.max_bounces = 0
S.view_settings.exposure = 0 if MASK else .42
S.render.film_transparent = False
save(S, f"ro/{'mask' if MASK else 'room'}_{kind}.png")
