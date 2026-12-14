// Ağız senkronu: Rhubarb viseme'leri → ağız şekli parametreleri, + genlik zarfı.
import lipsync from "../generated/lipsync.json";
import { DIALOGUE, FPS, Speaker } from "../timeline/episode";
import { lerp, clamp } from "./easing";

export type MouthShape = { open: number; width: number; round: number; teeth: number; tongue: number; bite: number };

// Preston Blair tarzı ağız şekilleri (Rhubarb A–H, X)
export const VISEMES: Record<string, MouthShape> = {
  X: { open: 0.0, width: 0.55, round: 0, teeth: 0, tongue: 0, bite: 0 }, // dinlenme
  A: { open: 0.0, width: 0.5, round: 0, teeth: 0, tongue: 0, bite: 0 }, // M B P
  B: { open: 0.28, width: 0.78, round: 0, teeth: 1, tongue: 0, bite: 0 }, // K S T Ç İ
  C: { open: 0.55, width: 0.72, round: 0, teeth: 0.6, tongue: 0, bite: 0 }, // E Ä
  D: { open: 0.95, width: 0.8, round: 0, teeth: 0.4, tongue: 1, bite: 0 }, // A
  E: { open: 0.6, width: 0.48, round: 0.65, teeth: 0, tongue: 0, bite: 0 }, // O Ö
  F: { open: 0.32, width: 0.3, round: 1, teeth: 0, tongue: 0, bite: 0 }, // U Ü W
  G: { open: 0.16, width: 0.62, round: 0, teeth: 1, tongue: 0, bite: 1 }, // F V
  H: { open: 0.62, width: 0.62, round: 0, teeth: 0.5, tongue: 1, bite: 0 }, // L
};

type LS = Record<string, { duration: number; cues: [number, number, string][]; env: number[] }>;
const LIPSYNC = lipsync as unknown as LS;

const mixShape = (a: MouthShape, b: MouthShape, t: number): MouthShape => ({
  open: lerp(a.open, b.open, t),
  width: lerp(a.width, b.width, t),
  round: lerp(a.round, b.round, t),
  teeth: lerp(a.teeth, b.teeth, t),
  tongue: lerp(a.tongue, b.tongue, t),
  bite: lerp(a.bite, b.bite, t),
});

export type Speech = { speaking: boolean; shape: MouthShape; env: number; lineId: string | null; t: number };
const SILENT: Speech = { speaking: false, shape: VISEMES.X, env: 0, lineId: null, t: 0 };

/** Konuşmacının bu karedeki ağız durumu. Görüntü sese ~yarım kare önden gider (algısal senkron). */
export function speechAt(speaker: Speaker, frame: number): Speech {
  const cue = DIALOGUE.find((d) => d.speaker === speaker && frame >= d.start && frame < d.end + 2);
  if (!cue) return SILENT;
  const data = LIPSYNC[cue.id];
  const t = (frame - cue.start) / FPS + 0.5 / FPS;
  let shape = VISEMES.X;
  for (let i = 0; i < data.cues.length; i++) {
    const [s, e, v] = data.cues[i];
    if (t >= s && t < e) {
      const cur = VISEMES[v] ?? VISEMES.X;
      const prev = i > 0 ? VISEMES[data.cues[i - 1][2]] ?? VISEMES.X : VISEMES.X;
      const k = clamp((t - s) / 0.05);
      shape = mixShape(prev, cur, k);
      break;
    }
  }
  const fi = Math.floor(t * FPS);
  const env = data.env[Math.max(0, Math.min(data.env.length - 1, fi))] ?? 0;
  return { speaking: t < data.duration, shape, env, lineId: cue.id, t };
}
