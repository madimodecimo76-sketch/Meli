"""Música de elevador (bossa nova lounge) + efectos de sonido para "El paquete misterioso". Todo sintetizado.
Uso: python sonido_paquete.py salida.wav duracion"""
import sys, math
import numpy as np, soundfile as sf
SR = 44100
OUT, DUR = sys.argv[1], float(sys.argv[2])
N = int(DUR * SR)
mus = np.zeros((N, 2)); fx = np.zeros((N, 2))
rng = np.random.default_rng(3)

def env(n, a=0.005, d=0.3, s=0.0, r=0.05):
    t = np.arange(n) / SR
    e = np.where(t < a, t / a, np.exp(-(t - a) / max(d, 1e-3)) * (1 - s) + s)
    tail = int(r * SR)
    if tail and n > tail: e[-tail:] *= np.linspace(1, 0, tail)
    return e
def add(buf, t0, x, pan=0.0, g=1.0):
    i = int(t0 * SR)
    if i >= N: return
    x = x[: N - i]
    l, r = math.cos((pan + 1) * math.pi / 4), math.sin((pan + 1) * math.pi / 4)
    buf[i:i + len(x), 0] += x * l * g; buf[i:i + len(x), 1] += x * r * g
def tono(f, dur, harm=(1,), a=0.005, d=0.3, s=0.0, vib=0.0, fend=None):
    n = int(dur * SR); t = np.arange(n) / SR
    ff = f if fend is None else f * (fend / f) ** (t / dur)
    ph = 2 * np.pi * np.cumsum(ff * (1 + vib * np.sin(2 * np.pi * 5.5 * t))) / SR
    x = sum(np.sin(ph * (k + 1)) * h for k, h in enumerate(harm))
    return x * env(n, a, d, s)
def ruido(dur, a=0.002, d=0.1, color=0.0):
    n = int(dur * SR); x = rng.standard_normal(n)
    if color > 0:
        for _ in range(int(color)): x = np.convolve(x, np.ones(6) / 6, mode="same")
    return x * env(n, a, d)
nota = lambda m: 440 * 2 ** ((m - 69) / 12)
def mix(*xs):
    n = max(len(x) for x in xs); o = np.zeros(n)
    for x in xs: o[:len(x)] += x
    return o

# ------------------ MÚSICA: bossa de elevador, 100 BPM ------------------
BPM = 100; B = 60 / BPM
acordes = [(48, [64, 67, 71, 74]), (45, [64, 67, 69, 72]), (50, [65, 69, 72, 76]), (43, [65, 67, 71, 74])]  # Cmaj7 Am7 Dm7 G7
melodia = [76, None, 74, 72, 71, None, 72, 74, 76, 79, None, 77, 76, 74, None, 72]
def musica(t0, t1, gan=1.0):
    t = t0
    compas = 0
    while t < t1:
        raiz, ac = acordes[compas % 4]
        # bajo bossa: tónica en 1, quinta en el "y" del 2
        for (o, m, d) in [(0, raiz, 1.4), (1.5 * B, raiz + 7, 0.5), (2 * B, raiz + 7, 1.2), (3.5 * B, raiz, 0.5)]:
            if t + o < t1: add(mus, t + o, tono(nota(m - 12), d * B, (1, 0.35, 0.1), a=0.01, d=0.5, s=0.3), 0, 0.30 * gan)
        # piano eléctrico: acordes sincopados con trémolo
        for o in [0, 1.5 * B, 2.5 * B, 3.5 * B]:
            if t + o < t1:
                for i, m in enumerate(ac):
                    x = tono(nota(m), 0.9 * B, (1, 0.25, 0.08), a=0.004, d=0.45, s=0.15)
                    x *= 1 + 0.25 * np.sin(2 * np.pi * 5 * np.arange(len(x)) / SR)
                    add(mus, t + o, x, -0.3 + i * 0.2, 0.055 * gan)
        # shaker y bombo suave
        for i in range(8):
            if t + i * B / 2 < t1: add(mus, t + i * B / 2, ruido(0.05, d=0.02) * (0.6 if i % 2 else 0.35), 0.4, 0.06 * gan)
        for o in [0, 2.5 * B]:
            if t + o < t1: add(mus, t + o, tono(65, 0.2, (1,), a=0.002, d=0.08, fend=40), 0, 0.35 * gan)
        # vibráfono con la melodía
        for i in range(4):
            m = melodia[(compas * 4 + i) % len(melodia)]
            if m and t + i * B < t1:
                add(mus, t + i * B, tono(nota(m), 1.2 * B, (1, 0.0, 0.0, 0.18), a=0.002, d=0.6, vib=0.004), 0.2, 0.09 * gan)
        t += 4 * B; compas += 1

CORTE = 8.4; REGRESA = 10.2
musica(0, CORTE)
musica(REGRESA, DUR, 1.05)
# fundido al final
f = int(1.2 * SR); mus[-f:] *= np.linspace(1, 0, f)[:, None]

# ------------------ EFECTOS ------------------
def ding_dong(t):
    add(fx, t, tono(1318, 1.0, (1, 0.3, 0.1), d=0.5), -0.5, 0.35)
    add(fx, t + 0.4, tono(1046, 1.2, (1, 0.3, 0.1), d=0.6), -0.5, 0.35)
def pasos(t0, t1, cada, f=180, g=0.25):
    t = t0
    while t < t1:
        add(fx, t, mix(tono(f, 0.06, (1,), a=0.001, d=0.02), ruido(0.04, d=0.01) * 0.3), 0, g); t += cada
