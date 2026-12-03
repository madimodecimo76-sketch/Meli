"""Audio de los 3 momentos (estaciones, tiempo sin ti, desde arriba). Todo sintetizado, melodías originales.
Uso: python sonido_momentos.py carpeta_salida"""
import sys, math
import numpy as np, soundfile as sf
SR = 44100; OUT = sys.argv[1]; rng = np.random.default_rng(5)
def env(n, a=0.005, d=0.3, s=0.0, r=0.05):
    t = np.arange(n) / SR
    e = np.where(t < a, t / a, np.exp(-(t - a) / max(d, 1e-3)) * (1 - s) + s)
    tail = int(r * SR)
    if tail and n > tail: e[-tail:] *= np.linspace(1, 0, tail)
    return e
class Pista:
    def __init__(s, dur): s.N = int(dur * SR); s.b = np.zeros((s.N, 2))
    def add(s, t0, x, pan=0.0, g=1.0):
        i = int(t0 * SR)
        if i >= s.N or i < 0: return
        x = x[: s.N - i]; l, r = math.cos((pan + 1) * math.pi / 4), math.sin((pan + 1) * math.pi / 4)
        s.b[i:i + len(x), 0] += x * l * g; s.b[i:i + len(x), 1] += x * r * g
    def save(s, nombre, fin=0.8):
        f = int(fin * SR); s.b[-f:] *= np.linspace(1, 0.2, f)[:, None]
        s.b /= max(1e-6, np.abs(s.b).max()) / 0.9; sf.write(f"{OUT}/{nombre}", s.b, SR)
def tono(f, dur, harm=(1,), a=0.005, d=0.3, s=0.0, vib=0.0, fend=None):
    n = int(dur * SR); t = np.arange(n) / SR
    ff = f if fend is None else f * (fend / f) ** (t / dur)
    ph = 2 * np.pi * np.cumsum(ff * (1 + vib * np.sin(2 * np.pi * 5.5 * t))) / SR
    return sum(np.sin(ph * (k + 1)) * h for k, h in enumerate(harm)) * env(n, a, d, s)
def ruido(dur, a=0.002, d=0.1, suave=0):
    n = int(dur * SR); x = rng.standard_normal(n)
    for _ in range(suave): x = np.convolve(x, np.ones(8) / 8, mode="same")
    return x * env(n, a, d)
nota = lambda m: 440 * 2 ** ((m - 69) / 12)
piano = lambda m, dur=1.6: tono(nota(m), dur, (1, 0.45, 0.2, 0.08), a=0.004, d=0.7)
caja = lambda m, dur=1.4: tono(nota(m), dur, (1, 0, 0.35, 0, 0.12), a=0.002, d=0.5)

# ---------- 1. Estaciones (15 s): piano tranquilo + sonidos de cada estación ----------
P = Pista(15.0)
B = 0.5
prog = [(48, [64, 67, 72]), (55, [62, 67, 71]), (57, [64, 69, 72]), (53, [65, 69, 72])]
mel = [76, 79, 81, 79, 77, 76, 74, 72, 74, 76, 79, 84, 83, 81, 79, 77]
for c in range(int(15 / (4 * B)) + 1):
    t0 = c * 4 * B; r, ac = prog[c % 4]
    P.add(t0, piano(r - 12, 2.0), 0, 0.14)
    for j, m in enumerate(ac): P.add(t0 + 0.5 + j * 0.5, piano(m, 1.2), 0.1, 0.05)
    for j in range(2):
        m = mel[(c * 2 + j) % len(mel)]; P.add(t0 + j * 1.0, caja(m), -0.15, 0.09)
