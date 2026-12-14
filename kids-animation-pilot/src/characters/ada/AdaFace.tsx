// Ada'nın yüz katmanı: gözler, kapaklar, kaşlar, ağız (viseme), çiller, yanak.
import React from "react";
import { C, LINE_W } from "../../theme/palette";
import { AdaFace } from "../../animation/FacialExpressions";
import { MouthShape } from "../../animation/TalkingAnimation";
import { clamp, lerp } from "../../animation/easing";

const EYE_RX = 16;
const EYE_RY = 20;

const Eye: React.FC<{
  id: string;
  cx: number;
  cy: number;
  sx: number;
  face: AdaFace;
  blink: number;
  lookX: number;
  lookY: number;
  inner: number; // iç köşe yönü (+1: +x)
  wet: number;
}> = ({ id, cx, cy, sx, face, blink, lookX, lookY, inner }) => {
  const closure = clamp(Math.max(face.lidTop, blink));
  const lidY = -EYE_RY - 4 + (EYE_RY * 2 + 6) * closure;
  const lidAng = -clamp(face.browAng * 0.6, -14, 14) * inner;
  const bot = clamp(face.lidBot * (1 - blink));
  const botY = EYE_RY + 6 - bot * 24;
  const ix = lookX * 6.5;
  const iy = lookY * 6;
  const clip = `${id}-clip`;
  return (
    <g transform={`translate(${cx},${cy}) scale(${sx * face.eyeScale},${face.eyeScale})`}>
      <defs>
        <clipPath id={clip}>
          <ellipse cx={0} cy={0} rx={EYE_RX} ry={EYE_RY} />
        </clipPath>
      </defs>
      <ellipse cx={0} cy={0} rx={EYE_RX} ry={EYE_RY} fill={C.white} />
      <g clipPath={`url(#${clip})`}>
        <ellipse cx={0} cy={-EYE_RY} rx={EYE_RX} ry={6} fill="#DCE6F2" opacity={0.8} />
        <g transform={`translate(${ix},${iy})`}>
          <circle r={12.5} fill={C.iris} />
          <circle r={12.5} cy={2} fill={C.irisHi} opacity={0.45} />
          <circle r={9.5} fill={C.iris} />
          <circle r={6.2 * face.pupil} fill={C.pupil} />
          <circle cx={-4.5} cy={-5} r={4.2} fill={C.white} />
          <circle cx={4} cy={4.5} r={1.9} fill={C.white} />
        </g>
        {/* üst kapak */}
        <g transform={`rotate(${lidAng})`}>
          <rect x={-EYE_RX - 6} y={-EYE_RY - 30} width={EYE_RX * 2 + 12} height={lidY + EYE_RY + 30} fill={C.skin} />
          {closure > 0.04 ? <rect x={-EYE_RX - 6} y={lidY - 4} width={EYE_RX * 2 + 12} height={4} fill={C.skinShade} /> : null}
        </g>
        {/* alt kapak (gülen göz) */}
        {bot > 0.02 ? <ellipse cx={0} cy={botY + 16} rx={EYE_RX + 8} ry={20} fill={C.skin} /> : null}
      </g>
      <ellipse cx={0} cy={0} rx={EYE_RX} ry={EYE_RY} fill="none" stroke={C.line} strokeWidth={LINE_W * 0.8} />
      {closure > 0.04 ? (
        <g transform={`rotate(${lidAng})`}>
          <path
            d={`M${-EYE_RX - 1},${Math.min(lidY, EYE_RY * 0.6)} Q0,${lidY + 3 * closure} ${EYE_RX + 1},${Math.min(lidY, EYE_RY * 0.6)}`}
            stroke={C.line}
            strokeWidth={LINE_W * 0.9}
            fill="none"
            strokeLinecap="round"
          />
        </g>
      ) : null}
      {bot > 0.02 ? (
        <path d={`M${-EYE_RX + 2},${botY - 2} Q0,${botY - 9} ${EYE_RX - 2},${botY - 2}`} stroke={C.line} strokeWidth={2.4} fill="none" strokeLinecap="round" />
      ) : null}
      {/* kirpikler (dış köşe) */}
      <g transform={`rotate(${lidAng})`}>
        <path
          d={`M${-inner * (EYE_RX - 3)},${Math.min(lidY, EYE_RY - 4) - 1} l${-inner * 8},-6 M${-inner * (EYE_RX - 7)},${Math.min(lidY, EYE_RY - 4) - 4} l${-inner * 6},-8`}
          stroke={C.line}
          strokeWidth={3}
          strokeLinecap="round"
        />
      </g>
    </g>
  );
};

