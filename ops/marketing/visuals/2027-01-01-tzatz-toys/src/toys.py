# "Tsats": our own wooden toys. 1 unit = 1 cm, z is up, a toy stands on z = 0 around (0, 0) and looks to -y.
# Every toy is a function of a pose: a = the phase of its trick (0..1), act = how much of the trick (0..1), eyes = open or asleep.
import os
from st import *
rng = np.random.default_rng(12); sin, cos = math.sin, math.cos; Tr = lambda x, y, z=0: Matrix.Translation((x, y, z)); R = lambda a, x: Matrix.Rotation(a, 4, x)
S3 = lambda x, y, z: Matrix.Diagonal((x, y, z, 1)); I4 = Matrix.Identity(4); bell = lambda a, c, w: math.exp(-(((a - c + .5) % 1 - .5) / w) ** 2)
def grp(fn, *a): b = set(bpy.data.objects); fn(*a); return [o for o in bpy.data.objects if o not in b]
def nodes(m): return m.node_tree.nodes.new, m.node_tree.links.new, m.node_tree.nodes["Principled BSDF"]
def ramp(N, L, src, stops):
    r = N("ShaderNodeValToRGB"); e = r.color_ramp
    while len(e.elements) < len(stops): e.elements.new(.5)
    for q, (p, c) in zip(e.elements, stops): q.position = p; q.color = (*c, 1)
    L(src, r.inputs[0]); return r.outputs[0]
def bump(N, L, h, b, s, d, prev=None):
    u = N("ShaderNodeBump"); u.inputs["Strength"].default_value = s; u.inputs["Distance"].default_value = d; L(h, u.inputs["Height"])
    if prev: L(prev, u.inputs["Normal"])
    L(u.outputs[0], b.inputs["Normal"]); return u.outputs[0]
def coords(N, L, sc=(1, 1, 1), rot=(0, 0, 0)): t = N("ShaderNodeTexCoord"); p = N("ShaderNodeMapping"); p.inputs["Scale"].default_value = sc; p.inputs["Rotation"].default_value = rot; L(t.outputs["Object"], p.inputs[0]); return p.outputs[0]
def noise(N, L, v, s, det=4, dist=0): z = N("ShaderNodeTexNoise"); z.inputs["Scale"].default_value = s; z.inputs["Detail"].default_value = det; z.inputs["Distortion"].default_value = dist; L(v, z.inputs["Vector"]); return z.outputs[0]
def paint(n, c, aov=False):      # milk paint on beech: the grain still shows a little
    m, b = principled(n, **{"Base Color": (*c, 1), "Roughness": .40, "Coat Weight": .30, "Coat Roughness": .18}); N, L, b = nodes(m); v = coords(N, L, (1.6, 1.6, .22)); g = noise(N, L, v, 3.0, 6, .4); L(ramp(N, L, g, [(.30, tuple(q * .90 for q in c)), (.55, c)]), b.inputs["Base Color"]); bump(N, L, g, b, .14, .02)
    if aov: a = N("ShaderNodeOutputAOV"); a.aov_name = "paint"; a.inputs["Value"].default_value = 1
BASE = (.80, .78, .74); PAINT = dict(bear=(.62, .17, .045), rabbit=(.72, .42, .36), robot=(.055, .23, .24), elephant=(.13, .25, .42), whale=(.72, .40, .06))
def mats():
    paint("paint", BASE, True); [paint("p_" + k, c) for k, c in PAINT.items()]; paint("cream", (.80, .70, .54)); paint("blush", (.74, .30, .22)); paint("red", (.58, .060, .035)); paint("must", (.74, .40, .05)); paint("teal", (.05, .21, .20)); paint("night", (.035, .06, .11))
    m, b = principled("beech", **{"Roughness": .44, "Coat Weight": .25, "Coat Roughness": .25}); N, L, b = nodes(m); v = coords(N, L, (1, 1, .16)); g = noise(N, L, v, 1.3, 8, 1.4); L(ramp(N, L, g, [(.32, (.50, .27, .115)), (.5, (.68, .43, .215)), (.7, (.74, .50, .28))]), b.inputs["Base Color"]); bump(N, L, noise(N, L, v, 5, 5), b, .15, .02)
    principled("ink", **{"Base Color": (.010, .008, .008, 1), "Roughness": .10, "Coat Weight": 1.}); principled("glint", **{"Base Color": (1, 1, 1, 1), "Roughness": .3, "Emission Color": (1, 1, 1, 1), "Emission Strength": 1.2}); principled("brassy", **{"Base Color": (.80, .50, .20, 1), "Metallic": 1., "Roughness": .26}); principled("cord", **{"Base Color": (.62, .10, .06, 1), "Roughness": .85}); principled("skin", **{"Base Color": (.84, .77, .64, 1), "Roughness": .55, "Subsurface Weight": .3, "Subsurface Scale": .2})
