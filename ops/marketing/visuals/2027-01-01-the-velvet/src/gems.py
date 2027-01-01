# The sixteen pieces, all in white metal; the page tints the metal. Faces the camera (-y), z up, centred. 1 unit = 1 cm
from st import *
def hang(w=4.6, h=6., n=260, y=0): t = np.linspace(0, 2 * pi, n, endpoint=False); q = (1 - np.cos(t)) / 2; return np.stack([w / 2 * np.sin(t) * (.35 + .65 * q ** .35), y + h * q ** .92, np.full(n, .06)], 1)
def drops(gm, top="diamond", gap=.95):
    for s in (-1, 1):
        x = s * gap; head((x, .95, .34), (0, 0, 1), (1, 0, 0), .50, "white", n=4, r=.032, h=.55, gm=top); halo((x, .95, .27), .345, .345, "white", .105); chain([(x, .58, .20), (x, .05, .18)], "white", L=.13, w=.075, r=.015)
        head((x, -.52, .34), (0, 0, 1), (0, 1, 0), .62, "white", s=(1.42, 1), n=4, r=.034, h=.50, gm=gm); halo((x, -.52, .26), .42, .555, "white", .11)
def pendant(gm, oval_=False):
    chain(hang(), "white", L=.15, w=.085, r=.017, loop=True); ball("bail", .075, "white", place((0, .06, .14)))
    if oval_: head((0, -.62, .42), (0, 0, 1), (0, 1, 0), .74, "white", s=(1.3, 1), n=4, r=.036, h=.5, gm=gm); halo((0, -.62, .32), .485, .60, "white", .12)
    else: head((0, -.52, .42), (0, 0, 1), (1, 0, 0), .80, "white", n=4, r=.036, h=.55, gm=gm); halo((0, -.52, .33), .515, .515, "white", .12)