/** Ağız: viseme şekli + ifade */
export const AdaMouth: React.FC<{ id: string; shape: MouthShape; face: AdaFace; speaking: boolean; env: number }> = ({
  id,
  shape,
  face,
  speaking,
}) => {
  const exprOpen = speaking ? face.mouthOpen * 0.25 : face.mouthOpen;
  const open = clamp(shape.open * (speaking ? 1 : 0) + exprOpen);
  const round = speaking ? shape.round : 0;
  const width = speaking ? shape.width : 0.55;
  const smile = face.smile;
  const pout = face.pout * (speaking ? 0.3 : 1);
  const hw = (7 + 15 * width * (1 - 0.5 * round) + Math.max(0, smile) * 5 - pout * 5) * (1 - pout * 0.2);
  const h = open * 24;
  const cy = -smile * 5;
  if (h < 2.2) {
    // kapalı ağız: gülümseme / somurtma çizgisi
    const dip = smile * 9 - pout * 3;
    return (
      <g>
        <path
          d={`M${-hw},${cy} Q0,${cy + dip} ${hw},${cy}`}
          stroke={C.line}
          strokeWidth={LINE_W * 0.95}
          fill="none"
          strokeLinecap="round"
        />
        {smile > 0.4 ? (
          <path d={`M${-hw - 3},${cy - 3} q2,3 4,2 M${hw + 3},${cy - 3} q-2,3 -4,2`} stroke={C.line} strokeWidth={2.4} fill="none" strokeLinecap="round" />
        ) : null}
        {pout > 0.3 ? <path d={`M${-hw * 0.6},${cy + 6} Q0,${cy + 10} ${hw * 0.6},${cy + 6}`} stroke={C.skinDeep} strokeWidth={2.5} fill="none" strokeLinecap="round" /> : null}
      </g>
    );
  }
  const top = -h * 0.28 + cy * 0.4;
  const bottom = h + Math.max(0, smile) * 5;
  const d = `M${-hw},${cy} C${-hw * 0.55},${top} ${hw * 0.55},${top} ${hw},${cy} C${hw * (0.75 - round * 0.15)},${bottom} ${-hw * (0.75 - round * 0.15)},${bottom} ${-hw},${cy} Z`;
  const clip = `${id}-m`;
  const teeth = speaking ? shape.teeth : Math.max(0, smile) * 0.8;
  const tongue = speaking ? shape.tongue : 0.5;
  return (
    <g>
      <defs>
        <clipPath id={clip}>
          <path d={d} />
        </clipPath>
      </defs>
      <path d={d} fill={C.mouth} />
      <g clipPath={`url(#${clip})`}>
        {teeth > 0.05 ? <rect x={-hw} y={top - 4} width={hw * 2} height={6 + 4 * teeth} fill={C.white} opacity={clamp(teeth * 1.5)} /> : null}
        {shape.bite > 0.1 && speaking ? <rect x={-hw} y={bottom - 6} width={hw * 2} height={8} fill={C.skin} /> : null}
        <ellipse cx={0} cy={bottom + 2} rx={hw * 0.7} ry={6 + h * 0.22 * (0.5 + tongue * 0.5)} fill={C.tongue} />
      </g>
      <path d={d} fill="none" stroke={C.line} strokeWidth={LINE_W * 0.9} strokeLinejoin="round" />
    </g>
  );
};

export const AdaFaceLayer: React.FC<{
  id: string;
  face: AdaFace;
  blink: number;
  turn: number;
  lookX: number;
  lookY: number;
  shape: MouthShape;
  speaking: boolean;
  env: number;
  wet: number;
}> = ({ id, face, blink, turn, lookX, lookY, shape, speaking, env }) => {
  const t = clamp(turn, -0.75, 0.75);
  const ex = 30;
  const ey = -384;
  const sxL = t > 0 ? 1 - t * 0.28 : 1;
  const sxR = t < 0 ? 1 + t * 0.28 : 1;
  const fx = t * 20;
  const browY = ey - 34 - face.browY;
  const brow = (side: number) => {
    const cx = side * ex + fx;
    const asym = side > 0 ? face.browAsym : 0;
    const ang = face.browAng * side;
    return (
      <g transform={`translate(${cx},${browY - asym}) rotate(${ang})`}>
        <path d="M-15,3 Q0,-6 15,2" stroke={C.hair} strokeWidth={7} fill="none" strokeLinecap="round" />
      </g>
    );
  };
  return (
    <g>
      {/* yanaklar + çiller */}
      <ellipse cx={-48 + fx * 0.9} cy={-352} rx={15} ry={9} fill={C.blush} opacity={face.blush * 0.55} />
      <ellipse cx={48 + fx * 0.9} cy={-352} rx={15} ry={9} fill={C.blush} opacity={face.blush * 0.55} />
      {[
        [-52, -360],
        [-44, -354],
        [-56, -350],
        [52, -360],
        [44, -354],
        [56, -350],
      ].map(([x, y], i) => (
        <circle key={i} cx={x + fx * 0.9} cy={y} r={2.1} fill={C.freckle} opacity={0.85} />
      ))}
      <Eye id={`${id}-eL`} cx={-ex + fx} cy={ey} sx={sxL} face={face} blink={blink} lookX={lookX} lookY={lookY} inner={1} wet={0} />
      <Eye id={`${id}-eR`} cx={ex + fx} cy={ey} sx={sxR} face={face} blink={blink} lookX={lookX} lookY={lookY} inner={-1} wet={0} />
      {brow(-1)}
      {brow(1)}
      {/* burun */}
      <path d={`M${t * 26 - 2},${-366} q${4 + t * 3},4 ${1},8`} stroke={C.skinDeep} strokeWidth={3.4} fill="none" strokeLinecap="round" />
      <g transform={`translate(${t * 24},${-338 + lerp(0, 2, face.pout)})`}>
        <AdaMouth id={id} shape={shape} face={face} speaking={speaking} env={env} />
      </g>
    </g>
  );
};
