# a city bicycle, part by part. x forward, z up, the chain side faces -y. Every part is built where it sits on the finished bicycle
from kit import *
V3 = lambda x, z, y=0.: (x, y, z); YX = R(pi / 2, "X")
AX, BB, FX = (0., 33.42), (43., 28.), (105., 33.42); ha = math.radians(71); HD = np.array([-cos(ha), sin(ha)]); H0 = np.array(FX) - 5 * np.array([sin(ha), cos(ha)])
hx = lambda t: tuple(H0 + HD * t); sa = math.radians(72.5); sx = lambda t: (BB[0] - t * cos(sa), BB[1] + t * sin(sa)); TYRE = 33.4
PAINT = dict(cream=(.74, .64, .46), green=(.022, .125, .070), blue=(.13, .33, .44), mustard=(.66, .33, .035)); TYRES = dict(black=((.018, .018, .019), (.018, .018, .019)), tan=((.020, .020, .020), (.50, .27, .11)), cream=((.66, .59, .46), (.66, .59, .46)))
def mats():
    for k, c in PAINT.items(): principled("p_" + k, **{"Base Color": (*c, 1), "Roughness": .34, "Coat Weight": 1., "Coat Roughness": .035})
    for k, (a, b) in TYRES.items(): principled("t_" + k, **{"Base Color": (*a, 1), "Roughness": .78}); principled("s_" + k, **{"Base Color": (*b, 1), "Roughness": .62})
    principled("chrome", **{"Base Color": (.80, .80, .80, 1), "Metallic": 1., "Roughness": .10}); principled("alu", **{"Base Color": (.66, .67, .68, 1), "Metallic": 1., "Roughness": .28}); principled("iron", **{"Base Color": (.16, .16, .17, 1), "Metallic": 1., "Roughness": .36}); principled("black", **{"Base Color": (.020, .020, .021, 1), "Roughness": .45, "Coat Weight": .2}); principled("cable", **{"Base Color": (.02, .02, .02, 1), "Roughness": .35}); principled("red", **{"Base Color": (.55, .015, .010, 1), "Roughness": .15, "Coat Weight": 1.}); principled("brass", **{"Base Color": (.80, .55, .22, 1), "Metallic": 1., "Roughness": .22})
    for n, c, d in (("l_brown", (.33, .125, .040), (.17, .055, .018)), ("l_black", (.030, .028, .027), (.014, .013, .013))): m, b = principled(n, **{"Roughness": .42, "Coat Weight": .25, "Coat Roughness": .3}); N, L, b = nodes(m); z = noise(N, L, coords(N, L), .35, 6, .6); L(ramp(N, L, z, [(.3, d), (.65, c)]), b.inputs["Base Color"]); bump(N, L, noise(N, L, coords(N, L), 5, 6), b, .25, .03)
    m, b = principled("wicker", **{"Roughness": .6, "Coat Weight": .15}); N, L, b = nodes(m); z = noise(N, L, coords(N, L), .8, 4, .5); L(ramp(N, L, z, [(.3, (.26, .135, .045)), (.55, (.46, .27, .10)), (.75, (.58, .37, .16))]), b.inputs["Base Color"])
    m, b = principled("lens", **{"Base Color": (1, .9, .7, 1), "Roughness": .08, "Transmission Weight": .3, "Coat Weight": 1.}); b.inputs["Emission Color"].default_value = (1, .80, .48, 1); b.inputs["Emission Strength"].default_value = 3.2
def arc(c, r, a0, a1, n=40, y=0.): return [V3(c[0] + r * cos(a), c[1] + r * sin(a), y) for a in np.linspace(math.radians(a0), math.radians(a1), n)]
def bez(P, n=26):   # a smooth line through a few points
    from scipy.interpolate import CubicSpline
    P = np.array(P, float); d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; return CubicSpline(d, P, bc_type="natural")(np.linspace(0, d[-1], n))
