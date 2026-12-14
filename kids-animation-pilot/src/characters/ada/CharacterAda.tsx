// ADA — katmanlı 2B karakter. Parçalar: arka kol, bacaklar, gövde (tişört + tulum),
// kafa (arka saç, topuzlar, kulaklar, yüz, kâkül, yüz katmanı), ön kol, aksesuarlar.
import React from "react";
import { C, LINE_W } from "../../theme/palette";
import { AdaState } from "../../timeline/performance";
import { ADA } from "../geometry";
import { Limb, Hand, dirOf, add, P } from "../parts";
import { AdaFaceLayer } from "./AdaFace";
import { Antenna } from "../bip/Antenna";

const L1 = ADA.thigh;
const L2 = ADA.shin;

const legFK = (hipX: number, a: number, knee: number) => {
  const hip = { x: hipX, y: ADA.hipY };
  const kneeP = add(hip, dirOf(a), L1);
  const ankle = add(kneeP, dirOf(a - knee), L2);
  return { hip, knee: kneeP, ankle };
};

const Shoe: React.FC<{ p: P; lift: number }> = ({ p, lift }) => (
  <g transform={`translate(${p.x},${p.y - 2}) rotate(${-lift * 0.6})`}>
    <path
      d="M-17,4 C-19,-14 -8,-22 6,-20 C20,-18 36,-10 38,0 L38,6 L-17,6 Z"
      fill={C.shoe}
      stroke={C.line}
      strokeWidth={LINE_W}
      strokeLinejoin="round"
    />
    <path d="M14,-18 C26,-14 34,-8 36,-1" stroke={C.shoeShade} strokeWidth={5} fill="none" strokeLinecap="round" />
    <path d="M-19,2 L40,2 L40,10 Q40,14 36,14 L-15,14 Q-19,14 -19,10 Z" fill={C.sole} stroke={C.line} strokeWidth={LINE_W} strokeLinejoin="round" />
    <path d="M0,-16 l8,4 M4,-19 l8,4" stroke={C.sole} strokeWidth={3} strokeLinecap="round" />
  </g>
);

const Leg: React.FC<{ hipX: number; a: number; knee: number; lift: number; sh: number }> = ({ hipX, a, knee, lift, sh }) => {
  const { hip, knee: k, ankle } = legFK(hipX, a, knee);
  // paça (kıvrık) ayak bileği üstünde
  const cuffTop = add(ankle, dirOf(a - knee), -16);
  return (
    <g>
      <Limb pts={[hip, k, ankle]} w={40} fill={C.overall} shade={C.overallShade} sh={sh} />
      <Limb pts={[cuffTop, add(ankle, dirOf(a - knee), -2)]} w={46} fill={C.overallHi} sh={sh} />
      <Limb pts={[add(ankle, dirOf(a - knee), -2), add(ankle, dirOf(a - knee), 6)]} w={18} fill={C.skin} sh={sh} />
      <Shoe p={add(ankle, dirOf(a - knee), 12)} lift={lift} />
    </g>
  );
};

const Arm: React.FC<{ sx: number; sy: number; a: number; e: number; hand: number; sh: number; back: boolean }> = ({
  sx,
  sy,
  a,
  e,
  hand,
  sh,
  back,
}) => {
  const s = { x: sx, y: sy };
  const el = add(s, dirOf(a), ADA.upperArm);
  const wr = add(el, dirOf(a + e), ADA.foreArm);
  const sleeveEnd = add(s, dirOf(a), 30);
  const skin = back ? C.skinShade : C.skin;
  return (
    <g>
      <Limb pts={[s, el, wr]} w={22} fill={skin} shade={back ? C.skinDeep : C.skinShade} sh={sh} />
      <g transform={`translate(${wr.x},${wr.y}) rotate(${-(a + e)})`}>
        <Hand kind={hand} fill={skin} shade={C.skinDeep} flipThumb={!back} />
      </g>
      <Limb pts={[s, sleeveEnd]} w={36} fill={back ? C.shirtShade : C.shirt} shade={C.shirtShade} sh={sh} />
    </g>
  );
};

