# Üretim Hattı — Tuhaf İşler Atölyesi

Bu belge bölümün nasıl üretildiğini ve **yeni bir bölümün nasıl yapılacağını** anlatır.
Her şey kod tabanlıdır ve aynı merkezi zaman çizelgesinden beslenir. Görüntü, ağız hareketi,
ses efektleri, müzik ve altyazı aynı kare numaralarını kullanır, bu yüzden senkron "elle"
tutulmaz, yapısal olarak garanti edilir.

```
dialogue_lines.json ──► voices.py ──► public/audio/dialogue/*.wav ──► lipsync.py ──► src/generated/lipsync.json
                                   └► src/generated/dialogue.json (süreler)
src/timeline/episode.ts  (sahneler, replik başlangıçları, olaylar EV)
        │
        ▼
src/timeline/performance.ts  (her karakterin kare-kare oyunculuğu, kamera)
        │                  │
        ▼                  ▼
Remotion (React/SVG)    export-cues.ts ──► audio_cues.json ──► build_audio.py ──► episode_mix.wav
        │                                                         (SFX + müzik + diyalog + ducking)
        ▼
out/episode_raw.mp4 ──► finalize.sh ──► final_episode.mp4 (+ SRT, QC raporu) ──► previews / storyboard
```

## 1. Teknoloji yığını

| Katman | Araç | Not |
|---|---|---|
| Görüntü | **Remotion 4.0.549**, React 19, SVG | Deponun mevcut Remotion skill altyapısıyla uyumlu |
| Animasyon çekirdeği | Saf TypeScript (`src/animation/`) | React'ten bağımsız, ses betikleri de aynı kodu çalıştırır (tsx) |
| Seslendirme | **edge-tts** (Microsoft Edge nöral sesleri, ücretsiz, anahtarsız) | `tr-TR-EmelNeural`, `tr-TR-AhmetNeural`: Türkçe'yi doğal olarak destekler |
| Ses işleme | ffmpeg (rubberband), numpy, scipy | Tını kaydırma, robot efekti, sessizlik kırpma, normalize |
| Dudak senkronu | **Rhubarb Lip Sync 1.13** (MIT, yerel) | Fonetik tanıyıcı ile A–H, X vizemleri |
| Ses kontrolü | **faster-whisper small** (yerel) | Her replik ve final miks Türkçe olarak geri tanınır |
| SFX + müzik | Prosedürel sentez (numpy/scipy) | Örnek kütüphanesi yok, telif riski yok, tamamen özgün |
| Kodlama | ffmpeg | H.264 + AAC + mov_text altyazı |
| Yazı tipi | Baloo 2 (SIL OFL) | `public/fonts/`, render ağdan bağımsız |

## 2. Klasör yapısı

```
kids-animation-pilot/
├─ final_episode.mp4            ← teslim videosu
├─ final_episode.tr.srt         ← Türkçe altyazı (ayrıca MP4 içinde gömülü iz)
├─ src/
│  ├─ timeline/episode.ts       ← MERKEZİ ZAMAN ÇİZELGESİ (sahneler, replikler, olaylar)
│  ├─ timeline/performance.ts   ← oyunculuk: poz anahtarları, yürüyüş, yüz, kamera, bulut, anten
│  ├─ animation/                ← easing, keyframes, WalkAnimation, TalkingAnimation,
│  │                              FacialExpressions, blink, secondary (yay fiziği), affine
│  ├─ characters/               ← CharacterAda, CharacterBip, MiniCloud (+ yüz, anten, şemsiye)
│  ├─ environment/              ← WorkshopEnvironment, WindowView, CloudMachine, Plant
│  ├─ effects/                  ← rainSim (simülasyon), RainEffect, Sparkles
│  ├─ camera/CameraController.tsx
│  ├─ episode/Episode.tsx       ← bölüm kompozisyonu (katman sırası, renk düzeltme, ses)
│  ├─ sheets/ModelSheets.tsx    ← karakter model paftaları
│  └─ generated/                ← betiklerin ürettiği JSON'lar (dialogue, lipsync, audio_cues)
├─ scripts/                     ← üretim betikleri (aşağıda)
├─ public/audio/                ← dialogue/*.wav, sfx/*.wav (efekt kütüphanesi), mix/episode_mix.wav
├─ assets/audio/                ← ham TTS çıktıları, stem'ler (FLAC), QC raporları
├─ characters/                  ← model paftaları (PNG)
├─ storyboard/                  ← sahne paftaları + storyboard.md
├─ previews/                    ← render ön izleme kareleri + pafta
└─ qc/                          ← ffprobe ve teknik QC raporları
```

