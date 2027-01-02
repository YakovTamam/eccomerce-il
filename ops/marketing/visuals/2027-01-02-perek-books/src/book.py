# "Perek": five books of our own, and the paper worlds that stand up from their pages. 1 unit = 1 cm.
# A book lies on z = 0 with its spine on x = 0 and its front cover up, and opens to the right, as Hebrew books do.
from kit import *
import shapely.geometry as sg, shapely.ops as so, shapely.affinity as sa
W_, D_, HT, CV = 15.0, 21.0, 1.35, .24; HZ = CV + HT          # half of the pages, one cover, the hinge
ease = lambda t: t * t * (3 - 2 * t); cl = lambda t: max(0., min(1., t)); mix = lambda a, b, t: a + (b - a) * t
def back(t): t = cl(t); return 1 + 2.1 * (t - 1) ** 3 + 1.1 * (t - 1) ** 2      # a little too far, and then it settles
# --- materials
def paper(n, c, rough=.86, glow=0):
    m, b = principled(n, **{"Base Color": (*c, 1), "Roughness": rough, "Sheen Weight": .12}); N, L, b = nodes(m); v = coords(N, L); z = noise(N, L, v, 1.1, 8, .6); L(ramp(N, L, z, [(.3, tuple(q * .84 for q in c)), (.66, c)]), b.inputs["Base Color"]); bump(N, L, noise(N, L, v, 16, 6), b, .22, .02)
    if glow: b.inputs["Emission Color"].default_value = (*c, 1); b.inputs["Emission Strength"].default_value = glow
def light(n, c, e): principled(n, **{"Base Color": (*c, 1), "Roughness": .6, "Emission Color": (*c, 1), "Emission Strength": e})
def cloth(n, c): m, b = principled(n, **{"Base Color": (*c, 1), "Roughness": .82, "Sheen Weight": .10}); N, L, b = nodes(m); v = coords(N, L, (1, 1, 1)); z = noise(N, L, coords(N, L, (9, 1.2, 9)), 3, 3); q = noise(N, L, coords(N, L, (1.2, 9, 9)), 3, 3); a = N("ShaderNodeMath"); a.operation = "ADD"; L(z, a.inputs[0]); L(q, a.inputs[1]); L(ramp(N, L, noise(N, L, v, .8, 6), [(.3, tuple(x * .78 for x in c)), (.7, c)]), b.inputs["Base Color"]); bump(N, L, a.outputs[0], b, .5, .03)
BOOKS = dict(light=(.022, .105, .165), forest=(.030, .115, .062), rain=(.60, .315, .050), train=(.30, .028, .032), moon=(.055, .050, .165))
def mats():
    for k, c in BOOKS.items(): cloth("c_" + k, c)
    m, b = principled("leaves", **{"Roughness": .9}); N, L, b = nodes(m); z = noise(N, L, coords(N, L, (.05, .05, 13)), 2.2, 3); L(ramp(N, L, z, [(.34, (.47, .37, .24)), (.52, (.80, .70, .53))]), b.inputs["Base Color"]); bump(N, L, z, b, .6, .05)
    paper("page", (.82, .74, .59)); principled("foil", **{"Base Color": (.93, .66, .28, 1), "Metallic": 1., "Roughness": .38, "Emission Color": (1, .58, .20, 1), "Emission Strength": .10}); principled("ink", **{"Base Color": (.022, .018, .020, 1), "Roughness": .7}); cloth("band", (.55, .06, .04))
    for n, c in dict(white=(.84, .80, .72), cream=(.80, .66, .45), red=(.62, .070, .038), rust=(.50, .155, .055), must=(.78, .43, .065), blush=(.76, .42, .33), sky=(.30, .46, .56), sea0=(.018, .085, .145), sea1=(.028, .145, .205), sea2=(.055, .235, .285), sea3=(.13, .36, .385), rock=(.20, .135, .085), rock2=(.29, .205, .125), grass=(.15, .235, .075), g0=(.24, .345, .27), g1=(.135, .25, .165), g2=(.060, .165, .095), g3=(.028, .095, .052), bark=(.155, .075, .035), ochre=(.62, .275, .075), v0=(.235, .225, .40), v1=(.135, .135, .29), v2=(.072, .078, .185), n0=(.020, .026, .085), cob=(.115, .135, .175), teal=(.040, .195, .20), night=(.022, .040, .080), grey=(.36, .40, .45), stone=(.50, .40, .29), stone2=(.38, .29, .20)).items(): paper(n, c)
    light("lit", (1, .60, .20), 5.5); light("lamp", (1, .72, .34), 16); light("moon", (1, .82, .52), .72); light("moon2", (1, .68, .36), .42); light("fire", (1, .78, .28), 14); light("star", (1, .78, .40), 2.2); principled("rain", **{"Base Color": (.75, .86, .95, 1), "Roughness": .2, "Emission Color": (.7, .84, 1, 1), "Emission Strength": .55}); principled("rope", **{"Base Color": (.55, .40, .22, 1), "Roughness": .9})
    m, b = principled("beam", **{"Base Color": (0, 0, 0, 1)}); t = m.node_tree; N, L = t.nodes.new, t.links.new; e = N("ShaderNodeEmission"); e.inputs[0].default_value = (1, .74, .36, 1); tr = N("ShaderNodeBsdfTransparent"); mx = N("ShaderNodeMixShader"); co = N("ShaderNodeTexCoord"); sp = N("ShaderNodeSeparateXYZ"); mr = N("ShaderNodeMapRange"); mr.inputs["From Min"].default_value = .8; mr.inputs["From Max"].default_value = 12; mr.inputs["To Min"].default_value = .42; mr.inputs["To Max"].default_value = 0; e.inputs[1].default_value = 1.15; L(co.outputs["Object"], sp.inputs[0]); L(sp.outputs["X"], mr.inputs[0]); L(mr.outputs[0], mx.inputs[0]); L(tr.outputs[0], mx.inputs[1]); L(e.outputs[0], mx.inputs[2]); L(mx.outputs[0], [n for n in t.nodes if n.type == "OUTPUT_MATERIAL"][0].inputs[0])
