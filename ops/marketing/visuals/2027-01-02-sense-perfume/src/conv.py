# the pictures of the site: app/img. Each turn of the bottle is its own picture; the small ones are for phones
import os, glob, json; from PIL import Image; from multiprocessing import Pool
os.makedirs("app/img", exist_ok=True)
def one(f):
    n = os.path.basename(f)[:-4]; o = f"app/img/{n}.webp"; i = Image.open(f); al = n[:4] != "back"
    if not os.path.exists(o): i = i.convert("RGBA" if al else "RGB"); i.save(o, quality=80, alpha_quality=86, method=5); i.resize((round(i.width * .645), round(i.height * .645)), 1).save(f"app/img/s_{n}.webp", quality=78, alpha_quality=82, method=5)
with Pool(4) as p: p.map(one, sorted(glob.glob("out/f_*.png") + glob.glob("out/c_*.png") + glob.glob("out/back*.png")))
F, OX, W4 = 3456., 880, 3456 * 3.14159265 / 2
for k, s in enumerate(("sadin", "pardes", "sifriya", "gag")):
    if not os.path.exists(f"out/f_{k * 900:04d}.png"): continue
    b = Image.open(f"out/back{k}.png").convert("RGBA"); b = b.resize((round(W4 / 2), 900)); o = Image.new("RGBA", (1440, 900)); o.paste(b, (round(OX / 2 - W4 / 4), 0)); o.alpha_composite(Image.open(f"out/f_{k * 900:04d}.png").convert("RGBA").resize((1040, 700), 1), (0, 200))
    for c in ("nut", "brass", "stone"):
        q = f"out/c_{c}_{k * 900:04d}.png"
        if os.path.exists(q): p = o.copy(); p.alpha_composite(Image.open(q).convert("RGBA").resize((220, 215), 1), (330, 220)); p.convert("RGB").crop((140, 200, 740, 800)).resize((400, 400), 1).save(f"app/img/card_{s}_{c}.webp", quality=84, method=6)
