"""Audio de los viejitos en la terraza (16.5 s): vals suave de piano y cajita, pajaritos, viento y globos."""
import sys, math
import numpy as np, soundfile as sf
SR = 44100; DUR = 16.5; N = int(DUR * SR); b = np.zeros((N, 2)); rng = np.random.default_rng(9)
def env(n, a=0.005, d=0.3, s=0.0):
    t = np.arange(n) / SR; return np.where(t < a, t / a, np.exp(-(t - a) / max(d, 1e-3)) * (1 - s) + s)
def add(t0, x, pan=0.0, g=1.0):
    i = int(t0 * SR)
    if i >= N: return
    x = x[: N - i]; l, r = math.cos((pan + 1) * math.pi / 4), math.sin((pan + 1) * math.pi / 4)
    b[i:i + len(x), 0] += x * l * g; b[i:i + len(x), 1] += x * r * g
def tono(f, dur, harm=(1,), a=0.005, d=0.3, s=0.0, fend=None):
    n = int(dur * SR); t = np.arange(n) / SR; ff = f if fend is None else f * (fend / f) ** (t / dur)
    ph = 2 * np.pi * np.cumsum(ff) / SR; return sum(np.sin(ph * (k + 1)) * h for k, h in enumerate(harm)) * env(n, a, d, s)
nota = lambda m: 440 * 2 ** ((m - 69) / 12)
piano = lambda m, d=2.0: tono(nota(m), d, (1, 0.45, 0.2, 0.08), a=0.004, d=0.9)
caja = lambda m: tono(nota(m), 1.6, (1, 0, 0.35, 0, 0.12), a=0.002, d=0.6)
B = 60 / 84
prog = [(53, [65, 69, 72]), (48, [64, 67, 72]), (50, [62, 65, 69]), (55, [62, 67, 71])]
mel = [72, 74, 76, 79, 77, 76, 74, 72, 74, 76, 74, 71, 72, None, 76, 79, 81, 79, 77, 76, 74, 76, 77, 79]
t0 = 0.2; c = 0
while t0 < DUR - 0.4:
    r, ac = prog[c % 4]
    add(t0, piano(r - 12, 3 * B), 0, 0.13)
    for j in (1, 2):
        for m in ac: add(t0 + j * B, piano(m, B * 1.1), 0.1, 0.03)
    for j in range(3):
        m = mel[(c * 3 + j) % len(mel)]
        if m: add(t0 + j * B, caja(m), -0.15, 0.08)
    t0 += 3 * B; c += 1
for i in range(14):  # pajaritos
    tt = 0.3 + i * 1.15 + rng.uniform(0, 0.4)
    for j in range(2 + i % 2): add(tt + j * 0.09, tono(3200 + rng.uniform(-300, 600), 0.07, (1,), d=0.03, fend=4300), 0.6 if i % 2 else -0.6, 0.035)
n = N; w = rng.standard_normal(n)
for _ in range(4): w = np.convolve(w, np.ones(40) / 40, mode="same")
b[:, 0] += w * 0.03; b[:, 1] += np.roll(w, 2000) * 0.03  # viento suave
for t0 in [0.9, 4.3, 8.1, 10.8]: add(t0, tono(520, 0.12, (1, 0.3), a=0.001, d=0.05, fend=900), 0, 0.12)  # globo
for i, m in enumerate([72, 76, 79, 84, 88]): add(13.6 + i * 0.1, tono(nota(m), 1.4, (1, 0, 0.3), d=0.6), -0.3 + 0.15 * i, 0.07)
f = int(0.8 * SR); b[-f:] *= np.linspace(1, 0, f)[:, None]
b /= np.abs(b).max() / 0.9; sf.write(sys.argv[1], b, SR); print("listo")
