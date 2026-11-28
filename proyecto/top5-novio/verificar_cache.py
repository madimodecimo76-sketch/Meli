"""Revisa con Whisper cada línea generada (top5/cache). Imprime las que no coinciden con el guion."""
import json, glob, sys, re, difflib, hashlib, subprocess, tempfile, os
import soundfile as sf
from faster_whisper import WhisperModel
m = WhisperModel('small', device='cpu', compute_type='int8')
def norm(t): return re.sub(r'[^a-záéíóúñü0-9 ]', '', t.lower().replace('á','a').replace('é','e').replace('í','i').replace('ó','o').replace('ú','u'))
vistos = set()
for g in sorted(glob.glob('/home/user/video/top5/guion*.json')):
    for esc, lineas in json.load(open(g)):
        for l in lineas:
            d = l[1]; k = hashlib.md5(('v1|' + d).encode()).hexdigest()[:16]
            f = f'/home/user/video/top5/cache/{k}.wav'
            if k in vistos or not os.path.exists(f): continue
            vistos.add(k)
            with tempfile.NamedTemporaryFile(suffix='.wav') as t:
                subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f, '-ac', '1', '-ar', '16000', t.name], check=True)
                a, _ = sf.read(t.name, dtype='float32')
            s, _ = m.transcribe(a, language='es'); oido = ' '.join(x.text for x in s)
            sim = difflib.SequenceMatcher(None, norm(d), norm(oido)).ratio()
            dur = len(a) / 16000
            if sim < 0.8 or dur > len(d) / 8:
                print(f'MAL {sim:.2f} {dur:.1f}s {k} | {d} | {oido}', flush=True)
print('revisadas', len(vistos))
