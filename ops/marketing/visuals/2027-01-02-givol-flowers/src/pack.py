# the jug, the paper that goes round a bouquet, the bow, the card
from flora import *
def spline(P, n=70): from scipy.interpolate import PchipInterpolator as PI_; P = np.array(P, float); s = np.r_[0, np.cumsum(np.hypot(*np.diff(P, axis=0).T))]; t = np.linspace(0, s[-1], n); q = np.stack([PI_(s, P[:, i])(t) for i in (0, 1)], 1); k = np.exp(-np.arange(-3, 4) ** 2 / 4); k /= k.sum(); q2 = np.stack([np.convolve(np.pad(q[:, i], 3, "edge"), k, "valid") for i in (0, 1)], 1); q2[0], q2[-1] = q[0], q[-1]; return q2
OUT = spline([(4.1, 0), (4.6, .25), (5.6, 3.0), (5.75, 6.0), (4.9, 9.4), (3.75, 12), (3.7, 13), (4.25, 14.3)]); SHAPES = dict(jug=OUT, tall=spline([(3.4, 0), (3.8, .3), (4.1, 6), (4.0, 11), (3.8, 14), (4.0, 14.6)]), round=spline([(4.0, 0), (5.0, .5), (7.0, 4.5), (6.6, 8.5), (4.3, 11.4), (3.9, 12.6), (4.4, 13.6)]), cone=spline([(3.6, 0), (4.0, .3), (4.6, 7), (5.4, 13.6), (5.5, 14)]))
def jug(m, g=I4, sh="jug", handle=False):
    o = SHAPES[sh]; i = o[::-1].copy(); i[:, 0] = np.maximum(i[:, 0] - .38, .1); i[-1] = (0, .7); i = i[:-4]; top = o[-1]; lathe("jug", [(0, 0), *map(tuple, o), (top[0] - .12, top[1] + .2), (top[0] - .28, top[1] + .16), *map(tuple, i), (0, .8)], m, n=128, mat=g, smooth=70)
def front(m, g=I4, sh="jug"):   # only its near side: it hides the stems that stand in it
    o = SHAPES[sh]; top = o[-1]; P = [*map(tuple, o), (top[0] - .12, top[1] + .2), (top[0] - .28, top[1] + .16)]; a = np.linspace(-pi, 0, 65); loft("jf", [np.stack([r * np.cos(a), r * np.sin(a), np.full(65, z)], 1) for r, z in P], m, closed=False, smooth=70, mat=g)
def papers():
    for n, c in dict(kraft=(.46, .30, .165), white=(.84, .81, .75), blush=(.72, .40, .33)).items():
        m, b = principled(n, **{"Roughness": .82, "Sheen Weight": .1}); N, L, b = nodes(m); z = noise(N, L, coords(N, L), .6, 9, .8); L(ramp(N, L, z, [(.3, tuple(q * .88 for q in c)), (.66, c)]), b.inputs["Base Color"]); bump(N, L, noise(N, L, coords(N, L), 7, 6), b, .18, .03); t = N("ShaderNodeBsdfTranslucent"); t.inputs[0].default_value = (*c, 1); x = N("ShaderNodeMixShader"); x.inputs[0].default_value = .16; L(b.outputs[0], x.inputs[1]); L(t.outputs[0], x.inputs[2]); L(x.outputs[0], [q for q in m.node_tree.nodes if q.type == "OUTPUT_MATERIAL"][0].inputs[0])
    for n, c in dict(r_kraft=(.50, .045, .035), r_white=(.055, .13, .10), r_blush=(.80, .72, .60)).items(): principled(n, **{"Base Color": (*c, 1), "Roughness": .38, "Sheen Weight": .6, "Coat Weight": .15})
    principled("card", **{"Base Color": (.88, .84, .76, 1), "Roughness": .8}); principled("string", **{"Base Color": (.50, .34, .17, 1), "Roughness": .95})
