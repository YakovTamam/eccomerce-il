import os
from st import *
rng = np.random.default_rng(12); sin, cos = math.sin, math.cos; Tr = lambda x, y, z=0: Matrix.Translation((x, y, z)); R = lambda a, x: Matrix.Rotation(a, 4, x)
S3 = lambda x, y, z: Matrix.Diagonal((x, y, z, 1)); I4 = Matrix.Identity(4); bell = lambda a, c, w: math.exp(-(((a - c + .5) % 1 - .5) / w) ** 2)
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
def eb(r, m, mt, sc=(1, 1, 1), n=56): return ball("b", r, m, mt @ S3(*sc), n)
def rbox(w, d, h, m, mt, r=.5, sg=5): o = mesh("box", [(x * w / 2, y * d / 2, z * h) for z in (0, 1) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))], [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], m, smooth=60, mat=mt); q = o.modifiers.new("b", "BEVEL"); q.width = r; q.segments = sg; return o
def disc(r, h, m, mt, e=.14, n=64): return lathe("disc", [(0, 0), (r - e, 0), (r, e), (r, h - e), (r - e, h), (0, h)], m, n=n, mat=mt, smooth=50)
