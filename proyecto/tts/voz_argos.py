"""Voz de Argos con Kokoro (voz Dora, ef_dora), igual que en la conversación de Kiko:
fila de estilo fija (100), una frase a la vez y ritmo constante (~5.8 sílabas/s).
Salida: voz.wav + frases.json (inicio/fin de cada frase) para sincronizar el video."""
import json, re, sys
import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro

MODELOS = sys.argv[1]
SALIDA = sys.argv[2]
# Mezcla de voces "voz:peso,voz:peso" (por defecto solo Dora) y ritmo opcional
MEZCLA = [(v, float(w)) for v, w in (x.split(":") for x in (sys.argv[3] if len(sys.argv) > 3 else "ef_dora:1").split(","))]
FILA_ESTILO = 100
RITMO = float(sys.argv[4]) if len(sys.argv) > 4 else 5.8   # sílabas por segundo
VELOCIDAD = 0.95     # velocidad de partida
PAUSA = 0.32         # silencio entre frases (s)

# (texto en pantalla, texto que se pronuncia, pausa extra después)
FRASES = [
    ("¡Brrr!", "¡Brrrr!", 0.1),
    ("Argos ya no aguantaba el frío.", "Argos ya no aguantaba el frío.", 0.1),
    ("Así que agarró el celular y buscó en Mercado Libre…", "Así que agarró el celular, y buscó en Mercado Libre…", 0.1),
    ("¡Un paquete de 2 sudaderas con felpa gruesa,", "¡Un paquete de dos sudaderas, con felpa gruesa,", 0.0),
    ("con 47% de descuento!", "con cuarenta y siete por ciento de descuento!", 0.1),
    ("Con envío gratis, en unos días…", "Con envío gratis, en unos días…", 0.1),
    ("¡Ding dong!", "¡Ding, dong!", 0.15),
    ("Una para Argos… y otra para su humano.", "Una para Argos… y otra para su humano.", 0.0),
    ("Más de 10 mil vendidos.", "Más de diez mil vendidos.", 0.1),
    ("Link de compra en la descripción.", "Link de compra en la descripción.", 0.0),
    ("Envío a todo México con Mercado Libre.", "Envío a todo México con Mercado Libre.", 0.0),
]


def silabas(t):
    return max(1, len(re.findall(r"[aeiouáéíóúü]+", t.lower())))


def recortar(a, sr, umbral=0.012):
    idx = np.where(np.abs(a) > umbral)[0]
    if len(idx) == 0:
        return a
    i0 = max(0, idx[0] - int(0.02 * sr))
    i1 = min(len(a), idx[-1] + int(0.05 * sr))
    return a[i0:i1]


k = Kokoro(f"{MODELOS}/kokoro-v1.0.onnx", f"{MODELOS}/voices-v1.0.bin")
estilos = sum(w * k.get_voice_style(v) for v, w in MEZCLA) / sum(w for _, w in MEZCLA)
estilo = np.repeat(estilos[FILA_ESTILO : FILA_ESTILO + 1], len(estilos), axis=0)  # misma fila siempre


def hablar(texto, vel):
    a, sr = k.create(texto, voice=estilo, speed=vel, lang="es")
    return recortar(a, sr), sr


trozos, info, t = [], [], 0.25
sr = 24000
trozos.append(np.zeros(int(0.25 * sr), dtype=np.float32))
for pantalla, dicho, extra in FRASES:
    vel = VELOCIDAD
    for _ in range(3):  # ajusta la velocidad hasta el ritmo objetivo
        a, sr = hablar(dicho, vel)
        ritmo = silabas(dicho) / (len(a) / sr)
        if abs(ritmo - RITMO) / RITMO < 0.04:
            break
        vel = float(np.clip(vel * RITMO / ritmo, 0.75, 1.35))
    dur = len(a) / sr
    info.append({"texto": pantalla, "dicho": dicho, "inicio": round(t, 3), "fin": round(t + dur, 3), "velocidad": round(vel, 3), "ritmo": round(silabas(dicho) / dur, 2)})
    trozos.append(a.astype(np.float32))
    p = PAUSA + extra
    trozos.append(np.zeros(int(p * sr), dtype=np.float32))
    t += dur + p

audio = np.concatenate(trozos)
audio = audio / max(1e-6, np.abs(audio).max()) * 0.89
sf.write(f"{SALIDA}/voz.wav", audio, sr)
json.dump(info, open(f"{SALIDA}/frases.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
for f in info:
    print(f"{f['inicio']:6.2f}-{f['fin']:6.2f}  v={f['velocidad']:.2f}  {f['ritmo']:.1f} sil/s  {f['texto']}")
print("total", round(len(audio) / sr, 2), "s")
