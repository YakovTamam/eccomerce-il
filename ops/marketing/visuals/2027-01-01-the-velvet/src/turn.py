# python turn.py <piece> [px] [spp] [angles...]: the piece in the air, turned. Writes <piece>_<i>.webp (white metal) and _m.webp (where the metal is)
import sys, os, time; from gems import *; from trace import *; from PIL import Image
n, PX, SP = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]); ANG = [float(a) for a in sys.argv[4:]] or [-40 + 4 * i for i in range(21)]; todo = [i for i in range(len(ANG)) if not os.path.exists(f"out/{n}_{i}_m.png")]
if not todo: sys.exit()
reset(); setup()
for k, c in (("diamond", (.75, .77, .8)), ("ruby", (.5, .01, .05))): bpy.data.materials.remove(M[k]); principled(k, **{"Base Color": (*c, 1), "Metallic": 1., "Roughness": .15})
f, k = P[n]; f(); I = bpy.context.scene; M0 = {"hang": Matrix.Rotation(pi / 2, 4, "X"), "flat": Matrix.Rotation(.42, 4, "X")}.get(k, Matrix()); box()
for o in objs(): o.matrix_world = M0 @ o.matrix_world
a, b, V = box(); c = Vector((a + b) / 2); V = V - np.array(c); R = np.hypot(V[:, 0], V[:, 1]).max(); E = math.radians(16); span = 2 * max(R, abs(V[:, 2] * math.cos(E)).max() + R * math.sin(E) * .6) * 1.06; CL = n in ('d_neck', 'r_neck')
if CL: span = 3.3; c = c + Vector((0, 0, a[2] + span / 2 * .86 - (a[2] + b[2]) / 2))
piv = link(bpy.data.objects.new("piv", None))
for o in objs(): o.matrix_world = Matrix.Translation(-c) @ o.matrix_world; o.parent = piv
d = span * 2.6; scene(PX, PX, SP, (0, -d * math.cos(E), d * math.sin(E)), (0, 0, 0), 36 * d / span, dn=True); I.render.threads = 1; I.render.film_transparent = True; I.view_settings.view_transform = "Standard"; I.view_settings.look = "None"; I.render.image_settings.color_mode = "RGBA"; I.render.use_persistent_data = True; I.cycles.max_bounces = 6
lights(1.05, (0, 0, 0), max(.5, span / 5)); sky(1.65); nacre(); I.world.node_tree.nodes["Background"].inputs[1].default_value = .5; t = time.time(); real = [(me, me.materials[0], me.materials[0].name.split(".")[0]) for me in {o.data.name: o.data for o in objs()}.values()]; G = [o for o in objs() if o.data.materials[0].name.split(".")[0] in ("diamond", "ruby")]
def em(nm, v): m = bpy.data.materials.new(nm); m.use_nodes = True; q = m.node_tree; q.nodes.clear(); e = q.nodes.new("ShaderNodeEmission"); e.inputs[0].default_value = (*v, 1); q.links.new(e.outputs[0], q.nodes.new("ShaderNodeOutputMaterial").inputs[0]); return m
ID = dict(white=em("r", (1, 0, 0)), diamond=em("g", (0, 1, 0)), ruby=em("g2", (0, 1, 0)), pearl=em("b", (0, 0, 1)))
def rd(fn, flt): I.render.image_settings.file_format = "OPEN_EXR" ; shoot(fn); i = bpy.data.images.load(os.path.abspath(fn)); i.colorspace_settings.name = "Non-Color"; q = np.empty(PX * PX * 4, "f4"); i.pixels.foreach_get(q); bpy.data.images.remove(i); os.remove(fn); return q.reshape(PX, PX, 4)[::-1]
film = lambda x: np.clip(np.where(x < .5, x, .5 + .5 * (1 - np.exp(-(x - .5) / .5))), 0, 1); srgb = lambda c: np.where(c < .0031308, c * 12.92, 1.055 * np.maximum(c, 1e-6) ** (1 / 2.4) - .055); u8 = lambda x: (x * 255 + .5).clip(0, 255).astype("u1")
for i in todo:
    piv.rotation_euler = (0, 0, math.radians(ANG[i])); bpy.context.view_layer.update(); I.cycles.samples = SP; I.cycles.use_denoising = True
    for me, m, _ in real: me.materials[0] = m
    t0 = time.time(); A = rd(f"out/{n}_{i}.exr", 1); I.cycles.samples = 12; I.cycles.use_denoising = False
    for me, _, nm in real: me.materials[0] = ID[nm]
    B = rd(f"out/{n}_{i}_i.exr", 1); t1 = time.time(); al = np.clip(A[..., 3:], 0, 1); rgb = A[..., :3]
    if G:
        S = [(*face_planes(o.data, o.matrix_world), o.data.materials[0].name) for o in G]; S = [(N, D, V, "ruby" if nm == "g2" else "d") for N, D, V, nm in S]; q, cov = draw(S, I.camera.matrix_world, PX, span / 2 / d); g = np.clip(B[..., 1:2], 0, 1); al = np.maximum(al, np.clip(B[..., 3:], 0, 1)); other = np.clip(1 - g / np.maximum(al, 1e-4), 0, 1); rgb = rgb * other + q / np.maximum(cov, 1e-3) * g * (cov > .01)
    print("P", round(t1 - t0, 1), round(time.time() - t1, 1)); c_ = rgb / np.maximum(al, 1e-3); Image.fromarray(u8(np.concatenate([srgb(film(c_)), al], 2))).save(f"out/{n}_{i}.png"); Image.fromarray(u8(np.clip(B[..., 0] / np.maximum(al[..., 0], 1e-3), 0, 1) * (al[..., 0] > .004))).save(f"out/{n}_{i}_m.png")
print("T", n, round((time.time() - t) / len(todo), 1))
