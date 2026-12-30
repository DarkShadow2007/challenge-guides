#!/bin/bash
# OUT=empty folder bash tools/video/make.sh : makes public/video/guide4.mp4 and cover4.jpg (about a minute, plus the voice)
set -e; cd "$(dirname "$0")/../.."; : "${OUT:?}"; T=tools/video
[ -f "$OUT/l0.f32" ] || node $T/say.js; bash $T/art.sh; python3 $T/plan.py
P=(); for i in 0 1 2 3; do node $T/shot.js $i 99999 4 fr & P+=($!); done; for x in "${P[@]}"; do wait "$x"; done
ffmpeg -v error -y -framerate 30 -i "$OUT/fr/%05d.jpg" -f s16le -ar 44100 -ac 1 -i "$OUT/a.s16" -c:v libx264 -preset slow -crf 23 -pix_fmt yuv420p -af loudnorm=I=-16:TP=-1.5 -c:a aac -ar 44100 -b:a 112k -shortest -movflags +faststart public/video/guide4.mp4
cp "$OUT/fr/00000.jpg" public/video/cover4.jpg
