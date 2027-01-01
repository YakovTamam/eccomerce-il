# the page's pictures: img/ full size, img/s_* half size for phones
import os, sys, numpy as np; from PIL import Image, ImageFilter
SRC = sys.argv[1] if len(sys.argv) > 1 else "out"; O = "app/img"; os.makedirs(O, exist_ok=True); HEAD, LONG = (660, 570), (1180, 1500)
def put(i, n, q): i.save(f"{O}/{n}.webp", quality=q, method=6); i.resize((i.width // 2, i.height // 2), 1).save(f"{O}/s_{n}.webp", quality=q, method=6)
w = Image.open(f"{SRC}/world.png").convert("RGB").resize((2400, 1500), 1); put(w, "world", 86)
if os.path.exists(f"{SRC}/shadow.png"):
    a, b = (np.asarray(x).astype("f4").mean(2) + 3 for x in (w, Image.open(f"{SRC}/shadow.png").convert("RGB").resize((2400, 1500), 1))); d = np.clip(1 - b / a, 0, 1); d = np.clip((d - .05) / .95, 0, 1); d[:, 1400:] = 0; m = Image.fromarray((d * 255).astype("u1")).filter(ImageFilter.MedianFilter(5)).filter(ImageFilter.GaussianBlur(1.2)); z = Image.new("RGBA", m.size, (4, 10, 8, 0)); z.putalpha(m); put(z, "shadow", 80)
for f in sorted(os.listdir(SRC)):
    n = f[:-4]; k = n.split("_")[0]
    if n in ("world", "shadow"): continue
    i = Image.open(f"{SRC}/{f}").convert("RGBA"); i = i.resize((200, 800) if k == "hand" else tuple(round(v * 1.5) for v in LONG) if k in ("strap", "buckle", "bstrap", "bbuckle") else tuple(round(v * 2.5) for v in HEAD), 1); put(i, n, 84)
# small pictures for the choices
from PIL import ImageOps
for d in ("sea", "copper", "night", "milk"):
    if os.path.exists(f"{SRC}/dial_{d}.png"): i = Image.open(f"{SRC}/dial_{d}.png").convert("RGBA"); i = i.crop(i.getbbox()).resize((220, 168), 1); i.save(f"{O}/c_{d}.webp", quality=88, method=6)
