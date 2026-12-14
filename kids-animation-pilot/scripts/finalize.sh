#!/usr/bin/env bash
# Remotion çıktısını teslim dosyasına dönüştürür ve doğrular.
#  - Görüntü: H.264 (Remotion'dan kopyalanır, yeniden sıkıştırılmaz), 1920x1080, 24 fps, yuv420p
#  - Ses: doğrudan miks WAV'ından AAC 192 kbps, 48 kHz stereo (tek nesil kayıplı sıkıştırma)
#  - Altyazı: Türkçe SRT, MP4 içine açılıp kapatılabilir (mov_text) iz olarak da gömülür
#  - Süre: tam 60 sn
set -euo pipefail
cd "$(dirname "$0")/.."
RAW=out/episode_raw.mp4
MIX=public/audio/mix/episode_mix.wav
SRT=final_episode.tr.srt
OUT=final_episode.mp4
mkdir -p qc
[ -f "$RAW" ] || { echo "önce: npm run render"; exit 1; }

ffmpeg -v error -y -i "$RAW" -i "$MIX" -i "$SRT" \
  -map 0:v:0 -map 1:a:0 -map 2:s:0 \
  -c:v copy -c:a aac -b:a 192k -ar 48000 -ac 2 -c:s mov_text \
  -metadata title="Tuhaf İşler Atölyesi — Bulutun Peşinde!" \
  -metadata:s:a:0 language=tur -metadata:s:s:0 language=tur -metadata:s:s:0 title="Türkçe" \
  -t 60 -movflags +faststart "$OUT"

ffprobe -v error -show_entries format=duration,size,bit_rate:stream=index,codec_type,codec_name,profile,width,height,pix_fmt,r_frame_rate,avg_frame_rate,nb_frames,sample_rate,channels,duration \
  -of default=noprint_wrappers=0 "$OUT" | tee qc/final_episode_ffprobe.txt
python3 scripts/qc_final.py | tee qc/final_episode_qc.txt
