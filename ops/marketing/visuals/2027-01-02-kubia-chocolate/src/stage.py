# python stage.py base | parts | open : one bar on a walnut board, layer by layer, and a square that breaks. Each picture is cut to its box; <name>.json says where it goes
import os, sys; os.environ["MODE"] = "stage"; job = sys.argv[1]
if job not in ("base", "look"): os.environ["BARE"] = "1"
exec(open("room.py").read()); K = float(os.environ.get("K", .8)); TILT = math.radians(30); BG0 = set(bpy.data.objects)
G0 = Tr(0, -4.5, 1.9) @ R(TILT, "X") @ Tr(0, 5.4, 0)          # where the bar lies
group(lambda: (rbox(18.6, 14.6, 1.1, "walnut2", Tr(0, .6, -1.12), .3, 4), rbox(18.6, .9, 1.9, "walnut2", Tr(0, -6.35, -1.12), .25, 4)), G0); rbox(15, 1.2, 6.6, "walnut2", T(0, 4.6, 0), .2, 2)
if job in ("base", "look"): scatter(-15.5, -4.5, "hhphh", 4, 3.2); scatter(15, -5.5, "rrphr", 9, 3.); scatter(18, 5, "hhh", 3, 2)
base = set(bpy.data.objects)
def box(obs, pad=12):
    P = []; dg = bpy.context.evaluated_depsgraph_get()
    for o in obs: P += [proj(*(o.matrix_world @ Vector(c_)))[:2] for c_ in o.evaluated_get(dg).bound_box]
    P = np.array(P); a, b = P.min(0) - pad, P.max(0) + pad; return [max(0, int(a[0])), max(0, int(a[1])), min(W, int(b[0]) + 1), min(H, int(b[1]) + 1)]
def snap(name, make, bx=None, g=G0, k=None):
    f = f"out/{name}.png"; k = k or K
    if os.path.exists(f) and os.path.exists(f[:-4] + ".json"): return
    B4 = set(bpy.data.objects); make(); bpy.context.view_layer.update(); new = [o for o in bpy.data.objects if o not in B4]
    if g is not None: [setattr(o, "matrix_world", g @ o.matrix_world) for o in new]; bpy.context.view_layer.update()
    bx = bx or box([o for o in new if o.visible_camera and not o.is_holdout]); bx = [math.floor(bx[0] * k) / k, math.floor(bx[1] * k) / k, math.ceil(bx[2] * k) / k, math.ceil(bx[3] * k) / k]; frame(bx, k); shoot(f); json.dump([round(q, 2) for q in bx], open(f[:-4] + ".json", "w")); [bpy.data.objects.remove(o) for o in new if o.name in bpy.data.objects]; print("DONE", name, round(time.time() - t0), flush=True)
def hold(f): B4 = set(bpy.data.objects); f(); [setattr(o, "is_holdout", True) for o in set(bpy.data.objects) - B4]
back = lambda c: cells(c, 0, 4, 1, 3, (1, 1, 0, 1)); one = lambda c, i: cells(c, i, i + 1, 0, 1, (i == 0, i == 3, 1, 0)); N_ = 11
def opened(c, f, t, n, holdout=False):      # a square held up to the eye, breaking in two: n from 0 (whole) to N_ - 1 (wide open)
    e = float(ss(.12, 1, n / (N_ - 1))); cr = float(ss(0, .2, n / (N_ - 1))); P = Vector(unproj(OX, 490 + 50 * e, 2.25)); base_ = Matrix.Translation(P) @ R(.62 - .56 * e, "X") @ R(.10, "Y"); new = []
    for s in (-1, 1):
        B4 = set(bpy.data.objects); half(c, f, s, 3, .35 + .65 * e)
        if t: sprinkle_half(t, s)
        bpy.context.view_layer.update(); q = set(bpy.data.objects) - B4; g = base_ @ Tr(s * (.10 * cr + 1.42 * e), .75 * e, -.1 * e) @ R(s * 1.08 * e, "Z") @ R(-s * .16 * e, "Y")
        for o in q: o.matrix_world = g @ o.matrix_world; o.is_holdout = holdout and not o.get("top")
    if f in ("cara", "rasp", "orange") and not holdout and .05 < e < .62:      # threads of the filling, thinner and thinner
        r = np.random.default_rng(5); L = lambda s, y, z: np.array((base_ @ Tr(s * (.10 * cr + 1.42 * e), .75 * e, -.1 * e) @ R(s * 1.08 * e, "Z") @ R(-s * .16 * e, "Y") @ Vector((-s * .02, y, z))))
        for i in range(5 if f == "cara" else 3): y, z = r.uniform(-1, .9), r.uniform(.55, .95); a, b_ = L(-1, y, z), L(1, y + r.uniform(-.15, .15), z + r.uniform(-.08, .08)); m_ = (a + b_) / 2 - UV * np.linalg.norm(a - b_) * r.uniform(.10, .3); th = r.uniform(.10, .20) * (1 - e / .66); tt = np.linspace(-1, 1, 28); tube("th", bez([a, m_, b_], 28), th * (.45 + 1.4 * np.abs(tt) ** 3), "f_" + f, n=10)
