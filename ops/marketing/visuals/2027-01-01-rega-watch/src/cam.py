import sys, os
from watch import *
EL, RZ = math.radians(48), math.radians(-16)
def stage(W, H, px_cm, SP, cx=0., cy=0.):            # an orthographic camera over the bench; (cx, cy) is the picture's middle in screen cm
    reset(); mats(); d = Vector((0, -math.cos(EL), math.sin(EL))); up = Vector((0, math.sin(EL), math.cos(EL))); scene(W, H, SP, tuple(d * 60), (0, 0, 0), 50); S = bpy.context.scene; c = S.camera; c.data.type = "ORTHO"; c.data.ortho_scale = max(W, H) / px_cm; c.location = d * 60 + Vector((1, 0, 0)) * cx + up * cy
    S.render.resolution_x, S.render.resolution_y = W, H; S.render.film_transparent = True; S.render.threads = int(os.environ.get("CYT", 4)); studio(.5, sc=1.1); light(S); return S
def light(S):
    area(9, 9, (-16, 15, 15), (0, 0, 0), 5200, (.80, .89, 1)); area(1.4, 1.4, (11, 9, 15), (0, 0, 0), 1900, (1, .74, .45)); area(14, 2., (0, -18, 13), (0, 0, 0), 420, (1, .93, .84)); area(1.2, 9, (-9, -2, 16), (0, 0, 0), 420, (1, .97, .92))
def turn(obs): X = Matrix.Rotation(RZ, 4, "Z"); [setattr(o, "matrix_world", X @ o.matrix_world) for o in obs if o.parent is None]
