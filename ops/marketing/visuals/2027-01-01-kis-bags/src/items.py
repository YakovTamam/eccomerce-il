# Eleven things people carry, standing the way they stand in a bag. Unit: 10 cm. x wide, y deep, z high, base at z 0.
from bags import *
SIZE = dict(phone=(15, .9, 7.5), wallet=(11, 2.4, 9), keys=(6, 1.6, 9.5), glasses=(14.5, 3.4, 4.8), camera=(12.5, 6.4, 8.6), pouch=(19, 6, 12), book=(13.5, 2.4, 20), bottle=(7, 7, 24), phones=(17, 7.4, 19), umbrella=(5.4, 5.4, 26), laptop=(30.5, 1.6, 21.5), laptop2=(21.5, 1.6, 30.5))
def rbox(S, at, dims, r, mat, seg=6, rot=None):
    bpy.ops.mesh.primitive_cube_add(size=1); o = bpy.context.object; o.scale = dims; bpy.ops.object.transform_apply(scale=True); m = o.modifiers.new("b", "BEVEL"); m.width = min(r, min(dims) * .499); m.segments = seg; o.data.materials.append(mat); [setattr(p, "use_smooth", True) for p in o.data.polygons]; n = o.modifiers.new("n", "WEIGHTED_NORMAL"); n.keep_sharp = False; o.location = at; 
    if rot: o.rotation_euler = rot
    return o
def rslab(S, at, w, h, d, rc, rb, mat, name="slab", rot=(0, 0, 0)): # plate in x-z with round corners rc and soft edges rb
    th = np.linspace(0, 2 * math.pi, 161)[:-1]; c, s = np.sign(np.cos(th)), np.sign(np.sin(th))
    def ring(g, y): r = max(rc - g, .002); return np.c_[c * (w / 2 - rc) + np.cos(th) * r, np.full(160, y), s * (h / 2 - rc) + np.sin(th) * r]
    q = np.linspace(0, math.pi / 2, 7); R = [ring(rb * (1 - math.sin(a)), -d / 2 + rb * (1 - math.cos(a))) for a in q] ; R += [ring(rb * (1 - math.sin(a)), d / 2 - rb * (1 - math.cos(a))) for a in q[::-1]]; P = np.stack(R); o = grid(S, name, P, mat, True); o.location = at; o.rotation_euler = rot
    for k in (0, -1): c0 = P[k].mean(0); f = mesh(S, name + "c", np.r_[P[k], [c0]], [[i, (i + 1) % 160, 160, 160] for i in range(160)], mat); f.location = at; f.rotation_euler = rot; [setattr(p, "use_smooth", False) for p in f.data.polygons]
    return o
def lathe(S, prof, mat, at=(0, 0, 0), n=96, wob=None):
    a = np.linspace(0, 2 * math.pi, n, endpoint=False); pr = np.asarray(prof, float); P = np.stack([np.c_[np.cos(a) * r * (1 if wob is None else wob(a, z)), np.sin(a) * r * (1 if wob is None else wob(a, z)), np.full(n, z)] for r, z in pr]); o = grid(S, "lathe", P, mat, True); o.location = at; return o
def smooth(pts, n=14): # rounded profile through points (Catmull-Rom)
    p = np.array([pts[0]] + list(pts) + [pts[-1]], float); out = []
    for i in range(1, len(p) - 2):
        for t in np.linspace(0, 1, n, endpoint=False): a, b, c, d = p[i - 1:i + 3]; out.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return np.array(out + [p[-2]])
def phone(S): body = plain("ph", (.045, .065, .11), .28, .6); glass = plain("gl", (.03, .045, .08), .12, 0, 1); rslab(S, (0, 0, .375), 1.5, .75, .085, .1, .03, body); rslab(S, (-.56, -.05, .53), .30, .32, .03, .09, .01, glass); [lathe_x(S, x, z) for x, z in ((-.63, .6), (-.49, .46))]
def lathe_x(S, x, z):
    for r, d, c in ((.058, .03, (.25, .26, .28)), (.04, .036, (.01, .012, .02))): bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=d, location=(x, -.07, z), rotation=(math.pi / 2, 0, 0), vertices=48); bpy.context.object.data.materials.append(plain("cam", c, .15, .7 if r > .05 else 0., 1))
