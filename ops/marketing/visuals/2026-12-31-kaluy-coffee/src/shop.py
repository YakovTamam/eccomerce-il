# python shop.py scale spp item : machines and tools for the shop. 1 unit = 10 cm, everything stands on z = 0 and looks towards -y
import sys; ARGS = sys.argv[:]; K, SPP, ITEM = float(sys.argv[1]), int(sys.argv[2]), sys.argv[3]
src = open("press.py").read(); sys.argv = ["press.py", "1", str(SPP), "0", "1", "0"]; exec(src[:src.index("# ground coffee: a rough")])
for o in [o for o in bpy.data.objects if o.type == "LIGHT"]: bpy.data.objects.remove(o)
for o in (gh, band): bpy.data.objects.remove(o)
def lay(o, on): o.hide_render = not on; [lay(c, on) for c in o.children]
lay(pf, False); lay(tm, False)
def enamel(name, c, r=.28): return mat(name, Base_Color=(*c, 1), Roughness=r, Coat_Weight=.6, Coat_Roughness=.08)
CREAM, RED, INK = enamel("cream", (.80, .70, .55)), enamel("red", (.36, .055, .028)), enamel("ink", (.022, .017, .015), .38); PORC = enamel("porc", (.86, .82, .75), .2); GLASS = mat("glass", Base_Color=(1, 1, 1, 1), Roughness=.0, IOR=1.45, Transmission_Weight=1.); rubber = mat("rubber", Base_Color=(.012, .011, .01, 1), Roughness=.6)
def box(c, s, bev, m, seg=6, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1); o = bpy.context.object; o.scale = s; bpy.ops.object.transform_apply(location=False, rotation=False, scale=True); o.location = c; o.rotation_euler = [math.radians(v) for v in rot]; b = o.modifiers.new("b", "BEVEL"); b.width = bev; b.segments = seg; o.data.materials.append(m); o.data.shade_smooth(); q = o.modifiers.new("n", "WEIGHTED_NORMAL"); q.keep_sharp = False; return o
def cyl(at, prof, m, axis="z", N=128, it=2):
    o = lathe("c", smooth(prof, it), m, N); o.location = at; o.rotation_euler = {"z": (0, 0, 0), "-y": (math.radians(90), 0, 0), "x": (0, math.radians(90), 0)}[axis]; return o
def tube(P, r, m):
    c = bpy.data.curves.new("t", "CURVE"); c.dimensions = "3D"; c.bevel_depth = r; c.bevel_resolution = 8; c.resolution_u = 24; c.use_fill_caps = True; s = c.splines.new("BEZIER"); s.bezier_points.add(len(P) - 1)
    for q, p in zip(s.bezier_points, P): q.co = p; q.handle_left_type = q.handle_right_type = "AUTO"
    o = bpy.data.objects.new("t", c); c.materials.append(m); S.collection.objects.link(o); return o
def disc(r, h, e=.03): return [(0, 0), (r - e, 0), (r, e), (r, h - e), (r - e, h), (0, h)]
def wooden(o, ax): paint(o, ax); return o
def feet(w, d, y0): [cyl((x, y, 0), disc(.16, .16), rubber) for x in (-w / 2 + .3, w / 2 - .3) for y in (y0 - d / 2 + .35, y0 + d / 2 - .35)]
def tray(c, w, d, z):   # a dark hole under polished bars
    box((c[0], c[1], z - .015), (w, d, .05), .02, rubber); n = int(w / .115)
    for i in range(n): box((c[0] - w / 2 + (i + .5) * w / n, c[1], z + .02), (.045, d - .06, .035), .012, steel, 3)
    for s in (-1, 1): box((c[0], c[1] + s * (d / 2 - .02), z + .02), (w, .05, .05), .015, steel, 3)
def knob_w(at, r=.24):   # steam tap: steel stem, walnut wheel
    cyl(at, disc(.09, .22), steel, "-y"); wooden(cyl((at[0], at[1] - .2, at[2]), [(0, 0), (r * .8, 0), (r, .06), (r * .94, .2), (r * .6, .26), (0, .27)], wood, "-y"), 0)