def eb(r, m, mt, sc=(1, 1, 1), n=56): return ball("b", r, m, mt @ S3(*sc), n)
def cap(p, q, r0, r1, m, mt, n=26):    # a rounded stick from p to q
    p, q = np.array(p, float), np.array(q, float); L = np.linalg.norm(q - p); d = (q - p) / L; t = np.linspace(-pi / 2, pi / 2, 21); P = []; rr_ = []
    for a in t[:11]: P.append(p + d * r0 * sin(a)); rr_.append(max(r0 * cos(a), .004))
    for a in t[10:]: P.append(q + d * r1 * sin(a)); rr_.append(max(r1 * cos(a), .004))
    return tube("cap", P, np.array(rr_), m, n=n, mat=mt, up=(0, .3, 1) if abs(d[2]) < .9 else (0, 1, 0))
def rbox(w, d, h, m, mt, r=.5, sg=5): o = mesh("box", [(x * w / 2, y * d / 2, z * h) for z in (0, 1) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))], [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], m, smooth=60, mat=mt); q = o.modifiers.new("b", "BEVEL"); q.width = r; q.segments = sg; return o
def disc(r, h, m, mt, e=.14, n=64): return lathe("disc", [(0, 0), (r - e, 0), (r, e), (r, h - e), (r - e, h), (0, h)], m, n=n, mat=mt, smooth=50)
def on(c, rad, d): d = np.array(d, float); rad = np.array(rad, float); k = 1 / np.linalg.norm(d / rad); p = np.array(c) + d * k; n = (d * k) / rad ** 2; return p, n / np.linalg.norm(n)
def eyes(c, rad, mt, op, s=.42, x=.42, z=.16, m="ink"):
    for q in (-1, 1):
        p, n = on(c, rad, (q * x, -1, z)); F = place(p, n, (1, 0, 0))
        if op > .05: eb(s, m, mt @ F, (1, max(op, .12), .45), 32); eb(s * .30, "glint", mt @ F @ Tr(-s * .32, s * .34 * op, s * .40), (1, 1, .5), 16)
        else: a = np.linspace(pi * 1.08, pi * 1.92, 16); tube("lid", [(s * 1.15 * cos(b), s * .9 * sin(b) + s * .35, .02) for b in a], .075, m, n=8, mat=mt @ F)
def smile(c, rad, mt, w=.3, z=-.3, m="ink", r=.065):
    P = []
    for t in np.linspace(-1, 1, 15): p, n = on(c, rad, (t * w, -1, z - .09 * (1 - t * t))); P.append(p + n * .01)
    tube("sm", P, r, m, n=8, mat=mt)
