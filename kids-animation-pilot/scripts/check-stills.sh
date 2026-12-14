#!/usr/bin/env bash
# Hızlı görsel kontrol: verilen karelerin yarım çözünürlüklü stillerini üretir ve 2x2 paftalar yapar.
# Kullanım: bash scripts/check-stills.sh 10 200 300 400 ...
set -e
cd "$(dirname "$0")/.."
mkdir -p out/check
FRAMES=("$@")
npx remotion still src/index.ts Episode out/check/dummy.png --frame 0 --scale 0.1 >/dev/null 2>&1 || true
for f in "${FRAMES[@]}"; do
  npx remotion still src/index.ts Episode "out/check/f$(printf %04d "$f").png" --frame "$f" --scale 0.5 --log=error >/dev/null 2>&1 &
  while [ "$(jobs -r | wc -l)" -ge 4 ]; do wait -n; done
done
wait
i=0; sheet=0
while [ $i -lt ${#FRAMES[@]} ]; do
  args=(); filt=""
  for k in 0 1 2 3; do
    f=${FRAMES[$((i+k))]:-}
    if [ -n "$f" ]; then
      args+=(-i "out/check/f$(printf %04d "$f").png")
    else
      args+=(-f lavfi -i "color=black:s=960x540:d=1")
    fi
  done
  ffmpeg -v error -y "${args[@]}" -filter_complex "[0][1]hstack[a];[2][3]hstack[b];[a][b]vstack,drawtext=text='${FRAMES[*]:$i:4}':x=10:y=10:fontsize=28:fontcolor=white:box=1:boxcolor=black@0.6" -frames:v 1 "out/check/sheet_${sheet}.png"
  echo "out/check/sheet_${sheet}.png <- ${FRAMES[*]:$i:4}"
  i=$((i+4)); sheet=$((sheet+1))
done
