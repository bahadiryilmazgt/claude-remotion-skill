// BİP — ~50 cm sevimli robot. Katmanlar: arka kol, bacaklar, gövde, boyun, kafa (kulak cıvataları,
// kafa kabuğu, mavi yüz paneli, LED ifadeler, anten), ön kol (teleskopik), şemsiye, ıslaklık.
import React from "react";
import { C, LINE_W } from "../../theme/palette";
import { BipState } from "../../timeline/performance";
import { BIP } from "../geometry";
import { Limb, dirOf, add, P } from "../parts";
import { BipFaceLayer } from "./BipFace";
import { Antenna } from "./Antenna";
import { Umbrella } from "./Umbrella";

const RobotHand: React.FC<{ kind: number }> = ({ kind }) => {
  const k = Math.round(kind);
  const st = { stroke: C.line, strokeWidth: LINE_W * 0.8, strokeLinejoin: "round" as const };
  return (
    <g>
      <rect x={-8} y={-2} width={16} height={8} rx={3} fill={C.joint} {...st} />
      {k === 3 ? (
        <g>
          <path d="M-9,6 C-14,14 -12,22 -6,22 C-4,16 -4,12 -2,8 Z" fill={C.bip} {...st} />
          <path d="M-3,8 C-3,18 0,24 4,24 C7,22 6,14 3,8 Z" fill={C.bip} {...st} />
          <path d="M3,7 C8,13 12,18 14,16 C15,12 11,8 8,5 Z" fill={C.bip} {...st} />
        </g>
      ) : k === 4 ? (
        <g>
          <circle cx={0} cy={13} r={10} fill={C.bip} {...st} />
          <path d="M6,8 C10,0 10,-8 6,-10 C2,-10 2,-2 2,6 Z" fill={C.bip} {...st} />
        </g>
      ) : (
        <circle cx={0} cy={13} r={10} fill={C.bip} {...st} />
      )}
    </g>
  );
};

const RobotArm: React.FC<{ a: number; e: number; ext: number; hand: number; side: number; sh: number; holdAntenna?: boolean; glow: number }> = ({
  a,
  e,
  ext,
  hand,
  side,
  sh,
  holdAntenna,
  glow,
}) => {
  const s: P = { x: side * BIP.shoulderX, y: BIP.shoulderY };
  const L1 = BIP.upperArm * ext;
  const L2 = BIP.foreArm * (ext > 1.5 ? ext * 0.9 : 1);
  const el = add(s, dirOf(a), L1);
  const wr = add(el, dirOf(a + e), L2);
  const tele = ext > 1.15;
  const fill = side < 0 ? C.bipShade : C.bip;
  return (
    <g>
      {tele ? (
        <>
          <Limb pts={[s, el, wr]} w={8} fill={C.chrome} sh={sh} />
          <Limb pts={[s, add(s, dirOf(a), 20)]} w={15} fill={fill} shade={C.bipShade} sh={sh} />
          <Limb pts={[add(wr, dirOf(a + e), -18), wr]} w={14} fill={fill} shade={C.bipShade} sh={sh} />
          {/* teleskop halkaları */}
          {[0.35, 0.6, 0.82].map((k) => {
            const p = add(s, dirOf(a), L1 * k);
            return <circle key={k} cx={p.x} cy={p.y} r={6} fill={C.joint} stroke={C.line} strokeWidth={2.5} />;
          })}
        </>
      ) : (
        <Limb pts={[s, el, wr]} w={15} fill={fill} shade={C.bipShade} sh={sh} />
      )}
      <circle cx={el.x} cy={el.y} r={6.5} fill={C.joint} stroke={C.line} strokeWidth={3} />
      <g transform={`translate(${wr.x},${wr.y}) rotate(${-(a + e)})`}>
        <RobotHand kind={hand} />
      </g>
      {holdAntenna ? (
        <g transform={`translate(${wr.x},${wr.y + 4})`}>
          <Antenna glow={glow} />
        </g>
      ) : null}
      <circle cx={s.x} cy={s.y} r={9} fill={C.joint} stroke={C.line} strokeWidth={LINE_W * 0.8} />
    </g>
  );
};

