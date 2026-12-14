// Yürüme / koşma / parmak ucu döngüsü. Faz, kat edilen yoldan türetilir → ayak kayması olmaz.
// Ayak temas anları (faz 0 ve 0.5) ses miksajında ayak sesi olarak kullanılır.
import { TOTAL_FRAMES } from "../timeline/episode";

export type Gait = "walk" | "run" | "tiptoe" | "scurry";
export type GaitParams = { step: number; lift: number; swing: number; knee: number; bob: number; arm: number; lean: number };

export const ADA_GAITS: Record<Gait, GaitParams> = {
  walk: { step: 95, lift: 14, swing: 24, knee: 30, bob: 6, arm: 22, lean: 3 },
  run: { step: 150, lift: 30, swing: 38, knee: 70, bob: 12, arm: 50, lean: 9 },
  tiptoe: { step: 55, lift: 18, swing: 16, knee: 40, bob: 8, arm: 10, lean: -2 },
  scurry: { step: 70, lift: 18, swing: 30, knee: 50, bob: 8, arm: 40, lean: 6 },
};
export const BIP_GAITS: Record<Gait, GaitParams> = {
  walk: { step: 40, lift: 10, swing: 26, knee: 0, bob: 5, arm: 30, lean: 4 },
  run: { step: 62, lift: 16, swing: 40, knee: 0, bob: 9, arm: 70, lean: 10 },
  tiptoe: { step: 26, lift: 12, swing: 22, knee: 0, bob: 7, arm: 12, lean: -3 },
  scurry: { step: 34, lift: 9, swing: 30, knee: 0, bob: 5, arm: 55, lean: 7 },
};

/** Bir x izinden kare kare kat edilen yolu (önbellekli) hesaplar */
export function makeDistance(xAt: (f: number) => number) {
  let cache: Float64Array | null = null;
  return (f: number) => {
    if (!cache) {
      cache = new Float64Array(TOTAL_FRAMES + 2);
      let prev = xAt(0);
      for (let i = 1; i < cache.length; i++) {
        const x = xAt(i);
        cache[i] = cache[i - 1] + Math.abs(x - prev);
        prev = x;
      }
    }
    const i = Math.max(0, Math.min(cache.length - 2, Math.floor(f)));
    const t = f - i;
    return cache[i] + (cache[i + 1] - cache[i]) * t;
  };
}

export type WalkPose = {
  moving: number; // 0..1
  phase: number; // döngü fazı (0..1)
  hipF: number; // ön bacak kalça açısı (derece, + ileri)
  hipB: number;
  kneeF: number;
  kneeB: number;
  liftF: number; // ayak kaldırma (px)
  liftB: number;
  bob: number; // gövde yukarı-aşağı (px, + yukarı)
  armSwing: number; // kol sallama (derece)
  lean: number;
};

/** speed: kare başına px; moving: speed eşik üstündeyse 1'e yumuşak geçer */
export function walkPose(distance: number, speed: number, g: GaitParams): WalkPose {
  const moving = Math.min(1, Math.max(0, (speed - 0.4) / 2.2));
  const phase = distance / (2 * g.step);
  const p = phase * Math.PI * 2;
  const s = Math.sin(p);
  const liftF = Math.max(0, Math.sin(p)) * g.lift * moving;
  const liftB = Math.max(0, -Math.sin(p)) * g.lift * moving;
  return {
    moving,
    phase: phase - Math.floor(phase),
    hipF: s * g.swing * moving,
    hipB: -s * g.swing * moving,
    kneeF: Math.max(0, Math.sin(p)) * g.knee * moving,
    kneeB: Math.max(0, -Math.sin(p)) * g.knee * moving,
    liftF,
    liftB,
    bob: Math.abs(Math.cos(p)) * g.bob * moving,
    armSwing: -s * g.arm * moving,
    lean: g.lean * moving,
  };
}

/** Ayak temas kareleri (ses için): fazın her yarım turu */
export function footContacts(
  dist: (f: number) => number,
  xAt: (f: number) => number,
  gaitAt: (f: number) => GaitParams,
  from = 0,
  to = TOTAL_FRAMES,
) {
  const out: { frame: number; x: number }[] = [];
  let prevStep = Math.floor(dist(from) / gaitAt(from).step);
  for (let f = from + 1; f < to; f++) {
    const g = gaitAt(f);
    const st = Math.floor(dist(f) / g.step + 0.25);
    const speed = Math.abs(xAt(f + 0.5) - xAt(f - 0.5));
    if (st !== prevStep && speed > 0.6) out.push({ frame: f, x: xAt(f) });
    prevStep = st;
  }
  return out;
}
