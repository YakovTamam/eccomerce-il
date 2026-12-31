# python spoon.py scale spp row : a steel teaspoon, tip to the left. row 0 = a full spoon of sugar, 1 = half, 2 = empty
import sys; from stage import *; from bean import noise
k, spp, row = float(sys.argv[1]), int(sys.argv[2]), int(sys.argv[3]); S, cam = start(spp, 1); S.render.resolution_x, S.render.resolution_y = int(1200 * k), int(480 * k); SP = 6.0; e = math.radians(24); aim = Vector((1.75, 0, .22)); cam.location = aim + Vector((0, -16 * math.cos(e), 16 * math.sin(e))); cam.rotation_euler = (aim - cam.location).to_track_quat("-Z", "Y").to_euler(); cam.data.sensor_fit = "HORIZONTAL"; cam.data.lens = 36 * 16 / SP
def mat(c, r, m=0, **kw):
    q = bpy.data.materials.new("m"); q.use_nodes = True; b = q.node_tree.nodes["Principled BSDF"]; b.inputs["Base Color"].default_value = (*c, 1); b.inputs["Roughness"].default_value = r; b.inputs["Metallic"].default_value = m
    for a, v in kw.items(): b.inputs[a.replace("_", " ")].default_value = v
    return q
t = S.world.node_tree; N = t.nodes.new; g = N("ShaderNodeNewGeometry"); x = N("ShaderNodeSeparateXYZ"); t.links.new(g.outputs["Incoming"], x.inputs[0]); r = N("ShaderNodeValToRGB"); m = N("ShaderNodeMapRange"); m.inputs[1].default_value = -1; t.links.new(x.outputs[0], m.inputs[0]); t.links.new(m.outputs[0], r.inputs[0]); q = r.color_ramp.elements; q[0].color = (.5, .48, .45, 1); q[1].color = (.4, .38, .36, 1)
for p, c in ((.18, .7), (.30, .06), (.45, .05), (.55, .35), (.66, .06), (.80, .6)): z = q.new(p); z.color = (c, c * .96, c * .91, 1)
t.links.new(r.outputs[0], t.nodes["Background"].inputs[0]); t.nodes["Background"].inputs[1].default_value = .8
light(S, (-5, -2.5, 4.5), (0, 0, 0), 1.6, 420, (1, .97, .93), 5); light(S, (6.2, -1, 2.6), (1, 0, 0), .9, 300, (1, .98, .95), 5); light(S, (1, 2, 7), (1, 0, 0), 4, 300, (1, .95, .88)); light(S, (0, -8, 1), (0, 0, 0), 5, 120, (1, .95, .9), 3)
steel = mat((.78, .76, .73), .16, 1.); D, A, B = .34, 1.0, .64
def polar(nr, nt, z, mt, name, lim=1.):
    R, T = np.meshgrid(np.linspace(0, 1, nr), np.linspace(0, 2 * np.pi, nt, endpoint=False), indexing="ij"); X = A * R * lim * np.cos(T); Y = B * R * lim * np.sin(T) * (1 + .10 * np.cos(T)); Z = z(R * lim, X, Y); i = np.arange(X.size).reshape(X.shape); b = np.roll(i, -1, 1); return mesh(S, name, np.stack([X, Y, Z], -1).reshape(-1, 3), np.stack([i[:-1], i[1:], b[1:], b[:-1]], -1).reshape(-1, 4), mt)
bowl = polar(60, 200, lambda r, x, y: -D * (1 - r ** 2.2), steel, "bowl"); o = bowl.modifiers.new("t", "SOLIDIFY"); o.thickness = .045; o.offset = -1; o = bowl.modifiers.new("b", "BEVEL"); o.width = .012; o.segments = 3
# the handle: a flat bar that narrows at the neck, widens, and rises
s = np.linspace(0, 1, 140); px = .90 + 3.55 * s; pz = -.03 + .16 * np.sin(np.clip(s / .22, 0, 1) * np.pi / 2) + .50 * s ** 1.5; w = .085 + .17 * np.clip(1 - s / .10, 0, 1) ** 2 + .135 * np.clip((s - .15) / .85, 0, 1) ** 1.3; w = w * np.sqrt(np.clip(1 - np.clip((s - .955) / .045, 0, 1) ** 2, .0004, 1)); h = .055 - .015 * s; a = np.linspace(0, 2 * np.pi, 40, endpoint=False); sg = lambda v: np.sign(v) * np.abs(v) ** .7
V = np.stack([np.repeat(px[:, None], 40, 1), w[:, None] * sg(np.cos(a)), pz[:, None] + h[:, None] * sg(np.sin(a)) * np.minimum(1, w / .06)[:, None]], -1); i = np.arange(140 * 40).reshape(140, 40); b = np.roll(i, -1, 1); mesh(S, "handle", V.reshape(-1, 3), np.stack([i[:-1], b[:-1], b[1:], i[1:]], -1).reshape(-1, 4), steel)
if row < 2:   # sugar: a soft heap covered in thousands of small crystals
    lv, hp = ((-.015, .30), (-.13, .20))[row]; lim = (1 + lv / D) ** (1 / 2.2) * (.97 if row == 0 else 1.); sug = mat((.93, .92, .89), .42, Subsurface_Weight=.25, Specular_IOR_Level=.6)
    top = lambda r, x, y: lv + hp * np.clip(1 - (r / lim) ** 2, 0, 1) ** .85 + .035 * noise(np.column_stack([x.ravel(), y.ravel(), np.zeros(x.size)]), 4., 3 + row, 3).reshape(x.shape) * np.clip(1 - (r / lim) ** 6, 0, 1)
    polar(90, 260, top, sug, "sugar", lim); q = np.random.default_rng(4); n = 26000; rr = np.sqrt(q.random(n)) * lim; th = q.random(n) * 2 * np.pi; X, Y = A * rr * np.cos(th), B * rr * np.sin(th) * (1 + .10 * np.cos(th)); Z = top(rr, X, Y) + .004; C = np.array([[a, b, c] for a in (-1, 1) for b in (-1, 1) for c in (-1, 1)]) * .5; F = np.array([[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]]); sz = .012 + .016 * q.random(n); M = q.normal(size=(n, 3, 3)); M = np.linalg.qr(M)[0]
    P = np.einsum("nij,kj->nki", M, C) * sz[:, None, None] + np.stack([X, Y, Z], -1)[:, None]; o = mesh(S, "grains", P.reshape(-1, 3), (F[None] + np.arange(n)[:, None, None] * 8).reshape(-1, 4), sug); o.data.shade_flat()
S.render.filepath = f"{HERE}/spoon{row}.png"; bpy.ops.render.render(write_still=True); print("SPOON", row)
