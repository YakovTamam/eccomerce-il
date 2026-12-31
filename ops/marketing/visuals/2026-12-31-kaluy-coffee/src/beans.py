# python beans.py : the bean at 9 roasts, one picture per light (linear exr) and its depth
import sys, time; from bean import *; from stage import *
S, cam = start(56, 1.0); S.render.image_settings.file_format = "OPEN_EXR"; S.render.image_settings.color_depth = "16"; S.view_settings.view_transform = "Raw"; S.view_settings.look = "None"; os.makedirs(HERE + "/bx", exist_ok=True)
studio(S); L = [o for o in S.objects if o.type == "LIGHT"]; G = {"key": [0], "rim": [1], "fill": [2, 3]}; bg = S.world.node_tree.nodes["Background"].inputs[1]; a, n = int(sys.argv[1]), int(sys.argv[2])
for i in list(range(9))[a::n]:
    r = i / 8; p, F, c, g, oil = bean(r); o = mesh(S, "b", p, F, skin(oil), c, g); M = pose(0); o.matrix_world = M; t = time.time()
    for k, q in G.items():
        f = f"{HERE}/bx/{i}{k}.exr"
        if os.path.exists(f): continue
        for j, l in enumerate(L): l.hide_render = j not in q
        bg.default_value = .16 if k == "fill" else 0; S.render.filepath = f; bpy.ops.render.render(write_still=True)
    # depth of the front, from the points themselves
    P = p @ np.array(M.to_3x3()).T; f = 108 / 36 * 1440; X = 720 + P[:, 0] / (10.6 - P[:, 2]) * f; Y = 540 - P[:, 1] / (10.6 - P[:, 2]) * f; Z = np.full((270, 360), -9., "f4"); np.maximum.at(Z, (np.clip(Y / 4, 0, 269).astype(int), np.clip(X / 4, 0, 359).astype(int)), P[:, 2]); np.save(f"{HERE}/bx/{i}z.npy", Z)
    bpy.data.objects.remove(o); print("DONE", i, round(time.time() - t, 1), flush=True)