def line(gm=None, d=.38):
    Q = curve_even(oval(2.75, 2.35, z=.16), d * 1.10, True); Q = Q[:len(Q) // 2 * 2]; half = len(Q)
    if gm is None: tennis(oval(2.75, 2.35, z=.16), d, "white"); return
    Q, T, U, W = frames(Q, True)
    for i, (p, t) in enumerate(zip(Q, T)):
        n = np.array([0, 0, 1.]); c = p + n * d * .45; stone("round", place(c, n, t, d * (1.04 if i % 2 else .9)), gm if i % 2 else "diamond"); u = np.cross(n, t); lathe("cup", [(d * .24, -.40 * d), (d * .40, -.24 * d), (d * .47, -.05 * d), (d * .42, -.06 * d), (d * .20, -.34 * d)], "white", n=24, mat=place(c, n, t))
        for a, b in ((1, 1), (1, -1), (-1, 1), (-1, -1)): q = (t * a + u * b) * .352 * d; claw(c + q * .75 - n * .38 * d, c + q * 1.12 - n * .1 * d, c + q * .90 + n * .095 * d, d * .075, "white")
        ball("lk", d * .12, "white", place(c + t * d * .55 - n * .28 * d), n=12)
def signet(): band("white", w=.52, t=.21, taper=.9)
def links(): chain(hang(5.0, 6.4), "white", L=.62, r=.062, w=.36, loop=True)
def pearl_ring():
    band("white", w=.2, t=.16, taper=.85); ball("pearl", .46, "pearl", place((0, 0, 1.02 + .44)), n=96); tube("halo", [(math.sin(a) * .30, math.cos(a) * .30, 1.09) for a in np.linspace(0, 2 * pi, 48, endpoint=False)], .05, "white", loop=True)
    for s in (-1, 1): A = [s * (.44 + i * .105) for i in range(6)]; N = [(math.sin(a), 0, math.cos(a)) for a in A]; pave([np.array(n) * 1.015 for n in N], N, [(math.cos(a), 0, -math.sin(a)) for a in A], .10, "white")
def pearl_drops():
    for s in (-1, 1): x = s * .8; head((x, 1.0, .34), (0, 0, 1), (1, 0, 0), .42, "white", n=4, r=.03, h=.55); halo((x, 1.0, .27), .295, .295, "white", .095); chain([(x, .68, .22), (x, .32, .22)], "white", L=.13, w=.075, r=.015); lathe("cap", [(.0, .1), (.1, .08), (.17, .0), (.16, -.02)], "white", mat=place((x, .24, .3), (0, 1, 0))); ball("pearl", .47, "pearl", place((x, -.2, .3)), n=96)
def strand():        # the biggest pearl at the bottom, smaller and smaller up both sides
    t = np.linspace(0, pi, 4000); x, y = 2.75 * np.sin(t) * (1 - .10 * np.cos(t)), 3.3 * (1 - np.cos(t)); l = np.r_[0, np.cumsum(np.hypot(np.diff(x), np.diff(y)))]; D = lambda q: .74 - .30 * q / l[-1]
    at = lambda q: (np.interp(q, l, x), np.interp(q, l, y)); qs = [0]
    while qs[-1] + D(qs[-1]) * 1.02 < l[-1]: qs.append(qs[-1] + (D(qs[-1]) + D(qs[-1] + .5)) / 2 * 1.0)
    k = l[-1] / (qs[-1]) ; qs = [q * k for q in qs]
    for i, q in enumerate(qs):
        d = D(q) * min(1.03, k)
        for s in ((1,) if i in (0, len(qs) - 1) else (1, -1)): p = at(q); ball("pearl", d / 2, "pearl", place((s * p[0], p[1], .3)), n=40)
def pearl_bracelet():
    Q = curve_even(oval(2.6, 2.25), .64, True)
    for i, p in enumerate(Q):
        if i == len(Q) * 3 // 4: ball("clasp", .36, "white", place((p[0], p[1], .32))); halo((p[0], p[1], .66), .17, .17, "white", .09); continue
        ball("pearl", .31, "pearl", place((p[0], p[1], .31)), n=48)
P = dict(d_ring=(ring_solitaire, "ring"), d_ear=(lambda: drops("diamond"), "hang"), d_neck=(lambda: pendant("diamond"), "hang"), d_brac=(lambda: line(), "flat"),
         r_ring=(lambda: ring_ruby("white"), "ring"), r_ear=(lambda: drops("ruby"), "hang"), r_neck=(lambda: pendant("ruby", True), "hang"), r_brac=(lambda: line("ruby"), "flat"),
         g_ring=(signet, "ring"), g_ear=(lambda: hoops("white"), "stand"), g_neck=(links, "hang"), g_brac=(lambda: curb("white"), "flat"),
         p_ring=(pearl_ring, "ring"), p_ear=(pearl_drops, "hang"), p_neck=(strand, "hang"), p_brac=(pearl_bracelet, "flat"))
def objs(): return [o for o in bpy.context.scene.objects if o.type == "MESH"]
def box(): bpy.context.view_layer.update(); V = np.concatenate([(np.array(o.matrix_world) @ np.c_[np.array([v.co for v in o.data.vertices]), np.ones(len(o.data.vertices))].T).T[:, :3] for o in objs()]); return V.min(0), V.max(0), V
def sky(metal=1., fire=1., sc=2.7, seed=0.): # metal sees a soft room, dark below; stones see many hard panels
    w = bpy.context.scene.world; t = w.node_tree; N = t.nodes.new; L = t.links.new; out = t.nodes["World Output"]; bg = t.nodes["Background"]; tc = N("ShaderNodeTexCoord"); sp = N("ShaderNodeSeparateXYZ"); L(tc.outputs["Generated"], sp.inputs[0])
    def ramp(src, pts): r = N("ShaderNodeValToRGB"); e = r.color_ramp; e.elements[0].position = pts[0][0]; e.elements[0].color = (*pts[0][1], 1); e.elements[1].position = pts[-1][0]; e.elements[1].color = (*pts[-1][1], 1); [setattr(e.elements.new(p), "color", (*c, 1)) for p, c in pts[1:-1]]; L(src, r.inputs[0]); return r.outputs[0]
    z = N("ShaderNodeMapRange"); z.inputs[1].default_value = -1; L(sp.outputs[2], z.inputs[0]); a = N("ShaderNodeBackground"); a.inputs[1].default_value = metal; L(ramp(z.outputs[0], [(0, (.10, .10, .10)), (.40, (.30, .30, .30)), (.49, (.02, .02, .022)), (.53, (.55, .55, .56)), (.66, (1, .99, .98)), (.80, (.60, .60, .60)), (1, (.28, .28, .29))]), a.inputs[0])
    # stones: big hard panels, and the dark shape of whoever is looking, which draws the star in the stone
    mp = N("ShaderNodeMapping"); mp.inputs["Rotation"].default_value = (.4, .3, .7 + seed); L(tc.outputs["Generated"], mp.inputs["Vector"]); v = N("ShaderNodeTexVoronoi"); v.inputs["Scale"].default_value = sc; L(mp.outputs[0], v.inputs["Vector"]); s = N("ShaderNodeSeparateColor"); L(v.outputs["Color"], s.inputs[0])
    dt = N("ShaderNodeVectorMath"); dt.operation = "DOT_PRODUCT"; dt.inputs[1].default_value = (0, -.961, .276); L(tc.outputs["Generated"], dt.inputs[0]); hd = N("ShaderNodeMapRange"); hd.inputs[1].default_value = .90; hd.inputs[2].default_value = .95; hd.inputs[3].default_value = 1; hd.inputs[4].default_value = .03; L(dt.outputs["Value"], hd.inputs[0])
    b = N("ShaderNodeBackground"); ml = N("ShaderNodeMath"); ml.operation = "MULTIPLY"; ml.inputs[1].default_value = fire; L(hd.outputs[0], ml.inputs[0]); L(ml.outputs[0], b.inputs[1]); L(ramp(s.outputs[0], [(.22, (.03, .033, .04)), (.26, (.50, .52, .56)), (.50, (.85, .87, .90)), (.72, (1, 1, 1)), (1, (1.0, .98, .95))]), b.inputs[0])
    lp = N("ShaderNodeLightPath"); m1 = N("ShaderNodeMixShader"); L(lp.outputs["Is Glossy Ray"], m1.inputs[0]); L(bg.outputs[0], m1.inputs[1]); L(a.outputs[0], m1.inputs[2]); m2 = N("ShaderNodeMixShader"); L(lp.outputs["Is Transmission Ray"], m2.inputs[0]); L(m1.outputs[0], m2.inputs[1]); L(b.outputs[0], m2.inputs[2]); L(m2.outputs[0], out.inputs[0])
def nacre():
    t = M["pearl"].node_tree; b = t.nodes["Principled BSDF"]
    for k, v in {"Roughness": .34, "Coat Weight": .8, "Coat Roughness": .10, "Specular IOR Level": .6, "Thin Film Thickness": 0., "Sheen Weight": .0, "Subsurface Weight": .0}.items(): b.inputs[k].default_value = v
    w = t.nodes.new("ShaderNodeLayerWeight"); w.inputs[0].default_value = .5; r = t.nodes.new("ShaderNodeValToRGB"); e = r.color_ramp; e.elements[0].position = 0; e.elements[0].color = (1.0, .90, .76, 1); e.elements[1].position = 1; e.elements[1].color = (.62, .66, .64, 1)
    for p, c in ((.35, (1.0, .81, .69)), (.62, (.95, .70, .63)), (.82, (.70, .72, .68))): e.elements.new(p).color = (*c, 1)
    t.links.new(w.outputs["Facing"], r.inputs[0]); t.links.new(r.outputs[0], b.inputs["Base Color"])
