// ─────────────────────────────────────────────────────────────────────────────
// PERFORMANS: her aktörün kare kare oyunculuğu (konum, poz, ifade, bakış).
// Saf TypeScript — React içermez; ses miksajı da aynı fonksiyonları kullanır.
// ─────────────────────────────────────────────────────────────────────────────
import { track, poseTrack, stepTrack, Key, PoseKey } from "../animation/keyframes";
import { clamp, lerp, progress, pulse } from "../animation/easing";
import { noise1 } from "../animation/noise";
import { makeDistance, walkPose, footContacts, ADA_GAITS, BIP_GAITS, GaitParams, Gait } from "../animation/WalkAnimation";
import { faceTrack, ADA_FACES, BIP_FACES, CLOUD_FACES, FaceKey, AdaFace, BipFace, CloudFace } from "../animation/FacialExpressions";
import { makeBlinker } from "../animation/blink";
import { makeSpringResponse, makeFollower } from "../animation/secondary";
import { speechAt, Speech } from "../animation/TalkingAnimation";
import { chain, T, S, R, Rp, apply } from "../animation/affine";
import { ADA, BIP } from "../characters/geometry";
import { EV } from "./episode";

// ═════════════════════════════ ADA ═════════════════════════════
export const ADA_FLOOR = 965;
const ADA_X: Key[] = [
  [0, 760],
  [EV.adaRun[0], 760],
  [EV.adaRun[1], 1130, "inOut"],
];
export const adaX = (f: number) => track(ADA_X, f);
const adaDist = makeDistance(adaX);
const adaGaitName = (f: number): Gait => (f >= 1060 && f < 1102 ? "run" : "walk");
const ADA_FACING: [number, number][] = [
  [0, -1],
  [EV.adaTurnToBip, 1],
];

type Body = { lean: number; bend: number; squash: number; hop: number };
const B = (lean: number, bend = 0, squash = 0, hop = 0): Body => ({ lean, bend, squash, hop });
const ADA_BODY: PoseKey<Body>[] = [
  [0, B(0, 0.14)],
  [150, B(0, 0.16), 10],
  [206, B(-2, 0.05), 8],
  [216, B(-7, 0, 0.05), 6, "out"], // anticipation: geri çekil
  [224, B(9, 0.15, -0.04), 4, "out"], // düğmeye bas
  [238, B(2, 0.08), 10],
  [262, B(-3, 0), 10],
  [288, B(-2, 0, 0.06), 3, "out"],
  [292, B(-6, 0, -0.07, 12), 4, "out"], // şaşkın sıçrama
  [300, B(-2, 0, 0.03, 0), 6, "in"],
  [306, B(0, 0, 0), 8, "outBack"],
  [442, B(5, 0.08), 4], // gülüyor
  [462, B(0, 0), 10],
  [496, B(6, 0.06), 8], // anteni fark eder
  [524, B(2, 0), 10],
  [654, B(0, 0), 4],
  [666, B(-2, 0, 0.05), 4],
  [672, B(-4, 0, -0.08, 16), 4, "out"], // fikir zıplaması
  [680, B(-1, 0, 0.03, 0), 5, "in"],
  [688, B(0, 0, 0), 8, "outBack"],
  [742, B(7, 0.05), 8],
  [800, B(0, 0), 12],
  [1034, B(0, 0, 0.08), 4],
  [1040, B(-4, 0, -0.1, 70), 7, "out"], // sevinç zıplaması
  [1049, B(0, 0, -0.03, 70), 2],
  [1057, B(0, 0, 0.09, 0), 7, "in"],
  [1063, B(0, 0, 0), 5, "outBack"],
  [1098, B(-5, 0, 0.04), 4, "out"],
  [1106, B(0, 0, 0), 8],
  [1112, B(-12, 0, 0.06), 3, "out"], // hapşırığa irkilme
  [1122, B(3, 0.05), 10],
  [1150, B(0, 0), 10],
  [1232, B(4, 0.05), 14], // çiçeği hayranlıkla izler
  [1300, B(0, 0), 14],
  [1328, B(-4, 0, 0.04), 4],
  [1333, B(-9, 0, -0.05, 8), 4, "out"],
  [1340, B(-4, 0, 0), 6],
  [1346, B(6, 0), 6],
  [1390, B(0, 0), 10],
];

type Head = { tilt: number; turn: number; lookX: number; lookY: number };
const H = (tilt: number, turn: number, lookX: number, lookY: number): Head => ({ tilt, turn, lookX, lookY });
// turn / lookX ekran uzayında: -1 sol, +1 sağ
const ADA_HEAD: PoseKey<Head>[] = [
  [0, H(-6, -0.5, -0.8, 0.5)],
  [156, H(-2, -0.3, -0.4, 0.15), 8],
  [174, H(4, -0.1, 0, 0), 8], // "minicik" — kameraya doğru
  [200, H(-4, -0.35, -0.5, 0.2), 8],
  [212, H(-6, -0.5, -0.9, 0.6), 6],
  [240, H(-4, -0.45, -0.8, 0.3), 8],
  [262, H(2, -0.45, -0.85, 0.1), 10], // umutla bekler
  [287, H(0, 0.55, 0.95, 0), 4, "out"], // BİP'e dön
  [304, H(5, 0.5, 0.9, 0.05), 10],
  [338, H(0, 0.55, 1, 0.1), 8],
  [372, H(0, 0.6, 1, -0.1), 8],
  [384, H(0, 0.45, 0.7, 0.1), 8],
  [420, H(-3, 0.45, 0.7, -0.4), 8],
  [442, H(6, 0.3, 0.5, 0.2), 6],
  [460, H(0, 0.45, 0.75, 0), 8],
  [496, H(-6, 0.5, 0.8, -0.7), 8], // antene bakar
  [560, H(0, 0.45, 0.7, 0), 10],
  [654, H(4, 0.55, 1, 0.25), 5], // çiçeğe bak
  [664, H(-8, 0.45, 0.7, -0.95), 6], // buluta bak
  [672, H(0, 0.1, 0, 0), 4, "out"], // fikir: kameraya
  [700, H(3, 0.2, 0.2, 0), 8],
  [742, H(0, 0.55, 1, 0.1), 6],
  [762, H(0, 0.5, 0.8, 0.35), 8],
  [800, H(0, 0.5, 0.9, 0.1), 10],
  [900, H(0, 0.55, 1, 0.2), 10],
  [1036, H(0, 0.2, 0.6, -0.1), 4],
  [1100, H(-4, 0.5, 1, -0.3), 6],
  [1110, H(8, 0.3, 0.6, 0), 3],
  [1124, H(5, 0.4, 0.7, 0.3), 6],
  [1152, H(4, 0.45, 0.7, 0.35), 8],
  [1232, H(9, 0.5, 1, -0.15), 12],
  [1328, H(-10, 0.1, 0.1, -1), 4, "out"], // yukarı bak
  [1346, H(4, 0.6, 1, 0.55), 5], // BİP'e dön
  [1392, H(6, 0.55, 1, 0.55), 8],
];

