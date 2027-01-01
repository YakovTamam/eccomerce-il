# python box.py <base|empty|lid> <set> <px wide> <spp> [lid frames...]: the velvet box. Camera never moves, so lid, box and pieces stack
import sys, os; from gems import *; from trace import *; from PIL import Image
mode, st, PX, SP = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]); PY = PX
COL = dict(d=((.010, .020, .062), (.10, .17, .42)), r=((.050, .003, .012), (.50, .07, .14)), g=((.003, .034, .022), (.05, .32, .22)), p=((.40, .215, .165), (.95, .66, .56)))
OUT = dict(d=(.006, .012, .036), r=(.030, .002, .008), g=(.002, .020, .013), p=(.27, .135, .10)); MET = dict(d="white", r="gold", g="gold", p="gold")
reset(); setup(); velvet("v", *COL[st]); velvet("case", OUT[st], tuple(c * .55 for c in COL[st][1])); principled("foil", **{"Base Color": (.95, .66, .32, 1), "Metallic": 1., "Roughness": .25})
M["gold"].node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (.95, .62, .27, 1)
for k, c in (("diamond", (.75, .77, .8)), ("ruby", (.5, .01, .05))): bpy.data.materials.remove(M[k]); principled(k, **{"Base Color": (*c, 1), "Metallic": 1., "Roughness": .15})
X0, Y0 = 9.3, 6.3; H = -2.6
def rr(a, b, r, z, n=14): return [(sx * (a - r) + r * math.cos(t), sy * (b - r) + r * math.sin(t), z) for (sx, sy, t0) in ((1, 1, 0), (-1, 1, pi / 2), (-1, -1, pi), (1, -1, 3 * pi / 2)) for t in np.linspace(t0, t0 + pi / 2, n)]
def wall(name, m, prof, r=1.1, caps=False): return loft(name, [rr(X0 + o, Y0 + o, r + o, z) for o, z in prof], m, smooth=45, caps=caps)
def pad(z0, slot, puff=.0, flip=1):
    nx, ny = 460, 320; gx, gy = np.linspace(-X0 - .05, X0 + .05, nx), np.linspace(-Y0 - .05, Y0 + .05, ny); XX, YY = np.meshgrid(gx, gy, indexing="ij"); r = np.random.default_rng(4); Z = sum(np.sin((XX * math.cos(a) + YY * math.sin(a)) * f + b) * .010 for a, f, b in zip(r.uniform(0, 3, 6), r.uniform(.3, 1.1, 6), r.uniform(0, 6, 6)))
    d = np.maximum(np.abs(XX) - (X0 - .1), np.abs(YY) - (Y0 - .1)); q = np.clip((1.3 + d) / 1.3, 0, 1); Z = Z - .34 * q ** 2.6 + puff * np.clip(1 - (XX / X0) ** 4, 0, 1) * np.clip(1 - (YY / Y0) ** 4, 0, 1)
    if slot: RX, RY = slot; u = (XX - RX) * math.cos(.32) + (YY - RY) * math.sin(.32); v = -(XX - RX) * math.sin(.32) + (YY - RY) * math.cos(.32); Z = Z - .5 * np.exp(-(np.abs(v) / .19) ** 4) * np.clip((1.5 - np.abs(u)) / .15, 0, 1)
    c = 1.1; k = np.hypot(np.maximum(np.abs(XX) - (X0 - c), 0), np.maximum(np.abs(YY) - (Y0 - c), 0)) <= c + .05; F_ = [(i * ny + j, (i + 1) * ny + j, (i + 1) * ny + j + 1, i * ny + j + 1) for i in range(nx - 1) for j in range(ny - 1) if k[i, j] and k[i + 1, j] and k[i, j + 1] and k[i + 1, j + 1]]; return mesh("pad", np.stack([XX, YY, z0 + flip * Z], 2).reshape(-1, 3), F_, "v", smooth=180)
def word(s, size, loc, rot): cu = bpy.data.curves.new("t", "FONT"); cu.body = s; cu.font = bpy.data.fonts.load(os.path.abspath("bf.ttf")); cu.size = size; cu.align_x = "CENTER"; cu.align_y = "CENTER"; cu.extrude = .012; cu.materials.append(M["foil"]); o = link(bpy.data.objects.new("t", cu)); o.matrix_world = Matrix.Translation(loc) @ rot; return o
RING = (.35, -3.0); T = lambda x, y, z=0, a=0, s=1: Matrix.Translation((x, y, z)) @ Matrix.Rotation(a, 4, "Z") @ Matrix.Scale(s, 4)
if mode != "lid":
    wall("case", "case", [(.06, H), (.50, H), (.58, H + .08), (.58, .30), (.54, .40)]); wall("rim", "foil", [(.54, .40), (.52, .425), (.38, .425), (.36, .40)]); wall("in", "v", [(.36, .40), (.20, .38), (.05, .25), (.02, -.6)]); pad(0, RING)
    if mode == "base":
        S = lambda: set(bpy.context.scene.objects); mt = MET[st]
        POS = dict(neck=T(-4.9, -2.9, .03, -.05, 1.28), brac=T(4.3, 2.2, .0, .14, 1.22), ring=T(*RING, .80, .32, 1.5), ear=T(5.3, -3.35, .02, .10, 1.42))
        for q in ("neck", "brac", "ring", "ear"):
            b = S(); f, k = P[f"{st}_{q}"]; w0 = M["white"]; M["white"] = M[mt]; f(); M["white"] = w0; bpy.context.view_layer.update(); mat = POS[q]
            if st == "g" and q == "ear": mat = T(5.5, -3.9, .02, .05, .98)
            if st == "g" and q == "brac": mat = T(4.3, 2.6, 0, .10, 1.06)
            if st == "p" and q == "neck": mat = T(-4.9, -4.3, 0, -.05, 1.24)
            if st == "g" and q == "neck": mat = T(-4.9, -3.6, .05, -.05, 1.2)
            shift(b, mat)
