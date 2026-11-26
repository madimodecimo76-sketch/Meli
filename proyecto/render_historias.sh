#!/bin/bash
# Render de las historias de Argos: video + música estilo Kiko (baja cuando hay voz) + volumen a -14 LUFS
set -e
cd /home/user/video
S=/tmp/claude-0/-home-user/b4a775bb-e2ea-54c3-9a01-90c55f584834/scratchpad
for par in "HistoriaCobertor:argos-cobertor" "HistoriaArbol:argos-arbol-navidad" "HistoriaBotas:argos-botas" "HistoriaOttocast:argos-adaptador-carplay"; do
  id=${par%%:*}; out=${par##*:}
  npx remotion render src/index.ts $id $S/$id.mp4 --browser-executable=/opt/pw-browsers/chromium --crf=18 --log=error
  DUR=$(ffprobe -v error -show_entries format=duration -of csv=p=0 $S/$id.mp4)
  /home/user/kvenv/bin/python tts/musica.py $S/m-$id.wav $DUR 7
  ffmpeg -loglevel error -y -i $S/$id.mp4 -i $S/m-$id.wav -filter_complex "[0:a]aresample=44100,asplit=2[v1][v2];[1:a]volume=0.22[m];[m][v1]sidechaincompress=threshold=0.02:ratio=5:attack=30:release=400[md];[v2][md]amix=inputs=2:duration=first:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=11[a]" -map 0:v -map "[a]" -ar 44100 -c:v copy -c:a aac -b:a 192k -movflags +faststart out/$out-9x16.mp4
  echo "$out $(ffprobe -v error -show_entries format=duration -of csv=p=0 out/$out-9x16.mp4)s $(du -h out/$out-9x16.mp4 | cut -f1)"
done
