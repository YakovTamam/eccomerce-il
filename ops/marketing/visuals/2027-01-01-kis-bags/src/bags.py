# Four bags of our own, in cm / 10. Camera is orthographic, so a thing in the bag is just a picture moved by its place.
import math, numpy as np, bpy, os
from mathutils import Vector, Matrix
from stage import mesh, light
YAW, ELEV = math.radians(24), math.radians(35)
def camdir(): return Vector((math.sin(YAW) * math.cos(ELEV), -math.cos(YAW) * math.cos(ELEV), math.sin(ELEV)))
def nodes(m): m.use_nodes = True; return m.node_tree, m.node_tree.nodes["Principled BSDF"]
def leather(name, grain=1., rough=.38, base=None):
    m = bpy.data.materials.new(name); t, b = nodes(m); N = t.nodes; c = N.new("ShaderNodeTexCoord"); v = N.new("ShaderNodeTexVoronoi"); v.feature = "DISTANCE_TO_EDGE"; v.inputs["Scale"].default_value = 30; n = N.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = 9; n.inputs["Detail"].default_value = 6
    mix = N.new("ShaderNodeVectorMath"); mix.operation = "ADD"; sc = N.new("ShaderNodeVectorMath"); sc.operation = "SCALE"; sc.inputs["Scale"].default_value = .05; t.links.new(n.outputs["Color"], sc.inputs[0]); t.links.new(c.outputs["Object"], mix.inputs[0]); t.links.new(sc.outputs[0], mix.inputs[1]); t.links.new(mix.outputs[0], v.inputs["Vector"]); t.links.new(c.outputs["Object"], n.inputs["Vector"])
    ramp = N.new("ShaderNodeMapRange"); ramp.inputs["From Max"].default_value = .12; t.links.new(v.outputs["Distance"], ramp.inputs["Value"]); bp = N.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = .5 * grain; bp.inputs["Distance"].default_value = .012; t.links.new(ramp.outputs[0], bp.inputs["Height"]); b2 = N.new("ShaderNodeBump"); b2.inputs["Strength"].default_value = .45; b2.inputs["Distance"].default_value = .06; n2 = N.new("ShaderNodeTexNoise"); n2.inputs["Scale"].default_value = 1.6; t.links.new(c.outputs["Object"], n2.inputs["Vector"]); t.links.new(n2.outputs["Fac"], b2.inputs["Height"]); t.links.new(bp.outputs[0], b2.inputs["Normal"]); t.links.new(b2.outputs[0], b.inputs["Normal"])
    rr = N.new("ShaderNodeMapRange"); rr.inputs["To Min"].default_value = rough - .08; rr.inputs["To Max"].default_value = rough + .1; t.links.new(n.outputs["Fac"], rr.inputs["Value"]); t.links.new(rr.outputs[0], b.inputs["Roughness"]); b.inputs["Base Color"].default_value = (*(base or (.8,) * 3), 1); b.inputs["Specular IOR Level"].default_value = .5; return m
def plain(name, col, rough=.5, metal=0., coat=0.):
    m = bpy.data.materials.new(name); t, b = nodes(m); b.inputs["Base Color"].default_value = (*col, 1); b.inputs["Roughness"].default_value = rough; b.inputs["Metallic"].default_value = metal; b.inputs["Coat Weight"].default_value = coat; return m
def cloth(name, col):
    m = plain(name, col, .9); t, b = nodes(m); w = t.nodes.new("ShaderNodeTexWave"); w.inputs["Scale"].default_value = 40; c = t.nodes.new("ShaderNodeTexCoord"); t.links.new(c.outputs["Object"], w.inputs["Vector"]); bp = t.nodes.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = .12; bp.inputs["Distance"].default_value = .01; t.links.new(w.outputs["Fac"], bp.inputs["Height"]); t.links.new(bp.outputs[0], b.inputs["Normal"]); b.inputs["Sheen Weight"].default_value = .4; return m
def grid(S, name, P, mat, closed=False): # P: (rows, cols, 3)
    r, c = P.shape[:2]; i = np.arange(r * c).reshape(r, c); j = np.c_[i, i[:, :1]] if closed else i; F = np.stack([j[:-1, :-1], j[:-1, 1:], j[1:, 1:], j[1:, :-1]], -1).reshape(-1, 4); return mesh(S, name, P.reshape(-1, 3), F, mat)