type Arms = { aF: number; eF: number; aB: number; eB: number; hF: number; hB: number };
const A = (aF: number, eF: number, aB: number, eB: number, hF = 0, hB = 0): Arms => ({ aF, eF, aB, eB, hF, hB });
// Ellerin kodları: 0 rahat, 1 yumruk, 2 işaret, 3 açık avuç, 4 başparmak, 5 tutuş
const ADA_REST = A(8, 12, -8, 12);
const ADA_ARMS: PoseKey<Arms>[] = [
  [0, A(22, 150, -6, 14, 1, 0)], // eli çenesinde
  [156, A(20, 150, -6, 14, 1, 0), 6],
  [168, A(48, 70, -6, 14, 2, 0), 6], // "minicik" parmak ucu
  [190, A(34, 55, -34, 55, 3, 3), 6], // omuz silkme
  [206, A(38, 95, -8, 14, 2, 0), 6], // anticipation
  [221, A(76, 4, -14, 20, 2, 0), 4, "out"], // BAS!
  [236, A(40, 60, -8, 14, 2, 0), 8],
  [258, A(26, 120, 26, 120, 1, 1), 8], // eller kenetli, umutlu
  [287, A(36, 20, -36, 20, 3, 3), 4, "out"], // şaşkın
  [312, ADA_REST, 10],
  [440, A(26, 150, -10, 14, 0, 0), 5], // gülme: el ağızda
  [462, ADA_REST, 8],
  [500, A(128, 4, -8, 14, 2, 0), 6, "outBack"], // antene işaret
  [560, ADA_REST, 10],
  [654, A(20, 150, -6, 14, 1, 0), 6], // düşünür
  [672, A(30, 156, -6, 14, 2, 0), 4, "out"], // EUREKA parmak
  [700, A(40, 60, -40, 60, 3, 3), 8],
  [742, A(88, 4, -10, 14, 2, 0), 6, "outBack"], // çiçeği göster
  [800, ADA_REST, 12],
  [1034, A(30, 40, -30, 40, 1, 1), 4],
  [1040, A(166, 10, -166, 10, 3, 3), 6, "out"], // kollar havada
  [1062, ADA_REST, 6],
  [1112, A(70, 110, 60, 110, 3, 3), 3, "out"], // irkilme
  [1124, A(26, 150, -10, 14, 0, 0), 6],
  [1150, A(52, 70, 52, 70, 3, 3), 8], // alkış hazırlığı
  [1200, ADA_REST, 8],
  [1232, A(28, 142, 36, 132, 1, 1), 12], // eller çene altında
  [1328, A(40, 30, -40, 30, 3, 3), 4],
  [1346, A(84, 4, -12, 16, 2, 1), 4, "out"], // "BİP!"
  [1358, A(12, -14, -12, -14, 1, 1), 6], // yumruklar aşağı
  [1392, A(42, -84, -42, -84, 1, 1), 8], // eller belde
];

const ADA_FACE_KEYS: FaceKey[] = [
  [0, "curious"],
  [156, "sheepish", 6],
  [206, "curious", 6],
  [221, "excited", 4],
  [262, "excited", 8],
  [287, "surprised", 3],
  [306, "worried", 8],
  [380, "surprised", 5],
  [442, "joy", 4],
  [462, "curious", 6],
  [496, "excited", 5],
  [560, "happy", 8],
  [654, "curious", 4],
  [662, "thinking", 5],
  [672, "idea", 3],
  [700, "excited", 6],
  [800, "happy", 10],
  [966, "surprised", 6],
  [1012, "joy", 6],
  [1066, "excited", 6],
  [1100, "happy", 6],
  [1112, "shocked", 3],
  [1122, "joy", 5],
  [1200, "happy", 8],
  [1232, "dreamy", 10],
  [1330, "surprised", 3],
  [1354, "annoyed", 6],
];
const adaBlink = makeBlinker(3.1, [288, 300, 662, 1100, 1352, 1420]);

// Alkış (S7) ve gülme sallantısı — prosedürel katman
const clapAmount = (f: number) => clamp(progress(f, 1152, 1158) - progress(f, 1194, 1200));
const laughAmount = (f: number) =>
  clamp(progress(f, 442, 446) - progress(f, 458, 462)) + clamp(progress(f, 1122, 1126) - progress(f, 1146, 1150));

export type AdaState = {
  x: number;
  y: number;
  facing: number;
  body: Body;
  head: Head;
  arms: Arms;
  face: AdaFace;
  blink: number;
  speech: Speech;
  walk: ReturnType<typeof walkPose>;
  bunSwing: number;
  bunBounce: number;
  wet: number;
  hasAntenna: boolean;
  turnAge: number;
};

