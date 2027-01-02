# python home.py <low|up>: the table with the five books. low: all closed. up: one cover at a time ajar, and light comes out. Writes home.json
import os; os.environ["MODE"] = "home"; exec(open("room.py").read())
up = sys.argv[1] == "up"; rbox(66, 16, 13.2, "case", T(-1.5, 15, 0), .3, 3); rbox(69, 18.5, 1.3, "walnut", T(-1.5, 15, 13.2), .35, 4)
AT = dict(rain=(-22.5, 12.5, 14.5, .10), light=(-1.5, 12.5, 14.5, .0), train=(19.5, 12.5, 14.5, -.10), forest=(-12.5, -5, 0, .12), moon=(10.5, -6, 0, -.12)); geo = {}
def table(who=None):
    for k, (x, y, z, a) in AT.items():
        s = .96; mt = T(x, y, z, a) @ R(-.17, "X") @ Tr(W_ / 2 * s, 0, 0) @ S3(s, s, s) @ R(pi / 2, "X") @ Tr(0, (D_ + .8) / 2, 0); book(k, mt, .17 if k == who else 0., GROUND[k])
        g = T(x, y, z, a); [tube("easel", [(q * 3.6, -3.1, 1.0), (q * 3.6, -3.1, .22), (q * 3.6, 1.0, .22), (q * 3.0, 3.2, 6.2), (q * 1.2, 4.9, 13)], .2, "brass", n=10, mat=g) for q in (-1, 1)]
        if k == who: l = bpy.data.lights.new("in", "POINT"); l.energy = 900; l.color = (1, .66, .30); l.shadow_soft_size = .5; o = link(bpy.data.objects.new("in", l)); o.matrix_world = mt @ Tr(-10.5, 0, HZ + 1.6); o.visible_camera = False; l2 = l.copy(); l2.energy = 500; o = link(bpy.data.objects.new("in", l2)); o.matrix_world = mt @ Tr(-13.5, -5, HZ + 2.2); o.visible_camera = False
        F = mt @ hinge(0); q = [proj(*(mt @ Vector((xx, yy, 2 * HZ))))[:2] for xx, yy in ((-W_ - .45, D_ / 2 + .4), (0, D_ / 2 + .4), (0, -D_ / 2 - .4), (-W_ - .45, -D_ / 2 - .4))]; b = [proj(*(mt @ Vector((xx, yy, zz))))[:2] for xx in (-W_ - 1.2, 1) for yy in (-D_ / 2 - 1.5, D_ / 2 + 1) for zz in (0, 12)]
        geo[k] = dict(box=[round(min(p[0] for p in b)), round(min(p[1] for p in b)), round(max(p[0] for p in b)), round(max(p[1] for p in b))], f=[[round(v, 1) for v in p] for p in q])
cup(28, -9)
if not up: table(); json.dump(geo, open("home.json", "w")); frame(None, 1); shoot(sys.argv[2] if len(sys.argv) > 2 else "out/home_low.png")
else:
    for who in AT:
        b4 = set(bpy.data.objects); table(who); b = geo[who]["box"]; frame([b[0] - 40, b[1] - 40, b[2] + 40, b[3] + 90], 1); shoot(f"out/up_{who}.png"); [bpy.data.objects.remove(o) for o in set(bpy.data.objects) - b4]
print("DONE", round(time.time() - t0))
