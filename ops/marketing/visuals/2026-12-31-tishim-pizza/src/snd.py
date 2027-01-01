# python snd.py out.wav clicks.json : own sound, made here: hands on dough, a ladle, things landing, the fire, a cutter. No music: a song is added in Instagram
import sys, json, numpy as np, wave
E = json.load(open(sys.argv[2])); T = E["length"]; sr = 48000; N = int(T * sr); t = np.arange(N) / sr; rng = np.random.default_rng(4); out = np.zeros((N, 2))
def band(x, lo, hi): F = np.fft.rfft(x); q = np.fft.rfftfreq(len(x), 1 / sr); return np.fft.irfft(F * (1 / (1 + (q / hi) ** 6)) * (1 - 1 / (1 + (q / max(lo, 1)) ** 6)), len(x))
ss = lambda a, b, x: (lambda u: u * u * (3 - 2 * u))(np.clip((x - a) / (b - a), 0, 1)); nz = lambda n=N: rng.normal(0, 1, n)
def put(s, x, p=0, g=1):
    s = int(s * sr); x = x[:max(0, N - s)]; out[s:s + len(x), 0] += x * g * (1 - max(0, p)); out[s:s + len(x), 1] += x * g * (1 + min(0, p))
Q = lambda d: np.arange(int(d * sr)) / sr
def click(s): q = Q(.05); put(s, rng.normal(0, 1, len(q)) * np.exp(-q * 420) * .30 + np.sin(2 * np.pi * 1900 * q) * np.exp(-q * 230) * .20)
def thud(s, f, d, g, p=0): q = Q(.4); put(s, np.sin(2 * np.pi * (f * q + 3 * (1 - np.exp(-q * 30)))) * np.exp(-q * d) + .3 * band(nz(len(q)), 200, 1800) * np.exp(-q * 70), p, g)
def whoosh(s, d, g, lo=300, hi=1800): q = Q(d); put(s, band(nz(len(q)), lo, hi) * np.sin(np.pi * q / d) ** 2, 0, g)
[click(c) for c in E["clicks"]]; [whoosh(c, .55, .15) for c in E["moves"]]
a, b = E["pull"]; put(a, band(nz(int((b - a) * sr)), 90, 700) * np.sin(np.pi * np.linspace(0, 1, int((b - a) * sr))) * .5, 0, .7); thud(b, 90, 14, .25)   # the dough is pulled, then rests
a, b = E["ladle"]; k = ss(a, a + .2, t) * (1 - ss(b - .2, b, t)); r = np.sqrt(np.clip((t - a) / (b - a), 0, 1)) * 4.4 * 2 * np.pi; pan = np.cos(r) * .45; w = band(nz(), 260, 2100) * .13 * (.65 + .35 * np.sin(r * 2)) * k; out[:, 0] += w * (1 - pan); out[:, 1] += w * (1 + pan)
for s, n, kind in E["falls"]:   # pieces land one after the other
    for i in range(n):
        at = s + .5 + i * min(.06, .9 / n) + rng.uniform(0, .05); f, d, g = dict(soft=(120, 26, .30), dry=(230, 40, .16), light=(420, 60, .07), wet=(170, 30, .24), leaf=(700, 80, .03))[kind]; thud(at, f * rng.uniform(.85, 1.2), d, g * rng.uniform(.7, 1.1), rng.uniform(-.5, .5))
if "pour" in E: a, b = E["pour"]; k = ss(a, a + .15, t) * (1 - ss(b - .25, b, t)); out += (band(nz(), 180, 900) * .10 * k * (.7 + .3 * np.sin(t * 31)))[:, None]   # honey from a spoon
a, b = E["oven"]; k = ss(a, a + .8, t) * (1 - ss(b - .1, b + .6, t)); out += (band(nz(), 50, 380) * .16 * (1 + .35 * np.sin(t * 7) * np.sin(t * 2.3)) * k + band(nz(), 2500, 9000) * .020 * ss(a + 2.5, b, t) * k)[:, None]
for s in rng.uniform(a + .6, b + .2, 46): q = Q(.06); put(s, rng.normal(0, 1, len(q)) * np.exp(-q * 700) + .6 * np.sin(2 * np.pi * rng.uniform(900, 2800) * q) * np.exp(-q * 240), rng.uniform(-.8, .2), rng.uniform(.03, .16))   # wood cracking
s = E["done"]
for k_, f in enumerate((659.25, 880)): q = Q(1.4); put(s + k_ * .1, np.sin(2 * np.pi * f * q) * np.exp(-q * 3.6), 0, .07)
for i in range(4): s = E["cut"] + i * .16; q = Q(.15); put(s, band(rng.normal(0, 1, len(q)), 1200, 6500) * np.sin(np.pi * q / .15) ** .6, (-.3, .3)[i % 2], .30); thud(s + .12, 200, 40, .16)
out *= (np.minimum(1, t / .03) * np.minimum(1, (T - t) / .4))[:, None]; out = np.tanh(out * 3); out *= .8 / np.abs(out).max(); w = wave.open(sys.argv[1], "wb"); w.setnchannels(2); w.setsampwidth(2); w.setframerate(sr); w.writeframes((out * 32767).astype("<i2").tobytes()); w.close(); print("OK")