# --- cut paper: any flat shape, with its thickness
C_ = lambda x, y, r, ry=None: sa.scale(sg.Point(x, y).buffer(r, 24), 1, (ry or r) / r, origin=(x, y)); B_ = lambda x0, y0, x1, y1: sg.box(min(x0, x1), min(y0, y1), max(x0, x1), max(y0, y1)); P_ = lambda *p: sg.Polygon(p).buffer(0); K_ = lambda r, *p: sg.LineString(p).buffer(r, 8); U_ = lambda *s: so.unary_union([q for q in s])
def cut(s, m, mt, t=.07):
    gs = [g for g in (s.geoms if hasattr(s, "geoms") else [s]) if g.geom_type == "Polygon" and g.area > .002]; cu = bpy.data.curves.new("cut", "CURVE"); cu.dimensions = "2D"; cu.fill_mode = "BOTH"; cu.extrude = t / 2
    for g in gs:
        for r in [g.exterior, *g.interiors]:
            p = np.array(r.coords)[:-1]; q = cu.splines.new("POLY"); q.points.add(len(p) - 1); q.use_cyclic_u = True; q.points.foreach_set("co", np.column_stack([p, np.zeros(len(p)), np.ones(len(p))]).ravel())
    cu.materials.append(M[m]); o = link(bpy.data.objects.new("cut", cu)); o.matrix_world = mt; return o
FONT = {}
def text(s, size, m, mt, w=900, t=.03):
    cu = bpy.data.curves.new("t", "FONT"); cu.body = "\n".join(l[::-1] for l in s.split("\n")); FONT.setdefault(w, bpy.data.fonts.load(os.path.abspath(f"he{w}.ttf"))); cu.font = FONT[w]; cu.size = size; cu.space_line = .86; cu.align_x = "CENTER"; cu.align_y = "CENTER"; cu.extrude = t; cu.materials.append(M[m]); o = link(bpy.data.objects.new("t", cu)); o.matrix_world = mt; return o
# --- drawings that are used again and again
def wave(z, amp, n, ph=0, x0=-14, x1=14, bot=0): x = np.linspace(x0, x1, 241); u = ((x - x0) / (x1 - x0) * n + ph) % 1; y = z + amp * np.abs(np.sin(u * pi)) ** .8 * (1 + .18 * np.sin(x * .9 + ph * 2)); return sg.Polygon([*zip(x, y), (x1, bot), (x0, bot)]).buffer(0)
def crest(s, w=.28): x0, y0, x1, y1 = s.bounds; return s.difference(sa.translate(s, 0, -w)).intersection(B_(x0, .6, x1, 99))
def pine(x, h, w, z=0, n=4):
    t = [B_(x - .16 * w / 2, z, x + .16 * w / 2, z + h * .3)]
    for i in range(n): b = z + h * (.14 + .2 * i); k = 1 - i * .2; t.append(P_((x - w / 2 * k, b), (x - w * .17 * k, b + h * .07), (x, b + h * (.34 if i < n - 1 else .26)), (x + w * .17 * k, b + h * .07), (x + w / 2 * k, b), (x, b + h * .045)))
    return U_(*t)
def hill(pts, bot=0): x = np.linspace(pts[0][0], pts[-1][0], 200); from scipy.interpolate import PchipInterpolator as I; y = I(*zip(*pts))(x); return sg.Polygon([*zip(x, y), (x[-1], bot), (x[0], bot)]).buffer(0)
def cloud(x, y, s=1.): return U_(C_(x - 2.1 * s, y, .9 * s), C_(x - .8 * s, y + .65 * s, 1.35 * s), C_(x + .9 * s, y + .35 * s, 1.15 * s), C_(x + 2.2 * s, y - .05 * s, .8 * s), B_(x - 2.1 * s, y - .9 * s, x + 2.2 * s, y)).intersection(B_(x - 9, y - .85 * s, x + 9, y + 9))
def starp(x, y, r, k=.42, n=5, a=0): return sg.Polygon([(x + q * sin(i * pi / n + a), y + q * cos(i * pi / n + a)) for i in range(2 * n) for q in ((r if i % 2 == 0 else r * k),)])
def house(x, w, h, roof, z=0): return P_((x - w / 2, z), (x + w / 2, z), (x + w / 2, z + h), (x, z + h + roof), (x - w / 2, z + h))
def deer(x, z, s=1., up=1.):
    b = U_(C_(0, 4.1, 1.75, 1.15), C_(1.3, 4.35, 1.05, 1.05), C_(-1.45, 4.25, .95, .95), *[K_(r, (a, 3.7), (b_, 2.0), (c, .05)) for a, b_, c, r in ((1.55, 1.75, 1.6, .20), (1.05, .85, 1.05, .18), (-1.5, -1.95, -1.55, .20), (-1.05, -1.15, -.85, .18))], P_((.9, 4.6), (2.0, 7.0), (2.75, 6.7), (2.25, 4.1)), P_((-2.3, 4.7), (-2.75, 4.1), (-2.2, 3.9)))
    hd = U_(C_(2.55, 7.0, .58, .48), P_((2.3, 7.35), (3.9, 6.75), (3.85, 6.4), (2.6, 6.5)), C_(3.8, 6.6, .22), P_((2.1, 7.2), (1.3, 7.65), (1.55, 7.1)), *[K_(.105, *p) for p in (((2.35, 7.3), (2.0, 8.3), (2.3, 9.4), (3.0, 10.1)), ((2.05, 8.3), (1.35, 9.0), (1.3, 9.7)), ((2.25, 9.2), (1.7, 9.9), (1.75, 10.5)), ((2.6, 7.35), (2.85, 8.2), (3.5, 8.9), (3.6, 9.7)), ((2.9, 8.3), (3.7, 8.35), (4.2, 8.9)))])
    hd = sa.rotate(hd, (up - 1) * 16, origin=(2.1, 6.6)); return sa.affine_transform(U_(b, hd), [s, 0, 0, s, x, z])
