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
    if n[:3] == "sh_": A = np.asarray(i).copy(); w_ = A.shape[1]; A[..., 3] = (A[..., 3] * np.clip((w_ - 1 - np.arange(w_)) / 330, 0, 1)[None]).astype("uint8"); i = Image.fromarray(A)      # the shadow goes out before its picture ends
    a = np.asarray(i)[..., 3]; ys, xs = np.where(a > 3)
    if not len(xs): continue
    c = [max(0, xs.min() - 2), max(0, ys.min() - 2), min(i.width, xs.max() + 3), min(i.height, ys.max() + 3)]; c = [int(q) for q in c]; kx, ky = (x[2] - x[0]) / i.width, (x[3] - x[1]) / i.height; box[n] = [round(x[0] + c[0] * kx, 1), round(x[1] + c[1] * ky, 1), round(x[0] + c[2] * kx, 1), round(x[1] + c[3] * ky, 1)]; i = i.crop(c); both(i, n, 86)
H = json.load(open("home.json"))
for k, h in H.items(): b = h["box"]; h["up"] = [max(0, b[0] - 60), max(0, b[1] - 90), b[2] + 60, min(1800, b[3] + 60)]
Q = json.load(open("out/quad.json")); json.dump(dict(home=H, box=box, eyes=Q["eyes"], text=Q["text"]), open("app/src/geo.json", "w"))
if os.path.exists("out/near_stage.png") and os.path.exists("out/pol.png"):
    near = Image.open("out/near_stage.png").convert("RGBA"); L_ = lambda f: Image.open(f).convert("RGB"); far, pol = L_("out/far.png"), L_("out/pol.png"); crisp = lambda i: Image.fromarray((np.clip((np.asarray(i) / 255. - .5) * 1.12 + .55, 0, 1) * 255).astype("uint8"))
    def on(i): i = i.convert("RGBA"); i.alpha_composite(near); return i.convert("RGB")
    for n, i in (("stage", on(far.filter(ImageFilter.GaussianBlur(7)))), ("sharp", on(crisp(far))), ("clear", on(crisp(pol))), ("eyes", crisp(far)), ("eyesp", crisp(pol))):
        if new(f"app/img/{n}.webp"): i.save(f"app/img/{n}.webp", quality=84, method=6); i.resize((1440, 900), 1).save(f"app/img/s_{n}.webp", quality=82, method=6)
    if new("app/img/wall.webp"): far.crop((300, 60, 1100, 700)).filter(ImageFilter.GaussianBlur(14)).save("app/img/wall.webp", quality=80, method=6)
if os.path.exists("out/home_low.png") and new("app/img/low.webp"): i = Image.open("out/home_low.png").convert("RGB"); i.save("app/img/low.webp", quality=86, method=6); i.resize((1440, 900), 1).save("app/img/s_low.webp", quality=84, method=6)
for k in H:
    if os.path.exists(f"out/up_{k}.png") and new(f"app/img/up_{k}.webp"): Image.open(f"out/up_{k}.png").convert("RGB").save(f"app/img/up_{k}.webp", quality=85, method=6)
