# python stage.py base | parts | sh : one bicycle on the floor, part by part. Each picture is cut to its box; <name>.json says where it goes
import os, sys; os.environ["MODE"] = "stage"; job = sys.argv[1]
if job != "base": os.environ["BARE"] = "1"
exec(open("room.py").read()); K = float(os.environ.get("K", .8)); base = set(bpy.data.objects); G0 = T(0, 0, 0, -.24) @ Tr(-52, 0)
def box(obs, pad=14):
    P = []; dg = bpy.context.evaluated_depsgraph_get()
    for o in obs: P += [proj(*(o.matrix_world @ Vector(c_)))[:2] for c_ in o.evaluated_get(dg).bound_box]
    P = np.array(P); a, b = P.min(0) - pad, P.max(0) + pad; return [max(0, int(a[0])), max(0, int(a[1])), min(1800, int(b[0]) + 1), min(1800, int(b[1]) + 1)]
def snap(name, make, bx=None):
    f = f"out/{name}.png"
    if os.path.exists(f): return
    B4 = set(bpy.data.objects); make(); bpy.context.view_layer.update(); new = [o for o in bpy.data.objects if o not in B4]; [setattr(o, "matrix_world", G0 @ o.matrix_world) for o in new if not o.is_shadow_catcher]; bpy.context.view_layer.update()
    bx = bx or box(new); bx = [math.floor(bx[0] * K) / K, math.floor(bx[1] * K) / K, math.ceil(bx[2] * K) / K, math.ceil(bx[3] * K) / K]; frame(bx, K); shoot(f); json.dump([round(q, 2) for q in bx], open(f[:-4] + ".json", "w")); [bpy.data.objects.remove(o) for o in new]; print("DONE", name, round(time.time() - t0), flush=True)
if job == "base": frame([0, 0, W, H], 1); shoot("out/stage.png"); print("DONE")
else: [setattr(o, "visible_camera", False) for o in base]; rb.film_transparent = True; rb.image_settings.color_mode = "RGBA"
if job == "parts":
    for sh in ("classic", "step"):
        for co in PAINT: [snap(f"f_{sh}_{co}_{s}", lambda: frame_(sh, co, s)) for s in "bf"]
    for co in PAINT: snap(f"fen_{co}", lambda: fenders(co))
    for ty in TYRES: [snap(f"w_{ty}_{e}", lambda: wheel(ty, e)) for e in "rf"]
    for k in ("city", "flat", "drop"): snap(f"bar_{k}", lambda: bar(k))
    for k in ("brown", "black"): snap(f"sad_{k}", lambda: saddle(k))
    snap("drive", drive); snap("rack", rack); snap("basket", basket); snap("lamp", lamp)
if job == "low": c0, c1 = np.array(hx(47)) + (9.2, 1.6), np.array(hx(25)) + (5.5, 1.); snap("lamp_low", lambda: group(lamp, Tr(c1[0] - c0[0], -7.6, c1[1] - c0[1])))    # under the basket, on the blade of the fork
if job == "sh":     # the shadow on the floor, without the bars of the window: those are on the floor already
    gb = [o for o in base if o.name.startswith("gobo")]; base -= set(gb); [bpy.data.objects.remove(o) for o in gb]; rb.image_settings.color_mode = "RGBA"; [setattr(o, "is_shadow_catcher", True) for o in base if o.name.startswith("fl")]; [setattr(o, "visible_camera", True) for o in base if o.name.startswith("fl")]
    def sh(ex):
        B = set(bpy.data.objects); q = dict(READY["namal"], ex=ex); bike(q, I4); [setattr(o, "visible_camera", False) for o in set(bpy.data.objects) - B]
    snap("sh_0", lambda: sh([]), [0, 1150, 2880, 1800]); snap("sh_1", lambda: sh(["basket", "rack", "fen"]), [0, 1150, 2880, 1800])
q = lambda p: [round(v, 2) for v in proj(*(G0 @ Vector(p)))[:2]]; json.dump({e: [q(V3(*c_)), q(V3(c_[0] + 33.4, c_[1])), q(V3(c_[0], c_[1] + 33.4))] for e, c_ in (("r", AX), ("f", FX))}, open("out/axle.json", "w"))
