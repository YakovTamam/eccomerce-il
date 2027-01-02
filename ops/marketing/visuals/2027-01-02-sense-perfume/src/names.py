# the letters on the glass
from PIL import Image, ImageDraw, ImageFont; from fontTools.ttLib import TTFont
for s in ("hebrew", "latin"): f = TTFont(f"fonts/bellefair/package/files/bellefair-{s}-400-normal.woff2"); f.flavor = None; f.save(f"out/{s}.ttf")
for k, n in enumerate(("סדין", "פרדס", "ספרייה", "גג")):
    i = Image.new("L", (1200, 620)); d = ImageDraw.Draw(i); f = ImageFont.truetype("out/hebrew.ttf", 380 if len(n) < 5 else 300); d.text((600, 230), n, 255, f, anchor="mm", direction="rtl"); d.text((600, 500), "S e n s e", 255, ImageFont.truetype("out/latin.ttf", 120), anchor="mm"); o = Image.new("RGBA", i.size, (255, 255, 255, 0)); o.putalpha(i); o.save(f"out/name{k}.png")