export const bipWrist = (aF: number, eF: number, ext: number): P => {
  const s: P = { x: BIP.shoulderX, y: BIP.shoulderY };
  const el = add(s, dirOf(aF), BIP.upperArm * ext);
  return add(el, dirOf(aF + eF), BIP.foreArm * (ext > 1.5 ? ext * 0.9 : 1));
};

export const CharacterBip: React.FC<{ s: BipState; frame: number; id?: string }> = ({ s, frame, id = "bip" }) => {
  const sh = s.facing;
  const sx = 1 + s.body.squash;
  const sy = 1 - s.body.squash;
  const localTurn = s.head.turn * s.facing;
  const lookX = s.head.lookX * s.facing;
  const w = s.walk;
  const turnPop = s.turnAge < 4 ? (1 - s.turnAge / 4) * 0.1 : 0;
  const leg = (side: number, ang: number, lift: number) => {
    const hip: P = { x: side * BIP.hipX, y: BIP.hipY };
    const ankle = add(hip, dirOf(ang), BIP.leg);
    return (
      <g>
        <Limb pts={[hip, ankle]} w={12} fill={C.joint} shade={C.jointShade} sh={sh} />
        <g transform={`translate(${ankle.x},${ankle.y - lift}) rotate(${-lift})`}>
          <path d="M-16,4 C-18,-8 -6,-12 6,-11 C16,-10 22,-4 22,4 Q22,10 16,10 L-12,10 Q-17,10 -16,4 Z" fill={side < 0 ? C.jointShade : C.foot} stroke={C.line} strokeWidth={LINE_W} strokeLinejoin="round" />
          <path d="M-12,7 L18,7" stroke={C.chrome} strokeWidth={2} opacity={0.6} />
        </g>
      </g>
    );
  };
  const holdAntenna = s.antenna === "hand";
  const wr = bipWrist(s.arms.aF, s.arms.eF, s.arms.ext);
  const umbrella = s.umbrella;
  return (
    <g transform={`translate(${s.x},${s.y - s.body.hop}) scale(${s.facing},1) rotate(${s.body.lean}) scale(${sx - turnPop},${sy + turnPop})`}>
      <RobotArm a={s.arms.aB} e={s.arms.eB} ext={1} hand={s.arms.hB} side={-1} sh={sh} glow={s.glow} />
      {leg(-1, w.hipB, w.liftB)}
      {leg(1, w.hipF, w.liftF)}
      {/* gövde */}
      <path
        d="M-40,-120 Q0,-128 40,-120 Q52,-112 51,-80 Q50,-38 0,-33 Q-50,-38 -51,-80 Q-52,-112 -40,-120 Z"
        fill={C.bip}
        stroke={C.line}
        strokeWidth={LINE_W}
        strokeLinejoin="round"
      />
      <g transform={`scale(${sh},1)`}>
        <path d="M30,-118 Q50,-110 49,-80 Q48,-44 14,-36 Q40,-56 38,-82 Q37,-104 30,-118 Z" fill={C.bipShade} />
        <path d="M-34,-112 Q-44,-100 -44,-84" stroke={C.bipHi} strokeWidth={5} fill="none" strokeLinecap="round" />
      </g>
      <rect x={-23} y={-106} width={46} height={40} rx={10} fill={C.bipHi} stroke={C.line} strokeWidth={3} />
      <path d="M-2,-92 C-2,-98 -10,-98 -10,-92 C-10,-86 -2,-82 0,-79 C2,-82 10,-86 10,-92 C10,-98 2,-98 2,-92 Z" fill={C.chest} stroke={C.line} strokeWidth={2} opacity={0.75 + 0.25 * Math.sin(frame / 4)} />
      <path d="M-15,-74 L-5,-74 M-15,-70 L-5,-70 M5,-74 L15,-74" stroke={C.joint} strokeWidth={2.5} strokeLinecap="round" />
      <path d="M-46,-56 Q0,-48 46,-56" stroke={C.bipShade} strokeWidth={3} fill="none" />
      {/* boyun */}
      <rect x={-15} y={-131} width={30} height={14} rx={5} fill={C.joint} stroke={C.line} strokeWidth={3} />
      {/* KAFA */}
      <g transform={`rotate(${s.head.tilt},0,${BIP.neckY})`}>
        <circle cx={-70 - localTurn * 6} cy={-172} r={12} fill={C.joint} stroke={C.line} strokeWidth={LINE_W * 0.8} />
        <circle cx={70 - localTurn * 6} cy={-172} r={12} fill={C.joint} stroke={C.line} strokeWidth={LINE_W * 0.8} />
        <circle cx={-70 - localTurn * 6} cy={-172} r={4.5} fill={C.chrome} />
        <circle cx={70 - localTurn * 6} cy={-172} r={4.5} fill={C.chrome} />
        <rect x={-68} y={-224} width={136} height={104} rx={34} fill={C.bip} stroke={C.line} strokeWidth={LINE_W} />
        <g transform={`scale(${sh},1)`}>
          <path d="M44,-222 Q66,-218 67,-190 L67,-152 Q66,-124 42,-121 Q58,-140 58,-170 Q58,-206 44,-222 Z" fill={C.bipShade} />
          <path d="M-46,-216 Q-60,-210 -62,-196" stroke={C.bipHi} strokeWidth={6} fill="none" strokeLinecap="round" />
        </g>
        {/* yüz paneli */}
        <g transform={`translate(${localTurn * 8},0)`}>
          <defs>
            <linearGradient id={`${id}-panel`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor={C.panel} />
              <stop offset="1" stopColor={C.panelDeep} />
            </linearGradient>
            <clipPath id={`${id}-pclip`}>
              <rect x={-54} y={-208} width={108} height={72} rx={26} />
            </clipPath>
          </defs>
          <rect x={-54} y={-208} width={108} height={72} rx={26} fill={`url(#${id}-panel)`} stroke={C.line} strokeWidth={LINE_W} />
          <rect x={-50} y={-204} width={100} height={64} rx={23} fill="none" stroke={C.panelRim} strokeWidth={2.5} opacity={0.8} />
          <g clipPath={`url(#${id}-pclip)`}>
            <BipFaceLayer
              id={id}
              face={s.face}
              blink={s.blink}
              turn={localTurn}
              lookX={lookX}
              lookY={s.head.lookY}
              speaking={s.speech.speaking}
              env={s.speech.env}
              shape={s.speech.shape}
              frame={frame}
            />
            <path d="M-46,-196 L-30,-206 L-4,-206 L-40,-150 L-50,-160 Z" fill={C.white} opacity={0.08} />
          </g>
        </g>
        {/* anten soketi */}
        <rect x={-10} y={-230} width={20} height={9} rx={3} fill={C.joint} stroke={C.line} strokeWidth={3} />
        {s.antenna === "head" ? (
          <g transform={`translate(${-localTurn * 6},${BIP.antennaBaseY}) rotate(${s.antennaSwing})`}>
            <Antenna glow={s.glow} />
          </g>
        ) : null}
        {/* ter damlası */}
        {s.face.sweat > 0.05 ? (
          <path
            d="M60,-226 q-9,15 0,20 q9,-5 0,-20 Z"
            fill={C.drop}
            stroke={C.dropLine}
            strokeWidth={2.5}
            opacity={s.face.sweat}
            transform={`translate(0,${(frame % 20) * 0.6 * s.face.sweat})`}
          />
        ) : null}
        {/* ıslaklık: kafada damlacıklar ve süzülen damla */}
        {s.wet > 0.05 ? (
          <g opacity={s.wet}>
            <ellipse cx={-30} cy={-221} rx={6} ry={3} fill={C.drop} opacity={0.8} />
            <ellipse cx={22} cy={-222} rx={5} ry={2.5} fill={C.drop} opacity={0.8} />
            <path
              d={`M-62,${-200 + ((frame * 2.1) % 60)} q-4,8 0,11 q4,-3 0,-11 Z`}
              fill={C.drop}
              stroke={C.dropLine}
              strokeWidth={1.5}
            />
          </g>
        ) : null}
      </g>
      {/* ÖN KOL */}
      <RobotArm a={s.arms.aF} e={s.arms.eF} ext={s.arms.ext} hand={s.arms.hF} side={1} sh={sh} holdAntenna={holdAntenna} glow={s.glow} />
      {umbrella !== "none" ? (
        <g transform={`translate(${wr.x},${wr.y + 10})`}>
          <Umbrella state={umbrella} age={s.umbrellaAge} frame={frame} />
        </g>
      ) : null}
    </g>
  );
};
