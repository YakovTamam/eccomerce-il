# five labels, one family: a low sun over rows of vines, in the colour of the wine
from PIL import Image, ImageDraw, ImageFont; from fontTools.ttLib import TTFont; import math
def ttf(w, s="hebrew"): f = TTFont(f"fonts/noto-serif-hebrew/package/files/noto-serif-hebrew-{s}-{w}-normal.woff2"); f.flavor = None; n = f"out/nsh-{s}-{w}.ttf"; f.save(n); return n
B, M, A = ttf(800), ttf(500), "fonts/assistant/package/files/assistant-hebrew-600-normal.woff2"; f = TTFont(A); f.flavor = None; f.save("out/ast.ttf"); F = ImageFont.truetype
WINES = [("bazelet", "בזלת", "קברנה סוביניון", (88, 14, 30), (44, 40, 44)), ("shvil", "שביל", "גרנאש", (158, 30, 48), (120, 60, 44)), ("shkia", "שקיעה", "רוזה", (222, 104, 104), (196, 96, 84)), ("tal", "טל", "סוביניון בלאן", (206, 186, 74), (84, 110, 70)), ("inbar", "ענבר", "יין כתום", (214, 122, 30), (128, 78, 34))]
for k, n, g, c, d in WINES:
    W, H = 1200, 1100; i = Image.new("RGB", (W, H), (240, 231, 213)); q = ImageDraw.Draw(i); ink = (46, 30, 28)
    q.rectangle((0, 0, W, 470), fill=tuple(int(v * .35 + 240 * .65) for v in c)); q.ellipse((W / 2 - 170, 120, W / 2 + 170, 460), fill=c)
    pts = [(x, 372 + 34 * math.sin(x / 210 + len(k)) + 16 * math.sin(x / 77)) for x in range(0, W + 1, 8)]; q.polygon(pts + [(W, 620), (0, 620)], fill=d)
    for j in range(-9, 10): q.line((W / 2 + j * 26, 400, W / 2 + j * 150, 622), fill=(240, 231, 213), width=7)
    q.rectangle((0, 560, W, H), fill=(240, 231, 213)); q.text((W / 2, 705), n, ink, F(B, 250), anchor="mm", direction="rtl"); q.line((W / 2 - 210, 870, W / 2 + 210, 870), fill=c, width=8); q.text((W / 2, 935), g, ink, F(M, 82), anchor="mm", direction="rtl"); q.text((W / 2, 1038), "לגימה", c if sum(c) < 400 else tuple(int(v * .62) for v in c), F(B, 70), anchor="mm", direction="rtl"); i.save(f"out/label_{k}.png")
