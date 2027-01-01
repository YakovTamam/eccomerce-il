# One camera for everything that belongs to the cone: orthographic, a little from above, so that one picture of a scoop fits every place.
import sys; sys.path.insert(0, "."); from stage import *; import gelato as g, items as I
TILT = math.radians(9); PPU = 200   # pixels of a 1080 high picture for one unit (a scoop's radius)
def setup(w, h, at=(0, 0, 0), spp=48, k=1., tilt=TILT, ppu=PPU):
    S, cam = start(spp); S.render.resolution_x, S.render.resolution_y = int(w * k), int(h * k); S.render.film_transparent = True; cam.data.type = "ORTHO"; cam.data.sensor_fit = "VERTICAL"; cam.data.ortho_scale = h / ppu; d = Vector((0, -math.cos(tilt), math.sin(tilt))); cam.location = Vector(at) + d * 30; cam.rotation_euler = (-d).to_track_quat("-Z", "Y").to_euler()
    S.world.node_tree.nodes["Background"].inputs[0].default_value = (1, .97, .93, 1); S.world.node_tree.nodes["Background"].inputs[1].default_value = .50
    light(S, (-5, -5, 6), (0, 0, .2), 3, 900, (1, .96, .90)); light(S, (6, -3, 2), (0, 0, 0), 3, 220, (1, .93, .88)); light(S, (2, 6, 5), (0, 0, .5), 3, 480); return S, cam
def save(S, p): S.render.filepath = os.path.abspath(p); bpy.ops.render.render(write_still=True)
def wipe(obs):
    for o in obs: bpy.data.objects.remove(o, do_unlink=True)
    for b in (bpy.data.meshes, bpy.data.materials):
        for x in list(b):
            if not x.users: b.remove(x)
