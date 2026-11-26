"""Musica de fondo alegre e infantil generada con codigo (sin derechos de autor de terceros).
Uso: python musica.py salida.wav duracion_segundos [semilla]
Ukelele rasgueado + bajo suave + glockenspiel + shaker y bombo suaves. Progresion I-V-vi-IV en Do mayor.
"""
import sys, numpy as np, soundfile as sf

SR = 44100
BPM = 104
NOTA = {n: i for i, n in enumerate("C C# D D# E F F# G G# A A# B".split())}


def hz(nombre, octava):
    return 440.0 * 2 ** ((NOTA[nombre] - 9) / 12 + (octava - 4))


def pulsada(f, dur, brillo=1.0):
    """Cuerda pulsada (tipo ukelele): armonicos que se apagan, los agudos mas rapido."""
    t = np.arange(int(SR * dur)) / SR
    s = sum((0.6 ** h) * np.sin(2 * np.pi * f * (h + 1) * t) * np.exp(-t * (3.5 + 2.2 * h * brillo)) for h in range(6))
    ataque = np.minimum(1, t / 0.004)
    return (s * ataque).astype(np.float32)


def campana(f, dur):
    """Glockenspiel: parciales inarmonicos con decaimiento rapido."""
    t = np.arange(int(SR * dur)) / SR
    s = (np.sin(2 * np.pi * f * t) * np.exp(-t * 3) + 0.4 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t * 6)
         + 0.2 * np.sin(2 * np.pi * f * 5.4 * t) * np.exp(-t * 10))
    return (s * np.minimum(1, t / 0.002)).astype(np.float32)


def bajo(f, dur):
    t = np.arange(int(SR * dur)) / SR
    s = (np.sin(2 * np.pi * f * t) + 0.25 * np.sin(2 * np.pi * 2 * f * t)) * np.exp(-t * 2.2)
    return (s * np.minimum(1, t / 0.01)).astype(np.float32)


def bombo(dur=0.25):
    t = np.arange(int(SR * dur)) / SR
    f = 50 + 70 * np.exp(-t * 30)
    return (np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 14)).astype(np.float32)


def shaker(rng, dur=0.06):
    n = int(SR * dur); r = rng.standard_normal(n).astype(np.float32)
    r = np.diff(r, prepend=0)                       # quita graves: sonido de arena
    return r * np.exp(-np.arange(n) / SR * 60)


def poner(pista, sonido, t, vol):
    i = int(t * SR); j = min(len(pista), i + len(sonido))
    if i < len(pista): pista[i:j] += vol * sonido[: j - i]


def generar(duracion, semilla=7):
    rng = np.random.default_rng(semilla)
    beat = 60 / BPM; n = int(SR * (duracion + 1))
    L, R = np.zeros(n, np.float32), np.zeros(n, np.float32)
    # acordes (voicing de ukelele) y raiz para el bajo
    acordes = [(["G", "C", "E", "C"], [4, 4, 4, 5], ("C", 2)), (["G", "D", "G", "B"], [4, 4, 4, 4], ("G", 2)),
               (["A", "C", "E", "A"], [4, 4, 4, 4], ("A", 2)), (["A", "C", "F", "A"], [4, 4, 4, 4], ("F", 2))]
    melodia = [("E", 5), ("G", 5), ("C", 6), ("G", 5), ("D", 5), ("G", 5), ("B", 5), ("G", 5),
               ("C", 5), ("E", 5), ("A", 5), ("E", 5), ("F", 5), ("A", 5), ("C", 6), ("A", 5)]
    cache = {}
    def nota(fn, *a):
        if (fn.__name__, a) not in cache: cache[(fn.__name__, a)] = fn(*a)
        return cache[(fn.__name__, a)]
    compases = int(duracion / (4 * beat)) + 2
    rasgueo = [(0, 1), (1.5, -1), (2, 1), (2.5, -1), (3.5, -1)]     # (tiempo, direccion)
    for c in range(compases):
        notas, octs, (raiz, oct_b) = acordes[c % 4]; t0 = c * 4 * beat
        for tb, d in rasgueo:
            orden = range(4) if d > 0 else range(3, -1, -1)
            for k, s in enumerate(orden):
                son = nota(pulsada, hz(notas[s], octs[s]), 1.2, 1.0)
                tt = t0 + tb * beat + k * 0.012 + rng.uniform(0, 0.004)
                v = (0.15 if d > 0 else 0.10) * rng.uniform(0.85, 1.0)
                poner(L, son, tt, v * 1.1); poner(R, son, tt, v * 0.9)
        for tb in (0, 2):
            poner(L, nota(bajo, hz(raiz, oct_b), 1.0), t0 + tb * beat, 0.30); poner(R, nota(bajo, hz(raiz, oct_b), 1.0), t0 + tb * beat, 0.30)
            poner(L, nota(bombo), t0 + tb * beat, 0.22); poner(R, nota(bombo), t0 + tb * beat, 0.22)
        for k in range(8):
            sh = shaker(rng); v = 0.035 if k % 2 else 0.05
            poner(L, sh, t0 + k * beat / 2, v * 0.8); poner(R, sh, t0 + k * beat / 2, v * 1.2)
        if c >= 2:                                   # la melodia entra en el tercer compas
            for k in range(4):
                nm, om = melodia[(c % 4) * 4 + k]
                son = nota(campana, hz(nm, om), 1.0)
                poner(L, son, t0 + k * beat, 0.09); poner(R, son, t0 + k * beat, 0.11)
    m = np.stack([L, R], 1)[: int(SR * duracion)]
    fade = int(SR * 1.2); env = np.ones(len(m), np.float32)
    env[:int(SR * 0.6)] = np.linspace(0, 1, int(SR * 0.6)); env[-fade:] = np.linspace(1, 0, fade)
    m *= env[:, None]
    return m / (np.abs(m).max() + 1e-9) * 0.8


if __name__ == "__main__":
    sf.write(sys.argv[1], generar(float(sys.argv[2]), int(sys.argv[3]) if len(sys.argv) > 3 else 7), SR)
