# python tub.py <k> <spp> <names..> : the box that goes home, seen from above. lane_<flavour>, tub2, tub4, rim2, rim4
from lib import *
import runpy
k, spp, names = float(sys.argv[1]), int(sys.argv[2]), sys.argv[3:]; sys.argv = ["parts.py", "1", "1"]; P = runpy.run_path("parts.py"); plain, lathe = P["plain"], P["lathe"]; ss, mix, C, noise, quads, normals = g.ss, g.mix, g.C, g.noise, g.quads, g.normals
TL = math.radians(52); LY = 3.3; LW = 1.0   # one lane is 1 wide and 3.3 deep
def rrect(w, d, r, z, n=24):
    p = []
    for cx, cy, a0 in ((w / 2 - r, d / 2 - r, 0), (-w / 2 + r, d / 2 - r, 90), (-w / 2 + r, -d / 2 + r, 180), (w / 2 - r, -d / 2 + r, 270)):
        for t in np.linspace(0, 90, n): a = math.radians(a0 + t); p.append((cx + r * math.cos(a), cy + r * math.sin(a), z))
    return np.array(p, "f4")
def box(S, lanes, front):
    W, D = lanes * LW + .16, LY + .16; m = plain("paper", P["PAPER"], .6, coat=.1); ring = lambda e, z, r=.30: rrect(W + 2 * e, D + 2 * e, r + e, z); R = [ring(-.10, -1.05), ring(-.095, -1.02), ring(.06, -.03), ring(.10, .0), ring(.115, .035), ring(.09, .06), ring(.05, .05), ring(.03, .0), ring(-.13, -.98), ring(-.13, -.98, .30) * C(.01, .01, 1)]
    if front: R = R[:7]
    G = np.stack(R); F = quads(len(R), G.shape[1], True)[:, ::-1]
    if front: y = G.reshape(-1, 3)[F][..., 1].mean(1); F = F[y < -D / 2 + .32]
    mesh(S, "tub", G.reshape(-1, 3), F, m); f = lambda z: -.10 + .16 * (z + 1.05) / 1.02; band = plain("band", (.80, .07, .10), .5, coat=.15)
    for z0, z1 in ((-.80, -.70), (-.64, -.36)):
        Q = np.stack([ring(f(z) + .004, z) for z in np.linspace(z0, z1, 5)]); F = quads(5, Q.shape[1], True)[:, ::-1]
        if front: F = F[Q.reshape(-1, 3)[F][..., 1].mean(1) < -D / 2 + .32]
        mesh(S, "band", Q.reshape(-1, 3), F, band)
def lane(S, f):   # gelato pressed into its lane with a flat spatula: soft folds one after the other
    c, c2, ice, bits = g.FL[f]; sd = list(g.FL).index(f); nx, ny = 420, 1100; x, y = np.meshgrid(np.linspace(-1, 1, nx), np.linspace(-1, 1, ny), indexing="ij"); X, Y = x * LW / 2, y * LY / 2; U = np.stack([X, Y, 0 * X], -1).astype("f4")
    w = Y * 2.05 + .16 * X + .55 * (X * 1.7) ** 2 * .6 + .10 * noise(U, .8, sd) + sd * .3; u = w - np.floor(w); fold = ss(0, .62, u) * (1 - ss(.80, 1.0, u)) ; h = .20 + .30 * fold + .06 * noise(U, .7, sd + 20); edge = np.clip(1 - np.abs(x) ** 7, 0, 1) ** .5 * np.clip(1 - np.abs(y) ** 22, 0, 1) ** .5
    st = noise(np.stack([X * 1.6, w * 7, 0 * X], -1), .5, sd + 30, 3); fine = noise(U, .05, sd + 31, 2); h = h + .016 * st + (.008 + .010 * ice) * fine - .045 * ss(.5, 1.5, noise(np.stack([X * 2, w * 4, 0 * X], -1), .4, sd + 32)); Z = -.34 + (h + .34) * edge; G = np.stack([X * (1 + .00 * x), Y, Z], -1).astype("f4")
    deep = ss(.75, 1, u) * .5 + ss(.1, -1.2, st) * .4; col = mix(np.broadcast_to(c, G.shape), c2, np.clip(deep, 0, 1)); col = mix(col, np.minimum(c * 1.3 + .02, .95), ss(.5, 1.6, fine) * (.2 + .25 * ice)); rng = np.random.default_rng(sd + 50)
    if bits == "seed":
        for _ in range(300): q = (rng.uniform(-.47, .47), rng.uniform(-1.6, 1.6)); i, j = int((q[0] / LW + .5) * nx), int((q[1] / LY + .5) * ny); col[max(0, i - 2):i + 3, max(0, j - 2):j + 2] = C(.06, .03, .012)
    mesh(S, "lane", G.reshape(-1, 3), quads(nx, ny, False), g.mat(f, .05), np.clip(col.reshape(-1, 3), 0, 1), np.full(nx * ny, .5 - .1 * ice, "f4"))
    if bits in ("pip", "nut", "crumb"):
        for _ in range({"pip": 70, "nut": 46, "crumb": 50}[bits]):
            i, j = rng.integers(20, nx - 20), rng.integers(30, ny - 30); r = {"pip": .018, "nut": rng.uniform(.03, .08), "crumb": rng.uniform(.03, .11)}[bits]; bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=r); o = bpy.context.object; o.scale = (1, .75, .6); o.rotation_euler = rng.uniform(0, 6.28, 3); o.location = Vector(G[i, j]) + Vector((0, 0, r * .25)); cc = {"pip": (.62, .40, .10), "nut": [(.32, .37, .08), (.34, .18, .08)][rng.integers(2)], "crumb": (.03, .018, .013)}[bits]; n = "b%.2f" % cc[0]; o.data.materials.append(bpy.data.materials.get(n) or plain(n, cc, .6))
            if bits == "pip": o.data.shade_smooth()
for n in names:
    a, b = (n[:3], int(n[3:])) if n[:3] in ("tub", "rim") else ("", 0); S, cam = setup(1120 if b == 4 else 720 if b else 300, 860, (0, 0, -.2), spp, k, TL); lane(S, n[5:]) if n.startswith("lane") else box(S, b, a == "rim"); save(S, f"rp/{n}.png")
