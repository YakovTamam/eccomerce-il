# the page's pictures: app/img full size, app/img/s_* half size for phones, and app/src/geo.json
import os, sys, json, numpy as np; from PIL import Image, ImageFilter; from scipy import ndimage as nd
O = "app/img"; os.makedirs(O, exist_ok=True); G = json.load(open("geo.json")); W, H = G["W"], G["H"]; K = 1.5; BX = (-145, -235, 290, 410); KINDS = list(G["plates"])
def put(i, n, q, m=5): i.save(f"{O}/{n}.webp", quality=q, method=m); i.resize((i.width // 2, i.height // 2), 1).save(f"{O}/s_{n}.webp", quality=q, method=m)
def have(*n): return all(os.path.exists(f"out/{x}.png") for x in n)
done = lambda n: os.path.exists(f"{O}/s_{n}.webp") and "all" not in sys.argv
rgb = lambda f, s: Image.open(f"out/{f}.png").convert("RGB").resize(s, 1)
if have("world10", "world15"):
    a, b = rgb("world10", (W, H)), rgb("world15", (W, H))
    if not done("world"): put(a, "world", 84)
    if not done("more"):     # the longer tray, only where it differs
        d = np.abs(np.asarray(a).astype("f4") - np.asarray(b)).max(2); d = nd.gaussian_filter(d, 3); m = nd.binary_dilation(d > 5, iterations=14); m[:900] = False; l, n = nd.label(m); m = l == (1 + np.argmax(nd.sum(m, l, range(1, n + 1)))); m = nd.binary_fill_holes(m); ys, xs = np.where(m); bx = [int(max(0, xs.min() - 20)), int(ys.min() - 20), int(min(W, xs.max() + 20)), int(min(H, ys.max() + 20))]; al = nd.gaussian_filter(m.astype("f4"), 7); i = b.copy(); i.putalpha(Image.fromarray((np.clip(al, 0, 1) * 255).astype("u1"))); put(i.crop(bx), "more", 84); json.dump(bx, open("more.json", "w"))
    if not done("wood"): put(a.crop((1900, 720, 2880, 1740)), "wood", 80)
    w15 = np.asarray(b).astype("f4")
    if have("dishes") and not done("dish"):
        x0, y0, x1, y1 = G["dishes"]; i = rgb("dishes", (x1 - x0, y1 - y0)); d = np.abs(np.asarray(i).astype("f4") - w15[y0:y1, x0:x1]).max(2); m = np.clip((nd.gaussian_filter(nd.maximum_filter(nd.gaussian_filter(d, 1.5), 9), 4) - 5) / 14, 0, 1); YY, XX = np.mgrid[y0:y1, x0:x1]; (ax, ay), (bx_, by) = G["edge"]; m *= np.clip((ax + (YY - ay) * (bx_ - ax) / (by - ay) - XX) / 6, 0, 1); i.putalpha(Image.fromarray((m * 255).astype("u1"))); s = m.sum(1); c = [int(260 - 75 + np.argmin(s[y - 40:y + 40]) * 0 + 0) for y in (200, 400)]; put(i, "dish", 86); print("dish rows", [int(v) for v in s[::20]])
    for k in KINDS:
        if done("u_" + k) or not have(*[f"under_{k}_{r}" for r in range(3)]): continue
        A = Image.new("RGBA", (BX[2] * 5, BX[3] * 3))
        for r in range(3):
            x0, y0, x1, y1 = G["rows"][r]; u = np.asarray(rgb(f"under_{k}_{r}", (x1 - x0, y1 - y0))); d = np.abs(u.astype("f4") - w15[y0:y1, x0:x1]).max(2); m = np.clip((nd.gaussian_filter(nd.maximum_filter(nd.gaussian_filter(d, 2), 7), 3) - 4) / 9, 0, 1); cx = [G["cells"][f"{i},{r}"][0] - x0 for i in range(5)]; p = cx[0] - cx[1]; X = np.arange(x1 - x0)
            for i in range(5):
                f = np.clip((p / 2 + 9 - np.abs(X - cx[i])) / 18, 0, 1); im = Image.fromarray(np.dstack([u, (m * f * 255).astype("u1")])); cy = G["cells"][f"{i},{r}"][1] - y0; A.paste(im.crop((round(cx[i] + BX[0]), round(cy + BX[1]), round(cx[i] + BX[0]) + BX[2], round(cy + BX[1]) + BX[3])), (BX[2] * i, BX[3] * r))
        put(A, "u_" + k, 76)
if have("chop_a", "chop_b"):
    x0, y0, x1, y1 = G["chop"]
    for n in "ab":
        if not done("chop_" + n): put(Image.open(f"out/chop_{n}.png").convert("RGBA").resize(((x1 - x0), (y1 - y0)), 1), "chop_" + n, 84)
TW, TH = round(BX[2] * K), round(BX[3] * K)
for k in KINDS:
    if done("p_" + k) or not (have(*[f"piece_{k}_{r}" for r in range(3)]) or have(*[f"piece_{k}_{r}_{e}" for r in range(3) for e in "ab"])): continue
    A = Image.new("RGBA", (TW * 5, TH * 3))
    for r in range(3):
        x0, y0, x1, y1 = G["rows"][r]; rd = lambda e: np.asarray(Image.open(f"out/piece_{k}_{r}{e}.png").convert("RGBA").resize((round((x1 - x0) * K), round((y1 - y0) * K)), 1)); cx = np.array([(G["cells"][f"{i},{r}"][0] - x0) * K for i in range(5)]); wide = have(f"piece_{k}_{r}_a", f"piece_{k}_{r}_b"); ab = [rd("_a"), rd("_b")] if wide else None
        for src, mine in (zip(ab, ((0, 2, 4), (1, 3))) if wide else [(rd(""), range(5))]):
            P = src; l, n = nd.label(P[..., 3] > 60); near = None; cs = nd.center_of_mass(P[..., 3] > 60, l, range(1, n + 1)); size = nd.sum(P[..., 3] > 60, l, range(1, n + 1)); own = np.zeros(n + 1, int) - 1
            for j, c in enumerate(cs): own[j + 1] = min(mine, key=lambda i: abs(cx[i] - c[1]))
            big = [j for j in range(n) if size[j] > 3000]; w = max((np.ptp(np.where(l == j + 1)[1]) for j in big), default=0)
            idx = nd.distance_transform_edt(l == 0, return_distances=False, return_indices=True); o = own[l[idx[0], idx[1]]]
            for i in mine:
                q = P.copy(); q[..., 3] = np.where(o == i, q[..., 3], 0); cy = (G["cells"][f"{i},{r}"][1] - y0) * K; X0, Y0 = round(cx[i] + BX[0] * K), round(cy + BX[1] * K); im = Image.fromarray(q); A.paste(im.crop((X0, Y0, X0 + TW, Y0 + TH)), (TW * i, TH * r)); al = q[..., 3] > 60; ys, xs = np.where(al); cut = xs.min() < X0 or xs.max() > X0 + TW or ys.min() < Y0 or ys.max() > Y0 + TH
                if cut or len(big) not in (len(mine), 2 * len(mine)): print("LOOK", k, i, r, "parts", len(big), "widest", w, "cut", cut)
    put(A, "p_" + k, 84); i = A.crop((TW * 2, TH, TW * 3, TH * 2)); i = i.crop(i.getbbox()); s = 190 / max(i.size); i = i.resize((round(i.width * s), round(i.height * s)), 1); c = Image.new("RGBA", (200, 200)); c.paste(i, ((200 - i.width) // 2, (200 - i.height) // 2)); c.save(f"{O}/c_{k}.webp", quality=86, method=6)
if os.path.exists("more.json"): json.dump(dict(more=json.load(open("more.json")), dishes=G["dishes"], chop=G["chop"], tip=G["tip"], cells=G["cells"], plates=G["plate0"]), open("app/src/geo.json", "w"))
print("KB", sum(os.path.getsize(f"{O}/{f}") for f in os.listdir(O)) // 1000)
