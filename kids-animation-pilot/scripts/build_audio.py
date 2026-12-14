#!/usr/bin/env python3
"""
Tuhaf İşler Atölyesi — "Bulutun Peşinde!" ses tasarımı ve miksajı.

Tamamı prosedürel üretilir (örnek kütüphanesi / telifli ses yok):
  * Ses efektleri: numpy/scipy sentezi (yağmur, robot servo, adımlar, makine, şemsiye, çiçek…)
  * Müzik: özgün, 120 BPM, Fa majör; pizzicato, marimba, glockenspiel, bas, pad, perküsyon
  * Diyalog: scripts/voices.py çıktıları (public/audio/dialogue/*.wav)
  * Miksaj: diyaloğa göre otomatik müzik/ambiyans kısma (sidechain ducking), oda yankısı,
    look-ahead limiter, ~-16 LUFS hedef.

Zamanlama tamamen src/generated/audio_cues.json'dan gelir (scripts/export-cues.ts),
yani animasyonla aynı kare numaraları kullanılır.

Çıktılar:
  public/audio/mix/episode_mix.wav      48 kHz stereo, tam 60.000 s (Remotion bunu kullanır)
  public/audio/sfx/*.wav                tek tek efekt örnekleri (kütüphane / yeniden kullanım)
  assets/audio/stems/{dialogue,sfx,music}.flac   ayrı kanallar
"""
from __future__ import annotations

import json
import subprocess
import sys
import wave
from pathlib import Path

import numpy as np
from scipy import signal
from scipy.ndimage import minimum_filter1d, uniform_filter1d, maximum_filter1d

ROOT = Path(__file__).resolve().parent.parent
SR = 48000
CUES = json.loads((ROOT / "src/generated/audio_cues.json").read_text())
FPS = CUES["fps"]
TOTAL_FRAMES = CUES["totalFrames"]
DUR = TOTAL_FRAMES / FPS
N = int(round(DUR * SR))
EV = CUES["ev"]
FR = CUES["frames"]
RNG = np.random.default_rng(20261214)

SFX_DIR = ROOT / "public/audio/sfx"
MIX_DIR = ROOT / "public/audio/mix"
STEM_DIR = ROOT / "assets/audio/stems"
for d in (SFX_DIR, MIX_DIR, STEM_DIR):
    d.mkdir(parents=True, exist_ok=True)


# ───────────────────────────── yardımcılar ─────────────────────────────
def fs(frame: float) -> float:
    """kare → saniye"""
    return frame / FPS


def tvec(dur: float) -> np.ndarray:
    return np.arange(int(dur * SR)) / SR


def db(x: float) -> float:
    return 10 ** (x / 20)


def noise(n: int) -> np.ndarray:
    return RNG.standard_normal(n)


def sos_filter(x, kind, f, order=2):
    nyq = SR / 2
    if kind == "bp":
        sos = signal.butter(order, [max(10, f[0]) / nyq, min(f[1], nyq * 0.95) / nyq], btype="band", output="sos")
    else:
        sos = signal.butter(order, min(f, nyq * 0.95) / nyq, btype="low" if kind == "lp" else "high", output="sos")
    return signal.sosfilt(sos, x)


def lp(x, f, o=2):
    return sos_filter(x, "lp", f, o)


def hp(x, f, o=2):
    return sos_filter(x, "hp", f, o)


def bp(x, lo, hi, o=2):
    return sos_filter(x, "bp", (lo, hi), o)


def env_ad(n, attack, tau):
    t = np.arange(n) / SR
    a = np.clip(t / max(attack, 1e-4), 0, 1)
    return a * np.exp(-np.maximum(t - attack, 0) / tau)


def fade(x, fin=0.003, fout=0.01):
    x = x.copy()
    a, b = int(fin * SR), int(fout * SR)
    if a > 0:
        x[: min(a, len(x))] *= np.linspace(0, 1, min(a, len(x)))
    if b > 0 and len(x) > b:
        x[-b:] *= np.linspace(1, 0, b)
    return x


def sweep_phase(f0, f1, n, curve="exp"):
    t = np.linspace(0, 1, n)
    if curve == "exp":
        f = f0 * (f1 / f0) ** t
    else:
        f = f0 + (f1 - f0) * t
    return 2 * np.pi * np.cumsum(f) / SR, f


def tone(freqs_amps_taus, dur, attack=0.002):
    n = int(dur * SR)
    t = np.arange(n) / SR
    out = np.zeros(n)
    for f, a, tau in freqs_amps_taus:
        out += a * np.sin(2 * np.pi * f * t + RNG.uniform(0, 6.28)) * np.exp(-t / tau)
    a = np.clip(t / attack, 0, 1)
    return out * a


def norm(x, peak=1.0):
    m = np.max(np.abs(x)) + 1e-12
    return x / m * peak


def place(bus: np.ndarray, sig: np.ndarray, at_s: float, gain=1.0, pan=0.0):
    """mono veya stereo sinyali, eşit güçlü panla stereo bus'a ekler"""
    i = int(round(at_s * SR))
    if i >= bus.shape[1]:
        return
    if sig.ndim == 1:
        p = (np.clip(pan, -1, 1) + 1) * np.pi / 4
        st = np.vstack([sig * np.cos(p), sig * np.sin(p)])
    else:
        st = sig
    j0 = max(0, i)
    s0 = j0 - i
    j1 = min(bus.shape[1], i + st.shape[1])
    if j1 <= j0:
        return
    bus[:, j0:j1] += gain * st[:, s0 : s0 + (j1 - j0)]


def per_frame_to_samples(arr, n=N):
    arr = np.asarray(arr, dtype=float)
    x = np.arange(len(arr)) / FPS
    ts = np.arange(n) / SR
    return np.interp(ts, x, arr)


def smooth(x, sec):
    """tek kutuplu alçak geçiren (başlangıç durumu ilk örnekten — sıfırdan yükselme yok)"""
    a = np.exp(-1 / (sec * SR))
    y, _ = signal.lfilter([1 - a], [1, -a], x, zi=[x[0] * a])
    return y


def mix_add(*sigs):
    """farklı uzunluktaki mono sinyalleri sıfır doldurarak toplar"""
    n = max(len(q) for q in sigs)
    out = np.zeros(n)
    for q in sigs:
        out[: len(q)] += q
    return out


def write_wav(path: Path, data: np.ndarray):
    data = np.atleast_2d(data)
    pcm = (np.clip(data, -1, 1) * 32767).astype("<i2")
    with wave.open(str(path), "wb") as w:
        w.setnchannels(data.shape[0])
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.T.copy().tobytes())


def read_wav(path: Path) -> np.ndarray:
    with wave.open(str(path), "rb") as w:
        assert w.getframerate() == SR, path
        raw = np.frombuffer(w.readframes(w.getnframes()), dtype="<i2").astype(float) / 32768
        ch = w.getnchannels()
    return raw.reshape(-1, ch).T[0] if ch == 1 else raw.reshape(-1, ch).T


SAVED: set[str] = set()


def lib(name: str, sig: np.ndarray) -> np.ndarray:
    """efekti kütüphane klasörüne bir kez kaydeder (ilk varyasyon)"""
    if name not in SAVED:
        SAVED.add(name)
        write_wav(SFX_DIR / f"{name}.wav", norm(sig, 0.9) if sig.ndim == 1 else sig)
    return sig


