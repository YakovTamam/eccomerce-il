# python room.py <px wide> <spp>: the hall by the front door, seen by the very camera of the bags (no perspective, so it can grow and shrink with them)
import sys, math, numpy as np; from t import scene; import bpy; from mathutils import Vector
PX, SP = int(sys.argv[1]), int(sys.argv[2]); U, V = 20., 14.; S = scene(SP, PX, U, 1.75); pi = math.pi; rng = np.random.default_rng(4)
for o in [o for o in S.objects if o.type == "LIGHT"]: bpy.data.objects.remove(o)
def mat(n, c, r=.6, **k):
    m = bpy.data.materials.new(n); m.use_nodes = True; b = m.node_tree.nodes["Principled BSDF"]; b.inputs["Base Color"].default_value = (*c, 1); b.inputs["Roughness"].default_value = r
    for a, v in k.items(): b.inputs[a.replace("_", " ")].default_value = v
    return m
def noisy(m, scale, amount, bump, dist, stretch=(1, 1, 1), detail=8):
    t = m.node_tree; N, L = t.nodes.new, t.links.new; b = t.nodes["Principled BSDF"]; c = np.array(b.inputs["Base Color"].default_value[:3]); g = N("ShaderNodeTexCoord"); p = N("ShaderNodeMapping"); p.inputs["Scale"].default_value = stretch; L(g.outputs["Object"], p.inputs[0]); n = N("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = scale; n.inputs["Detail"].default_value = detail; n.inputs["Distortion"].default_value = .8; L(p.outputs[0], n.inputs["Vector"]); r = N("ShaderNodeValToRGB"); e = r.color_ramp.elements; e[0].position, e[1].position = .32, .68; e[0].color = (*(c * (1 - amount)), 1); e[1].color = (*np.minimum(1, c * (1 + amount)), 1); L(n.outputs[0], r.inputs[0]); L(r.outputs[0], b.inputs["Base Color"]); u = N("ShaderNodeBump"); u.inputs["Strength"].default_value = bump; u.inputs["Distance"].default_value = dist; L(n.outputs[0], u.inputs["Height"]); L(u.outputs[0], b.inputs["Normal"]); return m
def box(a, b, m, bev=.03, rot=None):
    bpy.ops.mesh.primitive_cube_add(size=1, location=[(p + q) / 2 for p, q in zip(a, b)]); o = bpy.context.object; o.scale = [abs(q - p) for p, q in zip(a, b)]; bpy.ops.object.transform_apply(location=False, rotation=False, scale=True); d = o.modifiers.new("b", "BEVEL"); d.width = bev; d.segments = 3; o.data.materials.append(m); bpy.ops.object.shade_smooth_by_angle(angle=.6); return o
def cyl(a, b, r, m, n=32):
    a, b = Vector(a), Vector(b); bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=(b - a).length, location=(a + b) / 2, vertices=n); o = bpy.context.object; o.rotation_euler = (b - a).to_track_quat("Z", "Y").to_euler(); d = o.modifiers.new("b", "BEVEL"); d.width = min(.03, r * .3); d.segments = 2; o.data.materials.append(m); bpy.ops.object.shade_smooth_by_angle(angle=.6); return o
wall = noisy(mat("wall", (.36, .47, .20), .85), .55, .10, .25, .05); panel = noisy(mat("panel", (.30, .40, .165), .5), .5, .05, .05, .02); oak = noisy(mat("oak", (.50, .27, .115), .42, Coat_Weight=.25, Coat_Roughness=.25), 1.1, .30, .18, .02, (.35, 5, 5)); brass = mat("brass", (.80, .55, .24), .22, Metallic=1.)
B, F = 1.95, -3.6 # the wall, the front of the bench
# bench of four boards, each its own piece of wood
ys = np.linspace(F, B - .12, 5)
for i in range(4):
    for x0, x1 in (((-22, 4.6), (4.64, 24)) if i % 2 else ((-22, -7.4), (-7.36, 24))): box((x0, ys[i] + .025, -.42), (x1, ys[i + 1] - .025, 0), oak, .05)