def sprinkle_half(t, s):
    B4 = set(bpy.data.objects); sprinkle(t, 2, 3, 1, 2, 5); bpy.context.view_layer.update(); J = lambda y: float(jag(np.array(y * 1.4), 3, .07))
    for o in set(bpy.data.objects) - B4:
        o.matrix_world = Tr(-.5 * C, 0, 0) @ o.matrix_world; x, y = o.matrix_world.translation[:2]; o["top"] = 1
        if (x - J(y)) * s < .09: bpy.data.objects.remove(o)
def bare(): dof.use_dof = False; gb = [o for o in base if o.name.startswith('gobo')]; [(base.discard(o), bpy.data.objects.remove(o)) for o in gb]
def clear(): [setattr(o, "visible_camera", False) for o in base]; rb.film_transparent = True; rb.image_settings.color_mode = "RGBA"
q4 = lambda *P: [[round(v, 2) for v in proj(*(G0 @ Vector(p)))[:2]] for p in P]
json.dump(dict(cells=[q4(((i - 2) * C, -1.5 * C, TH), ((i - 1) * C, -1.5 * C, TH), ((i - 1) * C, -.5 * C, TH), ((i - 2) * C, -.5 * C, TH)) for i in range(4)], full=[q4(((i - 2) * C, -1.5 * C, TH), ((i - 1) * C, -1.5 * C, TH), ((i - 1) * C, 1.5 * C, TH), ((i - 2) * C, 1.5 * C, TH)) for i in range(4)], label=q4((-4.3, 1.8, SH), (4.3, 1.8, SH), (4.3, -1.8, SH), (-4.3, -1.8, SH))), open("out/quad.json", "w"))
if job == "look": group(lambda: (back("dark"), one("dark", 0), one("dark", 1), one("dark", 3), sprinkle("salt", 0, 4, 1, 3)), G0); opened("dark", "cara", None, int(sys.argv[3]) if len(sys.argv) > 3 else 10); frame(None, 1); shoot(sys.argv[2])
if job == "base": frame([0, 0, W, H], 1); shoot("out/stage.png"); print("DONE")
if job == "parts":
    clear()
    for c in CHOC: snap(f"b_{c}", lambda: back(c)); [snap(f"q_{c}_{i}", lambda: one(c, i)) for i in range(4)]
    for m_ in ("gold", "red", "pink", "cream"): snap(f"sl_{m_}", lambda: (sleeve("pap_" + m_, I4), rbox(8.6, 3.6, .02, "pap_cream", Tr(0, 0, SH - .08), .005, 1)))
    [setattr(o, "is_shadow_catcher", True) for o in base - BG0]; [setattr(o, "visible_camera", True) for o in base - BG0]
    def shade(f): B = set(bpy.data.objects); f(); [setattr(o, "visible_camera", False) for o in set(bpy.data.objects) - B]
    BX = box(list(base - BG0), 10); snap("sh", lambda: shade(lambda: cells("dark", 0, 4, 0, 3)), BX); [setattr(o, "visible_camera", False) for o in base]
    def topping(t, *a): B = set(bpy.data.objects); cells("milk", 0, 4, 0, 3); [setattr(o, "is_shadow_catcher", True) for o in set(bpy.data.objects) - B]; sprinkle(t, *a)
    for t in TOPS:
        for n_, a in [("b", (0, 4, 1, 3))] + [(str(i), (i, i + 1, 0, 1)) for i in range(4)]:
            p = [proj(*(G0 @ Vector(((x - 2) * C, (y - 1.5) * C, z))))[:2] for x in a[:2] for y in a[2:] for z in (1.3, 2)]; snap(f"t_{t}_{n_}", lambda: topping(t, *a), [round(min(v[0] for v in p)) - 4, round(min(v[1] for v in p)) - 4, round(max(v[0] for v in p)) + 4, round(max(v[1] for v in p)) + 4])
if job == "open":
    bare(); clear(); OB = [OX - 790, 0, OX + 790, 900]; what = sys.argv[2:]
    for c in CHOC:
        for f in FILL:
            if c in what: [snap(f"o_{c}_{f}_{n:02d}", lambda: opened(c, f, None, n), OB, None, .62) for n in range(N_)]
    for t in TOPS:
        if "tops" in what: [snap(f"o_{t}_{n:02d}", lambda: opened("milk", "pist", t, n, True), OB, None, .62) for n in range(N_)]
