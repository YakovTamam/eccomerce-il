# python home.py low | <bicycle>: the workshop with four bicycles. Writes home.json
import os; os.environ["MODE"] = "home"; exec(open("room.py").read())
who = sys.argv[1]; geo = {}; C = Tr(-52, 0)
for k, b_ in READY.items():
    if k in HOOK: x, z = HOOK[k]; g = T(x, FY - 16, z) @ (T(0, -9, 3, -.10) if k == who else I4) @ C
    else: x, y = STAND[k]; g = T(x, y, 0, -.20) @ (T(0, -6, 0, -.12) if k == who else I4) @ C
    bike(b_, g); p = [proj(*(g @ Vector((q, 0, z_))))[:2] for q in (-36, 142) for z_ in (0, 116)]; geo[k] = dict(box=[round(min(q[0] for q in p)), round(min(q[1] for q in p)), round(max(q[0] for q in p)), round(max(q[1] for q in p))])
if who == "low": json.dump(geo, open("home.json", "w")); frame(None, 1); shoot(sys.argv[2] if len(sys.argv) > 2 else "out/home_low.png")
else: b = json.load(open("home.json"))[who]["box"]; frame([max(0, b[0] - 60), max(0, b[1] - 60), b[2] + 60, min(H, b[3] + 60)], 1); shoot(f"out/up_{who}.png")
print("DONE", round(time.time() - t0))
