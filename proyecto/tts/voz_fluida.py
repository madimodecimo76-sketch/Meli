"""Voz con Kokoro, una sola voz (sin mezclas), en español latinoamericano (es-419: seseo, como en México).
Más fluida: genera oraciones completas (no frases sueltas), sin comas de más y con pausas cortas.
Uso: python voz_fluida.py <modelos> <salida> <voz> [ritmo]
Salida: voz.wav + frases.json (inicio/fin de cada bloque)."""
import json, re, sys
import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro

MODELOS, SALIDA, VOZ = sys.argv[1], sys.argv[2], sys.argv[3]
RITMO = float(sys.argv[4]) if len(sys.argv) > 4 else 6.0  # sílabas por segundo
GUION = sys.argv[5] if len(sys.argv) > 5 else None          # opcional: json con [[pantalla, dicho], ...]
LANG = "es-419"
PAUSA = 0.16  # silencio corto entre bloques

# (texto en pantalla, texto que se pronuncia): bloques de una o dos oraciones para que la entonación fluya
BLOQUES = [
    ("¡Uf, qué frío! Argos ya no aguantaba más.", "¡Uf, qué frío! Argos ya no aguantaba más."),
    ("Así que agarró el celular y buscó en Mercado Libre.", "Así que agarró el celular y buscó en Mercado Libre."),
    ("¡Un paquete de 2 sudaderas con felpa gruesa, con 47% de descuento!",
     "¡Un paquete de dos sudaderas con felpa gruesa, con cuarenta y siete por ciento de descuento!"),
    ("Con envío gratis, en unos días… ¡ding dong!", "Con envío gratis en unos días… ¡ding dong!"),
    ("Una para Argos y otra para su humano.", "Una para Argos y otra para su humano."),
    ("Más de 10 mil vendidos.", "Más de diez mil vendidos."),
    ("Link de compra en la descripción.", "Link de compra en la descripción."),
    ("Envío a todo México con Mercado Libre.", "Envío a todo México con Mercado Libre."),
]


if GUION:
    BLOQUES = [tuple(b) for b in json.load(open(GUION, encoding="utf-8"))]


def silabas(t):
    return max(1, len(re.findall(r"[aeiouáéíóúü]+", t.lower())))


def recortar(a, sr, umbral=0.01):
    idx = np.where(np.abs(a) > umbral)[0]
    if len(idx) == 0:
        return a
    return a[max(0, idx[0] - int(0.015 * sr)) : min(len(a), idx[-1] + int(0.04 * sr))]


def acortar_silencios(a, sr, max_sil=0.12, umbral=0.008):
    """Acorta los huecos internos largos (p. ej. en comas) a max_sil segundos, con fundido para no dar clics."""
    win = int(0.01 * sr)
    energia = np.convolve(np.abs(a), np.ones(win) / win, mode="same")
    silencio = energia < umbral
    out, i, n = [], 0, len(a)
    while i < n:
        if silencio[i]:
            j = i
            while j < n and silencio[j]:
                j += 1
            largo = j - i
            keep = min(largo, int(max_sil * sr))
            seg = a[i : i + keep].copy()
            out.append(seg)
            i = j
        else:
            j = i
            while j < n and not silencio[j]:
                j += 1
            out.append(a[i:j])
            i = j
    return np.concatenate(out)


k = Kokoro(f"{MODELOS}/kokoro-v1.0.onnx", f"{MODELOS}/voices-v1.0.bin")
sr = 24000
trozos = [np.zeros(int(0.2 * sr), np.float32)]
info, t = [], 0.2
for pantalla, dicho in BLOQUES:
    vel = 1.0
    for _ in range(3):
        a, sr = k.create(dicho, voice=VOZ, speed=vel, lang=LANG)
        a = acortar_silencios(recortar(a, sr), sr)
        r = silabas(dicho) / (len(a) / sr)
        if abs(r - RITMO) / RITMO < 0.04:
            break
        vel = float(np.clip(vel * RITMO / r, 0.8, 1.3))
    dur = len(a) / sr
    info.append({"texto": pantalla, "inicio": round(t, 3), "fin": round(t + dur, 3), "velocidad": round(vel, 3), "ritmo": round(r, 2)})
    trozos += [a.astype(np.float32), np.zeros(int(PAUSA * sr), np.float32)]
    t += dur + PAUSA

audio = np.concatenate(trozos)
audio = audio / max(1e-6, np.abs(audio).max()) * 0.89
sf.write(f"{SALIDA}/voz.wav", audio, sr)
json.dump(info, open(f"{SALIDA}/frases.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(VOZ, "total", round(len(audio) / sr, 2), "s;", " ".join(f"{x['ritmo']}" for x in info))
