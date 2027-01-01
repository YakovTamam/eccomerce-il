# python balls.py <flavour,..> <frames a:b:c> <k> <spp> : one scoop, 560 x 660, its middle 250 from the top, melting over 32 frames
from lib import *
fl = sys.argv[1].split(","); a, b, c = map(int, sys.argv[2].split(":")); k = float(sys.argv[3]); os.makedirs("rb", exist_ok=True); SEED = {f: i * 2 + 1 for i, f in enumerate(g.FL)}
S, cam = setup(560, 660, (0, 0, -.40), int(sys.argv[4]), k)
for f in fl:
    for i in range(a, b, c):
        p = f"rb/{f}_{i:02d}.png"
        if os.path.exists(p): continue
        o = g.ball(S, f, i / 23 * .95, SEED[f], 480); save(S, p); wipe(o)
