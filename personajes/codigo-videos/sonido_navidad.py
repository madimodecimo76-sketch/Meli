"""Audio de "Nuestra primera Navidad": zumbido de la estrella que falla, ding al encender, brillitos de las luces,
cajita musical con campanitas (melodía original, vals) y el besito. Todo sintetizado. Uso: python sonido_navidad.py salida.wav"""
import sys, math
import numpy as np, soundfile as sf
SR = 44100; DUR = 15.0; N = int(DUR * SR)
mus = np.zeros((N, 2)); fx = np.zeros((N, 2)); rng = np.random.default_rng(7)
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
def ruido(dur, a=0.002, d=0.1):
    n = int(dur * SR); return rng.standard_normal(n) * env(n, a, d)
nota = lambda m: 440 * 2 ** ((m - 69) / 12)

ENC = 3.2
# --- estrella que falla: zumbido eléctrico mientras está prendida + chasquidos ---
pat = [(0.15, 0.22), (0.3, 0.34), (0.7, 0.95), (1.05, 1.1), (1.5, 1.62), (1.7, 1.75), (2.1, 2.5), (2.6, 2.66), (2.78, 2.9), (3.0, 3.12)]
for a, b in pat:
    n = int((b - a) * SR); t = np.arange(n) / SR
    z = np.sign(np.sin(2 * np.pi * 120 * t)) * 0.5 + np.sin(2 * np.pi * 240 * t) * 0.3
    z = np.convolve(z, np.ones(30) / 30, mode="same") * env(n, 0.005, 10, 1, 0.01)
    add(fx, a, z, 0, 0.18)
    add(fx, a, ruido(0.03, d=0.008), 0, 0.35); add(fx, b, ruido(0.02, d=0.006), 0, 0.25)
# --- ¡enciende! ding + brillo que sube ---
add(fx, ENC, tono(nota(96), 2.0, (1, 0, 0.3), d=0.9), 0, 0.22)
add(fx, ENC, tono(nota(84), 2.0, (1, 0.2), d=1.0), 0, 0.18)
n = int(1.2 * SR); sh = ruido(1.2, a=0.05, d=0.8) * np.sin(np.linspace(0, np.pi, n))
add(fx, ENC - 0.1, np.convolve(sh, np.ones(3) / 3, mode="same"), 0, 0.12)
# --- foquitos prendiéndose: brillitos que bajan ---
for i in range(16):
    add(fx, ENC + 0.3 + i * 0.15, tono(nota(100 - i), 0.5, (1,), d=0.25), -0.6 + 0.08 * i, 0.06)
# --- cajita musical (vals 3/4, 96 BPM) desde que prende la estrella ---
B = 60 / 96
mel = [76, 79, 84, 83, 79, 76, 77, 81, 86, 84, 81, 77, 76, 79, 84, 88, 86, 84, 83, 79, 81, 83, 84, None]
acordes = [(48, [60, 64, 67]), (53, [60, 65, 69]), (55, [59, 62, 67]), (48, [60, 64, 67])]
t0 = ENC + 0.4; c = 0
while t0 < DUR - 0.3:
    raiz, ac = acordes[c % 4]
    add(mus, t0, tono(nota(raiz - 12), 3 * B, (1, 0.3), a=0.02, d=1.2, s=0.2), 0, 0.16)          # bajo suave
    for j in (1, 2):
        for m in ac: add(mus, t0 + j * B, tono(nota(m), B * 0.9, (1, 0.2), a=0.01, d=0.4), 0.1, 0.035)  # pad en 2 y 3
    for j in range(3):
        m = mel[(c * 3 + j) % len(mel)]
        if m: add(mus, t0 + j * B, tono(nota(m), 1.6, (1, 0, 0.35, 0, 0.12), a=0.002, d=0.55), -0.15, 0.11)  # cajita
        add(mus, t0 + j * B, ruido(0.06, d=0.02) * (0.5 if j else 0.8), 0.5, 0.035)          # cascabeles
    t0 += 3 * B; c += 1
f = int(1.0 * SR); mus[-f:] *= np.linspace(1, 0.2, f)[:, None]
# --- besito ---
BESO = 8.7
add(fx, BESO, tono(900, 0.12, (1, 0.3), a=0.002, d=0.05, fend=300) * 0.8, 0, 0.3)
add(fx, BESO + 0.02, ruido(0.05, d=0.02), 0, 0.12)
for i, m in enumerate([84, 88, 91, 96]): add(fx, BESO + 0.15 + i * 0.08, tono(nota(m), 0.9, (1, 0, 0.25), d=0.4), -0.3 + 0.2 * i, 0.1)
add(fx, 10.0, tono(523, 1.0, (1, 0.5, 0.2), a=0.08, d=0.6, s=0.4, fend=784, vib=0.01), 0, 0.06)
for i in range(4):
    for o in (0, 0.18): add(fx, 10.2 + i * 0.85 + o, tono(70, 0.15, (1,), a=0.002, d=0.06, fend=50), 0, 0.22)
# --- cierre: brillo de la estrella (empata con el inicio) ---
add(fx, 14.1, tono(nota(96), 1.0, (1, 0, 0.3), d=0.5), 0, 0.12)
mezcla = mus + fx; mezcla /= max(1e-6, np.abs(mezcla).max()) / 0.9
sf.write(sys.argv[1], mezcla, SR); print("listo")