def bear(mt, a=0, act=0, op=1, P="paint"):       # a drummer
    w = sin(2 * pi * a * 2) * act; B = mt @ Tr(0, 0, abs(sin(2 * pi * a * 2)) * .25 * act); lathe("body", [(0, .5), (2.2, .6), (3.3, 1.6), (3.75, 3.4), (3.4, 5.6), (2.5, 7.2), (1.6, 7.9), (0, 8.0)], P, mat=B, smooth=80)
    for q in (-1, 1): cap((q * 2.1, -.6, .95), (q * 2.5, -3.2, 1.15), 1.15, 1.25, P, mt); p = mt @ Tr(q * 2.5, -4.38, 1.18) @ R(pi / 2, "X"); eb(.72, "cream", p, (1, 1, .25))
    H = B @ Tr(0, -.2, 7.4) @ R(w * .13, "Y") @ R(-.10 * act * cos(4 * pi * a), "X"); c, rad = (0, 0, 2.7), (3.35, 3.05, 2.95); eb(1, P, H @ Tr(*c), rad)
    for q in (-1, 1): E = H @ Tr(q * 2.45, .1, 4.95) @ R(q * .5, "Y"); eb(1.2, P, E, (1, .55, 1)); eb(.72, "cream", E @ Tr(0, -.45, 0), (1, .4, 1))
    eb(1.45, "cream", H @ Tr(0, -2.55, 1.95), (1, .72, .78)); eb(.46, "ink", H @ Tr(0, -3.62, 2.42), (1.15, .6, .8)); smile((0, -2.55, 1.95), (1.45, 1.05, 1.13), H, .34, -.25); eyes(c, rad, H, op, .44, .40, .26)
    D = mt @ Tr(0, -4.3, 2.35) @ R(-.20, "X"); lathe("drum", [(0, 0), (2.5, 0), (2.5, 2.5), (0, 2.5)], "red", mat=D); [lathe("hoop", [(2.5, z), (2.72, z + .06), (2.72, z + .44), (2.5, z + .5)], "beech", mat=D) for z in (-.12, 2.18)]; lathe("skin", [(0, 2.60), (2.5, 2.60), (2.5, 2.4)], "skin", mat=D)
    V = [(2.56 * cos(2 * pi * i / 20), 2.56 * sin(2 * pi * i / 20), .4 if i % 2 else 2.15) for i in range(20)]; tube("cord", V, .07, "cream", n=6, loop=True, mat=D)
    for q in (-1, 1):
        hit = max(0, sin(2 * pi * a * 2 + (0 if q > 0 else pi))) * act + .25 * (1 - act); A = B @ Tr(q * 3.0, -.6, 6.3) @ R(q * .30, "Y") @ R(-.62 - hit * .75, "X"); cap((0, 0, 0), (-q * .6, -3.0, -.9), .98, .92, P, A); k = A @ Tr(-q * .6, -3.1, -.9) @ R(.42, "X") @ R(q * .25, "Z"); cap((0, .7, 0), (0, -2.6, .0), .17, .17, "beech", k, 12); eb(.46, "cream", k @ Tr(0, -2.7, 0), (1, 1, 1), 24)
def rabbit(mt, a=0, act=0, op=1, P="paint"):       # hops, and its ears follow
    h = max(0, sin(2 * pi * a * 2)) * act; v = cos(2 * pi * a * 2) * act; land = bell(a * 2 % 1, .52, .07) * act; B = mt @ Tr(0, 0, h * 3.0) @ S3(1 + land * .07, 1 + land * .07, 1 - land * .12 + h * .03); lathe("body", [(0, .3), (2.5, .5), (3.35, 1.8), (3.4, 3.4), (2.7, 5.4), (1.9, 6.7), (0, 7.1)], P, mat=B, smooth=80); p, n = on((0, 0, 3), (3.3, 3.3, 3.6), (0, -1, -.05)); eb(1, "cream", B @ place(p - n * .25, n, (1, 0, 0)), (2.05, 2.4, .5)); eb(1.15, "cream", B @ Tr(0, 3.5, 2.0))
    for q in (-1, 1): cap((q * 1.9, .3, .85), (q * 2.1, -3.2, .75), .95, .85, P, B @ Tr(0, 0, 0) @ R(-h * .45, "X")); cap((q * 2.4, -1.3, 5.0), (q * 1.3, -3.35, 3.9 + h * .6), .72, .66, P, B)
    H = B @ Tr(0, -.3, 6.3) @ R(-.08 * v, "X"); c, rad = (0, 0, 2.5), (3.0, 2.8, 2.65); eb(1, P, H @ Tr(*c), rad); fl = -v * .42 - land * .25 + .10
    for q in (-1, 1): E = H @ Tr(q * 1.25, .35, 4.5) @ R(q * (.16 + .10 * h), "Y") @ R(-fl, "X"); cap((0, 0, 0), (0, 0, 5.1), .78, .82, P, E @ S3(1, .62, 1)); cap((0, -.36, .8), (0, -.36, 4.9), .40, .46, "blush", E @ S3(1, .62, 1), 18)
    for q in (-1, 1): eb(.82, "cream", H @ Tr(q * .58, -2.45, 1.75), (1, .62, .78)); p, n = on(c, rad, (q * .72, -1, -.20)); eb(.55, "blush", H @ place(p, n, (1, 0, 0)), (1, .75, .12))
    eb(.30, "blush", H @ Tr(0, -2.95, 2.28), (1.25, .7, .85)); rbox(.66, .22, .62, "cream", H @ Tr(0, -2.72, .82), .1); eyes(c, rad, H, op, .46, .40, .24)
