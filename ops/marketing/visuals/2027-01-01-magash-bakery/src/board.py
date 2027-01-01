# python board.py <out.png> <width> <spp> <name> : one thing on the baker's table. Names: sour_{1|h}_{0|a|b}, bag_{1|h}, chal_{sesame|poppy|plain}, cro, cin, pan, coo, rug, tah
import sys; from stage import *; import items as I
OUT, W, SPP, NAME = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4]; S, cam = start(SPP); S.render.resolution_x, S.render.resolution_y = W, int(W * .5625); S.render.film_transparent = False; S.render.image_settings.color_mode = "RGB"; S.cycles.max_bounces = 7
m = bpy.data.materials.new('stone'); m.use_nodes = True; t = m.node_tree; b = t.nodes['Principled BSDF']; N = t.nodes.new; g = N('ShaderNodeNewGeometry'); n = N('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = .55; n.inputs['Detail'].default_value = 10; n.inputs['Roughness'].default_value = .62; t.links.new(g.outputs['Position'], n.inputs['Vector']); rr = N('ShaderNodeValToRGB'); e = rr.color_ramp.elements; e[0].position = .36; e[0].color = (.50, .445, .35, 1); e[1].position = .66; e[1].color = (.70, .645, .54, 1); t.links.new(n.outputs['Fac'], rr.inputs[0]); t.links.new(rr.outputs[0], b.inputs['Base Color']); b.inputs['Roughness'].default_value = .42; f = N('ShaderNodeTexNoise'); f.inputs['Scale'].default_value = 9; f.inputs['Detail'].default_value = 8; t.links.new(g.outputs['Position'], f.inputs['Vector']); bp = N('ShaderNodeBump'); bp.inputs['Strength'].default_value = .12; bp.inputs['Distance'].default_value = .02; t.links.new(f.outputs['Fac'], bp.inputs['Height']); t.links.new(bp.outputs[0], b.inputs['Normal'])
box_ = bpy.ops.mesh.primitive_plane_add(size=80); bpy.context.object.data.materials.append(m); q = np.random.default_rng(2); y = -5
root = bpy.data.objects.new("root", None); S.collection.objects.link(root); p = NAME.split("_"); k = p[0]
def put(obs, x=0, y=0, yaw=0, s=1, rot=None, z=0):
    e = bpy.data.objects.new("e", None); S.collection.objects.link(e); e.parent = root; e.location = (x, y, z); e.rotation_euler = rot or (0, 0, yaw); e.scale = (s,) * 3
    for o in obs: o.parent = e
yaw, s, z = -.3, 1, .35
if k == "sour":
    L = 1.28; a, b = (-L, L) if p[1] == "1" else (-L, .02); yaw = -.35 if NAME == "sour_1_0" else -.80; s = 1.12
    if p[2] == "0": put(I.sourdough(S, None if p[1] == "1" else (-9, .02)))
    else:
        d = .20 if p[2] == "a" else .125; I.LOD = 2; edges = np.arange(b - (.34 if p[1] == '1' else .03), a, -d); n = len(edges); lean = 1; I.DEEP = .045; g = .035
        for i, e in enumerate(edges):   # from the near end inwards; the first ones lean over
            lo = max(e - d, a)
            if e - a < d * .7: continue
            obs = I.sourdough(S, (lo if e - 1.7 * d > a else -9, e)); u = max(0, lean - i); off = -g * i + .0
            if u: E_ = bpy.data.objects.new("h", None); S.collection.objects.link(E_); E_.parent = root; E_.location = (lo + off + .10 * u * u + .06 * u, 0, 0); E_.rotation_euler = (0, math.radians((0, 24, 52)[u]), 0); [(setattr(o, "parent", E_), setattr(o, "location", (-lo, 0, 0))) for o in obs]
            else: put(obs, x=off)
        root.location.x = .12 if p[1] == '1' else .35
elif k == "bag": s = .80; yaw = -.42; put(I.baguette(S, None if p[1] == "1" else (-9, -.02)), x=0 if p[1] == "1" else 1.2); yaw = -.42 if p[1] == "1" else -.62; s = .72 if p[1] == "1" else 1.05; root.location.x = .10 if p[1] == "1" else 0
elif k == "chal": s = .98; yaw = -.32; put(I.challah(S, None if p[1] == "plain" else p[1]))
elif k == "cro": s = 1.25; put(I.croissant(S, 2), yaw=.1)
elif k == "pan": s = 1.55; put(I.painchoc(S, 1)); yaw = -.75
elif k == "cin": s = 1.6; put(I.cinnamon(S, 2), yaw=1)
elif k == "coo": I.LOD = 1; s = 1.7; put(I.cookie(S, 1), -.42, .05); put(I.cookie(S, 2), .46, .28, 1); put(I.cookie(S, 3), .20, -.40, 2, rot=(0, math.radians(0), 2)); yaw = 0
elif k == "rug": s = 1.9; put(I.rugelach(S, 1), -.40, .12, .5); put(I.rugelach(S, 2), .36, .34, -.3); put(I.rugelach(S, 3), .22, -.34, .2); yaw = 0
elif k == "tah": s = 2.0; put(I.tahini(S, 1), -.40, .08); put(I.tahini(S, 2), .30, .32); put(I.tahini(S, 3), .22, -.34); yaw = 0
root.rotation_euler = (0, 0, yaw); root.scale = (s,) * 3
a = math.radians(36); d = 7.7; T = Vector((0, .05, .42)); cam.location = T + Vector((0, -d * math.cos(a), d * math.sin(a))); cam.rotation_euler = (T - cam.location).to_track_quat("-Z", "Y").to_euler(); cam.data.lens = 52; cam.data.sensor_width = 36; cam.data.shift_x = .165; cam.data.dof.use_dof = True; cam.data.dof.focus_distance = d - .5; cam.data.dof.aperture_fstop = .55
light(S, (-5.2, 3.4, 4.6), (0, 0, .3), 2.6, 560, (1, .92, .80)); light(S, (5, -3, 4), (0, 0, .3), 4, 130, (.90, .95, 1)); light(S, (-2, -6, 3), (0, 0, .3), 4, 60)
S.view_settings.exposure = .42; S.render.filepath = os.path.abspath(OUT); bpy.ops.render.render(write_still=True)
