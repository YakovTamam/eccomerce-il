# one picture frame for everything: 2400 x 1500, 116 px to a cm; the watch stands at (792, 840). Used by parts.py: the watchmaker's bench, seen from where the watch is seen
from cam import *
import time; t0 = time.time(); sc, SP = float(sys.argv[2]), int(sys.argv[3]); W, H, PX, OX, OY = 2400, 1500, 116, .33, .56; DIST = 25.
reset(); mats(); d = Vector((0, -math.cos(EL), math.sin(EL))); up = Vector((0, math.sin(EL), math.cos(EL))); scene(round(W * sc), round(H * sc), SP, tuple(d * DIST), (0, 0, 0), 50); S = bpy.context.scene; c = S.camera; S.render.threads = int(os.environ.get("CYT", 4)); S.render.resolution_x, S.render.resolution_y = round(W * sc), round(H * sc)
c.location = d * DIST; big = max(W, H); c.data.sensor_width = 36; c.data.lens = 36 * DIST / (big / PX); c.data.shift_x = (.5 - OX) * W / big; c.data.shift_y = (OY - .5) * H / big
c.data.dof.use_dof = True; c.data.dof.focus_distance = DIST - .3; c.data.dof.aperture_fstop = .55 * c.data.lens / 50 * 1.5; S.cycles.max_bounces = 8
def wood(n, a, b_, sx=1.):
    m, b = principled(n, **{"Roughness": .34, "Coat Weight": .35, "Coat Roughness": .18}); N, L, b = nodes(m); t = N("ShaderNodeTexCoord"); p = N("ShaderNodeMapping"); p.inputs["Scale"].default_value = (.05 * sx, .9 * sx, .9 * sx); L(t.outputs["Object"], p.inputs[0]); z = N("ShaderNodeTexNoise"); z.inputs["Scale"].default_value = 1.1; z.inputs["Detail"].default_value = 10; z.inputs["Distortion"].default_value = 1.1; L(p.outputs[0], z.inputs["Vector"]); r = N("ShaderNodeValToRGB"); e = r.color_ramp; e.elements[0].position = .32; e.elements[0].color = (*b_, 1); e.elements[1].position = .66; e.elements[1].color = (*a, 1); L(z.outputs[0], r.inputs[0]); L(r.outputs[0], b.inputs["Base Color"]); u = N("ShaderNodeBump"); u.inputs["Strength"].default_value = .2; u.inputs["Distance"].default_value = .03; L(z.outputs[0], u.inputs["Height"]); L(u.outputs[0], b.inputs["Normal"])
wood("walnutb", (.19, .085, .038), (.055, .023, .011)); wood("oakb", (.34, .19, .09), (.17, .085, .038), 1.6); leather("matg", (.018, .060, .046)); q0 = M["matg"].node_tree.nodes["Principled BSDF"]; q0.inputs["Coat Weight"].default_value = 0; q0.inputs["Specular IOR Level"].default_value = .22; q0.inputs["Roughness"].default_value = .55; metal("brassb", (.80, .55, .25), .16); metal("steelb", (.62, .63, .66), .18); principled("paperb", **{"Base Color": (.74, .66, .52, 1), "Roughness": .9})
T = lambda x, y, z=0, a=0: Matrix.Translation((x, y, z)) @ Matrix.Rotation(a, 4, "Z")
def box(w, dd, h, m, mt, r=.06): o = mesh("box", [(x * w / 2, y * dd / 2, z * h) for z in (0, 1) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))], [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], m, mat=mt); q = o.modifiers.new("b", "BEVEL"); q.width = r; q.segments = 3; return o
# the bench, and a leather mat with a stitched edge where the work is done
box(150, 90, 4, "walnutb", T(0, 10, -4.30)); MW, MD = 27., 16.5; X0 = T(3.6, -2.2, -.30, -.04); box(MW, MD, .27, "matg", X0, .12); o = None
for s, n in ((1, int(MW / .42)), (-1, int(MW / .42))):
    for i in range(n): mt = X0 @ T(-MW / 2 + .5 + i * .42, s * (MD / 2 - .38), .275) ; o = tube("sti", [(0, 0, -.02), (.06, 0, .018), (.20, 0, .018), (.26, 0, -.02)], .032, "thread", n=8, mat=mt) if o is None else inst(o, mt)
