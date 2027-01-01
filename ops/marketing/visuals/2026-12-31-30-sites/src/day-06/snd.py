# python snd.py out.wav : own sound, made here: a metal shutter, hangers on a rail, cloth, a quiet street. No music: a song is added in Instagram
import sys, json, numpy as np, wave
E = json.load(open("sound.json")); T = E["length"]; sr = 48000; N = int(T * sr); t = np.arange(N) / sr; rng = np.random.default_rng(5); out = np.zeros((N, 2))
def band(x, lo, hi): F = np.fft.rfft(x); q = np.fft.rfftfreq(len(x), 1 / sr); return np.fft.irfft(F * (1 / (1 + (q / hi) ** 6)) * (1 - 1 / (1 + (q / max(lo, 1)) ** 6)), len(x))
ss = lambda a, b, x: (lambda u: u * u * (3 - 2 * u))(np.clip((x - a) / (b - a), 0, 1)); nz = lambda n: rng.normal(0, 1, n); Q = lambda d: np.arange(int(d * sr)) / sr
def put(s, x, p=0, g=1): s = int(s * sr); x = x[:max(0, N - s)]; out[s:s + len(x), 0] += x * g * (1 - max(0, p)); out[s:s + len(x), 1] += x * g * (1 + min(0, p))
def click(s): q = Q(.05); put(s, nz(len(q)) * np.exp(-q * 420) * .30 + np.sin(2 * np.pi * 1900 * q) * np.exp(-q * 230) * .20)
def thud(s, f, d, g, p=0): q = Q(.5); put(s, np.sin(2 * np.pi * (f * q + 3 * (1 - np.exp(-q * 30)))) * np.exp(-q * d) + .3 * band(nz(len(q)), 200, 1800) * np.exp(-q * 70), p, g)
def noise(s, d, g, lo, hi, p=0): q = Q(d); put(s, band(nz(len(q)), lo, hi) * np.sin(np.pi * q / d) ** 1.5, p, g)
def hanger(s, g, p): q = Q(.3); put(s, sum(np.sin(2 * np.pi * f * (1 + rng.uniform(-.02, .02)) * q) * np.exp(-q * d) for f, d in ((3150, 26), (4730, 34), (6900, 44))) / 3, p, g); noise(s, .35, g * .55, 400, 3200, p)
[click(c) for c in E["clicks"]]
for a, b in E["shutters"]:   # 24 slats pass one after the other; slower at the ends
    for i in range(24):
        u = np.arccos(1 - 2 * (i + .5) / 24) / np.pi; s = a + (b - a) * u + rng.uniform(-.008, .008); q = Q(.12); put(s, band(nz(len(q)), 900, 3600) * np.exp(-q * 55) + .5 * np.sin(2 * np.pi * 210 * q) * np.exp(-q * 40), rng.uniform(-.25, .25), .26)
    noise(a, b - a, .12, 120, 900); thud(b, 78, 14, .55); q = Q(.5); put(b, sum(np.sin(2 * np.pi * f * q) * np.exp(-q * 13) for f in (410, 667, 1130)) / 3, 0, .18)
for s in E["tubes"]: q = Q(.05); [put(s + d, nz(len(q)) * np.exp(-q * 500), 0, .18) for d in (0, .1, .18)]
for s, p in E["hangers"]: hanger(s, .22, p)
for s in E["cloth"]: noise(s, .6, .20, 250, 2400, -.3); hanger(s + .05, .2, -.3)
a, b = E["inside"]; k = ss(a, a + 1, t) * (1 - ss(b - .6, b, t)); out += (np.sin(2 * np.pi * 100 * t) * .012 * k + band(nz(N), 60, 320) * .05)[:, None]   # tubes hum, street
out *= (np.minimum(1, t / .03) * np.minimum(1, (T - t) / .15))[:, None]; out = np.tanh(out * 3); out *= .8 / np.abs(out).max(); w = wave.open(sys.argv[1], "wb"); w.setnchannels(2); w.setsampwidth(2); w.setframerate(sr); w.writeframes((out * 32767).astype("<i2").tobytes()); w.close(); print("OK")
