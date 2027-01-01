# Gelato, our own models. 1 unit = the radius of a scoop, z up. ball(S, flavour, melt 0..1, seed), cone(S, kind)
import numpy as np, math, bpy, sys
sys.path.insert(0, "/tmp/claude-0/s/083722314910/scratchpad/bread")
from stage import mesh; import items as I
from items import ss, C, mix, noise, normals, quads
# colour, second colour, how icy it is (sorbets are icier and shinier), what is inside
FL = {
 "vanil": (C(.88, .70, .38), C(.80, .58, .26), .0, "seed"), "choco": (C(.115, .040, .016), C(.060, .018, .007), .0, ""), "pist": (C(.40, .46, .13), C(.28, .33, .07), .0, "nut"), "straw": (C(.74, .085, .085), C(.55, .030, .040), .8, "pip"),
 "lemon": (C(.90, .82, .42), C(.84, .72, .24), 1., ""), "mango": (C(.90, .40, .030), C(.84, .28, .012), .9, ""), "coff": (C(.42, .235, .095), C(.30, .150, .050), .0, ""), "cookie": (C(.84, .74, .58), C(.72, .60, .42), .0, "crumb"),
}
def mat(f, melt):
    c, c2, ice, _ = FL[f]; m = bpy.data.materials.new(f); m.use_nodes = True; t = m.node_tree; b = t.nodes["Principled BSDF"]
    a = t.nodes.new("ShaderNodeAttribute"); a.attribute_name = "col"; t.links.new(a.outputs["Color"], b.inputs["Base Color"]); a = t.nodes.new("ShaderNodeAttribute"); a.attribute_name = "rgh"; t.links.new(a.outputs["Fac"], b.inputs["Roughness"])
    b.inputs["Subsurface Weight"].default_value = .35 if f != "choco" else .1; b.inputs["Subsurface Radius"].default_value = (.10, .07, .05); b.inputs["Subsurface Scale"].default_value = 1; b.inputs["Coat Weight"].default_value = .12 + .25 * ice + .55 * melt; b.inputs["Coat Roughness"].default_value = .22 - .12 * melt; return m
def drips(S, f, melt, rng, c, c2, G, seed):
    """thick drops that leave the foot one after the other and run down, wide where they leave it, a heavy round end"""
    V, F, K, B = [], [], [], 0; rng = np.random.default_rng(seed + 400); foot = G[G[..., 2] < -.30]; fa = np.arctan2(foot[:, 1], foot[:, 0])
    for j, off in enumerate((-1.25, -.80, -.38, .06, .46, .92, 1.32)):
        p = -math.pi / 2 + off + rng.uniform(-.09, .09); t0 = rng.uniform(.10, .55); L = rng.uniform(.45, 1.5) * ss(t0, 1.05, melt) ** 1.2; w = rng.uniform(.070, .115)
        if L < .03: continue
        q = foot[np.abs((fa - p + math.pi) % (2 * math.pi) - math.pi) < .07]; q = q[np.argmax(np.hypot(q[:, 0], q[:, 1]))]; r0 = np.hypot(q[0], q[1]); z0 = q[2] + .26
        n, m = 120, 40; u = 1 - (1 - np.linspace(0, 1, n)) ** 1.7; H = L + .30; zz = z0 - H * u; d = (1 - u) * H; bulb = w * 1.30 * np.sqrt(np.clip(1 - ((d - w * 1.30) / (w * 1.30)) ** 2, 0, 1)) * (d < w * 2.6); neck = w * (.66 + .34 * ss(.55, 0, d / max(L, .01))) * ss(0, w * 1.2, d); g_ = u * H; hw = w * 2.1; cap = hw * np.sqrt(np.clip(1 - ((g_ - .24) / .24) ** 2, 0, 1)) * (g_ < .24) + hw * np.exp(-((g_ - .24) / .12) ** 2) * (g_ >= .24); thin = np.maximum(neck, bulb); rad = np.where(g_ < .24, cap, (thin ** 3 + cap ** 3) ** (1 / 3)); rad = np.convolve(np.pad(rad, 2, "edge"), np.ones(5) / 5, "valid"); rad[0] = rad[-1] = .0005; rad *= min(1, .35 + L * 2.2); flat = .26 + .54 * ss(.24, .46, g_)
        below = ss(.18, .46, g_); rr = np.interp(g_, [0, .24, 9], [r0 - .10, r0 - .035, r0 - .035]) - (w * .62) * below - rad * flat * .35 * (1 - below); px = .025 * np.sin(u * 5 + j) * L; a = np.linspace(0, 2 * math.pi, m, endpoint=False); ca, sa = np.cos(p), np.sin(p); tx, ty = -sa, ca
        X = (rr[:, None] + np.cos(a) * (rad * flat)[:, None]); Y = px[:, None] + np.sin(a) * rad[:, None]; V.append(np.stack([X * ca + Y * tx, X * sa + Y * ty, np.broadcast_to(zz[:, None], X.shape)], -1).reshape(-1, 3)); F.append(quads(n, m, True) + B); B += n * m; K.append(np.broadcast_to(mix(c, c2, .12), (n * m, 3)))
    if not V: return []
    return [mesh(S, "drips", np.concatenate(V), np.concatenate(F), mat(f, melt), np.concatenate(K), np.full(B, .13, "f4"))]
