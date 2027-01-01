# The room with the window. One fixed camera. usage as a module: R = Room(k, spp); R.sun(path, i) ; see shoot.py
import sys; sys.path[:0] = [".", "../house"]; import hw; from plants import *; import stage
W, H = 1500, 1300; XL, XR, Y1, YF, HT = -2.45, 2.75, 1.9, -5.0, 2.75; WY = (-1.35, 1.15); WZ = (.42, 2.38)
SPOTS = dict(window=(-1.66, .22), chair=(-.34, 1.12), wall=(1.06, 1.45), corner=(2.16, 1.02))
def mat(n, c, rough=.9): hw.principled(n, **{"Base Color": (*c, 1), "Roughness": rough, "Specular IOR Level": .25})
def room():
    T3, box = hw.T3, hw.box; hw.reset(); hw.mats(); hw.plaster("wall", (.315, .455, .585), .035, .8); hw.plaster("ceil", (.72, .74, .74), .03); mat("frame", (.80, .80, .77), .45); mat("stone", (.66, .63, .57), .5); hw.fabric("seat", (.78, .47, .085), "boucle", (.52, .28, .04)); hw.fabric("rugw", (.74, .70, .62), "rug", (.55, .50, .42)); hw.wood("plank", (.60, .42, .255), (.42, .27, .15), 1, .42)
    w = .28; box(XR - XL + .8, .2, HT, "wall", T3((XL + XR) / 2, Y1 + .1, HT / 2), .002); box(.2, Y1 - YF, HT, "wall", T3(XR + .1, (Y1 + YF) / 2, HT / 2), .002); box(XR - XL + .8, Y1 - YF + .6, .2, "ceil", T3((XL + XR) / 2, (Y1 + YF) / 2, HT + .1), .002)
    fr = box(XR - XL + .8, .1, HT, 'wall', T3((XL + XR) / 2, YF - .05, HT / 2), .002); fr.name = 'front'
    x = XL - w / 2; box(w, Y1 - WY[1], HT, "wall", T3(x, (Y1 + WY[1]) / 2, HT / 2), .002); box(w, WY[0] - YF, HT, "wall", T3(x, (WY[0] + YF) / 2, HT / 2), .002); c = (WY[0] + WY[1]) / 2; l = WY[1] - WY[0]; box(w, l, HT - WZ[1], "wall", T3(x, c, (HT + WZ[1]) / 2), .002); box(w, l, WZ[0], "wall", T3(x, c, WZ[0] / 2), .002); box(w + .07, l + .10, .035, "stone", T3(x + .03, c, WZ[0] + .005), .006)
    for i in range(4): box(.055, .05, WZ[1] - WZ[0], "frame", T3(XL - .17, WY[0] + .025 + (l - .05) * i / 3, (WZ[0] + WZ[1]) / 2), .005)
    for z in (WZ[0] + .05, 1.72, WZ[1] - .025): box(.055, l, .05, "frame", T3(XL - .17, c, z), .005)
    box(XR - XL, .018, .10, "frame", T3((XL + XR) / 2, Y1 - .009, .05), .004); box(.018, Y1 - YF, .10, "frame", T3(XL + .009, (Y1 + YF) / 2, .05), .004)
    mat('under', (.10, .07, .04)); box(XR - XL + .8, Y1 - YF + .8, .05, 'under', T3((XL + XR) / 2, (Y1 + YF) / 2, -.05), .002); o = None; q = R(5)
    for i, xx in enumerate(np.arange(XL - .1, XR + .2, .165)):
        for j in range(5): mt = T3(xx + .08, YF - .5 + j * 1.9 + (i * .71 % 1.9), -.01 + q.uniform(0, .0007)); o = box(.1635, 1.898, .02, "plank", mt, .0015) if o is None else hw.inst(o, mt)
    hw.group(hw.rug, T3(.25, -.55, 0), 2.1, 1.5, "rugw"); hw.group(hw.armchair, T3(.52, .42, .02, -.36), "seat", "oak")
    hw.group(hw.art, T3(.36, Y1 - .025, 1.72), .62, .80, T3()); hw.group(lambda: (hw.cyl(.20, .43, .455, "oak"), [hw.rod((.15 * math.cos(a), .15 * math.sin(a), 0), (.11 * math.cos(a), .11 * math.sin(a), .43), .012, "oakz") for a in (0.3, 2.4, 4.5)]), T3(1.34, .30)); hw.group(lambda: (hw.books(-.09, 0, .455, 2, 4, True),), T3(1.34, .30))
