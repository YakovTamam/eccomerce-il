# python stage.py <toy> <first> <last> | <toy> gift | base: the box opens and the toy wakes up. 28 frames to open, 20 of its trick.
# Every frame is kept as light (exr) with a mask of the paint, so that tint.py can paint the toy in other colours without a new render.
import os; os.environ["MODE"] = "stage"; exec(open("world.py").read())
NO, NL = 28, 20; AT = (-9.6, 2.5, RZ); LAND = dict(bear=(9.2, -4.5, .12), rabbit=(8.6, -4, .22), robot=(8.8, -4, .20), elephant=(8.2, -3, .62), whale=(8.4, -3.5, .66)); UP = dict(bear=5.5, rabbit=6.5, robot=6.3, elephant=8, whale=9.5)
STAGE = [0, 50, 1780, 1560]; K = float(os.environ.get("K", .6)); ease = lambda t: t * t * (3 - 2 * t); cl = lambda t: max(0., min(1., t)); mix = lambda a, b, t: a + (b - a) * t
mt = T(*AT, .10); R1 = 1.36; end = (Tr(0, BD / 2 + 4.6, .3) @ R(R1, "X") @ Tr(0, BD / 2 + .6, 0)).translation
def lidat(t): s = Vector((0, 0, BH - LH + .55)); p = s.lerp(end, ease(t)); p.z += 15 * sin(pi * t) * (1 - t * .35); return Matrix.Translation(p) @ R(R1 * ease(cl(t * 1.1 - .1)), "X")
def pose(k, f):
    x1, y1, yaw = LAND[k]; u = UP[k]; x0, y0 = AT[0], AT[1]
    if f >= NO: return (Tr(x1, y1, RZ) @ R(yaw, "Z"), (f - NO) / NL, 1, 1)
    e = dict(a=0, act=0); esc = .5 if k == "elephant" else 0; act = 1 if k == "elephant" else 0
    if f < 16: t = cl((f - 7.5) / 5.5); z = mix(-9 if k != "whale" else -3, u, 1 - (1 - t) ** 3); return (Tr(x0, y0 + .4, RZ + z) @ R(.1, "Z"), esc, act, 0 if f < 14 else .45)
    if f <= 22: t = (f - 15) / 7; h = mix(u, 0, t) + (3.6 if k == "rabbit" else 7.0) * 4 * t * (1 - t) * (1 - .3 * t); return (Tr(mix(x0, x1, ease(t)), mix(y0, y1, ease(t)), RZ + h) @ R(mix(.1, yaw, t), "Z") @ R(-.16 * sin(pi * t), "X"), mix(esc, 1, ease(t)) if esc else 0, act, .45)
    q = (f - 22) / 6; s = .13 * math.exp(-q * 3.2) * cos(q * 9); return (Tr(x1, y1, RZ) @ R(yaw, "Z") @ S3(1 + s * .6, 1 + s * .6, 1 - s), 0, 0, cl(.25 + q * 1.3))
def box(k, f):
    w = mt @ R(.045 * sin(f * 2.1) * cl(f / 2) * (f < 7), "Y") @ Tr(0, 0, .35 * abs(sin(f * 2.1)) * (f < 7)); body(k, w); nest(w, 2.6, 5); lid(k, w @ lidat(cl((f - 6) / 8)))
