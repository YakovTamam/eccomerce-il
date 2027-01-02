# python stage.py base | parts | look out case : one lipstick in front of the mirror, in layers. Each picture is cut to its box; <name>.json says where it goes
import os; os.environ["MODE"] = "stage"; exec(open("near.py").read()); job = sys.argv[1]; K = .8
table(); mirror(); wall(); behind(104, 2, -15, blur=15); light(); base = set(bpy.data.objects); GY = MY - .55
STAND = T(0, 0, 0, .42); CAP = T(-5.3, -1.6, 0, .42); TIP = Vector((0, 0, 3.95 + 2.5 - .55 + .06))
LEAN = R(-.78, "Y") @ R(-.68, "X") @ R(-.585, "Z"); HX, HZ_ = -3.0, 9.0
HOLD = Tr(HX, GY - .06, HZ_) @ LEAN @ Matrix.Translation(-TIP)      # the same lipstick in the hand, its end on the glass
FLIP = Matrix.Translation((0, 2 * GY, 0)) @ Matrix.Diagonal((1, -1, 1, 1))
def box(obs, pad=12):
    P = []; dg = bpy.context.evaluated_depsgraph_get()
    for o in obs: P += [proj(*(o.matrix_world @ Vector(c_)))[:2] for c_ in o.evaluated_get(dg).bound_box]
    P = np.array(P); a, b = P.min(0) - pad, P.max(0) + pad; return [max(0, int(a[0])), max(0, int(a[1])), min(W, int(b[0]) + 1), min(H, int(b[1]) + 1)]
def snap(name, make, bx=None, hide=()):
    f = f"out/{name}.png"
    if os.path.exists(f) and os.path.exists(f[:-4] + ".json"): return
    B4 = set(bpy.data.objects); make(); bpy.context.view_layer.update(); new = [o for o in bpy.data.objects if o not in B4]
    bx = bx or box([o for o in new if o.visible_camera]); bx = [math.floor(v * K) / K if i < 2 else math.ceil(v * K) / K for i, v in enumerate(bx)]; frame(bx, K); shoot(f); json.dump([round(v, 2) for v in bx], open(f[:-4] + ".json", "w")); [bpy.data.objects.remove(o) for o in new if o.name in bpy.data.objects]; print("DONE", name, round(time.time() - t0), flush=True)
corner = [CAP @ Vector(p) for p in ((-.95, -1.085, .6), (-.95, -1.085, CAPH - .5), (.95, -1.085, CAPH - .5), (.95, -1.085, .6))]
json.dump(dict(text=[[round(v, 1) for v in proj(*p)[:2]] for p in corner], tip=[round(v, 1) for v in proj(HX, GY, HZ_)[:2]], glass=[round(v, 1) for v in (*proj(MX - GX, GY, GZ1)[:2], *proj(MX + GX, GY, GZ0)[:2])]), open("out/quad.json", "w"))
if job == "look":
    principled("bl", **{"Base Color": (.5, .03, .05, 1), "Roughness": .25}); k = sys.argv[3]
    for g in (STAND, HOLD): group(lambda: (lipbody(k), bullet("bl")), g)
    group(lambda: cap(k), CAP); frame(None, 1); shoot(sys.argv[2])
if job == "base": frame(None, 1); shoot("out/stage.png"); print("DONE")
if job == "parts":
    for o in base: o.visible_camera = False
    def unseen(f, g): [setattr(o, "visible_camera", False) for o in group(f, g)]
    def holed(f, g): [setattr(o, "is_holdout", True) for o in group(f, g)]
    for n, g in (("", STAND), ("h", HOLD)):
        for k in SKIN: snap(f"{n}body_{k}", lambda: (group(lambda: lipbody(k), g), unseen(lambda: bullet("bulw"), g)))
        for m in ("bulw", "bulg"): snap(n + m, lambda: (group(lambda: bullet(m), g), holed(lambda: lipbody("brass"), g)))
    for k in SKIN: snap(f"cap_{k}", lambda: group(lambda: cap(k), CAP))
    for m in ("bulw", "bulg"): snap("r" + m, lambda: (group(lambda: bullet(m), FLIP @ STAND), holed(lambda: lipbody("brass"), FLIP @ STAND)))      # the same colour once more, in the mirror
    for o in base: o.visible_camera = o.type == "MESH" and o.name[:4] != "card"
    for k in SKIN: snap(f"shl_{k}", lambda: unseen(lambda: (lipbody(k), bullet("bulw")), STAND), [1000, 500, 1950, 1800]); snap(f"shc_{k}", lambda: unseen(lambda: cap(k), CAP), [180, 440, 1180, 1800])      # what the table and the mirror show of it
