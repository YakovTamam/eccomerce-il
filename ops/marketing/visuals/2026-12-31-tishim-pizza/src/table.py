# python table.py <out.png> <px wide> <spp> <work|hero>: the pizza maker's counter from above, blue handmade tiles, window light. 1 unit = 10 cm, the pizza lies at 0,0
import sys; OUT_, PX_, SP_, WHICH = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4]
sys.argv = ["pizza.py", "x", "64", "8", "0", ""]; src = open("pizza.py").read(); exec(src[:src.index("MODE = sys.argv")])
U, V, CX, CY = (13., 7.4, 1.6, 0.) if WHICH == "work" else (8.4, 5.4, .8, -.1); pi = math.pi
o.hide_render = True; h[:] = 0; rng = np.random.default_rng(6)
c = S.cycles; c.samples = SP_; c.adaptive_threshold = .03; S.render.threads_mode = "FIXED"; S.render.threads = 4; S.render.film_transparent = False; S.render.resolution_x = PX_; S.render.resolution_y = round(PX_ * V / U); cam.data.ortho_scale = U; cam.location = (CX, CY, 12); S.view_settings.look = "AgX - Medium High Contrast"
def nz(m, scale, amount, bump=0., dist=.01, stretch=(1, 1, 1), obj=True):
    t = m.node_tree; N_, K = t.nodes.new, t.links.new; b = t.nodes["Principled BSDF"]; c0 = np.array(b.inputs["Base Color"].default_value[:3]); g = N_("ShaderNodeTexCoord"); p = N_("ShaderNodeMapping"); p.inputs["Scale"].default_value = stretch; K(g.outputs["Object"], p.inputs[0]); n = N_("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = scale; n.inputs["Detail"].default_value = 8; n.inputs["Distortion"].default_value = .7; K(p.outputs[0], n.inputs["Vector"]); r = N_("ShaderNodeValToRGB"); e = r.color_ramp.elements; e[0].position, e[1].position = .32, .68; e[0].color = (*(c0 * (1 - amount)), 1); e[1].color = (*np.minimum(1, c0 * (1 + amount)), 1); K(n.outputs[0], r.inputs[0]); K(r.outputs[0], b.inputs["Base Color"])
    if bump: w = N_("ShaderNodeBump"); w.inputs["Strength"].default_value = bump; w.inputs["Distance"].default_value = dist; K(n.outputs[0], w.inputs["Height"]); K(w.outputs[0], b.inputs["Normal"])
    return m
def add(ob, m, bev=0, seg=3):
    ob.data.materials.append(m)
    if bev: d = ob.modifiers.new("b", "BEVEL"); d.width = bev; d.segments = seg
    bpy.ops.object.shade_smooth_by_angle(angle=.8); return ob
def box(a, b, m, bev=.03, rz=0, rx=0, ry=0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=[(p + q) / 2 for p, q in zip(a, b)]); k = bpy.context.object; k.scale = [abs(q - p) for p, q in zip(a, b)]; bpy.ops.object.transform_apply(location=False, rotation=False, scale=True); k.rotation_euler = (rx, ry, rz); return add(k, m, bev)
def spin(prof, at, m, n=128, rot=(0, 0, 0)):   # a turned thing
    a = np.linspace(0, 2 * pi, n, endpoint=False); P = np.array([[(r * math.cos(t), r * math.sin(t), z) for t in a] for r, z in prof]); I = np.arange(len(prof) * n).reshape(len(prof), n); A = np.roll(I, -1, 1); k = mesh(S, "spin", P.reshape(-1, 3), np.stack([I[:-1], A[:-1], A[1:], I[1:]], -1).reshape(-1, 4), m); k.modifiers.new("s", "SUBSURF").render_levels = 2; k.location = at; k.rotation_euler = rot; return k
# ---- tiles: each one its own blue, a little crooked, thick glaze
st = mat("stone", Base_Color=(.012, .030, .060, 1), Roughness=.34, Coat_Weight=.5, Coat_Roughness=.12); t = st.node_tree; N_, K = t.nodes.new, t.links.new; b = t.nodes["Principled BSDF"]; g = N_("ShaderNodeTexCoord")
def noise(sc, det=8, dis=0., src=None): n = N_("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = sc; n.inputs["Detail"].default_value = det; n.inputs["Distortion"].default_value = dis; K(src or g.outputs["Object"], n.inputs["Vector"]); return n
def ramp(n, *st_):
    r = N_("ShaderNodeValToRGB"); e = r.color_ramp.elements
    while len(e) < len(st_): e.new(.5)
    for q_, (p, c_) in zip(e, st_): q_.position = p; q_.color = (*c_, 1)
    K(n, r.inputs[0]); return r.outputs[0]
def over(f, A_, B_): m = N_("ShaderNodeMix"); m.data_type = "RGBA"; K(f, m.inputs[0]); [K(v, m.inputs[i]) if hasattr(v, "node") else setattr(m.inputs[i], "default_value", (*v, 1)) for i, v in ((6, A_), (7, B_))]; return m.outputs[2]
ground = ramp(noise(.7, 12, 1.0).outputs[0], (.26, (.030, .0125, .0055)), (.50, (.066, .029, .0130)), (.76, (.125, .060, .028)))
def vein(sc, dis, w_, off, k_):   # a line where the noise crosses its middle: thin, long, broken
    p = N_("ShaderNodeMapping"); p.inputs["Location"].default_value = (off, off * .7, 0); p.inputs["Rotation"].default_value = (0, 0, .6); p.inputs["Scale"].default_value = (1, .42, 1); K(g.outputs["Object"], p.inputs[0]); n = noise(sc, 9, dis, p.outputs[0]); m = ramp(n.outputs[0], (.5 - w_, (0, 0, 0)), (.5, (k_,) * 3), (.5 + w_ * 1.7, (0, 0, 0))); br = ramp(noise(.5, 4, 0, p.outputs[0]).outputs[0], (.46, (0, 0, 0)), (.60, (1, 1, 1))); x = N_("ShaderNodeMath"); x.operation = "MULTIPLY"; K(m, x.inputs[0]); K(br, x.inputs[1]); return x.outputs[0]
c_ = over(vein(.22, .5, .022, 3, .30), ground, (.24, .135, .070)); c_ = over(vein(.24, .45, .0035, 11, .9), c_, (.66, .54, .38)); c_ = over(vein(.30, .5, .0022, 27, .8), c_, (.50, .33, .17)); K(c_, b.inputs["Base Color"]); K(ramp(noise(3, 8).outputs[0], (.3, (.26,) * 3), (.7, (.44,) * 3)), b.inputs["Roughness"])
box((-16, -12, -.4), (18, 12, 0), st, 0)
# ---- flour: thin dust where the dough was worked, thicker in a ring around it
fl = bpy.data.materials.new("flour"); fl.use_nodes = True; t = fl.node_tree; b = t.nodes["Principled BSDF"]; b.inputs["Base Color"].default_value = (.84, .80, .72, 1); b.inputs["Roughness"].default_value = 1; at = t.nodes.new("ShaderNodeAttribute"); at.attribute_name = "col"; sp = t.nodes.new("ShaderNodeSeparateColor"); t.links.new(at.outputs["Color"], sp.inputs[0]); t.links.new(sp.outputs[0], b.inputs["Alpha"])
n = 1300; gx, gy = np.meshgrid(np.linspace(-3.6, 3.6, n), np.linspace(-3.6, 3.6, n)); q = np.random.default_rng(3); fr = np.hypot(*np.meshgrid(np.fft.fftfreq(n, 7.2 / n), np.fft.fftfreq(n, 7.2 / n)))
def fld(s): k = np.fft.ifft2(np.fft.fft2(q.normal(0, 1, (n, n))) * np.exp(-(fr * s) ** 2)).real; return k / k.std()
rr = np.hypot(gx, gy * 1.04) + .13 * fld(.9); gr = fld(.011); body = np.exp(-((rr - 1.62) / .26) ** 2) * np.clip(.42 + .30 * fld(.5), 0, 1) + .10 * np.exp(-((rr - 1.9) / .6) ** 2); a = np.clip(body * (.55 + .34 * gr) + np.clip(gr - 2.5 + 1.1 * body, 0, 1) * np.exp(-((rr - 1.8) / .75) ** 2), 0, .8)   # sifted: a film of grains, gone at its edge
a = a * (.42 if WHICH == 'hero' else .85)
mesh(S, "flour", np.column_stack([gx.ravel(), gy.ravel(), np.full(n * n, .006)]), grid(n, n), fl, np.repeat(a.reshape(-1, 1), 3, 1))
# ---- props
red = nz(mat("red", .25, (.08, .01, .005), Base_Color=(.46, .018, .010, 1), Roughness=.16, Coat_Weight=.7, Coat_Roughness=.04), 1.2, .12); stem = nz(mat("stem", Base_Color=(.07, .13, .022, 1), Roughness=.6), 8, .3)
def tube(P, r, m):
    d = bpy.data.curves.new("t", "CURVE"); d.dimensions = "3D"; d.bevel_depth = r; d.bevel_resolution = 5; s_ = d.splines.new("NURBS"); s_.points.add(len(P) - 1); s_.use_endpoint_u = True; [setattr(p, "co", (*v, 1)) for p, v in zip(s_.points, P)]; d.materials.append(m); k = bpy.data.objects.new("t", d); S.collection.objects.link(k); return k
def cherry(x, y, r, seed):
    w = np.random.default_rng(seed); bpy.ops.mesh.primitive_uv_sphere_add(radius=r, segments=64, ring_count=32, location=(x, y, r * .93)); k = bpy.context.object; k.scale = (1, 1, .93); add(k, red); tx, ty = w.uniform(-.5, .5, 2); d = Vector((tx, ty, 1)).normalized(); top = Vector((x, y, r * .93)) + d * r * .95
    for i in range(5): an = i * 2 * pi / 5 + w.uniform(-.2, .2); e = Vector((math.cos(an), math.sin(an), 0)); tube([top, top + e * r * .35 + d * r * .12, top + e * r * .75 + d * r * (.02 + w.uniform(-.1, .15))], r * .055, stem)
    return top, d
def vine(x, y, yaw, nn, seed):
    w = np.random.default_rng(seed); pts = []
    for i in range(nn):
        u = i * .36; sd = (-1) ** i * .22; px, py = x + u * math.cos(yaw) - sd * math.sin(yaw), y + u * math.sin(yaw) + sd * math.cos(yaw); r = w.uniform(.20, .235); top, d = cherry(px, py, r, seed + i); mx, my = x + u * math.cos(yaw), y + u * math.sin(yaw); pts.append((mx, my, .47 + w.uniform(-.03, .03))); tube([top, top + d * .09, (mx, my, .47)], .017, stem)
    a0, a1 = pts[0], pts[-1]; tube([(a0[0] - .3 * math.cos(yaw), a0[1] - .3 * math.sin(yaw), .40), *pts, (a1[0] + .25 * math.cos(yaw + .3), a1[1] + .25 * math.sin(yaw + .3), .42)], .024, stem)
def sprig(x, y, s, seed, n_=6):
    w = np.random.default_rng(seed); a0 = w.uniform(0, 6.28)
    for i in range(n_): an = a0 + i * 2.4; d = .30 * s * (.5 + i / n_); leaf(x + d * math.cos(an), y + d * math.sin(an), an, s * w.uniform(.65, 1.0), seed * 10 + i); bpy.context.view_layer.update(); k = [z for z in S.collection.objects if z.name.startswith("leaf")][-1]; k.location.z = .05 + .05 * (n_ - i)
wood = nz(mat("wood", Base_Color=(.40, .205, .085, 1), Roughness=.45, Coat_Weight=.2, Coat_Roughness=.3), 1.3, .36, .2, .02, (.5, 6, 6)); steel = mat("steel", Metallic=1., Base_Color=(.62, .60, .57, 1), Roughness=.24); glass = mat("glass", Base_Color=(.62, .60, .10, 1), Roughness=.02, IOR=1.47); glass.node_tree.nodes["Principled BSDF"].inputs["Transmission Weight"].default_value = 1
linen = nz(mat("linen", Base_Color=(.80, .74, .62, 1), Roughness=.95), 60, .10, .25, .004)
def cloth(x, y, yaw, w_, l_):
    m_ = 220; u, v = np.meshgrid(np.linspace(-1, 1, m_), np.linspace(-1, 1, m_)); z = .05 + .085 * np.sin(5.2 * u + 1.3 * v + .8 * np.sin(2 * v)) * (.6 + .4 * np.cos(2.2 * v)) + .05 * np.sin(9 * u - 2 * v) + .03 * np.sin(3 * v + 4 * u); z = np.maximum(z, .0) + .02; X_ = u * w_ * (1 + .05 * np.sin(4 * v)) + .05 * np.sin(6 * v); Y_ = v * l_ + .05 * np.sin(5 * u); k = mesh(S, "cloth", np.column_stack([X_.ravel(), Y_.ravel(), z.ravel()]), grid(m_, m_), linen); k.location = (x, y, 0); k.rotation_euler = (0, 0, yaw); k.modifiers.new("s", "SOLIDIFY").thickness = .02
def pin(x, y, yaw): cyl_ = [(.0, -2.0), (.10, -1.98), (.13, -1.8), (.09, -1.45), (.10, -1.36), (.235, -1.34), (.25, -1.28), (.25, 1.28), (.235, 1.34), (.10, 1.36), (.09, 1.45), (.13, 1.8), (.10, 1.98), (0, 2.0)]; spin(cyl_, (x, y, .25), wood, rot=(pi / 2, 0, yaw))
def garlic_(x, y, seed):
    w = np.random.default_rng(seed); g = nz(mat("garlic", .2, Base_Color=(.80, .74, .66, 1), Roughness=.5), 3, .10, .2, .02, (1, 1, .2)); a = np.linspace(0, 2 * pi, 96, endpoint=False); pr = [(.02, 0), (.26, .02), (.36, .14), (.34, .27), (.20, .40), (.07, .47), (.05, .62), (.0, .63)]; P = np.array([[(r * (1 + .07 * abs(math.sin(4 * t)) * (z < .42)) * math.cos(t), r * (1 + .07 * abs(math.sin(4 * t)) * (z < .42)) * math.sin(t), z) for t in a] for r, z in pr]); I = np.arange(len(pr) * 96).reshape(len(pr), 96); A = np.roll(I, -1, 1); k = mesh(S, "gar", P.reshape(-1, 3), np.stack([I[:-1], A[:-1], A[1:], I[1:]], -1).reshape(-1, 4), g); k.modifiers.new("s", "SUBSURF").render_levels = 2; k.location = (x, y, 0); k.rotation_euler = (.3, .15, w.uniform(0, 6)); k.scale = (.85,) * 3
b_ = linen.node_tree; w_n = b_.nodes.new("ShaderNodeTexCoord"); sx = b_.nodes.new("ShaderNodeSeparateXYZ"); b_.links.new(w_n.outputs["Object"], sx.inputs[0]); rp = b_.nodes.new("ShaderNodeValToRGB"); rp.color_ramp.interpolation = "CONSTANT"; e_ = rp.color_ramp.elements; e_[0].color = (0, 0, 0, 1); e_[1].position = .80; e_[1].color = (1, 1, 1, 1)
for p_, v_ in ((.84, 0), (.87, 1), (.885, 0)): z_ = e_.new(p_); z_.color = (v_,) * 3 + (1,)
b_.links.new(sx.outputs[0], rp.inputs[0]); mx = b_.nodes.new("ShaderNodeMix"); mx.data_type = "RGBA"; bs = b_.nodes["Principled BSDF"]; old_ = bs.inputs["Base Color"].links[0].from_socket; b_.links.new(rp.outputs[0], mx.inputs[0]); b_.links.new(old_, mx.inputs[6]); mx.inputs[7].default_value = (.30, .035, .02, 1); b_.links.new(mx.outputs[2], bs.inputs["Base Color"])
def bottle(x, y, yaw):   # oil, lying light through it
    spin([(0, 0), (.38, 0), (.42, .05), (.42, .3), (.40, .9), (.20, 1.25), (.13, 1.35), (.12, 1.8), (.15, 1.82), (.15, 1.9), (0, 1.9)], (x, y, 0), glass); spin([(0, 1.85), (.11, 1.85), (.11, 2.1), (0, 2.1)], (x, y, 0), nz(mat("cork", Base_Color=(.52, .33, .17, 1), Roughness=.9), 12, .3))
def board(x, y, yaw, w_, l_): box((x - w_, y - l_, 0), (x + w_, y + l_, .14), wood, .06, yaw)
if WHICH == "hero":
    cloth(-2.6, 2.1, .7, 1.2, .9); vine(2.45, -1.55, .22, 5, 3); sprig(1.95, -1.75, .62, 4, 6); garlic_(4.35, -1.75, 1)
else:
    pin(5.9, 1.9, -pi / 2 + .12); vine(5.1, -2.35, .25, 6, 3); sprig(4.35, -2.3, .6, 4, 6); cloth(-4.2, 2.6, .4, 1.5, 1.1); garlic_(-3.9, -2.5, 1); garlic_(-4.6, -2.0, 2); sprig(1.3, 3.0, .6, 9, 5)
# ---- a window to the upper left with leaves outside it
d = bpy.data.lights.new("sun", "SUN"); d.energy = 9.5; d.angle = math.radians(1.5); d.color = (1, .90, .74); k = bpy.data.objects.new("sun", d); S.collection.objects.link(k); D = Vector((-4.6, 3.8, 5.0)); k.rotation_euler = (-D).to_track_quat("-Z", "Y").to_euler()
dark = mat("dark", Base_Color=(.1, .1, .1, 1)); right = D.cross(Vector((0, 0, 1))).normalized(); upv = right.cross(D.normalized()); ctr = D.normalized() * 22
def card(u, v, w_, h_, a=0):
    bpy.ops.mesh.primitive_plane_add(size=1); k = bpy.context.object; k.data.materials.append(dark); M = Matrix((right, upv, D.normalized())).transposed().to_4x4(); k.matrix_world = Matrix.Translation(ctr + right * u + upv * v) @ M @ Matrix.Rotation(a, 4, "Z") @ Matrix.Diagonal((w_, h_, 1, 1)); k.visible_camera = k.visible_glossy = k.visible_diffuse = False
for u in (-5.2, -2.35, 2.35, 5.2): card(u * -1, 0, .22, 30)
for v in (-3.3, 2.6): card(0, v, 40, .20)
w = np.random.default_rng(12)
for _ in range(90): card(w.normal(3.6, 1.6), w.normal(1.9, 1.3), w.uniform(.12, .3), w.uniform(.5, .9), w.uniform(0, 6))
S.world.node_tree.nodes["Background"].inputs[0].default_value = (.62, .76, 1, 1); S.world.node_tree.nodes["Background"].inputs[1].default_value = .38
light(S, (-5.5, 4.5, 5), (0, 0, 0), 3, 120, (1, .90, .76)).visible_glossy = False; light(S, (5, 3, 6), (1, 0, 0), 4, 30, (.9, .95, 1)).visible_glossy = False
light(S, (-7.5, -3.5, 1.6), (0, 0, 0), 3, 420, (1, .42, .12), 2).visible_glossy = True
S.render.filepath = os.path.abspath(OUT_); bpy.ops.render.render(write_still=True); print("DONE")
