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

# ---------- 2. Tiempo sin ti (17.5 s): lento → llega (rápido) → se va → lento otra vez ----------
P = Pista(17.5); L = 6.6; S = 11.4
def lento(t0, t1):
    i = 0
    while t0 + i * 1.2 < t1:
        P.add(t0 + i * 1.2, tono(1800 if i % 2 == 0 else 1300, 0.03, (1,), a=0.0005, d=0.01), 0.2, 0.25)
        P.add(t0 + i * 1.2, tono(110, 0.4, (1,), a=0.002, d=0.25), 0, 0.10); i += 1
lento(0.05, L); lento(S + 0.8, 17.5)
P.add(0, tono(nota(45), L, (1, 0.4), a=1.0, d=10, s=1), 0, 0.05)
P.add(S + 0.6, tono(nota(45), 17.5 - S - 0.6, (1, 0.4), a=1.0, d=10, s=1), 0, 0.05)
for t0, m in [(1.0, 69), (2.6, 67), (4.2, 64), (5.6, 62), (S + 1.2, 69), (S + 2.8, 67), (S + 4.4, 64)]: P.add(t0, piano(m, 2.0), -0.1, 0.07)
P.add(L - 0.3, tono(500, 0.4, (1,), a=0.05, d=0.3, s=0.5), 0.5, 0.05)
P.add(L, ruido(0.6, a=0.02, d=0.4, suave=1), 0, 0.15)
for i, m in enumerate([72, 76, 79, 84]): P.add(L + 0.05 + i * 0.07, caja(m, 0.9), 0, 0.12)
Bq = 60 / 150; t0 = L + 0.4; c = 0
while t0 < S:
    r = [48, 53, 55, 53][c % 4]
    for j in range(4):
        if t0 + j * Bq >= S: break
        P.add(t0 + j * Bq, piano(r - 12 + (7 if j % 2 else 0), 0.4), 0, 0.12)
        P.add(t0 + j * Bq, ruido(0.05, d=0.02), 0.4, 0.06 if j % 2 else 0.03)
        P.add(t0 + j * Bq + Bq / 2, caja([76, 79, 84, 81, 79, 77, 76, 74][(c * 4 + j) % 8], 0.6), -0.2, 0.09)
    t0 += 4 * Bq; c += 1
i0, i1 = int(S * SR), int((S + 0.4) * SR); P.b[i0:i1] *= np.linspace(1, 0, i1 - i0)[:, None]; P.b[i1:int((S + 0.6) * SR)] = 0
for i in range(10): P.add(L + 0.6 + i * 0.28, tono(600, 0.25, (1,), d=0.15, fend=1800), 0.3, 0.04)
P.add(S + 0.1, tono(500, 0.4, (1,), a=0.05, d=0.3, s=0.5), 0.5, 0.05)   # puerta
P.add(S + 1.1, tono(70, 0.4, (1, 0.5), a=0.001, d=0.12, fend=45), 0.4, 0.4)  # se cierra
P.save("tiempo.wav")

# ---------- 3. Yo llegando a mi lugar seguro (14 s) ----------
P = Pista(14.0)
for i in range(int(4.6 / 0.11)): P.add(i * 0.11, tono(170 + (i % 2) * 30, 0.05, (1,), a=0.001, d=0.02), 0.2, 0.12)  # pasos corriendo
P.add(1.6, tono(440, 0.35, (1, 0.5, 0.3), a=0.01, d=0.3, s=0.6), 0.6, 0.06); P.add(2.0, tono(440, 0.25, (1, 0.5, 0.3), a=0.01, d=0.2, s=0.6), 0.6, 0.06)  # claxon
Bq = 60 / 132
for c in range(int(5.2 / (4 * Bq)) + 1):
    for j in range(4):
        t0 = c * 4 * Bq + j * Bq
        if t0 < 5.2: P.add(t0, piano([48, 53, 55, 48][c % 4] - 12, 0.3), 0, 0.12); P.add(t0 + Bq / 2, caja([76, 79, 81, 84][j], 0.5), -0.2, 0.08)
