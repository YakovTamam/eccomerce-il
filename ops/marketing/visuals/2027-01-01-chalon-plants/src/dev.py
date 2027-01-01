import bpy, numpy as np
from PIL import Image
def exr(p):
    i = bpy.data.images.load(p, check_existing=False); i.colorspace_settings.name = "Non-Color"; w, h = i.size; a = np.empty(w * h * 4, "f4"); i.pixels.foreach_get(a); bpy.data.images.remove(i); return a.reshape(h, w, 4)[::-1, :, :3].copy()
def film(x):   # a soft shoulder, the same as in the page's shader
    x = np.maximum(x, 0); a, b, c, d, e = 2.2, .05, 2.05, .62, .12; return np.clip(x * (a * x + b) / (x * (c * x + d) + e), 0, 1) ** (1 / 2.2)
def show(sky, sun, p, ks=1., kd=1., tint=(1, 1, 1)): Image.fromarray((film(sky * ks + sun * kd * np.array(tint)) * 255).astype("u1")).save(p)
