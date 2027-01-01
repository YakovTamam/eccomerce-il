# the shop pictures and the masks of what wears the flavour's colour
from PIL import Image
for k in ("cone", "cup", "tub2", "tub4"):
    Image.open(f"ro/room_{k}.png").convert("RGB").save(f"app/img/room_{k}.webp", quality=84, method=6)
    if k != "cup": m = Image.open(f"ro/mask_{k}.png").convert("L"); w = Image.new("RGBA", m.size, (255, 255, 255, 0)); w.putalpha(m); w.save(f"app/img/mask_{k}.webp", quality=80, alpha_quality=90, method=6)
