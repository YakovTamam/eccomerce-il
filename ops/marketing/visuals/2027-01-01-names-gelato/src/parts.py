# python parts.py <k> <spp> <names..>
from lib import *
k, spp, names = float(sys.argv[1]), int(sys.argv[2]), sys.argv[3:]; os.makedirs("rp", exist_ok=True); ss, mix, C, noise, quads, normals = g.ss, g.mix, g.C, g.noise, g.quads, g.normals
def plain(name, col, rough=.5, metal=0., coat=0., sss=0.):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes["Principled BSDF"]; b.inputs["Base Color"].default_value = (*col, 1); b.inputs["Roughness"].default_value = rough; b.inputs["Metallic"].default_value = metal; b.inputs["Coat Weight"].default_value = coat; b.inputs["Coat Roughness"].default_value = .1; b.inputs["Subsurface Weight"].default_value = sss; b.inputs["Subsurface Radius"].default_value = (.05, .03, .02); return m
def lathe(S, prof, m, a0=0, a1=2 * math.pi, n=200):
    p = np.array(prof, "f4"); full = a1 - a0 > 6.28; a = np.linspace(a0, a1, n, endpoint=not full); G = np.stack([p[:, :1] * np.cos(a), p[:, :1] * np.sin(a), np.broadcast_to(p[:, 1:], (len(p), n))], -1); return mesh(S, "lathe", G.reshape(-1, 3), quads(len(p), n, full)[:, ::-1], m)
def smooth_ball(seed=3, n=300):   # the big shape of a scoop, without its fine marks
    th = np.linspace(.001, math.pi - .001, n); ph = np.linspace(0, 2 * math.pi, 2 * n, endpoint=False); T, P = np.meshgrid(th, ph, indexing="ij"); U = np.stack([np.sin(T) * np.cos(P), np.sin(T) * np.sin(P), np.cos(T)], -1).astype("f4"); return T, P, U
def sauce(S):
    hold(S)
    T, P, U = smooth_ball(); E = np.stack([np.cos(P), np.sin(P), 0 * P], -1); edge = 1.02 + .20 * noise(E, .55, 11) + .16 * noise(E, .24, 12); rng = np.random.default_rng(4)
    for j in range(9): a = -math.pi / 2 + (j - 4) * .62 + rng.uniform(-.12, .12); edge = edge + rng.uniform(.10, .62) * np.exp(-np.abs(((P - a + math.pi) % (2 * math.pi) - math.pi) / .125) ** 2.6)
    s = np.broadcast_to(np.linspace(.001, 1.0, T.shape[0])[:, None], T.shape); T = s * edge; U = np.stack([np.sin(T) * np.cos(P), np.sin(T) * np.sin(P), np.cos(T)], -1).astype("f4")
    th = .11 * np.clip(1 - s ** 14, 0, 1) ** .5 * (1 + .55 * ss(.72, .95, s)) - .03; r = 1.0 + th + .010 * noise(U, .35, 13); return mesh(S, "sauce", (U * r[..., None]).reshape(-1, 3), quads(*T.shape, True), plain("sauce", (.045, .012, .004), .12, coat=.8))
def hold(S):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=96, ring_count=48, radius=.985); o = bpy.context.object; o.is_holdout = True; return o
def spread(n, low, seed, gap):
    rng = np.random.default_rng(seed); P = []
    for _ in range(9000):
        u = rng.normal(0, 1, 3); u /= np.linalg.norm(u)
        if u[2] < low + .25 * rng.random() or u[1] > .5 or any(np.dot(u, q) > 1 - gap * gap / 2 for q in P): continue
        P.append(u)
        if len(P) == n: break
    return P, rng
def nuts(S):
    P, rng = spread(120, .12, 5, .10); hold(S); ms = [plain("n%d" % i, c, .6) for i, c in enumerate([(.36, .42, .09), (.46, .47, .15), (.40, .20, .09), (.50, .42, .20)])]
    for u in P:
        r = rng.uniform(.035, .075); bpy.ops.mesh.primitive_cube_add(size=2); o = bpy.context.object; o.scale = (r, r * rng.uniform(.5, .9), r * rng.uniform(.35, .7)); o.location = u * (1.03 + r * .2); o.rotation_euler = rng.uniform(0, 6.28, 3); b = o.modifiers.new("b", "BEVEL"); b.width = .012; b.segments = 2; b.width = r * .5; o.data.materials.append(ms[rng.integers(4)]); o.data.shade_smooth()