def wallet(S):
    g = leather("wl", .8, .36, (.035, .16, .10)); rbox(S, (0, .055, .45), (1.1, .1, .9), .05, g); rbox(S, (0, -.055, .45), (1.1, .1, .9), .05, g); th = plain("t", (.75, .66, .45), .7); x0, x1, z0, z1 = -.5, .5, .05, .85; L = [[x0, -.109, z] for z in np.linspace(z1, z0, 20)] + [[x, -.109, z0] for x in np.linspace(x0, x1, 24)[1:]] + [[x1, -.109, z] for z in np.linspace(z0, z1, 20)[1:]]; stitches(S, "w", np.array(L), th, .06, .036, .006); rbox(S, (.1, 0, .885), (.8, .03, .07), .008, plain("card", (.85, .25, .12), .4)); rbox(S, (-.1, .02, .875), (.8, .03, .09), .008, plain("card2", (.2, .42, .62), .4))
def keys(S):
    br, st = plain("br", (.75, .52, .2), .25, 1.), plain("st", (.62, .64, .67), .28, 1.); bpy.ops.mesh.primitive_torus_add(major_radius=.13, minor_radius=.014, location=(0, 0, .72), rotation=(math.pi / 2, 0, .2), major_segments=64); bpy.context.object.data.materials.append(st)
    for k, (m, rot, y) in enumerate(((br, .16, -.03), (st, -.22, .03))):
        objs = []; n0 = set(S.objects); bpy.ops.mesh.primitive_torus_add(major_radius=.085, minor_radius=.032, location=(0, 0, -.0), rotation=(math.pi / 2, 0, 0), major_segments=48); bpy.context.object.scale = (1.1, 1, .6); bpy.context.object.data.materials.append(m); rbox(S, (0, 0, -.28), (.06, .032, .4), .008, m)
        for z, l in ((-.30, .06), (-.36, .04), (-.42, .07), (-.465, .045)): rbox(S, (.03 + l / 2, 0, z), (l, .028, .035), .006, m)
        M = Matrix.Translation((.02 - .05 * k, y, .585)) @ Matrix.Rotation(rot, 4, "Y"); bpy.context.view_layer.update()
        for o in set(S.objects) - n0: o.matrix_world = M @ o.matrix_world
    tag = leather("tag", .5, .4, (.62, .07, .05)); rslab(S, (-.16, .05, .36), .2, .58, .05, .07, .015, tag, rot=(0, .22, 0))
def glasses(S):
    t = plain("tort", (.20, .07, .025), .14, 0, 1); ln = plain("lens", (.02, .018, .015), .04, 0, 1)
    for x in (-.36, .36):
        q = np.linspace(0, 2 * math.pi, 90, endpoint=False); p = sect(.315, .215, 2.9, q); C = np.c_[x + p[:, 0], np.full(90, -.11) + .03 * (p[:, 0] / .3) ** 2, .245 + p[:, 1] - .03 * p[:, 0] * np.sign(x)]; tube(S, "rim", C, .034, t, True, 14); mesh(S, "lens", np.r_[C, [C.mean(0) - [0, .02, 0]]], [[i, (i + 1) % 90, 90, 90] for i in range(90)], ln)
        tube(S, "temple", np.c_[np.linspace(x / .36 * .69, -x / .36 * .52, 40), np.linspace(-.02, .09 if x > 0 else .05, 40), .36 - .10 * np.linspace(0, 1, 40) ** 3], np.linspace(.034, .03, 40), t, flat=.5)
        rbox(S, (x / .36 * .685, -.06, .36), (.07, .1, .075), .02, t)
    tube(S, "bridge", np.c_[np.linspace(-.07, .07, 16), np.full(16, -.115), .29 + .025 * np.sin(np.linspace(0, math.pi, 16))], .032, t)
