# the pictures of the site: app/img. Skips what is there already
import os, json, io, struct; from PIL import Image, ImageFilter
os.makedirs("app/img", exist_ok=True); H = json.load(open("home.json")); T = json.load(open("stage.json"))
for k, h in H.items(): b = h["box"]; h["up"] = [max(0, b[0] - 40), max(0, b[1] - 40), min(T["W"], b[2] + 40), min(T["H"], b[3] + 90)]
json.dump(dict(home=H, **T), open("app/src/geo.json", "w")); new = lambda f: not os.path.exists(f)
for n, src in (("low", "home_low"), ("stage", "stage")):
    if os.path.exists(f"out/{src}.png") and new(f"app/img/{n}.webp"): i = Image.open(f"out/{src}.png").convert("RGB"); i.save(f"app/img/{n}.webp", quality=85, method=6); i.resize((1440, 900), 1).save(f"app/img/s_{n}.webp", quality=83, method=6)
def pack(srcs, dst, w, q):     # one file for a book: count, lengths, pictures
    if not new(dst) or not all(map(os.path.exists, srcs)): return
    B = []
    for s in srcs: i = Image.open(s).convert("RGB"); i = i.resize((w, round(w * i.height / i.width)), 1) if w != i.width else i; f = io.BytesIO(); i.save(f, "WEBP", quality=q, method=4); B.append(f.getvalue())
    open(dst, "wb").write(struct.pack(f"<{len(B) + 1}I", len(B), *map(len, B)) + b"".join(B)); print(dst, round(os.path.getsize(dst) / 1e6, 2), "MB")
for k in H:
    if os.path.exists(f"out/up_{k}.png") and new(f"app/img/up_{k}.webp"): Image.open(f"out/up_{k}.png").convert("RGB").save(f"app/img/up_{k}.webp", quality=84, method=6)
    L = [f"out/{k}_{f:02d}.png" for f in range(52)] + [f"out/{k}_gift.png", f"out/{k}_ded.png"]; pack(L, f"app/img/{k}.bin", 1078, 80); pack(L, f"app/img/s_{k}.bin", 712, 78)
    s = f"out/{k}_28.png"
    if os.path.exists(s) and new(f"app/img/c_{k}.webp"): i = Image.open(s).convert("RGB"); w = i.width; i.crop((round(w * .02), round(w * .12), round(w * .96), round(w * 1.06) if w * 1.06 < i.height else i.height)).resize((300, 300), 1).save(f"app/img/c_{k}.webp", quality=84, method=6)
if os.path.exists("out/home_low.png") and new("app/img/wall.webp"): i = Image.open("out/home_low.png").convert("RGB").crop((2050, 1250, 2850, 1780)); i.filter(ImageFilter.GaussianBlur(5)).rotate(90, expand=True).resize((860, 1000), 1).save("app/img/wall.webp", quality=80, method=6)