def raindrop(x, y, r): return U_(C_(x, y, r), P_((x - r * .92, y + r * .4), (x + r * .92, y + r * .4), (x, y + r * 2.4)))
# --- the sign on the cover, in gold
def sign(k):
    if k == "light": t = U_(P_((-1.1, -4), (1.1, -4), (.72, 1.2), (-.72, 1.2)), B_(-1.05, 1.3, 1.05, 1.6), B_(-.55, 1.7, .55, 2.7), P_((-.8, 2.8), (.8, 2.8), (0, 3.7))).difference(U_(B_(-2, -2.9, 2, -2.1), B_(-2, -1.1, 2, -.3))); return U_(t, *[P_((q * .9, 2.1), (q * .9, 2.3), (q * 4.9, 3.5 + d), (q * 4.9, 2.5 + d)) for q in (-1, 1) for d in (0, -1.9)], crest(wave(-4.6, .7, 7, 0, -5.2, 5.2, -9), .2), crest(wave(-5.5, .7, 7, .5, -5.2, 5.2, -9), .2))
    if k == "forest": return U_(pine(-3.9, 7.5, 2.9, -5.2), pine(3.9, 7.5, 2.9, -5.2), sa.scale(deer(-.25, -5.2, .72), 1, 1), C_(0, 3.0, 1.0).difference(C_(.42, 3.2, .86)), B_(-5.2, -5.5, 5.2, -5.3), *[C_(x, y, .11) for x, y in ((-1.9, 1.5), (1.9, 1.7), (-2.3, 3.6), (2.3, 3.9))])
    if k == "rain": u = C_(0, .4, 3.6).intersection(B_(-4, .4, 4, 5)).difference(U_(*[C_(x, .25, .68, .5) for x in (-2.7, -.9, .9, 2.7)])); return U_(u.difference(U_(K_(.05, (0, 4), (-1.7, .5)), K_(.05, (0, 4), (1.7, .5)))), B_(-.1, -3.9, .1, 4.5), K_(.13, *[(.55 + .55 * cos(a), -3.9 + .6 * sin(a)) for a in np.linspace(pi, 2 * pi, 14)]), *[raindrop(x, y, .26) for x, y in ((-3.2, -1.2), (-1.8, -2.9), (2.1, -1.1), (3.4, -2.6), (-4.2, 2.6), (4.2, 2.9), (-3.4, -4.3), (2.9, -4.7), (-2.6, 5), (2.7, 5.1))])
    if k == "train": v = B_(-5.2, -4.6, 5.2, -.6).difference(U_(*[U_(C_(x, -2.3, .78), B_(x - .78, -5, x + .78, -2.3)) for x in (-4.1, -2.05, 0, 2.05, 4.1)])); loco = U_(B_(-3.9, .2, -1.4, 1.5), B_(-1.5, .2, -.1, 2.5), B_(-3.5, 1.5, -3.1, 2.3), C_(-2.3, 1.5, .35)).difference(B_(-1.15, 1.35, -.45, 2.05)); return U_(v, loco, B_(.15, .2, 2.5, 2.1).difference(U_(B_(.5, 1, 1.15, 1.7), B_(1.5, 1, 2.15, 1.7))), B_(2.75, .2, 5.1, 2.1).difference(U_(B_(3.1, 1, 3.75, 1.7), B_(4.1, 1, 4.75, 1.7))), *[C_(x, .05, .33) for x in (-3.4, -2.4, -.8, .7, 1.9, 3.3, 4.5)], C_(-2.9, 3.0, .42), C_(-2.0, 3.6, .6), C_(-.7, 4.1, .8), B_(-5.2, -.5, 5.2, -.35))
    g = U_(C_(0, 1.5, 2.9), P_((-2.3, -.3), (2.3, -.3), (.75, -2.5), (-.75, -2.5))).difference(U_(*[K_(.07, *[(q * w * sin(t), 1.5 + 2.95 * cos(t)) for t in np.linspace(0, 2.2, 20)] + [(q * w * .22, -2.6)]) for w in (1.05, 2.15) for q in (-1, 1)])); return U_(g, K_(.05, (-.6, -2.5), (-.5, -3.7)), K_(.05, (.6, -2.5), (.5, -3.7)), B_(-.62, -4.6, .62, -3.7), C_(4.1, 3.7, 1.2).difference(C_(4.65, 4.0, 1.05)), *[starp(x, y, r) for x, y, r in ((-4.2, 3.9, .42), (-3.6, -2.2, .34), (3.5, -2.9, .42), (4.5, .5, .28), (-4.6, .7, .24))])
TITLE = dict(light="המגדלור\nהאחרון", forest="היער\nששומר סוד", rain="שלוש דקות\nשל גשם", train="הרכבת\nשל חצות", moon="מכתב\nלירח")
# --- the book. p = how far it is open (0..1)
def half(k, side, mt, o, ground, full=False):      # side -1: the left half, which never moves. 1: the right half, lying open
    rbox(W_ + .45, D_ + .8, CV, "c_" + k, mt @ Tr(side * (W_ + .45) / 2, 0, 0), .07, 3); n = 60; x = np.concatenate([np.linspace(0, 2.4, 30), np.linspace(2.6, W_, 30)]); ht = .5 if full else HT; prof = ht * (1 - o * .86 * np.exp(-x / .75)) + o * .16 * np.sin(np.clip(x / 7, 0, 1) * pi)
    if not (full and side > 0):
        R_ = []
        for y in (-D_ / 2, D_ / 2): R_.append(np.array([*[(side * a, y, CV + h) for a, h in zip(x, prof)], (side * W_, y, CV), (0, y, CV)]))
        if side > 0: R_ = R_[::-1]
        loft("leaves", R_, "leaves", caps=True, smooth=30, mat=mt)
    for g, mar, dz in ((("page", .05, .012),) + (((ground, .55, .024),) if ground else ())):
        y = D_ / 2 - mar; q = [(side * a, CV + h + dz) for a, h in zip(x, prof) if a <= W_ - mar] if not (full and side > 0) else [(a, CV + dz) for a in np.linspace(0, W_ - mar, 4)]; V = [(a, s * y, z) for a, z in q for s in (-1, 1)]; mesh("sheet", V, [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(len(q) - 1)], g, smooth=60, mat=mt)
