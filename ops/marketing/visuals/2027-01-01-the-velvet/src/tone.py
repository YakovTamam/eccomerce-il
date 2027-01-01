import sys, numpy as np; from PIL import Image
GOLD = dict(white=(1, 1, 1), yellow=(1.0, .845, .565), rose=(1.0, .80, .70))
def pic(p, metal="white"): a = np.asarray(Image.open(p + ".png"), "f4"); m = np.asarray(Image.open(p + "_m.png"), "f4")[..., None] / 255; a = a.copy(); a[..., :3] *= 1 - m + m * np.array(GOLD[metal], "f4"); return Image.fromarray(a.clip(0, 255).astype("u1"))
if __name__ == "__main__":
    L = [pic(f"out/{n}_0", m) for n, m in (a.split(":") for a in sys.argv[2:])]; W = Image.new("RGB", (sum(i.width for i in L), L[0].height), (58, 16, 28)); x = 0
    for i in L: W.paste(i, (x, 0), i); x += i.width
    W.save(sys.argv[1], quality=92)
