"""Audio de "El osito" (21.5 s): ukelele tierno, efectos por escena y cajita musical de noche."""
import sys, math
import numpy as np, soundfile as sf
SR = 44100; DUR = 21.5; N = int(DUR * SR); b = np.zeros((N, 2)); rng = np.random.default_rng(12)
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
def ruido(dur, a=0.002, d=0.1):
    n = int(dur * SR); return rng.standard_normal(n) * env(n, a, d)
nota = lambda m: 440 * 2 ** ((m - 69) / 12)
uke = lambda m, d=0.7: tono(nota(m), d, (1, 0.5, 0.25, 0.1), a=0.002, d=0.22)
caja = lambda m: tono(nota(m), 1.6, (1, 0, 0.35, 0, 0.12), a=0.002, d=0.6)
# música de día (0–15.6): ukelele saltarín
B = 0.25; prog = [0, 5, 7, 0]
for c in range(int(15.6 / 2)):
    for j, m in enumerate([60, 64, 67, 72, 67, 64, 60, 64]):
        add(c * 2 + j * B, uke(m + prog[c % 4] - (12 if j == 0 else 0)), -0.2, 0.06)
mel = [76, 79, 81, 79, 76, 74, 72, 74]
for i in range(int(15.6 / 0.5)): add(4.4 + i * 0.5 if 4.4 + i * 0.5 < 15.4 else 99, caja(mel[i % 8]), 0.15, 0.05)
# noche (15.6–21.5): canción de cuna lenta
for i, m in enumerate([72, 76, 79, 76, 77, 81, 79, 77, 76, 79, 72]):
    add(15.8 + i * 0.52, caja(m), 0, 0.1)
for t0, r in [(15.8, 48), (17.9, 53), (19.9, 48)]: add(t0, tono(nota(r - 12), 2.4, (1, 0.4), a=0.05, d=1.4), 0, 0.12)
for i in range(30): add(15.7 + i * 0.19, tono(4300, 0.04, (1,), d=0.015) * (0.6 if i % 2 else 1), 0.6, 0.02)  # grillos
# efectos
for i in range(9): add(0.6 + i * 0.18, tono(160, 0.06, (1,), a=0.001, d=0.02), 0.3, 0.14)  # pasos de Argos
for i, m in enumerate([84, 88, 91, 96]): add(2.6 + i * 0.07, tono(nota(m), 0.9, (1, 0, 0.3), d=0.4), 0, 0.09)  # ¡ta-da!
add(4.45, tono(500, 0.25, (1, 0.4), d=0.15, fend=1300), 0, 0.16)  # sorpresa
add(5.1, tono(400, 0.5, (1, 0.3), d=0.3, fend=1000), 0, 0.12)
add(5.75, tono(520, 1.0, (1, 0.5, 0.2), a=0.08, d=0.6, s=0.3, fend=700), 0, 0.07)  # "awww"
for i in range(10): add(7.9 + i * 0.26, ruido(0.05, d=0.02) * 0.8 + 0, 0.2, 0.08)  # ñam ñam
for i in range(10): add(10.3 + i * 0.25, tono(3300 + (i % 3) * 300, 0.07, (1,), d=0.03, fend=4200), -0.6, 0.04)  # pajaritos
add(14.1, tono(140, 0.5, (1, 0.6), a=0.02, d=0.35, s=0.4), 0.3, 0.1)  # gruñidito celoso
add(17.6, tono(300, 0.4, (1,), a=0.02, d=0.25, fend=600), 0.4, 0.05); add(19.2, tono(90, 0.25, (1, 0.4), d=0.1, fend=55), 0, 0.15)
for i, m in enumerate([72, 76, 79, 84]): add(19.6 + i * 0.1, tono(nota(m), 1.2, (1, 0, 0.3), d=0.5), -0.3 + 0.2 * i, 0.06)
f = int(0.8 * SR); b[-f:] *= np.linspace(1, 0, f)[:, None]; b /= np.abs(b).max() / 0.9; sf.write(sys.argv[1], b, SR); print("listo")
