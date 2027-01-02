# a filled chocolate bar, four columns of three squares. cm, the bar lies on z=0, x across, y away
from kit import *
from scipy.ndimage import gaussian_filter
def bez(P, n=26):   # a smooth line through a few points
    from scipy.interpolate import CubicSpline
    P = np.array(P, float); d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; return CubicSpline(d, P, bc_type="natural")(np.linspace(0, d[-1], n))
C, TH, LOW = 3.6, 1.62, .78        # one square, its height, the height of the groove
CHOC = dict(dark=((.042, .0135, .0065), .26), milk=((.175, .066, .027), .30), white=((.78, .60, .36), .34))
FILL = dict(pist=((.33, .42, .075), .45, "pale green cream with bits"), cara=((.62, .215, .018), .10, "salted caramel"), hazel=((.36, .175, .065), .55, "hazelnut praline"), rasp=((.42, .008, .028), .12, "raspberry"), orange=((.86, .27, .012), .14, "orange"), coffee=((.30, .155, .075), .42, "coffee cream"))
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def choco(n, c, ro):
    m, b = principled("c_" + n, **{"Base Color": (*c, 1), "Roughness": ro, "Subsurface Weight": .12 if n != "dark" else .04, "Subsurface Radius": (.25, .12, .06), "Subsurface Scale": .3, "Coat Weight": .25, "Coat Roughness": .18, "Specular IOR Level": .45}); N, L, b = nodes(m)
    z = noise(N, L, coords(N, L), 1.1, 6, .5); L(ramp(N, L, z, [(.3, tuple(q * .88 for q in c)), (.7, tuple(min(1, q * 1.12) for q in c))]), b.inputs["Base Color"]); L(ramp(N, L, noise(N, L, coords(N, L), .6, 5), [(.35, (ro * .85,) * 3), (.7, (ro * 1.35,) * 3)]), b.inputs["Roughness"]); bump(N, L, noise(N, L, coords(N, L), 9, 3), b, .05, .02)
    m, b = principled("k_" + n, **{"Roughness": .62, "Subsurface Weight": .1, "Subsurface Scale": .2, "Specular IOR Level": .35}); N, L, b = nodes(m); cc = tuple(min(1, q * 1.18 + .004) for q in c); L(ramp(N, L, noise(N, L, coords(N, L), 7, 7, .5), [(.3, tuple(q * .8 for q in cc)), (.7, tuple(min(1, q * 1.2) for q in cc))]), b.inputs["Base Color"]); bump(N, L, noise(N, L, coords(N, L), 5, 9), b, .7, .08)
def filling(n, c, ro):
    gel = n in ("cara", "rasp", "orange"); m, b = principled("f_" + n, **{"Roughness": ro, "Subsurface Weight": .55 if gel else .3, "Subsurface Radius": (.5, .22, .08), "Subsurface Scale": .5, "Coat Weight": .9 if gel else .15, "Coat Roughness": .05 if gel else .3, "Specular IOR Level": .5}); N, L, b = nodes(m)
    z = noise(N, L, coords(N, L), 2.2 if gel else 9, 6, .6); L(ramp(N, L, z, [(.30, tuple(q * (.72 if gel else .62) for q in c)), (.5, c), (.72, tuple(min(1, q * 1.25 + .02) for q in c))]), b.inputs["Base Color"]); bump(N, L, noise(N, L, coords(N, L), 1.6 if gel else 6, 4 if gel else 8), b, .25 if gel else .5, .06)