for i in range(6): P.add(0.4 + i * 0.5, tono(3200 + (i % 3) * 400, 0.12, (1,), d=0.06, fend=4200 - (i % 2) * 800), -0.6, 0.05)  # pajaritos
for i in range(5): P.add(3.6 + i * 0.6, tono(nota(96 + (i % 3) * 3), 0.6, (1,), d=0.3), 0.5, 0.05)  # brillo de verano
n = int(2.5 * SR); P.add(7.0, ruido(2.5, a=0.8, d=2.0, suave=3) * np.sin(np.linspace(0, np.pi, n)), 0.3, 0.12)  # viento de otoño
for i in range(6): P.add(10.3 + i * 0.5, tono(nota(91 + (i % 2) * 5), 1.0, (1, 0, 0.3), d=0.5), 0, 0.06)  # campanitas de invierno
P.save("estaciones.wav")

# ---------- 2. Tiempo sin ti (13 s): tic-tac lento y grave → llega él → música rápida ----------
P = Pista(13.0); L = 6.6
for i in range(int(L / 1.2)):
    P.add(0.05 + i * 1.2, tono(1800 if i % 2 == 0 else 1300, 0.03, (1,), a=0.0005, d=0.01), 0.2, 0.25)
    P.add(0.05 + i * 1.2, tono(110, 0.4, (1,), a=0.002, d=0.25), 0, 0.10)
dr = tono(nota(45), L, (1, 0.4), a=1.0, d=10, s=1); P.add(0, dr, 0, 0.05)  # zumbido triste
for t0, m in [(1.0, 69), (2.6, 67), (4.2, 64), (5.6, 62)]: P.add(t0, piano(m, 2.0), -0.1, 0.07)
P.add(L - 0.3, tono(500, 0.4, (1,), a=0.05, d=0.3, s=0.5), 0.5, 0.05)  # puerta
P.add(L, ruido(0.6, a=0.02, d=0.4, suave=1), 0, 0.15)  # whoosh de color
for i, m in enumerate([72, 76, 79, 84]): P.add(L + 0.05 + i * 0.07, caja(m, 0.9), 0, 0.12)
Bq = 60 / 150; t0 = L + 0.4; c = 0
while t0 < 13:
    r = [48, 53, 55, 53][c % 4]
    for j in range(4):
        P.add(t0 + j * Bq, piano(r - 12 + (7 if j % 2 else 0), 0.4), 0, 0.12)
        P.add(t0 + j * Bq, ruido(0.05, d=0.02), 0.4, 0.06 if j % 2 else 0.03)
        P.add(t0 + j * Bq + Bq / 2, caja([76, 79, 84, 81, 79, 77, 76, 74][(c * 4 + j) % 8], 0.6), -0.2, 0.09)
    t0 += 4 * Bq; c += 1
for i in range(10): P.add(L + 0.6 + i * 0.28, tono(600, 0.25, (1,), d=0.15, fend=1800), 0.3, 0.04)  # manecillas girando
P.save("tiempo.wav")

# ---------- 3. Desde arriba (11 s): canción de cuna, grillos y revelación ----------
P = Pista(11.0); R = 7.2
for i in range(40): P.add(i * 0.27 + (i % 3) * 0.03, tono(4300, 0.05, (1,), a=0.002, d=0.02) * (0.5 + 0.5 * (i % 2)), 0.6 if i % 2 else -0.6, 0.025)  # grillos
cuna = [72, 76, 79, 76, 74, 77, 79, 77, 72, 76, 79, 84, 83, 79, 77, 76]
for i, m in enumerate(cuna):
    if i * 0.6 < 11: P.add(0.2 + i * 0.6, caja(m, 1.6), -0.1, 0.1)
for j, (t0, r) in enumerate([(0.2, 48), (2.6, 53), (5.0, 55), (7.4, 48), (9.8, 53)]): P.add(t0, piano(r - 12, 2.6), 0, 0.12)
for i, m in enumerate([72, 76, 79, 84, 88, 91]): P.add(R - 0.3 + i * 0.12, tono(nota(m), 1.6, (1, 0, 0.3), d=0.8), -0.4 + 0.15 * i, 0.08)
P.add(R, tono(nota(60), 3.0, (1, 0.4, 0.2), a=0.6, d=2.0, s=0.5), 0, 0.06)
P.save("arriba.wav")
print("listo")
