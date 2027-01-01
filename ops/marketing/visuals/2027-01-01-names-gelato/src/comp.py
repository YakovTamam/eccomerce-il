# the stage, put together the way the page does it
from PIL import Image, ImageChops; import sys, math
c9, s9 = math.cos(math.radians(9)), math.sin(math.radians(9))
def stage(base, balls, tint, out, top=()):
    r = Image.open(f"rp/room_{base}.png").convert("RGB").resize((3000, 1660), 3); im = ImageChops.multiply(r, Image.new("RGB", r.size, tint)).convert("RGBA"); im = im.point(lambda v: v) 
    y0 = lambda z, y=0: 830 - ((z + .55) * c9 + y * s9) * 200; put = lambda n, x, z, cz, w, h: (lambda p: im.alpha_composite(p, (int(1500 + x * 200 - w / 2), int(y0(z) - h / 2 - 0 + 0))))(Image.open(n).convert("RGBA").resize((w, h), 3))
    sp = lambda n, x, z, cz, w, h: put(n, x, z + cz, 0, w, h)
    if base == "cone":
        sp("rp/cone.png", 0, 0, -1.72, 480, 820); blk = Image.open("rp/block.png"); sp("rp/block.png", 0, 0, -3.1, 440, 400); pos = [(0, .42), (0, 1.58), (0, 2.72)]
    else: dz = -3.75 + 1.42; sp("rp/cupb.png", 0, dz, -.7, 800, 480); pos = {1: [(0, .0)], 2: [(-.62, .1), (.62, .1)], 3: [(-.62, .1), (.62, .1), (0, 1.0)]}[len(balls)]; pos = [(x, z + dz) for x, z in pos]
    for i, (b, (x, z)) in enumerate(zip(balls, pos)): sp(f"rb/{b}.png", x, z, -.40, 560, 660)
    for t in top: sp(f"rp/{t}.png", *pos[-1], .55, 700, 860)
    if base == "cup": sp("rp/cupf.png", 0, dz, -.7, 800, 480)
    im.convert("RGB").crop((300, 0, 2700, 1660)).save(out)
stage("cone", ["straw_00", "pist_00"], (150, 215, 235), "look/s1.png"); stage("cup", ["pist_00", "straw_01"], (245, 170, 150), "look/s2.png", ["sauce"])
