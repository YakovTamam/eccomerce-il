# python drinks.py scale spp job[,job] | all ; job = <film>[:frame] . Twelve real drinks in clear glasses, each made in the order a barista makes it.
# A film is 20 pictures of the espresso, then (if the drink has one) 24 of what joins it. 1 unit is about 3 cm
import sys, time; from stage import *; from bean import noise, ss
lin = lambda h: np.array([((int(h[i:i + 2], 16) / 255 + .055) / 1.055) ** 2.4 for i in (0, 2, 4)])
DARK, MID, CR, CL, MILK, CHOC = lin("2a1108"), lin("7a3c16"), lin("c07a3c"), lin("dba765"), lin("fff8ec"), lin("23100a")
RAMP = [(0, DARK), (.14, lin("4a220f")), (.34, lin("97602f")), (.55, lin("c4935f")), (.78, lin("e3c39c")), (1, MILK)]   # how much milk -> colour
def ramp(m): m = np.clip(m, 0, 1); return np.stack([np.interp(m, [a for a, _ in RAMP], [c[i] for _, c in RAMP]) for i in range(3)], -1)
# glass: height, floor, inside radius at the floor and at the rim
G = {"s": (2.55, .42, .80, .915), "m": (3.15, .42, .98, 1.24), "t": (4.7, .46, .92, 1.16), "c": (3.0, 1.12, .5, 1.42)}
# film: glass, coffee level, final level (of the glass inside), what joins, foam thickness, milk at the bottom / under the foam
D = {"espresso": ("s", .30, .30, None), "double": ("s", .56, .56, None), "americano": ("m", .24, .86, "water"), "macchiato": ("s", .30, .47, "milk", .15, .10, .16), "cortado": ("s", .44, .90, "milk", .05, .62, .42), "flat": ("m", .30, .88, "milk", .05, .66, .50), "cappuccino": ("m", .24, .95, "milk", .30, .70, .46), "latte": ("t", .20, .93, "milk", .10, .86, .55), "mocha": ("m", .32, .92, "milk", .12, .30, .44), "iceamericano": ("t", .26, .86, "water"), "icelatte": ("t", .24, .86, "milk", 0, 1.0, .10), "affogato": ("c", .34, .34, None)}
# how much foam, chosen by the customer: none, a little, as usual, a lot. Ten pictures, 44..53, three to a step; "as usual" is picture 43
FOAM = {"macchiato": .27, "cortado": .30, "flat": .30, "cappuccino": .47, "latte": .27, "mocha": .32}
def foamy(n, j): v = D[n][4]; return float(np.interp(j / 3, [0, 1, 2, 3], [0, v * .45, v, FOAM[n]]))
LEN = lambda n: 20 + (24 if D[n][3] else 0)
def mat(name, **kw):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes["Principled BSDF"]
    for q, v in kw.items(): b.inputs[q.replace("_", " ")].default_value = v
    return m
def att(m): q = m.node_tree.nodes.new("ShaderNodeAttribute"); q.attribute_name = "col"; m.node_tree.links.new(q.outputs[0], m.node_tree.nodes["Principled BSDF"].inputs[0]); return m
def smooth(p, it=3):
    p = np.array(p, "f8")
    for _ in range(it): q = np.empty((2 * len(p) - 2, 2)); q[0::2] = p[:-1] * .75 + p[1:] * .25; q[1::2] = p[:-1] * .25 + p[1:] * .75; p = np.concatenate([p[:1], q, p[-1:]])
    return p
