# python snd.py out.wav (the coffee starts O seconds in, after the machine) : own sound, made here. the shelf, flame and cracks that follow the roast, grinder, tamper, coffee, milk, a spoon of sugar, clicks. No music: a song is added in Instagram
import sys, numpy as np, wave
sr = 48000; T = 41.8; O = 10.45; N = int(T * sr); t = np.arange(N) / sr - O; rng = np.random.default_rng(4); out = np.zeros((N, 2))
def band(x, lo, hi): F = np.fft.rfft(x); q = np.fft.rfftfreq(len(x), 1 / sr); return np.fft.irfft(F * (1 / (1 + (q / hi) ** 6)) * (1 - 1 / (1 + (q / max(lo, 1)) ** 6)), len(x))
ss = lambda a, b, x: (lambda u: u * u * (3 - 2 * u))(np.clip((x - a) / (b - a), 0, 1)); nz = lambda: rng.normal(0, 1, N)
def put(s, x, p=0, g=1): s = int((s + O) * sr); x = x[:max(0, N - s)]; out[s:s + len(x), 0] += x * g * (1 - max(0, p)); out[s:s + len(x), 1] += x * g * (1 + min(0, p))
bed = band(nz(), 60, 420); hiss = band(nz(), 900, 5200); fire = ss(3.3, 5.5, t) * (1 - ss(8.2, 8.9, t)); out += (bed * .10 * (1 + .4 * np.sin(t * 7) * np.sin(t * 2.3)) * fire + hiss * .018 * ss(4.6, 7, t) * (1 - ss(8.2, 8.8, t)))[:, None]
def crack(s, g): q = np.arange(int(.07 * sr)) / sr; f = rng.uniform(900, 2600); put(s, (rng.normal(0, 1, len(q)) * np.exp(-q * 600) + .8 * np.sin(2 * np.pi * f * q) * np.exp(-q * 190)), rng.uniform(-.6, .6), g)
for c, n, w in ((5.3, 26, .45), (6.35, 34, .5)):   # first and second crack
    for s in rng.normal(c, w * .5, n): crack(s, rng.uniform(.08, .26))
for s in rng.uniform(6.8, 8.2, 14): crack(s, rng.uniform(.03, .10))
def click(s): q = np.arange(int(.05 * sr)) / sr; put(s, rng.normal(0, 1, len(q)) * np.exp(-q * 420) * .30 + np.sin(2 * np.pi * 1900 * q) * np.exp(-q * 230) * .20)
[click(c) for c in (1.52 - O, 3.12 - O, 5.42 - O, 9.32 - O, 10.12 - O, 11.32 - O, 2.47, 3.37, 8.22, 17.92, 21.22, 21.97, 24.62, 25.32, 27.12, 27.97, 29.22)]
g = ss(8.4, 8.6, t) * (1 - ss(10.2, 10.8, t)); out += (band(nz(), 250, 3800) * g * .24 * (.75 + .25 * np.sign(np.sin(2 * np.pi * 47 * t)) * .8) + np.sin(2 * np.pi * 94 * t + 2 * np.sin(2 * np.pi * 47 * t)) * g * .07)[:, None]   # grinder
def thud(s, f, d, g): q = np.arange(int(.5 * sr)) / sr; put(s, np.sin(2 * np.pi * (f * q + 14 * (1 - np.exp(-q * 30)) / 30 * 6)) * np.exp(-q * d) + .25 * rng.normal(0, 1, len(q)) * np.exp(-q * 120), 0, g)
def ring(s, fs, d, g): q = np.arange(int(.9 * sr)) / sr; put(s, sum(np.sin(2 * np.pi * f * q) for f in fs) * np.exp(-q * d), 0, g)
def whoosh(s, d, g): q = np.arange(int(d * sr)) / sr; put(s, band(rng.normal(0, 1, len(q)), 300, 1800) * np.sin(np.pi * q / d) ** 2, 0, g)
[whoosh(s, .5, .16) for s in (1.5 - O, 3.1 - O, 11.3 - O, 2.4, 16.1, 27.1, 29.2)]
thud(11.55, 88, 11, .42); ring(11.57, (1410, 2230, 3170), 16, .035); ring(12.45, (1180, 1890), 14, .03)   # the tamper meets the coffee, then leaves
thud(13.62, 120, 18, .34); ring(13.64, (760, 1240, 2010), 12, .05)   # locked into the machine
hum = ss(13.8, 14.2, t) * (1 - ss(15.7, 16.0, t)); out += ((np.sin(2 * np.pi * 100 * t) + .4 * np.sin(2 * np.pi * 200 * t)) * .05 * hum)[:, None]
steam = ss(22.0, 22.5, t) * (1 - ss(23.9, 24.3, t)); out += (band(nz(), 1800, 9000) * .085 * steam * (.8 + .2 * np.sin(t * 31) * np.sin(t * 5)))[:, None]   # frothing the milk
def pour(a, b, lo, hi, g):   # liquid filling a glass: the note rises
    pr = ss(a, a + .2, t) * (1 - ss(b - .2, b + .05, t)); up = np.clip((t - a) / (b - a), 0, 1); ph = np.cumsum(2 * np.pi * (lo + (hi - lo) * up ** 1.3) / sr); w = band(nz(), 500, 3000) * .10 + band(nz(), 200, 900) * .10 * (1 + .5 * np.sin(t * 40) * np.sin(t * 13)); out[:] += ((w + .03 * np.sin(ph) * band(nz(), 5, 30) * 6) * pr * g)[:, None]
    for s in rng.uniform(a + .1, b, int((b - a) * 24)): q = np.arange(int(.06 * sr)) / sr; f = rng.uniform(.9, 1.7) * lo * (1 + (s - a) * .3); put(s, np.sin(2 * np.pi * (f * q + 2600 * q * q)) * np.exp(-q * 70), rng.uniform(-.4, .4), .055 * g)
sl = ss(5.4 - O, 5.8 - O, t) * (1 - ss(8.2 - O, 8.7 - O, t)); out += (band(nz(), 150, 900) * .05 * sl * (.7 + .3 * np.sin(t * 9)))[:, None]; thud(10.13 - O, 150, 22, .22)   # the machine turning on the marble, then into the cart
pour(14.35, 15.75, 480, 800, .9); pour(18.45, 20.05, 560, 1400, 1.15)
for c, g in ((25.72, .20), (26.67, .13)): n = int(.55 * sr); q = np.arange(n) / sr; w = rng.normal(0, 1, n); w = np.diff(w, prepend=0) * (rng.random(n) < .25); put(c, w * np.sin(np.pi * np.clip(q / .55, 0, 1)) ** .7, 0, g)   # sugar falling from the spoon, then half a spoon
for k, f in enumerate((523.25, 659.25, 783.99)): q = np.arange(int(1.6 * sr)) / sr; put(29.24 + k * .09, np.sin(2 * np.pi * f * q) * np.exp(-q * 3.4), 0, .07)
t = t + O; out *= (np.minimum(1, t / .03) * np.minimum(1, (T - t) / .4))[:, None]; out = np.tanh(out * 4); out *= .8 / np.abs(out).max(); w = wave.open(sys.argv[1], "wb"); w.setnchannels(2); w.setsampwidth(2); w.setframerate(sr); w.writeframes((out * 32767).astype("<i2").tobytes()); w.close(); print("OK")
