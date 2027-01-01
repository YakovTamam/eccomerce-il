# renders -> the site's pictures. python conv.py [stand-in]
import glob, os, sys; from PIL import Image; os.makedirs("app/img", exist_ok=True); n = 0
def put(src, name, q):
    global n; out = f"app/img/{name}.webp"
    if os.path.exists(src) and (not os.path.exists(out) or os.path.getmtime(out) < os.path.getmtime(src)): Image.open(src).convert("RGB").resize((1600, 900), Image.LANCZOS).save(out, quality=q, method=5); n += 1
if len(sys.argv) > 1:
    put("look/o/0_00.png", "home", 70)
    for d in range(3): [put(f"look/o/{d}_40.png", f"o{d}_{f:02d}", 60) for f in range(1, 41)]
    for p in ("sour_1_0", "sour_h_0", "sour_1_a", "sour_h_b", "bag_h", "chal_sesame", "chal_poppy", "cro", "cin", "coo", "rug"): put(f"look/b/{p}.png", p, 70)
else:
    put("ro/0_00.png", "home", 80)
    for d in range(3):
        for f in range(1, 41): put(f"ro/{d}_{f:02d}.png", f"o{d}_{f:02d}", 82 if f == 40 else 62)
        for k in range(1, 10): put(f"ro/{d}_40_t{k}.png", f"t{d}_{k}", 80)
    for p in glob.glob("rb/*.png"): put(p, os.path.basename(p)[:-4], 84)
print(n, "new,", len(glob.glob("app/img/*")), "in all")