# ───────────────────────────── ses efekti sentezi ─────────────────────────────
def sfx_drop(surface: str):
    if surface == "metal":  # BİP'in metal kafası: minik "tink"
        f = RNG.uniform(2300, 4300)
        s = tone([(f, 1, 0.022), (f * 2.76, 0.35, 0.010), (f * 0.5, 0.25, 0.03)], 0.09)
        s += hp(noise(len(s)), 4000) * env_ad(len(s), 0.0005, 0.002) * 0.5
        return s
    if surface == "umbrella":  # gergin kumaş: tok "tap"
        n = int(0.08 * SR)
        s = bp(noise(n), 400, 1600) * env_ad(n, 0.001, 0.018) * 1.4
        s += tone([(RNG.uniform(170, 230), 0.7, 0.02)], 0.08)
        return s
    if surface == "hair":  # saç: yumuşak, boğuk
        n = int(0.05 * SR)
        return lp(noise(n), 1800) * env_ad(n, 0.001, 0.012) * 0.8
    if surface == "soil":  # toprak: yumuşak "tup"
        n = int(0.09 * SR)
        return lp(noise(n), 900) * env_ad(n, 0.001, 0.02) + tone([(RNG.uniform(110, 150), 0.6, 0.03)], 0.09)
    if surface == "wood":
        n = int(0.06 * SR)
        return bp(noise(n), 1500, 4500) * env_ad(n, 0.0005, 0.006) + tone([(RNG.uniform(900, 1300), 0.6, 0.015)], 0.06)
    # zemin: küçük "şıp"
    n = int(0.07 * SR)
    s = bp(noise(n), 900, 5000) * env_ad(n, 0.0007, 0.013)
    ph, _ = sweep_phase(RNG.uniform(900, 1400), RNG.uniform(1800, 2600), n)
    s += 0.35 * np.sin(ph) * env_ad(n, 0.001, 0.012)
    return s


def sfx_bip_step(gait: str):
    if gait == "tiptoe":
        f = RNG.uniform(1300, 1600)
        return tone([(f, 1, 0.012), (f * 2.1, 0.3, 0.006)], 0.05) + hp(noise(2400), 3000) * env_ad(2400, 0.0003, 0.002) * 0.3
    f = RNG.uniform(560, 760) * (0.9 if gait == "run" else 1)
    s = tone([(f, 1, 0.03), (f * 1.93, 0.45, 0.016), (f * 3.1, 0.2, 0.008)], 0.1)
    s += bp(noise(len(s)), 1500, 6000) * env_ad(len(s), 0.0004, 0.004) * 0.6
    return s


def sfx_ada_step(gait: str):
    n = int(0.14 * SR)
    s = lp(noise(n), 600) * env_ad(n, 0.002, 0.035) * 1.6 + tone([(RNG.uniform(80, 100), 0.9, 0.04)], 0.14)
    if RNG.random() < 0.35:  # lastik taban gıcırtısı
        m = int(0.05 * SR)
        ph, _ = sweep_phase(1900, 2500, m)
        sq = np.sin(ph) * np.hanning(m) * 0.18
        s[: m] += sq
    return s


def sfx_boing(f0=170, f1=520, dur=0.42, vib=17):
    n = int(dur * SR)
    t = np.arange(n) / SR
    base = f0 * (f1 / f0) ** np.clip(t / (dur * 0.35), 0, 1)
    f = base * (1 + 0.09 * np.sin(2 * np.pi * vib * t) * np.exp(-t / (dur * 0.6)))
    ph = 2 * np.pi * np.cumsum(f) / SR
    s = (np.sin(ph) + 0.25 * np.sin(2 * ph)) * env_ad(n, 0.004, dur * 0.4)
    return fade(s)


def sfx_land_clank():
    n = int(0.6 * SR)
    ph, _ = sweep_phase(95, 42, int(0.18 * SR))
    thud = np.zeros(n)
    thud[: len(ph)] = np.sin(ph) * env_ad(len(ph), 0.002, 0.07)
    clank = tone([(523, 0.5, 0.18), (1310, 0.35, 0.12), (2210, 0.25, 0.07), (3390, 0.12, 0.05)], 0.6)
    rattle = bp(noise(n), 2000, 7000) * env_ad(n, 0.001, 0.05) * 0.4
    return thud * 1.2 + clank * 0.7 + rattle


def sfx_panic_beep(f):
    n = int(0.065 * SR)
    t = np.arange(n) / SR
    sq = np.sign(np.sin(2 * np.pi * f * t)) * 0.5 + 0.5 * np.sin(2 * np.pi * f * t)
    return fade(lp(sq, 4000) * 0.6, 0.002, 0.012)


def sfx_click(bright=1.0):
    n = int(0.04 * SR)
    return hp(noise(n), 2500 * bright) * env_ad(n, 0.0002, 0.003) + tone([(2100 * bright, 0.5, 0.006)], 0.04)


def sfx_clunk():
    return tone([(110, 1, 0.07), (220, 0.4, 0.04), (640, 0.3, 0.02)], 0.25) + lp(noise(12000), 800) * env_ad(12000, 0.001, 0.02)


def sfx_machine_whir(dur):
    n = int(dur * SR)
    t = np.arange(n) / SR
    f = 80 + 150 * np.clip(t / (dur * 0.5), 0, 1) + 14 * np.sin(2 * np.pi * 7 * t)
    ph = 2 * np.pi * np.cumsum(f) / SR
    saw = sum(np.sin(k * ph) / k for k in range(1, 9))
    s = lp(saw, 1600) * 0.5
    # dişli tıkırtıları
    ticks = np.zeros(n)
    for k in np.arange(0, dur, 1 / 17):
        i = int(k * SR)
        m = min(n - i, 900)
        ticks[i : i + m] += hp(noise(m), 3000) * env_ad(m, 0.0002, 0.002) * RNG.uniform(0.3, 0.6)
    amp = np.clip(t / 0.15, 0, 1) * np.clip((dur - t) / 0.2, 0, 1)
    return (s + ticks) * amp


def sfx_puff(dur=0.5):
    n = int(dur * SR)
    s = bp(noise(n), 300, 2200) * env_ad(n, 0.04, dur * 0.35)
    return s


def sfx_bell(f=1568, dur=1.4, partials=((1, 1, 0.9), (2.0, 0.35, 0.5), (3.0, 0.2, 0.3), (4.2, 0.12, 0.2), (5.4, 0.06, 0.12))):
    return tone([(f * r, a, tau) for r, a, tau in partials], dur, 0.001)


def sfx_wah_wah():
    """komik "wah-wah" (hüzünlü boru) — makine işe yaramayınca"""
    out = []
    for f0, d in ((311, 0.26), (294, 0.26), (277, 0.26), (262, 0.6)):
        n = int(d * SR)
        t = np.arange(n) / SR
        f = f0 * (1 + 0.012 * np.sin(2 * np.pi * 6 * t) * np.clip(t / 0.15, 0, 1))
        ph = 2 * np.pi * np.cumsum(f) / SR
        saw = sum(np.sin(k * ph) / k for k in range(1, 14))
        wah = 0.5 + 0.5 * np.sin(2 * np.pi * min(4, 1 / d) * t - np.pi / 2)  # "wa-" ağız açılışı
        s = bp(saw, 300 + 900 * wah.mean(), 2600) * (0.4 + 0.6 * wah) * np.clip(t / 0.02, 0, 1) * np.clip((d - t) / 0.05, 0, 1)
        out.append(s)
    return np.concatenate(out) * 0.6


def sfx_umbrella_pop():
    n = int(0.3 * SR)
    s = hp(noise(n), 2000) * env_ad(n, 0.001, 0.05)
    ph, _ = sweep_phase(1800, 600, n)
    s += 0.4 * np.sin(ph) * env_ad(n, 0.001, 0.04)
    return mix_add(s, sfx_click(1.2) * 0.8)


def sfx_fwump():
    n = int(0.45 * SR)
    s = lp(noise(n), 700) * env_ad(n, 0.035, 0.12) * 1.5
    s += tone([(78, 0.9, 0.12)], 0.45, 0.02)
    return s


def sfx_flap(dur=0.35, rate=28):
    n = int(dur * SR)
    t = np.arange(n) / SR
    am = (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * rate * t))) * np.exp(-t / (dur * 0.5))
    return bp(noise(n), 600, 3500) * am


