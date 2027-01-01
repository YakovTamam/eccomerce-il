# the pictures of the site: app/img. Skips what is there already
import os, json, io, struct; from PIL import Image
os.makedirs("app/img", exist_ok=True); H = json.load(open("home.json")); T = json.load(open("stage.json")); json.dump(dict(home=H, **T), open("app/src/geo.json", "w"))
new = lambda f: not os.path.exists(f)
for n, src in (("low", "home_low"), ("up", "home_up"), ("stage", "stage")):
    if os.path.exists(f"out/{src}.png") and new(f"app/img/{n}.webp"): i = Image.open(f"out/{src}.png").convert("RGB"); i.save(f"app/img/{n}.webp", quality=84, method=6); i.resize((1440, 900), 1).save(f"app/img/s_{n}.webp", quality=82, method=6)
def pack(srcs, dst, w, q):     # one file for a toy in a colour: count, lengths, pictures
    if not new(dst) or not all(map(os.path.exists, srcs)): return
    B = []
    for s in srcs: i = Image.open(s).convert("RGB"); i = i.resize((w, round(w * i.height / i.width)), 1) if w != i.width else i; f = io.BytesIO(); i.save(f, "WEBP", quality=q, method=4); B.append(f.getvalue())
    open(dst, "wb").write(struct.pack(f"<{len(B) + 1}I", len(B), *map(len, B)) + b"".join(B)); print(dst, round(os.path.getsize(dst) / 1e6, 2), "MB")
for k in H:
    for c in range(3):
        L = [f"out/{k}_{f:02d}_{c}.png" for f in range(48)] + [f"out/{k}_gift.png"]; pack(L, f"app/img/{k}_{c}.bin", 1068, 78); pack(L, f"app/img/s_{k}_{c}.bin", 712, 76)
        s = f"out/{k}_30_{c}.png"
        if os.path.exists(s) and new(f"app/img/c_{k}_{c}.webp"): i = Image.open(s).convert("RGB"); z = i.width / (T["stage"][2] - T["stage"][0]); x, y = ((T["toys"][k][j] - T["stage"][j]) * z for j in (0, 1)); r = 230; y -= 20; x = min(x, i.width - r); i.crop((round(x - r), round(y - r), round(x + r), round(y + r))).resize((300, 300), 1).save(f"app/img/c_{k}_{c}.webp", quality=82, method=6)
if new("app/img/wall.webp"): i = Image.open("out/home_low.png").convert("RGB").crop((1950, 0, 2700, 640)); i = i.filter(__import__("PIL.ImageFilter").ImageFilter.GaussianBlur(3)).rotate(90, expand=True).resize((860, 1000), 1); i.save("app/img/wall.webp", quality=80, method=6)
