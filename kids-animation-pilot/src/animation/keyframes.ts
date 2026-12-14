// Merkezî anahtar kare sistemi. Tüm karakter/kamera hareketleri bu iki fonksiyonla tanımlanır.
import { ease, EaseName, clamp, lerp } from "./easing";

/** [kare, değer, (bu anahtara giden segmentin) easing'i] */
export type Key = [number, number, EaseName?];

/** Sayısal iz: anahtarlar arasında eased geçiş. İlk anahtardan önce / sondan sonra sabit. */
export function track(keys: Key[], f: number): number {
  if (keys.length === 0) return 0;
  if (f <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    const [f1, v1, e] = keys[i];
    if (f < f1) {
      const [f0, v0] = keys[i - 1];
      const t = clamp((f - f0) / (f1 - f0));
      return lerp(v0, v1, ease[e ?? "inOut"](t));
    }
  }
  return keys[keys.length - 1][1];
}

/** Hız (kare başına türev) — ayak sesi / ikincil hareket hesapları için */
export const velocity = (keys: Key[], f: number) => track(keys, f + 0.5) - track(keys, f - 0.5);

export type NumRecord = Record<string, number>;
/** [kare, poz, karışım süresi (kare), easing] — poz kayıtları arasında yumuşak geçiş */
export type PoseKey<T> = [number, T, number?, EaseName?];

/** Poz izi: her anahtarda yeni poza `blend` kare içinde geçilir (önceki pozdan). */
export function poseTrack<T extends NumRecord>(keys: PoseKey<T>[], f: number): T {
  if (keys.length === 0) throw new Error("boş poz izi");
  let idx = -1;
  for (let i = 0; i < keys.length; i++) if (keys[i][0] <= f) idx = i;
  if (idx <= 0) return keys[Math.max(0, idx)][1];
  // önceki pozu özyinelemeli değil, zincir hâlinde hesapla (bir önceki geçiş bitmemiş olabilir)
  const prev = poseTrack(keys.slice(0, idx), keys[idx][0]);
  const [fk, target, blend = 6, e = "inOut"] = keys[idx];
  const t = blend <= 0 ? 1 : ease[e](clamp((f - fk) / blend));
  const out: NumRecord = {};
  for (const k of Object.keys(target)) out[k] = lerp(prev[k] ?? target[k], target[k], t);
  return out as T;
}

/** Ayrık iz (ifade adı, sahne durumu vb.) */
export function stepTrack<T>(keys: [number, T][], f: number): T {
  let v = keys[0][1];
  for (const [kf, kv] of keys) if (kf <= f) v = kv;
  return v;
}

/** İki ayrık değer arası geçiş oranı: son anahtardan bu yana geçen kare */
export function stepAge<T>(keys: [number, T][], f: number): { value: T; prev: T; age: number } {
  let idx = 0;
  for (let i = 0; i < keys.length; i++) if (keys[i][0] <= f) idx = i;
  return { value: keys[idx][1], prev: keys[Math.max(0, idx - 1)][1], age: f - keys[idx][0] };
}