def ball(S, f, melt=0., seed=1, n=620):
    c, c2, ice, bits = FL[f]; rng = np.random.default_rng(seed * 31 + 5); th = np.linspace(.0008, math.pi - .0008, n); ph = np.linspace(0, 2 * math.pi, 2 * n, endpoint=False); T, P = np.meshgrid(th, ph, indexing="ij"); U = np.stack([np.sin(T) * np.cos(P), np.sin(T) * np.sin(P), np.cos(T)], -1).astype("f4")
    # the tool rolled it up in one direction: long scrapes around a tilted axis, torn where the cream cracked
    ax = C(.35, -.25, .90) if seed % 2 else C(-.42, -.18, .88); ax /= np.linalg.norm(ax); h = U @ ax; e1 = np.cross(ax, C(0, 1, 0)); e1 /= np.linalg.norm(e1); e2 = np.cross(ax, e1); al = np.arctan2(U @ e2, U @ e1)
    Q = np.stack([np.cos(al) * .55, np.sin(al) * .55, h * 3.2], -1); w = h + .07 * noise(U, .9, seed + 2)
    scr = noise(np.stack([np.cos(al) * .8, np.sin(al) * .8, w * 9], -1), .55, seed + 3, 3); tear = ss(.35, 1.3, noise(np.stack([np.cos(al) * 1.5, np.sin(al) * 1.5, w * 5], -1), .42, seed + 4, 2)); fine = noise(U, .045, seed + 6, 2); mid = noise(U, .24, seed + 7, 2)
    pole = 1 - ss(.88, .985, np.abs(h)); scr = scr * pole; tear = tear * pole
    k = 1 - .92 * ss(0, .8, melt); d = .050 * noise(U, 1.0, seed) + k * (.030 * scr - .085 * tear * (.5 + .5 * ss(-.5, 1, fine)) + .020 * mid + (.010 + .010 * ice) * fine)
    # the foot: what was pressed out around the edge when it was put down
    z = U[..., 2]; rim = np.exp(-((z + .50 - .05 * noise(U * C(1, 1, 0), .5, seed + 8)) / .15) ** 2); lob = noise(np.stack([np.cos(P), np.sin(P), 0 * P], -1) * 1.0, .26, seed + 9, 2); foot = rim * (.15 + .085 * lob + k * .05 * mid); d = d + foot * (1 - .25 * ss(.1, .9, melt))
    G = U * (1 + d)[..., None]; G[..., 2] = np.where(G[..., 2] < -.66, -.66 + (G[..., 2] + .66) * .25, G[..., 2])
    sag = ss(.15, 1, melt); G[..., 2] = G[..., 2] * (1 - .13 * sag) - .05 * sag; G[..., :2] *= (1 + .05 * sag * ss(.5, -.6, z))[..., None]
    run = ss(.1, .8, melt) * ss(-.15, -.55, z)   # the foot gets wet and rounds itself
    deep = ss(.1, -1.2, scr) * .5 + tear * .5; col = mix(np.broadcast_to(c, G.shape), c2, np.clip(deep * k * .9 + .18 * ss(.2, 1.2, mid), 0, 1)); col = mix(col, np.minimum(c * 1.35 + .02, .95), ss(.5, 1.6, fine) * k * (.25 + .25 * ice)); rg = np.clip((.60 - .16 * ice) * k + .20 * (1 - k) + .08 * fine * k - .25 * run, .08, .9)
    N = normals(G, True); obs = []
    if bits in ("seed", "pip", "nut", "crumb"):
        m = {"seed": 260, "pip": 60, "nut": 46, "crumb": 64}[bits]; u = rng.normal(0, 1, (m, 3)); u /= np.linalg.norm(u, axis=1, keepdims=True); u = u[u[:, 2] > -.55]
        if bits == "seed": # vanilla specks are only colour
            for q in u: col = mix(col, C(.05, .025, .01), ss(rng.uniform(.010, .017), .005, np.linalg.norm(U - q.astype("f4"), axis=-1)) * .9)
        else:
            V = []; F = []; K = []; B = 0
            for q in u:
                i = np.argmin(np.linalg.norm(U[::4, ::4] - q.astype("f4"), axis=-1)); i, j = np.unravel_index(i, U[::4, ::4].shape[:2]); i *= 4; j *= 4; r = {"pip": .018, "nut": rng.uniform(.035, .085), "crumb": rng.uniform(.035, .12)}[bits]
                s, t = np.meshgrid(np.linspace(0, math.pi, 12), np.linspace(0, 2 * math.pi, 16, endpoint=False), indexing="ij"); E = np.stack([np.sin(s) * np.cos(t), np.sin(s) * np.sin(t), np.cos(s)], -1); R, _ = np.linalg.qr(rng.normal(0, 1, (3, 3))); sq = C(1, .8, .55) if bits != "pip" else C(1.5, .9, .6)
                if bits != "pip": E = np.sign(E) * np.abs(E) ** .62 * (1 + .22 * noise(E + q * 9, .7, int(abs(q[0]) * 999)))[..., None]
                E = (E * sq * r) @ R.T + G[i, j] - N[i, j] * r * (.30 if bits != "pip" else .1); V.append(E.reshape(-1, 3)); F.append(quads(12, 16, True) + B); B += 192; g = {"pip": C(.62, .40, .10), "nut": mix(C(.30, .36, .07), C(.30, .12, .07), rng.uniform(0, .7)), "crumb": C(.030, .018, .013)}[bits]; K.append(np.broadcast_to(g * rng.uniform(.8, 1.25), (192, 3)))
            mm = bpy.data.materials.new("bits"); mm.use_nodes = True; tt = mm.node_tree; a = tt.nodes.new("ShaderNodeAttribute"); a.attribute_name = "col"; tt.links.new(a.outputs["Color"], tt.nodes["Principled BSDF"].inputs["Base Color"]); tt.nodes["Principled BSDF"].inputs["Roughness"].default_value = .6; obs.append(mesh(S, "bits", np.concatenate(V), np.concatenate(F), mm, np.concatenate(K)))
    if melt > 0: obs += drips(S, f, melt, rng, c, c2, G, seed)
    obs.insert(0, mesh(S, f, G.reshape(-1, 3), quads(n, 2 * n, True), mat(f, melt), np.clip(col.reshape(-1, 3), 0, 1), rg.ravel().astype("f4"))); return obs
