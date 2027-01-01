# python cloth.py <set>: a piece of draped velvet under one lamp, the ground of the cards in the list
import sys, os; st = sys.argv[1]; sys.argv = ["box.py", "empty", st, "64", "1"]; src = open("box.py").read(); exec(src[:src.index("def rd(fn)")], globals())
I = bpy.context.scene
for o in [o for o in I.objects]:
    if o.type in ("MESH", "LIGHT", "CURVE"): bpy.data.objects.remove(o)
C = dict(d=((.012, .028, .10), (.10, .18, .45)), r=((.085, .006, .018), (.55, .08, .14)), g=((.008, .065, .042), (.08, .40, .27)), p=((.58, .33, .25), (1, .76, .64)))[st]; velvet("cl", *C, s=.5)
n = 420; x = np.linspace(-12, 12, n); X, Y = np.meshgrid(x, x); r = np.hypot(X + 1, Y - 1.2); u = X * .8 + Y * .6 + 1.1 * np.sin(Y * .33) + .6 * np.sin(X * .41 + 1); far = 1 / (1 + np.exp(-(r - 6.2) * .75))
H_ = far * (1.1 * np.sin(u * 1.15) + .45 * np.sin(u * 2.3 + X * .3)) + .05 * np.sin(u * 2)
loft("cloth", [np.stack([X[i], Y[i], H_[i]], 1) for i in range(n)], "cl", closed=False, smooth=180)
c = I.camera; c.location = (0, 0, 40); c.rotation_euler = (0, 0, 0); c.data.lens = 36 / 16 * 40; c.data.shift_x = c.data.shift_y = 0
def spot(p, to, e, size, bl, c, r): l = bpy.data.lights.new("s", "SPOT"); l.energy = e; l.spot_size = math.radians(size); l.spot_blend = bl; l.color = c; l.shadow_soft_size = r; o = link(bpy.data.objects.new("s", l)); o.location = p; o.rotation_euler = (Vector(to) - Vector(p)).to_track_quat("-Z", "Y").to_euler()
spot((-13, 13, 13), (0, 0, 0), 60000 if st != "p" else 34000, 62, 1, (1, .90, .78), 1.0); I.world.node_tree.nodes["Background"].inputs[1].default_value = .2
I.cycles.samples = 24; I.render.film_transparent = False; I.render.resolution_x = I.render.resolution_y = 600; I.render.threads = 1; I.view_settings.view_transform = "AgX"; I.view_settings.look = "AgX - Medium High Contrast"; I.render.image_settings.file_format = "PNG"; I.render.image_settings.color_mode = "RGB"; shoot(f"out/cloth_{st}.png")
