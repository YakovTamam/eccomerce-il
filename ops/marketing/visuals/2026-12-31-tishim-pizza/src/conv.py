# pictures for the site: python conv.py  (runs on whatever is already rendered)
from PIL import Image; import glob, os, numpy as np
from concurrent.futures import ThreadPoolExecutor as X
P = {"cheese": 260, "tomato": 170, "olive": 130, "basil": 280, "onion": 230, "chili": 120, "garlic": 120, "mushroom": 200, "parmesan": 210, "rocket": 300, "burrata": 420, "eggplant": 320, "egg": 260, "parsley": 160, "potato": 260, "sweet": 260, "scallion": 90, "goat": 160, "gorgonzola": 180, "walnut": 170, "pistachio": 130, "rosemary": 230, "tahini": 820, "amba": 820, "silan": 820, "honey": 820}
def soft(m, r):   # shadows fade out before the edge of the picture instead of being cut by it
    a = np.asarray(m).copy(); n = a.shape[0]; d = np.minimum(np.arange(n), np.arange(n)[::-1]) / (n * r); f = np.clip(d, 0, 1); f = f * f * (3 - 2 * f); g = np.minimum.outer(f, f)
    if r == .11: c = (np.arange(n) + .5) / n - .5; k = np.clip((.495 - np.hypot(c[:, None], c[None])) / .095, 0, 1); g = k * k * (3 - 2 * k)   # bowls: the shadow ends in a circle
    a[..., 3] = (a[..., 3] * g).round(); return Image.fromarray(a)
def one(a):
    s, d, w, q, r = a
    if os.path.exists(d) and os.path.getmtime(d) > os.path.getmtime(s): return 0
    m = Image.open(s).convert("RGBA")
    if "pesto" in s:   # basil crushed in oil is olive, not grass
        q_ = np.asarray(m).astype("f4"); g_ = np.clip((q_[..., 1] - q_[..., 0]) / 40, 0, 1)[..., None]; v = q_[..., :3] * [1.22, .90, 1.5] + [10, 0, 0]; q_[..., :3] = q_[..., :3] * (1 - g_) + v * g_; m = Image.fromarray(np.clip(q_, 0, 255).astype("u1"))
    if "cream" in s or "cheese_" in s and s.endswith("b.png"):   # melted cheese and cream are ivory and golden, not grey
        q_ = np.asarray(m).astype("f4"); lo = q_[..., :3].min(-1); hi = q_[..., :3].max(-1); g_ = (np.clip((lo - 95) / 70, 0, 1) * np.clip(1 - (hi - lo - 45) / 45, 0, 1))[..., None]; v = (q_[..., :3] / 255) ** .70 * 255 * [1.03, .985, .875]; q_[..., :3] = q_[..., :3] * (1 - g_) + v * g_; m = Image.fromarray(np.clip(q_, 0, 255).astype("u1"))
    m = soft(m, r);  m = m.resize((w, w), Image.LANCZOS) if m.width != w else m; m.save(d, quality=q, **({"speed": 5} if d.endswith("avif") else {"method": 5})); return 1
J = [(f, f"app/img/{os.path.basename(f)[:-4]}.avif", P[os.path.basename(f).split("_")[0]], 62, .06) for f in glob.glob("spr/*.png")]
J += [(f, "app/img/" + os.path.basename(f)[:-4].replace(".", "") + ".avif", 1200, 58, .065) for f in glob.glob("base/*.png")]
J += [(f, f"app/img/w_{os.path.basename(f)[:-4]}.webp", 340, 82, .11) for f in glob.glob("bowl/*.png")]
os.makedirs("app/img", exist_ok=True); print(sum(X(2).map(one, J)), "of", len(J))
