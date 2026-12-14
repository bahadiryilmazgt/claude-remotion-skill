// İfade ön ayarları (sayısal) ve aralarında yumuşak geçiş.
import { lerp, clamp, ease } from "./easing";

export type AdaFace = {
  browY: number; // kaş yüksekliği (px, + yukarı)
  browAng: number; // + iç uçlar yukarı (endişe), - içe çatık (kızgın/kararlı)
  browAsym: number; // tek kaş kaldırma (px, ön kaş)
  lidTop: number; // 0 açık .. 1 kapalı
  lidBot: number; // alt kapak / gülümseyen göz
  eyeScale: number;
  pupil: number;
  smile: number; // -1 somurtma .. 1 kocaman gülüş
  mouthOpen: number; // ifade kaynaklı ağız açıklığı (konuşmaya eklenir)
  blush: number;
  pout: number; // dudak büzme
};
export const ADA_FACES: Record<string, AdaFace> = {
  neutral: { browY: 0, browAng: 0, browAsym: 0, lidTop: 0.08, lidBot: 0, eyeScale: 1, pupil: 1, smile: 0.25, mouthOpen: 0, blush: 0.35, pout: 0 },
  happy: { browY: 4, browAng: 4, browAsym: 0, lidTop: 0.05, lidBot: 0.25, eyeScale: 1, pupil: 1, smile: 0.85, mouthOpen: 0.15, blush: 0.55, pout: 0 },
  joy: { browY: 10, browAng: 6, browAsym: 0, lidTop: 0, lidBot: 0.55, eyeScale: 1, pupil: 1, smile: 1, mouthOpen: 0.55, blush: 0.75, pout: 0 },
  surprised: { browY: 16, browAng: 6, browAsym: 0, lidTop: 0, lidBot: 0, eyeScale: 1.14, pupil: 0.8, smile: 0, mouthOpen: 0.45, blush: 0.35, pout: 0 },
  worried: { browY: 6, browAng: 16, browAsym: 0, lidTop: 0.12, lidBot: 0, eyeScale: 1, pupil: 1, smile: -0.35, mouthOpen: 0.05, blush: 0.4, pout: 0 },
  sheepish: { browY: 6, browAng: 14, browAsym: 0, lidTop: 0.15, lidBot: 0.15, eyeScale: 0.98, pupil: 1, smile: 0.35, mouthOpen: 0, blush: 0.75, pout: 0 },
  curious: { browY: 4, browAng: 0, browAsym: 12, lidTop: 0.12, lidBot: 0, eyeScale: 1.02, pupil: 1.05, smile: 0.1, mouthOpen: 0, blush: 0.35, pout: 0.25 },
  thinking: { browY: -2, browAng: -6, browAsym: 10, lidTop: 0.3, lidBot: 0.1, eyeScale: 1, pupil: 1, smile: 0, mouthOpen: 0, blush: 0.35, pout: 0.6 },
  idea: { browY: 18, browAng: 0, browAsym: 0, lidTop: 0, lidBot: 0.1, eyeScale: 1.16, pupil: 1.15, smile: 0.9, mouthOpen: 0.4, blush: 0.6, pout: 0 },
  excited: { browY: 12, browAng: 4, browAsym: 0, lidTop: 0, lidBot: 0.12, eyeScale: 1.1, pupil: 1.1, smile: 0.8, mouthOpen: 0.3, blush: 0.6, pout: 0 },
  annoyed: { browY: -6, browAng: -14, browAsym: 0, lidTop: 0.42, lidBot: 0.08, eyeScale: 1, pupil: 0.95, smile: -0.55, mouthOpen: 0, blush: 0.7, pout: 0.8 },
  shocked: { browY: 20, browAng: 10, browAsym: 0, lidTop: 0, lidBot: 0, eyeScale: 1.2, pupil: 0.65, smile: -0.2, mouthOpen: 0.7, blush: 0.3, pout: 0 },
  dreamy: { browY: 6, browAng: 8, browAsym: 0, lidTop: 0.38, lidBot: 0.3, eyeScale: 1, pupil: 1, smile: 0.75, mouthOpen: 0, blush: 0.8, pout: 0 },
};

