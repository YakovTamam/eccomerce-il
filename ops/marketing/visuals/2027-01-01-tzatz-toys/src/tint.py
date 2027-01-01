# python tint.py <name>...: raw/<name> -> out/<name>_<colour>.png, the paint multiplied in light, then developed like every other picture
import sys, os, glob; import bpy, numpy as np
TINT = dict(bear=[(.62, .17, .045), (.20, .095, .045), (.80, .66, .46)], rabbit=[(.72, .42, .36), (.38, .42, .50), (.80, .70, .54)], robot=[(.055, .23, .24), (.60, .075, .04), (.72, .42, .07)], elephant=[(.13, .25, .42), (.36, .37, .37), (.62, .30, .30)], whale=[(.72, .40, .06), (.06, .17, .30), (.20, .42, .34)]); BASE = np.array((.80, .78, .74))
bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.view_settings.view_transform = "AgX"; s.view_settings.look = "AgX - Medium High Contrast"; s.view_settings.exposure = .18; s.render.image_settings.file_format = "PNG"
def read(f):
    i = bpy.data.images.load(os.path.abspath(f)); i.colorspace_settings.name = "Non-Color"; w, h = i.size; a = np.empty(w * h * i.channels, np.float32); i.pixels.foreach_get(a); a = a.reshape(h, w, -1); bpy.data.images.remove(i); return a
def save(a, f):
    h, w = a.shape[:2]; i = bpy.data.images.new("x", w, h, float_buffer=True); i.colorspace_settings.name = "Linear Rec.709"; q = np.ones((h, w, 4), np.float32); q[..., :3] = a; i.pixels.foreach_set(q.ravel()); i.save_render(os.path.abspath(f), scene=s); bpy.data.images.remove(i)
for n in sys.argv[1:]:
    c = read(f"raw/{n}_c.exr")[..., :3]; k = n.split("_")[0]
    if n.endswith("gift"): save(c, f"out/{n}.png"); continue
    m = np.clip(read(f"raw/{n}_m.exr")[..., :1], 0, 1); y = c.mean(-1, keepdims=True); hi = np.clip((y - 2.6) / 4, 0, .35)
    for j, t in enumerate(TINT[k]):
        if os.path.exists(f"out/{n}_{j}.png"): continue
        r = np.array(t) / BASE; save(c * (1 + m * (1 - hi) * (r - 1)), f"out/{n}_{j}.png")
