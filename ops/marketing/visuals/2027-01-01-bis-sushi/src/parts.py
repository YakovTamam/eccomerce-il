# python parts.py <name>...: world10, world15, dishes, piece_<kind>_<row>, under_<kind>_<row>, piece_<kind>_<row>_a (places 0, 2, 4) and _b (1, 3) for wide pieces that touch, chop_a, chop_b. Env: SPP, SC, CYT
import sys; exec(open("world.py").read().replace('if __name__ == "__main__":', "if False:"), globals()); WORLD = list(S.objects); trays = {n: grp(tray, n) for n in (2, 3)}; ds = None; rb = S.render; sp = SP
hide = lambda obs, on: [setattr(o, "hide_render", on) for o in obs]; cam = lambda obs, on: [setattr(o, "visible_camera", on) for o in obs if o.type != "LIGHT"]
def rowbox(r, pad=10):
    y = cell(0, r)[1]; q = [proj(x * (2.5 * CW + .35), y + b_ * (CD / 2 + .25), z) for x in (-1, 1) for b_ in (-1, 1) for z in (0, 3.6)]; return [math.floor(min(a[0] for a in q)) - pad, math.floor(min(a[1] for a in q)) - pad, math.ceil(max(a[0] for a in q)) + pad, math.ceil(max(a[1] for a in q)) + pad]
DBOX = [0, round(proj(0, 7.2, 1)[1]), round(proj(-11.7, 7, 0)[0]), round(proj(0, -11.4, 0)[1])]; CBOX = [round(proj(0, 0, 9)[0]) - 60, round(proj(0, 0, 9)[1]) - 560, round(proj(0, 0, 9)[0]) + 1180, round(proj(0, 0, 9)[1]) + 60]
cells = {f"{i},{r}": [round(v, 1) for v in (*proj(*cell(i, r), 0), )] for r in range(3) for i in range(5)}; json.dump(dict(W=W, H=H, rows=[rowbox(r) for r in range(3)], dishes=DBOX, edge=[[round(v, 1) for v in proj(-12.05, y, .75)[:2]] for y in (9, -17)], chop=CBOX, tip=[round(v, 4) for v in proj(0, 0, 9)], cells=cells, plates={k: [round(v, 4) for v in proj(x, y, z)] for k, x, y, z in PL}, plate0=PL), open("geo.json", "w"))
def go(n, box, k, s): frame(box, k); S.cycles.samples = s; shoot(f"out/{n}.png"); print("DONE", n, round(time.time() - t0), flush=True)
for n in sys.argv[1:]:
    if os.path.exists(f"out/{n}.png"): continue
    q = n.split("_"); hide(WORLD, False); hide(trays[2], n != "world10"); hide(trays[3], n == "world10"); cam(WORLD + trays[3], True); dof.use_dof = True; rb.film_transparent = False
    if n.startswith("world"): go(n, None, 1, sp * 2)
    elif n == "dishes": ds = grp(dishes); go(n, DBOX, 1.5, sp * 2); [bpy.data.objects.remove(o) for o in ds]
    elif q[0] == "chop": cam(WORLD + trays[3], False); rb.film_transparent = True; dof.use_dof = False; ob = grp(chop, -1 if q[1] == "a" else 1); [setattr(o, "matrix_world", T(0, 0, 9) @ o.matrix_world) for o in ob]; go(n, CBOX, 1.2, sp); [bpy.data.objects.remove(o) for o in ob]
    else:
        r = int(q[2]); ob = [o for i in ((0, 2, 4) if q[-1] == "a" else (1, 3) if q[-1] == "b" else range(5)) for o in piece(q[1], T(*cell(i, r), 0, yaw(i, r)))]; up = q[0] == "piece"; cam(WORLD + trays[3], not up); cam(ob, up); rb.film_transparent = up; dof.use_dof = not up; go(n, rowbox(r), 1.5 if up else 1, sp if up else max(8, sp // 2)); [bpy.data.objects.remove(o) for o in ob]