## 3. Komutlar

```bash
npm install
pip install edge-tts faster-whisper numpy scipy pillow   # ses ve QC araçları
```

| Komut | Ne yapar |
|---|---|
| `npm run voices` | `scripts/dialogue_lines.json` → TTS → işlenmiş WAV + süreler (`--force` ile yeniden üretir) |
| `npm run lipsync` | Rhubarb ile her replik için vizem dizisi + ses zarfı |
| `npm run audio` | zaman çizelgesinden işaretleri döker, SFX + müzik + miks üretir |
| `npm run audio:check` | final miks üzerinde Whisper anlaşılırlık testi |
| `npm run srt` | Türkçe altyazı |
| `npm run studio` | Remotion Studio: kare kare inceleme |
| `npm run render` | `out/episode_raw.mp4` |
| `npm run finalize` | `final_episode.mp4` + `qc/` raporları (format, süre, kare sayısı, A/V senkron, LUFS) |
| `npm run previews` | `previews/` ve `storyboard/` |
| `npm run build` | ses → altyazı → render → finalize → önizleme (seslendirme hazırsa) |
| `npm run build:all` | seslendirme ve lipsync dahil her şey |
| `bash scripts/check-stills.sh 100 200 …` | seçilen karelerin yarım çözünürlüklü kontrol paftaları |

## 4. Animasyon sistemi

### 4.1 Merkezi zaman çizelgesi (`src/timeline/episode.ts`)

Tek doğruluk kaynağı şunları içerir:
- **`SCENES`:** 8 sahnenin kare aralıkları.
- **`DIALOGUE_START`:** her repliğin başladığı kare. Bitiş, gerçek TTS süresinden otomatik hesaplanır.
- **`EV`:** olaylar. Örnekler: `adaPress: 228` (düğmeye basış), `umbrellaFlip: 440`, `sneeze: 1114`, `clip: 1285`.

Animasyon, kamera sarsıntıları, ses efektleri ve müzik vurguları **aynı `EV` değerlerini** okur.
Bir olayı kaydırmak için tek bir sayıyı değiştirmek yeter: görüntü ve ses birlikte kayar.

### 4.2 Oyunculuk katmanı (`src/timeline/performance.ts`)

Her karakter için kare bazlı izler tutulur:
- **`ADA_X` / `BIP_X`:** konum. Yürüyüş fazı katedilen mesafeden türetilir; ayak kayması olmaz ve adım sesleri ayak temasına oturur.
- **`*_BODY`:** eğilme (`lean`), bükülme (`bend`), ezilme/esneme (`squash`), zıplama (`hop`). Squash & stretch ve anticipation bu iz ile yapılır.
- **`*_HEAD`:** baş eğimi, dönüş, bakış.
- **`*_ARMS`:** omuz/dirsek açıları ve el kodları. BİP'te ek olarak teleskop uzunluğu (`ext`).
- **`*_FACE_KEYS`:** adlandırılmış ifadeler arasında yumuşak geçiş.
- **Prosedürel katmanlar:** nefes, konuşma sırasında kafa sallama, panik titremesi, dans, alkış.
- **İkincil hareket:** `makeSpringResponse` ile Ada'nın topuzları ve BİP'in anteni gecikmeli tepki verir (follow-through).
- **Bulut:** `makeFollower` ile antenin ışığını izleyen yaylı takipçi.
- **Kamera:** `CAMERA` anahtarları `[kare, x, y, zoom, easing]` ve `SHAKES` darbe sarsıntıları. Katmanlar farklı parallax katsayılarıyla çizilir: pencere manzarası < duvar < karakterler < ön plan (1.28).

Poz izleri **zincirli karışım** (`poseTrack`) kullanır: her anahtar bir önceki pozdan kendi süresi
içinde yumuşak geçer. Bu sayede hareketler mekanik biçimde bitmez (ease-in/out, `outBack` ile
hafif taşma).

### 4.3 Karakter bileşenleri

