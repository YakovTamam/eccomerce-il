import numpy as np; from PIL import Image, ImageFilter
L = lambda n: np.asarray(Image.open(f"out/rs_{n}.png").convert("RGB"), "f4") ; b = L("none") + 6
for k in ("side", "tote", "pack", "mini"):
    for i in (0, 1):
        r = np.clip((L(f"{k}_{i}") + 6) / b, 0, 1); r = np.where(r > .965, 1, r / .965); Image.fromarray((r * 255).astype("u1")).filter(ImageFilter.GaussianBlur(.8)).save(f"app/img/rs_{k}_{i}.webp", quality=82, method=6)
Image.open("out/room.png").save("app/img/room.webp", quality=84, method=6)