def hinge(p): return Tr(0, 0, HZ) @ R(-(1 - p) * pi, "Y") @ Tr(0, 0, -HZ)
def cover(k, mt):       # mt: the closed book, flat. The cover is on top
    f = mt @ hinge(0).inverted(); top = Tr(-(W_ + .45) / 2, 0, 2 * HZ + .012); return top
def book(k, mt, p=0., ground=None, art=True, full=False):
    o = ease(cl((p - .25) / .75)); half(k, -1, mt, o, ground, full); H_ = mt @ hinge(p); half(k, 1, H_, o, ground, full)
    w = 2 * HZ; rbox(w, D_ + .8, CV * .9, "c_" + k, mt @ Tr(.16 * (1 - p), 0, .06 - .05 * p) @ R(-(1 - p) * pi / 2, "Y") @ Tr(w / 2 - .05, 0, 0), .07, 3)
    if art:
        q = H_ @ hinge(0).inverted() @ Tr(-(W_ + .45) / 2, 0, 2 * HZ + .012); cut(sa.scale(sign(k), 1.06, 1.06, origin=(0, 0)), "foil", q @ Tr(0, -3.1, 0), .03); text(TITLE[k], 3.25 if k != "rain" else 2.95, "foil", q @ Tr(0, 6.5, 0), 900, .016)
        r = B_(-6.9, -9.9, 6.9, 9.9); cut(r.difference(r.buffer(-.10)), "foil", q, .02); cut(r.buffer(-.28).difference(r.buffer(-.33)), "foil", q, .02)
