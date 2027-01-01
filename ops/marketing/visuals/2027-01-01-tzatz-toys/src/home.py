# python home.py <low|up>: the room with the five boxes; low: the toys peep out asleep, up: they look at you. Writes home.json
import os; os.environ["MODE"] = "home"; exec(open("world.py").read())
rbox(66, 17, 2.2, "shelf", T(-1, 27, 13.2), .4); [rbox(2.4, 14, 13.2, "shelf", T(-1 + q * 27, 27, 0), .4) for q in (-1, 1)]
AT = dict(robot=(-21.5, 27, 15.4, .10), elephant=(0, 27, 15.4, 0), rabbit=(21, 27, 15.4, -.10), bear=(-13, -3, RZ, .16), whale=(12.5, -4, RZ, -.14)); LOW = dict(bear=3.2, rabbit=4.2, robot=3.4, elephant=6.2, whale=8.6)
up = sys.argv[1] == "up"; geo = {}
for i, (k, (x, y, z, a)) in enumerate(AT.items()):
    mt = T(x, y, z, a); body(k, mt); nest(mt, 4, i + 2); s = -1 if i % 2 else 1; TOYS[k](mt @ Tr(0, .8, LOW[k] + (1.8 if up else 0)), .5 if k == 'elephant' else 0, 1 if k == 'elephant' else 0, 1 if up else 0, "p_" + k)
    lid(k, mt @ Tr(0, BD / 2 + 4.6, .3) @ R(1.36, "X") @ Tr(0, BD / 2 + .6, 0) @ Tr(0, 0, 0))
    q = [proj(*(mt @ Vector((sx * 10, sy * 9, zz)))) for sx in (-1, 1) for sy in (-1, 1) for zz in (0, 30)]; geo[k] = dict(box=[round(min(p[0] for p in q)), round(min(p[1] for p in q)), round(max(p[0] for p in q)), round(max(p[1] for p in q))], f=[[round(v, 1) for v in proj(*(mt @ Vector((sx * BW / 2, -BD / 2, zz))))[:2]] for sx, zz in ((-1, BH), (1, BH), (1, 0), (-1, 0))])
json.dump(geo, open("home.json", "w")); frame(None, 1); S.cycles.samples = SP; shoot(sys.argv[2] if len(sys.argv) > 2 else f"out/home_{sys.argv[1]}.png"); print("DONE", round(time.time() - t0))
