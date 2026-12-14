#!/usr/bin/env python3
"""
Render ön izlemeleri ve storyboard paftaları üretir (final_episode.mp4'ten).

  previews/frames/fNNNN.jpg       anahtar kareler, tam çözünürlük
  previews/contact_sheet.jpg      tüm anahtar karelerin zaman kodlu paftası
  storyboard/sahne_N.jpg          sahne başına storyboard paftası (kare + aksiyon + diyalog + kamera)
  storyboard/storyboard.md        çekim listesi (metin)

Not: Bu storyboard, üretim sırasında kullanılan zaman çizelgesindeki anahtar anlardan,
final render'dan alınan karelerle oluşturulur (yani "animatik storyboard").
"""
import json
import subprocess
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
VIDEO = ROOT / "final_episode.mp4"
PREV = ROOT / "previews"
FR_DIR = PREV / "frames"
SB = ROOT / "storyboard"
for d in (PREV, FR_DIR, SB):
    d.mkdir(parents=True, exist_ok=True)

FONT = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
FONT_B = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
FPS = 24

SCENES = [
    (1, 0, 144, "Evde yağmur!", "Yakın plan (BİP) → yavaş geri açılış"),
    (2, 144, 336, "Bulut makinesi", "Ada + makine orta plan → itme → iki kişilik plana açılış"),
    (3, 336, 552, "Kovalamaca", "Genel plan, takip pan → antene yakın plan zoom"),
    (4, 552, 744, "Susuz çiçek", "Anten yakın → BİP orta → çiçeğe pan → Ada yakın (kesme)"),
    (5, 744, 960, "Peşimden gel!", "Orta genel, BİP'i takip pan → damlaları takip eden tilt"),
    (6, 960, 1152, "Çiçek açıyor", "Çiçek yakın → kesme: genel iki kişilik"),
    (7, 1152, 1320, "Zafer dansı ve anten", "Orta iki kişilik, hafif itme"),
    (8, 1320, 1440, "Sıra sende!", "Orta plan → final için hafif uzaklaşma"),
]

# (kare, sahne, aksiyon, diyalog)
PANELS = [
    (6, 1, "Açılış doğrudan BİP'in şaşkın yüzünde: minik bulut kafasına yağıyor.", ""),
    (24, 1, "BİP panikle zıplar (çömelme → esneme → havada).", ""),
    (70, 1, "Kamera geri açılırken BİP bağırır.", "BİP: “Ada! Evimizin içinde yağmur yağıyor!”"),
    (176, 2, "Ada, ışıkları yanıp sönen BULUT MAKİNESİ'ni inceler.", "ADA: “Ben sadece minicik bir bulut yapacaktım!”"),
    (236, 2, "Düğmeye basar: makine titrer, dişliler döner, buhar çıkar.", ""),
    (304, 2, "Bulut kaybolmaz. Ada mahcup, BİP'e döner.", ""),
    (352, 3, "BİP sağa yürür, bulut peşinden süzülür.", ""),
    (392, 3, "BİP sola koşar — bulut yine arkasında.", ""),
    (444, 3, "Şemsiye açılır, bulut üfler: şemsiye ters döner!", ""),
    (470, 3, "BİP pes eder.", "BİP: “Peki niye hep beni takip ediyor?”"),
    (540, 3, "Kamera antenin sarı ışığına yakınlaşır.", "ADA: “Antenin parlıyor! Seni seçmiş!”"),
    (620, 4, "BİP etrafına bakar; kamera köşedeki susuz çiçeğe kayar.", "BİP: “Şu zavallı çiçeğe baksana...”"),
    (690, 4, "Ada'nın yüzünde fikir parlar.", "ADA: “Bir dakika! Aklıma bir şey geldi!”"),
    (760, 5, "Ada çiçeği gösterir.", ""),
    (790, 5, "BİP buluta seslenir.", "BİP: “Tamam bulut, peşimden gel!”"),
    (850, 5, "BİP parmak uçlarında çiçeğe yaklaşır, bulut takipte.", ""),
    (940, 5, "BİP saksıya eğilir: yağmur doğrudan toprağa düşer.", ""),
    (996, 6, "Çiçek yavaşça doğrulur, yapraklar yeşerir.", ""),
    (1030, 6, "Rengârenk çiçek açar, ışık parçacıkları saçılır.", ""),
    (1060, 6, "Ada sevinçle zıplar.", "ADA: “İşe yaradı!”"),
    (1118, 6, "Çiçek hapşırır! Yapraklar uçuşur, BİP geriye sıçrar.", "ÇİÇEK: “Hapşuu!”"),
    (1180, 7, "Zafer dansı: BİP dans eder, Ada alkışlar.", ""),
    (1216, 7, "BİP rahatlar.", "BİP: “Sonunda kuruyacağım!”"),
    (1262, 7, "BİP antenini çıkarır, sinsice gülümser.", ""),
    (1286, 7, "Teleskop kolla klipsi Ada'nın topuzuna takar.", ""),
    (1312, 7, "Bulut yavaşça yön değiştirir.", ""),
    (1340, 8, "Bulut artık Ada'nın üstünde. Ada şaşkınlıkla yukarı bakar.", ""),
    (1364, 8, "Yağmur Ada'ya yağar.", "ADA: “BİP! Bu hiç adil değil!”"),
    (1400, 8, "BİP keyifle başparmak kaldırır.", "BİP: “Sıra sende!”"),
    (1436, 8, "Kamera uzaklaşır, neşeli final vurgusu ve bölüm künyesi.", ""),
]


