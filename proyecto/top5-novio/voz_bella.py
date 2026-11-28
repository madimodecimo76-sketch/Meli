"""Voz "Bella" (opción O5 aprobada): CosyVoice 3 (Apache 2.0), modelo RL, clonación con un ejemplo de la propia
Bella hablando español (voz-ref/bella_prompt_es.wav), velocidad 1.1. Sin recortes ni cambios de tono después.
Cada línea se guarda en caché (top5/cache) para reutilizarla en los cortos.
Uso (en /root/cosyvoice con /root/.voz-cosy): python voz_bella.py guion.json salida.wav tiempos.json [--tarjetas]
"""
import sys, os, json, hashlib
import numpy as np, torch, torchaudio
sys.path.append('/root/cosyvoice/third_party/Matcha-TTS'); sys.path.append('/root/cosyvoice')
GUION, SALIDA, TIEMPOS = sys.argv[1:4]
TARJETAS = '--tarjetas' in sys.argv
CACHE = '/home/user/video/top5/cache'
PROMPT = '/home/user/video/voz-ref/bella_prompt_es.wav'
PROMPT_TXT = '¿No sabes qué regalarle a tu novio esta Navidad? ¡Tranquila, amiga! Yo pasé por lo mismo.'
SYS = 'You are a helpful assistant.<|endofprompt|>'
SR = 24000
PAUSA_LINEA, PAUSA_ESCENA, PAUSA_TARJETA, INTRO = 0.10, 0.40, 3.5, 0.5
m = None

def clave(t): return hashlib.md5(('v1|' + t).encode()).hexdigest()[:16]

def recortar(a, u=0.006):
    i = np.where(np.abs(a) > u)[0]
    return a if len(i) == 0 else a[max(0, i[0] - int(0.03 * SR)): min(len(a), i[-1] + int(0.06 * SR))]

def linea_audio(texto):
    global m
    f = f'{CACHE}/{clave(texto)}.wav'
    if not os.path.exists(f):
        if m is None:
            os.chdir('/root/cosyvoice')
            from cosyvoice.cli.cosyvoice import AutoModel
            m = AutoModel(model_dir='pretrained_models/CV3-RL')
        w = torch.cat([j['tts_speech'] for j in m.inference_zero_shot(texto, SYS + PROMPT_TXT, PROMPT, stream=False, speed=1.1)], 1)
        torchaudio.save(f, w, SR)
        print('  generada:', texto, flush=True)
    w, sr = torchaudio.load(f)
    return recortar(w[0].numpy())

audio, tiempos, escenas, pos = [np.zeros(int(INTRO * SR), np.float32)], [], [], INTRO
for escena, lineas in json.load(open(GUION, encoding='utf-8')):
    ini = pos
    if TARJETAS and escena.startswith('n'):
        audio.append(np.zeros(int(PAUSA_TARJETA * SR), np.float32)); pos += PAUSA_TARJETA
    e0 = pos
    for linea in lineas:
        pantalla, dicho = linea[0], linea[1]; extra = linea[2] if len(linea) > 2 else 0
        a = linea_audio(dicho)
        tiempos.append(dict(escena=escena, texto=pantalla, ini=round(pos, 3), fin=round(pos + len(a) / SR, 3), archivo=clave(dicho)))
        audio.append(a); pos += len(a) / SR
        audio.append(np.zeros(int((PAUSA_LINEA + extra) * SR), np.float32)); pos += PAUSA_LINEA + extra
        print(f'{escena} {pos:6.1f}s  {pantalla}', flush=True)
    audio.append(np.zeros(int(PAUSA_ESCENA * SR), np.float32)); pos += PAUSA_ESCENA
    escenas.append(dict(id=escena, ini=round(ini, 3), voz=round(e0, 3), fin=round(pos, 3)))
a = np.concatenate(audio); a = a / max(1e-6, np.abs(a).max()) * 0.9
torchaudio.save(SALIDA, torch.from_numpy(a)[None], SR)
json.dump(dict(total=round(pos, 3), escenas=escenas, lineas=tiempos), open(TIEMPOS, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('listo', round(pos, 1))
