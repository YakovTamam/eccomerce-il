# the beach behind the stand, soft; and through every lens the same beach, sharp and in the lens's colour
import sys, json, numpy as np; from PIL import Image, ImageFilter
who = sys.argv[1] if len(sys.argv) > 1 else "low"; n = Image.open(f"out/near_{who}.png").convert("RGBA"); m = np.asarray(Image.open(f"out/near_{who}_m.png").convert("RGBA").resize(n.size))[..., 3:] / 255.; k = 2880 / 2880
load = lambda f, b: (lambda i: i.filter(ImageFilter.GaussianBlur(b)) if b else i)(Image.open(f).convert("RGB").resize((2880, 1800), 1)); bx = [0, 0, 2880, 1800]
if who != "low": b = json.load(open("home.json"))[who]["box"]; bx = [max(0, b[0] - 60), max(0, b[1] - 90), b[2] + 60, min(1800, b[3] + 60)]
fit = lambda i: i.crop(bx).resize(n.size, 1); far, pol = fit(load("out/far.png", 6)), fit(load("out/pol.png", 0)); A = np.asarray(n) / 255.; a = A[..., 3:]; c = A[..., :3]
out = c * a + np.asarray(far) / 255. * (1 - a); X = np.linspace(bx[0], bx[2], n.width)[None, :, None]; Y = np.linspace(bx[1], bx[3], n.height)[:, None, None]
TINT = dict(tl=(.80, .60, .40), tr=(.62, .66, .68), bl=(.52, .72, .56), br=(.98, .66, .60)); t = np.where(Y < 1040, np.where(X < 885, TINT["tl"], TINT["tr"]), np.where(X < 885, TINT["bl"], TINT["br"])); th = c * a + np.asarray(pol) / 255. * (1 - a)
sheen = np.clip(1 - np.abs(((X * .8 + Y) % 800) / 800 - .35) * 7, 0, 1) * .10; lens = np.clip((th - .5) * 1.12 + .54, 0, 1) * t + sheen; r = out * (1 - m) + lens * m
Image.fromarray((np.clip(r, 0, 1) * 255).astype("uint8")).save(f"out/home_low.png" if who == "low" else f"out/up_{who}.png")
