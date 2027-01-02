# python home.py low | <bouquet>: the workshop with four bouquets on the table. Writes home.json
import os; os.environ["MODE"] = "home"; exec(open("room.py").read()); from pack import *
who = sys.argv[1]; geo = {}
AT = dict(carmel=(-24, 10, "jug", "gl_cream", .2), shabat=(.5, 14, "round", "gl_ink", -.2), shuk=(23.5, 9, "cone", "gl_sage", -.25), darom=(-11, -14, "tall", "gl_ocre", .1))
spool(14, -16, -.5); snips(-18, -24, 1.25); papers()
for k, (x, y, sh, gl, a) in AT.items():
    s = .92; g = T(x, y, 0, a) @ S3(s, s, s); jug(gl, g, sh); B4 = set(bpy.data.objects); [stem(f, i) for f, i in RECIPE[k]]; lift = g @ (Tr(0, 0, 1.6) @ R(.05, "Y") if who == k else I4); [setattr(o, "matrix_world", lift @ o.matrix_world) for o in set(bpy.data.objects) - B4]
    p = [proj(*(g @ Vector((q, 0, z))))[:2] for q in (-15, 15) for z in (0, 42)]; geo[k] = dict(box=[round(min(q[0] for q in p)), round(min(q[1] for q in p)), round(max(q[0] for q in p)), round(max(q[1] for q in p))])
json.dump(geo, open("home.json", "w"))
if who == "low": frame(None, 1); shoot(sys.argv[2] if len(sys.argv) > 2 else "out/home_low.png")
else: b = geo[who]["box"]; frame([b[0] - 60, max(0, b[1] - 60), b[2] + 60, b[3] + 60], 1); shoot(f"out/up_{who}.png")
print("DONE", round(time.time() - t0))
