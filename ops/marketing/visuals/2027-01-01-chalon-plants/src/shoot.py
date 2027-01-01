# node: shoot.py empty | shoot.py <plant> ...   -> out/*.npz-like exr crops + facts
import sys, json; from room import *; from bpy_extras.object_utils import world_to_camera_view as wc
KS, KD, WW = 1., float(os.environ.get("KD", .6)), sys.argv[1:]; SKY, SUN = int(os.environ.get("SKY", 48)), int(os.environ.get("SUN", 12)); os.makedirs("out", exist_ok=True); R_ = Room(1, 32); S = R_.S; only = os.environ.get("ONLY", "").split()
def view(k, spp, box=None):
    S.render.resolution_x, S.render.resolution_y = round(W * k), round(H * k); S.cycles.samples = spp; S.render.use_border = S.render.use_crop_to_border = box is not None
    if box: S.render.border_min_x, S.render.border_min_y, S.render.border_max_x, S.render.border_max_y = box
def bbox(P, pad=.012):
    bpy.context.view_layer.update(); Q = np.array([wc(S, R_.cam, Vector(p))[:3] for p in P]); Q = Q[Q[:, 2] > .05]; a, b = np.clip(Q[:, :2].min(0) - pad, 0, 1), np.clip(Q[:, :2].max(0) + pad, 0, 1); g = 30; return [math.floor(a[0] * W / g) * g / W, math.floor(a[1] * H / g) * g / H, min(1, math.ceil(b[0] * W / g) * g / W), min(1, math.ceil(b[1] * H / g) * g / H)]
def shot(f, box=None): done = os.path.exists(f); done or (R_.shot(f)); return box
todo = [(f, i, h) for f in HOURS for i, h in enumerate(HOURS[f])]
if WW[0] == "empty":
    view(KS, 96); R_.sky(); shot("out/sky.exr"); view(KD, 32)
    for f, i, h in todo: R_.sun(ray(f, h)); shot(f"out/sun_{f}{i}.exr")
    json.dump({k: [round(wc(S, R_.cam, Vector((x, y, 0)))[0], 4), round(1 - wc(S, R_.cam, Vector((x, y, 0)))[1], 4)] for k, (x, y) in SPOTS.items()}, open("out/spots.json", "w")); sys.exit()
white = bpy.data.materials.new("potw"); white.use_nodes = True; b = white.node_tree.nodes["Principled BSDF"]; b.inputs["Base Color"].default_value = (.75, .74, .71, 1); b.inputs["Roughness"].default_value = .5
for n in WW:
    obs, pt, top = plant(S, n, white); obs = obs + [pt]; base = [o.matrix_world.copy() for o in obs]; V = []
    for o in obs: a = np.empty(len(o.data.vertices) * 3, "f4"); o.data.vertices.foreach_get("co", a); a = a.reshape(-1, 3); a = a[:: max(1, len(a) // 700)]; V.append(np.c_[a, np.ones(len(a))] @ np.array(o.matrix_world).T)
    V = np.concatenate(V)[:, :3]; facts = {}
    for sp, (x, y) in SPOTS.items():
        if only and sp not in only: continue
        for o, m in zip(obs, base): o.matrix_world = Matrix.Translation((x, y, .003)) @ m
        P = V + [x, y, 0]; rim = np.array([[x + .55 * math.cos(a), y + .55 * math.sin(a), 0] for a in np.linspace(0, 6.28, 16)]); box = bbox(np.r_[P, np.clip(rim, [XL, YF, 0], [XR, Y1, 1])]); view(KS, SKY, box); R_.sky(); shot(f"out/{n}_{sp}_sky.exr"); fact = dict(sky=box, sun={}, lit={}); facts[sp] = fact
        # the pot alone, as a mask
        hid = [o for o in S.objects if o.type == "MESH" and o not in obs]; 
        em = bpy.data.materials.get("em") or bpy.data.materials.new("em"); bk = bpy.data.materials.get("bk") or bpy.data.materials.new("bk")
        for m, c in ((em, 1), (bk, 0)): m.use_nodes = True; N = m.node_tree.nodes; N.clear(); e = N.new("ShaderNodeEmission"); e.inputs[0].default_value = (c, c, c, 1); u = N.new("ShaderNodeOutputMaterial"); m.node_tree.links.new(e.outputs[0], u.inputs[0])
        if not os.path.exists(f"out/{n}_{sp}_pot.exr"):
            keep = [(o, [s.material for s in o.material_slots]) for o in S.objects if o.type == "MESH"]; keepm = [(o.data, list(o.data.materials)) for o, _ in keep]
            for o, _ in keep:
                for j in range(len(o.data.materials)): o.data.materials[j] = em if o is pt else bk
            view(KS, 16, box); dn = S.cycles.use_denoising; S.cycles.use_denoising = False; mb = S.cycles.max_bounces; S.cycles.max_bounces = 0; R_.sun((1, 0, -1)); R_.sunl.hide_render = True; R_.shot(f"out/{n}_{sp}_pot.exr"); S.cycles.use_denoising = dn; S.cycles.max_bounces = mb
            for d, ms in keepm:
                for j, m in enumerate(ms): d.materials[j] = m
        for f, i, h in todo:
            d = ray(f, h); see = through(P, d); Q = P if see.mean() < .01 else np.r_[P, lands(P[see], d)]; bx = bbox(Q); fact["lit"][f"{f}{i}"] = round(float(see.mean()), 3); fact["sun"][f"{f}{i}"] = bx; view(KD, SUN if see.any() else 8, bx); R_.sun(d); shot(f"out/{n}_{sp}_{f}{i}.exr")
        json.dump(facts, open(f"out/{n}{'_' + '-'.join(only) if only else ''}.json", "w"))
    for o in obs: bpy.data.objects.remove(o, do_unlink=True)
