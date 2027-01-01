# every layer of a bag (white leather and black leather, so any colour can be mixed later) or one thing
import sys, json; from t import scene; from items import *
VIEW = dict(side=(5.1, 1.75), tote=(6.1, 1.95), pack=(7.7, 2.75), mini=(4.0, 1.15)); PX, N = 800, 12; os.makedirs("out", exist_ok=True); k = sys.argv[1]
def go(S, f):
    if os.path.exists(f): return
    im = S.render.image_settings; im.file_format = "OPEN_EXR"; im.color_mode = "RGBA"; im.color_depth = "16"; S.render.filepath = f; S.render.film_transparent = True; bpy.ops.render.render(write_still=True)
if k in VIEW:
    span, cz = VIEW[k]
    for i in [int(x) for x in sys.argv[2].split(",")]:
        S = scene(32, PX, span, cz); b = Bag(S, k, i / (N - 1)); obs = b.near + b.far + b.lid
        for tag, c in (("w", .8), ("b", 0.)):
            for m in b.tinted: m.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (c, c, c, 1)
            if i < N - 1: go(S, f"out/{k}_{i}_{tag}.exr")
            else:
                for nm, hid in (("back", b.near), ("front", b.far + b.lid)):
                    for o in obs: o.visible_camera = o not in hid
                    go(S, f"out/{k}_{nm}_{tag}.exr")
        if i in (0, N - 1): # its shadow on the ground
            for o in obs: o.visible_camera = False
            bpy.ops.mesh.primitive_plane_add(size=40, location=(0, 0, 0)); bpy.context.object.is_shadow_catcher = True; go(S, f"out/{k}_shadow{i and 1}.exr")
else:
    w, d, h = [v / 10 for v in SIZE[k]]; span = max(h * .82 + d * .6 + .25, w * .92 + d * .41 + .15); K = 150 if "laptop" in k else 230; S = scene(48, int(span * K), span, h / 2); globals()[k](S); go(S, f"out/i_{k}.exr"); json.dump([K, int(span * K), h / 2], open(f"out/i_{k}.json", "w"))