def mats():
    for n, (c, r) in CHOC.items(): choco(n, c, r)
    for n, (c, r, _) in FILL.items(): filling(n, c, r)
    for n, c, r in (("nutg", (.30, .36, .05), .6), ("nutp", (.22, .07, .09), .7), ("haz", (.56, .33, .13), .5), ("hazs", (.27, .105, .036), .5), ("nib", (.055, .018, .010), .45), ("rb", (.48, .012, .035), .5), ("bean", (.045, .017, .008), .3), ("peel", (.80, .22, .01), .4)):
        m, b = principled(n, **{"Base Color": (*c, 1), "Roughness": r, "Subsurface Weight": .15, "Subsurface Scale": .1}); N, L, b = nodes(m); L(ramp(N, L, noise(N, L, coords(N, L), 2.2, 6), [(.3, tuple(q * .6 for q in c)), (.7, tuple(min(1, q * 1.35) for q in c))]), b.inputs["Base Color"]); bump(N, L, noise(N, L, coords(N, L), 6, 5), b, .4, .05)
    m, b = principled("salt", **{"Base Color": (.95, .93, .90, 1), "Roughness": .12, "Transmission Weight": .55, "IOR": 1.5, "Subsurface Weight": 0})
def hz(u, v):    # the height of one square, u and v from 0 to 1: a pillow with a raised rim and a small lozenge
    d = np.minimum(np.minimum(u, 1 - u), np.minimum(v, 1 - v)) * C; z = LOW + (TH - LOW) * ss(.03, .46, d); z = z - .085 * ss(.60, .68, d) + .0; return z + .05 * ss(.78, .88, d)
def jag(s, seed, a=.07): r = np.random.default_rng(seed); return sum(a / (k + 1) ** .8 * np.sin(s * (1.1 + 1.9 * k * r.uniform(.6, 1.5)) + r.uniform(0, 6.28)) * (.55 + .45 * np.sin(s * r.uniform(.5, 1.9) + r.uniform(0, 6.28))) for k in range(8))
def wall(top, bot, m, n=10, amp=0., seed=0, nrm=(0, 0, 0)):     # from the edge of the top down to the table
    r = np.random.default_rng(seed); t = np.linspace(0, 1, n)[:, None, None]; P = top[None] * (1 - t) + bot[None] * t; nr = np.array(nrm, float)
    if amp: w = np.zeros(P.shape[:2]); w[1:] = sum(amp / (1 + k) * np.sin(P[1:, :, 0] * (2 + 3 * k) + P[1:, :, 1] * (2.3 + 2.7 * k) + P[1:, :, 2] * (3 + 3.1 * k) + r.uniform(0, 6.28)) for k in range(6)); q_ = np.arange(P.shape[1]); w = w * np.clip(np.minimum(q_, P.shape[1] - 1 - q_) / 5, 0, 1); P = P + w[..., None] * nr
    k = top.shape[0]; V = P.reshape(-1, 3); return mesh("wall", V, [(i * k + j, i * k + j + 1, (i + 1) * k + j + 1, (i + 1) * k + j) for i in range(n - 1) for j in range(k - 1)], m, smooth=50)
def cells(c, i0, i1, j0, j1, out=(1, 1, 1, 1), nn=46):   # squares i0..i1, j0..j1 of the bar. out: which sides are the mould's own (left, right, near, far), the others were broken
    nx, ny = (i1 - i0) * nn + 1, (j1 - j0) * nn + 1; X, Y = np.linspace(i0, i1, nx), np.linspace(j0, j1, ny); U, V = np.meshgrid(X, Y, indexing="ij"); Z = hz(U % 1, V % 1); P = np.stack([(U - 2) * C, (V - 1.5) * C, Z], 2)
    a = .035; P[0, :, 0] += a * bool(out[0]); P[-1, :, 0] -= a * bool(out[1]); P[:, 0, 1] += a * bool(out[2]); P[:, -1, 1] -= a * bool(out[3])
    for s, ix, ax in ((0, 0, 0), (1, -1, 0)):
        if not out[s]: P[ix, :, 0] += jag(P[ix, :, 1], 7 + (i1 if s else i0), .035)
    if not out[2]: P[:, 0, 1] += jag(P[:, 0, 0], 5, .035)
    if not out[3]: P[:, -1, 1] += jag(P[:, -1, 0], 5, .035)
    mesh("top", P.reshape(-1, 3), [(p * ny + q, (p + 1) * ny + q, (p + 1) * ny + q + 1, p * ny + q + 1) for p in range(nx - 1) for q in range(ny - 1)], "c_" + c, smooth=60)
    for e, E, nr in ((0, P[0], (-1, 0, 0)), (1, P[-1][::-1], (1, 0, 0)), (2, P[:, 0][::-1], (0, -1, 0)), (3, P[:, -1], (0, 1, 0))): B = E.copy(); B[:, 2] = 0; wall(E, B, ("c_" if out[e] else "k_") + c, 14, 0 if out[e] else .05, 3 + e + i0, nr)
