#!/bin/bash
# Une escenas, normaliza el audio (-14 LUFS, -2 dBTP) y saca el MP4 final.
# Uso: bash montar.sh <carpeta_video> <nombre_salida>
set -e
D=$(cd "$1" && pwd); OUT="$D/entrega/$2.mp4"; mkdir -p "$D/entrega"
ls "$D"/escenas/s*.mp4 | sort -V | sed "s#^#file '#; s#\$#'#" > "$D/escenas/lista.txt"
ffmpeg -y -loglevel error -f concat -safe 0 -i "$D/escenas/lista.txt" -c copy "$D/escenas/video.mp4"
# pasada 1: medir
J=$(ffmpeg -hide_banner -i "$D/audio/mezcla.wav" -af loudnorm=I=-14:TP=-2:LRA=11:print_format=json -f null - 2>&1 | sed -n '/^{/,/^}/p')
g(){ echo "$J" | python3 -c "import sys,json;print(json.load(sys.stdin)['$1'])"; }
# pasada 2: aplicar (lineal) y codificar AAC 192k
ffmpeg -y -loglevel error -i "$D/escenas/video.mp4" -i "$D/audio/mezcla.wav" \
  -af "loudnorm=I=-14:TP=-2:LRA=11:measured_I=$(g input_i):measured_TP=$(g input_tp):measured_LRA=$(g input_lra):measured_thresh=$(g input_thresh):offset=$(g target_offset):linear=true,aresample=48000" \
  -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -ar 48000 -shortest -movflags +faststart "$OUT"
echo "Comprobación:"; ffmpeg -hide_banner -i "$OUT" -af ebur128=peak=true -f null - 2>&1 | grep -E "^\s+(I:|Peak:)" | tail -2
ffprobe -v error -show_entries stream=codec_name,width,height,r_frame_rate,bit_rate -show_entries format=duration -of compact "$OUT"