def robot(mt, a=0, act=0, op=1, P="paint"):       # wound up: it marches, its key turns
    s = sin(2 * pi * a * 2) * act; B = mt @ R(s * .09, "Y") @ Tr(0, 0, abs(s) * .18)
    for q in (-1, 1): up = max(0, q * s) * .9; rbox(1.5, 1.5, 2.6, "beech", mt @ Tr(q * 1.5, 0, .7 + up), .25); rbox(2.5, 3.4, 1.25, "red", mt @ Tr(q * 1.55, -.45, up), .4)
    rbox(6.4, 4.4, 5.4, P, B @ Tr(0, 0, 2.6), .65); F = B @ Tr(0, -2.2, 0) @ R(pi / 2, "X"); disc(1.15, .24, "cream", F @ Tr(-1.3, 5.9, 0), .1); g = -1.1 + 2.0 * (.5 + .5 * sin(2 * pi * a * 2 + .6)) * act; cap((0, 0, .28), (sin(g) * .8, cos(g) * .8, .28), .09, .05, "red", F @ Tr(-1.3, 5.9, 0), 10)
    for i, m in enumerate(("red", "must", "teal")): eb(.42, "cream" if (act > .2 and int(a * 12) % 3 == i) else m, F @ Tr(.55 + i * 1.0, 6.45, .05), (1, 1, .55), 28)
    for i in range(4): rbox(2.6, .18, .22, "night", F @ Tr(1.55, 3.55 + i * .5, 0) @ R(pi / 2, "X") @ Tr(0, 0, -.1), .05, 2)
    lathe("neck", [(1.1, 0), (1.25, .2), (1.0, .4), (1.25, .6), (1.1, .8)], "brassy", mat=B @ Tr(0, 0, 7.9)); H = B @ Tr(0, 0, 8.6) @ R(s * .30, "Z") @ R(-s * .06, "Y"); rbox(5.4, 4.3, 4.3, P, H, .7); rbox(4.3, .5, 2.9, "cream", H @ Tr(0, -2.05, .8), .22); c, rad = (0, -2.0, 2.35), (9, .33, 9)
    for q in (-1, 1):
        E = H @ Tr(q * 1.05, -2.33, 2.55) @ R(pi / 2, "X"); lathe("rim", [(.66, 0), (.82, .05), (.82, .22), (.66, .25)], "brassy", mat=E, n=48); 
        if op > .05: eb(.58, "ink", E @ Tr(0, 0, .05), (1, max(.15, op), .35), 30); eb(.17, "glint", E @ Tr(-.18, .2 * op, .24), (1, 1, .5), 14)
        else: cap((-.5, 0, .1), (.5, 0, .1), .09, .09, "ink", E, 10)
        disc(.85, .5, "must", H @ Tr(q * 2.6, 0, 2.2) @ R(q * pi / 2, "Y"), .15)
    for t in np.linspace(-.9, .9, 7): rbox(.10, .2, .5, "ink", H @ Tr(t, -2.28, 1.05), .03, 2)
    sp = [(.34 * cos(t), .34 * sin(t), 4.2 + t * .045) for t in np.linspace(0, 10 * pi, 120)]; w = s * .16; tube("spring", [(x + w * (z - 4.2), y, z) for x, y, z in sp], .075, "brassy", n=8, mat=H); eb(.62, "red", H @ Tr(w * 1.6, 0, 6.05))
    for q in (-1, 1): A = B @ Tr(q * 3.55, 0, 6.9) @ R(-q * s * .75 + (0 if act else 0), "X"); disc(.95, .6, "beech", A @ R(pi / 2, "Y") @ Tr(0, 0, -.3), .15); cap((q * .15, 0, 0), (q * .45, -.5, -3.0), .62, .62, P, A); E = A @ Tr(q * .45, -.55, -3.7); tube("claw", [(.62 * sin(t), 0, -.62 * cos(t) + .1) for t in np.linspace(pi * 1.15 - 2 * pi + .4, pi * .85 - .4, 24)], .27, "red", n=14, mat=E)
    K = B @ Tr(0, 2.2, 5.3) @ R(-pi / 2, "X") @ R(2 * pi * a * act, "Z"); cap((0, 0, 0), (0, 0, 1.5), .22, .22, "brassy", K, 14); [tube("key", [(q * 1.0 + .78 * cos(t), .78 * sin(t), 1.6) for t in np.linspace(0, 2 * pi, 30, endpoint=False)], .2, "brassy", n=10, loop=True, mat=K, up=(0, 0, 1)) for q in (-1, 1)]
