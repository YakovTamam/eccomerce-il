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
    if n == "sh": A = np.asarray(i).copy(); al = A[..., 3].astype(float); A[..., 3] = np.minimum(al, 158) ; i = Image.fromarray(A).convert("RGBA"); i.putalpha(i.getchannel("A").filter(ImageFilter.GaussianBlur(1.2)))      # under a broken square lies wood in shade, not a hole
    a = np.asarray(i)[..., 3]; ys, xs = np.where(a > 3)
    if not len(xs): continue
    c = [max(0, xs.min() - 2), max(0, ys.min() - 2), min(i.width, xs.max() + 3), min(i.height, ys.max() + 3)]; c = [int(q) for q in c]; kx, ky = (x[2] - x[0]) / i.width, (x[3] - x[1]) / i.height; box[n] = [round(x[0] + c[0] * kx, 1), round(x[1] + c[1] * ky, 1), round(x[0] + c[2] * kx, 1), round(x[1] + c[3] * ky, 1)]; i = i.crop(c); both(i, n, 86)
H = json.load(open("home.json"))
for k, h in H.items(): b = h["box"]; h["up"] = [max(0, b[0] - 60), max(0, b[1] - 60), b[2] + 60, min(1800, b[3] + 60)]
Q = json.load(open("out/quad.json")); O = [60, 0, 1640, 900]; f0 = np.asarray(Image.open("out/o_dark_cara_00.png").convert("RGBA"))[..., 3]; ys, xs = np.where(f0 > 99); k0 = (O[2] - O[0]) / f0.shape[1]; w0 = (xs.max() - xs.min()) * k0; sc = (Q["cells"][1][1][0] - Q["cells"][1][0][0]) / w0      # the whole square in the first frame, and how much smaller it lies in the bar
for k in ('cells', 'full'): Q[k] = [[q[3], q[2], q[1], q[0]] for q in Q[k]]
json.dump(dict(home=H, box=box, cells=Q["cells"], full=Q["full"], label=Q["label"], open=O, mid=[round((xs.min() + xs.max()) / 2 * k0 * sc, 1), round((ys.min() + ys.max()) / 2 * k0 * sc, 1), round(sc * 1.04, 3)]), open("app/src/geo.json", "w"))
for f in sorted(glob.glob("out/o_*.png")): n = os.path.basename(f)[:-4]; both(Image.open(f).convert("RGBA"), n, 80)
for n, s in (("low", "home_low"), ("stage", "stage")):
    if os.path.exists(f"out/{s}.png") and new(f"app/img/{n}.webp"): i = Image.open(f"out/{s}.png").convert("RGB"); i.save(f"app/img/{n}.webp", quality=86, method=6); i.resize((1440, 900), 1).save(f"app/img/s_{n}.webp", quality=84, method=6)
for k in H:
    if os.path.exists(f"out/up_{k}.png") and new(f"app/img/up_{k}.webp"): Image.open(f"out/up_{k}.png").convert("RGB").save(f"app/img/up_{k}.webp", quality=85, method=6)
if os.path.exists("out/stage.png") and new("app/img/wall.webp"): i = Image.open("out/stage.png").convert("RGB").crop((1150, 150, 2000, 1150)); i.filter(ImageFilter.GaussianBlur(4)).save("app/img/wall.webp", quality=80, method=6)
