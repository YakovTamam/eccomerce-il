# Studio shared by every film of the coffee site: camera 4:3, transparent ground, one look
HERE = "/tmp/claude-0/s/083722314910/scratchpad/coffee"
import bpy, math, numpy as np, os
from mathutils import Vector, Matrix
def start(spp, k=1.0):
    bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; S.render.engine = "CYCLES"; c = S.cycles; c.device = "CPU"; c.samples = spp; c.use_adaptive_sampling = True; c.adaptive_threshold = .02; c.use_denoising = True; c.denoiser = "OPENIMAGEDENOISE"; c.max_bounces = 10; c.transparent_max_bounces = 12; c.sample_clamp_indirect = 6
    S.render.film_transparent = True; c.film_transparent_glass = True; S.render.resolution_x, S.render.resolution_y = int(1440 * k), int(1080 * k); S.render.threads_mode = "FIXED"; S.render.threads = int(os.environ.get("CYT", 4)); S.render.use_persistent_data = True; S.render.image_settings.file_format = "PNG"; S.render.image_settings.color_mode = "RGBA"; S.view_settings.view_transform = "AgX"; S.view_settings.look = "AgX - Medium High Contrast"
    w = bpy.data.worlds.new("w"); S.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = (.9, .93, 1, 1); w.node_tree.nodes["Background"].inputs[1].default_value = .16
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam")); S.collection.objects.link(cam); S.camera = cam; cam.data.lens = 108; cam.location = (0, 0, 10.6); return S, cam
def light(S, at, to, size, e, col=(1, 1, 1), sy=None):
    d = bpy.data.lights.new("l", "AREA"); d.energy = e; d.color = col; d.size = size; d.shape = "RECTANGLE"; d.size_y = sy or size; o = bpy.data.objects.new("l", d); S.collection.objects.link(o); o.location = at; o.rotation_euler = (Vector(to) - Vector(at)).to_track_quat("-Z", "Y").to_euler(); return o
def mesh(S, name, V, F, mat=None, col=None, rough=None):
    d = bpy.data.meshes.new(name); V = np.asarray(V, "f4"); F = np.asarray(F, "i4"); d.vertices.add(len(V)); d.vertices.foreach_set("co", V.ravel()); d.loops.add(F.size); d.loops.foreach_set("vertex_index", F.ravel()); d.polygons.add(len(F)); d.polygons.foreach_set("loop_start", np.arange(0, F.size, F.shape[1], dtype="i4")); d.update(calc_edges=True)
    if col is not None: d.attributes.new("col", "FLOAT_COLOR", "POINT").data.foreach_set("color", np.column_stack([col, np.ones(len(col))]).astype("f4").ravel())
    if rough is not None: d.attributes.new("rgh", "FLOAT", "POINT").data.foreach_set("value", rough)
    if mat: d.materials.append(mat)
    d.shade_smooth(); o = bpy.data.objects.new(name, d); S.collection.objects.link(o); return o
def skin(oil=0.):
    m = bpy.data.materials.new("bean"); m.use_nodes = True; t = m.node_tree; b = t.nodes["Principled BSDF"]; a = t.nodes.new("ShaderNodeAttribute"); a.attribute_name = "col"; r = t.nodes.new("ShaderNodeAttribute"); r.attribute_name = "rgh"; t.links.new(a.outputs["Color"], b.inputs["Base Color"]); t.links.new(r.outputs["Fac"], b.inputs["Roughness"]); b.inputs["Coat Weight"].default_value = .45 * oil; b.inputs["Coat Roughness"].default_value = .20; b.inputs["Specular IOR Level"].default_value = .45; b.inputs["Subsurface Weight"].default_value = .06; b.inputs["Subsurface Radius"].default_value = (.05, .03, .02); return m
def studio(S):
    light(S, (-4.2, 4.6, 5.2), (0, 0, 0), 3.4, 620, (1, .95, .88), 2.2); light(S, (5.2, 1.0, 1.2), (0, 0, 0), .9, 330, (1, .97, .93), 4.5); light(S, (0, -5.5, 2.5), (0, 0, 0), 4, 90, (1, .9, .8), 1.6); light(S, (-3.5, -1.5, -3.5), (0, 0, 0), 2, 260, (1, .93, .85), 3)
def pose(yaw): return Matrix.Rotation(math.radians(yaw), 4, "Y") @ Matrix.Rotation(math.radians(-24), 4, "X") @ Matrix.Rotation(math.radians(33), 4, "Z")
