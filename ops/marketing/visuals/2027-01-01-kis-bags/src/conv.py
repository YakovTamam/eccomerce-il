# EXR layers -> pictures in four leathers; the colour is mixed in light: black leather + colour x (white leather - black leather)
import sys, os, json, glob, numpy as np, bpy
from PIL import Image
O = "app/img"; os.makedirs(O, exist_ok=True); COL = dict(cognac=(.37, .135, .048), black=(.021, .020, .022), wine=(.19, .016, .030), cream=(.66, .54, .36)); N = 12
def exr(p): i = bpy.data.images.load(os.path.abspath(p)); i.colorspace_settings.name = "Non-Color"; w, h = i.size; a = np.empty(w * h * 4, "f4"); i.pixels.foreach_get(a); bpy.data.images.remove(i); return a.reshape(h, w, 4)[::-1]
film = lambda x: np.clip(np.where(x < .55, x, .55 + .45 * (1 - np.exp(-(x - .55) / .45))), 0, 1)
def enc(a): al = np.clip(a[..., 3:], 0, 1); c = film(a[..., :3] / np.maximum(al, 1e-3) * 1.08); s = np.where(c < .0031308, c * 12.92, 1.055 * np.maximum(c, 1e-6) ** (1 / 2.4) - .055); return Image.fromarray((np.concatenate([s, al], 2) * 255 + .5).clip(0, 255).astype("u1"))
def save(i, n, q=82): i.save(f"{O}/{n}.webp", quality=q, method=5, alpha_quality=90)
for b in sys.argv[1:] or ("mini", "side", "tote", "pack"):
    for k in [str(i) for i in range(N - 1)] + ["back", "front"]:
        f = f"out/{b}_{k}_"
        if not os.path.exists(f + "b.exr") or os.path.exists(f"{O}/{b}_cream_{k}.webp"): continue
        w, z = exr(f + "w.exr"), exr(f + "b.exr")
        for n, c in COL.items():
            a = z.copy(); a[..., :3] += np.clip(w[..., :3] - z[..., :3], 0, None) / .8 * np.array(c, "f4"); im = enc(a); save(im, f"{b}_{n}_{k}")
            if k == "0": t = im.crop(im.getbbox()); t.thumbnail((420, 420), 3); save(t, f"c_{b}_{n}", 84)
    for i in (0, 1):
        f = f"out/{b}_shadow{i}.exr"
        if os.path.exists(f): a = exr(f)[..., 3]; h, w = a.shape; Y, X = np.mgrid[0:h, 0:w]; e = np.minimum(np.minimum(X, w - 1 - X), np.minimum(Y, h - 1 - Y)) / (w * .26); e = np.clip(e, 0, 1); a = np.clip(a - np.percentile(a, 8), 0, 1) * e * e * (3 - 2 * e); Image.fromarray(np.dstack([np.full(a.shape, 30, "u1"), np.full(a.shape, 30, "u1"), np.full(a.shape, 5, "u1"), (np.clip(a, 0, 1) * 235).astype("u1")])).resize((400, 400), 3).save(f"{O}/{b}_shadow{i}.webp", quality=80)
if not sys.argv[1:]:
    D = {}
    for f in glob.glob("out/i_*.json"): n = os.path.basename(f)[2:-5]; K, px, cz = json.load(open(f)); im = enc(exr(f"out/i_{n}.exr")); x0, y0, x1, y1 = im.getbbox(); save(im.crop((x0, y0, x1, y1)), "i_" + n, 86); D[n] = dict(k=K, x=x0 - px / 2, y=y0 - px / 2, w=x1 - x0, h=y1 - y0, cz=cz)
    json.dump(D, open("app/src/data.json", "w"))
