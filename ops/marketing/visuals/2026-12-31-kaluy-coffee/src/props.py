# python props.py scale spp : the steel milk jug, pouring to the left from its spout, and one sugar cube at three turns
import sys; from stage import *; from bean import noise, ss
k, spp = float(sys.argv[1]), int(sys.argv[2])
def mat(c, r, m=0, **kw):
    q = bpy.data.materials.new("m"); q.use_nodes = True; b = q.node_tree.nodes["Principled BSDF"]; b.inputs["Base Color"].default_value = (*c, 1); b.inputs["Roughness"].default_value = r; b.inputs["Metallic"].default_value = m
    for a, v in kw.items(): b.inputs[a.replace("_", " ")].default_value = v
    return q
def rig(w, h, span, el=8):
    S, cam = start(spp, 1); S.render.resolution_x, S.render.resolution_y = int(w * k), int(h * k); e = math.radians(el); cam.location = (0, -13 * math.cos(e), 13 * math.sin(e)); cam.rotation_euler = (-Vector(cam.location)).to_track_quat("-Z", "Y").to_euler(); cam.data.sensor_fit = "HORIZONTAL"; cam.data.lens = 36 * 13 / span
    light(S, (-5, -2.5, 4.5), (0, 0, 0), 1.6, 520, (1, .97, .93), 5); light(S, (5.2, -1, 2.6), (0, 0, 0), .9, 380, (1, .98, .95), 5); light(S, (0, 2, 7), (0, 0, 0), 4, 420, (1, .95, .88)); light(S, (0, -8, 1), (0, 0, 0), 5, 160, (1, .95, .9), 3); return S
if "jug" in sys.argv[3]:
    S = rig(1000, 800, 4.6); t = S.world.node_tree; N = t.nodes.new; g = N("ShaderNodeNewGeometry"); x = N("ShaderNodeSeparateXYZ"); t.links.new(g.outputs["Incoming"], x.inputs[0]); r = N("ShaderNodeValToRGB"); m = N("ShaderNodeMapRange"); m.inputs[1].default_value = -1; t.links.new(x.outputs[0], m.inputs[0]); t.links.new(m.outputs[0], r.inputs[0]); e = r.color_ramp.elements; e[0].color = (.5, .48, .45, 1); e[1].color = (.4, .38, .36, 1)
    for p, c in ((.18, .7), (.30, .06), (.45, .04), (.55, .30), (.66, .05), (.80, .6)): q = e.new(p); q.color = (c, c * .96, c * .91, 1)
    t.links.new(r.outputs[0], t.nodes["Background"].inputs[0]); t.nodes["Background"].inputs[1].default_value = .8
    steel = mat((.78, .76, .73), .17, 1.); th = np.linspace(0, 2 * np.pi, 240, endpoint=False); z = np.linspace(0, 1, 90); T, V = np.meshgrid(th, z); from scipy.interpolate import PchipInterpolator; from scipy.ndimage import gaussian_filter1d; base = np.repeat(gaussian_filter1d(PchipInterpolator([0, .04, .18, .55, .80, 1], [.78, .86, .88, .80, .66, .70])(z), 5, mode="nearest")[:, None], 240, 1); a = np.abs((T - np.pi + np.pi) % (2 * np.pi) - np.pi); sp = ss(.62, 1, V) * np.exp(-(a / .30) ** 2); R = base + .34 * sp; X, Y, Z = R * np.cos(T), R * np.sin(T) * (1 - .12 * sp), V * 1.75 + .16 * sp * ss(.8, 1, V)
    gi = np.arange(X.size).reshape(X.shape); b = np.roll(gi, -1, 1); F = np.stack([gi[:-1], b[:-1], b[1:], gi[1:]], -1).reshape(-1, 4); o = mesh(S, "jug", np.stack([X, Y, Z], -1).reshape(-1, 3), F, steel); md = o.modifiers.new("t", "SOLIDIFY"); md.thickness = .035; md.offset = -1
    c = bpy.data.curves.new("h", "CURVE"); c.dimensions = "3D"; c.bevel_depth = .075; c.bevel_resolution = 6; s = c.splines.new("BEZIER"); P = [(.64, 1.52), (1.22, 1.50), (1.30, .95), (.80, .40)]; s.bezier_points.add(3)
    for q, (px, pz) in zip(s.bezier_points, P): q.co = (px, 0, pz); q.handle_left_type = q.handle_right_type = "AUTO"
    h = bpy.data.objects.new("h", c); c.materials.append(steel); S.collection.objects.link(h); h.scale = (1, 1.5, 1); bpy.ops.mesh.primitive_cylinder_add(radius=.80, depth=.03, vertices=96, location=(0, 0, .02)); f = bpy.context.object; f.data.materials.append(steel)
    # tilted about the lip, so the lip stays in the middle of the picture
    lip = Vector((-1.04, 0, 1.90)); M = Matrix.Translation((-1.84, 0, -.6)) @ Matrix.Rotation(math.radians(-62), 4, "Y") @ Matrix.Translation(-lip)
    for q in (o, h, f): q.matrix_world = M @ q.matrix_world
    S.render.filepath = HERE + "/jug.png"; bpy.ops.render.render(write_still=True); print("JUG")
if "cube" in sys.argv[3]:
    S = rig(900, 300, 6.6, 20); w = mat((.93, .92, .89), .55, Subsurface_Weight=.3)
    for i, a in enumerate(((12, 20, 25), (48, 35, 60), (-25, 55, 15))):
        bpy.ops.mesh.primitive_cube_add(size=1.15); o = bpy.context.object; o.location = ((i - 1) * 2.2, 0, 0); m = o.modifiers.new("b", "BEVEL"); m.width = .07; m.segments = 3; q = o.modifiers.new("s", "SUBSURF"); q.subdivision_type = "SIMPLE"; q.levels = q.render_levels = 6; tx = bpy.data.textures.new("n", "VORONOI"); tx.noise_scale = .055; d = o.modifiers.new("d", "DISPLACE"); d.texture = tx; d.strength = .035; d.texture_coords = "LOCAL"; o.rotation_euler = [math.radians(v) for v in a]; o.data.materials.append(w)
    S.render.filepath = HERE + "/cube.png"; bpy.ops.render.render(write_still=True); print("CUBE")