box((-22, F + .3, -1.6), (24, F + .55, -.42), oak); floor = noisy(mat("floor", (.58, .50, .40), .5), .8, .12, .08, .02)
for i in range(-6, 7):
    for j in range(-6, 1): box((i * 5.0 - 2.4, j * 5.0 - 2.4, -4.7), (i * 5.0 + 2.55, j * 5.0 + 2.55, -4.5), floor, .05)
# the wall: panelling below, a rail with hooks, plaster above
box((-26, B, -5), (26, B + .5, 30), wall, .01)
for i in range(-26, 27): box((i * 1.0 + .02, B - .10, -.4), (i * 1.0 + .98, B + .1, 2.5), panel, .05)
box((-26, B - .22, 2.5), (26, B + .1, 2.8), panel, .06); box((-9, B - .2, 4.35), (4.7, B + .1, 5.1), oak, .06)
for x in (-6.6, -4.3, -2.0, .3, 2.0, 3.9): cyl((x, B - .2, 4.7), (x, B - .8, 4.78), .11, brass); cyl((x, B - .76, 4.78), (x, B - .93, 4.8), .22, brass)
# things of the house: a straw hat on a hook, a linen coat, keys bowl, letters, a plant in a clay pot
straw = noisy(mat("straw", (.74, .55, .28), .8), 9, .25, .6, .03); band = mat("band", (.10, .13, .07), .7)
def lathe(P, m, M, n=72):
    P = np.array(P, "f8"); a = np.linspace(0, 2 * pi, n, endpoint=False); v = np.stack([np.outer(P[:, 0], np.cos(a)), np.outer(P[:, 0], np.sin(a)), np.repeat(P[:, 1:2], n, 1)], 2).reshape(-1, 3); v = [tuple(M @ Vector(q)) for q in v]; f = [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(len(P) - 1) for j in range(n)]; d = bpy.data.meshes.new("l"); d.from_pydata(v, [], f); d.materials.append(m); d.shade_smooth(); o = bpy.data.objects.new("l", d); S.collection.objects.link(o); return o
from mathutils import Matrix
H = Matrix.Translation((2.0, B - .42, 4.0)) @ Matrix.Scale(.60, 4) @ Matrix.Rotation(math.radians(82), 4, "X"); lathe([(0, 1.15), (.7, 1.13), (1.0, 1.0), (1.1, .6), (1.14, .1), (1.3, 0), (2.0, -.05), (2.3, .04), (2.3, 0), (1.3, -.05)], straw, H); lathe([(1.13, .12), (1.16, .14), (1.13, .48), (1.10, .5)], band, H)
clay = noisy(mat("clay", (.60, .25, .13), .8), 3, .12, .1, .02); lathe([(0, 0), (1.0, 0), (1.3, 2.1), (1.45, 2.1), (1.48, 2.5), (1.32, 2.5), (1.25, 2.2), (0, 2.1)], clay, Matrix.Translation((-3.35, .75, 0)) @ Matrix.Scale(.72, 4))
leaf = noisy(mat("leaf", (.055, .17, .035), .38), 2, .3, .1, .02); leaf.node_tree.nodes["Principled BSDF"].inputs["Subsurface Weight"].default_value = .0
for k in range(34):
    az = k * 2.4; ln = 3.0 + 1.9 * rng.random(); el = .55 + .8 * rng.random(); t = np.linspace(0, 1, 16); r = ln * np.sin(t * (pi / 2 - el * .5)) * .75; z = 2.2 + ln * (t * el * 1.15 - .55 * t ** 2.6); w = .42 * np.sin(np.clip(t * .97 + .03, 0, 1) * pi) ** .8; d = np.array((math.cos(az), math.sin(az) * .62)); s = np.array((-math.sin(az), math.cos(az))); v, f = [], []
    for i in range(16):
        for q, up in ((-1, .16), (0, 0), (1, .16)): v.append((-3.35 + .72 * (d[0] * r[i] + s[0] * w[i] * q), .75 + .72 * min(d[1] * r[i] + s[1] * w[i] * q, 1.4), .72 * (z[i] + up * w[i] * 2)))
    for i in range(15):
        for q in (0, 1): a = i * 3 + q; f.append((a, a + 1, a + 4, a + 3))
    m_ = bpy.data.meshes.new("lf"); m_.from_pydata(v, [], f); m_.materials.append(leaf); m_.shade_smooth(); o = bpy.data.objects.new("lf", m_); S.collection.objects.link(o)
