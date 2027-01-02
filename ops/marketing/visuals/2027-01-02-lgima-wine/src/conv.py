# out/*.png -> app/img: every bottle pose, its shadow, the wine in the glass, the stream, the flavours and the crate, each cut out of its own render; and app/src/geo.json
import json, os, math, numpy as np; from PIL import Image, ImageDraw, ImageFilter; from scipy.ndimage import maximum_filter, gaussian_filter; from scipy.spatial import ConvexHull
os.makedirs("app/img", exist_ok=True); G = json.load(open("out/geo.json")); K = 1920 / 2880; WS = ["bazelet", "shvil", "shkia", "tal", "inbar"]; NP = G["NP"]; has = lambda n: os.path.exists(f"out/{n}.png"); im = lambda n: np.asarray(Image.open(f"out/{n}.png").convert("RGB"), "f4") / 255
def out(a, n, q=86, k=.6):
    i = Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype("u1")); i.save(f"app/img/{n}.webp", quality=q, method=6, alpha_quality=90); i.resize((max(1, round(i.width * k)), max(1, round(i.height * k))), 1).save(f"app/img/s_{n}.webp", quality=q - 4, method=6, alpha_quality=85)
ss = lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); P = im("plate"); out(P, "plate", 88, 1280 / 1920)
# where the bottle is: the same path as in vine.py
BH = 30.1; GX = 7.5; M = (GX - 3.0, 26.6); sm = lambda t: (lambda t: t * t * (3 - 2 * t))(min(1, max(0, t))); SIL = [(3.3, 0), (3.85, .5), (3.90, 1), (3.90, 17.6), (3.78, 18.9), (3.26, 20.4), (2.36, 21.8), (1.76, 23.2), (1.60, 24.6), (1.55, 28.9), (1.74, 29.5), (1.66, 30.2)]
def pose(p): th = math.radians(104) * sm((p - .25) / .75); Q = [np.array(v, float) for v in ((-14, BH), (-8, 42), (2, 42), M)]; u = p ** 1.15; m = (1 - u) ** 3 * Q[0] + 3 * u * (1 - u) ** 2 * Q[1] + 3 * u * u * (1 - u) * Q[2] + u ** 3 * Q[3]; b = m - BH * np.array([math.sin(th), math.cos(th)]); return b[0], max(.02, b[1]), th
cam = lambda x, y, z: ((950 + 3000 * x / (100 + y)) * K, (690 - 3000 * (z - 24) / (100 + y)) * K)
def sil(p):      # the outline of the bottle as the camera sees it: every slice of it is a hull of two rings
    x, z, th = pose(p); a, r_ = np.array([math.sin(th), 0, math.cos(th)]), np.array([math.cos(th), 0, -math.sin(th)]); ring = lambda r, h: [cam(*(np.array([x, 0, z]) + a * h + r * (r_ * math.cos(t) + np.array([0, 1, 0]) * math.sin(t)))) for t in np.linspace(0, 2 * math.pi, 40, endpoint=False)]; L = []
    for (r0, h0), (r1, h1) in zip(SIL, SIL[1:]): q = np.array(ring(r0, h0) + ring(r1, h1)); L.append([tuple(v) for v in q[ConvexHull(q).vertices]])
    return L
