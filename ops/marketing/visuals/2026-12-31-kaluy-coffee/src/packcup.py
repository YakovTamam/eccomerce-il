import glob, os; from PIL import Image; from concurrent.futures import ThreadPoolExecutor
os.makedirs("app/cup", exist_ok=True)
def one(f):
    o = f"app/cup/c{os.path.basename(f)[:2]}.avif"
    if os.path.exists(o) and os.path.getmtime(o) > os.path.getmtime(f): return
    im = Image.open(f).convert("RGBA"); im = im if im.size == (864, 1080) else im.crop((288, 0, 1152, 1080)); im.save(o, quality=70, speed=6)
    if f.endswith("47.png"): im.save("app/img/cup.webp", quality=85)
with ThreadPoolExecutor(2) as e: list(e.map(one, sorted(glob.glob("cx/*.png"))))
print(len(os.listdir("app/cup")), sum(os.path.getsize("app/cup/" + f) for f in os.listdir("app/cup")) // 1000, "KB")