const adaHeadXSrc = (f: number) => adaX(f) + poseTrack(ADA_HEAD, f).turn * 20;
const adaHeadYSrc = (f: number) => -poseTrack(ADA_BODY, f).hop;
const adaBunSwing = makeSpringResponse(adaHeadXSrc, { freq: 1.6, damping: 0.18, gain: 0.9, max: 16 });
const adaBunBounce = makeSpringResponse(adaHeadYSrc, { freq: 2.2, damping: 0.2, gain: 0.6, max: 12 });

const adaCache = new Map<number, AdaState>();
export function getAda(f: number): AdaState {
  const hit = adaCache.get(f);
  if (hit) return hit;
  const x = adaX(f);
  const speed = Math.abs(adaX(f + 0.5) - adaX(f - 0.5));
  const gait: GaitParams = ADA_GAITS[adaGaitName(f)];
  const walk = walkPose(adaDist(f), speed, gait);
  const facing = stepTrack(ADA_FACING, f);
  let turnAge = 99;
  for (const [kf] of ADA_FACING) if (kf <= f && kf > 0) turnAge = f - kf;
  const body = { ...poseTrack(ADA_BODY, f) };
  body.hop += walk.bob;
  body.lean += walk.lean;
  const head = { ...poseTrack(ADA_HEAD, f) };
  const arms = { ...poseTrack(ADA_ARMS, f) };
  // yürürken kollar sallanır
  arms.aF += walk.armSwing * (1 - clapAmount(f));
  arms.aB -= walk.armSwing * (1 - clapAmount(f));
  // alkış: dirsekler ritmik olarak açılıp kapanır
  const ca = clapAmount(f);
  if (ca > 0) {
    const c = (Math.sin(((f - 1152) / 8) * Math.PI * 2) * 0.5 + 0.5) * ca;
    arms.eF += c * 26;
    arms.eB += c * 26;
    body.hop += Math.abs(Math.sin(((f - 1152) / 8) * Math.PI)) * 5 * ca;
  }
  const la = clamp(laughAmount(f));
  if (la > 0) {
    body.hop += Math.abs(Math.sin(f * 1.4)) * 4 * la;
    head.tilt += Math.sin(f * 0.7) * 3 * la;
  }
  // nefes alma (idle)
  body.squash += Math.sin(f / 22) * 0.008;
  const speech = speechAt("ADA", f);
  if (speech.speaking) {
    head.tilt += noise1(f / 6, 4) * 2.5 * speech.env;
    body.hop += speech.env * 2;
  }
  // uzun sahnelerde ince göz gezinmesi (mikro sakkad)
  head.lookX += noise1(f / 30, 11) * 0.06;
  head.lookY += noise1(f / 34, 12) * 0.05;
  const face = { ...faceTrack(ADA_FACES, ADA_FACE_KEYS, f) };
  if (speech.speaking) face.browY += speech.env * 3;
  const state: AdaState = {
    x,
    y: ADA_FLOOR,
    facing,
    body,
    head,
    arms,
    face,
    blink: adaBlink(f),
    speech,
    walk,
    bunSwing: adaBunSwing(f),
    bunBounce: adaBunBounce(f),
    wet: progress(f, EV.rainOnAda, EV.rainOnAda + 60),
    hasAntenna: f >= EV.clip,
    turnAge,
  };
  adaCache.set(f, state);
  return state;
}

/** Ada'nın iskelet zinciri — çizimle aynı sıra */
export function adaMatrices(s: AdaState) {
  const sx = 1 + s.body.squash;
  const sy = 1 - s.body.squash;
  const root = chain(T(s.x, s.y - s.body.hop), S(s.facing, 1), R(s.body.lean), S(sx, sy));
  const torso = chain(root, Rp(s.body.bend * 50, 0, ADA.hipY));
  const localTurn = s.head.turn * s.facing;
  const head = chain(torso, Rp(s.head.tilt, 0, ADA.headPivotY), T(localTurn * 6, 0));
  return { root, torso, head, localTurn };
}
/** Dünya uzayında topuz konumu (side: +1 ekranın sağındaki topuz) */
export function adaBunWorld(f: number, side = 1) {
  const s = getAda(f);
  const m = adaMatrices(s);
  const lx = ADA.bunX * side * s.facing + m.localTurn * 10;
  return apply(m.head, lx, ADA.bunY - s.bunBounce);
}
export function adaHeadTopWorld(f: number) {
  const s = getAda(f);
  return apply(adaMatrices(s).head, 0, ADA.headTopY);
}

