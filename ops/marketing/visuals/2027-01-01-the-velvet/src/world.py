# python world.py <set> <px wide> <spp> [open]: the room around the box, seen by the very same camera, so the box stands in it
import sys, os; ARG = sys.argv[1:]; st = ARG[0]; PX, SP = int(ARG[1]), int(ARG[2]); OPEN = "open" in ARG; sys.argv = ["box.py", "empty", st, "64", "1"]
src = open("box.py").read(); exec(src[:src.index("def rd(fn)")], globals()); sys.argv = ["world.py"] + ARG
I = bpy.context.scene; PX, SP = int(ARG[1]), int(ARG[2])
for o in [o for o in I.objects if o.type == "LIGHT"]: bpy.data.objects.remove(o)
if OPEN or True:
    s2 = src[src.index("    root = link("):src.index("def spot(")].replace("\n    ", "\n"); exec(s2.strip(), globals()); root.rotation_euler = (-math.radians(103) * OPEN, 0, 0)
W = dict(d=dict(cur=((.010, .022, .075), (.10, .18, .45)), top=(.010, .014, .024), lamp=(1, .72, .42), key=(.62, .76, 1), k=2.0), r=dict(cur=((.085, .004, .014), (.60, .08, .14)), top=(.040, .012, .008), lamp=(1, .60, .30), key=(1, .82, .68), k=1.7),
         g=dict(cur=((.006, .055, .036), (.08, .40, .27)), top=(.055, .026, .012), lamp=(1, .70, .38), key=(1, .93, .78), k=1.7), p=dict(cur=((.50, .27, .20), (1, .74, .62)), top=(.62, .50, .43), lamp=(1, .76, .52), key=(1, .90, .78), k=1.7))[st]
Z = H - .02
velvet("curtain", *W["cur"], s=.5)
# table top: polished stone or wood, with veins, so the box is mirrored in it
m, b = principled("top", **{"Base Color": (*W["top"], 1), "Roughness": .16, "Coat Weight": 1., "Coat Roughness": .04, "Specular IOR Level": .5}); t = m.node_tree; N = t.nodes.new; L = t.links.new
tc = N("ShaderNodeTexCoord"); mp = N("ShaderNodeMapping"); mp.inputs["Scale"].default_value = (.035, .22, .1) if st in "rg" else (.06, .06, .06); mp.inputs["Rotation"].default_value = (0, 0, 0 if st in "rg" else .6); L(tc.outputs["Object"], mp.inputs[0]); n1 = N("ShaderNodeTexNoise"); n1.inputs["Scale"].default_value = 3; n1.inputs["Detail"].default_value = 12; n1.inputs["Distortion"].default_value = 1.6; L(mp.outputs[0], n1.inputs["Vector"])
r = N("ShaderNodeValToRGB"); e = r.color_ramp; c0 = np.array(W["top"])
if st in "rg": e.elements[0].position = .3; e.elements[0].color = (*(c0 * .45), 1); e.elements[1].position = .72; e.elements[1].color = (*(c0 * 2.1), 1)
else:
    e.elements[0].position = .0; e.elements[0].color = (*c0, 1); e.elements[1].position = 1; e.elements[0].position = .35; e.elements[1].position = .7; e.elements[1].color = (*(c0 * (.62 if st == 'p' else 1.6)), 1)
    pass
