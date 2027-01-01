# python room.py <k> <spp> <names..> : room_cone, room_cup (white, the page gives the colour), block, drop_<f>, pool_<f>
from lib import *
import runpy
k, spp, names = float(sys.argv[1]), int(sys.argv[2]), sys.argv[3:]; sys.argv = ["parts.py", "1", "1"]; P = runpy.run_path("parts.py"); plain, lathe, cup = P["plain"], P["lathe"], P["cup"]; FLOOR = -3.75
def ghost(o): o.visible_camera = False
def block(S): lathe(S, [(.001, -3.6), (.40, -3.6), (.40, -2.56), (.43, -2.52), (.48, -2.50), (.66, -2.50), (.72, -2.52), (.75, -2.58), (.78, -3.69), (.76, -3.74), (.70, FLOOR), (.001, FLOOR)], plain("stone", (.90, .87, .82), .35, coat=.3))
for n in names:
    a = n.split("_")
    if n.startswith("room_tub"):
        T = runpy.run_path("tub.py") if "T" not in globals() else T; L = int(n[-1]); S, cam = setup(3000, 1660, (0, 0, -.2), spp, k, math.radians(52)); S.render.film_transparent = False; mesh(S, "w", np.array([(-30, -30, -1.05), (30, -30, -1.05), (30, 30, -1.05), (-30, 30, -1.05)], "f4"), np.array([(0, 1, 2, 3)]), plain("wall", (.80, .80, .80), .9)); before = set(bpy.data.objects); T["box"](S, L, False)
        for o in set(bpy.data.objects) - before: ghost(o)
    elif a[0] == "room":
        S, cam = setup(3000, 1660, (0, 0, -.55), spp, k); S.render.film_transparent = False; w = plain("wall", (.80, .80, .80), .9); G = []
        for y, z in [(-14, FLOOR), (2.2, FLOOR)] + [(2.2 + 1.2 * math.sin(t), FLOOR + 1.2 * (1 - math.cos(t))) for t in np.linspace(.1, math.pi / 2, 20)] + [(3.4, 16)]: G += [(-20, y, z), (20, y, z)]
        mesh(S, "w", np.array(G, "f4"), np.array([(i * 2, i * 2 + 1, i * 2 + 3, i * 2 + 2) for i in range(len(G) // 2 - 1)]), w); before = set(bpy.data.objects); dz = FLOOR + 1.42
        if a[1] == "cone": g.cone(S); block(S); balls = [(0, 0, .42), (0, .1, 1.58), (0, .05, 2.7)][:2]
        else: cup(S, False); balls = [(-.62, 0, .1), (.62, 0, .1), (0, .1, 1.0)]; [setattr(o, "location", (0, 0, dz)) for o in set(bpy.data.objects) - before]; balls = [(x, y, z + dz) for x, y, z in balls]
        for b in balls: bpy.ops.mesh.primitive_uv_sphere_add(segments=64, ring_count=32, radius=1.02, location=b)
        for o in set(bpy.data.objects) - before: ghost(o)
    elif a[0] == "block": S, cam = setup(440, 400, (0, 0, -3.1), spp, k); block(S)
    else:
        S, cam = setup(160, 160, (0, 0, 0), spp, k); m = g.mat(a[1], 1.); m.node_tree.nodes["Principled BSDF"].inputs["Roughness"].default_value = .12; c = g.FL[a[1]][0]
        for l in list(m.node_tree.links):
            if l.to_node.type == "BSDF_PRINCIPLED": m.node_tree.links.remove(l)
        b = m.node_tree.nodes["Principled BSDF"]; b.inputs["Base Color"].default_value = (*map(float, c), 1); b.inputs["Roughness"].default_value = .12
        if a[0] == "drop": u = np.linspace(0, 1, 50); lathe(S, [(max(.0005, .13 * math.sin(math.pi * t) ** .8 * (1 - .45 * (1 - t))), .22 - .40 * t) for t in u], m)
        else:   # a little pool on the counter, seen almost from the side
            th = np.linspace(0, 2 * math.pi, 120, endpoint=False); e = .30 * (1 + .12 * g.noise(np.stack([np.cos(th), np.sin(th), 0 * th], -1), .6, 5)); s = np.linspace(.002, 1, 40)[:, None]; G = np.stack([s * e * np.cos(th), s * e * np.sin(th), .055 * np.clip(1 - s ** 4, 0, 1) ** .5 * np.ones(120)], -1); mesh(S, "pool", G.reshape(-1, 3), g.quads(40, 120, True), m)
    save(S, f"rp/{n}.png")
