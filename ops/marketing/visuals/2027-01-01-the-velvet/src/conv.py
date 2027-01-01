# out/*.png -> app/img/*.webp and app/src/data.json
import os, json, numpy as np; from PIL import Image; from tone import pic
O, I = "out/", "app/img/"; os.makedirs(I, exist_ok=True); K = ("ring", "ear", "neck", "brac"); S = 640
AREA = dict(neck=[(95, 285), (296, 285), (296, 395), (280, 470), (270, 494), (80, 494)], ring=[(291, 392), (302, 358), (338, 358), (376, 392), (384, 410), (384, 494), (270, 494), (281, 470)], brac=[(300, 283), (520, 283), (548, 375), (470, 392), (378, 392), (338, 358), (302, 356)], ear=[(384, 394), (470, 392), (548, 375), (562, 494), (384, 494)])
AREA["in"] = [(140, 281), (500, 281), (523, 296), (563, 465), (553, 492), (87, 492), (77, 465), (117, 296)]
AT = dict(neck=(.325, .64, .20), ring=(.515, .635, .19), brac=(.66, .535, .275), ear=(.72, .672, .20)); HIT = dict(neck=(.345, .595, .20, .25), ring=(.515, .64, .13, .17), brac=(.66, .535, .28, .17), ear=(.72, .675, .19, .14))
def grade(im, n, m):  # pearls up to real pearl white, the small rubies down to real ruby
    if n[0] not in "pr": return im
    a = np.asarray(im.convert("RGBA"), "f4").copy(); k = 1 - np.asarray(m.convert("L"), "f4")[..., None] / 255; c = a[..., :3] / 255
    if n[0] == "p": g = np.clip(c * np.array((1.19, 1.20, 1.19)), 0, 1); g = 1 - (1 - g) ** 1.22
    elif n == "r_brac": r = np.clip((c[..., :1] - c[..., 1:2]) * 3.2, 0, 1); g = c * (1 - r) + r * np.stack([c[..., 0] * .88, c[..., 1] * .42, c[..., 2] * .55], 2)
    else: return im
    a[..., :3] = (c * (1 - k) + g * k) * 255; return Image.fromarray(a.clip(0, 255).astype("u1"))
save = lambda im, n, q=84: im.save(I + n + ".webp", quality=q, method=6)
def inside(poly, x, y): r = False; j = len(poly) - 1; return [r := r ^ ((poly[i][1] > y) != (poly[i - 1][1] > y) and x < (poly[i - 1][0] - poly[i][0]) * (y - poly[i][1]) / (poly[i - 1][1] - poly[i][1]) + poly[i][0]) for i in range(len(poly))][-1]
G = {}
ONE = os.environ.get("ONE"); WHAT = os.environ.get("WHAT", "all")
for s in ONE or "drgp":
    if os.path.exists(f"{O}base_{s}.png"):
        b = Image.open(f"{O}base_{s}.png"); e = Image.open(f"{O}empty_{s}.png"); save(b, f"base_{s}", 86); save(e, f"empty_{s}", 80); a = np.asarray(b.convert("RGB"), "f4"); d = np.abs(a - np.asarray(e.convert("RGB"), "f4")).max(2); lum = a.min(2) * (d > 40); pts = []; r = np.random.default_rng(5); ys, xs = np.where(lum > (232 if s in "dr" else 205)); o = r.permutation(len(xs))
        for i in o:
            p = (xs[i] / b.width, ys[i] / b.height)
            if all((p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 > .06 ** 2 for q in pts): pts.append(p)
            if len(pts) == (10 if s in "dr" else 5): break
        G[s] = [[round(x, 4), round(y, 4), [1, .7, .85][k % 3]] for k, (x, y) in enumerate(pts)]
    if os.path.exists(f"{O}cloth_{s}.png"): save(Image.open(f"{O}cloth_{s}.png"), f"cloth_{s}", 82)
    for i in range(18 if WHAT == 'all' else 0):
        f = f"{O}lid_{s}_{i}.png"
        if os.path.exists(f): save(Image.open(f), f"lid_{s}_{i}", 80)
    for k in K if WHAT != 'glint' else ():
        n = f"{s}_{k}"
        for i in range(21):
            if not os.path.exists(f"{O}{n}_{i}_m.png"): continue
            m = Image.open(f"{O}{n}_{i}_m.png"); save(grade(Image.open(f"{O}{n}_{i}.png"), n, m), f"{n}_{i}", 80)
            if n != "p_neck": w = Image.new("RGBA", m.size, (255, 255, 255, 255)); w.putalpha(m); w.save(f"{I}{n}_{i}_m.webp", quality=10, alpha_quality=70, method=6)
        for t in ("white",) if n == "p_neck" else ("white", "yellow", "rose"):
            if os.path.exists(f"{O}{n}_6_m.png"): save(grade(pic(f"{O}{n}_6", t), n, Image.open(f"{O}{n}_6_m.png")).resize((380, 380), Image.LANCZOS), f"c_{n}_{t}", 84)
ONE or json.dump(dict(area={k: [[round(x / S, 4), round(y / S, 4)] for x, y in v] for k, v in AREA.items()}, at=AT, hit=HIT, glint=G, cut=["d_neck", "r_neck"]), open("app/src/data.json", "w"))
print(len(os.listdir(I)), sum(os.path.getsize(I + f) for f in os.listdir(I)) // 1000, "KB")
