# the pictures of the site: app/img, and where each one goes: app/src/geo.json. Skips what is there already
import os, json, glob, numpy as np; from PIL import Image, ImageDraw, ImageFilter
os.makedirs("app/img", exist_ok=True); K = .62; EDGE = 1327; box = {}; new = lambda f: not os.path.exists(f); EL = 11 * np.pi / 180
def both(i, n, q, full=True):
    if new(f"app/img/{n}.webp"): i.save(f"app/img/{n}.webp", quality=q, method=6)
    if full and new(f"app/img/s_{n}.webp"): i.resize((max(1, round(i.width * .66)), max(1, round(i.height * .66))), 1).save(f"app/img/s_{n}.webp", quality=q - 2, method=6)
for f in sorted(glob.glob("out/*.json")):
    n = os.path.basename(f)[:-5]
    if n == "quad": continue
    i = Image.open(f"out/{n}.png").convert("RGBA"); x = json.load(open(f))
    if n[:3] == "sh_" or n == "card": # a shadow lies on the table and ends at its far edge
        m = np.asarray(i).copy(); yy, xx = np.mgrid[:i.height, :i.width]; yy = x[1] + yy / K; xx = x[0] + xx / K; cut = np.clip((yy - EDGE) / 4, 0, 1)
        if n == "card": q = json.load(open("out/quad.json")); mk = Image.new("L", i.size); ImageDraw.Draw(mk).polygon([((u - x[0]) * K, (v - x[1]) * K) for u, v in q], fill=255); cut = np.maximum(cut, np.asarray(mk.filter(ImageFilter.MaxFilter(5))) / 255.)
        m[..., 3] = (m[..., 3] * cut).astype(np.uint8); i = Image.fromarray(m)
    a = np.asarray(i)[..., 3]; ys, xs = np.where(a > 3)
    if not len(xs): continue
    c = [max(0, xs.min() - 2), max(0, ys.min() - 2), min(i.width, xs.max() + 3), min(i.height, ys.max() + 3)]; c = [int(q) for q in c]; kx, ky = (x[2] - x[0]) / i.width, (x[3] - x[1]) / i.height; box[n] = [round(x[0] + c[0] * kx, 1), round(x[1] + c[1] * ky, 1), round(x[0] + c[2] * kx, 1), round(x[1] + c[3] * ky, 1)]; i = i.crop(c); both(i, n, 86)
    if n in ("rose_8", "peony_8", "tulip_8", "anemone_8", "chamo_8", "delph_8", "euca_8"):
        k = n[:-2]; s = {"delph": 190, "euca": 190, "chamo": 170, "peony": 205}.get(k, 160); b = np.asarray(i)[..., 3][:s]; cx = int(np.where(b > 40)[1].mean()); t = Image.new("RGBA", (s, s)); t.paste(i.crop((cx - s // 2, 0, cx - s // 2 + s, s)), (0, 6 if k not in ("delph", "euca") else 0)); both(t.resize((128, 128), 1), "i_" + k, 88)
H = json.load(open("home.json"))
for k, h in H.items(): b = h["box"]; h["up"] = [max(0, b[0] - 60), max(0, b[1] - 60), b[2] + 60, b[3] + 60]
tie = [850, round(1510 - 33 * 150 * (10.5 * np.cos(EL)) / (150 - 10.5 * np.sin(EL)), 1)]
json.dump(dict(home=H, box=box, quad=json.load(open("out/quad.json")), tie=tie), open("app/src/geo.json", "w"))
for n, s in (("low", "home_low"), ("stage", "stage")):
    if os.path.exists(f"out/{s}.png") and new(f"app/img/{n}.webp"): i = Image.open(f"out/{s}.png").convert("RGB"); n == "stage" and (lambda m: (ImageDraw.Draw(m).rectangle((12, 14, 104, 72), fill=255), i.paste(i.crop((384, 444, 500, 530)), (384, 370), m.filter(ImageFilter.GaussianBlur(4)))))(Image.new("L", (116, 86))); i.save(f"app/img/{n}.webp", quality=86, method=6); i.resize((1440, 900), 1).save(f"app/img/s_{n}.webp", quality=84, method=6)
for k in H:
    if os.path.exists(f"out/up_{k}.png") and new(f"app/img/up_{k}.webp"): Image.open(f"out/up_{k}.png").convert("RGB").save(f"app/img/up_{k}.webp", quality=85, method=6)
if os.path.exists("out/stage.png") and new("app/img/wall.webp"): i = Image.open("out/stage.png").convert("RGB").crop((1150, 150, 2000, 1150)); i.filter(ImageFilter.GaussianBlur(4)).save("app/img/wall.webp", quality=80, method=6)