def gauge(at, r=.23):
    cyl(at, [(0, 0), (r, 0), (r, .10), (r * .9, .13), (r * .86, .09), (0, .09)], steel, "-y"); cyl((at[0], at[1] - .092, at[2]), disc(r * .85, .01, .002), PORC, "-y", it=0)
    for i in range(9): a = math.radians(-130 + i * 32.5); box((at[0] + math.sin(a) * r * .68, at[1] - .106, at[2] + math.cos(a) * r * .68), (.012, .004, .045), .001, rubber, 1, (0, math.degrees(a), 0))
    box((at[0] + .045, at[1] - .112, at[2] + .055), (.016, .004, r * .85), .001, RED, 1, (0, 40, 0))
def filt(at, s=.31, yaw=62):   # the portafilter of the site, locked in: its handle points at us
    lay(pf, True); pf.scale = (s,) * 3; pf.location = at; pf.rotation_euler = (0, 0, math.radians(yaw))
    x, y, z = at; [tube([(x, y, z - .60 * s), (x + d * .07, y, z - .95 * s), (x + d * .13, y, z - 1.22 * s)], .035, steel) for d in (-1, 1)]
def cups(at, n):
    for i in range(n): cyl((at[0], at[1], at[2] + i * .13), [(.0, .46), (.15, .46), (.17, .44), (.18, .40), (.25, .30), (.30, .12), (.31, .0), (.285, .0), (.275, .12), (.22, .28), (0, .36)], PORC)
def beans(at, r0, r1, h, n, seed=2):
    q = np.random.default_rng(seed); bpy.ops.mesh.primitive_uv_sphere_add(segments=20, ring_count=12, radius=1); b0 = bpy.context.object; V = np.empty(len(b0.data.vertices) * 3, "f4"); b0.data.vertices.foreach_get("co", V); V = V.reshape(-1, 3); V *= (.062, .044, .034); V[:, 2] -= .016 * np.exp(-(V[:, 1] / .008) ** 2) * (V[:, 2] > 0); b0.data.vertices.foreach_set("co", V.ravel()); b0.data.materials.append(mat("bn", Base_Color=(.075, .028, .012, 1), Roughness=.3, Coat_Weight=.4)); b0.data.shade_smooth()
    for i in range(n):
        o = bpy.data.objects.new("b", b0.data); S.collection.objects.link(o); z = q.random() * h; r = (r0 + (r1 - r0) * z / h) * (q.random() ** .35); a = q.random() * 6.283; o.location = (at[0] + r * math.cos(a), at[1] + r * math.sin(a), at[2] + z); o.rotation_euler = q.random(3) * 6.283
    b0.hide_render = True
