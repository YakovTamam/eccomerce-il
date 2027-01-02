# the light of every candle as a picture of its own (gamma 2.6, each with its own top), and a map of what can be coloured: app/img and app/src/geo.json
import bpy, json, os, sys, numpy as np; from PIL import Image
os.makedirs("app/img", exist_ok=True); G = json.load(open("out/geo.json")); N = ["dusk", "taper", "tall", "short", "jar", "bowl", "lantern", "niche"]; top = []; GAIN = 1.0; rng = np.random.default_rng(1)
def exr(f): i = bpy.data.images.load(os.path.abspath(f)); w, h = i.size; a = np.empty(w * h * 4, "f4"); i.pixels.foreach_get(a); return np.maximum(a.reshape(h, w, 4)[::-1, :, :3], 0)
def save(a, n, q): i = Image.fromarray(a); i.save(f"app/img/{n}.webp", quality=q, method=6); i.resize((1280, 800), 1).save(f"app/img/s_{n}.webp", quality=q - 4, method=6)
for n in N:
    if not os.path.exists(f"out/L_{n}.exr"): top.append(1); save(np.zeros((1200, 1920, 3), "u1"), f"l_{n}", 50); continue
    a = exr(f"out/L_{n}.exr"); m = float(np.clip(np.percentile(a, 99.9) * 1.15, .05, 14)); top.append(round(m * (1 if n == "dusk" else GAIN), 4)); e = np.clip(a / m, 0, 1) ** (1 / 2.6) * 255; save(np.clip(e + rng.uniform(-.5, .5, e.shape) + .5, 0, 255).astype("u1"), f"l_{n}", 88)
K = N[1:] + ["box"]; M = np.stack([np.asarray(Image.open(f"out/M_{k}.png").convert("L"), "f4") / 255 for k in K]); idx = M.argmax(0); cov = M.max(0)
from scipy.ndimage import distance_transform_edt as edt
_, (iy, ix) = edt(cov < .5, return_indices=True); idx = idx[iy, ix]; rgb = np.stack([cov * 255, idx * 32 + 16, np.zeros_like(cov)], 2).astype("u1")
for s, p in (((1920, 1200), ""), ((1280, 800), "s_")): i = Image.fromarray(rgb); a = np.asarray(i.resize(s, 1)).copy(); a[..., 1] = np.asarray(i.resize(s, 0))[..., 1]; Image.fromarray(a).save(f"app/img/{p}map.webp", lossless=True, exact=True, quality=100)
h, w = cov.shape; bb = {}
for j, k in enumerate(K): y, x = np.where(M[j] > .5); q = 2880 / w; bb[k] = [round(float(v * q)) for v in (x.min(), y.min(), x.max(), y.max())]
json.dump(dict(top=top, flames=G["flames"], card=[p[:2] for p in G["card"]], box=bb), open("app/src/geo.json", "w")); print(top, bb)
# img/plain.webp, for a browser without WebGL 2, is this same room with everything lit: app/plain.cjs takes it from the page
