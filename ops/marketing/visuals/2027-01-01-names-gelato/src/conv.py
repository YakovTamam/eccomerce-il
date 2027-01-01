# pictures for the page: brighter paper, tight webp files, small pictures for the buttons
from PIL import Image, ImageChops; import glob, os, sys
O = "app/img"; os.makedirs(O, exist_ok=True); ONLY = sys.argv[1:]
def save(im, n, q=84): im.save(f"{O}/{n}.webp", quality=q, method=6, alpha_quality=90)
def lift(im, k=1.16): r, g, b, a = im.split(); return Image.merge("RGBA", [x.point(lambda v: min(255, int(255 * (1 - (1 - min(1, v / 255 * k)) ** 1.0)))) for x in (r, g, b)] + [a])
S = dict(cone=(480, 820), cupb=(800, 480), cupf=(800, 480), block=(440, 400), tub2=(720, 860), rim2=(720, 860), tub4=(1120, 860), rim4=(1120, 860))
for p in sorted(glob.glob("rb/*.png") + glob.glob("rp/*.png")):
    n = os.path.basename(p)[:-4]; im = Image.open(p)
    if ONLY and not any(o in n for o in ONLY): continue
    if n.startswith("room"):
        im = im.convert("L"); h = im.histogram(); t = 0
        for v in range(255, 0, -1):
            t += h[v]
            if t > .02 * im.width * im.height: break
        im = im.point(lambda x: min(255, int(x * 253 / v))); im.convert("RGB").resize((1800, 996), 3).save(f"{O}/{n}.webp", quality=90, method=6); continue
    im = im.convert("RGBA")
    if n in S and n != "cone": im = lift(im)
    if n in S and im.width > S[n][0]: im = im.resize(S[n], 3)
    save(im, n)
def tile(ims, n):   # layers over each other, cut to what is there
    b = ims[0].copy()
    for i in ims[1:]: b.alpha_composite(i)
    b = b.crop(b.getbbox()); b.thumbnail((240, 210), 3); save(b, "t_" + n, 86)
F = ["straw", "pist", "choco", "vanil", "lemon", "mango", "coff", "cookie"]; R = lambda p, s: Image.open(p).convert("RGBA").resize(s, 3)
if not ONLY:
    for f in F:
        if os.path.exists(f"rb/{f}_00.png"): tile([Image.open(f"rb/{f}_00.png").convert("RGBA")], f)
    tile([R("rp/cone.png", (480, 820))], "cone"); tile([lift(R("rp/cupb.png", (800, 480)))], "cup"); base = Image.new("RGBA", (700, 860)); q = "rb/vanil_00.png" if os.path.exists("rb/vanil_00.png") else "rb/pist_00.png"; base.alpha_composite(R(q, (560, 660)), (70, 430 + 109 - 250 + 0))
    for t in ("sauce", "nuts", "sprinkles"): tile([base, R(f"rp/{t}.png", (700, 860))], t)
    w = R("rp/wafer.png", (700, 860)); c = Image.new("RGBA", (700, 860)); c.alpha_composite(w); c.alpha_composite(base); tile([c], "wafer")