span, yaw, el, mid = 5.8, 27, 9, 2.15
if ITEM == "pro":
    feet(3.0, 3.0, 0); box((0, .25, .48), (3.0, 3.5, .62), .10, brushed); tray((0, -.72), 2.6, 1.35, .80); box((0, .72, 2.25), (3.0, 2.1, 3.2), .10, CREAM); box((0, -.345, 2.95), (2.86, .08, 1.62), .05, brushed); box((0, -.335, 1.45), (2.86, .06, 1.26), .04, steel); [box((s * 1.505, .72, 2.25), (.05, 1.5, 2.3), .02, CREAM) for s in (-1, 1)]
    box((0, .72, 3.87), (2.9, 2.0, .05), .02, brushed); rail = .16; [tube([(-1.38, -.2, 3.9 + rail), (0, -.24, 3.9 + rail), (1.38, -.2, 3.9 + rail)], .03, steel), *[tube([(s * 1.38, -.2, 3.9 + rail), (s * 1.40, .7, 3.9 + rail), (s * 1.38, 1.6, 3.9 + rail)], .03, steel) for s in (-1, 1)], tube([(-1.38, 1.6, 3.9 + rail), (0, 1.62, 3.9 + rail), (1.38, 1.6, 3.9 + rail)], .03, steel), *[cyl((x, y, 3.88), disc(.03, .17, .01), steel) for y in (-.2, 1.6) for x in (-1.38, -.46, .46, 1.38)]]
    [cups((x, y, 3.9), n) for x, y, n in ((-.95, .3, 2), (-.1, .35, 1), (.8, .3, 2), (-.55, 1.05, 2), (.35, 1.05, 2))]
    gauge((-.72, -.385, 3.3)); gauge((.72, -.385, 3.3)); knob_w((-1.12, -.385, 2.75)); knob_w((1.12, -.385, 2.75))
    cyl((0, -.36, 2.72), [(0, 0), (.46, 0), (.46, .06), (.30, .12), (.24, .3), (.24, .75), (0, .75)], steel, "-y"); cyl((0, -1.12, 2.16), [(0, 0), (.36, 0), (.42, .03), (.42, .22), (.36, .28), (.30, .34), (.30, .68), (.36, .74), (.36, .84), (.26, .90), (.16, .95), (.16, 1.06), (.10, 1.1), (0, 1.1)], steel); cyl((.28, -1.12, 2.68), disc(.11, .2), steel, "x"); tube([(.46, -1.12, 2.68), (.62, -1.22, 2.60), (.80, -1.40, 2.42)], .045, steel); o = box((.88, -1.47, 2.34), (.13, .13, .34), .06, wood, 6, (38, 0, 45)); wooden(o, 2)
    filt((0, -1.12, 2.17)); [(tube([(s * 1.12, -.40, 2.35), (s * 1.12, -.68, 2.36), (s * 1.17, -.86, 2.05), (s * 1.24, -1.0, 1.15)], .045, steel), cyl((s * 1.12, -.36, 2.35), disc(.10, .12), steel, "-y"), cyl((s * 1.248, -1.012, 1.02), disc(.065, .2), steel)) for s in (-1, 1)]
elif ITEM == "home":
    span, mid = 5.0, 1.8; feet(1.7, 2.8, 0); box((0, .1, .36), (1.7, 3.0, .42), .14, RED, 10); tray((0, -.72), 1.3, 1.15, .585); box((0, .85, 1.85), (1.7, 1.45, 2.8), .22, RED, 12); box((0, -.02, 2.78), (1.76, 2.5, 1.0), .26, RED, 12); box((0, -.10, 3.295), (1.34, 1.95, .04), .015, brushed); [cups((x, y, 3.31), n) for x, y, n in ((-.33, -.35, 1), (.33, .2, 2))]
    cyl((0, -.72, 2.02), [(0, 0), (.36, 0), (.40, .03), (.40, .24), (.36, .28), (0, .28)], steel); filt((0, -.72, 2.03)); gauge((-.38, -1.255, 2.86), .24); knob_w((.40, -1.25, 2.86), .24); tube([(.70, -.9, 2.32), (.78, -1.05, 2.2), (.86, -1.12, 1.8), (.92, -1.22, 1.15)], .04, steel); cyl((.922, -1.225, 1.03), disc(.058, .18), steel); box((0, 1.72, 1.9), (1.3, .5, 2.4), .1, GLASS)
