# Karakter Kitabı — Tuhaf İşler Atölyesi

Bu belge serinin karakter tasarım standardıdır. Tüm karakterler **kodla çizilmiş, katmanlı
2D rig'lerdir** (React + SVG). Her bölümde aynı bileşenler, aynı ölçüler
(`src/characters/geometry.ts`) ve aynı renk kaynağı (`src/theme/palette.ts`) kullanılır.
Bileşenler satır içi renk yazmaz, bu yüzden bir renk değişikliği her sahneye aynı anda yansır.

Model paftaları (bölümdeki gerçek pozlardan, aynı rig'le çizilir):

| Karakter | Pafta | Üretim komutu |
|---|---|---|
| Ada | `characters/model_sheet_ada.png` | `npx remotion still src/index.ts ModelSheetAda characters/model_sheet_ada.png` |
| BİP | `characters/model_sheet_bip.png` | `… ModelSheetBip characters/model_sheet_bip.png` |
| Mini Bulut + Çiçek | `characters/model_sheet_cloud.png` | `… ModelSheetCloud characters/model_sheet_cloud.png` |

---

## Genel çizim kuralları

- **Kontur:** sıcak koyu mor-kahve `#3B2730`, kalınlık `LINE_W = 4.5` (dünya biriminde). Tüm karakterlerde aynı.
- **Işık yönü:** anahtar ışık **sol üstten** (pencere ve güneş). Gölgeler her zaman karakterin sağ-alt
  tarafına düşer; kod bunu `sh = facing` ile yönetir, yani karakter döndüğünde gölge tarafı doğru kalır.
- **Gölgelendirme:** düz renk alanı + tek ton koyu "cel" gölge + yumuşak parlama. Kâğıt dokusu ve
  sıcak renk düzeltmesi tüm kareye en son eklenir.
- **Temas gölgesi:** her karakterin altında zıplamayla küçülen yumuşak elips (`ContactShadow`).
- **Oranlar:** Ada ~500 birim (BİP'in ~2 katı), BİP ~270 birim, bulut ~200×105 birim.

---

## ADA

| | |
|---|---|
| **Yaş / kişilik** | 9 yaşında; meraklı, yaratıcı, enerjik, zeki ve biraz sabırsız. Sürekli yeni icatlar dener. |
| **Saç** | Koyu kahverengi (`#4A2A1E`, gölge `#2F170F`, parlama `#7B4A33`); iki küçük topuz, mercan tokalı; kâkül |
| **Yüz** | Büyük, kahverengi irisli ifadeli gözler; burnun iki yanında çiller (`#C27758`); pembe yanaklar |
| **Kıyafet** | Mercan tişört (`#FF7F66`), turkuaz tulum (`#2EC4B6`) — askılı, sarı düğmeli, cebinde kalem |
| **Ayakkabı** | Kırmızı spor ayakkabı (`#E63946`), krem taban ve bağcıklar |
| **Ses** | Doğal, enerjik, genç kız: edge-tts `tr-TR-EmelNeural`, perde +18 Hz, hız +6 %, formant korumalı 1.10× tını |
| **Bölümdeki işareti** | Bölüm sonunda BİP'in anten klipsi saçında (topuzunda) kalır. |

### Rig katmanları (`src/characters/ada/`)
`CharacterAda.tsx` çizim sırası (arkadan öne):
1. arka kol (kol + kol ağzı + el)
2. bacaklar (ileri kinematik, kalça/diz; ayakkabılar)
3. gövde: tişört, tulum önlüğü, askılar, düğmeler, cep, kalem
4. ön kol
5. kafa grubu (boyun pivotu):
   - arka saç, topuzlar (yay fiziğiyle sallanır), kulaklar
   - yüz (`AdaFace.tsx`): gözler, kapaklar, kirpikler, kaşlar, ağız, çiller, allık, burun
   - perçemler
   - ıslaklık damlaları
   - anten klipsi (`hasAntenna`)

### İfadeler (`src/animation/FacialExpressions.ts → ADA_FACES`)
`neutral, happy, joy, surprised, worried, sheepish, curious, thinking, idea, excited, annoyed, shocked, dreamy`.
Her ifade şu parametrelerden oluşur:
- kaşlar: `browY`, `browAng`, `browAsym`
- göz kapakları: `lidTop`, `lidBot`
- gözler: `eyeScale`, `pupil`
- ağız ve yüz: `smile`, `mouthOpen`, `blush`, `pout`

İfadeler arasında yumuşak geçiş yapılır (`faceTrack`).

### Hareket yetenekleri
- **Yürüme ve koşma:** `WalkAnimation.ts`. Adım fazı kat edilen mesafeden hesaplanır, ayak kaymaz.
- **Baş çevirme / bakış:** `head.turn`, `lookX/lookY`.
- **Göz kırpma:** `makeBlinker` (rastgele ama tekrarlanabilir) + zorunlu dramatik kırpmalar.
- **Konuşma:** Rhubarb vizemleri (A–H, X) + ses zarfı (`TalkingAnimation.ts`).
- **El kodları:** 0 rahat, 1 yumruk, 2 işaret, 3 açık avuç, 4 başparmak, 5 tutuş.
- **İkincil hareket:** topuzlar, baş hareketine yay tepkisiyle gecikmeli sallanır.

### Yapılmaması gerekenler
- Saç rengi siyaha veya açık kahveye kaymaz; topuzlar her zaman iki tanedir.
- Tulum her zaman turkuaz, tişört mercandır (kırmızı değil).
- Çiller her bölümde aynı yerde: iki yanakta üçer tane.

---

## BİP

| | |
|---|---|
| **Boy / kişilik** | ~50 cm robot; komik, biraz panikleyen ama sadık bir arkadaş |
| **Gövde** | Krem (`#F5EBDA`), yumuşak köşeli; göğsünde kalp şeklinde turuncu ışık |
| **Yüz paneli** | Koyu mavi ekran (`#1C3A6E`), açık mavi çerçeve; iki büyük dijital LED göz (`#9AF4FF`) |
| **Uzuvlar** | Kısa krom-gri kollar/bacaklar (`#8E9AAF`); kollar **teleskopik** uzayabilir |
| **Anten** | Başın üstünde sarı ışıklı ampul (`#FFD447`), klipsli ve **çıkarılabilir** |
| **Ses** | Sevimli, hafif elektronik ama anlaşılır: edge-tts `tr-TR-AhmetNeural`, perde +30 Hz, formant korumalı 1.20× tını, %15 halka modülasyonu (55 Hz) + 2.6 ms tarak filtresi (%22). Whisper ile anlaşılırlık doğrulandı. |

### Rig katmanları (`src/characters/bip/`)
- `CharacterBip.tsx`: arka kol, bacaklar ve ayaklar, gövde (göğüs ışığı), ön kol, boyun, kafa (kulak cıvataları, yüz paneli, anten yuvası), ter damlaları, ıslaklık, şemsiye.
- `BipFace.tsx`: LED gözler. Seçenekler: göz kapağı maskesi, yay şeklinde mutlu göz, halka "şaşkın" göz, kurnaz yarım göz, kırpma. Ağız: konuşma ovali, açık oval veya eğri. Allık.
- `Antenna.tsx`: klips, çubuk, parlayan ampul (`glow`).
- `Umbrella.tsx`: kapalı, açık, ters dönmüş ve fırlatılmış durumlar.

### İfadeler (`BIP_FACES`)
`neutral, happy, joy, surprised, panic, worried, deadpan, determined, sly, sad, curious`.
Parametreler:
- gözler: `eyeH`, `eyeW`, `arc`, `lid`, `lidAng`, `ring`, `pupilDot`, `sly`
- ağız: `mouthCurve`, `mouthW`, `mouthOpen`
- diğer: `sweat`, `blush`, `jitter` (panik titremesi)

### Hareket yetenekleri
- **Yürüme ve koşma:** yürüme (`scurry`, minik hızlı adımlar), koşma (`run`) ve parmak ucu (`tiptoe`) yürüyüşleri.
- **Zıplama:** çömelme (anticipation), esneme, havada, iniş ezilmesi (squash & stretch).
- **Kollar:** kol kaldırma, panikle çırpınma, el sallama, el ovuşturma, dans, başparmak.
- **Anten:** kafadan çıkar, elde tutulur, teleskop kolla Ada'nın topuzuna takılır.
- **İkincil hareket:** anten, gövde hareketine yay tepkisiyle sallanır.

### Yapılmaması gerekenler
- Yüz paneli her zaman mavidir, gözler her zaman LED'dir (çizgi film gözü değil).
- Anten ampulü sarıdır, bulutun "seçtiği" ışık budur; başka renge boyanmaz.

---

## MİNİ BULUT

| | |
|---|---|
| **Görünüm** | Yuvarlak, yumuşak kenarlı, açık mor-beyaz (`#F7F3FF`, gölge `#D6C8F4`, kontur `#6A5694`) |
| **Yüz** | Sevimli küçük gözler (yay / açık / kurnaz), pembe yanaklar, şişen yanaklar ve üfleyen ağız |
| **Davranış** | Konuşmaz. Havada süzülür ve hafifçe sallanır. **BİP'in antenindeki sarı ışığı takip eder**. Yağmur damlaları oluşturur. |
| **Fizik** | Hedefi yay benzeri bir takipçiyle izler (`makeFollower`). Hıza göre esner ve eğilir. |

Takip kuralı (`performance.ts → cloudFollow`):
- **Anten BİP'in başındayken:** bulut antenin işaret ettiği yönde, ışığın ~100–125 birim ötesinde durur. BİP saksıya eğildiğinde bulut da saksının üstüne gelir.
- **Anten eldeyken:** bulut yavaşlar ve kararsızlaşır.
- **Anten Ada'nın topuzundayken:** bulut yavaşça Ada'nın başının üstüne döner.

Yağmur (`src/effects/rainSim.ts`) gerçek bir damla simülasyonudur. Damlalar şu yüzeylere çarpar:
- BİP'in metal kafası
- şemsiye
- Ada'nın saçı
- saksı toprağı
- masa
- zemin

Her çarpışma hem sıçrama çizimini hem de o yüzeye özgü ses efektini tetikler.

---

## ÇİÇEK (yardımcı karakter, sessiz)

- Köşedeki terrakota saksıda (`#D9774B`).
- **Susuz hâl:** yapraklar sarı-yeşil (`#A9A253`), sap sarkık, tomurcuk kapalı.
- **Canlı hâl:** sap doğrulur, yapraklar yeşerir. Sekiz renkli taç yaprağıyla açar, ortasında gülümseyen bir yüz belirir.
- **Komik anı:** nefes alır, ardından hapşırır ("Ha... haa... hapşuu!"). Taç yapraklar etrafa saçılır.
- **Ses:** `tr-TR-EmelNeural`, yüksek perde (+60 Hz, 1.35× tını).

---

## Mekân: Ada'nın çatı katı icat atölyesi (`src/environment/`)

- **Pencere:** büyük yuvarlak pencere (`WindowView.tsx`). İçinden renkli fantastik bir mahalle görünür:
  - eğri kule ve rüzgâr gülü
  - sıcak hava balonu
  - kuşlar
  - kendi içinde parallax'lı katmanlar
- **Çalışma masası:** ahşap; üzerinde lamba, kalemlik ve plan rulosu. Masada **BULUT MAKİNESİ** durur (`CloudMachine.tsx`): depo, dişli, cam kubbe, pirinç huni, zil, yanıp sönen 4 ışık, ibreli gösterge ve kırmızı düğme.
- **Raflar:** saat, roket, kitaplar, kavanoz, mini robot, küre, ördek, "VİDA"/"YAY" kutuları, mıknatıs, kar küresi.
- **Pano:** "PLAN B?" eskizleri, BİP çizimi, aletler.
- **Köşedeki susuz çiçek** ve halı.
- **Ön plan:** bayrak/ampul süsü, sandık, kablo makarası. Ön plan 1.28× parallax ile kayar.
- **Işık:** sol üstten sıcak güneş huzmesi (toz zerrecikleriyle), pastel palet, kâğıt dokusu.
