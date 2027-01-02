# python stage.py <book> <first> <last> | <book> gift | <book> ded | base: the book opens and its world stands up. 28 frames to open, 24 of what goes on in it.
import os; os.environ["MODE"] = "stage"; exec(open("room.py").read())
NO, NL = 28, 24; AT = T(0, 0, 0, .0); STAGE = [0, 60, 1740, 1740]; K = float(os.environ.get("K", .62))
lying(-27, 6, 0, .5, "s1"); cup(25.5, 9); SHIFT = 7.4
def closed(k): return AT @ Tr(SHIFT, 0, 0)
def draw(k, f):
    p = ease(cl((f - 2) / 13)) if f < NO else 1; mt = AT @ Tr(SHIFT * (1 - ease(cl((f - 1) / 14))), 0, 0) ; book(k, mt, p, GROUND[k])
    u = (lambda i: back((f - 11.5 - i * 1.25) / 7.5)) if f < NO else (lambda i: 1.); world(k, mt, u, (f - NO) / NL if f >= NO else 0) if f > 11 else None
def gift():
    mt = closed("x") @ R(.05, "Z") @ Tr(-W_ / 2, 0, 0); w, d_, h = W_ + .7, D_ + 1.1, 2 * HZ + .15; o = rbox(w, d_, h, "kraft", mt, .16, 3)
    for s in (-1, 1): cut(P_((-w / 2 + .1, 0), (w / 2 - .1, 0), (1.5, 5.2), (-1.5, 5.2)), "kraft2", mt @ Tr(0, s * (d_ / 2 + .03), .1) @ R(pi / 2, "X") @ S3(1, .5, 1), .03)
    for q in (-.12, .12): rbox(.16, d_ + .2, h + .12, "twine", mt @ Tr(-2.6 + q, 0, -.03), .07, 2); rbox(w + .2, .16, h + .12, "twine", mt @ Tr(0, -2.2 + q, -.03), .07, 2)
    g = mt @ Tr(-2.6, -2.2, h + .15); [tube("bow", [(s * (2.6 * sin(t / 2) ** 1.2 + .1), 1.1 * sin(t) * (1 if s > 0 else -1), .25 + .5 * sin(t / 2)) for t in np.linspace(0, 2 * pi, 40)], .11, "twine", n=8, mat=g) for s in (-1, 1)]; [tube("end", [(s * (.2 + 2.6 * t), -2.4 * t + .5 * sin(t * 4), .2 - .1 * t) for t in np.linspace(0, 1, 20)], .11, "twine", n=8, mat=g) for s in (-1, 1)]
    st = mt @ Tr(3.4, 3.6, h); rs = np.random.default_rng(4)
    for i in range(3): tube("stem", [(-.6 * i + .4 * i * t, -5 + 10 * t, .2 + .35 * t) for t in np.linspace(0, 1, 16)], .07, "g1", n=6, mat=st @ R(.5 - i * .22, "Z")); [eb(.24, "lav", st @ R(.5 - i * .22, "Z") @ Tr(-.6 * i + .4 * i * t + rs.uniform(-.3, .3), -5 + 10 * t, .5 + rs.uniform(-.1, .3)), (.8, 1.5, .8), 10) for t in np.linspace(.52, 1.02, 22)]
    lathe("wax", [(0, 0), (1.05, 0), (1.12, .16), (.98, .34), (.78, .30), (.74, .22), (0, .22)], "waxred", mat=g @ Tr(0, 0, .3)); cut(P_((-.45, -.35), (-.05, -.25), (-.05, .4), (-.45, .3)).union(P_((.45, -.35), (.05, -.25), (.05, .4), (.45, .3))), "waxred", g @ Tr(0, 0, .56), .07)
def ded(k):
    book(k, AT, 1, None); g = AT @ Tr(W_ / 2, 0, HZ + .06); cut(sa.scale(sign(k), .62, .62, origin=(0, 0)), "ink", g @ Tr(0, 1.5, .17), .02); text("פרק", 2.0, "ink", g @ Tr(0, -6.6, .16), 700, .006)
    pn = T(7.5, -14.2, .62, .16) @ R(pi / 2, "Y"); lathe("pen", [(0, -7), (.5, -6.9), (.58, -2), (.62, 0), (.60, 0), (.55, 4.6), (.34, 5.6), (.30, 5.6), (.20, 6.3), (.02, 7.3)], "onyx", n=32, mat=pn); lathe("pr", [(.63, -.3), (.66, -.3), (.66, .1), (.63, .1)], "foil", n=32, mat=pn); lathe("nib", [(.26, 5.7), (.24, 6.2), (.03, 7.4)], "foil", n=24, mat=pn)
paper("kraft", (.44, .29, .155)); paper("kraft2", (.40, .26, .135)); principled("twine", **{"Base Color": (.62, .48, .30, 1), "Roughness": .95}); principled("waxred", **{"Base Color": (.36, .012, .012, 1), "Roughness": .22, "Coat Weight": .6}); paper("lav", (.26, .17, .42))
q = [proj(*(AT @ Vector((x, y, HZ + .06))))[:2] for x, y in ((-W_ + 1.1, D_ / 2 - 1.5), (-1.5, D_ / 2 - 1.5), (-1.5, -D_ / 2 + 1.5), (-W_ + 1.1, -D_ / 2 + 1.5))]; json.dump(dict(W=W, H=H, stage=STAGE, page=[[round(v, 1) for v in p] for p in q], book=[round(v, 1) for v in proj(0, 0, 6)[:2]]), open("stage.json", "w"))
rb.use_persistent_data = True
if __name__ == "__main__":
    if sys.argv[1] == "base": frame(None, 1); shoot("out/stage.png"); print("DONE base", round(time.time() - t0)); sys.exit()
    k = sys.argv[1]; frame(STAGE, K); what = [sys.argv[2]] if sys.argv[2] in ("gift", "ded") else range(int(sys.argv[2]), int(sys.argv[3]) + 1, int(sys.argv[4]) if len(sys.argv) > 4 else 1)
    for f in what:
        n = f"{k}_{f if isinstance(f, str) else format(f, '02d')}"; t1 = time.time()
        if os.path.exists(f"out/{n}.png") and not os.environ.get("AGAIN"): continue
        b4 = set(bpy.data.objects); gift() if f == "gift" else ded(k) if f == "ded" else draw(k, f); shoot(f"out/{n}.png"); [bpy.data.objects.remove(o) for o in set(bpy.data.objects) - b4]; [bpy.data.curves.remove(x) for x in list(bpy.data.curves) if not x.users]; [bpy.data.meshes.remove(x) for x in list(bpy.data.meshes) if not x.users]; [bpy.data.lights.remove(x) for x in list(bpy.data.lights) if not x.users]; print("DONE", n, round(time.time() - t1, 1), round(time.time() - t0), flush=True)