elif ITEM == "auto":
    span, mid = 5.6, 1.95; feet(2.4, 3.6, 0); box((0, 0, .38), (2.4, 3.8, .46), .12, INK, 8); tray((0, -1.05), 1.9, 1.35, .625); box((0, .75, 2.0), (2.4, 2.3, 3.2), .16, INK, 10); box((0, -.18, 2.90), (2.46, 2.34, 1.40), .16, INK, 10); box((0, -1.36, 2.98), (2.0, .03, 1.0), .012, mat("scr", Base_Color=(.004, .004, .005, 1), Roughness=.06), 4); box((0, .3, 3.62), (1.9, 1.6, .08), .03, steel); cyl((0, .3, 3.6), [(.62, 0), (.72, .02), (.76, .40), (.74, .42), (.70, .40), (.62, .04)], GLASS); beans((0, .3, 3.68), .55, .62, .26, 420); cyl((0, .3, 4.02), disc(.78, .05, .02), INK)
    box((0, -1.12, 1.96), (.62, .46, .60), .09, steel); [cyl((x, -1.12, 1.50), [(0, 0), (.05, 0), (.07, .04), (.07, .2), (0, .2)], steel) for x in (-.13, .13)]; glow = mat("glow", Emission_Color=(1, .80, .55, 1), Emission_Strength=3.2)
    def cupi(x, z, f): box((x, -1.378, z), (.24, .004, .012), .001, glow, 1); box((x, -1.378, z + .02 + f / 2), (.18, .004, f), .001, glow, 1); [box((x + s * .12, -1.378, z + .14), (.012, .004, .28), .001, glow, 1) for s in (-1, 1)]
    [cupi(x, 2.92, f) for x, f in ((-.6, .08), (-.2, .14), (.2, .20), (.6, .24))]; box((-.2, -1.378, 2.75), (.30, .004, .015), .001, glow, 1); cyl((0, -1.37, 2.62), [(.05, 0), (.062, 0), (.062, .006), (.05, .006)], glow, "-y", it=0)
elif ITEM == "grinder":
    span, mid = 5.0, 1.95; cyl((0, 0, 0), [(0, 0), (.80, 0), (.84, .04), (.84, .14), (.78, .20), (0, .2)], INK); box((0, .28, 1.35), (.95, .9, 2.3), .30, CREAM, 12); cyl((0, 0, 2.05), [(0, 0), (.62, 0), (.70, .06), (.70, .52), (.64, .60), (0, .6)], CREAM); cyl((0, 0, 2.62), [(.0, 0), (.60, 0), (.60, .12), (0, .12)], steel); cyl((0, 0, 2.72), [(.42, 0), (.46, .02), (.74, .75), (.74, 1.0), (.71, 1.0), (.71, .76), (.42, .04)], GLASS); beans((0, 0, 2.80), .34, .62, .66, 900); cyl((0, 0, 3.72), disc(.76, .07, .03), INK); wooden(cyl((0, 0, 3.78), [(0, 0), (.10, 0), (.12, .08), (.16, .14), (.10, .22), (0, .23)], wood), 2)
    box((0, -.62, 2.02), (.34, .42, .40), .08, steel, 6, (-14, 0, 0)); [box((s * .30, -.62, 1.36), (.07, .62, .07), .03, steel) for s in (-1, 1)]; filt((0, -.80, 1.60), .31, 62); cyl((0, -.66, 2.36), disc(.12, .06, .02), steel, "-y")
elif ITEM == "cups": span, mid, yaw, el = 2.2, .28, 0, 14; [cyl((x, y, .02), [(0, .0), (.15, .0), (.17, .02), (.18, .06), (.25, .16), (.30, .34), (.31, .46), (.285, .46), (.275, .34), (.22, .18), (0, .10)], PORC) for x, y in ((-.42, .1), (.38, -.12))]
elif ITEM == "tamper": span, mid, el = 1.5, .3, 14; lay(tm, True); tm.scale = (.3,) * 3
elif ITEM == "scale":
    span, mid, el = 2.4, .3, 20; box((0, 0, .13), (1.55, 1.75, .20), .06, INK, 8); box((0, .16, .25), (1.42, 1.22, .06), .04, brushed); c = bpy.data.curves.new("t", "FONT"); c.body = "18.0 g"; c.size = .2; c.align_x = "CENTER"; o = bpy.data.objects.new("t", c); S.collection.objects.link(o); o.location = (0, -.73, .2325); c.materials.append(mat("glow", Emission_Color=(1, .85, .65, 1), Emission_Strength=4)); [cyl((x, y, 0), disc(.08, .05, .01), rubber) for x in (-.6, .6) for y in (-.7, .7)]; yaw = 20