`CharacterAda`, `CharacterBip` ve `MiniCloud` yalnızca bir **durum nesnesi** (`getAda(f)`, `getBip(f)`,
`getCloud(f)`) alıp çizer. İçlerinde zamanlama mantığı yoktur. Bu yüzden aynı rig model
paftalarında, başka sahnelerde veya yeni bölümlerde değişmeden kullanılabilir.

### 4.4 Konuşma ve dudak senkronu

1. `voices.py` TTS'yi üretir ve kelime sınırlarını kaydeder.
2. `lipsync.py` Rhubarb ile vizemleri ve 24 fps ses zarfını çıkarır.
3. `TalkingAnimation.speechAt()`:
   - o karede konuşan karakteri ve vizemi bulur;
   - vizemler arasında 0.05 sn yumuşak geçiş yapar;
   - görüntüyü sese yarım kare önden götürür (algısal senkron).

### 4.5 Yağmur

`rainSim.ts` deterministik bir simülasyondur:
- Damlalar bulutun o andaki konumundan doğar.
- Yerçekimiyle düşer ve gerçek yüzeylere çarpar: BİP'in kafası, şemsiye, Ada'nın saçı, toprak, masa, zemin.
- Aynı çarpışma listesi `audio_cues.json` ile ses tarafına da geçer: her damla, çarptığı yüzeyin sesini ve stereo konumunu alır.

## 5. Ses tasarımı (`scripts/build_audio.py`)

Tamamen prosedürel ve özgündür; hiçbir hazır örnek veya telifli müzik kullanılmaz.

### 5.1 Efektler
Her efekt `public/audio/sfx/*.wav` olarak da kaydedilir:

| Grup | Efektler |
|---|---|
| Yağmur | Yağmur yatağı ve yüzeye göre damla vuruşları |
| BİP | Servo vızıltısı (eklem hareket enerjisinden), panik bipleri, zıplama "boing"i, metal iniş |
| Adımlar | Ayak temaslarından: BİP'in metal adımları, Ada'nın lastik tabanı |
| Bulut makinesi | Düğme tıkı, "klunk", dişli vızıltısı, buhar, zil, komik "wah-wah" |
| Şemsiye ve bulut | Şemsiye açılışı ve ters dönmesi, bulut nefesi ve üflemesi |
| Büyülü anlar | Fikir zili, büyüme sesi, açılma "pop"u, parıltılar |
| Çiçek | Hapşırık patlaması, yaprak uçuşması |
| Anten ve final | Teleskop cırcırı, anten "pop"u, klips "klik"i, ahşap künye "tok"u |

### 5.2 Müzik
- Özgün; 120 BPM (1 vuruş = 12 kare, 1 ölçü = 2 sn = 48 kare); Fa majör merkezli.
- Sahne başına düzenleme: panik pizzicato, meraklı marimba, kovalamaca yürüyen bas + tahta blok, antende büyülü glockenspiel, susuz çiçekte hüzünlü pad, parmak ucu sinsi pizzicato, büyüme arpejı, açılma glissandosu, zafer dansında ıslık melodisi, final vurgusu.
- **Komedi duraklamaları:** makine çalışırken, hapşırıkta ve Ada yukarı baktığında müzik susar (`MUTE`).

### 5.3 Miksaj
- **Otomatik ducking:** diyalog sinyalinin zarfı (250 ms tutma, ~30 ms atak, ~220 ms bırakma) kullanılır. Konuşma sırasında:
  - müzik −14 dB kısılır;
  - ambiyans (yağmur, servo, damlalar) −11 dB;
  - tek seferlik efektler −2.5 dB;
  - müzik ve ambiyansta konuşma bandı (0.8–5 kHz) ek olarak −9 dB kısılır (ünsüzler maskelenmesin).
- Oda yankısı (konvolüsyon), stereo konumlandırma (kamera görüntüsündeki ekran konumuna göre hafif pan).
- Look-ahead limiter (−1 dBFS) ve **−16 LUFS** entegre yükseklik.
- Doğrulama: `assets/audio/mix_intelligibility.txt`. Final miks Whisper ile geri tanınır; diyalog stem'inin tek başına sonucuyla karşılaştırılır.

## 6. Kalite kontrol

