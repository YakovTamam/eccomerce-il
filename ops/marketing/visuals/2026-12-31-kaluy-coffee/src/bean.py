# One coffee bean at any roast. 1 unit = half its length. bean(r) -> verts, faces, colour, roughness ; r: 0 green .. 1 oily dark
import numpy as np
from scipy.ndimage import map_coordinates, gaussian_filter
_v = {}
def noise(p, f, seed, oct=1, st=(1, 1, 1)):   # smooth value noise in 3d, about -1..1
    o = 0; a = 1; s = 0
    for k in range(oct):
        if (seed + k) not in _v: _v[seed + k] = np.random.default_rng(seed + k).normal(0, 1, (48, 48, 48)).astype("f4")
        q = (p * np.array(st) * f * 2 ** k + 7.3 * k).T; o = o + a * map_coordinates(_v[seed + k], q, order=3 if k < 2 else 1, mode="grid-wrap"); s += a * a; a *= .55
    return o / np.sqrt(s) * 1.35
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def key(r, *st):   # colours between stops
    x = [s[0] for s in st]; return np.array([np.interp(r, x, [s[1][k] for s in st]) for k in range(3)])
lin = lambda h: np.array([((int(h[i:i + 2], 16) / 255 + .055) / 1.055) ** 2.4 for i in (0, 2, 4)])
def bean(r, n=1300):
    th = np.linspace(0, 2 * np.pi, n, endpoint=False); ph = np.linspace(0, 1, n // 2) ** .92 * np.pi   # the pole looks at the camera: most points on the cut side
    T, P = np.meshgrid(th, ph); d = np.stack([np.sin(P) * np.cos(T), np.sin(P) * np.sin(T), np.cos(P)], -1).reshape(-1, 3)
    sw = 1 + .13 * ss(.3, .85, r)   # a bean swells when it cracks
    x, y, z = d.T; e = 2.08; q = (np.abs(x) ** e + np.abs(y) ** e) ** (1 / e); rr = np.sqrt(x * x + y * y) + 1e-9; k = rr / np.maximum(q, 1e-9); X = x * (.55 + .45 * k); Y = y * (.55 + .45 * k)
    A, B = 1.0, .70 + .035 * r; Y = Y * (1 + .07 * X) * (1 - .10 * X ** 4); Zf = .30 * np.clip(z, 0, 1) ** .62; Zb = -.52 * np.abs(np.clip(z, -1, 0)) ** .93
    px, py, pz = X * A, Y * B, np.where(z > 0, Zf, Zb)
    # the cut: an S from end to end, lips rolled inwards
    c = .075 * np.sin(px * 2.9 + .35) + .018 * noise(np.column_stack([px, px * 0, px * 0]), 1.7, 91); D = py - c; end = ss(1.02, .80, np.abs(px)); w = (.034 + .016 * ss(.3, .9, r)) * (1 + .35 * noise(np.column_stack([px, px * 0, px * 0 + 3]), 2.2, 92)) * (.35 + .65 * end); f = z > 0
    ad = np.abs(D); groove = np.exp(-(ad / w) ** 4) * f; lip = np.exp(-((ad - w * 2.6) / (w * 2.6)) ** 2) * f * end
    pz = pz + f * (.050 * np.exp(-((ad - .24) / .17) ** 2) * end * ss(0, .5, z) + .030 * lip) - groove * (.04 + .115 * end) - f * .055 * np.exp(-(ad / .10) ** 2) * end
    p = np.column_stack([px, py, pz]); nrm = np.column_stack([px / A ** 2, py / B ** 2, np.where(z > 0, .55 * np.clip(z, 0, 1) / .3, pz / .52 ** 2)]); nrm /= np.linalg.norm(nrm, axis=1)[:, None]
    # skin: long folds that follow the outline, small pits, slightly uneven body
    W = ss(.22, .75, r); big = noise(p, 1.6, 11, 2); wp = np.column_stack([noise(p, 1.5, 21), noise(p, 1.5, 22), noise(p, 1.5, 23)]); an = np.arctan2(D / B, px); ra = np.sqrt(px ** 2 + (D / B) ** 2); near = np.exp(-(ad / .30) ** 2) * f; edge = ss(.45, .95, ra); fl = np.column_stack([px * 1.1, D * 4.2, pz * 3.4]) + wp * .28; fold = noise(fl, 1.55, 31, 2); ridge = np.clip(1.15 - 1.5 * np.sqrt(fold ** 2 + .05), -1, 1) * (.35 + .65 * np.maximum(edge, near * .8)); fine = noise(p, 26, 41, 3); pit = noise(p, 60, 51, 2)
    h = .012 * big + W * (.0100 * ridge * (1 - groove)) + (.0005 + .0009 * W) * fine + .0003 * W * pit; h *= 1 - .7 * groove
    p = p + nrm * h[:, None]; p *= np.array([sw, sw, sw * (1 + .10 * W)])
    # colour
    base = key(r, (0, lin("a9b08a")), (.17, lin("c9b36c")), (.33, lin("b9803f")), (.5, lin("94592a")), (.67, lin("6a3a1c")), (.83, lin("4a2812")), (1, lin("3a2012"))); chaff = key(r, (0, lin("cfd0b2")), (.17, lin("dcca94")), (.33, lin("d9b27a")), (.5, lin("cfa06a")), (.67, lin("cf9c6a")), (.83, lin("ab7549")), (1, lin("7a4c2e")))
    v = 1 + (.10 + .16 * W) * big * .5 + .22 * W * ridge * .6 + .05 * fine + .05 * pit; dark = np.exp(-(np.clip(ad - w, 0, None) / .05) ** 2) * f * .35 * W + .18 * W * ss(.75, 1, np.abs(px)); v = np.clip(v - dark, .25, 1.6)
    col = base[None] * v[:, None]; skin = ss(.25, 1.0, noise(p, 3.1, 61, 3)) * (1 - ss(.25, .6, r)) * .45; col = col * (1 - skin[:, None]) + chaff[None] * skin[:, None]
    g = np.clip(groove * 1.25, 0, 1) * (.78 + .22 * noise(p, 18, 71, 2)); g = np.clip(g, 0, 1)[:, None]; col = col * (1 - g) + chaff[None] * (.9 + .25 * noise(np.column_stack([px, D * 6, pz]), 9, 81, 2)[:, None]) * g
    oil = ss(.78, 1.0, r); rough = np.interp(r, [0, .2, .5, .75, 1], [.50, .56, .50, .41, .30]) + .05 * fine * .6 + .10 * (1 - np.clip(ridge, 0, 1)) * W; rough = np.clip(rough + .35 * g[:, 0], .12, .95)
    m = len(ph); a = np.arange(n * m).reshape(m, n); b = np.roll(a, -1, 1); F = np.stack([a[:-1], a[1:], b[1:], b[:-1]], -1).reshape(-1, 4)
    return p.astype("f4"), F, np.clip(col, 0, 1).astype("f4"), rough.astype("f4"), float(oil)