def grid(S, name, X, Y, Z, m, c=None, flip=False): h, w = X.shape; g = np.arange(h * w).reshape(h, w); b = np.roll(g, -1, 1); q = [g[:-1], b[:-1], b[1:], g[1:]]; q = q[::-1] if flip else q; return mesh(S, name, np.stack([X, Y, Z], -1).reshape(-1, 3), np.stack(q, -1).reshape(-1, 4), m, None if c is None else np.clip(c, 0, 1).reshape(-1, 3))
def lathe(S, name, P, m, N=176): P = np.array(P); t = np.linspace(0, 2 * np.pi, N, endpoint=False); return grid(S, name, P[:, :1] * np.cos(t), P[:, :1] * np.sin(t), np.repeat(P[:, 1:], N, 1), m)
class Bar:
    def __init__(s, name, k, spp):
        s.n = name; d = D[name]; s.g, s.e, s.f, s.join = d[:4]; s.foam, s.lo, s.hi = d[4:] if len(d) > 4 else (0, 0, 0); s.H, s.z0, s.r0, s.r1 = G[s.g]; s.cold = name.startswith("ice")
        S, cam = start(spp, 1); s.S = S; S.render.resolution_x, S.render.resolution_y = int(720 * k), int(900 * k); S.cycles.max_bounces = 14; S.cycles.transmission_bounces = 12; h = 1.56 * s.H; dist = 13.5; cz = h / 2 - .10 * s.H; cam.data.sensor_fit = "VERTICAL"; cam.data.sensor_height = 36; cam.data.lens = 36 * dist / h; el = math.radians(9); cam.location = (0, -dist * math.cos(el), cz + dist * math.sin(el)); cam.rotation_euler = (Vector((0, 0, cz)) - Vector(cam.location)).to_track_quat("-Z", "Y").to_euler(); q = s.H / 2.55
        light(S, (-5 * q, -1.5, 3.2 * q), (0, 0, 1.2 * q), 1.1, 420 * q * q, (1, .97, .93), 5 * q); light(S, (5.2 * q, 1.5, 2.6 * q), (0, 0, 1.2 * q), .8, 330 * q * q, (1, .98, .95), 5 * q); light(S, (0, -4 * q, 7 * q), (0, 0, 2), 3.5, 260 * q * q, (1, .95, .88)); light(S, (0, 6 * q, 3 * q), (0, 0, 1.3 * q), 5, 160 * q * q, (1, .96, .9), 3); fl = light(S, (-2.5 * q, -9, 3.5 * q), (0, 0, 1.2 * q), 5, 620 * q * q, (1, .98, .95), 5); fl.visible_glossy = False; fl.visible_transmission = False
        s.glass = mat("glass", Base_Color=(1, 1, 1, 1), Roughness=0., IOR=1.47, Transmission_Weight=1.); s.ice = mat("ice", Base_Color=(.97, .985, 1, 1), Roughness=.04, IOR=1.31, Transmission_Weight=1.); s.liq = att(mat("liq", Roughness=.14, Specular_IOR_Level=.3)); s.top = att(mat("top", Roughness=.55, Specular_IOR_Level=.2, Subsurface_Weight=.12)); s.st = att(mat("st", Roughness=.1, Coat_Weight=.4)); s.wat = mat("water", Base_Color=(1, 1, 1, 1), Roughness=0., IOR=1.33, Transmission_Weight=1.); s.cream = att(mat("cream", Roughness=.42, Subsurface_Weight=.10, Coat_Weight=.3, Coat_Roughness=.22)); H, z0, r0, r1 = s.H, s.z0, s.r0, s.r1
        if s.g == "c": p = [(0, 0), (.86, 0), (.90, .04), (.84, .09), (.30, .16), (.12, .28), (.10, .62), (.16, .84), (.52, .98)] + [(s.Ri(z) + .075, z) for z in np.linspace(z0 + .08, H - .04, 9)] + [(s.Ri(H) + .07, H), (s.Ri(H), H)] + [(s.Ri(z), z) for z in np.linspace(H - .05, z0 + .05, 10)] + [(s.r0 * .7, z0), (0, z0)]
        else: p = [(0, .03), (r0 - .10, .03), (r0, 0), (r0 + .075, .05), (r0 + .09, .2), (r1 + .07, H - .05), (r1 + .07, H), (r1, H), (s.Ri(H - .05), H - .05), (s.Ri(z0 + .20), z0 + .20), (s.Ri(z0) - .02, z0 + .02), (r0 - .25, z0 - .02), (0, z0 - .02)]
        lathe(S, "glass", smooth(p, 3), s.glass); s.rng = np.random.default_rng(3)
        s.cubes = []
        if s.cold:
            for i, (x, y, z, a, b) in enumerate([(-.38, -.30, .42, 20, 12), (.42, -.18, .55, 62, -14), (0, .42, .50, 40, 20), (-.40, .12, 1.22, 75, -10), (.34, -.40, 1.30, 15, 16), (.30, .42, 1.40, 50, 8), (-.28, -.40, 2.02, 35, -18), (.42, .10, 2.10, 80, 12), (-.20, .42, 2.25, 10, 15), (.12, -.38, 2.86, 55, 14), (-.42, .14, 3.02, 25, -12), (.40, .30, 3.10, 70, 10), (-.30, -.28, 3.62, 48, 22), (.34, -.12, 3.74, 20, -20), (-.02, .45, 3.70, 66, 14)]):
                bpy.ops.mesh.primitive_cube_add(size=.66); o = bpy.context.object; o.location = (x, y, z0 + z - .06); o.rotation_euler = (math.radians(b), math.radians(b * .7), math.radians(a)); m = o.modifiers.new("b", "BEVEL"); m.width = .09; m.segments = 5; o.data.materials.append(s.ice); o.data.shade_smooth(); s.cubes.append(o)
        if s.n == "affogato": s.scoop()
    def Ri(s, z):
        if s.g == "c": return s.r0 + (s.r1 - s.r0) * np.clip((np.asarray(z) - s.z0) / (s.H - s.z0), 0, 1) ** .55
        return s.r0 + (s.r1 - s.r0) * (np.asarray(z) - s.z0) / (s.H - s.z0)
    def scoop(s):
        th = np.linspace(0, 2 * np.pi, 720, endpoint=False); ph = np.linspace(.001, np.pi - .001, 420); P, T = np.meshgrid(ph, th, indexing="ij"); n = np.stack([np.sin(P) * np.cos(T), np.sin(P) * np.sin(T), np.cos(P)], -1); f = n.reshape(-1, 3); skirt = np.exp(-((P - 1.72) / .16) ** 2); r = .93 + (.040 * noise(f, 1.7, 31, 3) + .010 * noise(f * np.array([1, 1, 3]), 4, 41, 2) + .0045 * noise(f, 17, 51, 2)).reshape(P.shape) + skirt * (.06 + .045 * noise(f, 4, 61, 2).reshape(P.shape)); r = r * (1 - .09 * np.exp(-(P / .55) ** 2)); s.sz = s.z0 + 1.10; s.sc = (P, T, r); X, Y, Z = r * n[..., 0], r * n[..., 1], r * n[..., 2] * .96 + s.sz; s.sco = grid(s.S, "scoop", X, Y, Z, s.cream, np.zeros(X.shape + (3,)) + 1, True)
        s.flow = noise(np.column_stack([np.cos(T).ravel() * 2.2, np.sin(T).ravel() * 2.2, np.zeros(T.size)]), 2.4, 71, 3).reshape(P.shape); s.van = lin("f7e6bd") * (1 + .05 * noise(f, 9, 81, 2).reshape(P.shape))[..., None]
    def frame(s, f, out):
        usual = D[s.n][4] if len(D[s.n]) > 4 else 0
        if f > 43: s.foam = foamy(s.n, f - 44); f = 43
        elif s.join == "milk": s.foam = usual
        froth = min(1, s.foam / usual) if usual else 1
        S, H, z0 = s.S, s.H, s.z0; I = H - z0; obs = []; A = min(1, f / 19); B = max(0, (f - 19) / 24); wet = f < 17 if f < 20 else f < 40; e = s.e * I; fin = s.f * I; lv = e * np.clip((f - 1) / 17, 0, 1) ** .9 if f < 20 else e + (fin - e) * np.clip((f - 20) / 20, 0, 1) ** .92; z1 = z0 + lv; joined = np.clip((f - 20) / 20, 0, 1); t = np.linspace(0, 2 * np.pi, 320, endpoint=False); milk = s.join == "milk"; foam = s.foam * I * ss(.25, 1, joined) if milk else 0
        if lv > .01:
            z = np.linspace(z0 - .015, z1, 230); Z, T = np.meshgrid(z, t, indexing="ij"); d = z1 - Z; u = (Z - z0) / max(lv, .01); q = np.column_stack([np.cos(T).ravel() * 1.6, np.sin(T).ravel() * 1.6, Z.ravel() * .55 + f * .05]); w = noise(q, 2.2, 5, 3).reshape(Z.shape); w2 = noise(q * np.array([1, 1, 1.7]), 3.4, 25, 3).reshape(Z.shape)
            # espresso alone: dark, under a layer of crema
            cr = (.05 + .24 * ss(0, 1, A)) * (1 if s.join is None or f < 20 else 1 - .8 * joined) * (.55 if s.n == "affogato" else 1); dd = d + .14 * w * ss(0, .3, d) * (1 if wet else .8); a = 1 - ss(cr * .55, cr * 2.3, dd); b = 1 - ss(cr * .15, cr * .9, dd); c = DARK * (1 - a[..., None]) + MID * a[..., None]; c = c * (1 - b[..., None]) + CR * b[..., None]
            if s.join == "water": thin = (lin("5a2410") if not s.cold else lin("6d3114")); k = ss(0, .6, joined) * (.62 + .25 * w * (1 - joined * .5)) * ss(.0, .75, u + .15 * w); c = c * (1 - .75 * k[..., None]) + thin * .75 * k[..., None]
            if milk and joined > 0:
                mix = s.lo + (s.hi - s.lo) * ss(.05, 1, u + (.03 + .12 * (1 - joined)) * w); early = ss(0, .55, joined); m = mix * early + (1 - early) * .72 * np.clip(.42 + .6 * w2, 0, 1) * ss(1, .1, u); m = m + (.34 * (1 - joined) ** .7 + (.018 if not s.cold else .16)) * w2
                if s.cold: m = np.where(True, 1 - ss(.38, .80, u + .20 * w + .10 * w2), m) * early + m * (1 - early); m = np.clip(m, .05, 1)
                c = ramp(m) if s.n != "mocha" else ramp(m) * np.array([.72, .60, .52])
                if foam > 0: g = 1 - ss(foam * .92, foam * 1.10 + .02, d + (.012 + .06 * (1 - joined)) * w); c = c * (1 - g[..., None]) + MILK * (.96 + .04 * w2)[..., None] * g[..., None]
            if s.n == "mocha": g = 1 - ss(.12, .30, (Z - z0) + .10 * w); c = c * (1 - g[..., None]) + CHOC * g[..., None]
            if s.cold: # ice pressed against the wall shows through
                for i, o in enumerate(s.cubes):
                    if i % 3 == 2 or milk: continue
                    x, y, zz = o.location; al = math.atan2(y, x); da = (T - al + np.pi) % (2 * np.pi) - np.pi; g = 1 - ss(.13, .33, np.maximum(np.abs(da * .95 + (Z - zz) * .18), np.abs(Z - zz - da * .15)) + .03 * w); c = c + np.array([.10, .055, .03]) * g[..., None]
            R = np.minimum(s.Ri(Z) + .004, s.r0 - .22 + 6 * np.clip(Z - z0 + .02, 0, 1)); obs.append(grid(S, "body", R * np.cos(T), R * np.sin(T), Z, s.liq, c))
            RR, T = np.meshgrid(np.linspace(0, 1, 170) * s.Ri(z1), t, indexing="ij"); X, Y = RR * np.cos(T), RR * np.sin(T); p2 = np.column_stack([X.ravel(), Y.ravel(), np.full(X.size, f * .05)]); hit = np.exp(-(RR / .17) ** 2) * wet; rip = .012 * np.sin(RR * 32 - f * 1.9) * np.exp(-RR * 3) * wet; bub = noise(p2, 21, 9, 3).reshape(X.shape); sw = noise(p2, 2.1, 15, 3).reshape(X.shape); men = .035 * np.exp(-(s.Ri(z1) - RR) / .03); c = CR + (CL - CR) * np.clip(.42 + .30 * sw + .16 * bub, 0, 1)[..., None]
            if s.join == "water": k = ss(0, .8, joined) * np.clip(.55 + .5 * sw, 0, 1); c = c * (1 - k[..., None]) + lin("5b2a12") * k[..., None]
            if milk and joined > 0:
                if s.cold: k = ss(0, .5, joined) * np.clip(.35 + .5 * sw, 0, 1); c = c * (1 - k[..., None]) + ramp(np.array(.30)) * k[..., None]
                else: ring = ss(.60, .92, RR / s.Ri(z1) + .10 * sw) * (.75 if s.n != "cappuccino" else .5); k = ss(.15, .7, joined) * (1 - ring) * (1 - (1 - froth) * np.clip(.50 + .55 * sw, 0, 1)); c = c * (1 - k[..., None]) + MILK * (.97 + .03 * bub)[..., None] * k[..., None]
                if s.n == "mocha": k = ss(.8, 1, joined) * np.clip(ss(.1, .9, noise(p2, 30, 91, 2).reshape(X.shape) + .35), 0, 1) * .85; c = c * (1 - k[..., None]) + lin("4a2412") * k[..., None]
            c = c * (1 - (.5 if f < 20 else .12) * hit[..., None]); dome = .16 * min(1.25, s.foam / .30) * ss(.5, 1, joined) * (1 - (RR / s.Ri(z1)) ** 2) if s.n == "cappuccino" else 0
            obs.append(grid(S, "top", X, Y, z1 + rip - .06 * hit + .0014 * bub + .004 * sw + men + dome, s.top, c, True))
        if s.n == "affogato":
            P, T, r = s.sc; a = ss(0, 1, A); edge = a * 2.5 * (1 + .42 * s.flow); k = 1 - ss(edge - .10, edge + .02, P + .5 * (1 - a)) if f > 1 else P * 0; k = np.maximum(k, (1 - ss(.45, .75, P + .12 * s.flow)) * (f > 4)); k = np.clip(k * (.86 + .22 * s.flow), 0, 1); c = s.van * (1 - k[..., None]) + (DARK * .45 + MID * .55 + CR * .12) * k[..., None]; s.sco.data.attributes["col"].data.foreach_set("color", np.concatenate([np.clip(c, 0, 1), np.ones(P.shape + (1,))], -1).astype("f4").ravel()); s.sco.data.update()
        if wet:   # what is being poured
            zt = 1.56 * H; j = f if f < 20 else f - 20; land = z1 - .05 if s.n != "affogato" else s.sz + .86; zb = max(land, zt - (zt - z0) * min(1, (j + 1) / 2.2)); z = np.linspace(zt, zb, 240); q = (zt - z) / 5; r = .068 if f < 20 else .085; rad = (r / (1 + 1.1 * q) ** .5) * (1 + .06 * np.sin(z * 9 + f * 2.4) + .04 * np.sin(z * 23 - f * 3.1)) * ss(-.02, .10, z - zb + .02); last = 16 if f < 20 else 39; rad = rad * (.45 if f == last else 1); Z, T = np.meshgrid(z, np.linspace(0, 2 * np.pi, 48, endpoint=False), indexing="ij"); R = rad[:, None] * (1 + .2 * np.sin(2 * T + Z * 5 + f * .7)); ox = .012 * np.sin(z * 3 + f * .8)[:, None]; c = DARK * 1.6 + (CR - DARK) * (.35 + .35 * np.sin(T * 2 + Z * 5 + f * .7))[..., None] * .8 if f < 20 else np.zeros(Z.shape + (3,)) + MILK; obs.append(grid(S, "stream", R * np.cos(T) + ox, R * np.sin(T), Z, s.wat if f >= 20 and s.join == "water" else s.st, c, True))
        S.render.filepath = out; bpy.ops.render.render(write_still=True); [bpy.data.objects.remove(o) for o in obs]
k, spp = float(sys.argv[1]), int(sys.argv[2]); jobs = [(n, None) for n in D] if sys.argv[3] == "all" else [(j.split(":")[0], [int(v) for v in j.split(":")[1].split("+")] if ":" in j else None) for j in sys.argv[3].split(",")]
for n, fs in jobs:
    b = Bar(n, k, spp); d = f"{HERE}/{'dt' if fs else 'dx'}"; os.makedirs(d, exist_ok=True)
    for f in fs or (range(LEN(n)) if sys.argv[3] == "all" or n not in FOAM else list(range(LEN(n))) + list(range(44, 54))):
        twin = {"macchiato": "espresso", "americano": "cappuccino"}.get(n)   # the same coffee in the same glass
        if twin and not fs and f < 20: continue
        o = f"{d}/{n}_{f:02d}.png"; t0 = time.time()
        if not fs and f == 50: import shutil; shutil.copy(f"{d}/{n}_43.png", o)
        elif fs or not os.path.exists(o): b.frame(f, o); print("DONE", n, f, round(time.time() - t0, 1), flush=True)
