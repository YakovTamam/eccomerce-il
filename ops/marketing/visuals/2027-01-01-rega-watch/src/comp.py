# a flat test of the stack, as the page will lay it
import sys, math, numpy as np; from PIL import Image
import json; W, H, PX, OX, OY, DIST, EL, RZ = 2400, 1500, 116, 792, 840, 25., math.radians(48), math.radians(-16); k = float(sys.argv[1]); mt = sys.argv[2]; A = sys.argv[3].split(",")
def P(x, y, z): d = np.array([0, -math.cos(EL), math.sin(EL)]); u = np.array([0, math.sin(EL), math.cos(EL)]); p = np.array([x, y, z]); dep = DIST - p @ d; return OX + PX * DIST * x / dep, OY - PX * DIST * (p @ u) / dep
im = Image.open("out/world.png").convert("RGB").resize((round(W * k), round(H * k))); w = np.asarray(Image.open("out/world.png").convert("RGB")).astype("f4") + 2; s = np.asarray(Image.open("out/shadow.png").convert("RGB")).astype("f4") + 2
if "-" not in A[0]: r = np.clip(s / w, 0, 1.0); im = Image.fromarray(np.clip(w * r, 0, 255).astype("u1")).resize(im.size)
HEAD, LONG = (462, 540, 1122, 1110), (172, 0, 1352, 1500)
def lay(n, b): i = Image.open(f"out/{n}.png").convert("RGBA").resize((round((b[2] - b[0]) * k), round((b[3] - b[1]) * k)), 1); im.paste(i, (round(b[0] * k), round(b[1] * k)), i)
def hand(n, h, ang, z):
    i = Image.open(f"out/{n}.png").convert("RGBA"); a = -math.radians(ang) + RZ; c, q = math.cos(a), math.sin(a); dst = []; sw, sh = i.size
    for X, Y in ((-.3, 1.7), (.3, 1.7), (.3, -.7), (-.3, -.7)): x, y = P(X * c - Y * q, X * q + Y * c, z); dst.append((x * k, y * k))
    src = [(0, 0), (sw, 0), (sw, sh), (0, sh)]; M = []; B = []
    for (x, y), (u, v) in zip(dst, src): M += [[x, y, 1, 0, 0, 0, -u * x, -u * y], [0, 0, 0, x, y, 1, -v * x, -v * y]]; B += [u, v]
    j = i.transform(im.size, Image.PERSPECTIVE, np.linalg.solve(np.array(M), np.array(B)), Image.BICUBIC); im.paste(j, (0, 0), j)
if A[0] == "back": lay("bstrap_cognac", LONG); lay("bbuckle_steel", LONG); lay("back_steel", HEAD)
else:
    dl, st = A; lay("strap_" + st, LONG); lay("buckle_" + mt, LONG); lay("case_" + mt, HEAD); lay("move", HEAD); lay("bal", HEAD); lay("dial_" + dl, HEAD); lay("marks_" + mt, HEAD); hand("hand_h_" + mt, "h", 305, .56); hand("hand_m_" + mt, "m", 50, .60); hand("hand_s_blued", "s", 200, .64); lay("bezel_" + mt, HEAD); lay("glass", HEAD)
im.save(sys.argv[4])