# --- the worlds. u(i): how far layer i stands (0..1), a: the phase of what goes on (0..1)
GROUND = dict(light="sea1", forest="g3", rain="cob", train="v2", moon="n0")
def world(k, mt, u, a):
    Z = HZ + .03
    def L(i, y, s, m, dx=0, dz=0, t=.07):
        q = u(i)
        if q <= .01: return
        cut(s, m, mt @ Tr(dx, y, Z + dz) @ R(pi / 2 * min(q, 1.12), "X") @ S3(1, mix(.55, 1, min(1, q)), 1), t)
    G = lambda i: mt @ Tr(0, 0, Z) @ S3(1, 1, max(.02, u(i)))
    w = lambda f=1, p=0: sin(2 * pi * (a * f + p))
    def glow(x, y, z, e, r=.5, c=(1, .62, .26)):
        if u(5) < .5: return
        l = bpy.data.lights.new("g", "POINT"); l.energy = e * cl(u(5) * 2 - 1); l.shadow_soft_size = r; l.color = c; o = link(bpy.data.objects.new("g", l)); o.matrix_world = mt @ Tr(x, y, Z + z); o.visible_camera = False
    if k == "light":
        for i, y, c, x, z, s in ((0, 8.8, "sky", -8, 11.6, 1.25), (0, 8.4, "white", -3.2, 9.2, 1.0), (1, 7.6, "blush", 11, 8.0, .85)): L(i, y, U_(cloud(x, z, s), B_(x - .13, 0, x + .13, z)), c, w(1, x) * .25)
        for i, (y, c, z, n) in enumerate(((7, "sea0", 3.1, 6), (4.6, "sea1", 2.4, 7), (-1.6, "sea2", 1.9, 6), (-5.4, "sea1", 1.35, 7), (-8.6, "sea3", .75, 8))): s = wave(z, .95 - i * .08, n, i * .37); d = w(1, i * .23) * .42; L(i + 1, y, s, c, d); L(i + 1, y - .12, crest(s, .2 if i else .16), "white", d)
        g = G(3); X, Y = 5.2, 2.7; rg = np.random.default_rng(3)
        for i in range(7): r = 5.4 - i * .62; ag = np.linspace(0, 2 * pi, 40, endpoint=False); rr = r * (1 + .07 * np.sin(ag * 3 + i * .5) + .05 * np.sin(ag * 7 + i)); cut(sg.Polygon(list(zip(rr * np.cos(ag), rr * .62 * np.sin(ag)))), ("rock", "rock2")[i % 2] if i < 5 else "grass", g @ Tr(X, Y, .2 + i * .52), .40)
        b = 3.75; seg = 6; h = 1.62; rad = lambda t: mix(1.75, 1.12, t)
        for i in range(seg): lathe("tw", [(0, 0), (rad(i / seg), 0), (rad((i + 1) / seg), h), (0, h)], "red" if i % 2 else "white", n=20, mat=g @ Tr(X, Y, b + i * h), smooth=12)
        t = b + seg * h; disc(1.72, .24, "night", g @ Tr(X, Y, t), .05); lathe("lan", [(0, 0), (.80, 0), (.80, 1.35), (0, 1.35)], "lamp", n=16, mat=g @ Tr(X, Y, t + .24)); [rbox(.10, .10, 1.4, "night", g @ Tr(X + .86 * cos(q), Y + .86 * sin(q), t + .24), .01, 1) for q in np.arange(8) * pi / 4]; lathe("roof", [(1.3, 0), (.15, 1.25), (0, 1.3)], "red", n=20, mat=g @ Tr(X, Y, t + 1.6), smooth=12); eb(.17, "foil", g @ Tr(X, Y, t + 2.95), n=16); [rbox(.06, .06, .62, "night", g @ Tr(X + 1.62 * cos(q), Y + 1.62 * sin(q), t + .24), .01, 1) for q in np.arange(14) * pi / 7]; tube("rail", [(1.62 * cos(q), 1.62 * sin(q), 0) for q in np.linspace(0, 2 * pi, 40, endpoint=False)], .05, "night", n=6, loop=True, mat=g @ Tr(X, Y, t + .86))
        for zz in (b + 1.9, b + 5.1): rbox(.5, .1, .8, "lit", g @ Tr(X, Y - 1.52 + (zz - b) * .065, zz), .03, 1)
        rbox(2.3, 1.7, 1.3, "cream", g @ Tr(X - 2.9, Y - .5, 3.0), .03, 1); mesh("rf", [(-1.35, -1.05, 0), (1.35, -1.05, 0), (1.35, 1.05, 0), (-1.35, 1.05, 0), (-1.35, 0, 1.05), (1.35, 0, 1.05)], [(0, 1, 5, 4), (2, 3, 4, 5), (1, 2, 5), (3, 0, 4)], "rust", mat=g @ Tr(X - 2.9, Y - .5, 4.3)); rbox(.5, .08, .55, "lit", g @ Tr(X - 2.45, Y - 1.37, 3.35), .02, 1); rbox(.42, .08, .8, "teal", g @ Tr(X - 3.4, Y - 1.37, 3.0), .02, 1)
        if u(6) > .9:
            for q in (0, pi): an = a * pi + .35 + q; lathe("beam", [(.35, .6), (2.3, 13)], "beam", n=40, mat=mt @ Tr(X, Y, Z + t + .9) @ R(an, "Z") @ R(pi / 2, "Y") @ R(pi / 2, "Z")) if False else beam(mt @ Tr(X, Y, Z + t + .9) @ R(an, "Z"))
        glow(X, Y - .2, t + 3.4, 320, .5); glow(X - 2.4, Y - 2.6, 4, 25, .2)
        bt = mt @ Tr(-6.6 + w(1, .1) * .35, -3.6, Z + 2.35 + w(1, .3) * .22) @ R(w(1, .55) * .10, "Y") @ S3(1, 1, max(.03, u(5))); P = [(-2.3, 0, 1.05), (2.3, 0, 1.05), (1.15, 0, 0), (-1.15, 0, 0), (0, -.75, 1.0), (0, .75, 1.0), (0, -.35, 0), (0, .35, 0), (0, 0, 2.5), (-.95, 0, .8), (.95, 0, .8)]; mesh("boat", P, [(0, 4, 6, 3), (4, 1, 2, 6), (0, 3, 7, 5), (5, 7, 2, 1), (9, 10, 8)], "white", mat=bt); cut(P_((0, 2.4), (1.0, 2.15), (0, 1.9)), "red", bt @ R(pi / 2, "X"), .05)
    if k == "forest":
        L(0, 9.5, U_(C_(3.6, 11.4, 3.5), B_(3.3, 0, 3.9, 9)), "moon2"); L(0, 9.3, C_(3.6, 11.4, 3.15).difference(U_(*[C_(3.6 + x, 11.4 + y, q) for x, y, q in ((-1.2, 1.1, .6), (1.1, -.5, .8), (-.8, -1.4, .45), (1.5, 1.4, .35))])), "moon"); r = np.random.default_rng(8); glow(3.6, 7.5, 11.5, 60, 2.5, (1, .84, .56))
        for i, (y, c, hh, gap, n, gz) in enumerate(((8, "g0", 12.5, 0, 9, 3.4), (5.4, "g1", 12, 2.2, 9, 2.6), (2.4, "g2", 12.2, 5.2, 8, 1.9), (-5.4, "g3", 9.2, 9.4, 6, 1.0))):
            T_ = [hill([(-14, gz), (-6, gz * .7), (0, gz * .5), (7, gz * .8), (14, gz * 1.1)])]
            for x in np.linspace(-13, 13, n): 
                x += r.uniform(-.6, .6)
                if abs(x + .5) >= gap: T_.append(pine(x, hh * r.uniform(.72, 1.05), r.uniform(3.0, 4.2), gz * .4))
            L(i + 1, y, U_(*T_).intersection(B_(-14.2, 0, 14.2, 20)), c)
        L(3, 4.0, U_(*[U_(K_(.34, (x, 0), (x + .2, 8), (x - .1, 15 - abs(x) * .2)), *[K_(.12, (x, 7 + q * 2), (x + d * 1.9, 8.6 + q * 2)) for q, d in ((0, 1), (1, -1), (2, 1))]) for x in (-5.6, 6.1)]), "bark")
        L(4, -.6, U_(deer(-1.0, .35, 1.02, cl(.5 + w(1) * .9)), B_(-3.4, 0, 2.2, .45)), "ochre"); L(5, -2.6, U_(*[K_(.10, (x, 0), (x + d, h)) for x, d, h in ((-5.5, -.9, 2.2), (-5.2, .2, 2.7), (-4.9, 1, 2), (5, -.8, 2.1), (5.3, .3, 2.6), (5.6, 1.1, 1.9), (.6, -.5, 1.3), (.8, .5, 1.5))], B_(-6, 0, 6.2, .25)), "grass")
        for x, y, s in ((-7.2, -7.4, 1.15), (-5.7, -8.0, .75), (7.6, -7.6, 1.0), (4.2, -7.0, .7)): g = G(6) @ Tr(x, y, 0); tube("st", [(0, 0, 0), (0, 0, 1.2 * s)], .22 * s, "white", n=12, mat=g); lathe("cap", [(0, .9 * s), (.95 * s, .75 * s), (.85 * s, 1.15 * s), (.45 * s, 1.55 * s), (0, 1.65 * s)], "red", n=24, mat=g); [eb(.10 * s, "white", g @ Tr(.62 * s * cos(q), .62 * s * sin(q), 1.38 * s), n=10) for q in (-2.2, -1.2, -.2, 1)]
        if u(6) > .8:
            for i in range(17): x, y, z = r.uniform(-9, 9), r.uniform(-7, 2), r.uniform(1.5, 8.5); f = 1 + i % 2; p = r.uniform(0, 1); eb(.085 + .05 * max(0, w(f, p)), "fire", mt @ Tr(x + w(1, p) * .9, y + w(1, p + .3) * .6, Z + z + w(f, p + .5) * .6), n=10)
            [glow(x, y, z, 26 + 10 * w(1, x), .15, (1, .72, .28)) for x, y, z in ((-4.5, -3, 3.4), (4.6, -3.5, 4), (.5, -4, 2))]
    if k == "rain":
        r = np.random.default_rng(5)
        def row(i, y, c, lst, win, z=0):
            for x, w_, h, rf, m in lst:
                s = house(x, w_, h, rf); hol = [B_(x + q * w_ * .24 - .36, zz, x + q * w_ * .24 + .36, zz + 1.0) for q in (-1, 1) for zz in np.arange(1.6, h - .9, 2.0)]; hol = [q for q in hol if r.random() < win]; L(i, y, s.difference(U_(*hol)) if hol else s, m)
                if hol: L(i, y + .22, B_(x - w_ * .42, 1, x + w_ * .42, h - .2), "lit", t=.03)
        L(0, 9, U_(*[B_(x, 0, x + w_, h) for x, w_, h in ((-14, 3.2, 8.5), (-10.5, 2.4, 11.5), (-7.8, 3.4, 9.4), (-4.2, 2.2, 13), (-1.8, 3.4, 10), (1.8, 2.6, 12.2), (4.6, 3.6, 9), (8.4, 2.5, 12.6), (11, 3, 8.8))]), "cob")
        row(1, 6.4, 0, ((-11.6, 4.2, 8.2, 2.3, "teal"), (-7.2, 4.0, 9.8, 2.6, "rust"), (-2.9, 3.9, 7.8, 2.4, "sea2"), (1.3, 4.0, 9.3, 2.7, "must"), (5.6, 4.1, 8.0, 2.3, "v0"), (10.4, 4.6, 9.9, 2.7, "red")), .72)
        row(2, 2.6, 0, ((-11.9, 3.9, 5.2, 2.2, "must"), (-7.9, 3.6, 6.4, 2.3, "sea1"), (8.2, 3.8, 5.6, 2.2, "teal"), (12.2, 3.4, 6.8, 2.1, "rust")), .85)
        cz = 15.1; cl_ = U_(cloud(-5.2, cz, 2.0), cloud(4.4, cz + .5, 2.25), cloud(0, cz + 1.2, 1.9)); L(3, 1.2, U_(cl_, B_(-12.9, 0, -12.6, .1)), "grey", w(1) * .2) if False else None
        if u(4) > .05: [cut(s, m, mt @ Tr(w(1, p) * .3, y, Z + 3 * (1 - min(1, u(4)))) @ R(pi / 2, "X") @ S3(min(1, u(4)), min(1, u(4)), 1), .1) for s, m, y, p in ((cloud(-4.6, 15, 1.7), "grey", 2.2, 0), (cloud(4.9, 15.5, 1.9), "sky", 1.6, .3), (cloud(.3, 14.4, 1.35), "white", .7, .6))]
        L(3, -2.2, U_(K_(.14, (-5.6, 0), (-5.6, 7.2)), K_(.11, (-5.6, 7.1), (-5.2, 7.8), (-4.3, 7.7)), B_(-6, 0, -5.2, .4)), "night"); L(3, -2.2, U_(C_(-4.3, 7.1, .55), B_(-4.5, 7.4, -4.1, 7.7)), "lamp"); glow(-4.3, -2.6, 6.9, 120, .4)
        L(4, 0, U_(K_(.26, (6.1, 0), (6.1, 4)), C_(6.1, 5.3, 1.75, 1.9), C_(5.0, 4.5, 1.1), C_(7.2, 4.5, 1.1)), "g2")
        x = 1.0 + w(1) * .22; tl = w(1, .2) * 3; um = lambda s: sa.rotate(sa.translate(s, x, 0), tl, origin=(x, 0)); L(5, -5.2, um(U_(P_((-1.15, .9), (1.15, .9), (.62, 3.7), (-.62, 3.7)), K_(.2, (-.45, 1), (-.5, .1)), K_(.2, (.45, 1), (.5, .1)), C_(0, 4.35, .62))), "must"); L(5, -5.35, um(U_(K_(.20, (.5, 3.3), (1.05, 2.8), (1.3, 3.7)), K_(.07, (1.3, 3.4), (1.15, 7.3)))), "night"); dome = C_(.9, 5.2, 2.9, 2.35).intersection(B_(-3, 5.2, 5, 9)).difference(U_(*[C_(.9 + q * 1.45, 5.1, .7, .38) for q in (-1.5, -.5, .5, 1.5)])); L(5, -5.5, um(dome), "red"); L(5, -5.6, um(U_(K_(.045, (.9, 7.5), (.1, 5.5)), K_(.045, (.9, 7.5), (1.7, 5.5)))), "rust", t=.03)
        L(5, -4.6, U_(P_((2.9, .9), (3.5, 2.0), (4.6, 2.0), (5.0, 1.1), (4.8, .9)), K_(.13, (3.4, 1), (3.3, 0)), K_(.13, (4.5, 1), (4.6, 0)), C_(3.1, 2.3, .55), P_((2.7, 2.7), (2.85, 3.3), (3.2, 2.8)), P_((3.1, 2.8), (3.45, 3.25), (3.6, 2.6)), K_(.12, (4.8, 1.7), (5.6, 2.5))), "night")
        if u(6) > .8:
            for i in range(120): x, y = r.uniform(-13, 13), r.uniform(-8.5, 5); H_ = 14.2; z = (r.uniform(0, H_) - a * H_ * 2) % H_; tube("rn", [(x, y, z), (x, y, z + .95)], .024, "rain", n=5, mat=mt @ Tr(0, 0, Z))
        [cut(C_(x, y, q, q * .55), "sea3", mt @ Tr(0, 0, Z + .035), .015) for x, y, q in ((-3, -7.6, 1.9), (6, -8, 1.3), (-9, -4.8, 1.5))] if u(6) > .5 else 0
    if k == "train":
        L(0, 9.3, U_(C_(-7, 12.8, 1.9).difference(C_(-6.1, 13.3, 1.65)), B_(-8.2, 0, -7.95, 11.4)), "star")
        m1 = hill([(-14.2, 6), (-10, 9.2), (-7, 6.6), (-2.5, 12.6), (1.6, 7.6), (6.5, 14.0), (10, 9), (14.2, 11)]); L(1, 8.2, m1, "v0"); L(1, 8.05, m1.difference(sa.translate(m1, .5, -1.5)).intersection(U_(B_(-4.9, 10, -.2, 14), B_(4, 10.6, 9, 15), B_(-11.6, 7.8, -8.6, 10))), "white"); m2 = hill([(-14.2, 9), (-9, 5.2), (-5, 8.2), (0, 4.9), (5, 7.6), (10, 5.4), (14.2, 8.6)]); L(2, 5.4, U_(m2, *[pine(x, 3.4, 1.5, float(np.interp(x, [-14, -9, -5, 0, 5, 10, 14], [9, 5.2, 8.2, 4.9, 7.6, 5.4, 8.6])) - .8) for x in (-12, -6.2, -4.4, 3.8, 5.8, 12.2)]), "v1")
        TH_ = 6.6; arch = B_(-14, 0, 14, TH_).difference(U_(*[U_(C_(x, 4.1, 1.45), B_(x - 1.45, -1, x + 1.45, 4.1)) for x in np.linspace(-11.2, 11.2, 7)])); L(3, 2.3, arch, "stone2"); L(3, -.1, arch, "stone", t=.12); L(3, -.25, U_(B_(-14, TH_ - .35, 14, TH_ + .25), *[C_(x, 4.1, 1.75).difference(U_(C_(x, 4.1, 1.45), B_(x - 3, 0, x + 3, 4.1))) for x in np.linspace(-11.2, 11.2, 7)]), "cream")
        if u(3) > .6: rbox(28, 2.5, .2, "stone2", G(3) @ Tr(0, 1.1, TH_), .02, 1); [rbox(28, .09, .1, "night", G(3) @ Tr(0, 1.1 + q, TH_ + .2), .01, 1) for q in (-.55, .55)]
        for sd in (-1, 1): h_ = hill([(sd * 14.3 if sd < 0 else 9.6, 12.2 if sd < 0 else 1.5), (-11.5 if sd < 0 else 12, 10.6), (-9.6 if sd < 0 else 14.3, 1.5 if sd < 0 else 12.2)]); L(4, -.9, U_(h_, *[pine(sd * x, 3.2, 1.5, z) for x, z in ((12.9, 10.2),)]), "g2"); L(4, 3.2, h_, "g3")
        L(5, -5.2, U_(hill([(-14, 2.2), (-9, 1.3), (-3, .7), (3, .7), (9, 1.5), (14, 2.6)]), *[pine(x, h, w_, .6) for x, h, w_ in ((-12.4, 5.4, 2.5), (-10.1, 4.2, 2.0), (-7.9, 3.1, 1.6), (8.4, 3.4, 1.7), (10.6, 4.6, 2.1), (12.8, 5.6, 2.5))]), "g1"); L(6, -8.4, wave(.5, .35, 9, a), "sea3")
        if u(5) > .7:
            g = mt @ Tr(0, 1.1, Z + TH_ + .3); hx = ((1 - a + .52) % 1) * 40 - 23
            def car(x, ln, hh, m, win=3, loco=False):
                if x < -11.6 or x > 11.6: return
                t = g @ Tr(x, 0, 0); [eb(.36, "night", t @ Tr(q, -.78, .36), (1, .35, 1), 20) for q in (-ln * .32, ln * .32)]
                if loco: lathe("boil", [(0, 0), (.85, 0), (.85, 2.5), (0, 2.5)], "night", n=28, mat=t @ Tr(.6, 0, 1.35) @ R(-pi / 2, "Y")); rbox(1.5, 1.75, 2.35, m, t @ Tr(1.1, 0, .4), .08, 2); rbox(1.9, 2.05, .22, "night", t @ Tr(1.1, 0, 2.75), .06, 2); rbox(.7, .1, .75, "lit", t @ Tr(1.1, -.86, 1.6), .02, 1); tube("ch", [(-1.1, 0, 2), (-1.1, 0, 3.15)], [.24, .34], "red", n=18, mat=t); eb(.30, "lamp", t @ Tr(-1.95, -.15, 1.5), (.5, 1, 1), 18); rbox(3.9, 1.7, .25, "red", t @ Tr(0, 0, .45), .05, 1); eb(.36, "foil", t @ Tr(-.2, 0, 2.15), n=20)
                else: rbox(ln, 1.75, hh, m, t @ Tr(0, 0, .42), .10, 2); rbox(ln + .2, 2.0, .25, "cream", t @ Tr(0, 0, .42 + hh), .09, 2); [rbox(.72, .1, .8, "lit", t @ Tr(q, -.86, 1.35), .03, 1) for q in np.linspace(-ln * .32, ln * .32, win)]
            car(hx, 3.9, 2, "red", loco=True); [car(hx + 4.2 + q * 4.1, 3.8, 2.1, m) for q, m in enumerate(("red", "teal", "red"))]
            for i in range(7):
                x = hx - 1.1 + .5 + i * 1.25; 
                if abs(x) < 11 and hx > -13 and hx < 12: eb(.30 + i * .13, "white", g @ Tr(x, .1 * sin(i * 2), 3.5 + i * .36 + .12 * w(2, i * .3)), (1, .8, .85), 20)
            if abs(hx) < 11: glow(hx + 4, -2.4, TH_ + 2.5, 55, .6)
    if k == "moon":
        g = G(2) @ Tr(-5.4, 6.8, 11.0) @ R(pi / 2, "X"); rb = np.random.default_rng(2)
        if u(2) > .1:
            for i, (rr, m) in enumerate(((5.2, "moon2"), (4.75, "moon"))): cut(C_(0, 0, rr).difference(U_(*[C_(x, y, q) for x, y, q in ((-1.6, 1.7, .95), (1.5, -.6, 1.25), (-1.3, -2.1, .7), (2.3, 2.0, .55), (-3.1, -.3, .5))])) if i else C_(0, 0, rr), m, g @ Tr(0, 0, i * .45), .12)
            L(2, 7.4, B_(-5.9, 0, -4.9, 8), "v1"); glow(-5.4, 3.6, 11, 130, 3, (1, .82, .55))
        for i, (y, c, lst) in enumerate(((8.6, "v0", ((8.5, 4.2, 2.5), (-11, 3.6, 2.1), (1.5, 3, 2.2))), (5.2, "sky", ((-9, 2.4, 2.1), (-1.5, 1.9, 1.9), (10.3, 2.6, 2.2), (4.5, 1.6, 1.7))), (-2.8, "blush", ((-10.7, 1.6, 1.7), (11, 1.5, 1.7), (-5, 1.0, 1.3))), (-6.8, "white", ((-11.4, .9, 1.35), (-6.6, .7, 1.25), (-1.4, .6, 1.2), (3.6, .6, 1.3), (8.4, .7, 1.25), (12, .9, 1.1))))): L((0, 1, 5, 6)[i], y, U_(*[U_(cloud(x, z, s), B_(x - 2 * s, 0, x + 2 * s, z)) for x, z, s in lst]).intersection(B_(-14.4, 0, 14.4, 20)), c, w(1, i * .3) * .3)
        for i, (x, z, s, y) in enumerate(((.6, 14.2, .55, 7.6), (11.2, 13.2, .7, 7.8), (12.8, 9.4, .45, 5), (-12.6, 14.6, .5, 5.5), (-12.4, 9.6, .6, 4), (2.2, 9.0, .42, 6.6), (9.0, 16, .42, 7))): L(3, y, U_(starp(x, z, s * (1 + .10 * w(1, i * .3))), B_(x - .03, 0, x + .03, z - s * .3)), "star")
        L(4, -4.6, U_(hill([(1, .3), (4.5, 1.7), (8, 2.3), (13.5, .4)]), pine(10.8, 3.0, 1.5, 1.2), pine(5.1, 2.3, 1.2, 1.4)), "g1"); L(4, -4.8, house(7.6, 1.9, 1.5, 1.1, 2.0).difference(B_(7.3, 2.5, 7.9, 3.15)), "rust"); L(4, -4.65, B_(7.1, 2.3, 8.1, 3.3), "lit", t=.03)
        if u(4) > .05:
            q = min(1.06, u(4)); bz = mix(4, 12.2, q) + w(1) * .5; t = mt @ Tr(5.4 + w(1, .25) * .35, -.6, Z + bz) @ R(w(1, .1) * .05, "Y") @ S3(q, q, q); pr = [(3.45 * sin(s) if s < 2.05 else 3.45 * sin(2.05) * (1 - (s - 2.05) / .62 * .72), 3.45 * cos(s) if s < 2.05 else 3.45 * cos(2.05) - (s - 2.05) * 3.6) for s in np.linspace(.02, 2.67, 26)]; n = 14
            for i in range(n):
                R_ = []
                for rr, z in pr: R_.append([(rr * (1 + .045 * sin(s * pi)) * cos((i + s) * 2 * pi / n), rr * (1 + .045 * sin(s * pi)) * sin((i + s) * 2 * pi / n), z) for s in np.linspace(0, 1, 7)])
                loft("gore", R_, ("red", "cream")[i % 2], closed=False, smooth=50, mat=t)
            lo = pr[-1]; [tube("rp", [(lo[0] * cos(s), lo[0] * sin(s), lo[1]), (.62 * cos(s), .62 * sin(s), lo[1] - 1.7)], .035, "rope", n=5, mat=t) for s in np.arange(6) * pi / 3 + .3]; lathe("bsk", [(0, 0), (.58, 0), (.74, 1.0), (.66, 1.0), (.5, .15), (0, .15)], "ochre", n=24, mat=t @ Tr(0, 0, lo[1] - 2.6)); eb(.2, "fire", t @ Tr(0, 0, lo[1] - .9), (1, 1, 1.7), 14)
            ez = lo[1] - 4.6; tube("st", [(0, 0, lo[1] - 2.6), (0, 0, ez + .8)], .025, "rope", n=5, mat=t); e = t @ Tr(0, 0, ez) @ R(pi / 2, "X") @ R(w(1, .4) * .10, "Z"); cut(B_(-1.25, -.85, 1.25, .8), "white", e, .08); cut(P_((-1.25, .8), (1.25, .8), (0, -.25)), "cream", e @ Tr(0, 0, .09), .05); eb(.2, "red", e @ Tr(0, -.18, .15), (1, 1, .5), 16)
            glow(5.4, -4.4, bz - 2.6, 40, .5)
def beam(mt):
    r = []; n = 40
    for x in np.linspace(.8, 12, 14): q = .30 + (x - .8) * .125; r.append([(x, q * cos(t), q * sin(t)) for t in np.linspace(0, 2 * pi, n, endpoint=False)])
    o = loft("beam", r, "beam", smooth=180, mat=mt); o.visible_shadow = False; o.visible_diffuse = False; o.visible_glossy = False