def camera(S):
    sv, bk = plain("sv", (.66, .66, .64), .3, .9), leather("bk", 1.3, .55, (.02, .02, .022)); rslab(S, (0, .08, .33), 1.25, .60, .32, .1, .03, bk); rslab(S, (0, .08, .665), 1.25, .13, .32, .05, .025, sv); rslab(S, (0, .08, .045), 1.25, .09, .32, .04, .02, sv); rbox(S, (.02, .08, .76), (.42, .28, .12), .035, sv)
    pr = smooth([(.0, 0), (.27, 0), (.27, .05), (.255, .07), (.255, .2), (.23, .22), (.23, .26), (.19, .262), (.18, .23)], 6); o = lathe(S, pr, plain("bar", (.03, .03, .032), .35, .3), (0, -.07, .36)); o.rotation_euler = (math.pi / 2, 0, 0); bpy.ops.mesh.primitive_uv_sphere_add(radius=.3, location=(0, -.02, .36), segments=64, ring_count=32); g = bpy.context.object; g.scale = (.62, .95, .62); g.data.materials.append(plain("gl", (.015, .02, .05), .03, 0, 1)); [setattr(p, "use_smooth", True) for p in g.data.polygons]
    o = lathe(S, [(.262, .1), (.272, .1), (.272, .13), (.262, .13)], sv, (0, -.07, .36)); o.rotation_euler = (math.pi / 2, 0, 0)
    for x, r, h in ((.44, .09, .07), (-.42, .075, .06), (.27, .035, .05)): bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=h, location=(x, .08, .73 + h / 2), vertices=64); c = bpy.context.object; m = c.modifiers.new("b", "BEVEL"); m.width = .01; m.segments = 3; c.data.materials.append(sv)
    rbox(S, (-.42, -.085, .665), (.2, .02, .07), .01, plain("w", (.05, .07, .09), .08, 0, 1))
def pouch(S):
    m = bpy.data.materials.new("pouch"); t, b = nodes(m); c = t.nodes.new("ShaderNodeTexCoord"); sp = t.nodes.new("ShaderNodeSeparateXYZ"); t.links.new(c.outputs["Object"], sp.inputs[0]); w = t.nodes.new("ShaderNodeMath"); w.operation = "PINGPONG"; w.inputs[1].default_value = .1; t.links.new(sp.outputs["X"], w.inputs[0]); g = t.nodes.new("ShaderNodeMath"); g.operation = "GREATER_THAN"; g.inputs[1].default_value = .05; t.links.new(w.outputs[0], g.inputs[0]); mx = t.nodes.new("ShaderNodeMix"); mx.data_type = "RGBA"; mx.inputs[6].default_value = (.84, .80, .70, 1); mx.inputs[7].default_value = (.10, .22, .52, 1); t.links.new(g.outputs[0], mx.inputs[0]); t.links.new(mx.outputs[2], b.inputs["Base Color"]); b.inputs["Roughness"].default_value = .85; b.inputs["Sheen Weight"].default_value = .3
    R = []
    for u in np.linspace(0, 1, 40): f = math.sin(math.pi * min(1, .12 + u * .88) ** .8) ** .55 if u < 1 else .05; d = .3 * max(.06, f); q = sect(.95 * (1 - .05 * abs(u - .4)) - .08 * (1 - min(1, u / .12)) ** 2, d, 2.6, TH); R.append(np.c_[q, np.full(240, u * 1.12)])
    P = np.array(R); grid(S, "p", P, m, True); mesh(S, "pb", np.r_[P[0], [P[0].mean(0)]], [[i, (i + 1) % 240, 240, 240] for i in range(240)], m); z = plain("zip", (.80, .58, .24), .3, 1.); rbox(S, (0, 0, 1.14), (1.84, .07, .07), .02, plain("tape", (.10, .22, .52), .9)); rbox(S, (0, 0, 1.175), (1.78, .03, .025), .008, z); tube(S, "pull", np.c_[np.linspace(.70, .86, 12), np.full(12, -.06), np.linspace(1.16, .92, 12)], .028, leather("pl", .5, .4, (.5, .2, .07)), flat=.5)
def book(S):
    c = cloth("cov", (.85, .30, .06)); pg = plain("pg", (.86, .82, .72), .8); w, d, h = 1.35, .24, 2.0; rbox(S, (0, -d / 2 + .012, h / 2), (w, .024, h), .008, c); rbox(S, (0, d / 2 - .012, h / 2), (w, .024, h), .008, c); rbox(S, (-w / 2 + .014, 0, h / 2), (.03, d, h), .012, c); rbox(S, (.0, 0, h / 2), (w - .07, d - .05, h - .07), .003, pg)
    cr = plain("cr", (.93, .88, .74), .6); rslab(S, (0.02, -d / 2 - .001, 1.28), .62, .62, .006, .309, .002, cr); rbox(S, (.02, -d / 2 - .001, .52), (.7, .006, .05), .002, cr); rbox(S, (.02, -d / 2 - .001, .40), (.44, .006, .05), .002, cr); tube(S, "rib", np.c_[np.full(14, .25), np.linspace(.02, -.03, 14), np.linspace(1.9, 2.16, 14)], .025, plain("rb", (.1, .25, .5), .6), flat=.2)
