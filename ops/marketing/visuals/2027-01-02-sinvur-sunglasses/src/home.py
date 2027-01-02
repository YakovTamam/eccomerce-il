# python home.py low | <pair> [out]: the stand with four pairs. Writes the near picture and the mask of the lenses; compose.py puts the beach behind them
import os; os.environ["MODE"] = "home"; exec(open("near.py").read()); who = sys.argv[1]; geo = {}
RE = dict(tzohar=("round", "tort"), gal=("cat", "black"), migdal=("square", "green"), dvash=("drop", "honey"))
AT = dict(tzohar=(-8.35, 0, 13.3), gal=(8.35, 0, 13.3), migdal=(-8.35, -3, 2.), dvash=(8.35, -3, 2.))
counter(-40, 16, 9); rbox(35, 14, 1.3, "drift", T(0, 5.2, 12.), .25, 3); rbox(35, 15, 2., "drift", T(0, 2.4, 0), .3, 3)
for s in (-1, 1): rbox(1.7, 1.7, 30, "drift", T(s * 18.0, 9, 0), .25, 3); tube("rope", [(s * 18.0 + 1.05 * cos(q), 9 + 1.05 * sin(q), 11.6 + q * .05) for q in np.linspace(0, 40, 300)], .17, "rope", n=7); tube("arm", [(s * 18, 9, 11.9), (s * 18, -1, 11.9)], .35, "drift", n=10)
awning(-16, 30.0); shell(T(-17.2, -12, 0, .5), .9); shell(T(3, -13.2, 0, -.7), .6); shell(T(21.5, -8, 0, .2), 1.1); sand(900, -28, 30, -18, -8, 4)
B0 = set(bpy.data.objects); light(); Ls = []
for k, (sh, co) in RE.items():
    x, y, z = AT[k]; up = k == who; g = Tr(x, y - (1. if up else 0), z + (1.1 if up else 0)) @ R(-.05 if up else 0, "Y") @ R(.06 if up else 0, "X"); P = plate(sh)[0].bounds; h_ = []
    group(lambda: h_.append(glasses(sh, co)), g); Ls += list(group(lambda: lenses(sh, "lensg"), g)); p = [proj(*(g @ Vector((qx, 0, qz))))[:2] for qx in (-8, 8) for qz in (0, P[3] - P[1])]; geo[k] = dict(box=[round(min(q[0] for q in p)), round(min(q[1] for q in p)), round(max(q[0] for q in p)), round(max(q[1] for q in p)) + 30])
if who == "low": json.dump(geo, open("home.json", "w")); bx = None; f = "out/near_low"
else: b = json.load(open("home.json"))[who]["box"]; bx = [max(0, b[0] - 60), max(0, b[1] - 90), b[2] + 60, min(H, b[3] + 60)]; f = f"out/near_{who}"
frame(bx, 1); [setattr(o, "visible_camera", False) for o in Ls]; shoot(f + ".png")
for o in bpy.data.objects:
    if o.type == "MESH": o.is_holdout = o not in Ls
for o in Ls: o.visible_camera = True; o.data.materials[0] = M["maskw"]
S.cycles.samples = 12; shoot(f + "_m.png"); print("DONE", round(time.time() - t0))
