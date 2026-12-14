#!/usr/bin/env python3
"""Seslendirme üretimi (ücretsiz TTS: Microsoft Edge nöral sesleri, edge-tts).

Ada  -> tr-TR-EmelNeural, perde + formant yukarı (9 yaşında kız rengi)
BİP  -> tr-TR-AhmetNeural, belirgin perde/formant yukarı + hafif robot efekti
Çiçek hapşırığı -> Emel, çok yüksek perde

Çıktılar:
  assets/audio/dialogue_raw/<id>.mp3      ham TTS
  public/audio/dialogue/<id>.wav          işlenmiş, kırpılmış 48 kHz mono
  src/generated/dialogue.json             süre + kelime zamanları (altyazı / lip-sync)
Kullanım: python3 scripts/voices.py [--force]
"""
import asyncio, json, os, subprocess, sys, wave
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
RAW = ROOT / "assets/audio/dialogue_raw"
OUT = ROOT / "public/audio/dialogue"
GEN = ROOT / "src/generated"
SR = 48000
FORCE = "--force" in sys.argv

# Ajan proxy'si arkasında edge-tts'in TLS doğrulaması için kurum CA paketi
CA = "/root/.ccr/ca-bundle.crt"
if os.path.exists(CA):
    import certifi
    certifi.where = lambda: CA
import edge_tts  # noqa: E402

VOICES = {
    # ses, edge perde, edge hız, rubberband perde oranı (formant da kayar)
    "ADA": dict(voice="tr-TR-EmelNeural", pitch="+18Hz", rate="+6%", shift=1.10),
    "BIP": dict(voice="tr-TR-AhmetNeural", pitch="+30Hz", rate="+4%", shift=1.20),
    "FLOWER": dict(voice="tr-TR-EmelNeural", pitch="+60Hz", rate="+12%", shift=1.35),
}


async def tts(line, cfg, mp3: Path):
    c = edge_tts.Communicate(line["tts"], cfg["voice"], pitch=cfg["pitch"], rate=cfg["rate"],
                             boundary="WordBoundary")
    words = []
    with open(mp3, "wb") as f:
        async for ch in c.stream():
            if ch["type"] == "audio":
                f.write(ch["data"])
            elif ch["type"] == "WordBoundary":
                words.append({"start": ch["offset"] / 1e7, "end": (ch["offset"] + ch["duration"]) / 1e7,
                              "text": ch["text"]})
    return words


def decode(mp3: Path, shift: float) -> np.ndarray:
    af = f"aresample={SR},rubberband=pitch={shift}:formant=shifted:transients=smooth:detector=soft"
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(mp3), "-af", af, "-ac", "1", "-ar", str(SR),
                          "-f", "f32le", "-"], check=True, capture_output=True).stdout
    return np.frombuffer(raw, dtype=np.float32).copy()


def biquad(x, b, a):
    y = np.zeros_like(x)
    x1 = x2 = y1 = y2 = 0.0
    b0, b1, b2 = b
    _, a1, a2 = a
    for i in range(len(x)):
        xi = x[i]
        yi = b0 * xi + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2
        x2, x1, y2, y1 = x1, xi, y1, yi
        y[i] = yi
    return y


def highpass(x, fc):
    w = 2 * np.pi * fc / SR
    alpha = np.sin(w) / (2 * 0.707)
    cw = np.cos(w)
    a0 = 1 + alpha
    b = ((1 + cw) / 2 / a0, -(1 + cw) / a0, (1 + cw) / 2 / a0)
    a = (1, -2 * cw / a0, (1 - alpha) / a0)
    return biquad(x, b, a)


def robotize(x):
    """BİP: anlaşılırlığı koruyan hafif elektronik renk.
    - 55 Hz genlik modülasyonu (%15) -> hafif 'vızıltı'
    - 2.6 ms geri beslemeli tarak filtresi -> metalik rezonans (%22 karışım)
    - kuru sinyal baskın kalır. Ayarlar Whisper ile anlaşılırlık testinden seçildi
      (bkz. production_pipeline.md)."""
    t = np.arange(len(x)) / SR
    am = x * (1.0 - 0.15 * (0.5 + 0.5 * np.sin(2 * np.pi * 55 * t)))
    d = int(0.0026 * SR)
    comb = am.copy()
    for i in range(d, len(comb)):
        comb[i] += 0.30 * comb[i - d]
    comb /= np.max(np.abs(comb)) + 1e-9
    am /= np.max(np.abs(am)) + 1e-9
    return 0.78 * am + 0.22 * comb