def bottle(S):
    e = plain("en", (.72, .055, .035), .26, 0, .6); lathe(S, smooth([(.0, 0), (.30, 0), (.345, .05), (.35, .3), (.35, 1.45), (.33, 1.66), (.235, 1.86), (.21, 1.98)], 10), e); lathe(S, [(.215, 1.97), (.228, 1.98), (.228, 2.03), (.215, 2.04)], plain("s", (.7, .7, .7), .25, 1.)); w = plain("wood", (.52, .30, .14), .5); lathe(S, smooth([(.215, 2.04), (.245, 2.06), (.245, 2.32), (.21, 2.38), (0, 2.385)], 8), w)
def phones(S):
    c, d, mt = plain("cr", (.80, .74, .62), .42), leather("pad", .5, .6, (.34, .16, .08)), plain("mt", (.72, .70, .66), .25, 1.); q = np.linspace(-.05, math.pi + .05, 80); A = lambda r: np.c_[-np.cos(q) * r, np.zeros(80), .95 + np.sin(q) * (r + .17)]; tube(S, "band", A(.70), .065, c, flat=.45, n=18).scale = (1, 1.6, 1); tube(S, "bandin", A(.655)[14:-14], .065, d, flat=.5, n=18).scale = (1, 1.5, 1)
    for x in (-1, 1):
        rbox(S, (x * .715, 0, .88), (.045, .12, .5), .02, mt)
        for off, rr, dd, mat in ((.70, .385, .17, c), (.565, .37, .15, d)): o = lathe(S, smooth([(0, -dd / 2), (rr * .84, -dd / 2), (rr, -dd * .2), (rr, dd * .2), (rr * .84, dd / 2), (0, dd / 2)], 8), mat); o.matrix_world = Matrix.Translation((x * off, 0, .46)) @ Matrix.Rotation(math.pi / 2, 4, "Y") @ Matrix.Diagonal((1.17, .95, 1, 1))
        o = lathe(S, [(0, .0), (.2, .0), (.205, -.006), (.215, -.006)], mt); o.matrix_world = Matrix.Translation((x * .79, 0, .46)) @ Matrix.Rotation(-x * math.pi / 2, 4, "Y") @ Matrix.Diagonal((1.17, .95, 1, 1))
def umbrella(S):
    f = plain("fab", (.05, .24, .17), .6); f.node_tree.nodes["Principled BSDF"].inputs["Sheen Weight"].default_value = .5; lathe(S, smooth([(.02, .0), (.05, .01), (.15, .06), (.235, .5), (.25, 1.1), (.235, 1.7), (.17, 1.86), (.1, 1.88)], 12), f, wob=lambda a, z: 1 + .07 * np.abs(np.sin(4 * a + z * 2.2)) ** .6 - .03, n=240); lathe(S, [(.25, 1.07), (.272, 1.075), (.272, 1.17), (.25, 1.175)], plain('bnd', (.03, .15, .11), .6)); w = plain("wd", (.40, .19, .07), .32, 0, .6); lathe(S, smooth([(.1, 1.87), (.15, 1.89), (.15, 2.3), (.19, 2.42), (.17, 2.54), (.08, 2.6), (0, 2.605)], 10), w); lathe(S, [(.152, 1.9), (.165, 1.905), (.165, 1.97), (.152, 1.975)], plain("bb", (.8, .58, .25), .25, 1.))
def laptop(S, turn=False):
    a = plain("al", (.60, .62, .66), .34, .9); w, h = (2.15, 3.05) if turn else (3.05, 2.15); rslab(S, (0, -.042, h / 2), w, h, .065, .13, .02, a); rslab(S, (0, .035, h / 2), w, h, .075, .13, .025, a)
def laptop2(S): laptop(S, True)
SIZE.update(phone2=(7.5, .9, 15), keys2=(8.7, 1.6, 5.2))
def turned(S, f, dx, dz): # the same thing on its side
    n0 = set(S.objects); f(S); bpy.context.view_layer.update(); M = Matrix.Translation((dx, 0, dz)) @ Matrix.Rotation(math.pi / 2, 4, "Y")
    for o in list(S.objects):
        if o not in n0 and not o.parent: o.matrix_world = M @ o.matrix_world
def phone2(S): turned(S, phone, -.375, .75)
def keys2(S): turned(S, keys, -.435, .27)
