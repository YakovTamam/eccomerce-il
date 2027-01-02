# sunglasses, in centimetres: the front is cut from one plate and bent round the face, two temples fold back and rest on the ground.
# x to the right, y away from the eyes of the one who looks at them (the temples go back, +y), z up. The ground is z = 0.
from kit import *; import shapely.geometry as sg, shapely.affinity as sa; from shapely.ops import unary_union
def lens_shape(k):
    a = np.linspace(0, 2 * pi, 200, endpoint=False); c, s = np.cos(a), np.sin(a)          # the right lens, seen from the front; +x is away from the nose
    if k == "round": x, z = 2.42 * c, 2.34 * s
    if k == "square": e = 2 / 3.6; x, z = 2.66 * np.sign(c) * abs(c) ** e * (1 + .045 * s), 1.98 * np.sign(s) * abs(s) ** e
    if k == "cat": e = 2 / 2.5; x, z = 2.66 * np.sign(c) * abs(c) ** e, 1.86 * np.sign(s) * abs(s) ** e; u = np.clip(x / 2.66, -1, 1); z = z * (1 - .10 * u) + np.where(s > -.2, .62 * np.clip(u + .35, 0, 1.35) ** 1.8 / 1.72 * np.clip((s + .2) / .9, 0, 1), 0); x = x * (1 + .10 * np.clip(s, -.9, 1)) + .18 * np.clip(s, 0, 1) * np.clip(u, 0, 1)
    if k == "drop": e = 2 / 2.5; x, z = 2.66 * np.sign(c) * abs(c) ** e, 2.12 * np.sign(s) * abs(s) ** e; lo = np.clip(-s, 0, 1); x = x * (1 - .13 * lo) + .36 * lo; z = np.where(s > 0, z * .88, z * 1.12)
    return np.stack([x, z], 1)
RIM = dict(round=.40, square=.50, cat=.44, drop=.38); GAP = dict(round=.95, square=.92, cat=.92, drop=.92)
WING = dict(round=0, square=0, cat=.34, drop=0); TIPZ, LEN = .30, 12.2
def plate(k):
    L0 = lens_shape(k); cx = L0[:, 0].min() * -1 + GAP[k]; R_ = sg.Polygon(L0 + [cx, 0]); Rl = sa.scale(R_, -1, 1, origin=(0, 0)); out = [q.buffer(RIM[k], 24) for q in (R_, Rl)]; xm = R_.bounds[2]; zt = R_.bounds[3]
    hz = dict(round=.55, square=.95, cat=1.62, drop=1.0)[k]; bz = dict(round=.62, square=.70, cat=.62, drop=.78)[k]
    br = sg.Polygon([(-cx * .55, bz + .55), (cx * .55, bz + .55), (cx * .55, bz - .35), (.62, bz - .28), (0, bz - .02), (-.62, bz - .28), (-cx * .55, bz - .35)]).buffer(.12); parts = out + [br]
    if k == "drop": parts.append(sg.LineString([(-cx * .8, zt + .12), (cx * .8, zt + .12)]).buffer(.20))
    for s in (1, -1): parts.append(sg.Polygon([(s * (xm - .5), hz + .5), (s * (xm + .78), hz + .42 + WING[k]), (s * (xm + .78), hz - .42), (s * (xm - .5), hz - .55)]).buffer(.10))
    P = unary_union(parts).buffer(-.16, 16).buffer(.16, 16).buffer(.14, 16).buffer(-.14, 16); P = P.difference(unary_union([R_.buffer(-.07), Rl.buffer(-.07)])); return max(P.geoms, key=lambda q: q.area) if P.geom_type != "Polygon" else P, (R_, Rl), xm, hz
BEND = .0105
def curve(rings, m, ex, bev, res=1):                  # a flat shape with holes, thick and with soft edges
    cu = bpy.data.curves.new("c", "CURVE"); cu.dimensions = "2D"; cu.fill_mode = "BOTH"; cu.extrude = ex; cu.bevel_depth = bev; cu.bevel_resolution = 4; cu.offset = -bev
    for r in rings: r = np.array(r)[:-1]; s = cu.splines.new("POLY"); s.points.add(len(r) - 1); [setattr(s.points[i], "co", (x, z, 0, 1)) for i, (x, z) in enumerate(r)]; s.use_cyclic_u = True
    o = link(bpy.data.objects.new("c", cu)); bpy.context.view_layer.update(); me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o); V = np.zeros(len(me.vertices) * 3); me.vertices.foreach_get("co", V); F = [tuple(p.vertices) for p in me.polygons]; return V.reshape(-1, 3), F