// ═════════════════════════════ BİP ═════════════════════════════
export const BIP_FLOOR = 975;
const BIP_X: Key[] = [
  [0, 1200],
  [EV.bipWalkRight[0], 1200],
  [EV.bipWalkRight[1], 1440, "inOut"],
  [EV.bipRunLeft[0], 1440],
  [EV.bipRunLeft[1], 1060, "inOut"],
  [EV.bipTiptoe[0], 1060],
  [EV.bipTiptoe[1], 1440, "inOut"],
  [EV.sneeze, 1440],
  [EV.sneeze + 13, 1400, "out"], // geriye sıçrar
  [1262, 1400],
  [1280, 1350, "inOut"], // sinsice Ada'ya yaklaşır
  [1294, 1350],
  [1316, 1430, "inOut"], // geri çekilir
];
export const bipX = (f: number) => track(BIP_X, f);
const bipDist = makeDistance(bipX);
const bipGaitName = (f: number): Gait => {
  if (f >= 370 && f < 406) return "run";
  if (f >= 810 && f < 884) return "tiptoe";
  if (f >= 1256 && f < 1320) return "tiptoe";
  return "scurry";
};
const BIP_FACING: [number, number][] = [
  [0, 1],
  [50, -1],
  [126, 1],
  [276, -1],
  [EV.bipWalkRight[0], 1],
  [372, -1],
  [588, 1],
  [752, -1],
  [770, 1],
  [1166, -1],
  [1172, 1],
  [1184, -1],
  [1190, 1],
  [1258, -1],
  [1298, 1],
  [1314, -1],
];
const BIP_BODY: PoseKey<Body>[] = [
  [0, B(0, 0, 0)],
  [EV.bipCrouch, B(0, 0, 0.2), 7, "out"], // anticipation: çömel
  [EV.bipJump, B(0, 0, -0.18, 0), 2, "out"],
  [EV.bipJump + 9, B(-6, 0, -0.06, 105), 9, "out"], // havada
  [EV.bipLand, B(0, 0, 0.22, 0), 8, "in"], // yere iniş: squash
  [EV.bipLand + 7, B(0, 0, -0.04), 5, "out"],
  [EV.bipLand + 13, B(0, 0, 0), 5, "outBack"],
  [268, B(0, 0, 0.05), 10], // ıslak, omuzlar düşük
  [EV.bipWalkRight[1], B(-8, 0, 0.06), 4, "out"], // fren
  [EV.bipWalkRight[1] + 8, B(0, 0, 0), 6, "outBack"],
  [EV.bipRunLeft[1], B(-12, 0, 0.08), 4, "out"], // kayarak dur
  [EV.bipRunLeft[1] + 8, B(0, 0, 0), 6, "outBack"],
  [EV.umbrellaFlip, B(0, 0, -0.1, 14), 3, "out"],
  [EV.umbrellaFlip + 8, B(0, 0, 0.06, 0), 5, "in"],
  [EV.umbrellaFlip + 14, B(0, 0, 0), 5, "outBack"],
  [604, B(5, 0, 0.03), 10],
  [640, B(0, 0, 0), 10],
  [764, B(4, 0, 0.04), 4],
  [770, B(0, 0, 0), 5, "outBack"],
  [EV.bipLean[0], B(0, 0, 0.05), 4, "out"],
  [EV.bipLean[1], B(16, 0, 0), 16, "outBack"], // saksıya doğru eğil
  [958, B(16, 0, 0)],
  [972, B(0, 0, 0), 12, "outBack"],
  [EV.sneeze, B(-14, 0, -0.16, 70), 6, "out"], // irkilip geri sıçrama
  [EV.sneeze + 13, B(0, 0, 0.2, 0), 7, "in"],
  [EV.sneeze + 20, B(0, 0, 0), 6, "outBack"],
  [1392, B(6, 0, 0.05), 4],
  [1398, B(0, 0, -0.05, 10), 4, "out"],
  [1406, B(0, 0, 0), 6, "outBack"],
];
const BIP_HEAD: PoseKey<Head>[] = [
  [0, H(-6, 0, 0, -1)],
  [EV.bipCrouch, H(0, 0, 0.2, -0.6), 4],
  [50, H(-4, -0.6, -1, 0), 4, "out"], // Ada'ya bağır
  [104, H(-10, 0, 0, -1), 8], // buluta bak
  [270, H(4, -0.4, -0.9, 0), 8], // Ada'ya surat
  [EV.bipWalkRight[0], H(0, 0.4, 1, 0), 4],
  [366, H(-8, 0.1, 0.2, -1), 4, "out"], // yukarı bak
  [372, H(0, -0.4, -1, 0), 4],
  [404, H(-4, 0, -0.2, -0.6), 6],
  [418, H(-8, 0, 0, -1), 6],
  [446, H(0, 0, 0, 0), 4], // kameraya ifadesiz bakış
  [456, H(-8, -0.1, 0, -1), 6],
  [504, H(0, -0.4, -1, -0.2), 6],
  [526, H(-12, 0, 0, -1), 6], // antenine bakmaya çalışır
  [575, H(0, 0, 0, 0), 6],
  [578, H(2, -0.7, -1, 0), 6], // sola bak
  [590, H(-2, 0.7, 1, 0), 6], // sağa bak
  [EV.bipSpotsFlower, H(6, 0.6, 1, 0.3), 5],
  [752, H(0, -0.5, -1, -0.5), 5],
  [768, H(-10, 0.1, 0.2, -1), 5],
  [816, H(0, 0.4, 1, 0), 5],
  [EV.bipLean[0], H(20, 0.3, 0.8, 0.8), 14, "outBack"], // başını saksıya eğer → anten saksıyı gösterir
  [958, H(20, 0.3, 0.8, 0.8)],
  [966, H(-4, 0.4, 1, -0.4), 12],
  [EV.sneeze, H(-6, 0.3, 0.8, -0.2), 3],
  [1136, H(0, -0.3, -1, -0.3), 8],
  [1152, H(0, 0, 0, 0), 6],
  [1202, H(-10, 0, 0, -1), 6],
  [1236, H(-12, 0, 0, -1), 6],
  [1250, H(4, 0, 0, 0), 4], // kameraya sinsi bakış
  [1262, H(-8, -0.4, -1, -1), 6],
  [1296, H(-6, 0.3, 0.6, -1), 6],
  [1322, H(-6, -0.4, -1, -0.8), 8],
  [1392, H(4, -0.4, -1, -0.5), 6],
];
// Klips anında teleskopik kolun açısı/uzunluğu: omuzdan Ada'nın topuzuna (geometriden hesaplanır)
const REACH = (() => {
  const f = EV.clip;
  const bun = adaBunWorld(f, 1);
  const facing = stepTrack(BIP_FACING, f);
  const body = poseTrack(BIP_BODY, f);
  const sh = { x: bipX(f) + BIP.shoulderX * facing, y: BIP_FLOOR - body.hop + BIP.shoulderY };
  const dx = (bun.x - sh.x) * facing;
  const dy = bun.y - 10 - sh.y;
  let a = (Math.atan2(dx, dy) * 180) / Math.PI;
  if (a < 0) a += 360; // kol önden yukarı doğru dönsün (arkadan değil)
  const ext = Math.max(1, (Math.hypot(dx, dy) - 14) / (BIP.upperArm + BIP.foreArm * 0.9));
  return { a, ext };
})();
const BIP_ARMS: PoseKey<Arms & { ext: number }>[] = [
  [0, { ...A(34, 30, -34, 30, 3, 3), ext: 1 }],
  [EV.bipCrouch, { ...A(-40, 20, 40, 20, 3, 3), ext: 1 }, 5], // kollar geride
  [EV.bipJump, { ...A(168, 10, -168, 10, 3, 3), ext: 1 }, 4, "out"], // kollar havada
  [EV.bipLand, { ...A(70, 20, -70, 20, 3, 3), ext: 1 }, 5],
  [44, { ...A(150, 20, -150, 20, 3, 3), ext: 1 }, 4], // panik çırpınma (prosedürel salınım eklenir)
  [104, { ...A(16, 20, -16, 20, 0, 0), ext: 1 }, 10],
  [268, { ...A(36, -70, -36, 70, 1, 1), ext: 1 }, 10], // eller belde
  [EV.bipWalkRight[0], { ...A(10, 20, -10, 20, 1, 1), ext: 1 }, 6],
  [402, { ...A(-50, 40, -10, 20, 5, 1), ext: 1 }, 5], // sırttan şemsiye
  [EV.umbrellaPop + 2, { ...A(150, 15, -20, 30, 5, 1), ext: 1 }, 5, "outBack"],
  [EV.umbrellaFlip, { ...A(170, 5, -40, 30, 5, 3), ext: 1 }, 3, "out"],
  [456, { ...A(110, 30, -70, -60, 5, 3), ext: 1 }, 8],
  [500, { ...A(140, 10, -20, 20, 5, 1), ext: 1 }, 3], // şemsiyeyi fırlat
  [506, { ...A(16, 20, -16, 20, 0, 0), ext: 1 }, 6],
  [526, { ...A(70, 110, -70, 110, 3, 3), ext: 1 }, 6],
  [575, { ...A(14, 20, -14, 20, 0, 0), ext: 1 }, 8],
  [604, { ...A(40, 120, -14, 20, 3, 0), ext: 1 }, 8], // eli göğsünde
  [752, { ...A(14, 20, -14, 20, 0, 0), ext: 1 }, 6],
  [772, { ...A(104, 70, -14, 20, 3, 0), ext: 1 }, 6], // "peşimden gel" el sallama
  [EV.bipTiptoe[0], { ...A(46, 76, 46, 76, 1, 1), ext: 1 }, 6], // sinsi adımlar
  [EV.bipLean[0], { ...A(72, 16, -60, -20, 2, 3), ext: 1 }, 8], // saksıyı gösterir, diğer kol denge
  [966, { ...A(60, 100, 60, 100, 3, 3), ext: 1 }, 10], // hayranlık
  [EV.sneeze, { ...A(160, 30, -160, 30, 3, 3), ext: 1 }, 3, "out"],
  [1136, { ...A(14, 20, -14, 20, 0, 0), ext: 1 }, 8],
  [1202, { ...A(60, 90, 60, 90, 3, 3), ext: 1 }, 6], // el ovuşturma
  [1234, { ...A(172, 14, -14, 20, 3, 0), ext: 2.25 }, 8, "outBack"], // teleskop kol antene uzanır
  [EV.antennaOff + 2, { ...A(150, 30, -14, 20, 5, 0), ext: 1.7 }, 4],
  [1252, { ...A(60, 60, -14, 20, 5, 0), ext: 1 }, 6],
  [1262, { ...A(50, 70, 40, 70, 5, 1), ext: 1 }, 6],
  [EV.clip - 15, { ...A(REACH.a, 0, 40, 70, 5, 1), ext: 1.25 }, 7, "inOut"], // önce kol yukarı kalkar (Ada'nın yüzünden geçmez)
  [EV.clip - 7, { ...A(REACH.a, 0, 40, 70, 5, 1), ext: REACH.ext }, 6, "out"], // sonra periskop gibi topuza uzar
  [EV.clip + 3, { ...A(REACH.a, 0, 40, 70, 3, 1), ext: REACH.ext }, 2],
  [EV.clip + 5, { ...A(30, 60, 40, 70, 3, 1), ext: 1 }, 8, "inOut"], // kol geri toplanır
  [1300, { ...A(-20, 30, 20, 30, 1, 1), ext: 1 }, 8], // eller arkada
  [1392, { ...A(76, 84, -20, 30, 4, 1), ext: 1 }, 5, "outBack"], // başparmak
];
const BIP_FACE_KEYS: FaceKey[] = [
  [0, "surprised"],
  [EV.bipCrouch, "panic", 3],
  [104, "worried", 6],
  [268, "deadpan", 6],
  [EV.bipWalkRight[0], "determined", 4],
  [366, "worried", 4],
  [372, "panic", 4],
  [404, "determined", 4],
  [416, "happy", 4],
  [EV.umbrellaFlip, "surprised", 2],
  [446, "deadpan", 4],
  [456, "worried", 5],
  [504, "curious", 5],
  [526, "surprised", 4],
  [575, "curious", 6],
  [EV.bipSpotsFlower, "sad", 8],
  [752, "curious", 5],
  [768, "determined", 5],
  [EV.bipLean[1], "happy", 6],
  [966, "surprised", 6],
  [1012, "joy", 6],
  [EV.sneeze, "panic", 2],
  [1136, "happy", 8],
  [1152, "joy", 4],
  [1202, "happy", 6],
  [1248, "sly", 5],
  [1296, "sly", 5],
  [1392, "joy", 4],
  [1414, "sly", 6],
];
const bipBlink = makeBlinker(7.7, [104, 446, 575, 1136, 1414]);
const flailAmount = (f: number) => clamp(progress(f, 44, 48) - progress(f, 98, 104));
export const panicJitter = (f: number) => flailAmount(f) + clamp(progress(f, 372, 374) - progress(f, 400, 404)) * 0.6;
const danceAmount = (f: number) => clamp(progress(f, EV.dance[0], EV.dance[0] + 4) - progress(f, EV.dance[1] - 6, EV.dance[1]));
const beckonAmount = (f: number) => clamp(progress(f, 774, 778) - progress(f, 808, 814));
const rubAmount = (f: number) => clamp(progress(f, 1204, 1208) - progress(f, 1228, 1234));