paper = mat("paper", (.85, .80, .70), .9)
for i, (x, y, a, c) in enumerate(((3.9, -.9, .35, paper), (4.3, -1.05, .05, paper))): o = box((x - .8, y - .55, .02 + i * .05), (x + .8, y + .55, .05 + i * .05), c, .01); o.rotation_euler.z = a
# morning sun through the panes of the front door, which stands out of the picture; soft light from the house
d = bpy.data.lights.new("sun", "SUN"); d.energy = 7.5; d.color = (1, .80, .54); d.angle = .012; o = bpy.data.objects.new("sun", d); S.collection.objects.link(o); D = Vector((.72, .62, -.60)).normalized(); o.rotation_euler = D.to_track_quat("-Z", "Y").to_euler()
fr = mat("fr", (.1, .1, .1)); q0 = Vector((0, 0, 3)) - D * 30; X = Vector((D.y, -D.x, 0)).normalized(); Y = X.cross(D).normalized()
def shade(a, b, c, e): # a board in the plane across the sun, so only the panes let light in
    v = [q0 + X * p + Y * q for p, q in ((a, c), (b, c), (b, e), (a, e))]; m_ = bpy.data.meshes.new("s"); m_.from_pydata([tuple(p) for p in v], [], [(0, 1, 2, 3)]); m_.materials.append(fr); k = bpy.data.objects.new("s", m_); S.collection.objects.link(k); k.visible_camera = k.visible_glossy = k.visible_diffuse = False
xs = [-80, -9.2, -5.6, -5.2, -1.6, -1.2, 2.4, 2.8, 6.4, 80]; zs = [-80, -5.2, -.6, -.2, 4.4, 4.8, 9.4, 80]
for i in range(0, len(xs) - 1, 2): shade(xs[i], xs[i + 1], -80, 80)
for j in range(0, len(zs) - 1, 2): shade(-80, 80, zs[j], zs[j + 1])
def area(at, to, size, e, c): l = bpy.data.lights.new("a", "AREA"); l.energy = e; l.size = size; l.color = c; o = bpy.data.objects.new("a", l); S.collection.objects.link(o); o.location = at; o.rotation_euler = (Vector(to) - Vector(at)).to_track_quat("-Z", "Y").to_euler(); o.visible_camera = False
area((-14, -14, 16), (0, 0, 2), 12, 2600, (1, .95, .88)); area((18, -10, 12), (4, 0, 2), 10, 900, (.86, .93, 1))
OUT = "out/room.png"
if len(sys.argv) > 3: # the same room with a bag nobody sees: only its shadow stays
    from bags import Bag
    OUT = f"out/rs_{sys.argv[3]}.png"
    if sys.argv[3] != "none":
        k, t = sys.argv[3].split("_"); b = Bag(S, k, float(t))
        for m in b.tinted: m.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (.36, .13, .045, 1)
        for o in b.near + b.far + b.lid: o.visible_camera = o.visible_glossy = False
S.render.film_transparent = False; S.render.resolution_x, S.render.resolution_y = PX, round(PX * V / U); S.render.threads_mode = "FIXED"; S.render.threads = 4; im = S.render.image_settings; im.file_format = "PNG"; im.color_mode = "RGB"; im.color_depth = "8"; S.render.filepath = OUT; S.camera.data.ortho_scale = U; print("view", S.view_settings.view_transform, S.camera.location, S.camera.data.type); bpy.ops.render.render(write_still=True)