OFF = 4.9        # the ribbon stands aside, so that the name stays whole
def ribbon(k):
    lid(k, mt @ lidat(0)); h = BH + .55 + .1; w = 1.9
    for a, L_, D in ((0, BW + 1.2, BD + 1.2), (pi / 2, BD + 1.2, BW + 1.2)):
        m = mt @ Tr(OFF if a == 0 else 0, 0, 0) @ R(a, "Z"); rbox(w, D, .12, "sat", m @ Tr(0 if a == 0 else 0, 0, h), .05, 2); rbox(w, D, .12, "sat", m @ Tr(0, 0, .0), .05, 2)
        for s in (-1, 1): rbox(w, .12, LH, "sat", m @ Tr(0, s * (D / 2), h - LH), .05, 2); rbox(w, .12, BH - LH + .6, "sat", m @ Tr(0, s * (D / 2 - .5), 0), .05, 2)
    P = lambda s, tilt: [(s * (.3 + 5.2 * (sin(t / 2)) ** 1.1), 1.0 * sin(t) * tilt, 2.9 * sin(t) * (.9) + .3 + 1.2 * sin(t / 2)) for t in np.linspace(0, 2 * pi, 40)]
    for s in (-1, 1):
        q = np.array(P(s, .25)); loft("bow", [[(x - s * .25 * e, y + e, z + .62 * e + .5) for x, y, z in q] for e in np.linspace(-1.3, 1.3, 8)], "sat", closed=False, smooth=80, mat=mt @ Tr(OFF, 0, h + .1) @ R(s * .12, "Z")); t = np.linspace(0, 1, 24); loft("tail", [[(s * (.4 + 5.6 * u), e - 2.6 * u, .35 + .9 * sin(u * 7) * (1 - u * .4) * .6 + .25) for u in t] for e in np.linspace(-.9, .9, 6)], "sat", closed=False, smooth=80, mat=mt @ Tr(OFF, 0, h + .05))
    rbox(1.9, 2.2, 1.6, "sat", mt @ Tr(OFF, 0, h + .2), .6)
principled("sat", **{"Base Color": (.52, .050, .030, 1), "Roughness": .34, "Sheen Weight": .6, "Coat Weight": .15}); q = [proj(*(mt @ Vector((sx * BW / 2, -BD / 2 - .05, zz))))[:2] for sx, zz in ((-1, BH - LH + .5), (.42, BH - LH + .5), (.42, 0), (-1, 0))]; json.dump(dict(W=W, H=H, stage=STAGE, front=[[round(v, 1) for v in p] for p in q], toys={k: [round(v, 1) for v in proj(*LAND[k][:2], RZ + 6)[:2]] for k in LAND}), open("stage.json", "w"))
rb.use_persistent_data = True; A = S.view_layers[0].aovs.add(); A.name = "paint"; A.type = "VALUE"; S.cycles.samples = SP
def passes(n):       # combined light and the mask, each in its own file
    g = bpy.data.node_groups.new("c", "CompositorNodeTree"); S.compositing_node_group = g; r = g.nodes.new("CompositorNodeRLayers"); rb.use_compositing = True
    for s, nm in (("Image", "c"), ("paint", "m")): o = g.nodes.new("CompositorNodeOutputFile"); o.format.media_type = "IMAGE"; o.format.file_format = "OPEN_EXR"; o.format.color_depth = "16"; o.directory = os.path.abspath("raw"); o.file_name = f"{n}_{nm}"; o.file_output_items.new("RGBA" if nm == "c" else "FLOAT", ""); g.links.new(r.outputs[s], o.inputs[0])
if __name__ == "__main__":
    if sys.argv[1] == "base": frame(None, 1); shoot("out/stage.png"); print("DONE base", round(time.time() - t0)); sys.exit()
    k = sys.argv[1]; frame(STAGE, K)
    for f in (["gift"] if sys.argv[2] == "gift" else range(int(sys.argv[2]), int(sys.argv[3]) + 1)):
        n = f"{k}_{f if f == 'gift' else format(f, '02d')}"; t1 = time.time()
        if os.path.exists(f"raw/{n}.ok"): continue
        b4 = set(bpy.data.objects)
        if f == "gift": body(k, mt); ribbon(k)
        else:
            box(k, f); p, a, act, op = pose(k, f)
            if f > 7: TOYS[k](p, a, act, op, "paint")
        passes(n); shoot(f"raw/{n}.png"); bpy.data.node_groups.remove(S.compositing_node_group); [bpy.data.objects.remove(o) for o in set(bpy.data.objects) - b4]; open(f"raw/{n}.ok", "w"); print("DONE", n, round(time.time() - t1, 1), round(time.time() - t0), flush=True)