class Room:
    def __init__(s, k=1., spp=32):
        room(); S = s.S = bpy.context.scene; S.render.engine = "CYCLES"; c = S.cycles; c.device = "CPU"; c.samples = spp; c.use_adaptive_sampling = True; c.adaptive_threshold = .03; c.use_denoising = True; c.denoiser = "OPENIMAGEDENOISE"; c.max_bounces = 5; c.diffuse_bounces = 3; c.sample_clamp_indirect = 4; c.caustics_reflective = c.caustics_refractive = False; S.render.resolution_x, S.render.resolution_y = int(W * k), int(H * k); S.render.threads_mode = "FIXED"; S.render.threads = int(os.environ.get("CYT", 4)); S.render.use_persistent_data = True
        S.view_settings.view_transform = "Raw"; S.render.image_settings.file_format = "OPEN_EXR"; S.render.image_settings.color_depth = "16"; S.render.image_settings.color_mode = "RGB"; S.render.image_settings.exr_codec = "ZIP"
        cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam")); S.collection.objects.link(cam); S.camera = cam; cam.data.lens = 30.5; cam.data.shift_y = -.105; cam.data.sensor_width = 36; cam.data.sensor_fit = "HORIZONTAL"; at = Vector((.95, -4.55, 1.42)); cam.location = at; cam.rotation_euler = (Vector((.03, 1.2, 1.42)) - at).to_track_quat("-Z", "Y").to_euler(); s.cam = cam
        w = S.world or bpy.data.worlds.new("w"); S.world = w; w.use_nodes = True; s.bg = w.node_tree.nodes["Background"]; s.bg.inputs[0].default_value = (.62, .80, 1, 1)
        s.win = light(S, (XL - .32, (WY[0] + WY[1]) / 2, 1.42), (1, .2, .9), 2.5, 1, (.80, .90, 1), 2.0); s.fill = light(S, (.6, YF + .15, 1.9), (.2, 1, .8), 4, 1, (.90, .95, 1), 2.2); d = bpy.data.lights.new("sun", "SUN"); d.angle = .014; d.color = (1, .93, .80); s.sunl = bpy.data.objects.new("sun", d); S.collection.objects.link(s.sunl)
        m = bpy.data.materials.new("out"); m.use_nodes = True; n = m.node_tree.nodes; n.clear(); e = n.new("ShaderNodeEmission"); e.inputs[0].default_value = (.80, .92, 1, 1); e.inputs[1].default_value = 4.; u = n.new("ShaderNodeOutputMaterial"); m.node_tree.links.new(e.outputs[0], u.inputs[0]); x = XL - 1.2; s.out = mesh(S, "out", [(x, -6, -2), (x, 6, -2), (x, 6, 6), (x, -6, 6)], [(0, 1, 2, 3)], m)
        for v in ("diffuse", "glossy", "transmission", "shadow", "volume_scatter"): setattr(s.out, "visible_" + v, False)
        box_out = hw.box(.02, 9, 7, "ceil", hw.T3(XL - 6, 0, 1.5), .002); box_out.hide_render = True
        for o in S.objects: o.visible_camera = o.visible_camera
        for l in (s.win, s.fill): l.visible_camera = False; l.visible_glossy = l is s.win
    def sky(s): s.bg.inputs[1].default_value = 1.1; s.win.data.energy = 105; s.fill.data.energy = 34; s.sunl.data.energy = 0; s.sunl.hide_render = True; s.win.hide_render = s.fill.hide_render = s.out.hide_render = False
    def sun(s, d): s.bg.inputs[1].default_value = 0; s.win.data.energy = s.fill.data.energy = 0; s.win.hide_render = s.fill.hide_render = s.out.hide_render = True; s.sunl.hide_render = False; s.sunl.data.energy = 6; s.sunl.rotation_euler = Vector(d).to_track_quat("-Z", "Y").to_euler()
    def shot(s, f): s.S.render.filepath = os.path.abspath(f); bpy.ops.render.render(write_still=True)
# the sun over a day. The window looks toward -x. azimuth is measured from straight out of the window, + = from the far side (+y), - = from the camera side
def sundir(az, el): a, e = math.radians(az), math.radians(el); return (math.cos(a) * math.cos(e), -math.sin(a) * math.cos(e), -math.sin(e))

# mid October at 32 degrees north; the hours are the sun's own
LAT, DEC = math.radians(32), math.radians(-9)
def sunat(h):    # -> azimuth from north, elevation
    t = math.radians(15 * (h - 12)); el = math.asin(math.sin(LAT) * math.sin(DEC) + math.cos(LAT) * math.cos(DEC) * math.cos(t)); az = math.atan2(-math.cos(DEC) * math.sin(t), math.cos(LAT) * math.sin(DEC) - math.sin(LAT) * math.cos(DEC) * math.cos(t)); return math.degrees(az) % 360, math.degrees(el)
FACE = dict(s=180, e=90, w=270); HOURS = dict(s=[7.5 + i for i in range(10)], e=[6.75 + i * .75 for i in range(7)], w=[12.75 + i * .75 for i in range(7)])
def ray(face, h): az, el = sunat(h); return sundir((az - FACE[face] + 180) % 360 - 180, el)
def through(P, d):    # which points see the sun through the glass
    d = np.asarray(d); P = np.asarray(P)
    if d[0] <= 1e-3: return np.zeros(len(P), bool)
    ok = np.ones(len(P), bool)
    for x in (XL, XL - .28): t = (P[:, 0] - x) / d[0]; y, z = P[:, 1] - d[1] * t, P[:, 2] - d[2] * t; ok &= (y > WY[0]) & (y < WY[1]) & (z > WZ[0]) & (z < WZ[1])
    return ok
def lands(P, d):      # where the shadow of each point falls
    P, d = np.asarray(P), np.asarray(d); t = np.full(len(P), 99.)
    for a, v in ((2, 0.), (0, XR), (1, Y1), (1, YF)):
        if abs(d[a]) > 1e-4: q = (v - P[:, a]) / d[a]; t = np.where(q > 1e-4, np.minimum(t, q), t)
    return P + d * t[:, None]