P.add(5.0, ruido(0.5, a=0.05, d=0.3, suave=1), 0, 0.12)  # puerta del edificio
# elevador: bossa de elevador
B = 60 / 100
for c in range(3):
    t0 = 5.3 + c * 4 * B; raiz, ac = [(48, [64, 67, 71, 74]), (45, [64, 67, 69, 72]), (50, [65, 69, 72, 76])][c]
    for (o, m) in [(0, raiz), (1.5 * B, raiz + 7), (2 * B, raiz + 7)]:
        if t0 + o < 8.6: P.add(t0 + o, tono(nota(m - 12), B, (1, 0.35), a=0.01, d=0.5, s=0.3), 0, 0.2)
    for o in [0, 1.5 * B, 2.5 * B]:
        if t0 + o < 8.6:
            for m in ac: P.add(t0 + o, tono(nota(m), 0.8 * B, (1, 0.25), a=0.004, d=0.4, s=0.1), 0.1, 0.035)
for i in range(11): P.add(5.4 + i * 0.27, tono(1200, 0.04, (1,), d=0.02), 0.4, 0.05)  # pisos
P.add(8.5, tono(1318, 1.0, (1, 0.3), d=0.5), 0, 0.2)  # ding
P.add(8.9, tono(300, 0.5, (1,), a=0.01, d=0.3, fend=700), 0, 0.12)  # brinco
P.add(10.0, tono(90, 0.3, (1, 0.5), a=0.002, d=0.1, fend=55), 0, 0.3)  # cae en la cama
P.add(10.1, tono(500, 1.4, (1, 0.4), a=0.1, d=0.9, s=0.3, fend=250, vib=0.01), 0, 0.08)  # "aaah"
for i, m in enumerate([72, 76, 79, 76, 77, 81, 79, 76]): P.add(10.3 + i * 0.45, caja(m, 1.6), -0.1, 0.1)
for t0, r in [(10.3, 48), (12.1, 53)]: P.add(t0, piano(r - 12, 2.2), 0, 0.12)
P.save("lugar.wav")

# ---------- 4. ¿Por qué corres? (16 s) ----------
P = Pista(16.0)
for i in range(int(5.2 / 0.1)): P.add(i * 0.1, tono(190 + (i % 2) * 40, 0.04, (1,), a=0.001, d=0.015), 0.2, 0.1)
Bq = 60 / 160
for c in range(int(5.2 / (4 * Bq)) + 1):
    for j in range(4):
        t0 = c * 4 * Bq + j * Bq
        if t0 < 5.2: P.add(t0, piano([48, 50, 52, 53][c % 4] - 12, 0.25), 0, 0.12); P.add(t0 + Bq / 2, caja([79, 84, 86, 88][(c + j) % 4], 0.4), -0.2, 0.08); P.add(t0, ruido(0.04, d=0.015), 0.4, 0.04)
for m in [1.2, 2.1, 3.4, 4.3, 13.0, 14.6]:
    P.add(m, ruido(0.03, d=0.008), 0.3, 0.35); P.add(m + 0.06, ruido(0.05, d=0.02), 0.3, 0.2)  # clic de cámara
P.add(2.6, ruido(0.4, a=0.05, d=0.25, suave=1), 0, 0.12)
P.add(5.0, tono(800, 0.5, (1,), a=0.002, d=0.3, fend=200), 0, 0.12)  # frenón
for t0, m in [(5.6, 76), (6.4, 74), (7.2, 72), (7.9, 79), (8.4, 84)]: P.add(t0, piano(m, 2.0), -0.1, 0.09)
for t0, r in [(5.5, 57), (7.4, 53)]: P.add(t0, piano(r - 12, 2.4), 0, 0.1)
for i, m in enumerate([79, 84, 88]): P.add(8.2 + i * 0.08, tono(nota(m), 0.8, (1, 0, 0.25), d=0.35), 0, 0.08)  # 💡
for i, m in enumerate([72, 76, 79, 81, 79, 76, 74, 76, 77, 81, 84, 81, 79, 77]):
    if 9.2 + i * 0.5 < 16: P.add(9.2 + i * 0.5, caja(m, 1.6), -0.1, 0.1)
for c, (t0, r) in enumerate([(9.2, 48), (11.2, 53), (13.2, 55), (15.0, 48)]): P.add(t0, piano(r - 12, 2.2), 0, 0.12)
for i in range(8): P.add(9.5 + i * 0.8, tono(3200 + (i % 3) * 400, 0.12, (1,), d=0.06, fend=4200), -0.6, 0.04)  # pajaritos
P.save("corres.wav")

print("listo")
