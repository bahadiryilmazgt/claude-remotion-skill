# Tuhaf İşler Atölyesi — Bölüm 1: “Bulutun Peşinde!”

Özgün 2D çocuk animasyonu pilotu: **5–10 yaş, Türkçe, 60 sn, 1920×1080, 24 fps**.
Ada (9 yaşında mucit), robot arkadaşı BİP ve BİP'in antenindeki ışığı takip eden minik bir
bulutun komik macerası.

> **Final video:** [`kids-animation-pilot/final_episode.mp4`](final_episode.mp4)
>
> | | |
> |---|---|
> | Görüntü | H.264 High, yuv420p, BT.709 |
> | Ses | AAC 192 kbps, 48 kHz stereo |
> | Altyazı | gömülü Türkçe iz (mov_text) |
> | Süre | **60.000 sn** (1440 kare) |
>
> Ayrı altyazı dosyası: [`final_episode.tr.srt`](final_episode.tr.srt)

![Ön izleme paftası](previews/contact_sheet.jpg)

## İçerik

| Çıktı | Konum |
|---|---|
| Nihai video | `final_episode.mp4` |
| Türkçe altyazı | `final_episode.tr.srt`, `subtitles/bulutun_pesinde.tr.srt` |
| Karakter tasarımları (model paftaları) | `characters/model_sheet_{ada,bip,cloud}.png` |
| Karakter bileşenleri (katmanlı rig'ler) | `src/characters/` (`CharacterAda`, `CharacterBip`, `MiniCloud`, yüzler, anten, şemsiye) |
| Mekân tasarımı | `src/environment/` (`WorkshopEnvironment`, `WindowView`, `CloudMachine`, `Plant`) |
| Animasyon sistemi | `src/animation/` (`WalkAnimation`, `TalkingAnimation`, `FacialExpressions`, keyframes, easing, yay fiziği) |
| Kamera | `src/camera/CameraController.tsx` + `CAMERA` anahtarları (`src/timeline/performance.ts`) |
| Efektler | `src/effects/` (`rainSim` + `RainEffect`, parıltı, yaprak, şok çizgileri) |
| Merkezi zaman çizelgesi | `src/timeline/episode.ts` |
| Storyboard | `storyboard/storyboard.md` + `storyboard/sahne_1..8.jpg` |
| Render ön izlemeleri | `previews/contact_sheet.jpg`, `previews/frames/*.jpg` (30 anahtar kare) |
| Diyalog sesleri | `public/audio/dialogue/*.wav` (işlenmiş), `assets/audio/dialogue_raw/` (ham TTS) |
| Ses efektleri | `public/audio/sfx/*.wav` (43 özgün, sentezlenmiş efekt) |
| Müzik ve miks | `public/audio/mix/episode_mix.wav`, stem'ler: `assets/audio/stems/{dialogue,sfx,music}.flac` |
| Kalite kontrol raporları | `qc/`, `assets/audio/*.txt / *.json` |
| Dokümantasyon | `character_bible.md`, `production_pipeline.md` |

## Hızlı başlangıç

```bash
cd kids-animation-pilot
npm install
pip install edge-tts faster-whisper numpy scipy pillow
npm run studio        # Remotion Studio'da kare kare izle
npm run build         # ses → altyazı → render → finalize → ön izleme/storyboard
```

Tüm adımlar ve yeni bölüm yapımı için: **[production_pipeline.md](production_pipeline.md)**.
Karakter standartları için: **[character_bible.md](character_bible.md)**.

## Hikâye (8 sahne)

| # | Zaman | Sahne | Kamera |
|---|---|---|---|
| 1 | 0:00–0:06 | Evde yağmur! BİP'in üstüne minik bulut yağıyor, panikle zıplıyor | BİP yakın plan → geri açılış |
| 2 | 0:06–0:14 | Ada bulut makinesinin düğmesine basıyor; bulut gitmiyor | Orta plan → itme → iki kişilik |
| 3 | 0:14–0:23 | Kovalamaca, ters dönen şemsiye, "Antenin parlıyor!" | Genel → antene zoom |
| 4 | 0:23–0:31 | Susuz çiçek; Ada'nın aklına fikir geliyor | Çiçeğe pan → Ada yakın |
| 5 | 0:31–0:40 | "Tamam bulut, peşimden gel!" Yağmur saksıya | Takip pan → damlaları takip |
| 6 | 0:40–0:48 | Çiçek canlanıp açıyor, sonra hapşırıyor! | Çiçek → genel |
| 7 | 0:48–0:55 | Zafer dansı; BİP anteni Ada'nın saçına takıyor | Orta iki kişilik |
| 8 | 0:55–1:00 | Bulut artık Ada'nın üstünde: "Sıra sende!" | Orta → hafif uzaklaşma |

## Teknik yaklaşım (özet)

- **Görüntü:** Remotion (React + SVG). Deponun mevcut Remotion skill altyapısıyla uyumludur. Tek bir SVG dünya sahnesi, kamera dönüşümü ve 5 katmanlı parallax kullanılır.
- **Karakterler:** katmanlı, yeniden kullanılabilir rig'ler: kafa, gövde, kollar, bacaklar, gözler, kaşlar, ağız ve aksesuarlar. Bileşenler sadece bir durum nesnesi çizer; bütün zamanlama merkezi çizelgededir.
- **Animasyon ilkeleri:**
  - ease-in/out, anticipation (zıplamadan önce çömelme), squash & stretch;
  - yay fiziğiyle ikincil hareket ve follow-through (Ada'nın topuzları, BİP'in anteni);
  - mesafeye bağlı yürüyüş döngüsü (ayak kaymaz);
  - doğal göz kırpma, vizem tabanlı ağız hareketi, ifadeye göre kaş/göz kapağı;
  - kamera pan/zoom/sarsıntı ve komedi duraklamaları.
- **Seslendirme:** edge-tts (ücretsiz Microsoft nöral sesleri, Türkçe: Emel ve Ahmet). Karakter tınısı formant korumalı perde kaydırmayla verilir. BİP'e hafif robot efekti eklenir.
- **Dudak senkronu:** Rhubarb Lip Sync (yerel, MIT).
- **Ses efektleri ve müzik:** tamamen prosedürel, özgün sentez. Animasyonla aynı kare numaralarından tetiklenir; damla sesleri bile yağmur simülasyonundaki gerçek çarpışmalardan gelir.
- **Miks:** diyalog sırasında otomatik müzik/ambiyans kısma ve konuşma bandı oyma, limiter, −16 LUFS.

## Kalite kontrol sonuçları

Otomatik teknik kontrol (`qc/final_episode_qc.txt`, `npm run finalize`):

| Kontrol | Sonuç |
|---|---|
| Süre | 60.000 sn, 1440 kare ✔ |
| Format | 1920×1080, 24/1 fps, H.264 High yuv420p BT.709 ✔ |
| Ses | AAC 48 kHz stereo, 60.000 sn ✔ |
| Ses/görüntü senkronu | MP4 sesi ile kareye bağlı miks arasında **0.0 ms** kayma (korelasyon 0.999) ✔ |
| Yükseklik | −16.1 LUFS, true peak −1.7 dBFS ✔ |
| Altyazı | 12 replik; gömülü iz + ayrı .srt ✔ |

Konuşma anlaşılırlığı (yerel Whisper `small`, Türkçe; `assets/audio/mix_intelligibility.txt`):
- **Final miks** (müzik + efektlerle): ortalama kelime benzerliği **0.84**.
- **Diyalog stem'i tek başına:** **0.88**.
- 12 replikten 8'i birebir tanındı.
- Sapmalar TTS telaffuzundan gelir: “Evimizin”→“elimizin”, “kuruyacağım”→“koruyacağım”, “BİP”→“Bir”. Hapşırık konuşma değildir.

Görsel kontrol:
- Yaklaşık 70 kare yarım çözünürlükte gözle incelendi ve sorunlar düzeltildi. Düzeltilenler:
  - kaşların kızgın görünmesi;
  - açılış çerçevesi;
  - yağmurun kulak cıvatalarının yanından geçmesi;
  - çiçeğin açılırken BİP ve bulutun arkasında kalması;
  - bulutun Ada'nın yüzünü kapatması;
  - teleskop kolun Ada'nın yüzünden geçmesi;
  - finalde bulutun kadrajdan taşması.
- Final render'dan 30 anahtar kare ve storyboard paftaları üretildi.

## Durum raporu

### Tam çalışan
- Uçtan uca otomatik hat: TTS → lip-sync → ses tasarımı ve miks → render → finalize → QC → ön izleme ve storyboard.
- 8 sahnelik, senaryoya sadık, sesli ve altyazılı **60 sn final video**.
- Yeniden kullanılabilir karakter, mekân, efekt ve kamera bileşenleri; merkezi zaman çizelgesi.
- Kare hassasiyetinde senkron: ağız, adım, damla, makine ve diğer tüm olay sesleri aynı `EV` karelerinden üretilir.

### Geliştirilmesi gerekenler (dürüst değerlendirme)
1. **Sesler:** edge-tts nöral sesleri doğal ama oyuncu performansı değil.
   - Ada'nın tınısı yetişkin bir kadın sesinden perde kaydırılarak elde edildi; 9 yaşında bir çocuktan çok "genç" duyulur.
   - Ticari yayın için gerçek seslendirme sanatçıları veya lisansı net bir TTS önerilir. edge-tts'in ticari kullanım koşulları Microsoft'a bağlıdır.
   - Depodaki ev sesi (ElevenLabs) ücretli olduğu için onayınız olmadan kullanılmadı.
2. **Dudak senkronu:** Rhubarb'ın tanıyıcısı İngilizce için eğitilmiştir. Türkçe'de ağız açıklığı ve ritim doğru, ancak fonem bazında kesin değil.
3. **Animasyon:** kod tabanlı poz-poz (rig) animasyonudur, kare kare çizim değildir.
   - Karakterler 3/4 önden çizilir ve yön değiştirince aynalanır; gerçek profil veya arka görünüm yok.
   - El pozları basit.
4. **Müzik ve efektler:** özgün ve senkron, ancak sentezlendiği için gerçek enstrüman ve foley kaydı kadar zengin değil.
   - **Sesi kulakla dinleme imkânım olmadı.** Değerlendirme ölçümlerle yapıldı: seviye, LUFS, true peak, Whisper anlaşılırlığı, çapraz korelasyon.
   - Bir insan kulağıyla dinlenip ince ayar yapılması önerilir.
5. **Görsel QC örneklemelidir:** 1440 karenin hepsi tek tek incelenmedi ve video gerçek zamanlı oynatılarak izlenmedi. Hareket akışının bir kez baştan sona izlenmesi önerilir.
6. **Storyboard:** üretimden önce çizilmedi. Final animasyonun anahtar karelerinden üretilmiş bir "animatik storyboard"dur.

## Lisans notları
- Kod, karakterler, mekân, müzik ve efektler bu proje için özgün olarak üretildi; başka bir yapımdan alıntı yoktur.
- Yazı tipi: Baloo 2, SIL OFL 1.1 (`public/fonts/OFL.txt`).
- Araçlar: Rhubarb Lip Sync ve faster-whisper (MIT), Remotion (Remotion lisansı: bireyler ve küçük ekipler için ücretsiz).