def sfx_inhale(dur):
    n = int(dur * SR)
    t = np.arange(n) / SR
    # yükselen filtreli nefes
    lo = 300 + 1200 * t / dur
    s = np.zeros(n)
    seg = 1200
    for i in range(0, n, seg):
        m = min(seg, n - i)
        s[i : i + m] = bp(noise(m + 400), lo[i], lo[i] * 2.5)[400:]
    return s * (t / dur) ** 1.5 * 0.8


def sfx_blow(dur):
    n = int(dur * SR)
    t = np.arange(n) / SR
    am = 1 + 0.35 * np.sin(2 * np.pi * 23 * t)
    return lp(noise(n), 2200) * np.exp(-t / (dur * 0.45)) * np.clip(t / 0.02, 0, 1) * am


def sfx_whoosh(dur=0.5, f0=2400, f1=500):
    n = int(dur * SR)
    t = np.arange(n) / SR
    s = np.zeros(n)
    seg = 1600
    fc = f0 * (f1 / f0) ** (t / dur)
    for i in range(0, n, seg):
        m = min(seg, n - i)
        s[i : i + m] = bp(noise(m + 400), fc[i] * 0.6, fc[i] * 1.6)[400:]
    return s * np.sin(np.pi * t / dur) ** 1.5


def sfx_twinkle(f=None):
    f = f or RNG.choice([2093, 2349, 2637, 3136, 3520])
    return tone([(f, 1, 0.12), (f * 2.01, 0.3, 0.05), (f * 3.0, 0.1, 0.03)], 0.35)


def sfx_ding_idea():
    p = ((1, 1, 0.45), (2.0, 0.35, 0.25), (3.0, 0.2, 0.15), (4.2, 0.12, 0.1))
    return mix_add(sfx_bell(1760, 1.0, p), 0.5 * sfx_bell(2637, 0.8, p))


def sfx_grow(dur):
    n = int(dur * SR)
    t = np.arange(n) / SR
    f = 180 * (3.6) ** (t / dur)
    ph = 2 * np.pi * np.cumsum(f * (1 + 0.03 * np.sin(2 * np.pi * 9 * t))) / SR
    s = (np.sin(ph) + 0.3 * np.sin(2 * ph)) * 0.35
    rustle = bp(noise(n), 2500, 7000) * (0.3 + 0.7 * (np.sin(2 * np.pi * 3.3 * t) > 0.6)) * 0.3
    return (s + rustle) * np.clip(t / 0.3, 0, 1) * np.clip((dur - t) / 0.15, 0, 1)


def sfx_bloom_pop():
    n = int(0.25 * SR)
    ph, _ = sweep_phase(380, 980, n)
    return np.sin(ph) * env_ad(n, 0.002, 0.06) + bp(noise(n), 800, 4000) * env_ad(n, 0.001, 0.015)


def sfx_sneeze_burst():
    n = int(0.45 * SR)
    t = np.arange(n) / SR
    return bp(noise(n), 1200, 7000) * np.exp(-t / 0.11) * np.clip(t / 0.004, 0, 1) * 1.3


def sfx_petal_flutter(dur=1.2):
    n = int(dur * SR)
    t = np.arange(n) / SR
    s = np.zeros(n)
    for _ in range(40):
        i = int(RNG.uniform(0, dur * 0.8) * SR)
        m = min(int(0.04 * SR), n - i)
        s[i : i + m] += bp(noise(m), 2000, 8000) * np.hanning(m) * RNG.uniform(0.2, 0.6)
    return mix_add(s * np.exp(-t / (dur * 0.5)), sfx_whoosh(min(0.5, dur), 1500, 4000) * 0.6)


def sfx_ratchet(dur, up=True):
    """teleskop kolun "zzzıp" cırcırı: hızlanan (ya da yavaşlayan) metal tıkırtılar"""
    n = int(dur * SR)
    s = np.zeros(n + 800)
    tt = np.arange(700) / SR
    t = 0.0
    while t < dur:
        i = int(t * SR)
        f = 2200 + (1800 if up else -900) * (t / dur)
        s[i : i + 700] += 0.6 * np.sin(2 * np.pi * f * tt) * np.exp(-tt / 0.003) + hp(noise(700), 3000) * env_ad(700, 0.0002, 0.0015) * 0.6
        t += 1 / (22 + 30 * (t / dur if up else 1 - t / dur))
    return s


def sfx_cork_pop():
    n = int(0.15 * SR)
    ph, _ = sweep_phase(950, 320, n)
    return np.sin(ph) * env_ad(n, 0.001, 0.03) + hp(noise(n), 1500) * env_ad(n, 0.0003, 0.004)


def sfx_magic_swirl(dur):
    n = int(dur * SR)
    t = np.arange(n) / SR
    f = 700 + 300 * np.sin(np.pi * t / dur) * np.cos(2 * np.pi * t / dur)
    ph = 2 * np.pi * np.cumsum(f) / SR
    s = np.sin(ph) * 0.3 + sfx_whoosh(dur, 3000, 900) * 0.5
    return s * np.sin(np.pi * t / dur)


def sfx_boink():
    n = int(0.16 * SR)
    t = np.arange(n) / SR
    f = 300 * (2.4 ** (t / 0.16)) * (1 + 0.05 * np.sin(2 * np.pi * 30 * t))
    ph = 2 * np.pi * np.cumsum(f) / SR
    return np.sin(ph) * env_ad(n, 0.002, 0.07)


def sfx_wood_thock():
    knock = bp(noise(2000), 1000, 5000) * env_ad(2000, 0.0003, 0.003)
    return mix_add(tone([(220, 1, 0.06), (587, 0.4, 0.03), (1320, 0.2, 0.012)], 0.3), knock)


def sfx_clap():
    n = int(0.14 * SR)
    s = np.zeros(n)
    for off in (0, 0.009, 0.019):
        i = int(off * SR)
        m = n - i
        s[i:] += bp(noise(m), 900, 3200) * env_ad(m, 0.0005, 0.009 if off < 0.019 else 0.045)
    return s


def sfx_bubble():
    n = int(0.07 * SR)
    ph, _ = sweep_phase(RNG.uniform(250, 380), RNG.uniform(600, 900), n)
    return np.sin(ph) * env_ad(n, 0.003, 0.02)


# ───────────────────────────── efekt yerleşimi ─────────────────────────────
sfx = np.zeros((2, N))  # tek seferlik efektler (kısılmaz)
amb = np.zeros((2, N))  # yağmur, servo, damla vuruşları (diyalogda hafif kısılır)


def P(key, frame):
    """o karedeki karakter/bulut stereo konumu (0.6 ile sınırlı, hafif)"""
    arr = FR[key]
    return 0.6 * arr[int(np.clip(round(frame), 0, TOTAL_FRAMES - 1))]


# yağmur yatağı
rain = per_frame_to_samples(FR["rain"])
rain_s = smooth(rain, 0.08)
cpan = per_frame_to_samples(FR["cloudPan"]) * 0.6
bed_l = bp(noise(N), 500, 7000) * 0.6 + lp(noise(N), 400) * 0.25
bed_r = bp(noise(N), 500, 7000) * 0.6 + lp(noise(N), 400) * 0.25
pp = (cpan + 1) * np.pi / 4
amb[0] += bed_l * rain_s * np.cos(pp) * 0.055
amb[1] += bed_r * rain_s * np.sin(pp) * 0.055
write_wav(SFX_DIR / "rain_bed_loop.wav", norm(bed_l[: SR * 4], 0.5))

# damla vuruşları (rainSim'deki gerçek çarpışmalardan)
SURF_GAIN = {"metal": 0.09, "umbrella": 0.22, "hair": 0.12, "soil": 0.2, "wood": 0.15, "floor": 0.07}
for d in CUES["drops"]:
    s = lib(f"drop_{d['s']}", sfx_drop(d["s"]))
    place(amb, s, fs(d["t"]), SURF_GAIN[d["s"]] * RNG.uniform(0.6, 1.1), 0.6 * d["pan"])