def elephant(mt, a=0, act=0, op=1, P="paint"):       # lifts its trunk, its ears flap
    u = (.5 - .5 * cos(2 * pi * a)) * act; f = sin(2 * pi * a * 2) * act; B = mt @ Tr(0, .8, 0); eb(1, P, B @ Tr(0, .8, 5.2), (3.9, 4.5, 3.6))
    for q in (-1, 1):
        for y in (-1.6, 3.2): lathe("leg", [(0, 0), (1.25, 0), (1.45, .2), (1.35, 2.5), (1.5, 4.6), (0, 4.9)], P, mat=B @ Tr(q * 2.0, y, 0), n=48, smooth=60); [eb(.30, "cream", B @ Tr(q * 2.0 + t * .62, y - 1.33 + abs(t) * .22, .32), (1, .5, 1), 18) for t in (-1, 0, 1)]
    for y, r, m in ((.9, 3.78, "red"),): a_ = np.linspace(-1.25, 1.25, 26); loft("cloth", [[((r + .22 + e) * sin(t) * 1.02, y + .8 * s_ * 1.9, 5.2 + (3.6 + .16 + e * .9) * cos(t) * math.sqrt(1 - (s_ * .34) ** 2)) for t in a_] for s_, e in ((-1, 0), (-1, .14), (1, .14), (1, 0))], m, closed=False, smooth=60, mat=B)
    H = B @ Tr(0, -3.3, 7.0) @ R(-u * .22, "X") @ R(f * .05, "Y"); c, rad = (0, 0, .9), (2.9, 2.7, 2.85); eb(1, P, H @ Tr(*c), rad)
    for q in (-1, 1): E = H @ Tr(q * 2.3, .6, 1.7) @ R(-q * (.55 + .38 * f), "Z") @ R(q * .12, "Y"); eb(1, P, E @ Tr(q * 1.75, 0, -.3), (2.15, .34, 2.75)); eb(1, "blush", E @ Tr(q * 1.75, -.26, -.35), (1.5, .16, 2.05))
    n = 26; T_ = np.linspace(0, 1, n); ang = [(-.95 - .55 * t + 2.75 * t * t * .55) * (1 - u) + (-.55 + 2.9 * t ** 1.15) * u for t in T_]; p = np.array([0, -2.3, .3]); Pn = []
    for t, g in zip(T_, ang): Pn.append(p.copy()); p = p + np.array([0, -cos(g), sin(g)]) * 6.3 / n
    r = np.linspace(1.18, .55, n); tube("trunk", Pn + [Pn[-1] + (Pn[-1] - Pn[-2]) * .6], np.r_[r, .30], P, n=28, mat=H, up=(1, 0, 0))
    for i in range(4, 22, 3): tube("ring", [np.array(Pn[i]) + (r[i] + .005) * (cos(t) * np.array([1, 0, 0]) + sin(t) * np.cross([1, 0, 0], (Pn[i + 1] - Pn[i]) / np.linalg.norm(Pn[i + 1] - Pn[i]))) for t in np.linspace(0, 2 * pi, 30, endpoint=False)], .045, "cream", n=6, loop=True, mat=H, up=(.1, .3, 1))
    for q in (-1, 1): cap((q * 1.15, -2.2, -.35), (q * 1.45, -3.7, -.25), .34, .16, "cream", H, 16)
    eyes(c, rad, H, op, .42, .50, .40); tube("tail", [(0, 5.1 + .35 * i * .5, 6 - .45 * i + .05 * i * i) for i in range(6)], .2, P, n=10, mat=B @ R(f * .05, "Z")); eb(.4, "red", B @ Tr(0, 6.0, 5.0))
