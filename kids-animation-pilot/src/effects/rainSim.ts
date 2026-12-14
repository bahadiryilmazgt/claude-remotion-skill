// Yağmur damlası simülasyonu (deterministik). Damlalar buluttan doğar, yer çekimiyle düşer ve
// altındaki ilk yüzeye çarpar: BİP'in kafası (metal), şemsiye, Ada'nın saçı, saksı toprağı, masa, zemin.
// Aynı liste hem görüntüde (RainEffect) hem ses miksajında (çarpma sesleri) kullanılır.
import { getCloud, getBip, getAda, bipMatrices, adaMatrices, POT } from "../timeline/performance";
import { bipWrist } from "../characters/bip/CharacterBip";
import { UMBRELLA_TOP } from "../characters/bip/Umbrella";
import { apply, chain, T } from "../animation/affine";
import { hash } from "../animation/noise";
import { TOTAL_FRAMES } from "../timeline/episode";
import { BIP, ADA } from "../characters/geometry";

export type Surface = "metal" | "umbrella" | "hair" | "soil" | "wood" | "floor";
export type Drop = { id: number; spawn: number; x: number; y0: number; vx: number; land: number; landY: number; surface: Surface };

const V0 = 5;
const G = 1.5;
export const dropY = (d: Drop, f: number) => {
  const t = f - d.spawn;
  return d.y0 + V0 * t + 0.5 * G * t * t;
};

function surfaceAt(x: number, f: number, floorY: number): { y: number; s: Surface } {
  let best: { y: number; s: Surface } = { y: floorY, s: "floor" };
  const consider = (y: number, s: Surface) => {
    if (y < best.y) best = { y, s };
  };
  const fi = Math.max(0, Math.min(TOTAL_FRAMES - 1, Math.round(f)));
  const b = getBip(fi);
  const bm = bipMatrices(b);
  // şemsiye (açık ve henüz ters dönmemiş)
  if (b.umbrella === "open" && b.umbrellaAge >= 3) {
    const wr = bipWrist(b.arms.aF, b.arms.eF, b.arms.ext);
    const c = apply(chain(bm.root, T(wr.x, wr.y + 10)), UMBRELLA_TOP.x, UMBRELLA_TOP.y);
    const k = (x - c.x) / 98;
    if (Math.abs(k) < 1) consider(c.y - 56 * (1 - k * k), "umbrella");
  }
  // BİP'in kafası
  const top = apply(bm.head, 0, BIP.headTop);
  const hk = (x - top.x) / (BIP.headHalfW + 16);
  if (Math.abs(hk) < 1) consider(top.y + 22 * Math.max(0, Math.abs(hk) - 0.55) * 2, "metal");
  // Ada'nın kafası (topuzlarla birlikte)
  const a = getAda(fi);
  const am = adaMatrices(a);
  const at = apply(am.head, 0, ADA.headTopY - 8);
  const ak = (x - at.x) / 92;
  if (Math.abs(ak) < 1) consider(at.y + 60 * ak * ak, "hair");
  // saksı
  if (Math.abs(x - POT.x) < POT.rimHalfW - 8) consider(POT.soilY, "soil");
  // masa
  if (x > 120 && x < 700) consider(706, "wood");
  return best;
}

let cache: Drop[] | null = null;
export function getDrops(): Drop[] {
  if (cache) return cache;
  const drops: Drop[] = [];
  const STEP = 0.8; // her 0.8 karede bir aday damla
  let id = 0;
  for (let t = -40; t < TOTAL_FRAMES; t += STEP) {
    id++;
    const f = Math.max(0, Math.round(t));
    const c = getCloud(f);
    if (hash(id * 3.17) > c.rain * 0.95) continue;
    const x = c.x + (hash(id * 7.31) - 0.5) * 132 * (1 + c.puff * 0.2);
    const y0 = c.y + 30 + hash(id * 1.9) * 16;
    const vx = c.blow * (hash(id * 5.5) - 0.3) * 6;
    const floorY = 965 + hash(id * 2.3) * 40;
    const d: Drop = { id, spawn: t, x, y0, vx, land: t + 60, landY: floorY, surface: "floor" };
    for (let k = 1; k < 60; k++) {
      const y = dropY(d, t + k);
      const xs = x + vx * k;
      const s = surfaceAt(xs, t + k, floorY);
      if (y >= s.y) {
        d.land = t + k;
        d.landY = s.y;
        d.x = xs - vx * k; // başlangıç x; çizimde vx eklenir
        d.surface = s.s;
        break;
      }
    }
    drops.push(d);
  }
  cache = drops;
  return drops;
}