def glasses(k, m, g=I4, what=("front", "temples")):    # returns the height of the lenses' middle
    P, (Rr, Rl), xm, hz = plate(k); lo = P.bounds[1]; up = -lo; new = []; seg = lambda r: np.array(sg.LineString(r).segmentize(.10).coords)
    bend = lambda x: BEND * x * x
    if "front" in what:
        V, F = curve([seg(P.exterior.coords)] + [seg(i.coords) for i in P.interiors], m, .09, .085); V = np.stack([V[:, 0], bend(V[:, 0]) - V[:, 2], V[:, 1] + up], 1); new.append(mesh("front", V, F, m, smooth=40))
        for s in (1, -1):
            x0 = s * (xm + .30); [ball("rv", .085, "gold", Tr(x0 + s * .14 * j, bend(x0) - .165, hz + up) @ S3(1, .4, 1), 16) for j in (-1, 1)]
            pad = Tr(s * .86, .22, up - .42) @ R(s * .55, "Z") @ R(.25 * s, "Y"); eb(.5, m, pad, (.24, .42, .95), 24)
    if "temples" in what:
        for s in (1, -1):
            x0 = xm + .52; y0 = bend(x0) + .10; t = np.linspace(0, 1, 46); ys = y0 + np.minimum(t, .70) / .70 * 8.4 + np.clip((t - .7) / .3, 0, 1) * 2.9; drop = np.clip((t - .62) / .38, 0, 1); zs = hz + up - .25 * t - (hz + up - TIPZ - .25) * drop ** 1.7; xs = x0 - .10 * t - .9 * np.clip((t - .3) / .7, 0, 1) ** 2; h_ = np.interp(t, [0, .12, .6, .85, 1], [.42, .36, .26, .30, .24]); w_ = np.interp(t, [0, .1, 1], [.17, .15, .13]); rows = []; a = np.linspace(0, 2 * pi, 20, endpoint=False)
            for i in range(46):
                e = 1 if i < 44 else (.8, .35)[i - 44]; d = np.gradient(np.stack([ys, zs], 1), axis=0)[i]; d /= np.linalg.norm(d); nx = np.array([0, -d[1], d[0]]); ca, sa_ = np.cos(a), np.sin(a); rows.append(np.array([xs[i], ys[i], zs[i]]) + (np.sign(ca) * abs(ca) ** .7 * w_[i] * e)[:, None] * np.array([1, 0, 0]) + (np.sign(sa_) * abs(sa_) ** .7 * h_[i] * e)[:, None] * nx)
            loft("temple", [[(s * p[0], p[1], p[2]) for p in (r if s > 0 else r[::-1])] for r in rows], m, caps=True, smooth=50); tube("wire", [(s * xs[i], ys[i], zs[i]) for i in range(3, 42)], .035, "gold", n=6)
    for o in bpy.context.scene.collection.objects:
        pass
    return up
def lenses(k, m, g=I4):
    P, (Rr, Rl), xm, hz = plate(k); up = -P.bounds[1]
    for q in (Rr, Rl):
        r = np.array(sg.LineString(q.exterior.coords).segmentize(.08).coords)[:-1]; c_ = r.mean(0); rows = [[(x, BEND * x * x - .10 * (1 - f * f), z + up) for x, z in c_ + (r - c_) * f] for f in np.linspace(.002, 1, 16)]; loft("lens", rows, m, smooth=180, caps=True)
def spec_mats():
    def ac(n, tr, ss_, col, stops=None, sc=1., dist=1.5):
        m, b = principled(n, **{"Roughness": .07, "Coat Weight": 1., "Coat Roughness": .02, "IOR": 1.49}); N, L, b = nodes(m); b.inputs["Transmission Weight"].default_value = tr; b.inputs["Base Color"].default_value = (*col, 1)
        if ss_: b.inputs["Subsurface Weight"].default_value = ss_; b.inputs["Subsurface Radius"].default_value = (1., .5, .2); b.inputs["Subsurface Scale"].default_value = .25
        if stops: L(ramp(N, L, noise(N, L, coords(N, L, (1, 1, 1.25)), sc, 3, dist), stops), b.inputs["Base Color"])
    ac("black", 0, 0, (.006, .006, .007)); ac("tort", .25, .35, (.3, .1, .02), [(.40, (.018, .007, .004)), (.49, (.10, .028, .008)), (.56, (.52, .19, .035)), (.72, (.80, .38, .08))], .95, 1.6); ac("honey", .55, .35, (.86, .47, .13), [(.35, (.80, .36, .08)), (.65, (.95, .62, .24))], .6, .6); ac("green", .45, .3, (.05, .22, .12), [(.35, (.018, .13, .07)), (.65, (.07, .30, .16))], .6, .6)
    principled("gold", **{"Base Color": (.86, .62, .32, 1), "Metallic": 1., "Roughness": .22})
