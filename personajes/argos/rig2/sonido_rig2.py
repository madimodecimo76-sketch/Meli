"""Audio de la prueba de Argos por piezas (7 s): efectos sincronizados con cada expresión + ukelele suave."""
import sys, math
import numpy as np, soundfile as sf
SR = 44100; DUR = 7.0; N = int(DUR * SR); b = np.zeros((N, 2)); rng = np.random.default_rng(2)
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
for c in range(int(DUR / 2) + 1):
    for j, (m, o) in enumerate([(60, 0), (64, 0.25), (67, 0.5), (64, 0.75), (60, 1.0), (65, 1.25), (69, 1.5), (65, 1.75)]):
        if c * 2 + o < DUR - 0.3: add(c * 2 + o, uke(m + [0, 0, 5, 7][c % 4] - 12 * (j == 0)), -0.2, 0.06)
for t0 in [0.7, 2.0, 5.9]: add(t0, tono(2200, 0.05, (1,), d=0.02, fend=3200), 0.3, 0.05)       # parpadeos
add(1.1, tono(400, 0.35, (1,), d=0.25, fend=750), 0, 0.12); add(1.85, tono(700, 0.3, (1,), d=0.2, fend=420), 0, 0.12)  # curioso "¿?"
add(2.5, tono(300, 0.45, (1, 0.3), d=0.3, fend=900), 0, 0.16)                                   # brinco
add(3.0, tono(90, 0.2, (1, 0.5), d=0.07, fend=55), 0, 0.3)                                       # aterriza
for i, m in enumerate([84, 88, 91]): add(2.6 + i * 0.1, tono(nota(m), 0.6, (1, 0, 0.25), d=0.3), 0, 0.07)  # risita
for i in range(5): add(3.6 + i * 0.17, tono(1400 + (i % 2) * 300, 0.06, (1,), d=0.03), 0.4, 0.05)  # saludo
add(4.65, tono(520, 0.8, (1, 0.3), a=0.05, d=0.6, s=0.3, fend=330, vib=0.02), 0, 0.09)            # "oww" triste
add(5.4, tono(500, 0.25, (1, 0.4), d=0.15, fend=1300), 0, 0.15)                                  # sorpresa
for i, m in enumerate([72, 76, 79, 84, 88]): add(5.9 + i * 0.07, tono(nota(m), 0.9, (1, 0, 0.3), d=0.4), 0, 0.07)  # amor
for i in range(3):
    for o in (0, 0.18): add(6.0 + i * 0.4 + o, tono(70, 0.15, (1,), d=0.06, fend=50), 0, 0.22)
f = int(0.5 * SR); b[-f:] *= np.linspace(1, 0, f)[:, None]
b /= np.abs(b).max() / 0.9; sf.write(sys.argv[1], b, SR); print("listo")