def whale(mt, a=0, act=0, op=1, P="paint"):       # rolls to and fro, its tail waves, water jumps up
    x = sin(2 * pi * a) * act; B = mt @ Tr(0, -x * 1.2, 1.2) @ R(.035 * cos(2 * pi * a * 2) * act, "X"); n = 60; U = np.linspace(0, 1, 40); rings = []
    for t in U:
        y = -5.2 + 10.6 * t; rr_ = 3.75 * (max(0, 1 - abs((t - .36) / (.36 if t < .36 else .64)) ** (2.5 if t < .36 else 1.75))) ** (.5 if t < .36 else .92) + .02 + .55 * (t > .36) * max(0, (t - .36) / .64) ** 2; z = 3.6 + 2.6 * max(0, t - .55) ** 1.6 * 3; g = np.linspace(0, 2 * pi, n, endpoint=False); rings.append([(rr_ * 1.06 * cos(b), y, z + rr_ * .96 * sin(b)) for b in g])
    loft("whale", rings, P, caps=True, smooth=80, mat=B); belly = []
    for t in np.linspace(.03, .72, 30):
        i = t * 39; j = int(i); q = np.array(rings[j]) * (1 - i + j) + np.array(rings[min(39, j + 1)]) * (i - j); c0 = q.mean(0); k = np.linspace(.62 * n, .88 * n, 16); belly.append([tuple(c0 + (q[int(round(e)) % n] - c0) * 1.012) for e in k])
    loft("belly", belly, "cream", closed=False, smooth=80, mat=B); wv = sin(2 * pi * a * 2 + .6) * act; TL = B @ Tr(0, 5.0, 5.5) @ R(.45 + wv * .35, "X")
    for q in (-1, 1): eb(1, P, TL @ R(-q * .65, "Z") @ Tr(q * 1.7, .9, 0), (2.1, 1.0, .36))
    for q in (-1, 1): eb(1, P, B @ Tr(q * 3.6, -.6, 2.5) @ R(q * (.55 + wv * .25), "Y") @ R(-q * .5, "Z") @ Tr(q * .9, .2, 0), (1.7, .85, .26))
    c, rad = (0, -1.4, 3.6), (3.97, 3.82, 3.6); eyes(c, rad, B, op, .46, .74, .18); smile(c, rad, B, .55, -.16, "ink", .07)
    [cap((q * 1.9, y, 1.2), (q * 3.5, y, 1.2), .2, .2, "beech", mt @ Tr(0, -x * 1.2, 0), 12) for q in (-1, 1) for y in (-2.6, 2.4)]
    for q in (-1, 1):
        for y in (-2.6, 2.4): W_ = mt @ Tr(q * 3.0, y - x * 1.2, 1.2) @ R(q * pi / 2, "Y") @ R(-q * x * 1.0, "Z"); disc(1.2, .8, "beech", W_, .16); eb(.34, "red", W_ @ Tr(0, 0, .8), (1, 1, .5), 20); [eb(.13, "red", W_ @ Tr(.72 * cos(g), .72 * sin(g), .8), (1, 1, .5), 12) for g in np.linspace(0, 2 * pi, 5, endpoint=False)]
    j = max(0, sin(2 * pi * a * 2 - .8)) * act; lathe("hole", [(.5, 0), (.72, .05), (.72, .3), (.5, .34)], "beech", mat=B @ Tr(0, -1.2, 7.02), n=40)
    for i, (dx, hz, rr_) in enumerate(((0, 3.0, .55), (-1.05, 2.1, .44), (1.05, 2.1, .44))): z = 7.0 + (.25 + .75 * j) * hz * (1 if act else .6); tube("wire", [(dx * t ** 1.6, -1.2, 7.0 + (z - 7.0) * t) for t in np.linspace(0, 1, 10)], .07, "brassy", n=8, mat=B, up=(0, 1, 0)); eb(rr_, ("cream", "must", "red")[i], B @ Tr(dx, -1.2, z), (1, 1, 1), 30)
TOYS = dict(bear=bear, rabbit=rabbit, robot=robot, elephant=elephant, whale=whale)