export type AntennaState = "head" | "hand" | "ada";
export type UmbrellaState = "none" | "closed" | "open" | "flipped" | "thrown";
export type BipState = {
  x: number;
  y: number;
  facing: number;
  body: Body;
  head: Head;
  arms: Arms & { ext: number };
  face: BipFace;
  blink: number;
  speech: Speech;
  walk: ReturnType<typeof walkPose>;
  antenna: AntennaState;
  antennaSwing: number;
  umbrella: UmbrellaState;
  umbrellaAge: number;
  wet: number;
  glow: number;
  turnAge: number;
};
const ANTENNA_KEYS: [number, AntennaState][] = [
  [0, "head"],
  [EV.antennaOff, "hand"],
  [EV.clip, "ada"],
];
const UMBRELLA_KEYS: [number, UmbrellaState][] = [
  [0, "none"],
  [EV.umbrellaPop, "closed"],
  [EV.umbrellaOpen, "open"],
  [EV.umbrellaFlip, "flipped"],
  [500, "thrown"],
  [536, "none"],
];
const bipHeadXSrc = (f: number) => bipX(f) + poseTrack(BIP_BODY, f).lean * 4 + noise1(f / 2, 3) * panicJitter(f) * 6;
const bipAntSwing = makeSpringResponse(bipHeadXSrc, { freq: 1.9, damping: 0.14, gain: 1.4, max: 34 });