def tube(S, name, C, r, mat, closed=False, n=12, flat=1.): # round (or flattened) cord along C
    C = np.asarray(C, float); T = np.gradient(C, axis=0) if not closed else np.roll(C, -1, 0) - np.roll(C, 1, 0); T /= np.linalg.norm(T, axis=1)[:, None]; U = np.array([0, 0, 1.]) if abs(T[0][2]) < .9 else np.array([0, 1., 0]); A = []
    for t in T: U = U - t * (U @ t); U /= np.linalg.norm(U); A.append(U.copy())
    A = np.array(A); B = np.cross(T, A); a = np.linspace(0, 2 * math.pi, n, endpoint=False); R = np.broadcast_to(np.asarray(r, float), (len(C),))[:, None, None]; P = C[:, None] + R * (np.cos(a)[None, :, None] * A[:, None] * flat + np.sin(a)[None, :, None] * B[:, None]); 
    if closed: P = np.concatenate([P, P[:1]])
    return grid(S, name, P, mat, True)
def stitches(S, name, C, mat, step=.085, ln=.052, r=.009, out=None): # short threads along a line
    C = np.asarray(C, float); d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]; n = int(d[-1] / step); V, F = [], []
    at = lambda s: np.array([np.interp(s, d, C[:, k]) for k in range(3)]); a = np.linspace(0, 2 * math.pi, 6, endpoint=False); k = 0
    for i in range(n):
        s = (i + .5) * step; q = [at(s - ln / 2), at(s - ln / 4), at(s + ln / 4), at(s + ln / 2)]; t = q[3] - q[0]; t /= np.linalg.norm(t); u = np.cross(t, [0.3, .5, .81]); u /= np.linalg.norm(u); w = np.cross(t, u)
        for p, rr in zip(q, (.35, 1, 1, .35)): V.append(p + r * rr * (np.cos(a)[:, None] * u + np.sin(a)[:, None] * w))
        for m in range(3): i0 = k + m * 6; F += [[i0 + j, i0 + (j + 1) % 6, i0 + 6 + (j + 1) % 6, i0 + 6 + j] for j in range(6)]
        k += 24
    return mesh(S, name, np.concatenate(V), F, mat)
def sect(a, b, n, th): # rounded rectangle
    c, s = np.cos(th), np.sin(th); return np.stack([a * np.sign(c) * np.abs(c) ** (2 / n), b * np.sign(s) * np.abs(s) ** (2 / n)], -1)
