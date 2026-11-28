"""Voz Dora (Kokoro ef_dora, es-419) para guiones por escenas, con entonación de pregunta corregida.
Kokoro dice las preguntas con tono de afirmación (baja al final). Para cada oración que termina en "?",
se re-sintetiza el final con WORLD (pyworld) subiendo el tono ~9 semitonos en los últimos ~0.45 s, y se
une a la toma original con un fundido corto: el timbre de Dora no cambia.
Uso: python voz_dora.py guion.json salida.wav tiempos.json
"""
import json, re, sys
import numpy as np, soundfile as sf, pyworld as pw
from kokoro_onnx import Kokoro

GUION, SALIDA, TIEMPOS = sys.argv[1:4]
k = Kokoro("/home/user/kokoro/kokoro-v1.0.onnx", "/home/user/kokoro/voices-v1.0.bin")
SR = 24000
PAUSA_ORACION, PAUSA_LINEA, PAUSA_ESCENA, PAUSA_TARJETA, INTRO = 0.04, 0.14, 0.5, 3.5, 0.6
MAX_HUECO = 0.07  # silencio máximo dentro de una frase (comas, entre palabras)
audio_ini = None

def recortar(a, u=0.01):
    i = np.where(np.abs(a) > u)[0]
    return a if len(i) == 0 else a[max(0, i[0] - 360): min(len(a), i[-1] + 960)]

def pregunta(a, sr=SR, semitonos=10.0, ventana=0.45):
    x = a.astype(np.float64)
    f0, t = pw.harvest(x, sr, f0_floor=110, f0_ceil=650, frame_period=5)
    sp = pw.cheaptrick(x, f0, t, sr); ap = pw.d4c(x, f0, t, sr)
    v = np.where(f0 > 0)[0]
    if len(v) < 10: return a
    fin = t[v[-1]]; ini = max(0, fin - ventana)
    f1 = f0.copy()
    m = (t >= ini) & (f0 > 0)
    p = np.clip((t[m] - ini) / max(1e-3, fin - ini), 0, 1)
    # leve bajada y luego subida, como una pregunta natural en español
    st = -1.0 * np.sin(np.pi * np.clip(p / 0.35, 0, 1)) * (p < 0.35) + semitonos * np.clip((p - 0.25) / 0.75, 0, 1) ** 1.5
    f1[m] = f0[m] * 2 ** (st / 12)
    y = pw.synthesize(f1, sp, ap, sr, frame_period=5).astype(np.float32)[: len(a)]
    if len(y) < len(a): y = np.pad(y, (0, len(a) - len(y)))
    y *= (np.sqrt(np.mean(a[int(ini*sr):] ** 2)) + 1e-6) / (np.sqrt(np.mean(y[int(ini*sr):] ** 2)) + 1e-6)
    c = int(max(0, ini - 0.06) * sr); f = int(0.04 * sr)
    out = a.copy(); w = np.linspace(0, 1, f)
    out[c:c+f] = a[c:c+f] * (1 - w) + y[c:c+f] * w
    out[c+f:] = y[c+f:]
    return out

def acortar_silencios(a, sr=SR, max_sil=MAX_HUECO, umbral=0.008):
    win = int(0.01 * sr)
    en = np.convolve(np.abs(a), np.ones(win) / win, mode="same")
    sil = en < umbral
    out, i, n = [], 0, len(a)
    while i < n:
        j = i
        while j < n and sil[j] == sil[i]:
            j += 1
        seg = a[i:j]
        if sil[i] and j - i > int(max_sil * sr):
            m = int(max_sil * sr) // 2
            seg = np.concatenate([seg[:m], seg[-m:]])
        out.append(seg); i = j
    return np.concatenate(out)

def oraciones(t):
    if "?" not in t:
        return [t.strip()]  # la línea completa de una vez: entonación más fluida
    return [o.strip() for o in re.findall(r"[^.!?…]+(?:[.!?…]+|$)", t) if o.strip()]

audio, tiempos, escenas, pos = [], [], [], INTRO
for escena, lineas in json.load(open(GUION, encoding="utf-8")):
    if escena.startswith("n"):  # tarjeta del número, sin voz
        audio.append(np.zeros(int(PAUSA_TARJETA * SR), np.float32)); pos += PAUSA_TARJETA
    e0 = pos
    for linea in lineas:
        pantalla, dicho = linea[0], linea[1]; extra = linea[2] if len(linea) > 2 else 0
        l0 = pos
        for o in oraciones(dicho):
            a, sr = k.create(o, voice="ef_dora", speed=0.95, lang="es-419")
            a = acortar_silencios(recortar(np.asarray(a, dtype=np.float32)))
            if o.endswith("?"): a = pregunta(a)
            audio.append(a); pos += len(a) / SR
            audio.append(np.zeros(int(PAUSA_ORACION * SR), np.float32)); pos += PAUSA_ORACION
        tiempos.append(dict(escena=escena, texto=pantalla, ini=round(l0, 3), fin=round(pos - PAUSA_ORACION, 3)))
        audio.append(np.zeros(int((PAUSA_LINEA + extra) * SR), np.float32)); pos += PAUSA_LINEA + extra
        print(f"{escena} {pos:6.1f}s  {pantalla}", flush=True)
    audio.append(np.zeros(int(PAUSA_ESCENA * SR), np.float32)); pos += PAUSA_ESCENA
    escenas.append(dict(id=escena, ini=round(e0 - (PAUSA_TARJETA if escena.startswith("n") else 0), 3), voz=round(e0, 3), fin=round(pos, 3)))
a = np.concatenate([np.zeros(int(INTRO * SR), np.float32)] + audio); a = a / max(1e-6, np.abs(a).max()) * 0.9
sf.write(SALIDA, a, SR)
json.dump(dict(total=round(pos, 3), escenas=escenas, lineas=tiempos), open(TIEMPOS, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print("listo", pos)
