# python parts.py <spp> <name>...: every layer alone, in the room's own light, by the room's own camera.
# The other parts are there too, but only as shadows and reflections. Names: world, shadow, strap_<k>, buckle_<m>, case_<m>, move, bal, dial_<k>, marks_<m>, bezel_<m>, glass, hand_<h|m|s>_<m>, bstrap_<k>, back_<m>
import sys; SPP = sys.argv[1]; NAMES = sys.argv[2:]; SC = os.environ.get("SC") if "os" in globals() else None
import os, json; SC = float(os.environ.get("SC", 1)); sys.argv = ["world.py", "x", "1", SPP]; exec(open("world.py").read(), globals())
FULL, HEAD, LONG = (0, 0, 2400, 1500), (792 - 330, 840 - 300, 792 + 330, 840 + 270), (792 - 620, 0, 792 + 560, 1500)
def frame(box, k):                      # box in world pixels
    k *= SC; S.render.resolution_x, S.render.resolution_y = round(W * k), round(H * k); S.render.use_border = S.render.use_crop_to_border = box != FULL; S.render.border_min_x, S.render.border_max_x = box[0] / W, box[2] / W; S.render.border_min_y, S.render.border_max_y = 1 - box[3] / H, 1 - box[1] / H
def see(obs, on): [setattr(o, "visible_camera", on) for o in obs]
made = {}
def part(n):                            # built once, turned to lie on the mat
    if n not in made:
        k = n.split("_"); f = dict(strap=lambda: strap(k[1]), buckle=lambda: buckle(k[1]), case=lambda: case(k[1]), move=movement, bal=balance, dial=lambda: dial(k[1]), marks=lambda: marks(k[1]), bezel=lambda: bezel(k[1]), glass=crystal, back=lambda: backside(k[1]))[k[0]]; obs = grp(f)
        if n == "bal": [setattr(o, "location", (*WIN, 0)) for o in obs]
        bpy.context.view_layer.update(); turn(obs); made[n] = obs
    return made[n]
def only(names, hide=()):               # names: in the scene; everything else built so far leaves it
    for n, obs in made.items(): [setattr(o, "hide_render", n not in names) for o in obs]
def flip(obs): X = Matrix.Translation((0, 0, .62)) @ Matrix.Rotation(pi, 4, "Y"); bpy.context.view_layer.update(); [setattr(o, "matrix_world", X @ o.matrix_world) for o in obs]
c_ = S.cycles; dofs = S.camera.data.dof
def go(n, box, k, sp): frame(box, k); c_.samples = max(8, int(sp)); shoot(f"out/{n}.png"); print("DONE", n, round(time.time() - t0), flush=True)
S.render.image_settings.file_format = "PNG"; S.render.image_settings.color_mode = "RGBA"; sp = int(SPP)
for n in NAMES:
    if os.path.exists(f"out/{n}.png"): continue
    kind = n.split("_")[0]; mt = n.split("_")[-1]
    if n == "world": dofs.use_dof = True; S.render.film_transparent = False; only([]); go(n, FULL, 1.0, sp * 2); continue
    if n in ("shadow", "bshadow"):       # the room with the watch in it; the page keeps only how much darker the mat became
        dofs.use_dof = True; S.render.film_transparent = False; L_ = ["strap_cognac", "buckle_steel", "case_steel", "bezel_steel"]; [part(q) for q in L_]; only(L_); ob = [o for q in L_ for o in part(q)]; see(ob, False); go(n, FULL, 1.0, sp * 2); see(ob, True); continue
    dofs.use_dof = False; S.render.film_transparent = True; S.render.film_transparent = True; c_.film_transparent_glass = True; see(WORLD, False)
    if kind == "hand":                   # from straight above, pointing at twelve; the page lays it on the dial
        _, h, mt = n.split("_"); only([]); obs = grp(hand, mt, h); cam0 = S.camera; cd = bpy.data.cameras.new("h"); cd.type = "ORTHO"; cd.ortho_scale = 2.4; S.camera = link(bpy.data.objects.new("h", cd)); S.camera.location = (0, .5, 20); S.render.use_border = False; S.render.resolution_x, S.render.resolution_y = 200, 800; c_.samples = sp * 2; shoot(f"out/{n}.png"); print("DONE", n, flush=True); S.camera = cam0; [bpy.data.objects.remove(o) for o in obs]; see(WORLD, True); continue
    if kind in ("back", "bstrap", "bbuckle"):
        o0 = {q: list(made.pop(q)) for q in list(made)}; [setattr(o, "hide_render", True) for v in o0.values() for o in v]
        m = mt if kind == "back" else "steel"; obs = (grp(lambda: (backside(m), case(m, False), bezel(m))) if kind == "back" else grp(lambda: strap(mt) if kind == "bstrap" else buckle(mt))); flip(obs); bpy.context.view_layer.update(); turn(obs)
        if kind != "back": [setattr(o, "matrix_world", Matrix.Translation((0, 0, -.16)) @ o.matrix_world) for o in obs]
        go(n, HEAD if kind == "back" else LONG, 2.2 if kind == "back" else 1.5, sp); [bpy.data.objects.remove(o) for o in obs]; made.update(o0); see(WORLD, True); continue
    ALL = dict(strap=["case_steel"], buckle=["strap_coal"], case=["bezel_steel", "strap_coal"], move=["bezel_steel", "case_steel"], bal=["bezel_steel", "case_steel", "move"], dial=["bezel_steel", "marks_steel"], marks=["bezel_" + mt], bezel=["case_" + mt], glass=[])[kind]; [part(q) for q in ALL + [n]]; only(ALL + [n]); [see(part(q), False) for q in ALL]; see(part(n), True)
    box = LONG if kind in ("strap", "buckle") else HEAD; go(n, box, 1.5 if box == LONG else 2.5, sp if kind != "glass" else sp // 2); [see(part(q), True) for q in ALL]; see(WORLD, True)