const bipCache = new Map<number, BipState>();
export function getBip(f: number): BipState {
  const hit = bipCache.get(f);
  if (hit) return hit;
  const x = bipX(f);
  const speed = Math.abs(bipX(f + 0.5) - bipX(f - 0.5));
  const walk = walkPose(bipDist(f), speed, BIP_GAITS[bipGaitName(f)]);
  const facing = stepTrack(BIP_FACING, f);
  let turnAge = 99;
  for (const [kf] of BIP_FACING) if (kf <= f && kf > 0) turnAge = f - kf;
  const body = { ...poseTrack(BIP_BODY, f) };
  body.hop += walk.bob;
  body.lean += walk.lean;
  const head = { ...poseTrack(BIP_HEAD, f) };
  const arms = { ...poseTrack(BIP_ARMS, f) };
  arms.aF += walk.armSwing;
  arms.aB -= walk.armSwing;
  // panik: kol çırpma + titreme
  const fl = flailAmount(f);
  if (fl > 0) {
    arms.aF += Math.sin(f * 1.3) * 28 * fl;
    arms.aB += Math.sin(f * 1.3 + 1.7) * 28 * fl;
    arms.eF += Math.sin(f * 1.9) * 30 * fl;
    arms.eB -= Math.sin(f * 1.7) * 30 * fl;
    body.hop += Math.abs(Math.sin(f * 0.62)) * 16 * fl;
  }
  const pj = panicJitter(f);
  head.tilt += noise1(f / 1.5, 9) * 5 * pj;
  // zafer dansı
  const da = danceAmount(f);
  if (da > 0) {
    const t = (f - EV.dance[0]) / 24;
    body.lean += Math.sin(t * Math.PI * 2 * 1.5) * 12 * da;
    body.hop += Math.abs(Math.sin(t * Math.PI * 2 * 1.5)) * 22 * da;
    body.squash += Math.cos(t * Math.PI * 4 * 1.5) * 0.06 * da;
    arms.aF = lerp(arms.aF, 120 + Math.sin(t * Math.PI * 3) * 50, da);
    arms.aB = lerp(arms.aB, -120 + Math.sin(t * Math.PI * 3 + Math.PI) * 50, da);
    arms.eF = lerp(arms.eF, 40, da);
    arms.eB = lerp(arms.eB, -40, da);
    arms.hF = arms.hB = 1;
    head.tilt += Math.sin(t * Math.PI * 3) * 8 * da;
  }
  const bk = beckonAmount(f);
  if (bk > 0) arms.eF += Math.sin((f - 772) * 0.75) * 34 * bk;
  const rb = rubAmount(f);
  if (rb > 0) {
    arms.eF += Math.sin(f * 1.6) * 18 * rb;
    arms.eB += Math.sin(f * 1.6 + Math.PI) * 18 * rb;
  }
  body.squash += Math.sin(f / 18 + 1) * 0.01; // idle nefes
  const speech = speechAt("BIP", f);
  if (speech.speaking) {
    head.tilt += noise1(f / 5, 6) * 3 * speech.env;
    body.hop += speech.env * 3;
  }
  head.lookX += noise1(f / 28, 21) * 0.06;
  const face = { ...faceTrack(BIP_FACES, BIP_FACE_KEYS, f) };
  const umbrella = stepTrack(UMBRELLA_KEYS, f);
  let umbrellaAge = 0;
  for (const [kf] of UMBRELLA_KEYS) if (kf <= f) umbrellaAge = f - kf;
  const wet = clamp(0.55 + progress(f, 0, 140) * 0.45) * (1 - progress(f, 1300, 1420) * 0.7);
  const antenna = stepTrack(ANTENNA_KEYS, f);
  // anten ışığı: nabız + yakın plan parlaması
  const glow = 0.75 + Math.sin(f / 5) * 0.12 + pulse(f, 520, 572) * 0.6;
  const state: BipState = {
    x,
    y: BIP_FLOOR,
    facing,
    body,
    head,
    arms,
    face,
    blink: bipBlink(f),
    speech,
    walk,
    antenna,
    antennaSwing: bipAntSwing(f),
    umbrella,
    umbrellaAge,
    wet,
    glow,
    turnAge,
  };
  bipCache.set(f, state);
  return state;
}

