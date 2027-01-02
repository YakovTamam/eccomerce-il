import sys; from PIL import Image
B = [Image.open(f"out/back{k}.png") for k in range(4)]; w, h = B[0].size; P = Image.new("RGB", (w * 4, h)); [P.paste(b, (k * w, 0)) for k, b in enumerate(B)]; P = P.convert("RGBA"); s = h / 1800; sh = []
for a in sys.argv[2:]:
    f, a = a.split(":"); a = float(a); o = Image.new("RGBA", (1440, 900)); x = 880 * s - (a / 90 + .5) * w
    for d in (-4 * w, 0, 4 * w): o.paste(P.resize((int(P.width), h)), (round(x + d), 0))
    f = Image.open(f).convert("RGBA").resize((1020, 700)); o.alpha_composite(f, (0, 200)); sh.append(o.convert("RGB"))
n = len(sh); c = 2 if n > 1 else 1; S = Image.new("RGB", (1440 * c, 900 * ((n + 1) // 2))); [S.paste(q, (i % c * 1440, i // c * 900)) for i, q in enumerate(sh)]; S.save(sys.argv[1])