# robot servo vızıltısı (eklem hareket enerjisinden)
motion = np.array(FR["bipMotion"])
mamp = np.clip((motion - 3) / 28, 0, 1) ** 0.7
mamp_s = smooth(per_frame_to_samples(mamp), 0.03)
fsv = 240 + 260 * mamp_s
ph = 2 * np.pi * np.cumsum(fsv) / SR
servo = sum(np.sin(k * ph) / k for k in range(1, 7)) + 0.3 * np.sign(np.sin(ph * 0.5))
servo = bp(servo, 250, 3200) * mamp_s
bpan = per_frame_to_samples(FR["bipPan"]) * 0.6
pp = (bpan + 1) * np.pi / 4
amb[0] += servo * np.cos(pp) * 0.03
amb[1] += servo * np.sin(pp) * 0.03
write_wav(SFX_DIR / "bip_servo.wav", norm(servo[int(1.0 * SR) : int(4.0 * SR)], 0.8))

# ayak sesleri
last = {"ADA": -99, "BIP": -99}
for st in CUES["footsteps"]:
    if st["t"] - last[st["who"]] < 2:
        continue
    last[st["who"]] = st["t"]
    if st["who"] == "BIP":
        s = lib(f"bip_step_{st['gait']}", sfx_bip_step(st["gait"]))
        g = {"tiptoe": 0.1, "run": 0.2, "scurry": 0.16}.get(st["gait"], 0.15)
    else:
        s = lib(f"ada_step_{st['gait']}", sfx_ada_step(st["gait"]))
        g = 0.3
    place(sfx, s, fs(st["t"]), g, 0.6 * st["pan"])

# BİP'in dans adımları ve Ada'nın alkışları (S7, 120 BPM = 12 kare/vuruş)
for k, f in enumerate(range(EV["dance"][0] + 2, EV["dance"][1] - 2, 6)):
    place(sfx, lib("bip_step_dance", sfx_bip_step("scurry")), fs(f), 0.11, P("bipPan", f))
for f in range(EV["dance"][0] + 6, EV["dance"][1] - 4, 12):
    place(sfx, lib("ada_clap", sfx_clap()), fs(f), 0.22, P("adaPan", f))


# dialog pencereleri (bip'ler konuşmanın içine düşmesin)
def in_dialogue(f, margin=3):
    return any(d["start"] - margin <= f <= d["end"] + margin for d in CUES["dialogue"])


# S1 — panik bipleri, zıplama, iniş
panic = np.array(FR["bipPanic"])
f = 6
notes = [1568, 1175, 1760, 1318, 1976, 1480]
k = 0
while f < 150:
    if panic[f] > 0.35 and not in_dialogue(f, 2):
        place(sfx, lib("bip_panic_beep", sfx_panic_beep(notes[k % len(notes)])), fs(f), 0.14, P("bipPan", f))
        k += 1
        f += 3
    else:
        f += 1
