"""Audio de "Siempre hay tiempo para las cosas importantes". Todo sintetizado (sin derechos).
Mañana alegre → puerta se cierra (silencio) → piano triste + reloj → manija → regreso corriendo → besito y música cálida.
Uso: python sonido_despedida.py salida.wav"""
import sys, math
import numpy as np, soundfile as sf
SR = 44100; DUR = 14.0; N = int(DUR * SR)
mus = np.zeros((N, 2)); fx = np.zeros((N, 2)); rng = np.random.default_rng(11)
def env(n, a=0.005, d=0.3, s=0.0, r=0.05):
    t = np.arange(n) / SR
    e = np.where(t < a, t / a, np.exp(-(t - a) / max(d, 1e-3)) * (1 - s) + s)
    tail = int(r * SR)
    if tail and n > tail: e[-tail:] *= np.linspace(1, 0, tail)
    return e
def add(buf, t0, x, pan=0.0, g=1.0):
    i = int(t0 * SR)
    if i >= N or i < 0: return
    x = x[: N - i]; l, r = math.cos((pan + 1) * math.pi / 4), math.sin((pan + 1) * math.pi / 4)
    buf[i:i + len(x), 0] += x * l * g; buf[i:i + len(x), 1] += x * r * g
def tono(f, dur, harm=(1,), a=0.005, d=0.3, s=0.0, vib=0.0, fend=None):
    n = int(dur * SR); t = np.arange(n) / SR
    ff = f if fend is None else f * (fend / f) ** (t / dur)
    ph = 2 * np.pi * np.cumsum(ff * (1 + vib * np.sin(2 * np.pi * 5.5 * t))) / SR
    return sum(np.sin(ph * (k + 1)) * h for k, h in enumerate(harm)) * env(n, a, d, s)
def ruido(dur, a=0.002, d=0.1, suave=0):
    n = int(dur * SR); x = rng.standard_normal(n)
    for _ in range(suave): x = np.convolve(x, np.ones(8) / 8, mode="same")
    return x * env(n, a, d)
def mix(*xs):
    n = max(len(x) for x in xs); o = np.zeros(n)
    for x in xs: o[:len(x)] += x
    return o
nota = lambda m: 440 * 2 ** ((m - 69) / 12)
piano = lambda m, dur=1.6, g=1: tono(nota(m), dur, (1, 0.45, 0.2, 0.08), a=0.004, d=0.7) * g

# 1) mañana alegre (0–3 s): piano saltarín en Do
for i, m in enumerate([72, 76, 79, 76, 74, 77, 81, 77, 76, 79, 84, 79]):
    add(mus, 0.05 + i * 0.25, piano(m, 0.6), -0.1, 0.10)
for i, m in enumerate([48, 53, 55]): add(mus, 0.05 + i * 1.0, piano(m, 1.0), 0, 0.12)
for i in range(9): add(fx, 0.95 + i * 0.22, mix(tono(160, 0.06, (1,), a=0.001, d=0.02), ruido(0.04, d=0.01) * 0.3), 0.3, 0.14)  # pasos
# puerta: rechinido y portazo
def rechinido(t, dur=0.6, g=0.12):
    n = int(dur * SR); tt = np.arange(n) / SR
    x = np.sin(2 * np.pi * np.cumsum(600 + 250 * np.sin(2 * np.pi * 3 * tt) + 80 * rng.standard_normal(n) * 0.2) / SR) * env(n, 0.05, dur, 0.5, 0.1)
    add(fx, t, x, 0.5, g)
rechinido(2.0); add(fx, 3.0, mix(tono(70, 0.4, (1, 0.5), a=0.001, d=0.12, fend=45), ruido(0.2, d=0.06, suave=2)), 0.4, 0.5)
f = int(0.15 * SR); i = int(2.95 * SR); mus[i:i + f] *= np.linspace(1, 0, f)[:, None]; mus[i + f:] = 0
# 2) triste (3.3–7.3 s): piano en La menor, lento
for t0, ms in [(3.4, [57, 60, 64]), (4.6, [53, 57, 60]), (5.8, [48, 52, 55]), (6.8, [55, 59, 62])]:
    for m in ms: add(mus, t0, piano(m, 2.4, 1), 0, 0.06)
for t0, m in [(3.6, 76), (4.1, 72), (4.85, 77), (5.3, 76), (6.0, 72), (6.5, 71)]:
    add(mus, t0, piano(m, 1.8), -0.1, 0.09)
for i in range(4): add(fx, 5.6 + i * 0.5, mix(tono(2600, 0.02, (1,), a=0.0005, d=0.006), ruido(0.01, d=0.004) * 0.4), 0.3, 0.12)  # reloj
for i in range(5): add(fx, 6.6 + i * 0.09, mix(tono(1400 + i * 90, 0.04, (1, 0.5), a=0.001, d=0.015), ruido(0.03, d=0.01) * 0.5), 0.5, 0.2)  # manija
# 3) esperanza
for i, m in enumerate([79, 84, 88]): add(fx, 7.3 + i * 0.09, tono(nota(m), 0.8, (1, 0, 0.25), d=0.35), 0, 0.09)
# 4) regresa
rechinido(8.0, 0.4, 0.09)
for i in range(6): add(fx, 8.2 + i * 0.14, mix(tono(170, 0.05, (1,), a=0.001, d=0.02), ruido(0.04, d=0.01) * 0.3), 0.2, 0.18)
# 5) besito + música cálida hasta el final
B = 9.5
add(fx, B, tono(900, 0.12, (1, 0.3), a=0.002, d=0.05, fend=300) * 0.8, 0, 0.3)
for i, m in enumerate([84, 88, 91, 96]): add(fx, B + 0.15 + i * 0.08, tono(nota(m), 0.9, (1, 0, 0.25), d=0.4), -0.3 + 0.2 * i, 0.09)
for j, (t0, ms) in enumerate([(9.6, [48, 60, 64, 67]), (10.8, [53, 60, 65, 69]), (12.0, [55, 59, 62, 67]), (13.0, [48, 60, 64, 67])]):
    for m in ms: add(mus, t0, tono(nota(m), 1.6, (1, 0.3, 0.1), a=0.15, d=1.0, s=0.4), 0, 0.045)
for t0, m in [(9.7, 76), (10.2, 79), (10.7, 84), (11.2, 81), (11.7, 77), (12.2, 79), (12.7, 83), (13.2, 84)]:
    add(mus, t0, piano(m, 1.4), -0.1, 0.09)
for i in range(7): add(fx, 11.7 + i * 0.22, mix(tono(160, 0.06, (1,), a=0.001, d=0.02), ruido(0.04, d=0.01) * 0.3), 0.3, 0.1)
rechinido(12.3, 0.5, 0.07); add(fx, 13.4, tono(80, 0.3, (1, 0.5), a=0.001, d=0.1, fend=50), 0.4, 0.25)
f = int(0.6 * SR); mus[-f:] *= np.linspace(1, 0.3, f)[:, None]
mezcla = mus + fx; mezcla /= max(1e-6, np.abs(mezcla).max()) / 0.9
sf.write(sys.argv[1], mezcla, SR); print("listo")