export function bipMatrices(s: BipState) {
  const sx = 1 + s.body.squash;
  const sy = 1 - s.body.squash;
  const root = chain(T(s.x, s.y - s.body.hop), S(s.facing, 1), R(s.body.lean), S(sx, sy));
  const localTurn = s.head.turn * s.facing;
  const head = chain(root, Rp(s.head.tilt, 0, BIP.neckY));
  return { root, head, localTurn };
}
/** BİP'in ön kolunun (uzayabilen) el ucu — dünya uzayında */
export function bipHandWorld(s: BipState) {
  const m = bipMatrices(s);
  const L1 = BIP.upperArm * s.arms.ext;
  const L2 = BIP.foreArm * (s.arms.ext > 1.5 ? s.arms.ext * 0.9 : 1);
  const arm = chain(m.root, T(BIP.shoulderX, BIP.shoulderY), R(-s.arms.aF), T(0, L1), R(-s.arms.eF), T(0, L2 + 8));
  return apply(arm, 0, 0);
}
/** Antenin dünya uzayındaki yön vektörü (tabandan uca, birim) */
export function antennaDir(f: number) {
  const s = getBip(f);
  const m = bipMatrices(s);
  const mm = chain(m.head, Rp(s.antennaSwing * 0.3, 0, BIP.antennaBaseY));
  const b = apply(mm, 0, BIP.antennaBaseY);
  const t = apply(mm, 0, BIP.antennaTipY);
  const l = Math.hypot(t.x - b.x, t.y - b.y) || 1;
  return { x: (t.x - b.x) / l, y: (t.y - b.y) / l };
}
/** Anten ampulünün dünya konumu (bulutun takip ettiği ışık) */
export function antennaWorld(f: number) {
  const s = getBip(f);
  if (s.antenna === "head") {
    const m = bipMatrices(s);
    const p = apply(chain(m.head, Rp(s.antennaSwing, 0, BIP.antennaBaseY)), m.localTurn * -6, BIP.antennaTipY);
    return p;
  }
  if (s.antenna === "hand") {
    const h = bipHandWorld(s);
    return { x: h.x, y: h.y - 30 };
  }
  const b = adaBunWorld(f, 1);
  return { x: b.x, y: b.y - 44 };
}

// ═════════════════════════════ MİNİ BULUT ═════════════════════════════
const cloudFollow = makeFollower(
  (f) => {
    const st = getBip(f).antenna;
    if (st === "ada") {
      const h = adaHeadTopWorld(f);
      const a = antennaWorld(f);
      return { x: lerp(h.x, a.x, 0.3), y: Math.max(340, Math.min(h.y, a.y) - 115) };
    }
    const a = antennaWorld(f);
    if (st === "hand") return { x: a.x, y: 470 };
    // bulut, antenin gösterdiği yönde ~125 px ötede durur (dik dururken tam tepede)
    const u = antennaDir(f);
    // S7'de (Ada yanındayken) bulut Ada'nın başından yukarıda kalsın, yüzünü kapatmasın
    return { x: a.x + u.x * 100, y: Math.min(a.y + u.y * 125, f >= 1090 ? 470 : 600) };
  },
  (f) => {
    if (f >= EV.antennaOff && f < EV.clip) return { freq: 0.5, damping: 0.9 };
    if (f >= EV.clip && f < EV.cloudTurn[1] + 8) return { freq: 0.45, damping: 0.95 };
    return { freq: 0.95, damping: 0.42 };
  },
  { x: 1200, y: 975 - 266 - 125 },
);
const CLOUD_FACE_KEYS: FaceKey[] = [
  [0, "happy"],
  [EV.bipJump, "curious", 4],
  [60, "happy", 8],
  [EV.adaPress, "curious", 4],
  [EV.machineEnd, "happy", 6],
  [EV.cloudPuff[0], "puff", 4],
  [EV.umbrellaFlip, "joy", 3],
  [470, "happy", 6],
  [528, "joy", 6],
  [600, "happy", 8],
  [1012, "joy", 6],
  [EV.sneeze, "curious", 3],
  [1132, "happy", 8],
  [EV.cloudTurn[0], "sly", 6],
  [1338, "joy", 6],
];
const cloudBlink = makeBlinker(5.3, [EV.cloudTurn[0] - 2]);
const RAIN: Key[] = [
  [0, 1],
  [EV.cloudPuff[0], 1],
  [EV.cloudPuff[0] + 4, 0.2],
  [EV.cloudPuff[1] + 4, 0.2],
  [EV.umbrellaFlip, 1.35],
  [470, 1],
  [EV.cloudTurn[0] - 2, 1],
  [EV.cloudTurn[0] + 4, 0],
  [EV.rainOnAda - 2, 0],
  [EV.rainOnAda + 4, 1],
];
export type CloudState = { x: number; y: number; vx: number; face: CloudFace; blink: number; rain: number; puff: number; blow: number; bob: number; lookX: number; lookY: number };
const cloudCache = new Map<number, CloudState>();
export function getCloud(f: number): CloudState {
  const hit = cloudCache.get(f);
  if (hit) return hit;
  const p = cloudFollow(f);
  const bob = Math.sin(f / 13) * 6 + Math.sin(f / 7.3) * 2;
  const puff = clamp(progress(f, EV.cloudPuff[0], EV.cloudPuff[1], "out") - progress(f, EV.cloudPuff[1], EV.cloudPuff[1] + 6, "in"));
  const blow = pulse(f, EV.cloudPuff[1], EV.umbrellaFlip + 6);
  const a = antennaWorld(f);
  const lookX = clamp((a.x - p.x) / 120, -1, 1);
  const lookY = clamp((a.y - p.y) / 160, -1, 1);
  const s: CloudState = {
    x: p.x,
    y: p.y + bob,
    vx: p.vx,
    face: faceTrack(CLOUD_FACES, CLOUD_FACE_KEYS, f),
    blink: cloudBlink(f),
    rain: Math.max(0, track(RAIN, f)),
    puff,
    blow,
    bob,
    lookX,
    lookY,
  };
  cloudCache.set(f, s);
  return s;
}