elif ITEM == "jug":
    span, mid, yaw = 1.9, .55, 205; ps = open("props.py").read(); from scipy.interpolate import PchipInterpolator; from scipy.ndimage import gaussian_filter1d
    exec(ps[ps.index("th = np.linspace"):ps.index("\n", ps.index("base = np.repeat"))].replace("from scipy.interpolate import PchipInterpolator; from scipy.ndimage import gaussian_filter1d; ", "")); g_ = np.arange(X.size).reshape(X.shape); b_ = np.roll(g_, -1, 1); o = mesh(S, "jug", np.stack([X, Y, Z], -1).reshape(-1, 3) * .55, np.stack([g_[:-1], b_[:-1], b_[1:], g_[1:]], -1).reshape(-1, 4), steel); md = o.modifiers.new("t", "SOLIDIFY"); md.thickness = .02; md.offset = -1; h = tube([(.64, 0, 1.52), (1.22, 0, 1.50), (1.30, 0, .95), (.80, 0, .40)], .075, steel); h.scale = (.55, .8, .55); cyl((0, 0, .005), disc(.44, .02, .004), steel); cyl((0, 0, .5), disc(.44, .02, .004), PORC)
# the picture: a long lens, soft windows, a floor that only keeps the shadow
piv = bpy.data.objects.new("piv", None); S.collection.objects.link(piv)
for o in [o for o in bpy.data.objects if o.parent is None and o not in (piv, cam) and o.type != "LIGHT"]: o.parent = piv
piv.rotation_euler = (0, 0, math.radians(-yaw)); q = span / 5.4; D0 = 30 * q
bpy.ops.mesh.primitive_plane_add(size=60); fl = bpy.context.object; fl.is_shadow_catcher = True
W0, H0 = {"tamper": (1000, 1000), "scale": (1200, 800), "jug": (1100, 1000), "cups": (1200, 800)}.get(ITEM, (1300, 1300)); S.render.resolution_x, S.render.resolution_y = int(W0 * K), int(H0 * K); cam.data.sensor_fit = "HORIZONTAL"; cam.data.shift_x = cam.data.shift_y = 0; cam.data.lens = 36 * D0 / span; e = math.radians(el); cam.location = (0, -D0 * math.cos(e), mid + D0 * math.sin(e)); cam.rotation_euler = (Vector((0, 0, mid)) - cam.location).to_track_quat("-Z", "Y").to_euler(); cam.data.clip_end = 200
A = lambda at, size, e, c, sy: light(S, [v * q for v in at], (0, 0, mid), size * q, e * q * q, c, sy * q)
A((-8, -5, 8), 3, 760, (1, .97, .93), 8); A((8.5, -3, 5), 1.6, 620, (1, .98, .95), 8); A((0, 3, 12), 7, 480, (1, .95, .88), 7); f = A((-1, -14, 4), 8, 260, (1, .96, .92), 5); f.visible_glossy = False
S.cycles.max_bounces = 12; S.cycles.transmission_bounces = 10
if len(ARGS) > 4:   # python shop.py scale spp item part parts : 36 angles in cream and in black, linear; turn.py makes the red one from the two
    import os; body = {"pro": CREAM, "home": RED, "auto": INK}[ITEM].node_tree.nodes["Principled BSDF"].inputs; os.makedirs(HERE + "/tx", exist_ok=True); S.render.image_settings.file_format = "OPEN_EXR"; S.render.image_settings.color_depth = "16"; body["Roughness"].default_value = .28; body["Coat Roughness"].default_value = .08
    for i in list(range(36))[int(ARGS[4])::int(ARGS[5])]:
        piv.rotation_euler = (0, 0, math.radians(-yaw - i * 10))
        for n, c in (("a", (.80, .70, .55)), ("b", (.022, .017, .015))):
            p = f"{HERE}/tx/{ITEM}_{n}{i:02d}.exr"
            if os.path.exists(p): continue
            body["Base Color"].default_value = (*c, 1); S.render.filepath = p[:-4] + "_.exr"; bpy.ops.render.render(write_still=True); os.rename(p[:-4] + "_.exr", p); print("TURN", ITEM, i, n, flush=True)
    sys.exit()
S.render.filepath = f"{HERE}/shop/{ITEM}.png"; bpy.ops.render.render(write_still=True); print("SHOP", ITEM)