inside = lambda y, z: 1 - ((np.abs(y) / (C / 2 - .42)) ** 3.2 + (np.abs(z - .74) / .46) ** 2.6)     # above zero: where the filling is
def half(c, f, side, seed=3, ooze=1., cut=0.):      # one square broken in two; side -1 is the left half. The face of the break looks to +x (or -x)
    B4 = set(bpy.data.objects); nn = 60; u = np.linspace(0, 1, nn); v = np.linspace(0, 1, 90); Y = (v - .5) * C; J = jag(Y * 1.4, seed, .07) + cut; X = (np.outer(u, J + C / 2) - C / 2) if side < 0 else (C / 2 - np.outer(u, C / 2 - J)); YY = np.tile(Y, (nn, 1)); P = np.stack([X, YY, hz(X / C + .5, YY / C + .5)], 2)
    F = [(p * 90 + q, (p + 1) * 90 + q, (p + 1) * 90 + q + 1, p * 90 + q + 1) for p in range(nn - 1) for q in range(89)]; mesh("top", P.reshape(-1, 3), F if side < 0 else [t[::-1] for t in F], "c_" + c, smooth=60); nr = lambda q: [-s for s in q]
    for E, n_, m in ((P[0], (side, 0, 0), "k_"), (P[:, 0], (0, -1, 0), "k_"), (P[:, -1], (0, 1, 0), "k_")): B = E.copy(); B[:, 2] = 0; wall(E, B, m + c, 14, .05, 9, n_)
    B = P.copy(); B[..., 2] = 0; mesh("bot", B.reshape(-1, 3), F, "c_" + c, smooth=60)
    ny, nz = 200, 110; yy = np.linspace(-C / 2, C / 2, ny); tt = np.linspace(0, 1, nz); edge = np.interp(yy, Y, P[-1, :, 2]); x0 = np.interp(yy, Y, J); G = np.zeros((ny, nz, 3)); G[..., 1] = yy[:, None]; G[..., 2] = np.outer(edge, tt); G[..., 0] = x0[:, None]; r = np.random.default_rng(seed + 1); W = gaussian_filter(r.normal(0, 1, (ny, nz)), 9) * .9 + gaussian_filter(r.normal(0, 1, (ny, nz)), 3.5) * .16 + gaussian_filter(r.normal(0, 1, (ny, nz)), 1.3) * .022; I = inside(G[..., 1], G[..., 2]); soft = ss(0, .25, I); fade = np.minimum(1, np.minimum(tt, 1 - tt) * 12)[None] * np.clip(np.minimum(np.arange(ny), ny - 1 - np.arange(ny)) / 7, 0, 1)[:, None]
    G[..., 0] += (W * fade * (1 - .6 * soft)) * 1. - side * (.16 * ooze * np.clip(I, 0, 1) ** .45 - .05 * ss(-.12, 0, I) * (1 - ss(0, .1, I))); V = G.reshape(-1, 3); K = [(p * nz + q, (p + 1) * nz + q, (p + 1) * nz + q + 1, p * nz + q + 1) for p in range(ny - 1) for q in range(nz - 1)]; K = K if side < 0 else [t[::-1] for t in K]; ins = lambda t: I.flat[t[0]] + I.flat[t[2]] > 0
    mesh("face", V, [t for t in K if not ins(t)], "k_" + c, smooth=80)
    if f:
        mesh("fill", V, [t for t in K if ins(t)], "f_" + f, smooth=80); r = np.random.default_rng(seed + 20 + (side > 0))
        bits = dict(pist=(26, .085, "nutg"), hazel=(15, .17, "haz"), rasp=(24, .038, "haz"), coffee=(13, .05, "bean"), orange=(10, .10, "peel")).get(f)
        if bits:
            k = 0
            while k < bits[0]:
                y, z = r.uniform(-1.3, 1.3), r.uniform(.35, 1.15)
                if inside(y, z) < .22: continue
                xx = np.interp(y, Y, J) - side * .13 * inside(y, z) ** .45; s = bits[1] * r.uniform(.6, 1.25); eb(s, "nutp" if f == "pist" and k % 5 == 0 else bits[2], Tr(xx + side * s * .25, y, z) @ R(r.uniform(0, 6), "X") @ R(r.uniform(0, 6), "Z"), (1, r.uniform(.6, 1), r.uniform(.5, .9)), 16); k += 1
    bpy.context.view_layer.update(); return [o for o in bpy.data.objects if o not in B4]
