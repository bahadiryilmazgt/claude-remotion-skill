// Doğal göz kırpma: deterministik, 2.4–4.6 sn aralıklı; ifade/baş dönüşlerinde zorunlu kırpmalar.
import { hash } from "./noise";
import { TOTAL_FRAMES } from "../timeline/episode";

const PROFILE = [0.45, 1, 1, 0.65, 0.25]; // 5 karelik kırpma (kapanış hızlı, açılış yavaş)

export function makeBlinker(seed: number, forced: number[] = []) {
  const starts: number[] = [];
  let f = 10 + Math.floor(hash(seed) * 40);
  while (f < TOTAL_FRAMES) {
    starts.push(f);
    f += 58 + Math.floor(hash(seed * 7.13 + f) * 52);
  }
  const all = [...starts, ...forced].sort((a, b) => a - b);
  return (frame: number) => {
    let v = 0;
    for (const s of all) {
      const d = frame - s;
      if (d >= 0 && d < PROFILE.length) v = Math.max(v, PROFILE[d]);
    }
    return v;
  };
}