// ═════════════════════════════ ÇİÇEK ═════════════════════════════
export const POT = { x: 1606, y: 958, soilY: 836, rimHalfW: 70 };
export function getPlant(f: number) {
  const rise = progress(f, EV.flowerRise[0], EV.flowerRise[1], "outBack");
  const bloom = progress(f, EV.flowerBloom[0], EV.flowerBloom[1], "outBackBig");
  const inhale = progress(f, 1080, EV.sneeze - 1, "inOut");
  const snap = progress(f, EV.sneeze - 1, EV.sneeze + 2, "out") * (1 - progress(f, EV.sneeze + 2, EV.sneeze + 22, "outElastic"));
  const sneezeLean = inhale * -16 * (1 - progress(f, EV.sneeze - 1, EV.sneeze + 1)) + snap * 22;
  return {
    droop: 1 - rise,
    health: progress(f, EV.flowerRise[0], EV.flowerRise[1] + 10),
    bloom,
    face: progress(f, EV.flowerBloom[1] - 6, EV.flowerBloom[1] + 6),
    inhale: inhale * (1 - progress(f, EV.sneeze - 1, EV.sneeze + 1)),
    sneezeLean,
    soilWet: progress(f, 902, 962),
    sway: Math.sin(f / 21) * (1.5 + 2 * rise),
  };
}

// ═════════════════════════════ BULUT MAKİNESİ ═════════════════════════════
export function getMachine(f: number) {
  const active = clamp(progress(f, EV.adaPress, EV.adaPress + 2) - progress(f, EV.machineEnd - 6, EV.machineEnd));
  const shake = active * (Math.sin(f * 2.7) * 3 + noise1(f, 2) * 2);
  return {
    active,
    shake,
    buttonDown: pulse(f, EV.adaPress - 1, EV.adaPress + 6),
    puff1: clamp((f - 238) / 26),
    puff2: clamp((f - 252) / 22),
    needle: active > 0 ? Math.sin(f * 1.1) * 60 : Math.sin(f / 20) * 10 - 20,
    ding: pulse(f, EV.machineEnd - 2, EV.machineEnd + 8),
  };
}

// ═════════════════════════════ KAMERA ═════════════════════════════
export type Cam = { x: number; y: number; z: number };
type CamKey = [number, number, number, number, ("hold" | "inOut" | "out" | "inOutSine")?];
const CAMERA: CamKey[] = [
  // S1: BİP yakın plan → geri açılış
  [0, 1200, 688, 2.6],
  [44, 1198, 690, 2.55, "inOutSine"],
  [140, 1120, 700, 1.72, "inOut"],
  // S2: Ada ve makine
  [144, 565, 650, 1.85, "hold"],
  [262, 560, 655, 1.97, "inOutSine"],
  [272, 560, 655, 1.97],
  [306, 905, 655, 1.32, "inOut"],
  [336, 915, 650, 1.3, "inOutSine"],
  // S3: kovalamaca — genel plan
  [372, 1090, 640, 1.18, "inOut"],
  [404, 1020, 645, 1.2, "inOut"],
  [500, 990, 650, 1.22, "inOutSine"],
  [522, 990, 650, 1.22],
  [550, 1085, 704, 3.5, "inOut"], // antene zoom
  // S4
  [578, 1080, 706, 3.5],
  [598, 1060, 800, 2.1, "inOut"],
  [EV.panToFlower[0], 1060, 800, 2.1],
  [EV.panToFlower[1], 1590, 795, 2.2, "inOut"],
  [EV.cutToAdaIdea, 800, 625, 2.15, "hold"],
  [744, 812, 632, 2.3, "inOutSine"],
  // S5
  [744, 1000, 690, 1.5, "hold"],
  [EV.bipTiptoe[0], 1010, 690, 1.5, "inOutSine"],
  [EV.bipTiptoe[1], 1380, 720, 1.6, "inOut"],
  [906, 1560, 690, 1.9, "inOut"],
  [958, 1600, 855, 2.5, "inOut"],
  // S6
  [966, 1600, 855, 2.5],
  [998, 1585, 735, 1.9, "inOut"],
  [EV.cutToWide, 1585, 735, 1.9],
  [EV.cutToWide, 1180, 640, 1.18, "hold"],
  [1100, 1300, 650, 1.32, "inOut"],
  // S7
  [1152, 1320, 672, 1.5, "inOut"],
  [1250, 1325, 660, 1.5, "inOutSine"],
  [1290, 1300, 640, 1.48, "inOutSine"],
  // S8
  [1320, 1290, 605, 1.38, "inOut"],
  [1400, 1290, 618, 1.42, "inOutSine"],
  [1440, 1240, 590, 1.18, "inOut"],
];
const SHAKES: [number, number][] = [
  [EV.bipLand, 5],
  [EV.adaPress + 2, 2.5],
  [EV.umbrellaFlip, 3],
  [EV.sneeze, 8],
  [EV.clip, 2],
];
export function getCamera(f: number): Cam {
  const ks = (i: 1 | 2 | 3): Key[] => CAMERA.map((k) => [k[0], k[i], (k[4] ?? "inOut") as never]);
  let x = track(ks(1), f);
  let y = track(ks(2), f);
  const z = track(ks(3), f);
  for (const [sf, amp] of SHAKES) {
    const d = f - sf;
    if (d >= 0 && d < 12) {
      const k = amp * Math.exp(-d / 3.5);
      x += noise1(f * 1.7, sf) * k * 2;
      y += noise1(f * 1.9, sf + 5) * k * 2;
    }
  }
  return { x, y, z };
}

// ═════════════════════════════ SES İÇİN ADIM İŞARETLERİ ═════════════════════════════
/** Ayak temas kareleri: yürüyüş döngüsünden türetilir, ses efektleri bunlara oturur */
export function footstepCues() {
  const ada = footContacts(adaDist, adaX, (f) => ADA_GAITS[adaGaitName(f)]).map((c) => ({ ...c, gait: adaGaitName(c.frame) }));
  const bip = footContacts(bipDist, bipX, (f) => BIP_GAITS[bipGaitName(f)]).map((c) => ({ ...c, gait: bipGaitName(c.frame) }));
  return { ada, bip };
}