def whoosh(t, dur=0.35, g=0.25):
    n = int(dur * SR); x = ruido(dur, a=dur * 0.4, d=dur, color=3)
    x *= np.sin(np.linspace(0, np.pi, n)); add(fx, t, x, 0, g)
def pop(t, f=600, g=0.3):
    add(fx, t, tono(f, 0.12, (1, 0.3), a=0.001, d=0.05, fend=f * 1.8), 0, g)
def boing(t, f0=220, f1=520, dur=0.45, g=0.3):
    n = int(dur * SR); tt = np.arange(n) / SR
    ff = f0 + (f1 - f0) * (tt / dur) + 40 * np.sin(2 * np.pi * 14 * tt) * np.exp(-tt * 4)
    add(fx, t, np.sin(2 * np.pi * np.cumsum(ff) / SR) * env(n, 0.005, dur * 0.6), 0, g)
def chime(t, notas, sep=0.07, g=0.18):
    for i, m in enumerate(notas): add(fx, t + i * sep, tono(nota(m), 0.9, (1, 0, 0.25), d=0.4), -0.4 + 0.15 * i, g)
def golpe(t, g=0.4):
    add(fx, t, mix(tono(90, 0.25, (1, 0.5), a=0.001, d=0.08, fend=50), ruido(0.15, d=0.05, color=2) * 0.7), rng.uniform(-0.5, 0.5), g)

ding_dong(0.05)
whoosh(0.3, 0.6, 0.15)                        # el paquete se desliza
pasos(0.85, 1.9, 0.11, 260, 0.18)              # Laika corre
boing(1.05, 500, 900, 0.25, 0.15)              # ojitos de amor
pop(2.0, 500, 0.3); chime(2.1, [84, 88, 91, 96], 0.06, 0.12)   # lo levanta feliz
pasos(2.6, 3.4, 0.13, 150, 0.25)               # Argos llega
whoosh(2.75, 0.3, 0.3)                         # lo esconde rapidísimo
# silbidito inocente
for i, m in enumerate([79, 76, 79, 81, 79, 76]):
    add(fx, 3.0 + i * 0.28, tono(nota(m), 0.26, (1,), a=0.03, d=0.2, s=0.6, vib=0.01), 0.3, 0.07)
boing(3.5, 300, 650, 0.4, 0.28)                # ❓
whoosh(4.6, 0.4, 0.25)                         # se asoma
add(fx, 5.05, tono(160, 0.5, (1, 0.4), a=0.02, d=0.3, s=0.4, vib=0.03), 0.2, 0.15)   # "hmm"
boing(5.5, 200, 700, 0.35, 0.3); golpe(6.0, 0.3)  # brinca y cae
for i, tt in enumerate([6.4, 6.75, 7.05, 7.3, 7.5, 7.7, 7.9, 8.05]):
    pop(tt, 420 + i * 60, 0.32)                # aparecen cajas
add(fx, 6.5, tono(700, 0.25, (1,), d=0.12, fend=300), 0.4, 0.15)  # glup
# tambaleo: crujido
n = int(0.4 * SR); tt = np.arange(n) / SR
add(fx, 8.02, np.sin(2 * np.pi * np.cumsum(140 + 60 * np.sin(2 * np.pi * 9 * tt)) / SR) * 0.6 * env(n, 0.05, 0.3), 0, 0.2)
# rayón de disco cuando para la música
n = int(0.35 * SR); tt = np.arange(n) / SR
add(fx, CORTE - 0.05, np.sin(2 * np.pi * np.cumsum(900 * (1 - tt / 0.35) + 200) / SR) * ruido(0.35, d=0.3) * 0.8 + ruido(0.35, d=0.2, color=1) * 0.3, 0, 0.3)
for i in range(8):
    golpe(8.95 + i * 0.05 + rng.uniform(0, 0.06), 0.35)   # caen las cajas
whoosh(8.4, 0.5, 0.3)
for i in range(7):
    add(fx, 9.05 + i * 0.13, tono(2400 + (i % 2) * 500, 0.1, (1,), d=0.05, fend=3200), 0.5, 0.08)  # pajaritos mareada
# enojo: gruñido
n = int(0.7 * SR); tt = np.arange(n) / SR
gr = np.sign(np.sin(2 * np.pi * 85 * tt)) * (0.6 + 0.4 * np.sin(2 * np.pi * 18 * tt)) * env(n, 0.05, 0.5, 0.3)
add(fx, 9.25, np.convolve(gr, np.ones(20) / 20, mode="same"), 0.3, 0.12)
# regalo: ta-da mágico
chime(REGRESA, [72, 76, 79, 84, 88, 91], 0.06, 0.16)
add(fx, REGRESA + 0.4, mix(*[tono(nota(m), 1.2, (1, 0.3), a=0.01, d=0.7) for m in [72, 76, 79]]), 0, 0.12)
# amor: "aww" ascendente y latidos
add(fx, 10.85, tono(523, 0.9, (1, 0.5, 0.2), a=0.08, d=0.5, s=0.4, fend=784, vib=0.01), 0, 0.1)
for i in range(int((DUR - 11.0) / 0.8)):
    for o in (0, 0.18):
        add(fx, 11.0 + i * 0.8 + o, tono(70, 0.15, (1,), a=0.002, d=0.06, fend=50), 0, 0.3)
for i in range(10):
    chime(11.2 + i * 0.4, [96 + (i % 3) * 2], 0, 0.05)

mezcla = mus * 0.9 + fx
mezcla /= max(1e-6, np.abs(mezcla).max()) / 0.9
sf.write(OUT, mezcla, SR)
print("listo", OUT)
