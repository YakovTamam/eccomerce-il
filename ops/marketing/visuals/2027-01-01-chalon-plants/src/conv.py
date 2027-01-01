# pictures for the page: every layer as the square-ish root of its light, the plant's part cut out with soft edges
import sys, json, glob, os; from dev import *
O = "app/img"; os.makedirs(O, exist_ok=True); enc = lambda a, m: (np.clip(a / m, 0, 1) ** (1 / 2.2) * 255 + .5).astype("u1")
def soft(h, w, x, y, W, H, e=14):
    f = lambda n, a, b: np.minimum(1, np.minimum((np.arange(n) + .5) / e if a else 9, (n - np.arange(n) - .5) / e if b else 9)); return (np.outer(f(h, y > 0, y + h < H), f(w, x > 0, x + w < W)) * 255).astype("u1")
ROOM = {}
def match(a, e, x, y, W, H, R=90): # the crop's rim gets the empty room's brightness, fading inward, so no seam shows
    h, w = a.shape[:2]; L = a.mean(2) + .004; E = e.mean(2) + .004; k = np.hanning(61); k /= k.sum(); R = min(R, h // 2, w // 2)
    sm = lambda v: np.convolve(np.pad(v, 30, "edge"), k, "valid"); line = lambda p, q: np.log(np.clip(sm(q) / sm(p), .6, 1.7)); num = np.zeros((h, w), "f4"); den = np.full((h, w), 1e-6, "f4")
    f = lambda d: np.clip(1 - d / R, 0, 1) ** 2 * (1 + 2 * np.clip(d / R, 0, 1)); dy, dx = np.arange(h), np.arange(w)
    for on, r, g in ((y > 0, line(L[:8].mean(0), E[:8].mean(0))[None], f(dy)[:, None]), (y + h < H, line(L[-8:].mean(0), E[-8:].mean(0))[None], f(dy[::-1])[:, None]), (x > 0, line(L[:, :8].mean(1), E[:, :8].mean(1))[:, None], f(dx)[None]), (x + w < W, line(L[:, -8:].mean(1), E[:, -8:].mean(1))[:, None], f(dx[::-1])[None])):
        if on: num += r * g; den += g * np.ones((h, w), "f4")
    return a * np.exp(num / np.maximum(den, 1))[..., None]
def save(a, n, q=82, al=None): i = Image.fromarray(a); al is not None and i.putalpha(Image.fromarray(al)); i.save(f"{O}/{n}.webp", quality=q, method=6)
def rect(b, W, H, a): h, w = a.shape[:2]; return [round(b[0] * W), round((1 - b[3]) * H), w, h]
data = dict(spots=json.load(open("out/spots.json")) if os.path.exists("out/spots.json") else {}, sky={}, sun={}, lit={}); new = lambda f, n: not os.path.exists(f"{O}/{n}.webp") or os.path.getmtime(f"{O}/{n}.webp") < os.path.getmtime(f)
if os.path.exists("out/sky.exr") and new("out/sky.exr", "sky"): save(enc(exr("out/sky.exr"), 1.6), "sky", 88)
for f in glob.glob("out/sun_*.exr"):
    n = os.path.basename(f)[:-4]
    if new(f, n): save(enc(exr(f), 1.9), n, 82)
for j in [f"out/{p}.json" for p in (sys.argv[1:] or sorted({os.path.basename(f)[:-5] for f in glob.glob("out/*.json")} - {"spots"}))]:
    p = os.path.basename(j)[:-5]
    if p == "spots": continue
    data["lit"][p] = {}
    for sp, d in json.load(open(j)).items():
        if len(d["sun"]) < 24: continue
        data["lit"][p][sp] = d["lit"]; k = f"{p}_{sp}"; im = Image.open
        def one(f, n, b, W, H, m, q, e):
            x, y = round(b[0] * W), round((1 - b[3]) * H); 
            if new(f, n): a = exr(f); h, w = a.shape[:2]; R0 = ROOM.setdefault(e, exr(f"out/{e}.exr")) if e not in ROOM else ROOM[e]; a = match(a, R0[y:y + h, x:x + w], x, y, W, H); save(enc(a, m), n, q, soft(h, w, x, y, W, H))
            w, h = Image.open(f"{O}/{n}.webp").size; return [x, y, w, h]
        data["sky"][k] = one(f"out/{k}_sky.exr", k + "_sky", d["sky"], 2340, 1300, 1.6, 86, "sky")
        if new(f"out/{k}_pot.exr", k + "_pot"): a = exr(f"out/{k}_pot.exr"); i = Image.fromarray((np.clip(a[..., 0], 0, 1) * 255).astype("u1")).convert("RGB"); i.resize((i.width // 2, i.height // 2), 3).save(f"{O}/{k}_pot.webp", quality=70, method=6)
        for t, b in d["sun"].items(): data["sun"][f"{k}_{t}"] = one(f"out/{k}_{t}.exr", f"{k}_{t}", b, 1404, 780, 1.9, 74, f"sun_{t}")
if sys.argv[1:]: sys.exit()
POTS = dict(white=(1, 1, 1), terra=(.60, .215, .115), coal=(.072, .083, .086))
for f in glob.glob("r/p_*_pot.png"):
    p = os.path.basename(f)[2:-8]; i = Image.open(f"r/p_{p}.png").convert("RGBA"); a = np.asarray(i).astype("f4") / 255; m = np.asarray(Image.open(f).convert("RGB")).astype("f4")[..., :1] / 255
    for n, c in POTS.items(): b = a.copy(); b[..., :3] = b[..., :3] * (1 - m) + (b[..., :3] ** 2.2 * np.array(c)) ** (1 / 2.2) * m; q = Image.fromarray((b * 255).astype("u1")); q = q.crop(q.getbbox()); q.thumbnail((400, 520), 3); q.save(f"{O}/c_{p}_{n}.webp", quality=84, method=6)
json.dump(data, open("app/src/data.json", "w"), separators=(",", ":")); print(len(data["sun"]), len(data["sky"]))