def mask(poly, grow=0): i = Image.new("L", (1920 * 3, 1200 * 3)); [ImageDraw.Draw(i).polygon([(a * 3, b * 3) for a, b in q], fill=255) for q in (poly if isinstance(poly[0], list) else [poly])]; i = i.filter(ImageFilter.MaxFilter(3)); a = np.asarray(i.resize((1920, 1200), 4), "f4") / 255; return maximum_filter(a, grow) if grow else a
def shade(f, m, box, n, lim=.05, up=3):      # what got darker, as a colour to lay over the plate
    x0, y0, x1, y1 = (round(v * K) for v in box); a = np.clip(1 - (gaussian_filter(f, (1.5, 1.5, 0)) + .01) / (gaussian_filter(P, (1.5, 1.5, 0)) + .01), 0, 1).max(2); a = ss(a, lim * .5, lim * 1.6) * a * (1 - m); c = np.clip((f - P * (1 - a[..., None])) / np.maximum(a[..., None], .02), 0, 1); q = np.dstack([c, a])[y0:y1, x0:x1]; pm = q.copy(); pm[..., :3] *= q[..., 3:]; i = [Image.fromarray(pm[..., j]).resize(((x1 - x0) // up, (y1 - y0) // up), 4) for j in range(4)]; r = np.dstack([np.asarray(v) for v in i]); r[..., :3] /= np.maximum(r[..., 3:], .004); out(r, n, 82, 1)
BOX = []; SH = [0, 960, 2040, 1800]
for i in range(NP):
    poly = sil(i / (NP - 1)); m = mask(poly, 3); ys, xs = np.where(m > .01); b = [max(0, xs.min() - 2), max(0, ys.min() - 2), min(1920, xs.max() + 3), min(1200, ys.max() + 3)]; BOX.append([round(v / K, 2) for v in b])
    for w in WS:
        if not has(f"b_{w}_{i}"): continue
        f = im(f"b_{w}_{i}"); d = gaussian_filter(np.abs(f - P).max(2), .6); a = np.minimum(m, np.maximum(ss(d, .01, .05), mask(poly))); out(np.dstack([f, a])[b[1]:b[3], b[0]:b[2]], f"b_{w}_{i}", 84); shade(f, maximum_filter(m, 9), SH, f"h_{w}_{i}")
WARM = dict(tal=(1, .87, .58), shkia=(1, .63, .53))
def warm(f, w, i):      # pale wine bends the evening sky into the glass and turns blue: give it back its own colour, where the wine is
    if w not in WARM or not has(f"g_shvil_{i}"): return f
    o = im(f"g_shvil_{i}"); z = ss(gaussian_filter(np.abs(f - o).max(2), 1), .03, .12); t = np.array(WARM[w]); own = t * f.max(2, keepdims=True); cold = np.maximum(ss(f[..., 2] / np.maximum(f[..., 0], .01), t[2] * .95, t[2] * 1.35), ss(f[..., 1] / np.maximum(f[..., 0], .01), t[1] * 1.03, t[1] * 1.2) * (f[..., 2] > f[..., 1] * .7)); z = gaussian_filter(z * cold, 1)[..., None] * .88; return f * (1 - z) + own * z
GB = [1005, 675, 1350, 1440]; gx = [round(v * K) for v in GB]
for w in WS:
    for i in range(9):
        if not has(f"g_{w}_{i}"): continue
        f = im(f"g_{w}_{i}"); f = np.where(f.max(2, keepdims=True) == 0, P, f); f = warm(f, w, i); d = maximum_filter(gaussian_filter(np.abs(f - P).max(2), .8), 3); a = ss(d, .025, .07); y, x = np.mgrid[:1200, :1920]; cut = np.ones_like(a); cut[round(1180 * K):] = 0; a = a * gaussian_filter(cut, 3); out(np.dstack([f, a])[gx[1]:gx[3], gx[0]:gx[2]], f"g_{w}_{i}")
        if i == 8: gm = np.zeros_like(a); gm[:round(1400 * K), round(1020 * K):round(1330 * K)] = 1; gm[:round(1250 * K)] = 1; shade(f, gaussian_filter(gm, 4), [960, 1230, 2040, 1800], f"k_{w}", .07)
    if has("s_none_0") and has(f"s_{w}_5"):
        q = [round(v * K) for v in (1060, 590, 1225, 1120)]; P0 = im("s_none_0"); L = []
        for i in range(6): f = im(f"s_{w}_{i}"); d = gaussian_filter(np.abs(f - P0).max(2), .5); z = ss(d, .03, .10); L.append(np.dstack([f, z])[q[1]:q[3], q[0]:q[2]])
        out(np.concatenate(L, 1), f"s_{w}", 88)
for n in "plum pepper vanilla strawberry cherry rose peach grapefruit raspberry lemon apple mint apricot orange almond".split():
    if has(f"f_{n}_15"): out(np.concatenate([np.asarray(Image.open(f"out/f_{n}_{i}.png").convert("RGBA").resize((240, 240), 1), "f4") / 255 for i in range(16)], 1), f"f_{n}", 84)
CR = {}
if os.path.exists("out/crate.json"):
    q = json.load(open("out/crate.json")); cam, at = np.array([1, -88, 78.]), np.array([1, -3, 2.]); fw = at - cam; fw /= np.linalg.norm(fw); rt = np.cross(fw, (0, 0, 1)); rt /= np.linalg.norm(rt); up = np.cross(rt, fw)
    def see(x, y, z): c, s = math.cos(.06), math.sin(.06); v = np.array([1 + x * c - y * s, -6 + x * s + y * c, z]) - cam; d = v @ fw; return [round(960 + 3000 * (v @ rt) / d, 1), round(900 - 3000 * (v @ up) / d, 1)]
    CR = dict(text=q["text"], cuts=[[see(-16 + 8 * i, y, 7.5) for y in (17, -17)] for i in range(5)], box=[150, 380, 1900, 1480])
    if has("c_empty"): out(im("c_empty"), "c_empty", 88, 1280 / 1920)
    b = [round(v * K) for v in CR["box"]]; 
    lie = np.zeros((1200, 1920), "f4")      # the six places a bottle lies in, with a soft edge that takes its shadow along
    for i in range(6):
        ring = lambda r, h: [see(-20 + 8 * i + r * math.cos(a), -15.1 + h, 6.3 + r * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 24, endpoint=False)]
        for (r0, h0), (r1, h1) in zip(SIL, SIL[1:]): q = np.array(ring(r0, h0) + ring(r1, h1)); lie = np.maximum(lie, mask([(a * K, b * K) for a, b in q[ConvexHull(q).vertices]]))
    halo = gaussian_filter(maximum_filter(lie, 17), 7); lie = np.maximum(gaussian_filter(maximum_filter(lie, 3), .7), ss(halo, .12, .95) * .9)
    for w in WS:
        if has(f"c_{w}"): out(np.dstack([im(f"c_{w}"), lie])[b[1]:b[3], b[0]:b[2]], f"c_{w}", 88, 1280 / 1920)
json.dump(dict(NP=NP, bottle=BOX, shade=SH, glass=GB, gshade=[960, 1230, 2040, 1800], stream=[1060, 590, 1225, 1120], levels=G["levels"], rim=G["rim"], crate=CR), open("app/src/geo.json", "w")); print(json.dumps(CR)[:400])
