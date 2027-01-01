# python snd.py out.wav clicks.json : own sound, made here: an oven door, a tray on its rails, a bread knife, paper, the hum of the oven. No music: a song is added in Instagram
import sys, json, numpy as np, wave
E = json.load(open(sys.argv[2])); T = E["length"]; sr = 48000; N = int(T * sr); t = np.arange(N) / sr; rng = np.random.default_rng(5); out = np.zeros((N, 2))
def band(x, lo, hi): F = np.fft.rfft(x); q = np.fft.rfftfreq(len(x), 1 / sr); return np.fft.irfft(F * (1 / (1 + (q / hi) ** 6)) * (1 - 1 / (1 + (q / max(lo, 1)) ** 6)), len(x))
ss = lambda a, b, x: (lambda u: u * u * (3 - 2 * u))(np.clip((x - a) / (b - a), 0, 1)); nz = lambda n: rng.normal(0, 1, n); Q = lambda d: np.arange(int(d * sr)) / sr
def put(s, x, p=0, g=1): s = int(s * sr); x = x[:max(0, N - s)]; out[s:s + len(x), 0] += x * g * (1 - max(0, p)); out[s:s + len(x), 1] += x * g * (1 + min(0, p))
def click(s): q = Q(.05); put(s, nz(len(q)) * np.exp(-q * 420) * .30 + np.sin(2 * np.pi * 1900 * q) * np.exp(-q * 230) * .20)
def thud(s, f, d, g, p=0): q = Q(.4); put(s, np.sin(2 * np.pi * (f * q + 3 * (1 - np.exp(-q * 30)))) * np.exp(-q * d) + .3 * band(nz(len(q)), 200, 1800) * np.exp(-q * 70), p, g)
def noise(s, d, g, lo, hi, p=0): q = Q(d); put(s, band(nz(len(q)), lo, hi) * np.sin(np.pi * q / d) ** 1.5, p, g)
def ring(s, g, p=0): q = Q(.7); put(s, sum(np.sin(2 * np.pi * f * q) * np.exp(-q * d) for f, d in ((412, 11), (1130, 17), (2280, 26))) / 3, p, g)   # thin steel
[click(c) for c in E["clicks"]]
for s in E["trays"]: thud(s + .25, 120, 24, .30, -.2); noise(s + .55, 1.0, .20, 300, 2600, -.2); ring(s + 1.55, .16, -.2); thud(s + 1.55, 95, 20, .28, -.2); noise(s + 1.5, 2.2, .045, 3000, 9000, -.1)   # latch, rails, stop, steam
for s in E["shuts"]: noise(s, .7, .16, 300, 2200, -.2); thud(s + .75, 90, 18, .34, -.2); ring(s + .76, .10, -.2)
for s in E["cuts"]:
    for i in range(5): noise(s + i * .13, .12, .22, 900, 5200, (-.2, .1)[i % 2])
    thud(s + .68, 190, 34, .20)
for s in E["sprinkle"]: [put(s + rng.uniform(0, .5), (lambda q: nz(len(q)) * np.exp(-q * 900))(Q(.03)), rng.uniform(-.5, .2), rng.uniform(.03, .10)) for _ in range(60)]
for s in E["bags"]:   # paper
    noise(s, .5, .10, 500, 2500); [put(s + .55 + rng.uniform(0, .45), band(nz(int(.04 * sr)), 1500, 8000) * np.hanning(int(.04 * sr)), rng.uniform(-.7, -.2), rng.uniform(.10, .30)) for _ in range(16)]; thud(s + .9, 140, 30, .16, -.5)
k = ss(0, 1.5, t) * (1 - ss(E["end"] - .4, E["end"] + .4, t)); out += (band(nz(N), 40, 260) * .10 * (1 + .15 * np.sin(t * 2.1)) * k)[:, None]
for s in rng.uniform(1, E["end"], 30): put(s, (lambda q: nz(len(q)) * np.exp(-q * 800))(Q(.04)), rng.uniform(-.7, .1), rng.uniform(.02, .07))   # crust crackling
out *= (np.minimum(1, t / .03) * np.minimum(1, (T - t) / .4))[:, None]; out = np.tanh(out * 3); out *= .8 / np.abs(out).max(); w = wave.open(sys.argv[1], "wb"); w.setnchannels(2); w.setsampwidth(2); w.setframerate(sr); w.writeframes((out * 32767).astype("<i2").tobytes()); w.close(); print("OK")