def lug(a, b, r, m, l=2.2): a, b = np.array(a, float), np.array(b, float); u = (b - a) / np.linalg.norm(b - a); tube("lug", [a, a + u * l * .6, a + u * l], [r + .22, r + .2, r + .04], m, n=28)
def frame_(shape, col, side):
    m = "p_" + col; s = 1 if side == "b" else -1
    for sg in ((1,) if side == "b" else (-1,)):   # the stays and the fork blade of one side
        tube("cs", bez([V3(*BB, sg * 2.6), V3(24, 30.4, sg * 4.6), V3(4, 33.6, sg * 6.0), V3(-.6, 34, sg * 6.1)]), np.linspace(1.15, .75, 26), m, n=20)
        t = 47 if shape == "classic" else 44; a = sx(t); tube("ss", bez([V3(a[0], a[1], sg * 1.4), V3(a[0] * .55, 34 + (a[1] - 34) * .55, sg * 4.2), V3(.4, 35.2, sg * 6.0)]), np.linspace(.95, .68, 26), m, n=20)
        rbox(3.4, .5, 3.8, m, Tr(-.2, sg * 6.1, 32.2), .2, 2); disc(1.15, 1.1, "chrome", Tr(0, sg * 7.2 + (.55 if sg < 0 else .55), 34) @ YX, .15, 6)
        c = hx(40); tube("fk", bez([V3(c[0], c[1], sg * 4.1), V3(*hx(26), sg * 5.2), V3(*(np.array(hx(10)) + (1.1, .2)), sg * 5.7), V3(FX[0], FX[1] + .4, sg * 5.8)], 32), np.linspace(1.35, .72, 32), m, n=22); disc(1.1, 1.1, "chrome", Tr(FX[0], sg * 7. + .55, FX[1]) @ YX, .15, 6)
    if side == "b":
        rbox(17.2, 1.3, 2.4, "alu", Tr(*V3(*BB, 8.2)) @ R(math.radians(-172), "Y") @ Tr(8, 0, -1.2), .5, 3); pedal(BB[0] - 17 * cos(math.radians(8)), BB[1] + 17 * sin(math.radians(8)) , 13.6)
        tube("kick", [V3(37, 28.6, 3.5), V3(35.5, 26, 5.5), V3(30, 9, 13), V3(29, 2.2, 14.6), V3(27.6, .8, 15)], [.8, .8, .7, .7, .7], "alu", n=14); return
    st = sx(-.5), sx(53.5); tube("seat", [V3(*st[0]), V3(*st[1])], 1.62, m, n=32); tube("bb", [V3(*BB, 3.9), V3(*BB, -3.9)], 2.25, m, n=36); [tube("bbc", [V3(*BB, q * 3.9), V3(*BB, q * 4.6)], 2.0, "iron", n=30) for q in (1, -1)]
    tube("head", [V3(*hx(42)), V3(*hx(58.5))], 1.95, m, n=36); [tube("hs", [V3(*hx(a)), V3(*hx(a + 1.1))], 2.25, "chrome", n=36) for a in (41, 58.3)]
    if shape == "classic": tube("top", [V3(*sx(49)), V3(*hx(54.6))], 1.42, m, n=30); tube("down", [V3(*BB), V3(*hx(46))], 1.70, m, n=30); [lug(*q, m) for q in ((V3(*sx(49)), V3(*hx(54.6)), 1.42), (V3(*hx(54.6)), V3(*sx(49)), 1.42), (V3(*hx(46)), V3(*BB), 1.7), (V3(*BB), V3(*hx(46)), 1.7), (V3(*sx(47)), V3(*sx(53)), 1.62))]
    else:
        a, b = hx(55.5), hx(45); tube("top", bez([V3(*a), V3(73, 66, 0), V3(56, 47.5, 0), V3(*sx(17.5))], 44), 1.42, m, n=30); tube("down", bez([V3(*b), V3(71, 54, 0), V3(55, 35.5, 0), V3(*BB)], 44), 1.68, m, n=30)
    tube("cl", [V3(*sx(52.2)), V3(*sx(54.4))], 2.0, "chrome", n=32); tube("clb", [V3(*(np.array(sx(53.3)) + (-2.4, 0)), -1.4), V3(*(np.array(sx(53.3)) + (-2.4, 0)), 1.4)], .5, "chrome", n=14)
    c = hx(40.4); eb(1, m, Tr(*V3(*c)) @ R(pi / 2 - ha, "Y").inverted(), (2.3, 5.1, 1.7), 40); br = np.array(hx(39)) + (3.2, .2)
    [tube("cal", bez([V3(br[0], br[1] + 1.5, q * .4), V3(br[0] + .3, br[1] + .2, q * 3.0), V3(br[0] + .2, br[1] - 3.4, q * 3.1), V3(br[0] - .2, br[1] - 5.2, q * 2.2)]), .48, "alu", n=12) for q in (1, -1)]; disc(.8, 1.6, "alu", Tr(br[0] - .6, 0, br[1] + 1) @ R(pi / 2, "Y"), .15, 20); [rbox(3.4, .9, 1., "black", Tr(br[0] - .3, q * 1.9, br[1] - 5.8), .2, 2) for q in (1, -1)]
    u = np.array(sx(50)); badge = Tr(*V3(*hx(50), 0)) @ R(pi / 2 - ha, "Y").inverted() @ R(pi / 2, "Y"); disc(1.15, .2, "brass", badge @ Tr(0, 0, 1.9), .08, 32)
