# node: card.py <k> <spp> names -> r/p_<name>.png : each plant alone, for the list and the bag
import sys; sys.path.insert(0, "."); from plants import *
k, spp, names = float(sys.argv[1]), int(sys.argv[2]), sys.argv[3:]
for n in names:
    S, cam = start(spp); S.render.resolution_x, S.render.resolution_y = int(1000 * k), int(1300 * k); w = S.world.node_tree.nodes["Background"]; w.inputs[0].default_value = (.95, .98, 1, 1); w.inputs[1].default_value = .55
    light(S, (-2.6, -1.6, 2.6), (0, 0, .6), 1.6, 130, (1, .96, .88)); light(S, (2.6, -1.0, 1.2), (0, 0, .6), 1.5, 28, (.9, .95, 1)); light(S, (.5, 2.6, 2.4), (0, 0, .7), 1.4, 60)
    m = bpy.data.materials.new("pot"); m.use_nodes = True; b = m.node_tree.nodes["Principled BSDF"]; b.inputs["Base Color"].default_value = (.78, .77, .74, 1); b.inputs["Roughness"].default_value = .55
    _, pt, H = plant(S, n, m); cam.data.lens = 85; cam.data.sensor_width = 36; cam.data.sensor_fit = "HORIZONTAL"; d = (H * 1.10 / 1.3) * 85 / 36 * 1.0; d = max(d, 1.9 if H < .8 else d); cam.location = (0, -d, H * .5 + d * .20); cam.rotation_euler = (Vector((0, 0, H * .5)) - Vector(cam.location)).to_track_quat("-Z", "Y").to_euler()
    S.render.filepath = os.path.abspath(f"r/p_{n}.png"); bpy.ops.render.render(write_still=True)
    # the pot alone, so that its colour can change
    for o in [o for o in S.objects if o.type == "MESH"]:
        e = bpy.data.materials.new("e"); e.use_nodes = True; N = e.node_tree.nodes; N.clear(); q = N.new("ShaderNodeEmission"); c = 1. if o is pt else 0.; q.inputs[0].default_value = (c, c, c, 1); u = N.new("ShaderNodeOutputMaterial"); e.node_tree.links.new(q.outputs[0], u.inputs[0])
        for j in range(len(o.data.materials)): o.data.materials[j] = e
    S.view_settings.view_transform = "Raw"; S.view_settings.look = "None"; S.cycles.samples = 16; S.cycles.use_denoising = False; S.render.filepath = os.path.abspath(f"r/p_{n}_pot.png"); bpy.ops.render.render(write_still=True)
