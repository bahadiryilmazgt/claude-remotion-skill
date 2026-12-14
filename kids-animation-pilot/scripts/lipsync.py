#!/usr/bin/env python3
"""Ağız senkronu verisi.

1) Rhubarb Lip Sync (MIT, açık kaynak) 'phonetic' tanıyıcısı ile her replik için
   ağız şekli (viseme) zaman çizelgesi: A B C D E F G H X  (dilden bağımsız çalışır).
2) Her replik için 24 fps genlik zarfı (0..1) -> BİP'in dijital ağzı ve vurgu için.
Çıktı: src/generated/lipsync.json
Rhubarb yoksa tools/ altına indirilir.
"""
import json, subprocess, urllib.request, zipfile, wave, io
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
TOOLS = ROOT / "tools"
RH_DIR = TOOLS / "Rhubarb-Lip-Sync-1.13.0-Linux"
RH = RH_DIR / "rhubarb"
URL = "https://github.com/DanielSWolf/rhubarb-lip-sync/releases/download/v1.13.0/Rhubarb-Lip-Sync-1.13.0-Linux.zip"
FPS = 24


def ensure_rhubarb():
    if RH.exists():
        return
    TOOLS.mkdir(exist_ok=True)
    print("Rhubarb indiriliyor...")
    data = urllib.request.urlopen(URL).read()
    zipfile.ZipFile(io.BytesIO(data)).extractall(TOOLS)
    RH.chmod(0o755)


def envelope(path: Path):
    with wave.open(str(path)) as w:
        sr = w.getframerate()
        x = np.frombuffer(w.readframes(w.getnframes()), dtype="<i2").astype(np.float32) / 32768
    hop = sr / FPS
    n = int(np.ceil(len(x) / hop))
    env = []
    for i in range(n):
        a, b = int(i * hop), int(min(len(x), (i + 1) * hop))
        seg = x[a:b]
        env.append(float(np.sqrt(np.mean(seg ** 2))) if len(seg) else 0.0)
    env = np.array(env)
    env = env / (np.percentile(env, 95) + 1e-9)
    return [round(float(min(1.0, v)), 3) for v in env]


def main():
    ensure_rhubarb()
    meta = json.loads((ROOT / "src/generated/dialogue.json").read_text())
    out = {}
    for line in meta["lines"]:
        wav = ROOT / "public" / line["file"]
        tmp = ROOT / "tools" / "tmp_22k.wav"
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(wav), "-ac", "1", "-ar", "22050", str(tmp)], check=True)
        res = subprocess.run([str(RH), "-r", "phonetic", "-f", "json", "--extendedShapes", "GHX", str(tmp)],
                             check=True, capture_output=True, text=True)
        cues = json.loads(res.stdout)["mouthCues"]
        out[line["id"]] = {
            "duration": line["duration"],
            "cues": [[c["start"], c["end"], c["value"]] for c in cues],
            "env": envelope(wav),
        }
        print(f"{line['id']:14s} {len(cues):3d} viseme, {len(out[line['id']]['env'])} kare zarf")
    tmp.unlink(missing_ok=True)
    (ROOT / "src/generated/lipsync.json").write_text(json.dumps(out, separators=(",", ":")))


main()