L(n1.outputs[0], r.inputs[0]); L(r.outputs[0], b.inputs["Base Color"])
mesh("table", [(-90, -70, Z), (90, -70, Z), (90, 15.5, Z), (-90, 15.5, Z), (-90, 15.9, Z - .4), (90, 15.9, Z - .4), (90, 15.9, Z - 4), (-90, 15.9, Z - 4)], [(0, 1, 2, 3), (3, 2, 5, 4), (4, 5, 6, 7)], "top")
# curtain behind: deep folds, gathered unevenly
nx, nz = 1400, 40; X = np.linspace(-85, 85, nx); ph = np.cumsum(.62 + .30 * np.sin(X * .23 + 1) + .16 * np.sin(X * .71)) * 170 / nx; rows = []
for z in np.linspace(-45, 120, nz): rows.append(np.stack([X + .5 * np.sin(ph * .5), 25 + 1.9 * np.sin(ph * 1.25 + .004 * z * np.sin(X)) + .5 * np.sin(ph * 2.9 + 1), np.full(nx, z)], 1))
loft("curtain", rows, "curtain", closed=False, smooth=180)
# a round mirror in a brass ring, leaning in the back
principled("mirror", **{"Base Color": (.9, .9, .92, 1), "Metallic": 1., "Roughness": .02}); MX, MY, MZ = -14.5, 10.5, 2.6; mt = place((MX, MY, MZ), (.30, -1, .30), (1, .3, 0)); a = np.linspace(0, 2 * pi, 120, endpoint=False); tube("ring", np.stack([5.1 * np.cos(a), 5.1 * np.sin(a), 0 * a], 1), .24, "foil", loop=True, n=20, mat=mt); lathe("glass", [(0, 0), (5.1, 0)], "mirror", mat=mt)
lathe("mf", [(0, .0), (2.6, .0), (2.6, .25), (.5, .45), (.28, 1.2), (.28, 1.3)], "foil", mat=Matrix.Translation((MX, MY - .2, Z)))
# a lamp with a glowing shade: the light in the room has a place it comes from
def em(nm, c, s): m = bpy.data.materials.new(nm); m.use_nodes = True; q = m.node_tree; q.nodes.clear(); e = q.nodes.new("ShaderNodeEmission"); e.inputs[0].default_value = (*c, 1); e.inputs[1].default_value = s; q.links.new(e.outputs[0], q.nodes.new("ShaderNodeOutputMaterial").inputs[0]); M[nm] = m
LX, LY = 16.6, 5.2; q7 = .74; em("shade", W["lamp"], 1.); q = M["shade"].node_tree; g = q.nodes.new("ShaderNodeTexCoord"); sx = q.nodes.new("ShaderNodeSeparateXYZ"); q.links.new(g.outputs["Object"], sx.inputs[0]); rr = q.nodes.new("ShaderNodeMapRange"); rr.inputs[1].default_value = 7.4 * q7; rr.inputs[2].default_value = 13 * q7; q.links.new(sx.outputs[2], rr.inputs[0]); fc = q.nodes.new("ShaderNodeFloatCurve"); cv = fc.mapping.curves[0].points; cv[0].location = (0, .55); cv[1].location = (1, .22); cv.new(.35, 1.0); fc.mapping.update(); q.links.new(rr.outputs[0], fc.inputs[1]); mu = q.nodes.new("ShaderNodeMath"); mu.operation = "MULTIPLY"; mu.inputs[1].default_value = 1.5; q.links.new(fc.outputs[0], mu.inputs[0]); q.links.new(mu.outputs[0], [n for n in q.nodes if n.type == "EMISSION"][0].inputs[1]); lathe("lampfoot", [(a * q7, b * q7) for a, b in [(0, 0), (2.5, 0), (2.5, .3), (.8, .6), (.35, 1.4), (.30, 6.3), (.9, 6.8), (.3, 7.3), (.25, 9)]], "foil", mat=Matrix.Translation((LX, LY, Z))); lathe("shade", [(4.3 * q7, 7.4 * q7), (3.1 * q7, 13.0 * q7)], "shade", mat=Matrix.Translation((LX, LY, Z)))
def glow(p, e, c, r=1.): l = bpy.data.lights.new("p", "POINT"); l.energy = e; l.color = c; l.shadow_soft_size = r; o = link(bpy.data.objects.new("p", l)); o.location = p; o.visible_camera = o.visible_glossy = False
glow((LX - 1, LY - 3.6, Z + 7.2), 5200, W["lamp"], 2.4); glow((LX + 2, LY + 9, Z + 9), 3000, W["lamp"], 2)
# the rest of the room, only ever seen in the mirror and the polish: a dark wall with three tall lit windows
em("wall", tuple(c * 1.0 for c in W["cur"][0]), .5); em("win", W["lamp"], .22); mesh("wall", [(-120, -95, -50), (120, -95, -50), (120, -95, 130), (-120, -95, 130)], [(0, 1, 2, 3)], "wall")
mesh("wall", [(-400, 60, -50), (400, 60, -50), (400, 60, 1500), (-400, 60, 1500)], [(0, 1, 2, 3)], "wall")
for x in (-58, -20, 18, 56): mesh("win", [(x - 9, -94, 0), (x + 9, -94, 0), (x + 9, -94, 62), (x - 9, -94, 62)], [(0, 1, 2, 3)], "win")
# scent bottles, half out of focus
gl = bpy.data.materials.new("cg"); gl.use_nodes = True; q = gl.node_tree.nodes["Principled BSDF"]; q.inputs["Transmission Weight"].default_value = 1; q.inputs["Roughness"].default_value = .01; q.inputs["IOR"].default_value = 1.48; q.inputs["Base Color"].default_value = (1, .86, .66, 1); M["cg"] = gl
def bottle(x, y, w, h, s=1): 
    lathe("b", [(0, 0), (w, 0), (w * 1.05, .15), (w * 1.05, h), (w * .85, h + .3), (.45, h + .45), (.45, h + .9), (0, h + .9)], "cg", mat=Matrix.Translation((x, y, Z + .01))); lathe("cap", [(0, h + .9), (.75, h + .9), (.75, h + 2.3), (.65, h + 2.4), (0, h + 2.4)], "foil", mat=Matrix.Translation((x, y, Z)))
bottle(-17.2, 1.2, 1.5, 2.9); bottle(-13.9, 3.6, 1.1, 4.2)
k = W["k"]
def spot(p, to, e, size, bl, c, r=1.2): l = bpy.data.lights.new("s", "SPOT"); l.energy = e; l.spot_size = math.radians(size); l.spot_blend = bl; l.color = c; l.shadow_soft_size = r; o = link(bpy.data.objects.new("s", l)); o.location = p; o.rotation_euler = (Vector(to) - Vector(p)).to_track_quat("-Z", "Y").to_euler(); o.visible_camera = o.visible_glossy = False
spot((-10, 3, 27), (0, 0, 0), 52000 * k, 62, 1, W["key"], 1.6); spot((-24, -6, 26), (-6, 24, 6), 60000 * k, 60, 1, W["key"], 2.5); area(18, 3, (0, -18, 10), (0, 0, 0), 500 * k, W["key"])
for o in I.objects:
    if o.type == 'LIGHT': o.visible_glossy = o.visible_transmission = False
I.cycles.samples = SP; I.cycles.max_bounces = 8; I.render.film_transparent = False; c = I.camera; c.data.lens = 54 / 2.1; I.render.resolution_x, I.render.resolution_y = PX, round(PX * (float(os.environ.get('ASP', 1)))); I.render.threads = 4; c.data.shift_y = -.0
c.data.dof.use_dof = True; c.data.dof.focus_distance = 42; c.data.dof.aperture_fstop = .8
for n_ in I.world.node_tree.nodes: pass
I.world.node_tree.nodes["Background"].inputs[1].default_value = .05 * k
I.render.image_settings.file_format = "PNG"; I.render.image_settings.color_mode = "RGB"; I.view_settings.view_transform = "AgX"; I.view_settings.look = "AgX - Medium High Contrast"; I.view_settings.exposure = .35; shoot(f"out/world_{st}{'_open' if OPEN else ''}.png")