def pedal(x, z, y):
    tube("ax", [V3(x, z, y - 5 * (1 if y > 0 else -1)), V3(x, z, y + 4.6 * (1 if y > 0 else -1))], .55, "chrome", n=14); [rbox(9.4, 2.4, 2.3, "black", Tr(x, y + q, z - 1.15), .5, 3) for q in (-3.1, 3.1)]; [rbox(1.5, 8.6, 2., "iron", Tr(x + q, y, z - 1.), .3, 2) for q in (-4.1, 4.1)]; [rbox(.5, .3, 1.1, "red", Tr(x + q, y - 4.4, z - .55), .1, 1) for q in ()]
def drive():
    y = -5.6; a = math.radians(-8); g = Tr(*V3(*BB, y)) @ YX; nT = 44; rr = 9.1
    lathe("ring", [(rr - 1.5, -.13), (rr - .1, -.13), (rr - .1, .13), (rr - 1.5, .13)], "alu", n=120, mat=g, smooth=30)
    for i in range(nT): q = 2 * pi * i / nT; rbox(.55, .26, .9, "alu", Tr(*V3(BB[0], BB[1], y)) @ R(q, "Y") @ Tr(0, 0, rr - .3), .1, 1)
    for i in range(5): q = 2 * pi * i / 5 + .5; loft("arm", [[(x_, yy, zz) for x_, yy in ((-w, -.28), (w, -.28), (w, .28), (-w, .28))] for zz, w in ((1.2, 1.1), (4, .7), (rr - 1, .85))], "chrome", caps=True, mat=Tr(*V3(BB[0], BB[1], y - .2)) @ R(q, "Y")); disc(.5, .9, "chrome", Tr(*V3(BB[0] + (rr - 1) * sin(q), BB[1] + (rr - 1) * cos(q), y + .1)) @ YX, .1, 18)
    e = (BB[0] + 17 * cos(a), BB[1] + 17 * sin(a)); u = np.array([cos(a), sin(a)]); nrm = np.array([-u[1], u[0]]); b0 = np.array(BB)
    loft("crank", [[V3(*(b0 + u * t + nrm * w * cos(q)), y - 2.1 - d_ * sin(q) - t * .07) for q in np.linspace(0, 2 * pi, 20, endpoint=False)] for t, w, d_ in ((-1.7, .5, .3), (-1.3, 1.5, .7), (0, 1.9, .85), (1.6, 1.5, .8), (4, 1.15, .7), (10, 1.0, .62), (15, 1.15, .62), (17, 1.45, .68), (18.3, 1.1, .6), (18.7, .4, .3))], "chrome", caps=True); disc(1.0, .5, "iron", Tr(*V3(*BB, y - 2.9)) @ YX, .12, 24); pedal(*e, y - 8.6)
    R1, R2 = rr + .25, 3.9; d = np.array(BB) - np.array(AX); L_ = np.linalg.norm(d); al = math.atan2(d[1], d[0]); be = math.asin((R1 - R2) / L_)   # the chain
    lathe("cog", [(1.5, -.15), (R2 - .1, -.15), (R2 + .25, 0), (R2 - .1, .15), (1.5, .15)], "iron", n=36, mat=Tr(*V3(*AX, y)) @ YX)
    up, dn = al + pi / 2 + be, al - pi / 2 - be; P = [np.array(AX) + R2 * np.array([cos(t), sin(t)]) for t in np.linspace(up, dn + 2 * pi, 20)] + [np.array(BB) + R1 * np.array([cos(t), sin(t)]) for t in np.linspace(dn, up, 40)]
    P = np.array(P + P[:1]); q = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; n = int(q[-1] / .64) // 2 * 2; t = np.linspace(0, q[-1], n + 1); X = np.stack([np.interp(t, q, P[:, i]) for i in (0, 1)], 1)
    for i in range(n): c = (X[i] + X[i + 1]) / 2; v = X[i + 1] - X[i]; w = .62 if i % 2 else .42; rbox(.95, w, .52, "iron", Tr(*V3(*c, y)) @ R(-math.atan2(v[1], v[0]), "Y") @ Tr(0, 0, -.26), .12, 2)
