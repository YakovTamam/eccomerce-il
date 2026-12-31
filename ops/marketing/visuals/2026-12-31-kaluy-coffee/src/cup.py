# python cup.py scale spp part parts [f,f,..] : a small glass fills with espresso, 48 pictures. 1 unit = the glass radius
import sys, time; from stage import *; from bean import noise, ss
k, spp, a, n = float(sys.argv[1]), int(sys.argv[2]), int(sys.argv[3]), int(sys.argv[4]); fs = [int(v) for v in sys.argv[5].split(",")] if len(sys.argv) > 5 else list(range(48))[a::n]
S, cam = start(spp, k); S.cycles.max_bounces = 16; S.cycles.transmission_bounces = 14; S.render.image_settings.color_depth = "8"; os.makedirs(HERE + "/cx", exist_ok=True); cam.location = (0, -13.2, 3.15); cam.rotation_euler = (Vector((0, 0, 1.32)) - Vector(cam.location)).to_track_quat("-Z", "Y").to_euler(); cam.data.lens = 108
S.render.use_border = True; S.render.border_min_x, S.render.border_max_x, S.render.border_min_y, S.render.border_max_y = .2, .8, 0, 1
light(S, (-5, -1.5, 3.2), (0, 0, 1.2), 1.1, 420, (1, .97, .93), 5); light(S, (5.2, 1.5, 2.6), (0, 0, 1.2), .8, 330, (1, .98, .95), 5); light(S, (0, -4, 7), (0, 0, 2), 3.5, 240, (1, .95, .88)); light(S, (0, 6, 3), (0, 0, 1.3), 5, 160, (1, .96, .9), 3)
def mat(name, **kw):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes["Principled BSDF"]
    for q, v in kw.items(): b.inputs[q.replace("_", " ")].default_value = v
    return m
def lathe(name, prof, m, N=192, col=None, rough=None):   # profile (r, z), closed on the axis
    P = np.array(prof, "f4"); t = np.linspace(0, 2 * np.pi, N, endpoint=False); V = np.stack([P[:, 0:1] * np.cos(t), P[:, 0:1] * np.sin(t), np.repeat(P[:, 1:2], N, 1)], -1).reshape(-1, 3); q = np.arange(len(P) * N).reshape(-1, N); b = np.roll(q, -1, 1); return mesh(S, name, V, np.stack([q[:-1], b[:-1], b[1:], q[1:]], -1).reshape(-1, 4), m, col, rough)
def smooth(p, it=3):   # rounded corners
    p = np.array(p, "f8")
    for _ in range(it): q = np.empty((2 * len(p) - 2, 2)); q[0::2] = p[:-1] * .75 + p[1:] * .25; q[1::2] = p[:-1] * .25 + p[1:] * .75; p = np.concatenate([p[:1], q, p[-1:]])
    return p
