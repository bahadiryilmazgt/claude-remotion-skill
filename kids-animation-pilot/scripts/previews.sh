#!/usr/bin/env bash
# final_episode.mp4'ten anahtar kare ön izlemeleri, ön izleme paftası ve storyboard üretir.
set -euo pipefail
cd "$(dirname "$0")/.."
python3 scripts/make_previews.py