export type BipFace = {
  eyeH: number; // göz yüksekliği çarpanı
  eyeW: number;
  arc: number; // 0 dikdörtgen göz .. 1 mutlu ^ yay
  lid: number; // üstten düz kesme (0..1)
  lidAng: number; // + endişeli eğim, - kızgın
  ring: number; // şaşkın halka göz
  pupilDot: number;
  mouthCurve: number; // -1..1
  mouthW: number;
  mouthOpen: number;
  sweat: number;
  blush: number;
  sly: number; // asimetrik sinsi bakış
  jitter: number; // panik titremesi
};
export const BIP_FACES: Record<string, BipFace> = {
  neutral: { eyeH: 1, eyeW: 1, arc: 0, lid: 0, lidAng: 0, ring: 0, pupilDot: 0, mouthCurve: 0.35, mouthW: 1, mouthOpen: 0, sweat: 0, blush: 0, sly: 0, jitter: 0 },
  happy: { eyeH: 1, eyeW: 1, arc: 1, lid: 0, lidAng: 0, ring: 0, pupilDot: 0, mouthCurve: 0.9, mouthW: 1.1, mouthOpen: 0.2, sweat: 0, blush: 0.6, sly: 0, jitter: 0 },
  joy: { eyeH: 1.1, eyeW: 1.1, arc: 1, lid: 0, lidAng: 0, ring: 0, pupilDot: 0, mouthCurve: 1, mouthW: 1.3, mouthOpen: 0.7, sweat: 0, blush: 0.9, sly: 0, jitter: 0 },
  surprised: { eyeH: 1.25, eyeW: 1.25, arc: 0, lid: 0, lidAng: 0, ring: 1, pupilDot: 1, mouthCurve: 0, mouthW: 0.5, mouthOpen: 0.7, sweat: 0, blush: 0, sly: 0, jitter: 0 },
  panic: { eyeH: 1.3, eyeW: 1.2, arc: 0, lid: 0, lidAng: 6, ring: 1, pupilDot: 1, mouthCurve: -0.6, mouthW: 1.1, mouthOpen: 0.85, sweat: 1, blush: 0, sly: 0, jitter: 1 },
  worried: { eyeH: 1, eyeW: 1, arc: 0, lid: 0.3, lidAng: 22, ring: 0, pupilDot: 0, mouthCurve: -0.5, mouthW: 0.8, mouthOpen: 0.1, sweat: 0.6, blush: 0, sly: 0, jitter: 0 },
  deadpan: { eyeH: 1, eyeW: 1.1, arc: 0, lid: 0.62, lidAng: 0, ring: 0, pupilDot: 0, mouthCurve: -0.05, mouthW: 0.8, mouthOpen: 0, sweat: 0, blush: 0, sly: 0, jitter: 0 },
  determined: { eyeH: 1, eyeW: 1, arc: 0, lid: 0.3, lidAng: -20, ring: 0, pupilDot: 0, mouthCurve: 0.3, mouthW: 0.9, mouthOpen: 0, sweat: 0, blush: 0, sly: 0, jitter: 0 },
  sly: { eyeH: 0.9, eyeW: 1.05, arc: 0.2, lid: 0.5, lidAng: -12, ring: 0, pupilDot: 0, mouthCurve: 0.8, mouthW: 1, mouthOpen: 0, sweat: 0, blush: 0.3, sly: 1, jitter: 0 },
  sad: { eyeH: 0.95, eyeW: 1, arc: 0, lid: 0.35, lidAng: 26, ring: 0, pupilDot: 0, mouthCurve: -0.7, mouthW: 0.7, mouthOpen: 0, sweat: 0, blush: 0, sly: 0, jitter: 0 },
  curious: { eyeH: 1.1, eyeW: 1, arc: 0, lid: 0.1, lidAng: 8, ring: 0, pupilDot: 0, mouthCurve: 0.1, mouthW: 0.6, mouthOpen: 0.15, sweat: 0, blush: 0, sly: 0, jitter: 0 },
};

export type CloudFace = { open: number; arc: number; puff: number; sly: number; smile: number };
export const CLOUD_FACES: Record<string, CloudFace> = {
  happy: { open: 1, arc: 0, puff: 0, sly: 0, smile: 0.7 },
  joy: { open: 1, arc: 1, puff: 0, sly: 0, smile: 1 },
  curious: { open: 1.1, arc: 0, puff: 0, sly: 0, smile: 0.2 },
  puff: { open: 0.6, arc: 0, puff: 1, sly: 0, smile: 0 },
  sly: { open: 0.7, arc: 0, puff: 0, sly: 1, smile: 0.8 },
};

export type FaceKey = [number, string, number?];
/** İfade izi: [kare, ön ayar adı, geçiş süresi (kare)] */
export function faceTrack<T extends Record<string, number>>(presets: Record<string, T>, keys: FaceKey[], f: number): T {
  let idx = 0;
  for (let i = 0; i < keys.length; i++) if (keys[i][0] <= f) idx = i;
  const target = presets[keys[idx][1]];
  if (idx === 0) return target;
  const prev = faceTrack(presets, keys.slice(0, idx), keys[idx][0]);
  const blend = keys[idx][2] ?? 5;
  const t = ease.out(clamp((f - keys[idx][0]) / blend));
  const out: Record<string, number> = {};
  for (const k of Object.keys(target)) out[k] = lerp(prev[k], target[k], t);
  return out as T;
}