def sprinkles(S):
    P, rng = spread(170, .05, 9, .10); hold(S); ms = [plain("s%d" % i, c, .3, coat=.4) for i, c in enumerate([(.80, .05, .12), (.95, .55, .02), (.02, .33, .62), (.95, .90, .85), (.05, .45, .20), (.85, .25, .45)])]
    for u in P:
        r = .021; bpy.ops.mesh.primitive_cylinder_add(vertices=16, radius=r, depth=.15); o = bpy.context.object; b = o.modifiers.new("b", "BEVEL"); b.width = r * .95; b.segments = 4; b.limit_method = "ANGLE"; n = Vector(u); t = n.cross(Vector(rng.normal(0, 1, 3))).normalized(); o.rotation_euler = (t + n * rng.uniform(-.25, .25)).to_track_quat("Z", "Y").to_euler(); o.location = n * 1.055; o.data.materials.append(ms[rng.integers(6)]); o.data.shade_smooth()
def tube(S):   # a rolled wafer
    m = plain("w", (.52, .24, .07), .6); n = 260; v = np.linspace(0, 5.2 * math.pi, n); z = np.linspace(-.5, 1.75, 120); Z, V = np.meshgrid(z, v, indexing="ij"); r = .125 + .0055 * V / 3; r = r + .006 * np.sin((V * .9 + Z * 9)) ; G = np.stack([r * np.cos(V), r * np.sin(V), Z], -1); o = mesh(S, "wafer", G.reshape(-1, 3), quads(120, n, False), m, None); t = m.node_tree; w = t.nodes.new("ShaderNodeTexWave"); w.inputs["Scale"].default_value = 2.2; w.inputs["Distortion"].default_value = 1.5; w.bands_direction = "DIAGONAL"; c = t.nodes.new("ShaderNodeTexCoord"); rp = t.nodes.new("ShaderNodeMix"); rp.data_type = "RGBA"; rp.inputs[6].default_value = (.56, .27, .08, 1); rp.inputs[7].default_value = (.22, .065, .016, 1); t.links.new(c.outputs["Object"], w.inputs["Vector"]); t.links.new(w.outputs["Fac"], rp.inputs[0]); t.links.new(rp.outputs[2], t.nodes["Principled BSDF"].inputs["Base Color"]); o.location = (.50, .15, .72); o.rotation_euler = (math.radians(6), math.radians(24), .4); return o
PAPER = (.97, .93, .86)
def cup(S, front):
    m = plain("paper", PAPER, .62, coat=.1); pr = [(1.28, -1.42), (1.285, -1.38), (1.70, -.03), (1.745, .0), (1.755, .035), (1.73, .06), (1.69, .05)]
    if front: lathe(S, pr, m, -math.pi, 0)
    else: lathe(S, pr + [(1.665, .0), (1.26, -1.35), (.001, -1.35)], m); lathe(S, [(.001, -1.42), (1.28, -1.42)], m)
    band = plain("band", (.80, .07, .10), .5, coat=.15); f = lambda z: 1.285 + (1.70 - 1.285) * (z + 1.38) / 1.35 + .004
    for z0, z1 in ((-1.15, -1.02), (-.95, -.62)): lathe(S, [(f(z), z) for z in np.linspace(z0, z1, 6)], band, -math.pi, 0 if front else math.pi)
W = {"sauce": sauce, "nuts": nuts, "sprinkles": sprinkles, "wafer": tube}
for n in names:
    if n in W: S, cam = setup(700, 860, (0, 0, .55), spp, k); W[n](S)
    elif n == "cone": S, cam = setup(480, 820, (0, 0, -1.72), spp, k); g.cone(S)
    elif n in ("cupb", "cupf"): S, cam = setup(800, 480, (0, 0, -.7), spp, k); cup(S, n == "cupf")
    save(S, f"rp/{n}.png")
