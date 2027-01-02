# python stage.py base | parts | look : one pair on a block of driftwood, in layers. Each picture is cut to its box; <name>.json says where it goes
import os; os.environ["MODE"] = "stage"; exec(open("near.py").read()); job = sys.argv[1]; K = .8; Z0 = 3.0
SHAPES, COLS = ("round", "square", "cat", "drop"), ("black", "tort", "honey", "green"); counter(-42, 17, 10)
rbox(19.5, 15.5, Z0, "drift", T(0, 6.0, 0), .5, 4)
if job in ("base", "look"): awning(-14, 18.2, 18, 5.4); shell(T(-12.5, -5, 0, .5), .8); shell(T(14.5, -2, 0, -.6), 1.); sand(700, -16, 24, -14, -4, 3)
light(); base = set(bpy.data.objects); G0 = T(0, 0, Z0)
q = {}
for k in SHAPES: P, (Rr, Rl), xm, hz = plate(k); up = -P.bounds[1]; q[k] = [[round(v, 1) for v in proj(s * Rr.centroid.x, 0, Z0 + up + Rr.centroid.y)[:2]] for s in (-1, 1)]
CW, CD_, CHH = 6.7, 4.3, 2.6; CG = T(.05, -11.5, 0, .03)
def case(m): rbox(CW * 2, CD_ * 2 * .55, CHH, m, CG, 1.1, 8); tube("seam", [(x, -CD_ * .55 - .02, CHH * .62) for x in np.linspace(-CW + 1.1, CW - 1.1, 40)], .035, "cream", n=6, mat=CG); disc(.34, .16, "gold", CG @ Tr(0, -CD_ * .55 + .02, CHH * .62) @ R(pi / 2, "X"), .05, 32)
for n_, c_ in (("c_sand", (.50, .33, .18)), ("c_coral", (.56, .12, .06)), ("c_navy", (.02, .06, .13))): m, b = principled(n_, **{"Base Color": (*c_, 1), "Roughness": .55}); N, L, b = nodes(m); v = N("ShaderNodeTexVoronoi"); v.inputs["Scale"].default_value = 7; L(coords(N, L), v.inputs["Vector"]); bump(N, L, v.outputs["Distance"], b, .35, .05)
json.dump(dict(eyes=q, text=[[round(v, 1) for v in proj(*(CG @ Vector(p)))[:2]] for p in ((-5, -CD_ * .55 - .02, 1.24), (5, -CD_ * .55 - .02, 1.24), (5, -CD_ * .55 + .12, .36), (-5, -CD_ * .55 + .12, .36))]), open("out/quad.json", "w"))
if job == "look": group(lambda: (glasses(sys.argv[3], sys.argv[4]), lenses(sys.argv[3], "lensg")), G0); case("c_coral"); frame(None, 1); shoot(sys.argv[2])
if job == "base": frame(None, 1); shoot("out/near_stage.png"); print("DONE")
def box(obs, pad=12):
    P = []; dg = bpy.context.evaluated_depsgraph_get()
    for o in obs: P += [proj(*(o.matrix_world @ Vector(c_)))[:2] for c_ in o.evaluated_get(dg).bound_box]
    P = np.array(P); a, b = P.min(0) - pad, P.max(0) + pad; return [max(0, int(a[0])), max(0, int(a[1])), min(W, int(b[0]) + 1), min(H, int(b[1]) + 1)]
def snap(name, make, bx=None, hide=()):
    f = f"out/{name}.png"
    if os.path.exists(f) and os.path.exists(f[:-4] + ".json"): return
    B4 = set(bpy.data.objects); make(); bpy.context.view_layer.update(); new = [o for o in bpy.data.objects if o not in B4]
    bx = bx or box([o for o in new if o.visible_camera]); bx = [math.floor(v * K) / K if i < 2 else math.ceil(v * K) / K for i, v in enumerate(bx)]; frame(bx, K); shoot(f); json.dump([round(v, 2) for v in bx], open(f[:-4] + ".json", "w")); [bpy.data.objects.remove(o) for o in new if o.name in bpy.data.objects]; print("DONE", name, round(time.time() - t0), flush=True)
if job == "parts":
    top = T(0, 0, Z0); dof.use_dof = False
    for o in base: o.visible_camera = False
    def unseen(f, g): [setattr(o, "visible_camera", False) for o in group(f, g)]
    for k in SHAPES:
        for c_ in COLS: snap(f"f_{k}_{c_}", lambda: (group(lambda: glasses(k, c_, what=("front",)), G0), unseen(lambda: glasses(k, c_, what=("temples",)), G0))); snap(f"t_{k}_{c_}", lambda: (group(lambda: glasses(k, c_, what=("temples",)), G0), unseen(lambda: glasses(k, c_, what=("front",)), G0)))
        snap(f"m_{k}", lambda: group(lambda: lenses(k, "maskw"), G0))
    for c_ in ("sand", "coral", "navy"): snap(f"c_{c_}", lambda: case("c_" + c_))
    for o in base:
        if o.type == "MESH": o.visible_camera = True; o.is_shadow_catcher = True
    SB = [60, 1060, 2100, 1800]
    for k in SHAPES: snap(f"sh_{k}", lambda: (unseen(lambda: glasses(k, "tort"), G0), unseen(lambda: lenses(k, "lensg"), G0)), SB)
    snap("sh_case", lambda: unseen(lambda: case("c_sand"), I4), SB)
