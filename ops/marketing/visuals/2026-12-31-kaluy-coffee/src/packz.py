# python pack.py : bean pictures -> app/img (one avif per light, colour stored as sqrt(x/4)), depth, stills
import os, sys, bpy, numpy as np; from PIL import Image; from scipy.ndimage import grey_closing, gaussian_filter
os.makedirs("app/img", exist_ok=True); X0, X1, Y0, Y1 = 200, 1240, 110, 970
def exr(p): im = bpy.data.images.load(os.path.abspath(p)); im.colorspace_settings.name = "Non-Color"; w, h = im.size; a = np.empty(w * h * 4, "f4"); im.pixels.foreach_get(a); bpy.data.images.remove(im); return a.reshape(h, w, 4)[::-1]
def tone(x): x = np.clip(x * 1.02, 0, None); y = np.clip(x * (2.51 * x + .03) / (x * (2.43 * x + .59) + .14), 0, 1); return np.where(y <= .0031308, y * 12.92, 1.055 * np.clip(y, 1e-6, 1) ** (1 / 2.4) - .055)
from scipy.ndimage import distance_transform_edt, median_filter
z = np.load("bx/5z.npy"); z = np.where(z > -5, z, np.nan); m = np.isfinite(z); z0 = grey_closing(np.where(m, z, -9), 5); m = z0 > -5; from scipy.ndimage import binary_erosion; e = binary_erosion(m, iterations=6); ix = distance_transform_edt(~e, return_distances=False, return_indices=True); z = z0[tuple(ix)]; z = gaussian_filter(median_filter(z, 9), 5); z = np.clip((z + .5) / 1.3, 0, 1); Image.fromarray((z * 255 + .5).astype("u1")).crop((X0 // 4, Y0 // 4, X1 // 4, Y1 // 4)).save("app/img/z.webp", lossless=True); print("depth", z.min(), z.max())