Ri = lambda z: .80 + .115 * (z - .42) / 2.0   # inside wall
glass = mat("glass", Base_Color=(1, 1, 1, 1), Roughness=0., IOR=1.47, Transmission_Weight=1.); H = 2.55
lathe("glass", smooth([(0, .03), (.70, .03), (.80, 0), (.875, .05), (.89, .2), (.985, H - .05), (.985, H), (Ri(H), H), (Ri(H - .05), H - .05), (Ri(.62), .62), (Ri(.46) - .02, .44), (.55, .40), (0, .40)], 3), glass)
att = lambda m: [m.node_tree.links.new(m.node_tree.nodes.new("ShaderNodeAttribute").outputs[0], m.node_tree.nodes["Principled BSDF"].inputs[0]), setattr([q for q in m.node_tree.nodes if q.type == "ATTRIBUTE"][0], "attribute_name", "col")]
liq = mat("liquid", Roughness=.12, Specular_IOR_Level=.3); att(liq); top = mat("crema", Roughness=.5, Specular_IOR_Level=.22, Subsurface_Weight=.15); att(top); strm = mat("stream", Roughness=.08, Coat_Weight=.6); att(strm)
lin = lambda h: np.array([((int(h[i:i + 2], 16) / 255 + .055) / 1.055) ** 2.4 for i in (0, 2, 4)]); DARK, MID, CR, CL = lin("2a1108"), lin("7a3c16"), lin("c07a3c"), lin("dba765")
for f in fs:
    t0 = time.time(); u = f / 40; fill = np.clip((f - 3) / 37, 0, 1); z1 = .405 + 1.42 * fill ** .92; obs = []; run = f < 41
    if fill > 0:
        cr = .05 + .30 * ss(0, 1, fill) * (1 if f <= 40 else 1 - .25 * (f - 40) / 7); z = np.linspace(.405, z1, 220); t = np.linspace(0, 2 * np.pi, 360, endpoint=False); Z, T = np.meshgrid(z, t, indexing="ij"); d = (z1 - Z)
        q = np.column_stack([np.cos(T).ravel() * 1.6, np.sin(T).ravel() * 1.6, Z.ravel() * .55 + f * .06]); w = noise(q, 2.2, 5, 3).reshape(Z.shape); dd = d + .16 * w * ss(.0, .3, d) * (1 if run else 1 - (f - 40) / 9); mix = 1 - ss(cr * .55, cr * 2.3, dd); lite = 1 - ss(cr * .15, cr * .9, dd)
        c = DARK * (1 - mix[..., None]) + MID * mix[..., None]; c = c * (1 - lite[..., None]) + CR * lite[..., None]; R = np.minimum(Ri(Z) + .004, .55 + 6 * np.clip(Z - .40, 0, 1)); V = np.stack([R * np.cos(T), R * np.sin(T), Z], -1).reshape(-1, 3); g = np.arange(220 * 360).reshape(220, 360); b = np.roll(g, -1, 1); obs.append(mesh(S, "body", V, np.stack([g[:-1], b[:-1], b[1:], g[1:]], -1).reshape(-1, 4), liq, c.reshape(-1, 3)))
        r = np.linspace(0, 1, 200) * Ri(z1); RR, T = np.meshgrid(r, t, indexing="ij"); X, Y = RR * np.cos(T), RR * np.sin(T); p2 = np.column_stack([X.ravel(), Y.ravel(), np.full(X.size, f * .05)]); hit = np.exp(-(RR / .16) ** 2) * run; rip = .012 * np.sin(RR * 34 - f * 1.9) * np.exp(-RR * 3.2) * run; bub = noise(p2, 21, 9, 3).reshape(X.shape); sw = noise(p2 * np.array([1, 1, 1]), 2.1, 15, 3).reshape(X.shape); men = .035 * np.exp(-(Ri(z1) - RR) / .03)
        c = CR + (CL - CR) * np.clip(.42 + .30 * sw + .16 * bub, 0, 1)[..., None]; c = c * (1 - .55 * hit[..., None]); V = np.stack([X, Y, z1 + rip - .07 * hit + .0014 * bub + .004 * sw + men], -1).reshape(-1, 3); g = np.arange(200 * 360).reshape(200, 360); b = np.roll(g, -1, 1); obs.append(mesh(S, "top", V, np.stack([g[:-1], g[1:], b[1:], b[:-1]], -1).reshape(-1, 4), top, np.clip(c, 0, 1).reshape(-1, 3)))
    if run:   # the thread of coffee: thinner as it falls, slightly twisted
        zt = 5.6; zb = max(z1 - .05, 5.6 - 5.4 * min(1, (f + 1) / 3.2)); z = np.linspace(zt, zb, 260); s = (zt - z) / 5; rad = (.068 / (1 + 1.3 * s) ** .5) * (1 + .07 * np.sin(z * 9 + f * 2.4) + .05 * np.sin(z * 23 - f * 3.1)) * ss(-.02, .10, z - zb + (.02 if fill > 0 else 0)); th = ss(0, 1, 41 - f) if f > 38 else 1; rad = rad * (.35 + .65 * th); t = np.linspace(0, 2 * np.pi, 48, endpoint=False); Z, T = np.meshgrid(z, t, indexing="ij"); tw = 1 + .22 * np.sin(2 * T + Z * 5 + f * .7); R = rad[:, None] * tw; ox = .012 * np.sin(z * 3 + f * .8)[:, None]
        c = DARK * 1.6 + (CR - DARK) * (.35 + .35 * np.sin(T * 2 + Z * 5 + f * .7))[..., None] * .8; V = np.stack([R * np.cos(T) + ox, R * np.sin(T), Z], -1).reshape(-1, 3); g = np.arange(260 * 48).reshape(260, 48); b = np.roll(g, -1, 1); obs.append(mesh(S, "stream", V, np.stack([g[:-1], g[1:], b[1:], b[:-1]], -1).reshape(-1, 4), strm, np.clip(c, 0, 1).reshape(-1, 3)))
    S.render.filepath = f"{HERE}/{'cx' if len(sys.argv) < 6 else 'ct'}/{f:02d}.png"
    if len(sys.argv) > 5 or not os.path.exists(S.render.filepath): bpy.ops.render.render(write_still=True)
    [bpy.data.objects.remove(o) for o in obs]; print("DONE", f, round(time.time() - t0, 1), flush=True)
