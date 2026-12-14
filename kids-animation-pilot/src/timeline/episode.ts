// ─────────────────────────────────────────────────────────────────────────────
// MERKEZÎ ZAMAN ÇİZELGESİ — Tuhaf İşler Atölyesi / Bölüm 1 "Bulutun Peşinde!"
// Tüm sahne sınırları, replik başlangıçları ve önemli olay kareleri burada.
// Görüntü (Remotion), ses miksajı (scripts/build-audio.ts) ve altyazı
// (scripts/export-srt.ts) aynı dosyayı okur: tek doğruluk kaynağı.
// ─────────────────────────────────────────────────────────────────────────────
import dialogueMeta from "../generated/dialogue.json";

export const FPS = 24;
export const DURATION_S = 60;
export const TOTAL_FRAMES = FPS * DURATION_S; // 1440
export const WIDTH = 1920;
export const HEIGHT = 1080;

export const sec = (s: number) => Math.round(s * FPS);

export type SceneDef = { id: number; from: number; to: number; title: string; shot: string };
export const SCENES: SceneDef[] = [
  { id: 1, from: 0, to: 144, title: "Evde yağmur!", shot: "BİP yakın plan → geri açılış" },
  { id: 2, from: 144, to: 336, title: "Bulut makinesi", shot: "Ada + makine orta plan → iki kişilik" },
  { id: 3, from: 336, to: 552, title: "Kovalamaca", shot: "Genel plan → antene zoom" },
  { id: 4, from: 552, to: 744, title: "Susuz çiçek", shot: "Anten → BİP → çiçeğe pan → Ada yakın" },
  { id: 5, from: 744, to: 960, title: "Peşimden gel!", shot: "Orta genel, takip pan → damlaları takip" },
  { id: 6, from: 960, to: 1152, title: "Çiçek açıyor", shot: "Çiçek → genel iki kişilik" },
  { id: 7, from: 1152, to: 1320, title: "Zafer dansı ve anten", shot: "Orta iki kişilik" },
  { id: 8, from: 1320, to: 1440, title: "Sıra sende!", shot: "Orta → hafif uzaklaşma" },
];

export type Speaker = "ADA" | "BIP" | "FLOWER";
export type DialogueLine = {
  id: string;
  speaker: Speaker;
  text: string;
  file: string;
  duration: number;
  words: { start: number; end: number; text: string }[];
};
const META = (dialogueMeta as { lines: DialogueLine[] }).lines;
export const lineMeta = (id: string) => {
  const l = META.find((m) => m.id === id);
  if (!l) throw new Error(`replik yok: ${id}`);
  return l;
};

// Replik başlangıç kareleri (süreler TTS çıktısından gelir)
export const DIALOGUE_START: Record<string, number> = {
  bip_01: 44, // "Ada! Evimizin içinde yağmur yağıyor!"
  ada_01: 156, // "Ben sadece minicik bir bulut yapacaktım!"
  bip_02: 456, // "Peki niye hep beni takip ediyor?"
  ada_02: 506, // "Antenin parlıyor! Seni seçmiş!"
  bip_03: 612, // "Şu zavallı çiçeğe baksana..."
  ada_03: 676, // "Bir dakika! Aklıma bir şey geldi!"
  bip_04: 772, // "Tamam bulut, peşimden gel!"
  ada_04: 1042, // "İşe yaradı!"
  flower_sneeze: 1078, // "Ha... haa... hapşuu!"  (patlama +36 kare)
  bip_05: 1202, // "Sonunda kuruyacağım!"
  ada_05: 1346, // "BİP! Bu hiç adil değil!"
  bip_06: 1392, // "Sıra sende!"
};

export type Cue = DialogueLine & { start: number; end: number; startS: number; endS: number };
export const DIALOGUE: Cue[] = Object.entries(DIALOGUE_START)
  .map(([id, start]) => {
    const m = lineMeta(id);
    const end = start + Math.ceil(m.duration * FPS);
    return { ...m, start, end, startS: start / FPS, endS: end / FPS };
  })
  .sort((a, b) => a.start - b.start);

/** Önemli olaylar: animasyon ve ses efektleri aynı kareleri kullanır */
export const EV = {
  // S1
  bipFirstDrop: 4,
  bipCrouch: 10,
  bipJump: 17,
  bipLand: 35,
  // S2
  cutToAda: 144,
  adaPress: 228,
  machineEnd: 266,
  adaTurnToBip: 292,
  // S3
  bipWalkRight: [338, 364] as const,
  bipRunLeft: [378, 402] as const,
  umbrellaPop: 408,
  umbrellaOpen: 415,
  cloudPuff: [424, 436] as const,
  umbrellaFlip: 440,
  antennaZoom: [522, 548] as const,
  // S4
  bipSpotsFlower: 600,
  panToFlower: [604, 640] as const,
  cutToAdaIdea: 654,
  adaIdea: 672,
  // S5
  adaPoint: 746,
  bipTiptoe: [818, 880] as const,
  bipLean: [882, 900] as const,
  // S6
  flowerRise: [966, 1010] as const,
  flowerBloom: [1012, 1036] as const,
  cutToWide: 1036,
  adaRun: [1066, 1098] as const,
  sneeze: 1114,
  // S7
  dance: [1152, 1200] as const,
  antennaOff: 1244,
  highFive: 1280,
  clip: 1285,
  cloudTurn: [1290, 1322] as const,
  // S8
  adaLooksUp: 1332,
  rainOnAda: 1338,
  titleIn: 1412,
  finalSting: 1426,
};
