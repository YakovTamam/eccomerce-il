import json; from room import *
bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; m = bpy.data.materials.new("w"); out = {}
for n in PLANTS:
    obs, pt, _ = plant(S, n, m); V = []
    for o in obs + [pt]: a = np.empty(len(o.data.vertices) * 3, "f4"); o.data.vertices.foreach_get("co", a); a = a.reshape(-1, 3); a = a[:: max(1, len(a) // 700)]; V.append(np.c_[a, np.ones(len(a))] @ np.array(o.matrix_world).T)
    V = np.concatenate(V)[:, :3]; out[n] = {sp: {f"{f}{i}": round(float(through(V + [x, y, 0], ray(f, h)).mean()), 3) for f in HOURS for i, h in enumerate(HOURS[f])} for sp, (x, y) in SPOTS.items()}
    for o in obs + [pt]: bpy.data.objects.remove(o, do_unlink=True)
json.dump(out, open("lit.json", "w"))