def wheel(ty, end):
    c = AX if end == "r" else FX; g = Tr(*V3(*c)) @ YX; a = np.linspace(0, 2 * pi, 20, endpoint=False); rc = 31.55; rt = 1.9
    lathe("tyre", [(rc + rt * cos(t), rt * sin(t)) for t in np.radians(np.linspace(-58, 58, 15))], "t_" + ty, n=160, mat=g, smooth=60)
    for s in (1, -1): lathe("wall", [(rc + rt * cos(t), s * rt * sin(t)) for t in np.radians(np.linspace(58, 158, 12))], "s_" + ty, n=160, mat=g, smooth=60)
    for i in range(120):
        for s in (1, -1): q = 2 * pi * (i + (s > 0) * .5) / 120; rbox(.28, 1.25, .12, "t_" + ty, Tr(*V3(*c)) @ R(q, "Y") @ Tr(0, s * .72, rc + rt - .17) @ R(s * .32, "X").inverted() @ R(s * .5, "Z"), .04, 1)
    lathe("rim", [(28.1, -.75), (28.6, -1.15), (30.1, -1.2), (30.3, -1.0), (29.6, 0), (30.3, 1.0), (30.1, 1.2), (28.6, 1.15), (28.1, .75), (27.9, 0), (28.1, -.75)], "alu", n=160, mat=g, smooth=40)
    lathe("hub", [(0, -5.2), (.7, -5.2), (.8, -3.3), (2.3, -3.2), (2.3, -2.9), (1.3, -2.5), (1.15, 0), (1.3, 2.5), (2.3, 2.9), (2.3, 3.2), (.8, 3.3), (.7, 5.2), (0, 5.2)], "chrome", n=40, mat=g, smooth=40)
    if end == "r": lathe("hubg", [(0, -2.6), (2.6, -2.5), (2.9, -1.5), (2.9, 1.5), (2.6, 2.5), (0, 2.6)], "alu", n=48, mat=g, smooth=40)
    for i in range(32): s = 1 if i % 2 else -1; q = 2 * pi * i / 32; h = q + (1 if (i // 2) % 2 else -1) * 1.05; p = V3(c[0] + 2.1 * cos(h), c[1] + 2.1 * sin(h), s * 3.05); e = V3(c[0] + 28.1 * cos(q), c[1] + 28.1 * sin(q), s * .25); tube("sp", [p, e], .105, "chrome", n=6); e, p = np.array(e), np.array(p); tube("np", [e, e + (p - e) * .045], .2, "brass", n=8)
    tube("valve", [V3(c[0] + 28.3 * cos(2.0), c[1] + 28.3 * sin(2.0)), V3(c[0] + 24.6 * cos(2.0), c[1] + 24.6 * sin(2.0))], [.32, .22], "brass", n=10)
def bar(kind):
    top = hx(66); tube("quill", [V3(*hx(59)), V3(*hx(66.3))], 1.12, "chrome", n=28); f = np.array(top) + (7.2, .8); tube("ext", bez([V3(*hx(64.6)), V3(top[0] + 2, top[1] - .6), V3(*f)]), np.linspace(1.35, 1.15, 26), "chrome", n=26); tube("clamp", [V3(*f, -2.3), V3(*f, 2.3)], 1.75, "chrome", n=32); disc(.8, .5, "iron", Tr(*V3(*hx(66.2))) @ R(pi / 2 - ha, "Y").inverted(), .1, 20); F = lambda x, z, y: V3(f[0] + x, f[1] + z, y)
    for s in (1, -1):
        if kind == "city": P = bez([F(0, 0, 0), F(.3, .3, s * 5), F(1.2, 2.6, s * 13), F(-1.5, 5.6, s * 21), F(-9, 6.4, s * 26.5), F(-17, 5.2, s * 28.5), F(-24, 3.4, s * 29.6)], 70); tube("bar", P, 1.13, "chrome", n=24); g = P[-20:]; tube("grip", g, [1.6] * 18 + [1.75, 1.6], "l_brown", n=24); [tube("gr", [g[i] , g[i] + (g[i + 1] - g[i]) * .25], 1.72, "l_brown", n=24) for i in range(2, 18, 3)]; lev = [P[-26] + A(0, 0, -1.6), P[-22] + A(1.4, s * 1.2, -3.0), P[-12] + A(.6, s * 1.0, -4.0), P[-5] + A(0, s * .6, -3.9)]
        elif kind == "flat": P = bez([F(0, 0, 0), F(-.2, .2, s * 10), F(-1.4, .8, s * 20), F(-3.2, 1.2, s * 30)], 50); tube("bar", P, 1.15, "black", n=24); g = P[-20:]; tube("grip", g, 1.65, "l_black", n=24); [tube("gr", [g[i], g[i] + (g[i + 1] - g[i]) * .3], 1.8, "l_black", n=24) for i in range(1, 19, 2)]; lev = [P[-23] + A(1.2, 0, -.8), P[-21] + A(4, s * .6, -2.0), P[-12] + A(4.6, 0, -2.9), P[-5] + A(4.2, 0, -3.1)]
        else: P = bez([F(0, 0, 0), F(0, .1, s * 9), F(.3, .1, s * 17), F(3.2, 0, s * 20), F(8.0, -1.2, s * 20.8), F(10.2, -5, s * 21.2), F(8.2, -10.2, s * 21.8), F(3, -13, s * 22.2), F(-3, -13.6, s * 22.4)], 90); tube("bar", P[:16], 1.15, "chrome", n=24); tube("tape", P[15:], [1.55] * 73 + [1.7, 1.6], "l_brown", n=24); [tube("tr", [P[i], P[i] + (P[i + 1] - P[i]) * .5], 1.66, "l_brown", n=24) for i in range(16, 88, 3)]; h = np.array(F(8.6, .8, s * 20.9)); tube("hood", bez([h + A(-2.2, 0, .1), h + A(1.2, 0, .9), h + A(4.0, 0, 2.2), h + A(5.2, 0, 4.4), h + A(5.0, 0, 5.6)]), np.interp(np.linspace(0, 1, 26), (0, .15, .6, .85, .96, 1), (1.5, 1.75, 1.7, 1.45, 1.1, .5)), "l_brown", n=24); lev = [h + A(5.4, 0, 3.0), h + A(6.6, 0, -1), h + A(4.6, s * .3, -7), h + A(3.4, s * .5, -10.5)]
        tube("lev", bez(lev), np.linspace(.62, .42, 26), "alu", n=12); a = np.array(lev[0]); e = np.array(V3(*hx(50), s * 2.3)) if s > 0 else np.array(V3(*(np.array(hx(40)) + (3.3, 2.4)), 0)); tube("cab", bez([a, a + A(6, -s * 4, 1.5), (a + e) / 2 + A(9, 0, 1.5), e + A(4.5, 0, 3), e], 50), .24, "cable", n=10)
A = lambda *q: np.array(q, float)
def saddle(col, h=70.5):
    p = sx(h); tube("post", [V3(*sx(53)), V3(*p)], 1.28, "chrome", n=30); t = np.array(p) + (0, 0); m = "l_" + col; Z = t[1] + 5.2; X = t[0] - 1.0; rows = []
    for q in np.linspace(0, 1, 40):
        x = -13.5 + 28 * q; w = np.interp(q, (0, .04, .15, .30, .48, .68, .9, .97, 1), (4.2, 6.4, 8.2, 8.0, 4.9, 2.6, 1.9, 1.35, .5)); zt = np.interp(q, (0, .1, .35, .65, 1), (.9, 1.1, .1, .1, .3)); dr = np.interp(q, (0, .2, .5, .9, 1), (3.4, 4.2, 4.4, 3.2, 2.4)); rows.append([(X + x, w * s_ * (1 - .10 * max(0, v)), Z + zt - dr * v ** 2.1 - .5 * abs(s_) ** 2 * (w / 8)) for s_, v in [(a, 0) for a in np.linspace(-1, 1, 15)] + [(1, b) for b in (.25, .5, .75, 1)] + [(a, .96) for a in (.9, .5, 0, -.5, -.9)] + [(-1, b) for b in (1, .75, .5, .25)]])
    rows = [list(np.array(r_)) for r_ in np.array(rows)]; o = loft("sad", rows, m, caps=True, smooth=70); sb = o.modifiers.new("s", "SUBSURF"); sb.levels = sb.render_levels = 2
    for s in (1, -1): tube("rail", bez([V3(X - 10, Z - 2.4, s * 5), V3(X - 5, Z - 4.6, s * 2.4), V3(X + 4, Z - 4.7, s * 2.2), V3(X + 11.5, Z - 2.2, s * .8)]), .36, "chrome", n=12); [tube("coil", [(X - 9.6 + 1.1 * cos(a_), s * 5.2 + 1.1 * sin(a_), Z - 6.2 + 4.0 * a_ / (2 * pi * 5)) for a_ in np.linspace(0, 2 * pi * 5, 120)], .24, "chrome", n=8) for _ in (0,)]; [eb(.42, "brass", Tr(X + x, s * y, Z + z), (1, 1, .5), 14) for x, y, z in ((-12.3, 2, .95), (-12.0, 4.6, .8), (-10.6, 6.6, .55))]
    eb(.4, "brass", Tr(X + 13.2, 0, Z + .35), (1, 1, .5), 14); tube("yoke", [V3(t[0], t[1] - .6, -2.7), V3(t[0], t[1] - .6, 2.7)], 1.05, "chrome", n=24); tube("plate", [V3(X - 9.6, Z - 6.3, -6.2), V3(X - 9.6, Z - 6.3, 6.2)], .4, "chrome", n=12); [tube("pl2", [V3(X - 9.6, Z - 6.3, s * 2), V3(t[0] - 1, t[1] - .8, s * 1.8)], .4, "chrome", n=12) for s in (1, -1)]
def fenders(col):
    m = "p_" + col
    for c, a0, a1, st in ((AX, 32, 196, (172, 138)), (FX, 28, 176, (164,))):
        rows = [[V3(c[0] + (36.0 - .9 * abs(u) ** 2.4 * 1.9) * cos(t), c[1] + (36.0 - .9 * abs(u) ** 2.4 * 1.9) * sin(t), 2.75 * u) for u in np.linspace(-1, 1, 15)] for t in np.radians(np.linspace(a0, a1, 70))]; o = loft("fen", rows, m, closed=False, smooth=60); q = o.modifiers.new("t", "SOLIDIFY"); q.thickness = .16; q = o.modifiers.new("b", "BEVEL"); q.width = .06
        for a in st:
            e = math.radians(a); [tube("stay", [V3(c[0], c[1] + .6, s * 6.5), V3(c[0] + 33.9 * cos(e), c[1] + 33.9 * sin(e), s * 2.72)], .2, "chrome", n=10) for s in (1, -1)]
    lx = V3(AX[0] + 36.6 * cos(math.radians(168)), AX[1] + 36.6 * sin(math.radians(168))); eb(1, "red", Tr(*lx), (.9, 1.7, 1.7), 30)
def rack():
    z = 73.2; y = 6.; m = "iron"; c = bez([V3(18, z + .4, -2.), V3(15, z, -5.2), V3(8, z, -y), V3(-10, z, -y), V3(-19, z, -5.4), V3(-21.5, z, 0), V3(-19, z, 5.4), V3(-10, z, y), V3(8, z, y), V3(15, z, 5.2), V3(18, z + .4, 2.)], 110); tube("rk", c, .55, m, n=14)
    for x in (10, 2, -6, -14): tube("rx", [V3(x, z, -y), V3(x, z, y)], .42, m, n=10)
    for s in (1, -1): [tube("rl", [V3(x, z - .2, s * y), V3(.6, 36, s * 7.2)], .46, m, n=12) for x in (7, -11)]
    for yy in (-3.2, 0, 3.2): rbox(34, 2.1, 1.1, "oak", Tr(-2, yy, z + .5), .3, 2)
def basket():
    g = Tr(*V3(hx(60)[0] + 19.5, 72, 0)); w0, d0, w1, d1, h = 11.5, 15, 14.5, 18.5, 20
    def ringp(t, n=180, off=0., ph=0.): a = np.linspace(0, 2 * pi, n, endpoint=False); W_, D_ = mix2(w0, w1, t), mix2(d0, d1, t); sq = lambda c: np.sign(c) * np.abs(c) ** .55; w_ = off * np.sin(a * 22 + ph); return np.stack([(W_ + w_) * sq(np.cos(a)), (D_ + w_) * sq(np.sin(a)), np.full(n, t * h)], 1)
    for i in range(25): tube("wv", ringp(i / 24, 200, .34, pi * (i % 2)), .44, "wicker", n=8, loop=True, mat=g)
    for i in range(44): a = 2 * pi * i / 44; sq = lambda c: np.sign(c) * abs(c) ** .55; tube("up", [(mix2(w0, w1, t) * sq(cos(a)), mix2(d0, d1, t) * sq(sin(a)), t * h) for t in (0, .5, 1)], .36, "wicker", n=8, mat=g)
    for k in range(3): tube("rimw", ringp(1.02 + .0 * k, 200, .55, k * 2.1), .62, "wicker", n=10, loop=True, mat=g)
    rbox(22, 28, .6, "wicker", g @ Tr(0, 0, -.2), 3, 3); [tube("bst", bez([V3(hx(60)[0] + 9, 71.4, s * 6), V3(hx(60)[0] + 20, 69.5, s * 7), V3(FX[0] + .4, FX[1] + 2, s * 7.4)]), .42, "chrome", n=12) for s in (1, -1)]; [rbox(1.6, 1.8, 15, "l_brown", g @ Tr(-w1 + .1, s * 7, 6), .4, 2) for s in (1, -1)]
mix2 = lambda a, b, t: a + (b - a) * t
def lamp():
    c = np.array(hx(47)) + (9.2, 1.6); g = Tr(*V3(*c)) @ R(pi / 2 + .06, "Y"); lathe("lmp", [(0, -5.4), (1.4, -5.2), (3.0, -3.6), (3.9, -1.2), (4.15, .4), (4.35, .5), (4.35, 1.1), (4.0, 1.2)], "chrome", n=56, mat=g, smooth=50); lathe("gls", [(0, 1.75), (2, 1.6), (3.5, 1.2), (4.0, .8)], "lens", n=48, mat=g, smooth=60); tube("lb", bez([V3(c[0] - 2, c[1] - 3.2), V3(c[0] - 4.5, c[1] - 4.4), V3(*(np.array(hx(41)) + (2.6, 0)))]), .55, "chrome", n=14)
def bike(b, g):     # a whole bicycle set down at g
    B4 = set(bpy.data.objects); frame_(b["shape"], b["col"], "b"); wheel(b["tyre"], "r"); wheel(b["tyre"], "f"); frame_(b["shape"], b["col"], "f"); drive(); bar(b["bar"]); saddle(b["sad"]); [dict(fen=lambda: fenders(b["col"]), rack=rack, basket=basket, lamp=lamp)[k]() for k in b["ex"]]; bpy.context.view_layer.update(); new = set(bpy.data.objects) - B4; [setattr(o, "matrix_world", g @ o.matrix_world) for o in new]; return new
READY = dict(shdera=dict(shape="step", col="cream", tyre="cream", bar="city", sad="brown", ex=["fen", "rack", "basket"]), namal=dict(shape="classic", col="blue", tyre="black", bar="flat", sad="black", ex=["lamp"]), pardes=dict(shape="step", col="green", tyre="tan", bar="city", sad="brown", ex=["fen", "rack", "lamp"]), maslul=dict(shape="classic", col="mustard", tyre="tan", bar="drop", sad="brown", ex=[]))
