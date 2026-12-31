# python pack.py : bean pictures -> app/img (one avif per light, colour stored as sqrt(x/4)), depth, stills
import os, sys, bpy, numpy as np; from PIL import Image; from scipy.ndimage import grey_closing, gaussian_filter
os.makedirs("app/img", exist_ok=True); X0, X1, Y0, Y1 = 200, 1240, 110, 970
def exr(p): im = bpy.data.images.load(os.path.abspath(p)); im.colorspace_settings.name = "Non-Color"; w, h = im.size; a = np.empty(w * h * 4, "f4"); im.pixels.foreach_get(a); bpy.data.images.remove(im); return a.reshape(h, w, 4)[::-1]
def tone(x): x = np.clip(x * 1.02, 0, None); y = np.clip(x * (2.51 * x + .03) / (x * (2.43 * x + .59) + .14), 0, 1); return np.where(y <= .0031308, y * 12.92, 1.055 * np.clip(y, 1e-6, 1) ** (1 / 2.4) - .055)
for i in range(9):
    s = 0
    if not os.path.exists(f"bx/{i}z.npy"): continue
    for k in ("key", "rim", "fill"):
        f = f"bx/{i}{k}.exr"
        if not os.path.exists(f): continue
        a = exr(f); al = np.clip(a[..., 3:], 0, 1); s = s + a[..., :3]; b = (a[..., :3] / np.maximum(al, 1e-3)); b = np.sqrt(np.clip(b / 4, 0, 1)) * (al > .002); im = np.concatenate([b, al], -1)[Y0:Y1, X0:X1]
        im = (im * 255 + .5).astype("u1"); Image.fromarray(im if k == "fill" else im[..., :3]).save(f"app/img/{i}{k}.avif", quality=82, speed=6)
    st = np.concatenate([tone(s / np.maximum(al, 1e-3)), al], -1)[Y0:Y1, X0:X1]; Image.fromarray((np.clip(st, 0, 1) * 255 + .5).astype("u1")).save(f"app/img/{i}.webp", quality=82, method=5); print(i, "ok", s.max().round(1), a[..., 3].max())
z = np.load("bx/4z.npy") if os.path.exists("bx/4z.npy") else np.load("bx/0z.npy"); m = z > -5; z = np.where(m, z, -.45); z = grey_closing(z, 5); z = gaussian_filter(z, 1.2); z = np.clip((z + .5) / 1.3, 0, 1); Image.fromarray((z * 255 + .5).astype("u1")).crop((X0 // 4, Y0 // 4, X1 // 4, Y1 // 4)).save("app/img/z.webp", lossless=True)
print(sum(os.path.getsize("app/img/" + f) for f in os.listdir("app/img")) // 1000, "KB")
