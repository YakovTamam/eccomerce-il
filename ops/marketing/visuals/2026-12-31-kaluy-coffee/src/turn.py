# python turn.py : the angles of every machine, from linear pictures in cream and in black, to cream, red and black files for the site
import bpy, os, glob, numpy as np; from PIL import Image
H = os.path.dirname(os.path.abspath(__file__)); S = bpy.context.scene; S.view_settings.view_transform = "AgX"; S.view_settings.look = "AgX - Medium High Contrast"; S.render.image_settings.file_format = "PNG"; S.render.image_settings.color_mode = "RGBA"; os.makedirs(H + "/app/turn", exist_ok=True)
A, B, R = np.array((.80, .70, .55)), np.array((.022, .017, .015)), np.array((.36, .055, .028)); w = np.append((R - B) / (A - B), 1.)
def load(f): m = bpy.data.images.load(f); m.colorspace_settings.name = "Linear Rec.709"; n = m.size[:]; v = np.empty(n[0] * n[1] * 4, "f4"); m.pixels.foreach_get(v); bpy.data.images.remove(m); return n, v.reshape(-1, 4)
def save(n, v, out):
    m = bpy.data.images.new("o", *n, alpha=True, float_buffer=True); m.alpha_mode = "PREMUL"; m.colorspace_settings.name = "Linear Rec.709"; m.pixels.foreach_set(v.astype("f4").ravel()); t = f"{H}/tx/{os.path.basename(out)}.png"; m.save_render(t, scene=S); bpy.data.images.remove(m); Image.open(t).convert("RGBA").resize((1000, 1000), Image.LANCZOS).save(out, quality=66, speed=6); os.remove(t)
for f in sorted(glob.glob(H + "/tx/*_b[0-9][0-9].exr")):
    i, k = os.path.basename(f)[:-4].split("_b"); o = [f"{H}/app/turn/t_{i}_{c}{k}.avif" for c in "abc"]
    if all(os.path.exists(p) and os.path.getmtime(p) > os.path.getmtime(f) for p in o): continue
    n, a = load(f.replace("_b", "_a")); _, b = load(f); d = a - b; al = np.minimum(a[:, 3], b[:, 3]); mid = b + d * w; 
    for v, p in zip((a, mid, b), o): v[:, 3] = al if v is mid else v[:, 3]; save(n, v, p)
    print("OUT", i, k, flush=True)
