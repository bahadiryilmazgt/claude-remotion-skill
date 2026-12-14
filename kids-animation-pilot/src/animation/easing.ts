// Kolaylaştırma (easing) eğrileri. Hiçbir hareket doğrusal değildir (rule: ease-in/out).
export type EaseName =
  | "inOut" // cubic in-out: varsayılan
  | "in"
  | "out"
  | "inOutSine"
  | "outBack" // hafif taşma (follow-through)
  | "outBackBig"
  | "inBack" // anticipation: önce geri çekil
  | "outElastic"
  | "outBounce"
  | "linear" // yalnızca sürekli hız gereken iç hesaplarda
  | "hold" // bir sonraki anahtara kadar bekle, sonra atla (kesme / poz değişimi)
  | "smooth"; // quintic smootherstep

const c1 = 1.70158;
const c3 = c1 + 1;

export const ease: Record<EaseName, (t: number) => number> = {
  linear: (t) => t,
  inOut: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  in: (t) => t * t * t,
  out: (t) => 1 - Math.pow(1 - t, 3),
  inOutSine: (t) => -(Math.cos(Math.PI * t) - 1) / 2,
  outBack: (t) => 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2),
  outBackBig: (t) => {
    const k = 2.6;
    return 1 + (k + 1) * Math.pow(t - 1, 3) + k * Math.pow(t - 1, 2);
  },
  inBack: (t) => c3 * t * t * t - c1 * t * t,
  outElastic: (t) =>
    t === 0 || t === 1 ? t : Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * ((2 * Math.PI) / 3)) + 1,
  outBounce: (t) => {
    const n1 = 7.5625;
    const d1 = 2.75;
    if (t < 1 / d1) return n1 * t * t;
    if (t < 2 / d1) return n1 * (t -= 1.5 / d1) * t + 0.75;
    if (t < 2.5 / d1) return n1 * (t -= 2.25 / d1) * t + 0.9375;
    return n1 * (t -= 2.625 / d1) * t + 0.984375;
  },
  hold: (t) => (t >= 1 ? 1 : 0),
  smooth: (t) => t * t * t * (t * (t * 6 - 15) + 10),
};

export const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const invLerp = (a: number, b: number, v: number) => clamp((v - a) / (b - a));
/** a..b aralığında 0→1 eased ilerleme */
export const progress = (f: number, a: number, b: number, e: EaseName = "inOut") =>
  ease[e](invLerp(a, b, f));
/** 0→1→0 tepe (a..b üzerinde) */
export const pulse = (f: number, a: number, b: number) => {
  const t = invLerp(a, b, f);
  return Math.sin(Math.PI * t);
};
