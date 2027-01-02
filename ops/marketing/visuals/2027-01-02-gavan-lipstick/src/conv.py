# the pictures of the site: app/img, and where each one goes: app/src/geo.json. Skips what is there already
import os, json, glob, numpy as np; from PIL import Image, ImageDraw, ImageFilter
os.makedirs("app/img", exist_ok=True); box = {}; new = lambda f: not os.path.exists(f)
def both(i, n, q, full=True):
    if new(f"app/img/{n}.webp"): i.save(f"app/img/{n}.webp", quality=q, method=6)
    if full and new(f"app/img/s_{n}.webp"): i.resize((max(1, round(i.width * .66)), max(1, round(i.height * .66))), 1).save(f"app/img/s_{n}.webp", quality=q - 2, method=6)
for f in sorted(glob.glob("out/*.json")):
    n = os.path.basename(f)[:-5]
    if n == "quad" or n[:2] == "o_": continue
    i = Image.open(f"out/{n}.png").convert("RGBA"); x = json.load(open(f))
    A = np.asarray(i).copy(); w_ = A.shape[1]
    if n[:3] == "sh_": A[..., 3] = (A[..., 3] * np.clip((w_ - 1 - np.arange(w_)) / 330, 0, 1)[None]).astype("uint8")      # the shadow goes out before its picture ends
    if n.endswith("bulw"): v = A[..., :3].mean(-1); hi = np.percentile(v[A[..., 3] > 250], 88); A[..., :3] = np.clip(v[..., None] * 250 / hi, 0, 255).astype("uint8")      # the light on the colour, without the colour
    if n.endswith("bulg"): A[..., 3] = np.where(A[..., 3] > 0, A[..., 3], 0)
    i = Image.fromarray(A)
    a = np.asarray(i)[..., 3]; ys, xs = np.where(a > 3)
    if not len(xs): continue
    c = [max(0, xs.min() - 2), max(0, ys.min() - 2), min(i.width, xs.max() + 3), min(i.height, ys.max() + 3)]; c = [int(q) for q in c]; kx, ky = (x[2] - x[0]) / i.width, (x[3] - x[1]) / i.height; box[n] = [round(x[0] + c[0] * kx, 1), round(x[1] + c[1] * ky, 1), round(x[0] + c[2] * kx, 1), round(x[1] + c[3] * ky, 1)]; i = i.crop(c); both(i, n, 86)
H = json.load(open("home.json"))
for k, h in H.items(): b = h["box"]; h["up"] = [max(0, b[0] - 70), max(0, b[1] - 130), b[2] + 110, min(1800, b[3] + 60)]
Q = json.load(open("out/quad.json")); json.dump(dict(home=H, box=box, text=Q["text"], tip=Q["tip"]), open("app/src/geo.json", "w"))
for n, f in (("stage", "out/stage.png"), ("low", "out/home_low.png")):
    if os.path.exists(f) and new(f"app/img/{n}.webp"): i = Image.open(f).convert("RGB"); i.save(f"app/img/{n}.webp", quality=86, method=6); i.resize((1440, 900), 1).save(f"app/img/s_{n}.webp", quality=84, method=6)
if os.path.exists("out/stage.png") and new("app/img/wall.webp"): Image.open("out/stage.png").convert("RGB").crop((600, 20, 1400, 660)).filter(ImageFilter.GaussianBlur(14)).save("app/img/wall.webp", quality=80, method=6)
for k in H:
    if os.path.exists(f"out/up_{k}.png") and new(f"app/img/up_{k}.webp"): Image.open(f"out/up_{k}.png").convert("RGB").save(f"app/img/up_{k}.webp", quality=85, method=6)
