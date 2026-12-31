# pictures for the site: python pk.py . Missing films are filled from the nearest test picture so the page can be tried before the renders end
import glob, os, re, sys, numpy as np; from PIL import Image; from concurrent.futures import ThreadPoolExecutor
os.makedirs("app/cup", exist_ok=True); [os.remove(f) for f in glob.glob("app/cup/c*.avif")]
def milkwhite(im): a = np.asarray(im, "f4") / 255; c = a[..., :3]; hi, lo = c.max(-1, keepdims=True), c.min(-1, keepdims=True); k = np.clip((hi - .55) / .3, 0, 1) * np.clip(1 - (hi - lo) / .35, 0, 1); a[..., :3] = np.clip(c * (1 + k * np.array([.115, .095, .06])), 0, 1); return Image.fromarray((a * 255 + .5).astype("u1"))
def fresh(o, f): return os.path.exists(o) and os.path.getmtime(o) > os.path.getmtime(f)
def drink(f):
    o = "app/cup/d_" + os.path.basename(f)[:-4] + ".avif"
    if not fresh(o, f): milkwhite(Image.open(f).convert("RGBA").resize((648, 810))).save(o, quality=64, speed=6)
def press(f):
    n = os.path.basename(f)[:3]; o = f"app/cup/p{n}.avif"; im = None
    if n in ("023", "052"): Image.open(f).convert("RGBA").save("app/img/" + {"023": "grind", "052": "tamp"}[n] + ".webp", quality=85)
    if not fresh(o, f): Image.open(f).convert("RGBA").resize((1040, 880)).save(o, quality=62, speed=6)
with ThreadPoolExecutor(2) as e: list(e.map(drink, sorted(glob.glob("dx/*.png")))); list(e.map(press, sorted(glob.glob("px/*.png"))))
for n in "espresso double americano macchiato cortado flat cappuccino latte mocha iceamericano icelatte affogato".split():
    l = 19 if n in ("espresso", "double", "affogato") else 43; f = next((p for p in (f"dx/{n}_{l}.png", f"dt/{n}_{l}.png") if os.path.exists(p)), None)
    if f: milkwhite(Image.open(f).convert("RGBA")).resize((648, 810), Image.LANCZOS).save(f"app/img/m_{n}.webp", quality=88)
for n, s in (("bag", None), ("jug", None), ("spoon", None)):
    if os.path.exists(n + ".png"): Image.open(n + ".png").convert("RGBA").save(f"app/img/{n}.avif", quality=80)
Image.open("bag.png").convert("RGBA").save("app/img/bag.webp", quality=85); [os.remove(f) for f in ("app/img/cup.webp",) if os.path.exists(f)]
print(len(os.listdir("app/cup")), sum(os.path.getsize("app/cup/" + f) for f in os.listdir("app/cup")) // 1000, "KB cup;", sum(os.path.getsize("app/img/" + f) for f in os.listdir("app/img")) // 1000, "KB img")