TH = np.linspace(0, 2 * math.pi, 240, endpoint=False); ease = lambda u: u * u * (3 - 2 * u)
class Bag:
    def __init__(s, S, kind, t): # t: 0 shut .. 1 open
        s.S, s.kind, s.t, s.near, s.far, s.lid = S, kind, t, [], [], []
        s.hide, s.line, s.edge, s.thr, s.gold = leather("hide", 1.), cloth("lining", LINING[kind]), leather("edge", .4, .5), plain("thread", (.72, .6, .42), .7), plain("gold", (.83, .6, .27), .22, 1.); s.tinted = [s.hide, s.edge]; getattr(s, kind)()
    def body(s, w, h, d, n=5., taper=.06, puff=.05, pinch=0., sag=0., rows=48, soft=.18, wall=.035):
        """open shell: outside, lining, rim cord; the half that faces the camera is kept apart"""
        v = np.linspace(0, 1, rows); cd = camdir()
        def ring(u, off):
            lo = min(1, (u * h + .0001) / soft); rad = math.sqrt(max(0, 1 - (1 - lo) ** 2)); k = 1 - .5 * soft / w * 2 * (1 - rad); bulge = puff * math.sin(math.pi * min(1, u * 1.05)) ; p = pinch * ease(max(0, (u - .25) / .75)); a = (w / 2) * (1 - taper * u) * (1 + .03 * p) - off - (1 - rad) * soft; b = (d / 2 + bulge) * (1 - taper * u) * (1 - p * .93) - off - (1 - rad) * soft
            q = sect(max(a, .01), max(b, .012), n, TH); z = u * h - sag * math.cos(q[0, 0]) * 0 + (.0 if u else 0); zz = np.full(len(TH), z); zz -= sag * u ** 3 * (1 - (q[:, 0] / (w / 2)) ** 2); return np.c_[q, zz]
        O = np.stack([ring(u, 0) for u in v]); I = np.stack([ring(u, wall) for u in np.linspace(.03, 1, rows)]); s.O, s.h, s.w, s.d = O, h, w, d
        nrm = np.cross(np.roll(O, -1, 1) - np.roll(O, 1, 1), np.gradient(O, axis=0)); face = (nrm @ np.array(cd)).mean(0) > 0 # columns whose outside faces us
        e = np.where(face & ~np.roll(face, 1))[0][0]; cols = np.roll(np.arange(len(TH)), -e); m = int(face.sum()); s.cols_near = np.r_[cols[:m + 1]] ; fa = np.r_[cols[m:], cols[:1]]
        for (A, mat, nm) in ((O, s.hide, "out"), (I, s.line, "in")): s.near.append(grid(s.S, nm + "N", A[:, s.cols_near], mat)); s.far.append(grid(s.S, nm + "F", A[:, fa], mat))
        fl = I[0]; c = fl.mean(0); s.far.append(mesh(s.S, "floor", np.r_[fl, [c]], [[i, (i + 1) % len(fl), len(fl), len(fl)] for i in range(len(fl))], s.line)); bt = O[1]; s.far.append(mesh(s.S, "base", np.r_[bt, [bt.mean(0)]], [[i, (i + 1) % len(bt), len(bt), len(bt)] for i in range(len(bt))], s.hide))
        rim = (O[-1] + I[-1]) / 2; s.rim = rim; s.near.append(tube(s.S, "rimN", rim[s.cols_near], wall * .72, s.edge)); s.far.append(tube(s.S, "rimF", rim[fa], wall * .72, s.edge)); s.fa = fa
        for x, sd in ((1, -1), (-1, -1)):
            k = [r[np.argmax((r[:, 0] * x) * .8 - r[:, 1] * .6)] for r in O]; k = np.array(k); s.near.append(tube(s.S, "welt", k, .016, s.edge, n=8))
        return O
    def seam(s, line, lift=.004, **k): # stitches on the near outside, along body points
        return stitches(s.S, "st", line, s.thr, **k)
    def column(s, x, side=-1, lift=.0, lo=.0, hi=1.): # points going up the front at a given x
        out = []
        for r in s.O:
            f = r[r[:, 1] * side > 0]; f = f[np.argsort(f[:, 0])]; out.append([x, np.interp(x, f[:, 0], f[:, 1]) + side * lift, np.interp(x, f[:, 0], f[:, 2])])
        out = np.array(out); m = len(out); return out[int(lo * m):int(hi * m)]
    def row(s, u, side=-1, lift=.0, x0=-1, x1=1, n=120):
        g = u * (len(s.O) - 1); i = min(int(g), len(s.O) - 2); r = s.O[i] + (s.O[i + 1] - s.O[i]) * (g - i); f = r[r[:, 1] * side > 0]; f = f[np.argsort(f[:, 0])]; x = np.linspace(x0, x1, n); return np.c_[x, np.interp(x, f[:, 0], f[:, 1]) + side * lift, np.interp(x, f[:, 0], f[:, 2])]
    def flap(s, w, over, drop, round_=.3, thick=.05, y0=None, z0=None, back=.25): # a sheet hinged on the back rim; bends without stretching
        L = back + over + drop; n = 90; S_ = np.linspace(0, L, n); ds = S_[1]; t = s.t
        def ang(q): # direction of travel in the y-z plane: 90 up, 180 forward (-y), 270 down
            k = .22; shut = 90 + 90 * ease(np.clip((q - back + k / 2) / k, 0, 1)) + 90 * ease(np.clip((q - back - over + k / 2) / k, 0, 1)); opn = 90 - 62 * ease(np.clip((q - back) / (L * .5), 0, 1)) - 70 * ease(np.clip((q - L * .45) / (L * .55), 0, 1)); return np.radians(shut + (opn - shut) * t)
        a = ang(S_); y = y0 + np.r_[0, np.cumsum(np.cos(a[:-1]) * ds)]; z = z0 - back + np.r_[0, np.cumsum(np.sin(a[:-1]) * ds)]; ny, nz = np.sin(a), -np.cos(a) # outside of the sheet
        half = np.full(n, w / 2); e = np.clip((S_ - (L - round_)) / round_, 0, 1); half = w / 2 - round_ * (1 - np.sqrt(np.clip(1 - e ** 2, 0, 1))); X = np.linspace(-1, 1, 60); Y = lambda o: np.stack([half[:, None] * X[None], np.broadcast_to((y + ny * o)[:, None], (n, 60)), np.broadcast_to((z + nz * o)[:, None], (n, 60))], -1)
        up, dn = Y(thick), Y(.0); dn[..., 0] *= .996; s.lid += [grid(s.S, "flapU", up, s.hide), grid(s.S, "flapD", dn, s.line)]
        mid = Y(thick / 2); i0 = int(n * back / L); E = np.r_[mid[:, 0], mid[-1, 1:-1], mid[::-1, -1]]; s.lid.append(tube(s.S, "flapE", E, thick * .62, s.edge)); ins = Y(thick + .004); q = .955; k2 = int(n * (1 - .075 / L * 1.2)); W = np.r_[ins[i0:k2, 0] * [q, 1, 1], ins[k2, 1:-1] * [q, 1, 1], ins[i0:k2, -1][::-1] * [q, 1, 1]]; s.lid.append(stitches(s.S, "flapS", W, s.thr)); s.sheet = (S_, y, z, ny, nz, thick, L, back, over); return s.sheet
    def lock(s, size=.2): # a turning bar on the flap's end
        S_, y, z, ny, nz, th, L, back, over = s.sheet; i = int(len(S_) * (L - size * 1.5) / L); o = np.array([0, y[i], z[i]]); nn = np.array([0, ny[i], nz[i]]); tt = np.array([0, -nz[i], ny[i]]); M = Matrix(((1, 0, 0, o[0]), (0, tt[1], nn[1], o[1] + nn[1] * th), (0, tt[2], nn[2], o[2] + nn[2] * th), (0, 0, 0, 1)))
        for sh, (a, b, c), z_ in (("plate", (size * 1.15, size * .8, .03), .012), ("bar", (size * .8, size * .22, .1), .06)):
            bpy.ops.mesh.primitive_cube_add(size=1); ob = bpy.context.object; ob.scale = (a, b, c); bpy.ops.object.transform_apply(scale=True); mo = ob.modifiers.new("b", "BEVEL"); mo.width = min(a, b, c) * .42; mo.segments = 5; ob.data.materials.append(s.gold); [setattr(p, "use_smooth", True) for p in ob.data.polygons]; ob.matrix_world = M @ Matrix.Translation((0, 0, z_)); s.lid.append(ob)
    def ring(s, at, r=.11, th=.02, axis="Y", bucket=None):
        bpy.ops.mesh.primitive_torus_add(major_radius=r, minor_radius=th, major_segments=48, minor_segments=14, location=at, rotation=(math.pi / 2, 0, 0) if axis == "Y" else (0, math.pi / 2, 0)); o = bpy.context.object; o.data.materials.append(s.gold); [setattr(p, "use_smooth", True) for p in o.data.polygons]; (s.far if bucket is None else bucket).append(o)
    def side(s): # crossbody: flap, turning bar, long strap
        w, h, d = 2.5, 1.75, .85; s.body(w, h, d, n=6, taper=.03, puff=.05); s.flap(w * .965, d - .0, 1.02, .42, y0=d / 2 * .97 + .01, z0=h - .02); s.lock(.24)
        for u in (.07,): s.near.append(s.seam(s.row(u, -1, .006, -w * .44, w * .44)))
        for x in (-1, 1): s.ring((x * (w / 2 * .97 + .06), 0, h - .12), .1, .018, "X", s.near if x > 0 else s.far)
        q = np.linspace(0, math.pi, 90); C = np.c_[np.cos(q) * (w / 2 + .05) * (1 - .16 * np.sin(q) ** 2), .75 * np.sin(q), h - .05 + 1.9 * np.sin(q) ** .62]; s.far.append(tube(s.S, "strap", C, .05, s.edge, flat=.3, n=14))
    def tote(s): # market tote: two handles, the mouth opens
        w, h, d = 3.7, 3.1, 1.35; s.body(w, h, d, n=4.2, taper=-.02, puff=.03, pinch=1 - s.t, sag=.10)
        s.near.append(s.seam(s.row(.965, -1, .008, -w * .46, w * .46))); s.near.append(s.seam(s.row(.06, -1, .006, -w * .42, w * .42)))
        for sd, bk in ((-1, s.near), (1, s.far)):
            lean = (.10 + .30 * s.t) * sd; x0 = .62; L = [s.column(x, sd, .03, .62, .995) for x in (-x0, x0)]; q = np.linspace(0, math.pi, 60); top = L[0][-1]; arc = np.c_[-np.cos(q) * x0, top[1] + lean * np.sin(q), top[2] + 1.15 * np.sin(q) ** .75]; C = np.r_[L[0], arc[1:-1], L[1][::-1]]; bk.append(tube(s.S, "handle", C, .095, s.edge, flat=.34, n=18))
            for x in (-x0, x0):
                c = s.column(x, sd, .07, .6, .76); bk.append(tube(s.S, "tab", c, .13, s.hide, flat=.2, n=16)); 
                if sd < 0:
                    for k in (-.07, .07): cc = s.column(x + k, sd, .1, .62, .74); bk.append(stitches(s.S, "ts", cc, s.thr))
    def pack(s): # backpack: soft body, flap, front pocket, grab loop
        w, h, d = 2.85, 3.9, 1.3; s.body(w, h, d, n=3.1, taper=.13, puff=.12, soft=.42); s.flap(w * .87, d - .02, 1.3, .9, y0=d / 2 * .87 + .02, z0=h - .02, thick=.055); s.lock(.27)
        P = []
        for u in np.linspace(0, 1, 34):
            e = min(1, min(u, 1 - u) / .09); g = math.sqrt(1 - (1 - e) ** 2); r = s.row(.07 + .38 * u, -1, .0, -1.0 * (.93 + .07 * g), 1.0 * (.93 + .07 * g), 70); k = np.clip((1 - np.abs(np.linspace(-1, 1, 70))) / .09, 0, 1); k = np.sqrt(1 - (1 - k) ** 2); r[:, 1] -= .30 * g * k + .004; P.append(r)
        P = np.array(P); s.near.append(grid(s.S, "pocket", P, s.hide)); s.near.append(tube(s.S, "pz", s.row(.415, -1, .285, -.93, .93), .03, s.edge)); s.near.append(stitches(s.S, "ps", s.row(.395, -1, .312, -.9, .9), s.thr))
        q = np.linspace(0, math.pi, 50); s.far.append(tube(s.S, "loop", np.c_[-np.cos(q) * .34, np.full(50, d / 2 + .07), h - .1 + .55 * np.sin(q) ** .7], .07, s.edge, flat=.35, n=16))
        for x in (-1, 1): q = np.linspace(0, 1, 60); s.far.append(tube(s.S, "shoulder", np.c_[x * (.45 + .95 * np.sin(q * math.pi) ** .8), d / 2 + .1 + .25 * np.sin(q * math.pi), h - .2 - q * (h - .5)], .12, s.edge, flat=.3, n=18))
    def mini(s): # evening box: stiff, lid, short handle
        w, h, d = 1.95, 1.25, .8; s.body(w, h, d, n=9, taper=.0, puff=.012, soft=.1, wall=.04); s.flap(w * .99, d + .04, .5, .16, y0=d / 2 + .005, z0=h - .01, back=.1, thick=.055); s.lock(.2)
        q = np.linspace(0, math.pi, 60)
        for x in (-1, 1): s.ring((x * (w / 2 + .05), 0, h - .14), .085, .016, "X", s.near if x > 0 else s.far)
        C = np.c_[-np.cos(q) * (w / 2 + .05), .10 * np.sin(q), h - .07 + .95 * np.sin(q) ** .8]; C[:, 1] += .3 * np.sin(q); s.far.append(tube(s.S, "handle", C, .05, s.edge, n=14))
LINING = dict(side=(.40, .075, .035), tote=(.62, .46, .20), pack=(.09, .17, .22), mini=(.22, .028, .045))
def all_objs(b): return b.near + b.far + b.lid
