# python home.py low | <lipstick>: the table with four lipsticks, and each of them lifted. Writes the whole picture, mirror and all
import os; os.environ["MODE"] = "home"; exec(open("near.py").read()); who = sys.argv[1]; geo = {}; RE = json.load(open("out/ready.json"))
table(); mirror(); wall(); behind(104, -4, 12); light(); lin = lambda v: [(q / 12.92 if q <= .04045 else ((q + .055) / 1.055) ** 2.4) for q in v]
m, b = principled("decal", **{"Roughness": .5, "Specular IOR Level": .2}); N, L, b = nodes(m); im = N("ShaderNodeTexImage"); im.image = bpy.data.images.load(os.path.abspath("out/decal.png")); L(im.outputs[0], b.inputs["Base Color"]); L(im.outputs[1], b.inputs["Alpha"]); L(im.outputs[0], b.inputs["Emission Color"]); b.inputs["Emission Strength"].default_value = .35
p = mesh("dec", [(-GX, MY - .6, GZ0), (GX, MY - .6, GZ0), (GX, MY - .6, GZ0 + 2 * GX), (-GX, MY - .6, GZ0 + 2 * GX)], [(0, 1, 2, 3)], "decal"); uv = p.data.uv_layers.new(); [setattr(uv.data[i], "uv", q) for i, q in enumerate(((0, 0), (1, 0), (1, 1), (0, 1)))]
X = (-8.4, -2.85, 2.85, 8.4)
for (k, v), x in zip(RE.items(), X):
    fin, sh = v[3], v[4]; col = lin(v[:3]); principled("b_" + k, **{"Base Color": (*col, 1), "Roughness": dict(matte=.55, satin=.30, gloss=.12)[fin], "Coat Weight": dict(matte=0, satin=.2, gloss=1)[fin], "Coat Roughness": .05, "Subsurface Weight": .1, "Subsurface Scale": .1})
    up = k == who; y = -3.2 - (1.2 if abs(x) < 4 else 0); g = Tr(x, y - (1.4 if up else 0), 1.3 if up else 0) @ R(.13 if up else 0, "Y") @ R(.25 + x * .03, "Z") @ S3(1.32, 1.32, 1.32); group(lambda: (lipbody(sh), bullet("b_" + k)), g); q = [proj(x + dx, y - 1, z)[:2] for dx in (-1.9, 1.9) for z in (0, 9)]; geo[k] = dict(box=[round(min(a[0] for a in q)), round(min(a[1] for a in q)), round(max(a[0] for a in q)), round(max(a[1] for a in q)) + 20])
# what else lies on the table
def brush(x, y, a, t, h, col): g = T(x, y, .4, a) @ R(t, "Y"); tube("st", [(0, 0, q) for q in np.linspace(0, h, 20)], np.interp(np.linspace(0, h, 20), (0, h * .5, h), (.16, .30, .34)), "s_black", n=16, mat=g); tube("fe", [(0, 0, h), (0, 0, h + 1.1)], .40, "collar", n=20, mat=g); z = np.linspace(0, 1, 14); tube("br", [(0, 0, h + 1.0 + 2.6 * q) for q in z], [.38 + .55 * sin(min(1, q * 1.25) * 1.5) * (1 - .9 * max(0, q - .72) / .28) for q in z], col, n=28, mat=g)
J = T(-13.6, -4.2); lathe("jar", [(0, 0), (1.7, 0), (1.75, .1), (1.75, 5.2), (1.6, 5.2), (1.6, .35), (0, .35)], "jar", 64, J); [brush(-13.6 + dx, -4.2 + dy, a, t, h, c_) for dx, dy, a, t, h, c_ in ((-.6, .3, .4, .18, 7.2, "bristle"), (.5, .4, 2.6, .16, 8.3, "pinkb"), (.1, -.6, 4.4, .20, 6.4, "bristle"))]
P = T(13.9, -4.6); lathe("pot", [(0, 0), (2.5, 0), (2.7, .2), (2.7, 1.6), (2.5, 1.65), (2.45, 1.2), (0, 1.25)], "s_ivory", 80, P); disc(2.4, .1, "powder", P @ Tr(0, 0, 1.2)); ball("puff", 1.9, "puff", P @ Tr(-.2, 0, 2.5) @ R(.2, "X") @ S3(1, 1, .52))
r = np.random.default_rng(4); pr = ball("pearl", .40, "pearl", Tr(0, 0, -50), 24)
q = np.linspace(0, 1, 800); pp = np.stack([-10.5 + 14.5 * q + 1.5 * np.sin(q * 7.5), -10.2 + 1.7 * np.sin(q * 5.2 + .6)], 1); al = np.r_[0, np.cumsum(np.hypot(*np.diff(pp, axis=0).T))]
for s_ in np.arange(0, al[-1], .81): inst(pr, Tr(np.interp(s_, al, pp[:, 0]), np.interp(s_, al, pp[:, 1]), .40))
if who == "low": json.dump(geo, open("home.json", "w")); bx = None; f = "out/home_low"
else: b = json.load(open("home.json"))[who]["box"]; bx = [max(0, b[0] - 70), max(0, b[1] - 130), b[2] + 110, min(H, b[3] + 60)]; f = f"out/up_{who}"
frame(bx, 1); shoot(f + ".png"); print("DONE", round(time.time() - t0))
