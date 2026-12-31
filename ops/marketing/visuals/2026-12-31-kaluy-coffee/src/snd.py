# python snd.py out.wav : own sound, made here. flame and cracks that follow the roast, grinder, pouring, two clicks
import sys, numpy as np, wave
sr = 48000; T = 18.6; N = int(T * sr); t = np.arange(N) / sr; rng = np.random.default_rng(4); out = np.zeros((N, 2))
def band(x, lo, hi): F = np.fft.rfft(x); q = np.fft.rfftfreq(len(x), 1 / sr); return np.fft.irfft(F * (1 / (1 + (q / hi) ** 6)) * (1 - 1 / (1 + (q / max(lo, 1)) ** 6)), len(x))
ss = lambda a, b, x: (lambda u: u * u * (3 - 2 * u))(np.clip((x - a) / (b - a), 0, 1)); nz = lambda: rng.normal(0, 1, N)
def put(s, x, p=0, g=1): s = int(s * sr); x = x[:max(0, N - s)]; out[s:s + len(x), 0] += x * g * (1 - max(0, p)); out[s:s + len(x), 1] += x * g * (1 + min(0, p))
bed = band(nz(), 60, 420); hiss = band(nz(), 900, 5200); fire = ss(.5, 3.5, t) * (1 - ss(8.6, 9.3, t)); out += (bed * .10 * (1 + .4 * np.sin(t * 7) * np.sin(t * 2.3)) * fire + hiss * .018 * ss(2, 5, t) * (1 - ss(8.6, 9.2, t)))[:, None]
for f, a in ((55, .07), (82.4, .045), (110, .03), (164.8, .016)): out += (a * np.sin(2 * np.pi * f * t) * (.7 + .3 * np.sin(.8 * t + f)))[:, None]
bt = 60 / 92
for i in range(int(T / bt)): q = np.arange(int(.4 * sr)) / sr; put(i * bt, np.sin(2 * np.pi * (46 * q - 9 * np.exp(-q * 28) / 28 * 6)) * np.exp(-q * 9) * (.30 if i % 2 == 0 else .15))
def crack(s, g): q = np.arange(int(.07 * sr)) / sr; f = rng.uniform(900, 2600); put(s, (rng.normal(0, 1, len(q)) * np.exp(-q * 600) + .8 * np.sin(2 * np.pi * f * q) * np.exp(-q * 190)), rng.uniform(-.6, .6), g)
for c, n, w in ((2.15, 26, .5), (3.3, 34, .6)):   # first and second crack
    for s in rng.normal(c, w * .5, n): crack(s, rng.uniform(.08, .26))
for s in rng.uniform(4, 8.6, 20): crack(s, rng.uniform(.03, .10))
def click(s): q = np.arange(int(.05 * sr)) / sr; put(s, rng.normal(0, 1, len(q)) * np.exp(-q * 420) * .30 + np.sin(2 * np.pi * 1900 * q) * np.exp(-q * 230) * .20)
click(.45); click(8.7); click(15.9)
g = ss(8.85, 9.05, t) * (1 - ss(10.4, 11.3, t)); out += (band(nz(), 250, 3800) * g * .24 * (.75 + .25 * np.sign(np.sin(2 * np.pi * 47 * t)) * .8) + np.sin(2 * np.pi * 94 * t + 2 * np.sin(2 * np.pi * 47 * t)) * g * .07)[:, None]   # grinder
P0 = 11.5; pr = ss(P0, P0 + .25, t) * (1 - ss(14.2, 14.5, t)); up = np.clip((t - P0) / 2.9, 0, 1); ph = np.cumsum(2 * np.pi * (520 + 900 * up ** 1.4) / sr); pour = band(nz(), 500, 3000) * .10 + band(nz(), 200, 900) * .10 * (1 + .5 * np.sin(t * 40) * np.sin(t * 13)); out += ((pour + .03 * np.sin(ph) * band(nz(), 5, 30) * 6) * pr)[:, None]
for s in rng.uniform(P0 + .1, 14.3, 60): q = np.arange(int(.06 * sr)) / sr; f = rng.uniform(500, 1100) * (1 + (s - P0) * .16); put(s, np.sin(2 * np.pi * (f * q + 2600 * q * q)) * np.exp(-q * 70), rng.uniform(-.4, .4), .055)
for k, f in enumerate((523.25, 659.25, 783.99)): q = np.arange(int(1.6 * sr)) / sr; put(15.95 + k * .09, np.sin(2 * np.pi * f * q) * np.exp(-q * 3.4), 0, .07)
out *= (np.minimum(1, t / .03) * np.minimum(1, (T - t) / .4))[:, None]; out = np.tanh(out * 1.5); out *= .8 / np.abs(out).max(); w = wave.open(sys.argv[1], "wb"); w.setnchannels(2); w.setsampwidth(2); w.setframerate(sr); w.writeframes((out * 32767).astype("<i2").tobytes()); w.close(); print("OK")