| Kontrol | Nasıl | Çıktı |
|---|---|---|
| Karakter tutarlılığı | Tek rig + tek palet; kontrol paftaları (`check-stills.sh`) gözle incelendi | `previews/contact_sheet.jpg` |
| Replik → doğru karakter | `speechAt(speaker, f)` yalnızca kendi repliklerinde ağız açar | storyboard paftaları |
| Ağız / diyalog uyumu | Rhubarb vizemleri + ses zarfı, aynı kare numaraları | — |
| Ani konum değişimi | Tüm konumlar easing'li izlerden; sahne kesmeleri yalnız kamerada | kontrol paftaları |
| Ses / görüntü senkronu | Miks, aynı `EV`/replik karelerinden; MP4 sesi ile miks arasında çapraz korelasyon | `qc/final_episode_qc.txt` |
| Süre / format | ffprobe: 60.000 sn, 1440 kare, 1920×1080, 24 fps, H.264 + AAC | `qc/final_episode_ffprobe.txt` |
| Konuşma anlaşılırlığı | faster-whisper (kuru ses ve final miks) | `assets/audio/voice_qc.txt`, `mix_intelligibility.txt` |

## 7. Yeni bir bölüm nasıl yapılır?

1. **Senaryo ve diyalog**
   - `scripts/dialogue_lines.json` dosyasına replikleri yazın: `id`, `speaker` (ADA/BIP/FLOWER veya yeni karakter), `text` (altyazı) ve `tts` (okunuş düzeltmesi gerekiyorsa).
   - Yeni bir ses gerekiyorsa `scripts/voices.py` içindeki `VOICES` tablosuna ekleyin.
2. **Ses üretimi:** `npm run voices && npm run lipsync`. Süreler `src/generated/dialogue.json` dosyasına yazılır.
3. **Zaman çizelgesi:** `src/timeline/episode.ts` içinde:
   - `SCENES`: sahne aralıkları;
   - `DIALOGUE_START`: her repliğin başlangıç karesi (çakışma olmamasına dikkat edin);
   - `EV`: bölümün olayları.
4. **Oyunculuk:** `src/timeline/performance.ts` içinde her karakterin izlerini yazın:
   - konum (`ADA_X`, `BIP_X`);
   - beden, kafa, kol ve yüz anahtarları;
   - kamera (`CAMERA`).

   Mevcut yardımcıları kullanın: `B()`, `H()`, `A()`, `faceTrack`, `makeSpringResponse`, `makeFollower`.
   Bulutun kimi takip edeceği `ANTENNA_KEYS`/`cloudFollow` içindedir.
5. **Yeni nesne veya mekân:** `src/environment/` altına bileşen ekleyin. Renkleri `palette.ts`'e yazın; bileşen içinde hex kullanmayın.
6. **Görsel kontrol:** `npm run studio` veya `bash scripts/check-stills.sh <kareler>` ile kare kare inceleyin.
7. **Ses:** `scripts/build_audio.py` içinde:
   - efekt yerleşimini `EV` olaylarına bağlayın;
   - müzik `PLAN` tablosunda her ölçüye akor ve stil verin;
   - susma anlarını `MUTE` ile işaretleyin.

   Ardından `npm run audio && npm run audio:check` çalıştırın.
8. **Teslim:** `npm run build` (render, finalize, ön izleme ve storyboard). `qc/final_episode_qc.txt` dosyası "TÜM KONTROLLER GEÇTİ" demelidir.

## 8. Seslendirme notları ve lisans

- **edge-tts** Microsoft Edge'in çevrim içi "Read Aloud" hizmetini kullanır. Ücretsizdir ve API anahtarı istemez; Türkçe nöral sesleri (Emel, Ahmet) doğal olarak destekler. Hizmetin ticari kullanım koşulları Microsoft'a aittir. Ticari yayından önce bu koşulların kontrol edilmesi veya sesin lisanslı bir sesle (ya da gerçek seslendirme sanatçılarıyla) değiştirilmesi önerilir. Aynı `dialogue_lines.json` ile `voices.py` yeniden çalıştırılınca tüm hat otomatik güncellenir.
- Depodaki ev sesi (ElevenLabs, ücretli API) brief'teki "ücretli servis kullanma" kuralı nedeniyle **kullanılmadı**. Onay verilirse `voices.py` içine ElevenLabs çağrısı eklenerek yüksek kaliteli sesler üretilebilir.
- Rhubarb Lip Sync: MIT. faster-whisper: MIT. Baloo 2: SIL Open Font License 1.1 (`public/fonts/OFL.txt`).
- Müzik ve efektler bu projede sentezlenmiştir (özgün).