TOPS = dict(salt=34, pist=30, rasp=26, nibs=34)
def sprinkle(t, i0, i1, j0, j1, seed=0):           # what lies on top, square by square, so a broken square takes its own
    for i in range(i0, i1):
        for j in range(j0, j1):
            r = np.random.default_rng(100 * i + 7 * j + seed); k = 0
            while k < TOPS[t]:
                u, v = r.uniform(.13, .87, 2)
                if r.random() > .35 + .65 * math.exp(-((u - .5) ** 2 + (v - .5) ** 2) * 9): continue
                k += 1; z = float(hz(np.array(u), np.array(v))); g = Tr((i + u - 2) * C, (j + v - 1.5) * C, z) @ R(r.uniform(0, 6.3), "Z"); s = r.uniform(.6, 1.25)
                if t == "salt": q = .075 * s; rbox(q * 2, q * 1.6, q * 1.1, "salt", g @ R(r.uniform(-.4, .4), "X"), q * .25, 2)
                elif t == "pist": eb(.13 * s, "nutp" if k % 4 == 0 else "nutg", g @ Tr(0, 0, .03) @ R(r.uniform(-.6, .6), "X"), (1, .62, .5), 14)
                elif t == "rasp": eb(.11 * s, "rb", g @ Tr(0, 0, .04) @ R(r.uniform(-1, 1), "X"), (1, .8, .7), 12); eb(.07 * s, "rb", g @ Tr(.1 * s, .04, .03), (1, .8, .7), 10)
                else: eb(.12 * s, "nib", g @ Tr(0, 0, .03) @ R(r.uniform(-.7, .7), "X"), (1, .55, .45), 10)
def hazelnut(g, s=.72): lathe("hz", [(s * r * (1 - .0 * z), s * z) for r, z in ((0, -.86), (.42, -.84), (.55, -.78))], "haz", n=40, mat=g, smooth=80); lathe("hz2", [(s * r, s * z) for r, z in ((.55, -.78), (.80, -.60), (.97, -.25), (1., .08), (.90, .45), (.66, .78), (.34, 1.0), (.10, 1.12), (0, 1.14))], "hazs", n=40, mat=g, smooth=80)
def pistachio(g, s=.62): eb(s, "nutg", g, (1.5, .8, .75), 28); eb(s * 1.01, "nutp", g @ Tr(-.02, .05, .02), (1.45, .7, .74), 28)
def raspberry(g, s=.85):
    for k in range(7):
        a = k / 6; rr = s * (.28 + .72 * math.sin(pi * min(1, .32 + .62 * a))) * (1 if k < 6 else .35); z = s * 1.5 * a
        for q in range(max(1, round(rr * 2 * pi / (s * .36)))): t = 2 * pi * q / max(1, round(rr * 2 * pi / (s * .36))) + k * .4; eb(s * .24, "rb", g @ Tr(rr * .8 * cos(t), rr * .8 * sin(t), z), (1, 1, 1), 14)