def trim(x, words, thr_db=-42.0):
    env = np.abs(x)
    thr = 10 ** (thr_db / 20) * np.max(env)
    idx = np.where(env > thr)[0]
    a = max(0, idx[0] - int(0.03 * SR))
    b = min(len(x), idx[-1] + int(0.09 * SR))
    off = a / SR
    y = x[a:b].copy()
    fade = int(0.006 * SR)
    y[:fade] *= np.linspace(0, 1, fade)
    y[-fade:] *= np.linspace(1, 0, fade)
    for w in words:
        w["start"] = round(max(0.0, w["start"] - off), 3)
        w["end"] = round(max(0.0, min(len(y) / SR, w["end"] - off)), 3)
    return y, words


def compress_pauses(x, words, max_gap=0.30, keep=0.26, thr_db=-40.0):
    """edge-tts ünlemden sonra ~1 sn bekliyor; komedi temposu için iç sessizlikleri
    `max_gap` sn'den uzunsa `keep` sn'ye indir. Kelime zamanları kaydırılır."""
    hop = int(0.01 * SR)
    n = len(x) // hop
    rms = np.array([np.sqrt(np.mean(x[i * hop:(i + 1) * hop] ** 2)) for i in range(n)])
    thr = 10 ** (thr_db / 20) * np.max(np.abs(x))
    silent = rms < thr
    segs, i = [], 0
    while i < n:
        if silent[i]:
            j = i
            while j < n and silent[j]:
                j += 1
            if i > 0 and j < n and (j - i) * hop / SR > max_gap:
                segs.append((i * hop, j * hop))
            i = j
        else:
            i += 1
    if not segs:
        return x, words
    out, last, removed = [], 0, []
    for a, b in segs:
        cut_a = a + int(keep / 2 * SR)
        cut_b = b - int(keep / 2 * SR)
        out.append(x[last:cut_a])
        removed.append((cut_a / SR, (cut_b - cut_a) / SR))
        last = cut_b
    out.append(x[last:])
    y = np.concatenate(out)
    for w in words:
        for key in ("start", "end"):
            t = w[key]
            shift = sum(d for (c, d) in removed if c < t)
            w[key] = round(max(0.0, t - shift), 3)
    return y, words


def normalize_rms(x, target_db=-19.0):
    active = x[np.abs(x) > 0.02 * np.max(np.abs(x))]
    rms = np.sqrt(np.mean(active ** 2)) + 1e-9
    y = x * (10 ** (target_db / 20) / rms)
    peak = np.max(np.abs(y))
    if peak > 0.95:
        y *= 0.95 / peak
    return y


def write_wav(path: Path, x):
    pcm = (np.clip(x, -1, 1) * 32767).astype("<i2")
    with wave.open(str(path), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())


async def main():
    for d in (RAW, OUT, GEN):
        d.mkdir(parents=True, exist_ok=True)
    lines = json.loads((ROOT / "scripts/dialogue_lines.json").read_text())["lines"]
    meta_path = GEN / "dialogue.json"
    old = {}
    if meta_path.exists():
        old = {m["id"]: m for m in json.loads(meta_path.read_text())["lines"]}
    out = []
    for line in lines:
        cfg = VOICES[line["speaker"]]
        mp3 = RAW / f"{line['id']}.mp3"
        words_path = RAW / f"{line['id']}.words.json"
        if FORCE or not mp3.exists() or not words_path.exists():
            words = await tts(line, cfg, mp3)
            words_path.write_text(json.dumps(words, ensure_ascii=False))
        words = json.loads(words_path.read_text())
        x = decode(mp3, cfg["shift"])
        x = highpass(x, 90.0)
        if line["speaker"] == "BIP":
            x = robotize(x)
        x, words = trim(x, words)
        if line["speaker"] != "FLOWER":
            x, words = compress_pauses(x, words)
        x = normalize_rms(x, -19.0 if line["speaker"] != "FLOWER" else -21.0)
        write_wav(OUT / f"{line['id']}.wav", x)
        dur = round(len(x) / SR, 3)
        out.append({**line, "file": f"audio/dialogue/{line['id']}.wav", "duration": dur, "words": words,
                    "engine": f"edge-tts {cfg['voice']} pitch {cfg['pitch']} rate {cfg['rate']} x{cfg['shift']}"})
        print(f"{line['id']:14s} {dur:5.2f}s  {line['text']}")
    meta_path.write_text(json.dumps({"sampleRate": SR, "lines": out}, ensure_ascii=False, indent=1))


asyncio.run(main())