for fr_ in range(370, 406, 4):  # koşarken panik bipleri
    if not in_dialogue(fr_, 2):
        place(sfx, sfx_panic_beep(notes[(fr_ // 4) % len(notes)]), fs(fr_), 0.08, P("bipPan", fr_))
place(sfx, lib("surprise_boink", sfx_boink()), fs(EV["bipFirstDrop"] + 2), 0.3, 0)
place(sfx, lib("jump_boing", sfx_boing()), fs(EV["bipJump"]), 0.32, 0)
place(sfx, lib("bip_land_clank", sfx_land_clank()), fs(EV["bipLand"]), 0.34, 0)

# S2 — bulut makinesi
place(sfx, lib("button_click", sfx_click()), fs(EV["adaPress"]), 0.4, P("adaPan", EV["adaPress"]))
place(sfx, lib("machine_clunk", sfx_clunk()), fs(EV["adaPress"] + 2), 0.45, -0.2)
whir_dur = fs(EV["machineEnd"] - EV["adaPress"] - 4)
place(sfx, lib("machine_whir", sfx_machine_whir(whir_dur)), fs(EV["adaPress"] + 3), 0.26, -0.15)
place(sfx, lib("machine_puff", sfx_puff(0.6)), fs(238), 0.3, -0.3)
place(sfx, sfx_puff(0.5), fs(252), 0.26, -0.1)
place(sfx, lib("machine_ding", sfx_bell(1568, 1.4)), fs(EV["machineEnd"] - 2), 0.22, -0.2)
place(sfx, lib("wah_wah", sfx_wah_wah()), fs(EV["machineEnd"] + 6), 0.12, 0)

# S3 — kovalamaca, şemsiye, bulut üflemesi
place(sfx, lib("whoosh_short", sfx_whoosh(0.35, 3000, 900)), fs(EV["bipRunLeft"][0] - 2), 0.18, 0.3)
place(sfx, lib("umbrella_pop", sfx_umbrella_pop()), fs(EV["umbrellaPop"]), 0.35, P("bipPan", EV["umbrellaPop"]))
place(sfx, lib("umbrella_fwump", sfx_fwump()), fs(EV["umbrellaOpen"]), 0.4, P("bipPan", EV["umbrellaOpen"]))
inh = fs(EV["cloudPuff"][1] - EV["cloudPuff"][0])
place(sfx, lib("cloud_inhale", sfx_inhale(inh)), fs(EV["cloudPuff"][0]), 0.22, P("cloudPan", EV["cloudPuff"][0]))
place(sfx, lib("cloud_blow", sfx_blow(0.6)), fs(EV["cloudPuff"][1]), 0.34, P("cloudPan", EV["cloudPuff"][1]))
place(sfx, lib("umbrella_flip_boing", sfx_boing(260, 640, 0.35, 22)), fs(EV["umbrellaFlip"]), 0.28, P("bipPan", EV["umbrellaFlip"]))
place(sfx, lib("umbrella_flap", sfx_flap()), fs(EV["umbrellaFlip"]), 0.3, P("bipPan", EV["umbrellaFlip"]))
place(sfx, sfx_whoosh(0.5, 1200, 3500), fs(500), 0.16, 0.5)  # şemsiye fırlatılır
place(sfx, sfx_land_clank()[: int(0.4 * SR)], fs(530), 0.06, 0.95)  # uzakta düşer
# antene yakınlaşma: parıltılar
place(sfx, lib("magic_twinkle", sfx_twinkle(2637)), fs(EV["antennaZoom"][0]), 0.1, 0)
for i, fr_ in enumerate(range(EV["antennaZoom"][0] + 4, EV["antennaZoom"][1] + 10, 5)):
    place(sfx, sfx_twinkle(), fs(fr_), 0.045, RNG.uniform(-0.4, 0.4))

# S4 — çiçeğe pan, fikir anı
place(sfx, lib("whoosh_soft", sfx_whoosh(1.2, 900, 2400)), fs(EV["panToFlower"][0]), 0.1, 0.3)
place(sfx, lib("idea_ding", sfx_ding_idea()), fs(EV["adaIdea"] - 3), 0.13, P("adaPan", EV["adaIdea"]))
for fr_ in (EV["adaIdea"] + 2, EV["adaIdea"] + 5, EV["adaIdea"] + 9):
    place(sfx, sfx_twinkle(), fs(fr_ - 3), 0.035, P("adaPan", fr_) + RNG.uniform(-0.2, 0.2))

# S5 — işaret, sinsi adımlar, saksıya yağmur
place(sfx, lib("arm_swish", sfx_whoosh(0.25, 2500, 1200)), fs(EV["adaPoint"]), 0.1, P("adaPan", EV["adaPoint"]))
for fr_ in range(905, 962, 7):
    place(sfx, lib("soil_bubble", sfx_bubble()), fs(fr_ + RNG.uniform(-2, 2)), 0.08, 0.4)

# S6 — büyüme, açma, hapşırık
grow_d = fs(EV["flowerRise"][1] - EV["flowerRise"][0])
place(sfx, lib("plant_grow", sfx_grow(grow_d)), fs(EV["flowerRise"][0]), 0.2, 0.2)
place(sfx, lib("bloom_pop", sfx_bloom_pop()), fs(EV["flowerBloom"][0] + 6), 0.32, 0.15)
for fr_ in range(EV["flowerBloom"][0] + 4, EV["flowerBloom"][1] + 24, 3):
    place(sfx, sfx_twinkle(), fs(fr_ + RNG.uniform(0, 2)), RNG.uniform(0.04, 0.08), RNG.uniform(-0.5, 0.5))
place(sfx, lib("sneeze_burst", sfx_sneeze_burst()), fs(EV["sneeze"] - 1), 0.22, 0.35)
place(sfx, lib("petal_flutter", sfx_petal_flutter(1.4)), fs(EV["sneeze"] + 1), 0.22, 0.3)
place(sfx, sfx_boing(300, 720, 0.3, 24), fs(EV["sneeze"] + 2), 0.2, P("bipPan", EV["sneeze"]))
place(sfx, sfx_land_clank(), fs(EV["sneeze"] + 13), 0.14, P("bipPan", EV["sneeze"] + 13))

# S7 — dans, anten, teleskop kol, klips
place(sfx, lib("arm_extend_ratchet", sfx_ratchet(0.32, True)), fs(1234), 0.16, P("bipPan", 1234))
place(sfx, lib("antenna_cork_pop", sfx_cork_pop()), fs(EV["antennaOff"]), 0.32, P("bipPan", EV["antennaOff"]))
place(sfx, sfx_ratchet(0.3, False), fs(1246), 0.1, P("bipPan", 1246))
place(sfx, sfx_ratchet(0.55, True), fs(EV["clip"] - 15), 0.16, P("bipPan", EV["clip"]))
place(sfx, lib("clip_click", sfx_click(1.3) + np.pad(sfx_click(1.6), (int(0.022 * SR), 0))[: int(0.04 * SR)]), fs(EV["clip"]), 0.38, P("adaPan", EV["clip"]))
place(sfx, sfx_twinkle(3136), fs(EV["clip"] + 1), 0.08, P("adaPan", EV["clip"]))
place(sfx, sfx_ratchet(0.3, False), fs(EV["clip"] + 5), 0.1, P("bipPan", EV["clip"] + 5))
swirl_d = fs(EV["cloudTurn"][1] - EV["cloudTurn"][0])
place(sfx, lib("cloud_swirl", sfx_magic_swirl(swirl_d)), fs(EV["cloudTurn"][0]), 0.14, P("cloudPan", EV["cloudTurn"][0]))

# S8 — Ada yukarı bakar, final
place(sfx, sfx_boink(), fs(EV["adaLooksUp"]), 0.28, P("adaPan", EV["adaLooksUp"]))
place(sfx, lib("title_thock", sfx_wood_thock()), fs(EV["titleIn"]), 0.3, 0.4)
place(sfx, sfx_boing(200, 420, 0.3, 14), fs(EV["titleIn"] + 2), 0.14, 0.4)

# ───────────────────────────── müzik ─────────────────────────────
music = np.zeros((2, N))
BEAT = 0.5  # 120 BPM
BAR = 2.0  # 48 kare


def m2f(m):
    return 440 * 2 ** ((m - 69) / 12)


CH = {  # akor: kök MIDI + aralıklar (Fa majör merkezli)
    "F": (53, [0, 4, 7]), "Bb": (58, [0, 4, 7]), "C": (48, [0, 4, 7]), "C7": (48, [0, 4, 7, 10]),
    "Dm": (50, [0, 3, 7]), "Gm": (55, [0, 3, 7]), "Am": (57, [0, 3, 7]), "A7": (57, [0, 4, 7, 10]),
    "Bbmaj7": (58, [0, 4, 7, 11]), "Csus": (48, [0, 5, 7]), "Fmaj7": (53, [0, 4, 7, 11]),
}


def chord_tones(name, octave_from=65, count=6):
    root, iv = CH[name]
    tones = []
    m = root
    while m < octave_from - 12:
        m += 12
    base = m
    k = 0
    while len(tones) < count:
        o, i = divmod(k, len(iv))
        n = base + 12 * o + iv[i]
        if n >= octave_from - 2:
            tones.append(n)
        k += 1
    return tones


def inst_pluck(f, vel, dur=0.35, bright=1.0):
    nd = min(1.2, dur + 0.25)
    n = int(nd * SR)
    t = np.arange(n) / SR
    s = np.zeros(n)
    for k in range(1, 11):
        if f * k > 9000:
            break
        s += (1 / k ** 1.25) * (bright if k > 2 else 1) * np.sin(2 * np.pi * f * k * t) * np.exp(-t / (dur * 0.55 / (1 + 0.5 * (k - 1))))
    s *= np.clip(t / 0.003, 0, 1)
    return s * vel * 0.5


def inst_marimba(f, vel):
    s = tone([(f, 1, 0.42 * (440 / f) ** 0.3), (f * 3.93, 0.32, 0.07), (f * 9.0, 0.08, 0.02)], 0.9, 0.0015)
    s[:400] += lp(noise(400), 3000) * 0.15
    return s * vel * 0.55


def inst_glock(f, vel):
    return tone([(f, 1, 1.1), (f * 2.76, 0.38, 0.35), (f * 5.40, 0.16, 0.16), (f * 8.93, 0.06, 0.08)], 1.6, 0.0008) * vel * 0.4


def inst_bass(f, vel, dur):
    n = int((dur + 0.08) * SR)
    t = np.arange(n) / SR
    s = np.sin(2 * np.pi * f * t) + 0.32 * np.sin(4 * np.pi * f * t) + 0.12 * np.sin(6 * np.pi * f * t)
    e = np.clip(t / 0.008, 0, 1) * (0.55 + 0.45 * np.exp(-t / 0.18)) * np.clip((dur + 0.08 - t) / 0.08, 0, 1)
    return s * e * vel * 0.55


def inst_pad(midis, vel, dur, cutoff=1600):
    n = int((dur + 0.7) * SR)
    t = np.arange(n) / SR
    s = np.zeros(n)
    for m in midis:
        f = m2f(m)
        for det in (-0.006, 0, 0.0065):
            ph = 2 * np.pi * f * (1 + det) * t + RNG.uniform(0, 6.28)
            s += sum(np.sin(k * ph) / k for k in range(1, 9) if f * k < 6000)
    s = lp(s, cutoff)
    e = np.clip(t / 0.35, 0, 1) * np.clip((dur + 0.7 - t) / 0.7, 0, 1)
    return s * e * vel * 0.05 / max(1, len(midis)) ** 0.5


def inst_whistle(f, vel, dur):
    n = int((dur + 0.06) * SR)
    t = np.arange(n) / SR
    vib = 1 + 0.007 * np.sin(2 * np.pi * 5.6 * t) * np.clip((t - 0.12) / 0.15, 0, 1)
    ph = 2 * np.pi * np.cumsum(f * vib) / SR
    s = np.sin(ph) + 0.06 * np.sin(3 * ph)
    s += bp(noise(n), f * 0.9, f * 1.3) * 0.08
    e = np.clip(t / 0.03, 0, 1) * np.clip((dur + 0.06 - t) / 0.06, 0, 1)
    return s * e * vel * 0.28


def inst_kick(vel):
    n = int(0.25 * SR)
    ph, _ = sweep_phase(150, 46, n)
    return np.sin(ph) * env_ad(n, 0.001, 0.09) * vel * 0.9


def inst_hat(vel, open_=False):
    n = int((0.2 if open_ else 0.06) * SR)
    return hp(noise(n), 7000) * env_ad(n, 0.0005, 0.06 if open_ else 0.012) * vel * 0.35


def inst_shaker(vel):
    n = int(0.09 * SR)
    return bp(noise(n), 4500, 11000) * env_ad(n, 0.012, 0.03) * vel * 0.3


def inst_wood(vel, f=1050):
    return tone([(f, 1, 0.035), (f * 2.7, 0.3, 0.012)], 0.15, 0.0005) * vel * 0.4


def inst_snare(vel):
    n = int(0.2 * SR)
    return (bp(noise(n), 1500, 7000) * env_ad(n, 0.0007, 0.07) * 0.8 + tone([(190, 0.6, 0.04)], 0.2)) * vel * 0.4


def inst_cymbal(vel, dur=1.8):
    n = int(dur * SR)
    t = np.arange(n) / SR
    return bp(noise(n), 5000, 14000) * np.exp(-t / (dur * 0.35)) * np.clip(t / 0.002, 0, 1) * vel * 0.3


def inst_brass_stab(midis, vel, dur=0.35):
    n = int((dur + 0.4) * SR)
    t = np.arange(n) / SR
    s = np.zeros(n)
    for m in midis:
        ph = 2 * np.pi * m2f(m) * t + RNG.uniform(0, 6.28)
        s += sum(np.sin(k * ph) / k for k in range(1, 12) if m2f(m) * k < 8000)
    s = lp(s, 2600) * np.clip(t / 0.01, 0, 1) * np.exp(-np.maximum(t - dur * 0.3, 0) / (dur * 0.6))
    return s * vel * 0.12 / max(1, len(midis)) ** 0.5


def M(sig, t, gain=1.0, pan=0.0):
    place(music, sig, t, gain, pan)


# Bölüm planı: (bar no, akor, stil). 1 bar = 2 sn = 48 kare.
PLAN = [
    (0, "F", "panic"), (1, "Bb", "panic"), (2, "C7", "panic_end"),
    (3, "Dm", "curious"), (4, "Bb", "curious"), (5, "C", "rest"), (6, "C7", "sheepish"),
    (7, "F", "chase"), (8, "C", "chase"), (9, "Dm", "chase_light"), (10, "Bb", "chase_light"), (11, "Bbmaj7", "magic"),
    (12, "Dm", "sad"), (13, "Gm", "sad"), (14, "F", "bright"), (15, "C", "bright"),
    (16, "Dm", "sneaky"), (17, "Gm", "sneaky"), (18, "A7", "suspense"), (19, "Dm", "hope"),
    (20, "Bb", "grow"), (21, "Fmaj7", "bloom"), (22, "F", "bounce"), (23, "C", "rest"),
    (24, "F", "groove"), (25, "Bb", "groove_soft"), (26, "Dm", "sly"), (27, "Gm", "sly"),
    (28, "C7", "annoyed"), (29, "F", "finale"),
]
# müziğin tamamen sustuğu anlar (komedi duraklamaları): (başlangıç karesi, bitiş karesi)
MUTE = [(EV["adaPress"], EV["machineEnd"] + 6), (EV["sneeze"] - 8, EV["sneeze"] + 20), (EV["adaLooksUp"] - 2, EV["adaLooksUp"] + 14)]

for bar, ch, style in PLAN:
    t0 = bar * BAR
    root, iv = CH[ch]
    bm = root
    while bm > 51:
        bm -= 12
    bass_f = m2f(bm)
    tones = chord_tones(ch, 67, 8)
    if style in ("panic", "panic_end"):
        for i in range(16 if style == "panic" else 12):
            n_ = tones[(i % 4) + (1 if i >= 8 else 0)]
            M(inst_pluck(m2f(n_), 0.55, 0.12, 1.2), t0 + i * BEAT / 4, 0.9, 0.25)
            M(inst_hat(0.5 if i % 2 else 0.8), t0 + i * BEAT / 4, 0.6, 0.3)
        for b in range(4 if style == "panic" else 3):
            M(inst_bass(bass_f, 0.7, 0.2), t0 + b * BEAT, 0.9)
            M(inst_wood(0.5, 1250 if b % 2 else 980), t0 + b * BEAT + BEAT / 2, 0.7, -0.35)
        if style == "panic_end":  # kamera geri açılırken inen pizz
            for i, n_ in enumerate(reversed(tones[:4])):
                M(inst_pluck(m2f(n_), 0.5, 0.2), t0 + 1.5 + i * BEAT / 4, 0.8, 0.1)
    elif style == "curious":
        pat = [0, 2, 1, 3, 2, 1, 4, 2]
        for i, k in enumerate(pat):
            M(inst_marimba(m2f(tones[k]), 0.7 if i % 2 == 0 else 0.5), t0 + i * BEAT / 2, 0.9, 0.15)
        for b in (0, 2):
            M(inst_bass(bass_f, 0.6, 0.8), t0 + b * BEAT, 0.8)
        for i in range(8):
            M(inst_shaker(0.5 + 0.3 * (i % 2)), t0 + i * BEAT / 2, 0.5, 0.35)
    elif style == "sheepish":  # "dun... dun" (wah-wah bittikten sonra)
        M(inst_pluck(m2f(tones[0] - 12), 0.8, 0.4), t0 + 2 * BEAT, 1.0)
        M(inst_pluck(m2f(tones[0] - 13), 0.8, 0.6), t0 + 3 * BEAT, 1.0)
        M(inst_bass(bass_f, 0.6, 0.4), t0 + 2 * BEAT, 0.8)
    elif style in ("chase", "chase_light"):
        light = style == "chase_light"
        walk = [0, 4, 7, 9] if iv[1] == 4 else [0, 3, 7, 8]
        for b in range(4):
            M(inst_bass(bass_f * 2 ** (walk[b] / 12), 0.75, 0.4), t0 + b * BEAT, 0.9)
            if not light:
                M(inst_kick(0.7), t0 + b * BEAT, 0.7) if b % 2 == 0 else M(inst_snare(0.6), t0 + b * BEAT, 0.6, 0.1)
            M(inst_pluck(m2f(tones[1 + (b % 3)]), 0.5, 0.15), t0 + b * BEAT + BEAT / 2, 0.8, 0.25)
        for i in range(8):
            M(inst_wood(0.45 if i % 2 else 0.6, 1050 if i % 2 else 1400), t0 + i * BEAT / 2, 0.55 if light else 0.7, -0.4)
            M(inst_hat(0.4), t0 + i * BEAT / 2 + BEAT / 4, 0.5, 0.35)
    elif style == "magic":  # antene yakınlaşma
        gl = chord_tones("Bbmaj7", 70, 10)
        for i, n_ in enumerate(gl):
            M(inst_glock(m2f(n_), 0.6), t0 - 0.25 + i * 0.11, 0.5, -0.3 + 0.06 * i)
        M(inst_pad([58, 62, 65, 69], 0.9, 2.6, 2200), t0 - 0.2, 0.7)
        M(inst_cymbal(0.3, 2.0), t0 - 0.2, 0.3, 0.2)
    elif style == "sad":
        M(inst_pad([root, root + iv[1], root + iv[2]], 0.8, 2.1, 1200), t0, 1.0)
        for b, k in enumerate([2, 1, 0, 1]):
            M(inst_marimba(m2f(tones[k]), 0.45), t0 + b * BEAT, 0.7, 0.1)
        M(inst_bass(bass_f, 0.45, 1.6), t0, 0.7)
    elif style == "bright":  # fikir!
        if bar == 14:
            M(inst_brass_stab([65, 69, 72, 77], 1.0, 0.4), t0, 0.9)
            M(inst_cymbal(0.4, 1.5), t0, 0.5)
        pat = [0, 2, 4, 2, 3, 2, 1, 2]
        for i, k in enumerate(pat):
            M(inst_marimba(m2f(tones[k]), 0.6), t0 + i * BEAT / 2, 0.8, 0.2)
        for b in range(4):
            M(inst_bass(bass_f, 0.6, 0.3), t0 + b * BEAT, 0.8)
            M(inst_shaker(0.6), t0 + b * BEAT + BEAT / 2, 0.5, 0.3)
    elif style == "sneaky":  # parmak ucu pizzicato
        line = [0, 2, 3, 2] if ch == "Dm" else [0, 1, 3, 1]
        for b in range(4):
            mm = root - 12 + [0, 2, 3, 5][line[b]]
            M(inst_pluck(m2f(mm), 0.7, 0.12, 0.8), t0 + b * BEAT, 0.9, -0.1)
            M(inst_pluck(m2f(mm + 12), 0.35, 0.1, 0.8), t0 + b * BEAT + BEAT * 0.75, 0.7, 0.2)
        for i in range(4):
            M(inst_wood(0.3, 1600), t0 + i * BEAT + BEAT / 2, 0.5, -0.3)
    elif style == "suspense":
        M(inst_pad([57, 61, 64, 67], 0.7, 2.0, 1500), t0, 1.0)
        for i in range(16):  # tremolo pizz
            M(inst_pluck(m2f(57 - 12 + (i // 8)), 0.3 + 0.02 * i, 0.08), t0 + i * BEAT / 4, 0.8)
    elif style == "hope":
        M(inst_pad([50, 53, 57, 62], 0.7, 2.1, 1600), t0, 1.0)
        for i, n_ in enumerate(chord_tones("Dm", 62, 6)):
            M(inst_pluck(m2f(n_), 0.45, 0.5, 0.7), t0 + i * BEAT * 0.66, 0.8, 0.2)
    elif style == "grow":  # hızlanan arpej
        arp = chord_tones("Bb", 62, 12)
        t = 0.0
        i = 0
        while t < BAR - 0.05:
            M(inst_pluck(m2f(arp[i % len(arp)]), 0.45 + 0.03 * i, 0.25, 1.0), t0 + t, 0.8, -0.3 + 0.05 * (i % 12))
            t += 0.25 * (1 - 0.6 * t / BAR)
            i += 1
        M(inst_pad([58, 62, 65], 0.5 + 0.5, 2.0, 1300), t0, 0.9)
    elif style == "bloom":  # açılma: glissando + glock
        gl = chord_tones("Fmaj7", 65, 14)
        for i, n_ in enumerate(gl):
            M(inst_pluck(m2f(n_), 0.55, 0.6, 1.1), t0 + 0.25 + i * 0.04, 0.8, -0.5 + i * 0.07)
        for i, n_ in enumerate([77, 81, 84, 88, 84, 81]):
            M(inst_glock(m2f(n_), 0.55), t0 + 0.9 + i * 0.18, 0.7, 0.2)
        M(inst_pad([53, 57, 60, 64, 69], 1.0, 2.0, 2400), t0, 1.0)
        M(inst_cymbal(0.35, 2.4), t0 + 0.25, 0.5)
    elif style == "bounce":
        pat = [0, 2, 1, 2, 3, 2, 1, 2]
        for i, k in enumerate(pat[:6]):
            M(inst_marimba(m2f(tones[k]), 0.65), t0 + i * BEAT / 2, 0.85, 0.15)
        for b in range(3):
            M(inst_bass(bass_f, 0.6, 0.3), t0 + b * BEAT, 0.8)
            M(inst_kick(0.5), t0 + b * BEAT, 0.6)
    elif style in ("groove", "groove_soft"):
        soft = style == "groove_soft"
        for b in range(4):
            M(inst_kick(0.8), t0 + b * BEAT, 0.75 if not soft else 0.55)
            if b % 2 == 1:
                M(inst_snare(0.7), t0 + b * BEAT, 0.55, 0.1)
            M(inst_hat(0.5, open_=(b == 3)), t0 + b * BEAT + BEAT / 2, 0.55, 0.3)
        for i, (bt, iv_) in enumerate([(0, 0), (0.75, 0), (1.5, 7), (2, 0), (2.75, 5), (3.5, 7)]):
            M(inst_bass(bass_f * 2 ** (iv_ / 12), 0.8, 0.3), t0 + bt * BEAT, 0.9 if not soft else 0.7)
        if not soft:  # ıslık melodisi (özgün motif)
            mel = [(0, 72, 0.5), (0.5, 69, 0.5), (1, 72, 0.5), (1.5, 74, 0.5), (2, 72, 1.0), (3, 69, 0.5), (3.5, 67, 0.5)]
            for bt, mm, ln in mel:
                M(inst_whistle(m2f(mm + 12), 0.8, ln * BEAT * 0.9), t0 + bt * BEAT, 0.8, -0.15)
        pat = [0, 2, 1, 2, 0, 2, 1, 3]
        for i, k in enumerate(pat if not soft else pat[::2]):  # BİP konuşurken daha seyrek
            M(inst_marimba(m2f(tones[k]), 0.45), t0 + i * BEAT / (2 if not soft else 1), 0.6, 0.25)
    elif style == "sly":  # BİP'in sinsi planı
        line = [0, 3, 2, 3] if ch == "Dm" else [0, 3, 1, 4]
        for b in range(4):
            mm = root - 12 + [0, 1, 3, 5, 7][line[b]]
            M(inst_pluck(m2f(mm), 0.65, 0.14, 0.7), t0 + b * BEAT, 0.9, -0.1)
        for b in (1, 3):
            M(inst_pluck(m2f(tones[2]), 0.4, 0.1, 0.7), t0 + b * BEAT + BEAT / 2, 0.7, 0.25)
        M(inst_pad([root, root + iv[1], root + iv[2]], 0.5, 2.0, 1000), t0, 0.8)
    elif style == "annoyed":
        M(inst_pluck(m2f(48 - 12 + 12), 0.8, 0.5), t0 + 0.1, 0.9)
        M(inst_pluck(m2f(47), 0.7, 0.7), t0 + 0.6, 0.9)
        M(inst_pad([48, 52, 55, 58], 0.4, 1.9, 900), t0, 0.7)
    elif style == "finale":
        # "Sıra sende!" sonrası: final vurgusu (EV.finalSting)
        ft = fs(EV["finalSting"])
        for i, n_ in enumerate([65, 69, 72, 77]):
            M(inst_pluck(m2f(n_), 0.6, 0.15), ft - 0.5 + i * 0.09, 0.8, -0.2 + 0.1 * i)
        M(inst_brass_stab([53, 65, 69, 72, 77], 1.0, 0.5), ft, 1.0)
        M(inst_kick(1.0), ft, 0.9)
        M(inst_cymbal(0.5, 1.2), ft, 0.6)
        for i, n_ in enumerate([77, 81, 84, 89]):
            M(inst_glock(m2f(n_), 0.6), ft + 0.02 + i * 0.07, 0.7, 0.3)
        M(inst_bass(m2f(41), 1.0, 0.5), ft, 1.0)
        # baştan (bar 29) hafif bir zemin
        M(inst_pad([53, 57, 60], 0.5, ft - t0, 1200), t0, 0.6)

# özel müzik vurguları
M(inst_brass_stab([53, 60, 65, 69, 72], 1.0, 0.3), 0.0, 1.0)  # açılış vurgusu
M(inst_cymbal(0.5, 1.4), 0.0, 0.6)
M(inst_brass_stab([50, 57, 62, 65], 0.9, 0.25), fs(EV["umbrellaFlip"]), 0.8)  # şemsiye ters döner
M(inst_kick(0.8), fs(EV["umbrellaFlip"]), 0.6)
M(inst_pluck(m2f(77), 0.6, 0.4), fs(EV["sneeze"] + 22), 0.6, 0.2)  # hapşırık sonrası "plink"
M(inst_pluck(m2f(72), 0.6, 0.6), fs(EV["sneeze"] + 26), 0.6, 0.2)

# susma pencereleri (yumuşak geçişli)
mg = np.ones(N)
for a, b in MUTE:
    i0, i1 = int(fs(a) * SR), int(fs(b) * SR)
    mg[i0:i1] = 0
mg = smooth(smooth(mg, 0.02)[::-1], 0.04)[::-1]  # hızlı kapanış, yumuşak açılış
music *= mg
# MUTE içindeki özel vurgular (susmadan sonra eklenir)
M(inst_pluck(m2f(53), 0.4, 0.3), fs(EV["adaLooksUp"] + 1), 0.0)

# finalde son kareye doğru yumuşak bitiş
tail = np.ones(N)
k = int(0.35 * SR)
tail[-k:] = np.linspace(1, 0, k) ** 2
music *= tail
sfx *= tail
amb *= tail

# ───────────────────────────── diyalog ─────────────────────────────
dlg = np.zeros((2, N))
for d in CUES["dialogue"]:
    x = read_wav(ROOT / f"public/audio/dialogue/{d['id']}.wav")
    x = hp(x, 90)
    place(dlg, x, fs(d["start"]), 1.0, 0.35 * d["pan"])


# ───────────────────────────── oda yankısı ─────────────────────────────
def room_ir(rt=1.1, seed=1, pre=0.012):
    n = int(rt * SR)
    t = np.arange(n) / SR
    rng = np.random.default_rng(seed)
    ir = np.zeros((2, n))
    for c in range(2):
        e = rng.standard_normal(n) * np.exp(-t * 6.9 / rt)
        e = lp(e, 5000)
        e[: int(pre * SR)] = 0
        for d_, g in ((0.007, 0.5), (0.013, 0.35), (0.019, 0.25), (0.027, 0.2)):
            e[int((d_ + 0.002 * c) * SR)] += g * (1 if c else 0.9)
        ir[c] = e / np.sqrt(np.sum(e ** 2))
    return ir


def reverb(x, ir, wet):
    out = x.copy()
    mono = x.mean(axis=0)
    for c in range(2):
        out[c] += wet * signal.fftconvolve(mono, ir[c])[: x.shape[1]]
    return out


IR_MUSIC = room_ir(1.4, 2)
IR_ROOM = room_ir(0.45, 3, 0.004)
music = reverb(music, IR_MUSIC, 0.28)
sfx = reverb(sfx, IR_ROOM, 0.18)
amb = reverb(amb, IR_ROOM, 0.12)
dlg = reverb(dlg, IR_ROOM, 0.07)

# ───────────────────────────── sidechain ducking ─────────────────────────────
blk = int(0.01 * SR)
dm = np.abs(dlg).max(axis=0)
nb = N // blk
rms = np.sqrt(np.mean(dm[: nb * blk].reshape(nb, blk) ** 2, axis=1) + 1e-12)
gate = (20 * np.log10(rms) > -42).astype(float)
gate = maximum_filter1d(gate, size=25)  # 250 ms tutma (kelime aralarında pompalamasın)
# blok hızında atak/bırakma
duck = np.zeros_like(gate)
g = 0.0
for i, v in enumerate(gate):
    a = 0.35 if v > g else 0.045  # ~30 ms atak, ~220 ms bırakma
    g += (v - g) * a
    duck[i] = g
duck_s = np.interp(np.arange(N), np.arange(nb) * blk + blk / 2, duck)
music_gain = 1 - (1 - db(-14)) * duck_s  # konuşmada müzik -14 dB
amb_gain = 1 - (1 - db(-11)) * duck_s  # ambiyans/yağmur/servo -11 dB
sfx_gain = 1 - (1 - db(-2.5)) * duck_s  # tek efektler hafifçe
music *= music_gain
amb *= amb_gain
sfx *= sfx_gain


def carve(x, depth_db):
    """konuşma bandını (0.8–5 kHz) diyalog sırasında ek olarak kısar: ünsüzleri maskelemesin"""
    sos = signal.butter(2, [800 / (SR / 2), 5000 / (SR / 2)], btype="band", output="sos")
    mid = signal.sosfiltfilt(sos, x, axis=1)
    g = 1 - (1 - db(depth_db)) * duck_s
    return x - mid * (1 - g)


music = carve(music, -9)
amb = carve(amb, -9)
sfx = carve(sfx, -6)

# ───────────────────────────── bus seviyeleri ve master ─────────────────────────────
G_DLG, G_SFX, G_AMB, G_MUS = db(0), db(-1.5), db(-3), db(-10.5)
dlg *= G_DLG
sfx *= G_SFX
amb *= G_AMB
music *= G_MUS
sfx_all = sfx + amb
master = dlg + sfx_all + music
master = hp(master, 30)


def limiter(x, ceiling_db=-2.0, look=0.004, release=0.06):
    """look-ahead limiter; tepe tespiti 4x örneklemeyle (true-peak yaklaşımı), AAC sonrası ≤ -1 dBTP hedefi"""
    c = db(ceiling_db)
    up = signal.resample_poly(x, 4, 1, axis=1)
    peak = np.abs(up).max(axis=0).reshape(-1, 4).max(axis=1)[: x.shape[1]]
    g = np.minimum(1, c / np.maximum(peak, 1e-9))
    L = int(look * SR)
    g = minimum_filter1d(g, size=2 * L + 1)
    g = uniform_filter1d(g, size=L)
    # yavaş bırakma
    g = np.minimum(g, smooth(g, release))  # hızlı atak, yavaş bırakma
    y = x * g
    return np.clip(y, -c, c), g


def lufs(x: np.ndarray) -> float:
    tmp = MIX_DIR / "_measure.wav"
    write_wav(tmp, x)
    r = subprocess.run(["ffmpeg", "-nostats", "-i", str(tmp), "-af", "ebur128", "-f", "null", "-"], capture_output=True, text=True)
    tmp.unlink()
    lines = [l for l in r.stderr.splitlines() if l.strip().startswith("I:")]
    return float(lines[-1].split()[1])


TARGET = -16.0
y, _ = limiter(master)
for _ in range(3):
    li = lufs(y)
    gain = TARGET - li
    if abs(gain) < 0.3:
        break
    master *= db(gain)
    for b in (dlg, sfx_all, music):
        b *= db(gain)
    y, _ = limiter(master)
li = lufs(y)
assert y.shape[1] == N, y.shape
write_wav(MIX_DIR / "episode_mix.wav", y)

# stemler (aynı kazançlarla, limiter öncesi) — FLAC
for name, b in (("dialogue", dlg), ("sfx", sfx_all), ("music", music)):
    tmp = STEM_DIR / f"{name}.wav"
    write_wav(tmp, b)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(tmp), "-c:a", "flac", str(STEM_DIR / f"{name}.flac")], check=True)
    tmp.unlink()


def section_rms(b, f0, f1):
    s = b[:, int(fs(f0) * SR) : int(fs(f1) * SR)]
    return 20 * np.log10(np.sqrt(np.mean(s ** 2)) + 1e-12)


report = {
    "duration_s": y.shape[1] / SR,
    "integrated_lufs": li,
    "true_peak_dbfs_approx": float(20 * np.log10(np.abs(y).max())),
    "sfx_library_files": sorted(SAVED | {"rain_bed_loop", "bip_servo"}),
    "levels_db_rms_per_scene": [
        {
            "scene": s["id"],
            "dialogue": round(section_rms(dlg, s["from"], s["to"]), 1),
            "sfx": round(section_rms(sfx_all, s["from"], s["to"]), 1),
            "music": round(section_rms(music, s["from"], s["to"]), 1),
        }
        for s in CUES["scenes"]
    ],
}
(ROOT / "assets/audio/mix_report.json").write_text(json.dumps(report, indent=2, ensure_ascii=False))
print(json.dumps(report, indent=2, ensure_ascii=False))
