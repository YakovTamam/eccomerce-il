# python home.py low | <bar>: the counter with four bars. Writes home.json
import os; os.environ["MODE"] = "home"; exec(open("room.py").read())
RE = dict(laila=("dark", "cara", "salt", "pap_gold", "לילה"), bustan=("milk", "pist", "pist", "pap_cream", "בוסתן"), shkia=("white", "rasp", "rasp", "pap_pink", "שקיעה"), kafe=("milk", "hazel", "nibs", "pap_red", "קפה ראשון")); who = sys.argv[1]; geo = {}; TILT = math.radians(64)
AT = dict(shkia=(-9.3, -3.2, 1.2), kafe=(10.2, -3.2, 1.2), laila=(-9.3, 9.8, 13.6), bustan=(10.2, 9.8, 13.6))
for y, z in ((-3.2, 1.2), (9.8, 13.6)):      # a walnut stand with two steps
    rbox(41, 7.2, z, "walnut2", T(.5, y - .6, 0), .25, 4); rbox(41, 1.1, 12.2, "walnut2", T(.5, y + .15, z - .4) @ R(TILT - pi / 2, "X") @ Tr(0, .8, 0), .25, 3)
rbox(41, 5, 12, "walnut2", T(.5, 15, 0), .25, 3)
for k, (ch, fi, to, pa, nm) in RE.items():
    x, y, z = AT[k]; up = k == who; g = Tr(x, y - (1.2 if up else 0), z + (.9 if up else 0)) @ R(-.05 if up else 0, "Y") @ R(TILT - (.07 if up else 0), "X") @ Tr(0, SD / 2 - .1, .1)
    group(lambda: (cells(ch, 0, 3, 0, 1, (1, 0, 1, 0)), cells(ch, 0, 4, 1, 3, (1, 1, 0, 1)), sprinkle(to, 0, 4, 1, 3), sprinkle(to, 0, 3, 0, 1)), g @ Tr(1.5, 0, 0)); sleeve(pa, g @ Tr(-5.2, 0, 0), 7.4, nm)
    for s, (dx, dy, a, t) in {-1: (4.35, -3.1, -1.42, .0), 1: (7.15, -2.7, .98, 0)}.items(): group(lambda: half(ch, fi, s, 3 + len(k)), T(x + dx, y + dy, z + .01, a))
    p = [proj(*(g @ Vector((qx, qy, qz))))[:2] for qx in (-9, 8.8) for qy in (-5.6, 5.6) for qz in (0, 2)]; geo[k] = dict(box=[round(min(q[0] for q in p)), round(min(q[1] for q in p)), round(max(q[0] for q in p)), round(max(q[1] for q in p)) + 60])
scatter(-17, -13.5, "hhhhpph", 2, 4.6); scatter(-3, -14.5, "rrhpr", 7, 4); scatter(13, -14, "hpphrh", 5, 5); scatter(25, -7, "hhh", 3, 2.5)
if who == "low": json.dump(geo, open("home.json", "w")); frame(None, 1); shoot(sys.argv[2] if len(sys.argv) > 2 else "out/home_low.png")
else: b = json.load(open("home.json"))[who]["box"]; frame([max(0, b[0] - 60), max(0, b[1] - 60), b[2] + 60, min(H, b[3] + 60)], 1); shoot(f"out/up_{who}.png")
print("DONE", round(time.time() - t0))