export const CharacterAda: React.FC<{ s: AdaState; id?: string }> = ({ s, id = "ada" }) => {
  const sh = s.facing; // yerel gölge tarafı: ışık her zaman sol-üstten
  const w = s.walk;
  const legF = legFK(ADA.hipX, w.hipF, w.kneeF);
  const legB = legFK(-ADA.hipX, w.hipB, w.kneeB);
  const lowest = Math.max(legF.ankle.y, legB.ankle.y);
  const ground = (ADA.hipY + L1 + L2 - lowest) * w.moving;
  const sx = 1 + s.body.squash;
  const sy = 1 - s.body.squash;
  const localTurn = s.head.turn * s.facing;
  const lookX = s.head.lookX * s.facing;
  const turnPop = s.turnAge < 4 ? (1 - s.turnAge / 4) * 0.08 : 0;
  const bend = s.body.bend * 50;
  const bunDX = localTurn * 10;
  const bunR = ADA.bunR;
  const bun = (side: number) => {
    const bx = side * ADA.bunX + bunDX;
    return (
      <g transform={`rotate(${s.bunSwing * (side > 0 ? 1 : 0.8)}, ${bx}, ${ADA.bunY + 24}) translate(0, ${-s.bunBounce})`}>
        <circle cx={bx} cy={ADA.bunY} r={bunR} fill={C.hair} stroke={C.line} strokeWidth={LINE_W} />
        <path
          d={`M${bx - 16},${ADA.bunY - 6} C${bx - 10},${ADA.bunY - 22} ${bx + 14},${ADA.bunY - 20} ${bx + 16},${ADA.bunY - 4} M${bx - 8},${ADA.bunY + 6} C${bx - 4},${ADA.bunY - 6} ${bx + 10},${ADA.bunY - 4} ${bx + 8},${ADA.bunY + 8}`}
          stroke={C.hairHi}
          strokeWidth={3.5}
          fill="none"
          strokeLinecap="round"
        />
        <ellipse cx={bx - side * 4} cy={ADA.bunY + 26} rx={17} ry={7} fill={C.scrunchie} stroke={C.line} strokeWidth={LINE_W * 0.8} />
      </g>
    );
  };
  return (
    <g
      transform={`translate(${s.x},${s.y - s.body.hop}) scale(${s.facing},1) rotate(${s.body.lean}) scale(${sx - turnPop},${sy + turnPop})`}
    >
      <g transform={`translate(0,${ground})`}>
        {/* ARKA KOL */}
        <g transform={`rotate(${bend},0,${ADA.hipY})`}>
          <Arm sx={-ADA.shoulderX} sy={ADA.shoulderY} a={s.arms.aB} e={s.arms.eB} hand={s.arms.hB} sh={sh} back />
        </g>
        {/* BACAKLAR */}
        <Leg hipX={-ADA.hipX} a={w.hipB} knee={w.kneeB} lift={w.liftB} sh={sh} />
        <Leg hipX={ADA.hipX} a={w.hipF} knee={w.kneeF} lift={w.liftF} sh={sh} />
        {/* GÖVDE */}
        <g transform={`rotate(${bend},0,${ADA.hipY})`}>
          {/* tulum alt kısmı */}
          <path d="M-56,-212 L56,-212 L58,-166 Q30,-150 0,-158 Q-30,-150 -58,-166 Z" fill={C.overall} stroke={C.line} strokeWidth={LINE_W} strokeLinejoin="round" />
          {/* tişört */}
          <path
            d="M-44,-306 C-20,-314 20,-314 44,-306 C58,-302 62,-288 60,-272 L56,-204 L-56,-204 L-60,-272 C-62,-288 -58,-302 -44,-306 Z"
            fill={C.shirt}
            stroke={C.line}
            strokeWidth={LINE_W}
            strokeLinejoin="round"
          />
          <g transform={`scale(${sh},1)`}>
            <path d="M34,-304 C52,-300 58,-290 56,-272 L52,-208 L38,-208 Q46,-262 34,-304 Z" fill={C.shirtShade} />
          </g>
          {/* yaka */}
          <path d="M-18,-309 Q0,-294 18,-309" stroke={C.line} strokeWidth={LINE_W * 0.8} fill={C.shirtShade} strokeLinecap="round" />
          {/* tulum göğüslüğü */}
          <path d="M-36,-262 Q-36,-268 -30,-268 L30,-268 Q36,-268 36,-262 L40,-206 L-40,-206 Z" fill={C.overall} stroke={C.line} strokeWidth={LINE_W} strokeLinejoin="round" />
          <g transform={`scale(${sh},1)`}>
            <path d="M22,-266 L30,-266 Q34,-266 34,-260 L38,-210 L26,-210 Z" fill={C.overallShade} />
          </g>
          {/* askılar */}
          <path d="M-28,-266 L-40,-306 M28,-266 L40,-306" stroke={C.line} strokeWidth={14} strokeLinecap="round" />
          <path d="M-28,-266 L-40,-306 M28,-266 L40,-306" stroke={C.overall} strokeWidth={8} strokeLinecap="round" />
          <circle cx={-28} cy={-262} r={6} fill={C.button} stroke={C.line} strokeWidth={3} />
          <circle cx={28} cy={-262} r={6} fill={C.button} stroke={C.line} strokeWidth={3} />
          {/* cep + kalem (mucit detayı) */}
          <path d="M12,-256 L18,-282" stroke={C.line} strokeWidth={9} strokeLinecap="round" />
          <path d="M12,-256 L18,-282" stroke={C.button} strokeWidth={5} strokeLinecap="round" />
          <circle cx={18.5} cy={-283} r={3.5} fill={C.pink} stroke={C.line} strokeWidth={2} />
          <path d="M-18,-250 L18,-250 L16,-226 Q0,-222 -16,-226 Z" fill={C.overallHi} stroke={C.line} strokeWidth={3} strokeLinejoin="round" />
          <path d="M-14,-246 L14,-246" stroke={C.overallShade} strokeWidth={2} strokeDasharray="3 3" />
          <path d="M-54,-208 L54,-208" stroke={C.overallShade} strokeWidth={3} />
          {/* boyun */}
          <rect x={-11} y={-318} width={22} height={16} fill={C.skinShade} />
          {/* KAFA */}
          <g transform={`rotate(${s.head.tilt},0,${ADA.headPivotY}) translate(${localTurn * 6},0)`}>
            {/* arka saç */}
            <path
              d="M-90,-396 C-96,-470 -44,-502 0,-500 C44,-502 96,-470 90,-396 C88,-376 80,-364 70,-362 L-70,-362 C-80,-364 -88,-376 -90,-396 Z"
              fill={C.hairShade}
              stroke={C.line}
              strokeWidth={LINE_W}
              strokeLinejoin="round"
            />
            {bun(-1)}
            {bun(1)}
            {/* kulaklar */}
            <ellipse cx={-80 - localTurn * 8} cy={-380} rx={11} ry={15} fill={C.skin} stroke={C.line} strokeWidth={LINE_W} />
            <ellipse cx={80 - localTurn * 8} cy={-380} rx={11} ry={15} fill={C.skin} stroke={C.line} strokeWidth={LINE_W} />
            {/* yüz */}
            <path
              d="M0,-462 C48,-462 82,-436 82,-392 C82,-348 56,-312 0,-310 C-56,-312 -82,-348 -82,-392 C-82,-436 -48,-462 0,-462 Z"
              fill={C.skin}
              stroke={C.line}
              strokeWidth={LINE_W}
              strokeLinejoin="round"
            />
            <g transform={`scale(${sh},1)`}>
              <path d="M58,-430 C76,-414 82,-396 80,-376 C76,-346 58,-322 30,-314 C58,-336 70,-370 58,-430 Z" fill={C.skinShade} opacity={0.9} />
            </g>
            <ellipse cx={localTurn * 10} cy={-426} rx={70} ry={10} fill={C.skinShade} opacity={0.6} />
            <AdaFaceLayer
              id={id}
              face={s.face}
              blink={s.blink}
              turn={localTurn}
              lookX={lookX}
              lookY={s.head.lookY}
              shape={s.speech.shape}
              speaking={s.speech.speaking}
              env={s.speech.env}
              wet={s.wet}
            />
            {/* kâkül (yana taranmış) */}
            <g transform={`translate(${localTurn * 8},0)`}>
              <path
                d="M-86,-394 C-90,-452 -50,-474 0,-474 C52,-474 90,-452 86,-394 C80,-410 70,-420 60,-418 C58,-432 44,-438 32,-430 C20,-446 -4,-448 -16,-432 C-32,-446 -56,-438 -60,-418 C-70,-424 -82,-412 -86,-394 Z"
                fill={C.hair}
                stroke={C.line}
                strokeWidth={LINE_W}
                strokeLinejoin="round"
              />
              <path d="M-56,-456 C-36,-468 -8,-470 12,-466" stroke={C.hairHi} strokeWidth={6} fill="none" strokeLinecap="round" />
              <path d="M-30,-436 C-20,-452 -2,-456 10,-452 M30,-432 C38,-446 54,-448 62,-440" stroke={C.hairShade} strokeWidth={3} fill="none" strokeLinecap="round" />
            </g>
            {/* ıslaklık damlaları */}
            {s.wet > 0.05 ? (
              <g opacity={s.wet}>
                <path d="M-40,-470 q-4,8 0,12 q4,-4 0,-12 Z" fill={C.drop} stroke={C.dropLine} strokeWidth={1.5} />
                <path d="M36,-462 q-4,8 0,12 q4,-4 0,-12 Z" fill={C.drop} stroke={C.dropLine} strokeWidth={1.5} />
                <path d="M-64,-350 q-4,9 0,13 q4,-4 0,-13 Z" fill={C.drop} stroke={C.dropLine} strokeWidth={1.5} />
              </g>
            ) : null}
            {s.hasAntenna ? (
              <g transform={`translate(${ADA.bunX * s.facing + bunDX},${ADA.bunY - 26 - s.bunBounce}) rotate(${s.bunSwing * 1.4})`}>
                <Antenna glow={1} clip />
              </g>
            ) : null}
          </g>
          {/* ÖN KOL */}
          <Arm sx={ADA.shoulderX} sy={ADA.shoulderY} a={s.arms.aF} e={s.arms.eF} hand={s.arms.hF} sh={sh} back={false} />
        </g>
      </g>
    </g>
  );
};
