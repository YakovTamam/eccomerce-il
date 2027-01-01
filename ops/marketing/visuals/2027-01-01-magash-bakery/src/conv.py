# renders -> the site's pictures. python conv.py [stand-in]
import glob, os, sys; from PIL import Image, ImageDraw, ImageFilter; os.makedirs("app/img", exist_ok=True); n = 0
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
    for k in (1, 2): put(f"ro/0_40_t{k}.png", f"t0_{k}{k}{k}", 82)
    for p in glob.glob("ro/0_40_t???.png"): put(p, "t0_" + p[-7:-4], 82)
    # columns of the small things: x of the lines between them at the heights -40, 293 and 753, with soft edges
    for d in (1, 2):
        for j, (l, r) in enumerate((((-90, -90, -90), (434, 434, 384)), ((434, 434, 384), (706, 698, 752)), ((706, 698, 752), (1700, 1700, 1700)))):
            m = Image.new("L", (1600, 900)); ImageDraw.Draw(m).polygon([(x, y) for x, y in zip(l, (-40, 293, 753))] + [(x, y) for x, y in zip(r[::-1], (753, 293, -40))], fill=255); m = m.filter(ImageFilter.GaussianBlur(9))
            for k in range(1, 10):
                src, out = f"ro/{d}_40_t{k}.png", f"app/img/t{d}_{j}_{k}.webp"
                if os.path.exists(src) and not os.path.exists(out): i = Image.open(src).convert("RGB").resize((1600, 900), Image.LANCZOS); i.putalpha(m); i.save(out, quality=80, method=5); n += 1
    for p in glob.glob("rb/*.png"): put(p, os.path.basename(p)[:-4], 84)
print(n, "new,", len(glob.glob("app/img/*")), "in all")