for s in (1, -1):
    for i in range(int(MD / .42) - 1): inst(o, X0 @ T(s * (MW / 2 - .38), -MD / 2 + .6 + i * .42, .275, pi / 2))
# far: a chest of small drawers, domes over movements, a lamp that is on, a jar of tools
Z = -.30
for j in range(2):
    for i in range(7): x = -19 + i * 5.4; box(5.2, 9, 3.0, "oakb", T(x, 18.6, Z + .2 + j * 3.2), .10); ball("kn", .30, "brassb", T(x, 13.85, Z + 1.7 + j * 3.2), 24)
box(40, 10, .5, "walnutb", T(-2.8, 18.6, Z + 6.6)); box(40, 10, .25, "walnutb", T(-2.8, 18.6, Z))
g = bpy.data.materials.new("cg"); g.use_nodes = True; q = g.node_tree.nodes["Principled BSDF"]; q.inputs["Transmission Weight"].default_value = 1; q.inputs["Roughness"].default_value = .01; q.inputs["IOR"].default_value = 1.30; M["cg"] = g
def dome(x, y, r, h): lathe("db", [(0, 0), (r + .35, 0), (r + .35, .35), (r + .2, .5), (0, .5)], "walnutb", mat=T(x, y, Z), n=80, smooth=30); tt = np.linspace(0, pi / 2, 24); pr = [(r, .5), (r, h)] + [(r * math.cos(a), h + r * .8 * math.sin(a)) for a in tt]; lathe("dg", pr + [(max(0, a - .05), b - .04) for a, b in pr[::-1]], "cg", mat=T(x, y, Z), n=80, smooth=60); ball("dk", .22, "brassb", T(x, y, Z + h + r * .8 + .15), 20); [lathe("gw", [(0, .7 + i * .5), (r * k, .7 + i * .5), (r * k, .82 + i * .5), (0, .82 + i * .5)], "brassb", mat=T(x + dx, y, Z), n=60, smooth=30) for i, (k, dx) in enumerate(((.7, 0), (.42, .3), (.55, -.2), (.25, .1)))]
dome(-4.9, 8.6, 1.35, 1.7); dome(14.6, 8.6, 1.6, 2.1)
def jar(x, y):
    lathe("jar", [(0, 0), (1.3, 0), (1.35, .1), (1.35, 3.6), (1.28, 3.6), (1.25, .2), (0, .2)], "brassb", mat=T(x, y, Z), n=80, smooth=30); R_ = np.random.default_rng(2)
    for i in range(8): a = i * .8; b0 = np.array([x + .5 * math.cos(a), y + .5 * math.sin(a), Z + .3]); b1 = b0 + np.array([.9 * math.cos(a), .9 * math.sin(a), 6.4 + R_.uniform(-.8, 1.3)]); tube("tl", [b0, (b0 + b1) / 2, b1], .13, ("walnutb", "steelb", "oakb")[i % 3], n=12, up=(1, .2, 0)); tube("tb", [b1 - (b1 - b0) * .12, b1 - (b1 - b0) * .06, b1 * 1], .17, "brassb", n=12, up=(1, .2, 0))