else:
    root = link(bpy.data.objects.new("hinge", None)); b = set(bpy.context.scene.objects); wall("lid", "case", [(.54, .44), (.58, .52), (.58, 1.25), (.50, 1.42), (.30, 1.48), (-.4, 1.50)], caps=False); mesh("top", rr(X0 - .4, Y0 - .4, .7, 1.50), [tuple(range(56))], "case"); wall("lr", "foil", [(.54, .44), (.38, .44)]); wall("lin", "v", [(.38, .44), (.05, .50), (.02, 1.0)]); pad(.86, None, .22, -1)
    word("The-Velvet", 1.7, (0, 0, 1.50), Matrix()); word("The-Velvet", 1.5, (0, 0, .62), Matrix.Rotation(pi, 4, "X")); bpy.context.view_layer.update(); hy = Y0 + .5
    for o in list(bpy.context.scene.objects):
        if o not in b: o.matrix_world = Matrix.Translation((0, -hy, -.44)) @ o.matrix_world; o.parent = root
    root.location = (0, hy, .44)
def spot(p, to, e, size, bl, c=(1, .94, .86), r=1.2): l = bpy.data.lights.new("s", "SPOT"); l.energy = e; l.spot_size = math.radians(size); l.spot_blend = bl; l.color = c; l.shadow_soft_size = r; o = link(bpy.data.objects.new("s", l)); o.location = p; o.rotation_euler = (Vector(to) - Vector(p)).to_track_quat("-Z", "Y").to_euler(); o.visible_camera = False
spot((-10, 3, 27), (0, 0, 0), 60000, 60, .9); spot((16, -12, 20), (1, -1, 0), 22000, 50, 1, (.86, .92, 1)); area(18, 3, (0, -18, 10), (0, 0, 0), 900, (1, .95, .9))
scene(PX, PY, SP, (0, -30, 30.5), (0, 3.1, .7), 54); I = bpy.context.scene; I.render.threads = int(os.environ.get("TH", "1")); I.render.film_transparent = True; I.view_settings.view_transform = "Standard"; I.view_settings.look = "None"; sky(1.5); nacre(); I.world.node_tree.nodes["Background"].inputs[1].default_value = .35; I.cycles.max_bounces = 6; I.render.image_settings.color_mode = "RGBA"; I.render.image_settings.file_format = "OPEN_EXR"
def rd(fn): shoot(fn); i = bpy.data.images.load(os.path.abspath(fn)); i.colorspace_settings.name = "Non-Color"; q = np.empty(PX * PY * 4, "f4"); i.pixels.foreach_get(q); bpy.data.images.remove(i); os.remove(fn); return q.reshape(PY, PX, 4)[::-1]
film = lambda x: np.clip(np.where(x < .5, x, .5 + .5 * (1 - np.exp(-(x - .5) / .5))), 0, 1); srgb = lambda c: np.where(c < .0031308, c * 12.92, 1.055 * np.maximum(c, 1e-6) ** (1 / 2.4) - .055)
def save(A, fn): al = np.clip(A[..., 3:], 0, 1); Image.fromarray((np.concatenate([srgb(film(A[..., :3] / np.maximum(al, 1e-3))), al], 2) * 255 + .5).clip(0, 255).astype("u1")).save(fn)
if mode == "lid":
    N = 18
    for i in ([int(x) for x in sys.argv[5:]] or range(N)):
        fn = f"out/lid_{st}_{i}.png"
        if os.path.exists(fn): continue
        e = i / (N - 1); root.rotation_euler = (-math.radians(103) * e, 0, 0); save(rd(fn + ".exr"), fn)
else:
    A = rd(f"out/{mode}_{st}.exr"); G = [o for o in objs() if o.data.materials[0].name.split(".")[0] in ("diamond", "ruby")]
    if G:
        def em(nm, v): m = bpy.data.materials.new(nm); m.use_nodes = True; q = m.node_tree; q.nodes.clear(); e = q.nodes.new("ShaderNodeEmission"); e.inputs[0].default_value = (*v, 1); q.links.new(e.outputs[0], q.nodes.new("ShaderNodeOutputMaterial").inputs[0]); return m
        g_, k_ = em("g", (0, 1, 0)), em("k", (0, 0, 0)); S = []
        for o in G: S.append((*face_planes(o.data, o.matrix_world), "ruby" if o.data.materials[0].name.startswith("ruby") else "d"))
        for me in {o.data.name: o.data for o in objs()}.values(): me.materials[0] = g_ if me.materials[0].name.split(".")[0] in ("diamond", "ruby") else k_
        I.cycles.samples = 24; I.cycles.use_denoising = False; B = rd(f"out/{mode}_{st}_i.exr"); import trace; trace.EYE = np.array(I.camera.matrix_world)[:3, 2].astype("f4"); th = 18 / 54; q, cov = draw(S, I.camera.matrix_world, PX, th); o_ = (PX - PY) // 2; q, cov = q[o_:o_ + PY], cov[o_:o_ + PY]; g = np.clip(B[..., 1:2], 0, 1) * (cov > .01); A = A.copy(); A[..., :3] = A[..., :3] * (1 - g) + q / np.maximum(cov, 1e-3) * g
    save(A, f"out/{mode}_{st}.png")