def tc(f):
    s = f / FPS
    return f"{int(s // 60):02d}:{s % 60:05.2f}"


def extract():
    frames = sorted({p[0] for p in PANELS})
    expr = "+".join(f"eq(n\\,{f})" for f in frames)
    tmp = FR_DIR / "_x%03d.jpg"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(VIDEO), "-vf", f"select='{expr}'", "-vsync", "0", "-q:v", "3", str(tmp)], check=True)
    for i, f in enumerate(frames, 1):
        (FR_DIR / f"_x{i:03d}.jpg").replace(FR_DIR / f"f{f:04d}.jpg")
    return frames


def wrap(draw, text, font, width):
    words, lines, cur = text.split(), [], ""
    for w in words:
        t = (cur + " " + w).strip()
        if draw.textlength(t, font=font) <= width:
            cur = t
        else:
            lines.append(cur)
            cur = w
    if cur:
        lines.append(cur)
    return lines


def contact_sheet(frames):
    cols, tw, th = 5, 384, 216
    rows = (len(frames) + cols - 1) // cols
    sheet = Image.new("RGB", (cols * tw + (cols + 1) * 8, rows * (th + 30) + (rows + 1) * 8 + 60), (34, 30, 40))
    d = ImageDraw.Draw(sheet)
    d.text((12, 14), "Tuhaf İşler Atölyesi — Bulutun Peşinde!  |  render ön izleme paftası", font=ImageFont.truetype(FONT_B, 26), fill=(255, 236, 200))
    f_small = ImageFont.truetype(FONT, 17)
    for i, f in enumerate(frames):
        r, c = divmod(i, cols)
        x, y = 8 + c * (tw + 8), 60 + 8 + r * (th + 38)
        im = Image.open(FR_DIR / f"f{f:04d}.jpg").resize((tw, th), Image.LANCZOS)
        sheet.paste(im, (x, y))
        sc = next(s for s in SCENES if s[1] <= f < s[2])[0]
        d.text((x + 2, y + th + 6), f"S{sc}  ·  {tc(f)}  ·  kare {f}", font=f_small, fill=(230, 230, 235))
    sheet.save(PREV / "contact_sheet.jpg", quality=90)


def storyboard_sheets():
    f_title = ImageFont.truetype(FONT_B, 34)
    f_sub = ImageFont.truetype(FONT, 22)
    f_txt = ImageFont.truetype(FONT, 21)
    f_dlg = ImageFont.truetype(FONT_B, 21)
    f_tc = ImageFont.truetype(FONT_B, 19)
    md = ["# Storyboard — Bulutun Peşinde!", "",
          "Bu storyboard, merkezi zaman çizelgesindeki (`src/timeline/episode.ts`) anahtar anlardan, final render'dan alınan karelerle "
          "oluşturulmuş bir **animatik storyboard**'dur. Paftalar: `storyboard/sahne_N.jpg`.", ""]
    for sc, a, b, title, shot in SCENES:
        panels = [p for p in PANELS if p[1] == sc]
        n = len(panels)
        pw, ph = 640, 360
        W = n * pw + (n + 1) * 24
        H = 120 + ph + 190
        img = Image.new("RGB", (W, H), (250, 246, 238))
        d = ImageDraw.Draw(img)
        d.rectangle([0, 0, W, 96], fill=(64, 52, 80))
        d.text((24, 14), f"SAHNE {sc} — {title}", font=f_title, fill=(255, 226, 150))
        d.text((24, 58), f"{tc(a)} – {tc(b)}   ·   Kamera: {shot}", font=f_sub, fill=(235, 230, 245))
        md += [f"## Sahne {sc} — {title} ({tc(a)}–{tc(b)})", "", f"**Kamera:** {shot}", "", f"![Sahne {sc}](sahne_{sc}.jpg)", "",
               "| Kare | Zaman | Aksiyon | Diyalog |", "|---|---|---|---|"]
        for i, (f, _, act, dlg) in enumerate(panels):
            x, y = 24 + i * (pw + 24), 120
            im = Image.open(FR_DIR / f"f{f:04d}.jpg").resize((pw, ph), Image.LANCZOS)
            img.paste(im, (x, y))
            d.rectangle([x - 1, y - 1, x + pw, y + ph], outline=(40, 34, 50), width=2)
            d.rounded_rectangle([x + 8, y + 8, x + 190, y + 38], 8, fill=(40, 34, 50))
            d.text((x + 16, y + 11), f"{tc(f)} · #{f}", font=f_tc, fill=(255, 255, 255))
            ty = y + ph + 12
            for line in wrap(d, act, f_txt, pw)[:3]:
                d.text((x, ty), line, font=f_txt, fill=(40, 34, 50))
                ty += 27
            for line in wrap(d, dlg, f_dlg, pw)[:2]:
                d.text((x, ty + 4), line, font=f_dlg, fill=(196, 70, 60))
                ty += 27
            md.append(f"| {f} | {tc(f)} | {act} | {dlg or '—'} |")
        img.save(SB / f"sahne_{sc}.jpg", quality=90)
        md.append("")
    (SB / "storyboard.md").write_text("\n".join(md) + "\n")


if __name__ == "__main__":
    fr = extract()
    contact_sheet(fr)
    storyboard_sheets()
    print(f"{len(fr)} anahtar kare → previews/, 8 storyboard paftası → storyboard/")