def cone(S, kind="waffle", n=420):
    """the mouth is at z = 0, radius .93; waffle: rolled, with its overlapping edge, 3.6 long"""
    m = bpy.data.materials.new("waffle"); m.use_nodes = True; t = m.node_tree; b = t.nodes["Principled BSDF"]; a = t.nodes.new("ShaderNodeAttribute"); a.attribute_name = "col"; t.links.new(a.outputs["Color"], b.inputs["Base Color"]); b.inputs["Roughness"].default_value = .55; b.inputs["Subsurface Weight"].default_value = .12; b.inputs["Subsurface Radius"].default_value = (.06, .03, .012); b.inputs["Coat Weight"].default_value = .15; b.inputs["Coat Roughness"].default_value = .35
    u = np.linspace(0, 1, n); tu = 1.18; v = np.linspace(0, tu * 2 * math.pi, int(2.4 * n)); A, V = np.meshgrid(u, v, indexing="ij"); L = 3.55; top = .10 * np.sin(V * .5 + .3) + .22 * ss(.75, 1, V / v[-1]) + .02 * noise(np.stack([np.cos(V), np.sin(V), 0 * V], -1), .3, 3)
    z = -L + (L + top) * A; r = .050 + (.90) * np.clip((z + L) / L, 0, 1.2) ** .96; r = r + .045 * V / v[-1]; ph = V - 2.25; s = V * r * .9; q = .30   # grid of raised lines, both ways, following the roll
    g1 = (s * .72 + z * 1.0) / q; g2 = (s * .72 - z * 1.0) / q; ln = lambda g: np.exp(-((g - np.round(g)) / .115) ** 2); rg = np.maximum(ln(g1), ln(g2)); r = r + .030 * rg - .010 + .006 * noise(np.stack([np.cos(ph) * r, np.sin(ph) * r, z], -1), .05, 5)
    G = np.stack([r * np.cos(ph), r * np.sin(ph), z], -1).astype("f4"); k = np.clip(.45 * rg + .34 * noise(G, .5, 8) * .5 + .22 * ss(.93, 1, A) + .30 * ss(.16, 0, A) + .16 * ss(.96, 1, V / v[-1]) + .10 * noise(G, .05, 9), 0, 1); col = mix(C(.66, .36, .125), C(.30, .105, .024), k)
    o = mesh(S, "cone", G.reshape(-1, 3), quads(n, G.shape[1], False), m, np.clip(col.reshape(-1, 3), 0, 1)); d = o.modifiers.new("s", "SOLIDIFY"); d.thickness = .045; d.offset = -1; return [o]
