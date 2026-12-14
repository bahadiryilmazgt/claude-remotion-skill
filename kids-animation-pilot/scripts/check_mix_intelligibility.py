#!/usr/bin/env python3
"""Final miks üzerinde konuşma anlaşılırlığı kontrolü (yerel faster-whisper, ücretsiz).
Her replik penceresini müzik + efektlerle birlikte tanır ve beklenen metinle karşılaştırır.
Kullanım: python3 scripts/check_mix_intelligibility.py   → assets/audio/mix_intelligibility.txt"""
import json, subprocess, difflib, re, sys
from pathlib import Path
import numpy as np
from faster_whisper import WhisperModel

ROOT = Path(__file__).resolve().parent.parent
SR = 16000
SRC = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "public/audio/mix/episode_mix.wav"
raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(SRC), "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"], capture_output=True).stdout
mix = np.frombuffer(raw, dtype="<f4")
cues = json.loads((ROOT / "src/generated/audio_cues.json").read_text())
lines = {l["id"]: l for l in json.loads((ROOT / "scripts/dialogue_lines.json").read_text())["lines"]}
model = WhisperModel("small", device="cpu", compute_type="int8")
norm = lambda s: re.sub(r"[^a-zçğıöşü ]", "", s.lower().replace("İ", "i").replace("I", "ı")).split()
out = []
scores = []
for c in cues["dialogue"]:
    a, b = int((c["start"] / 24 - 0.15) * SR), int((c["end"] / 24 + 0.25) * SR)
    seg = mix[max(0, a) : b].astype(np.float32)
    segs, _ = model.transcribe(seg, language="tr", beam_size=5, vad_filter=False)
    heard = " ".join(s.text.strip() for s in segs)
    want = lines[c["id"]]["text"]
    r = difflib.SequenceMatcher(None, norm(want), norm(heard)).ratio()
    scores.append(r)
    out.append(f"{c['id']:14s} beklenen: {want}\n{'':14s} duyulan : {heard}   (kelime benzerliği {r:.2f})")
out.append(f"\nortalama kelime benzerliği: {np.mean(scores):.2f}")
txt = "\n".join(out)
if len(sys.argv) == 1:
    (ROOT / "assets/audio/mix_intelligibility.txt").write_text(txt + "\n")
print(txt)
