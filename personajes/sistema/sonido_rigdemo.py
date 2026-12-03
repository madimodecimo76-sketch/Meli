"""Audio de la demo del sistema de personajes (11 s)."""
import sys, math
import numpy as np, soundfile as sf
SR = 44100; DUR = 11.0; N = int(DUR * SR); b = np.zeros((N, 2))
def env(n, a=0.005, d=0.3, s=0.0):
    t = np.arange(n) / SR; return np.where(t < a, t / a, np.exp(-(t - a) / max(d, 1e-3)) * (1 - s) + s)
def add(t0, x, pan=0.0, g=1.0):
    i = int(t0 * SR); x = x[: N - i]; l, r = math.cos((pan + 1) * math.pi / 4), math.sin((pan + 1) * math.pi / 4)
    b[i:i + len(x), 0] += x * l * g; b[i:i + len(x), 1] += x * r * g
def tono(f, dur, harm=(1,), a=0.005, d=0.3, s=0.0, fend=None, vib=0.0):
    n = int(dur * SR); t = np.arange(n) / SR; ff = f if fend is None else f * (fend / f) ** (t / dur)
    ph = 2 * np.pi * np.cumsum(ff * (1 + vib * np.sin(2 * np.pi * 5.5 * t))) / SR
    return sum(np.sin(ph * (k + 1)) * h for k, h in enumerate(harm)) * env(n, a, d, s)
nota = lambda m: 440 * 2 ** ((m - 69) / 12)
uke = lambda m, d=0.8: tono(nota(m), d, (1, 0.5, 0.25, 0.1), a=0.002, d=0.25)
prog = [0, 5, 7, 0, 9, 5, 7, 0]
for c in range(6):
    for j, (m, o) in enumerate([(60, 0), (64, 0.25), (67, 0.5), (64, 0.75), (60, 1.0), (64, 1.25), (67, 1.5), (72, 1.75)]):
        if c * 2 + o < DUR - 0.3: add(c * 2 + o, uke(m + prog[c % 8] - 12 * (j == 0)), -0.2, 0.06)
for t0 in [0.4, 1.9, 4.9, 7.9, 9.9]: add(t0, tono(2200, 0.05, (1,), d=0.02, fend=3200), 0.3, 0.05)
add(0.95, tono(400, 0.3, (1,), d=0.2, fend=750), 0, 0.12); add(1.4, tono(700, 0.3, (1,), d=0.2, fend=420), 0, 0.12)
add(1.72, tono(300, 0.45, (1, 0.3), d=0.3, fend=900), 0, 0.16); add(2.17, tono(90, 0.2, (1, 0.5), d=0.07, fend=55), 0, 0.3)
add(2.2, tono(500, 0.25, (1, 0.4), d=0.15, fend=1300), 0, 0.15)
for t0 in (2.7, 3.55):  # giro: whoosh
    n = int(0.3 * SR); add(t0, np.random.default_rng(1).standard_normal(n) * env(n, 0.12, 0.15) * np.sin(np.linspace(0, np.pi, n)), 0, 0.15)
for t0 in (4.1, 4.45, 5.45, 7.0, 7.25):  # pop de ropa/objeto
    add(t0, tono(600, 0.12, (1, 0.3), a=0.001, d=0.05, fend=1100), 0, 0.22)
for i, m in enumerate([84, 88, 91]): add(5.5 + i * 0.08, tono(nota(m), 0.7, (1, 0, 0.3), d=0.3), 0.2, 0.07)
for i in range(6): add(6.8 + i * 0.13, tono(170 + (i % 2) * 30, 0.05, (1,), a=0.001, d=0.02), 0.4, 0.12)  # llega Argos
for i, m in enumerate([72, 76, 79, 84, 88, 91]): add(8.1 + i * 0.08, tono(nota(m), 1.0, (1, 0, 0.3), d=0.45), -0.3 + 0.12 * i, 0.08)
for i in range(4):
    for o in (0, 0.18): add(8.4 + i * 0.6 + o, tono(70, 0.15, (1,), d=0.06, fend=50), 0, 0.22)
f = int(0.6 * SR); b[-f:] *= np.linspace(1, 0, f)[:, None]
b /= np.abs(b).max() / 0.9; sf.write(sys.argv[1], b, SR); print("listo")
