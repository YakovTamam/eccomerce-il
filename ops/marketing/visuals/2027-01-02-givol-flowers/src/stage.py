# python stage.py base | stems <kinds..> | paper <kinds..> | rest : the layers of one bouquet on the table. Each picture is cut to its box; stage.json says where it goes
import sys
import os, glob; os.environ["MODE"] = "stage"; job = sys.argv[1] if "sys" in globals() else __import__("sys").argv[1]
if job != "base": os.environ["BARE"] = "1"
exec(open("room.py").read()); from pack import *
papers(); K = float(os.environ.get("K", .62)); base = set(bpy.data.objects)
def hide(): [setattr(o, "visible_camera", False) for o in base]; rb.film_transparent = True; rb.image_settings.color_mode = "RGBA"
def box(obs, pad=26):
    P = []; dg = bpy.context.evaluated_depsgraph_get()
    for o in obs: P += [proj(*(o.matrix_world @ Vector(c)))[:2] for c in o.evaluated_get(dg).bound_box]
    P = np.array(P); a, b = P.min(0) - pad, P.max(0) + pad; return [max(0, int(a[0])), max(0, int(a[1])), min(1740, int(b[0]) + 1), min(1800, int(b[1]) + 1)]
def snap(name, make, bx=None, keep=False):
    f = f"out/{name}.png"
    if os.path.exists(f): return
    B4 = set(bpy.data.objects); make(); bpy.context.view_layer.update(); new = [o for o in bpy.data.objects if o not in B4 and o.type in ("MESH",)]
    if new:
        bx = bx or box([o for o in new if o.visible_camera]); w_, h_ = W * K, H * K; bx = [math.floor(bx[0] * K) / K, math.floor(bx[1] * K) / K, math.ceil(bx[2] * K) / K, math.ceil(bx[3] * K) / K]; frame(bx, K); shoot(f); json.dump([round(q, 2) for q in bx], open(f[:-4] + ".json", "w"))
    for o in [o for o in bpy.data.objects if o not in B4]: bpy.data.objects.remove(o)
    print("DONE", name, round(time.time() - t0), flush=True)
def nogobo(): [bpy.data.objects.remove(o) for o in list(bpy.data.objects) if o.name.startswith("gobo")]
def catcher(): o = mesh("sc", [(-60, -45, .02), (70, -45, .02), (70, 46, .02), (-60, 46, .02)], [(0, 1, 2, 3)], "dark"); o.is_shadow_catcher = True; return o
if job == "base": spool(-22, -7, .2); snips(-5, -19, 1.2); frame([0, 0, W, H], 1); shoot("out/stage.png"); print("DONE")
if job == "stems":
    hide()
    for k in sys.argv[2:]:
        for i in range(13): snap(f"{k}_{i}", lambda: stem(k, i))
T_ = [0, .12, .25, .38, .5, .62, .74, .87, 1.]
if job == "paper":
    hide()
    for m in sys.argv[2:]:
        for i, t in enumerate(T_): [snap(f"p_{m}_{i}_{s}", lambda: paper(m, t, s), [330, 560, 1370, 1560]) for s in "bf"]
        for i, t in enumerate((.25, .5, .7, .85, 1.)): snap(f"b_{m}_{i}", lambda: bow("r_" + m, t), [640, 1020, 1060, 1480])
if job == "rest":
    hide(); snap("jug", lambda: jug("gl_cream")); snap("jugf", lambda: front("gl_cream"))
    nogobo(); base = {o for o in bpy.data.objects}
    def sh(f):
        def g(): catcher(); B = set(bpy.data.objects); f(); [setattr(o, "visible_camera", False) for o in bpy.data.objects if o not in B]
        return g
    full = lambda: [stem(f, i) for f, i in RECIPE["carmel"]]; A = [300, 1000, 2500, 1800]
    snap("sh_jug", sh(lambda: (jug("gl_cream"), full())), A); snap("sh_tied", sh(lambda: (full(), paper("kraft", 1, "b"), paper("kraft", 1, "f"))), A); snap("sh_empty", sh(lambda: jug("gl_cream")), A)
    g = T(15.5, -7, 0, -.16) @ R(-.30, "X") @ Tr(0, 0, 4.45) @ R(pi / 2, "X"); w_, h_ = 13.2, 8.8
    def cd(): catcher(); card(g, w_, h_); tube("pk", [(15.9, -4.9, 6.4), (17.2, 1.5, .1)], .22, "oak")
    q = [proj(*(g @ Vector((x * w_ / 2, y * h_ / 2, .08))))[:2] for x, y in ((-1, 1), (1, 1), (1, -1), (-1, -1))]; json.dump([[round(a, 1) for a in p] for p in q], open("out/quad.json", "w")); snap("card", cd, [1080, 1080, 2100, 1680])
