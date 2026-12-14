#!/usr/bin/env python3
"""final_episode.mp4 teknik kalite kontrolü: biçim, süre, kare sayısı, ses/görüntü eşzamanlılığı, ses seviyesi."""
import json, subprocess, sys
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "final_episode.mp4"
probe = json.loads(subprocess.run(["ffprobe", "-v", "error", "-show_streams", "-show_format", "-of", "json", str(OUT)], capture_output=True, text=True).stdout)
v = next(s for s in probe["streams"] if s["codec_type"] == "video")
a = next(s for s in probe["streams"] if s["codec_type"] == "audio")
subs = [s for s in probe["streams"] if s["codec_type"] == "subtitle"]
checks = []


def check(name, ok, detail):
    checks.append(ok)
    print(f"[{'OK ' if ok else 'HATA'}] {name}: {detail}")


fmt_dur = float(probe["format"]["duration"])
check("Kapsayıcı süresi", abs(fmt_dur - 60.0) < 0.05, f"{fmt_dur:.3f} sn")
check("Görüntü kodeği", v["codec_name"] == "h264", f"{v['codec_name']} {v.get('profile', '')} {v.get('pix_fmt', '')}")
check("Çözünürlük", (v["width"], v["height"]) == (1920, 1080), f"{v['width']}x{v['height']} (16:9)")
check("Kare hızı", v["r_frame_rate"] in ("24/1",), v["r_frame_rate"])
nb = int(v.get("nb_frames", 0))
check("Kare sayısı", nb == 1440, f"{nb} kare = {nb / 24:.3f} sn")
check("Ses kodeği", a["codec_name"] == "aac", f"{a['codec_name']} {a['sample_rate']} Hz, {a['channels']} kanal")
check("Ses süresi", abs(float(a["duration"]) - 60.0) < 0.05, f"{float(a['duration']):.3f} sn")
check("Altyazı izi", len(subs) == 1, f"{len(subs)} iz ({subs[0]['codec_name'] if subs else '-'})")


def pcm(src, sr=8000):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(src), "-map", "0:a:0", "-f", "f32le", "-ac", "1", "-ar", str(sr), "-"], capture_output=True).stdout
    return np.frombuffer(raw, dtype="<f4")


ref = pcm(ROOT / "public/audio/mix/episode_mix.wav")
got = pcm(OUT)
n = min(len(ref), len(got))
w = 8000 * 20
# ±50 ms içinde çapraz korelasyonla kayma ölç
best, lag_best = -1, 0
for lag in range(-400, 401):
    x = got[max(0, lag) : max(0, lag) + w]
    y = ref[max(0, -lag) : max(0, -lag) + w]
    m = min(len(x), len(y))
    r = float(np.dot(x[:m], y[:m]) / (np.linalg.norm(x[:m]) * np.linalg.norm(y[:m]) + 1e-12))
    if r > best:
        best, lag_best = r, lag
check("Ses-görüntü eşzamanlılığı", abs(lag_best) <= 8, f"miks ile MP4 sesi arasındaki kayma {lag_best / 8:.1f} ms (korelasyon {best:.3f}); "
      "miks, animasyonla aynı kare numaralarından üretildiği için kayma 0 ise diyalog/efektler kareye oturur")

r = subprocess.run(["ffmpeg", "-nostats", "-i", str(OUT), "-map", "0:a:0", "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True).stderr
I = [l for l in r.splitlines() if l.strip().startswith("I:")][-1].split()[1]
TP = [l for l in r.splitlines() if l.strip().startswith("Peak:")][-1].split()[1]
check("Ses yüksekliği", -17.5 < float(I) < -14.5, f"{I} LUFS (hedef -16), true peak {TP} dBFS")
print("\nSONUÇ:", "TÜM KONTROLLER GEÇTİ" if all(checks) else "SORUN VAR")
sys.exit(0 if all(checks) else 1)
