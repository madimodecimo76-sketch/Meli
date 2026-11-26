# Argos Recomienda 🐶

Videos en caricatura 2D de Argos (un Shiba) recomendando productos de Mercado Libre.

- `videos-final/` — videos 9:16 listos para publicar (TikTok, Reels, Shorts, Facebook). `*-INSTAGRAM-*` tiene subtítulos más arriba.
- `portadas/` — portadas 1080×1920 de cada video.
- `redes/` — foto de perfil, portada de Facebook y banner de YouTube.
- `guiones/` — guiones de las historias y copys.
- `proyecto/` — código para regenerar todo (Remotion + voz Kokoro + música generada con código).

## Regenerar
```bash
cd proyecto && npm install
python3 -m venv ../kvenv && ../kvenv/bin/pip install kokoro-onnx soundfile
# modelos de voz (Apache 2.0): kokoro-v1.0.onnx y voices-v1.0.bin de
# https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0
./render_historias.sh
```
Voz: Kokoro `em_alex`, español latinoamericano (`es-419`). Ver `tts/voz_fluida.py` y `tts/musica.py`.