jar(8.3, 9.0)
# the lamp: brass arm, green glass shade, lit from inside
lx, ly = 16.5, 8.2; em = bpy.data.materials.new("bulb"); em.use_nodes = True; q = em.node_tree.nodes["Principled BSDF"]; q.inputs["Emission Color"].default_value = (1, .62, .28, 1); q.inputs["Emission Strength"].default_value = 9; M["bulb"] = em
# near: a loupe lying on the edge of the mat, a pair of tweezers, a tray with parts
mt = T(-5.6, -3.9, .0, .3); lathe("lp", [(1.0, 0), (1.25, 0), (1.3, .08), (1.18, .9), (.92, 1.5), (.86, 1.5), (1.0, .9), (1.08, .1)], "onyx", mat=mt, n=90, smooth=35); lathe("lr", [(1.24, -.01), (1.34, .0), (1.34, .16), (1.25, .17)], "brassb", mat=mt, n=90, smooth=30); lathe("ll", [(0, .75), (.95, .70), (.95, .60), (0, .55)], "cg", mat=mt, n=80, smooth=60)
mt = T(5.6, -3.2, 0, -1.02)
for s in (1, -1): tube("tw", [(s * .05, -5.0, .05), (s * .26, -2.2, .16), (s * .30, 1.0, .16), (s * .12, 3.3, .10), (0, 3.7, .08)], [.018, .09, .12, .12, .10], "steelb", n=12, mat=mt)
mt = T(11.6, -4.6, 0, .1); lathe("ty", [(0, 0), (1.85, 0), (2.0, .1), (2.05, .42), (1.97, .42), (1.9, .14), (0, .10)], "brassb", mat=mt, n=120, smooth=30); R_ = np.random.default_rng(5); b = set(bpy.data.objects)
for (x, y, r, n) in ((-.7, .5, .5, 48), (.6, .3, .38, 40), (-.1, -.8, .42, 44), (.9, -.7, .25, 30)): gear(r, n, "brassg" if n != 40 else "nickel", (x, y), .16)
for i in range(7): screw(R_.uniform(-1.2, 1.2), R_.uniform(-1.3, 1.3), .14)
for o_ in set(bpy.data.objects) - b: o_.matrix_world = mt @ o_.matrix_world
# light: evening sun through a window with panes, and the lamp on the right
studio(.44, sc=2.1); w = S.world.node_tree.nodes["Background"]; w.inputs[0].default_value = (.35, .45, .62, 1); w.inputs[1].default_value = .10
sx, sy, sz = -46, 30, 40; dr = Vector((-sx, -sy, -sz)).normalized(); l = bpy.data.lights.new("sun", "SUN"); l.energy = 5.2; l.angle = .012; l.color = (1, .80, .56); o_ = link(bpy.data.objects.new("sun", l)); o_.rotation_euler = dr.to_track_quat("-Z", "Y").to_euler()
qx = dr.to_track_quat("-Z", "Y").to_matrix().to_4x4(); base = Matrix.Translation(Vector((-1.5, 1.5, 0)) - dr * 60) @ qx @ Matrix.Rotation(.35, 4, "Z"); principled("wallb", **{"Base Color": (.30, .22, .16, 1), "Roughness": .9}); xs = [-9.5, -3.4, -2.9, 3.0, 3.5, 9.5]; ys = [-9, -2.1, -1.6, 5.4]; BX = [(-90, -90, 90, ys[0]), (-90, ys[-1], 90, 90), (-90, ys[0], xs[0], ys[-1]), (xs[-1], ys[0], 90, ys[-1]), (xs[1], ys[0], xs[2], ys[-1]), (xs[3], ys[0], xs[4], ys[-1]), (xs[0], ys[1], xs[-1], ys[2])]
for a_, b_, c_, d_ in BX: o_ = mesh("pane", [(a_, b_, 0), (c_, b_, 0), (c_, d_, 0), (a_, d_, 0)], [(0, 1, 2, 3)], "wallb", mat=base); o_.visible_camera = o_.visible_glossy = o_.visible_diffuse = False
area(16, 16, (-34, 26, 24), (0, 0, 0), 9000, (.66, .80, 1)); p = bpy.data.lights.new("lp", "SPOT"); p.energy = 15000; p.color = (1, .62, .30); p.spot_size = 1.15; p.spot_blend = .9; p.shadow_soft_size = 1.2; o_ = link(bpy.data.objects.new("lp", p)); o_.location = (15, 11, 17); o_.rotation_euler = (Vector((9, 5, 0)) - Vector((15, 11, 17))).to_track_quat("-Z", "Y").to_euler()
for o_ in S.objects:
    if o_.type == "LIGHT": o_.visible_glossy = o_.data.type == "AREA"
S.render.film_transparent = False; S.view_settings.view_transform = "AgX"; S.view_settings.look = "AgX - Medium High Contrast"; S.view_settings.exposure = float(os.environ.get("EXP", .5)); WORLD = list(S.objects)
