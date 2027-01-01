# Light through a cut stone, ray by ray: in, bouncing between the flat faces, out. No noise, so every face stays sharp.
import numpy as np
F = np.float32
def face_planes(me, M):                      # world planes n.x = d from a mesh of flat faces
    M = np.array(M); V = np.array([v.co for v in me.vertices]); V = (M @ np.c_[V, np.ones(len(V))].T).T[:, :3]; c = V.mean(0); N = []; D = []
    for p in me.polygons:
        q = V[list(p.vertices)]; n = sum(np.cross(q[i] - q[0], q[i + 1] - q[0]) for i in range(1, len(q) - 1)); l = np.linalg.norm(n)
        if l < 1e-9: continue
        n = n / l; n = n if n @ (q[0] - c) > 0 else -n; N.append(n); D.append(n @ q.mean(0))
    return np.array(N, F), np.array(D, F), V
def lamps(seed=3, n=46):
    r = np.random.default_rng(seed); d = r.normal(size=(n, 3)); d /= np.linalg.norm(d, axis=1)[:, None]; return d.astype(F), np.cos(np.radians(r.uniform(7, 19, n))).astype(F), r.uniform(.9, 3.4, n).astype(F)
LD, LC, LP = lamps(); EYE = np.array((0, -.961, .276), F)
def room(d):                                 # a grey room with many small lamps, and the dark shape of whoever is looking
    z = d[:, 2]; v = .10 + .24 * np.clip(z * 1.5 + .4, 0, 1)
    for k in range(0, len(LD), 8): c = d @ LD[k:k + 8].T; v = v + (np.clip((c - LC[k:k + 8]) / .012, 0, 1) * LP[k:k + 8]).sum(1)
    return v * (1 - .93 * np.clip((d @ EYE - .90) / .05, 0, 1))
def fresnel(ci, n1, n2):
    s2 = (n1 / n2) ** 2 * (1 - ci * ci); t = s2 >= 1; ct = np.sqrt(np.clip(1 - s2, 0, 1)); a = ((n1 * ci - n2 * ct) / (n1 * ci + n2 * ct)) ** 2; b = ((n1 * ct - n2 * ci) / (n1 * ct + n2 * ci)) ** 2; return np.where(t, 1, (a + b) / 2), ct
def stone_light(N, D, o, d, ior=(2.408, 2.42, 2.452), absorb=(0, 0, 0), bounces=11):
    dn = d @ N.T; on = D - (o @ N.T if o.ndim > 1 else (N @ o)[None]); 
    with np.errstate(divide="ignore", invalid="ignore"): t = on / dn
    ent = np.where(dn < 0, t, -np.inf); k = ent.argmax(1); te = ent.max(1); tx = np.where(dn > 0, t, np.inf).min(1); hit = te < tx; col = np.zeros((len(d), 3), F); 
    if not hit.any(): return hit, te, col
    i = np.where(hit)[0]; d0 = d[i]; n = N[k[i]]; p0 = (o if o.ndim == 1 else o[i]) + d0 * te[i, None]; ci = -(d0 * n).sum(1)
    for ch in range(3):
        m = ior[ch]; R, ct = fresnel(ci, 1., m); out = R * room(d0 + 2 * ci[:, None] * n) * .8; q = d0 / m + (ci / m - ct)[:, None] * n; p = p0; w = (1 - R); keep = np.arange(len(i)); L = np.zeros(len(i), F)
        for b in range(bounces):
            a = q @ N.T
            with np.errstate(divide="ignore", invalid="ignore"): s = np.where(a > 1e-5, (D - p @ N.T) / a, np.inf)
            j = s.argmin(1); s = np.clip(s.min(1), 0, 50); p = p + q * s[:, None]; nn = N[j]; c = np.clip((q * nn).sum(1), 0, 1); L = L + s; Rr, ct = fresnel(c, m, 1.); e = q * m + (ct - m * c)[:, None] * nn
            out[keep] += w * (1 - Rr) * np.exp(-absorb[ch] * L) * np.where(Rr < .999, room(e), 0); w = w * Rr; q = q - 2 * c[:, None] * nn; g = w > .01
            if not g.all(): keep, q, p, w, L = keep[g], q[g], p[g], w[g], L[g]
            if not len(keep): break
        col[i, ch] = out
    return hit, te, col
def draw(stones, cam, PX, tanh, ss=3):        # stones: [(N, D, V, kind)], cam: 4x4 (looks down -z). Returns premultiplied light and cover per pixel
    R = np.array(cam, F)[:3, :3]; o = np.array(cam, F)[:3, 3]; rgb = np.zeros((PX * ss, PX * ss, 3), F); dep = np.full((PX * ss, PX * ss), np.inf, F); n = PX * ss
    for N, D, V, kind in stones:
        q = (V - o) @ R; x = (q[:, 0] / -q[:, 2] / tanh + 1) / 2 * n; y = (1 - q[:, 1] / -q[:, 2] / tanh) / 2 * n; x0, x1, y0, y1 = max(0, int(x.min()) - 1), min(n, int(x.max()) + 2), max(0, int(y.min()) - 1), min(n, int(y.max()) + 2)
        if x1 <= x0 or y1 <= y0: continue
        X, Y = np.meshgrid((np.arange(x0, x1) + .5) / n * 2 - 1, 1 - (np.arange(y0, y1) + .5) / n * 2); d = np.stack([X.ravel() * tanh, Y.ravel() * tanh, -np.ones(X.size)], 1).astype(F); d /= np.linalg.norm(d, axis=1)[:, None]; d = (d @ R.T).astype(F); small = (x1 - x0) < 40 * ss
        for a in range(0, len(d), 60000):
            kw = dict(ior=(1.76, 1.77, 1.785), absorb=(.22, 7.5, 5.0)) if kind == "ruby" else {}; h, te, c = stone_light(N, D, o, d[a:a + 60000], bounces=7 if small else 11, **kw); idx = np.arange(a, a + len(h)); yy, xx = y0 + idx // X.shape[1], x0 + idx % X.shape[1]; g = h & (te < dep[yy, xx]); dep[yy[g], xx[g]] = te[g]; rgb[yy[g], xx[g]] = c[g]
    cov = np.isfinite(dep).astype(F); f = lambda z: z.reshape(PX, ss, PX, ss, -1).mean((1, 3)); return f(np.minimum(rgb, 6)), f(cov[..., None])