def paper(m, t, side):   # t: 0 a sheet behind the flowers, 1 closed round them. side: "b" what is behind the stems, "f" what is before them
    sm = lambda q: cl(q) ** 2 * (3 - 2 * cl(q)); A0 = mix(1.05, 3.75, sm(t)); ti = sm((t - .35) / .65); na, nz = 181, 46; a = np.linspace(-A0, A0, na); z = np.linspace(4.2, 27.5, nz); ZT = np.zeros((nz, na)); P = np.zeros((nz, na, 3)); r = np.random.default_rng(3); ph = r.uniform(0, 6.3, 8)
    for i, zz in enumerate(z):
        q = (zz - TIE) / (27.5 - TIE); up = cl(q); dn = cl(-q * 2.6); tight = mix(6.2, 2.75, ti); wide = mix(17, 13.6, ti)
        fold = (.10 + .95 * up + .5 * dn) * (.55 * np.sin(a * 5.3 + ph[0]) + .35 * np.sin(a * 9.1 + ph[1] + zz * .05) + .22 * np.sin(a * 15 + ph[2])) * mix(.5, 1, ti) + .10 * np.sin(a * 31 + ph[3]) * math.exp(-(q * 7) ** 2) * ti
        rr = tight + (wide - tight) * up ** .78 + 2.6 * dn * ti + fold + .32 * (np.abs(a) / 3.14) * (1 if t > .1 else 0) + .25 * np.sign(a) * np.clip(np.abs(a) - 2.5, 0, 1); k = np.cos(a); top = 1 - .50 * np.clip((1 - k) / 2, 0, 1) ** 1.1 + .035 * np.sin(a * 7 + ph[4]) + .02 * np.sin(a * 17 + ph[5]); z2 = TIE + (zz - TIE) * (top if zz > TIE else 1 + .10 * np.sin(a * 11)); f = (rr - tight) * 1
        P[i] = np.stack([np.sin(a) * rr, np.cos(a) * rr * .86, z2 + .5 * np.sin(a * 4 + 1) * up], 1)
    F = []; yc = P[..., 1]
    for i in range(nz - 1):
        for j in range(na - 1):
            fr = math.cos((a[j] + a[j + 1]) / 2) < .02
            if fr == (side == "f"): F.append((i * na + j, i * na + j + 1, (i + 1) * na + j + 1, (i + 1) * na + j))
    if not F: return
    o = mesh("pap", P.reshape(-1, 3), F, m, smooth=80); s = o.modifiers.new("s", "SOLIDIFY"); s.thickness = .05; return o
def bow(m, t):           # it is drawn tight, and then tied
    if t <= 0: return
    a = np.linspace(0, 2 * pi, 80, endpoint=False); R0 = mix(4.6, 3.15, cl(t * 2.2)); rb = lambda P, w, th=.05: ribbon(P, w, th, m)
    loft("band", [np.stack([(R0 + d) * np.cos(a), (R0 + d) * .88 * np.sin(a), TIE + h + .12 * np.sin(a * 2)], 1) for h, d in ((-.62, 0), (-.5, .12), (.5, .12), (.62, 0))], m, smooth=60); k = cl((t - .4) / .6); k = 1 + 2.1 * (k - 1) ** 3 + 1.1 * (k - 1) ** 2
    if t < .42: return
    g = Tr(.3, -R0 * .88 - .25, TIE)
    for s in (-1, 1):
        u = np.linspace(0, 1, 34); L_ = 5.0 * k; P = np.stack([s * L_ * np.sin(u * pi) ** .8 * (1 - .12 * u), -.5 - 1.3 * np.sin(u * 2 * pi) * .6 - .3 * np.sin(u * pi), .2 + 1.75 * k * np.sin(u * 2 * pi) * .75 + .5 * k * np.sin(u * pi)], 1); ribbon(P, .62, m, g, (0, .25, 1))
        v = np.linspace(0, 1, 26); Q = np.stack([s * (.3 + 2.6 * v ** .9 + .5 * np.sin(v * 5)) * k, -.55 - .9 * np.sin(v * 3.1) - .4 * np.sin(v * 7 + s), -.2 - 7.4 * v * k], 1); ribbon(Q, .58, m, g, (1, .2 * s, 0), notch=True)
    eb(.72, m, g @ Tr(0, -.55, 0), (1, .75, .95), 24)
def ribbon(P, w, m, g, across, notch=False):
    P = np.asarray(P, float); T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1)[:, None] + 1e-9; U = np.array(across, float) - T * (T @ np.array(across, float))[:, None]; U /= np.linalg.norm(U, axis=1)[:, None] + 1e-9; v = np.linspace(-1, 1, 7); G = P[:, None] + U[:, None] * (v[None, :, None] * w)
    if notch: G[-1] += T[-1] * (np.abs(v)[:, None] * .7)
    o = loft("rib", list(G), m, closed=False, smooth=80, mat=g); s = o.modifiers.new("s", "SOLIDIFY"); s.thickness = .05
def card(g, w=8.4, h=5.8): rbox(w, h, .07, "card", g, .03, 1)
RECIPE = dict(carmel=[("euca", 0), ("delph", 2), ("delph", 3), ("euca", 1), ("chamo", 4), ("delph", 6), ("chamo", 5), ("rose", 8), ("chamo", 7), ("rose", 9), ("chamo", 11), ("rose", 10), ("rose", 12)],
    darom=[("euca", 0), ("euca", 3), ("anemone", 2), ("euca", 1), ("anemone", 4), ("chamo", 5), ("anemone", 6), ("anemone", 7), ("chamo", 8), ("anemone", 10), ("chamo", 9), ("anemone", 11), ("anemone", 12)],
    shabat=[("euca", 0), ("euca", 1), ("rose", 2), ("rose", 3), ("rose", 4), ("euca", 5), ("peony", 8), ("rose", 6), ("rose", 7), ("peony", 9), ("peony", 10), ("rose", 11), ("peony", 12)],
    shuk=[("delph", 0), ("euca", 1), ("tulip", 2), ("tulip", 3), ("tulip", 4), ("tulip", 5), ("delph", 8), ("tulip", 6), ("tulip", 7), ("chamo", 9), ("peony", 11), ("chamo", 10), ("tulip", 12)])
