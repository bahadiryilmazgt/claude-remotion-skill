#!/usr/bin/env python3
"""Kalite kontrol: üretilen her repliği yerel Whisper (faster-whisper small) ile yazıya döker,
senaryo metniyle yan yana basar ve yaklaşık perde (F0) ölçer. Kullanım: python3 scripts/check_voices.py ."""
import json, sys, numpy as np, wave
from faster_whisper import WhisperModel
root = sys.argv[1]
m = WhisperModel("small", device="cpu", compute_type="int8")
meta = json.load(open(f"{root}/src/generated/dialogue.json"))
def f0(path):
    w = wave.open(path); x = np.frombuffer(w.readframes(w.getnframes()), dtype="<i2").astype(np.float32)/32768; sr = w.getframerate()
    fr = int(0.04*sr); hop = int(0.01*sr); res=[]
    for i in range(0, len(x)-fr, hop):
        s = x[i:i+fr]
        if np.sqrt(np.mean(s**2)) < 0.03: continue
        s = s - s.mean(); ac = np.correlate(s, s, "full")[fr-1:]
        lo, hi = int(sr/600), int(sr/80)
        k = lo + np.argmax(ac[lo:hi])
        if ac[k] > 0.45*ac[0]: res.append(sr/k)
    return np.median(res) if res else 0
for l in meta["lines"]:
    p = f"{root}/public/{l['file']}"
    import subprocess
    a = np.frombuffer(subprocess.run(["ffmpeg","-v","error","-i",p,"-ac","1","-ar","16000","-f","f32le","-"],capture_output=True).stdout, dtype=np.float32)
    segs, _ = m.transcribe(a, language="tr", beam_size=5)
    txt = " ".join(s.text.strip() for s in segs)
    print(f"{l['id']:14s} F0~{f0(p):4.0f}Hz | script: {l['text']:42s} | whisper: {txt}")
