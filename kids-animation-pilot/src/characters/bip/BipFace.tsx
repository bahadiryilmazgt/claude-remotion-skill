// BİP'in mavi yüz panelindeki dijital ifadeler (LED gözler + ağız).
import React from "react";
import { C } from "../../theme/palette";
import { BipFace } from "../../animation/FacialExpressions";
import { MouthShape } from "../../animation/TalkingAnimation";
import { clamp } from "../../animation/easing";
import { noise1 } from "../../animation/noise";

const LedEye: React.FC<{
  id: string;
  cx: number;
  cy: number;
  face: BipFace;
  blink: number;
  inner: number;
  extraLid: number;
  frame: number;
}> = ({ id, cx, cy, face, blink, inner, extraLid }) => {
  const w = 18 * face.eyeW;
  const h = 28 * face.eyeH;
  const lid = clamp(face.lid + extraLid);
  const tan = Math.tan((face.lidAng * Math.PI) / 180);
  const y0 = -h / 2 - 2 + (h + 4) * lid;
  const yAt = (x: number) => y0 - inner * x * tan;
  const clip = `${id}-lid`;
  const sy = 1 - 0.9 * blink;
  const rectA = (1 - face.arc) * (1 - face.ring);
  const glowRect = (
    <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={w / 2.1} fill={C.led} />
  );
  return (
    <g transform={`translate(${cx},${cy}) scale(1,${sy})`}>
      <defs>
        <clipPath id={clip}>
          <polygon points={`-40,${yAt(-40)} 40,${yAt(40)} 40,60 -40,60`} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clip})`}>
        {rectA > 0.02 ? (
          <g opacity={rectA}>
            <rect x={-w / 2 - 4} y={-h / 2 - 4} width={w + 8} height={h + 8} rx={w / 1.6} fill={C.ledGlow} opacity={0.35} />
            {glowRect}
            <rect x={-w / 2 + 3} y={-h / 2 + 3} width={5} height={8} rx={2.5} fill={C.white} opacity={0.85} />
          </g>
        ) : null}
        {face.ring > 0.02 ? (
          <g opacity={face.ring * (1 - face.arc)}>
            <circle r={h * 0.5} fill="none" stroke={C.ledGlow} strokeWidth={9} opacity={0.35} />
            <circle r={h * 0.5} fill="none" stroke={C.led} strokeWidth={5} />
            <circle r={4 + face.pupilDot * 1.5} fill={C.led} />
          </g>
        ) : null}
      </g>
      {face.arc > 0.02 ? (
        <g opacity={face.arc}>
          <path d={`M${-w * 0.6},5 Q0,${-h * 0.55} ${w * 0.6},5`} stroke={C.ledGlow} strokeWidth={11} fill="none" strokeLinecap="round" opacity={0.35} />
          <path d={`M${-w * 0.6},5 Q0,${-h * 0.55} ${w * 0.6},5`} stroke={C.led} strokeWidth={6} fill="none" strokeLinecap="round" />
        </g>
      ) : null}
    </g>
  );
};

export const BipFaceLayer: React.FC<{
  id: string;
  face: BipFace;
  blink: number;
  turn: number;
  lookX: number;
  lookY: number;
  speaking: boolean;
  env: number;
  shape: MouthShape;
  frame: number;
}> = ({ id, face, blink, turn, lookX, lookY, speaking, env, shape, frame }) => {
  const t = clamp(turn, -0.8, 0.8);
  const jx = noise1(frame / 1.3, 2) * 2.5 * face.jitter;
  const jy = noise1(frame / 1.3, 8) * 2.5 * face.jitter;
  const ex = 24;
  const ox = t * 14 + lookX * 6 + jx;
  const oy = lookY * 5 + jy;
  const cy = -180;
  // ağız
  const mx = t * 14 + lookX * 3;
  const my = -152 + lookY * 2;
  let mouth: React.ReactNode;
  if (speaking) {
    const rx = 6 + shape.width * 12 * (1 - shape.round * 0.4);
    const ry = 2 + clamp(env * 0.6 + shape.open * 0.6) * 8;
    mouth = (
      <g>
        <ellipse cx={0} cy={0} rx={rx + 4} ry={ry + 4} fill={C.ledGlow} opacity={0.3} />
        <ellipse cx={0} cy={0} rx={rx} ry={ry} fill={C.led} />
        <ellipse cx={0} cy={ry * 0.15} rx={rx * 0.6} ry={Math.max(0.5, ry * 0.55)} fill={C.panelDeep} opacity={0.75} />
      </g>
    );
  } else if (face.mouthOpen > 0.15) {
    const rx = 5 + face.mouthW * 6;
    const ry = 2 + face.mouthOpen * 8;
    mouth = (
      <g>
        <ellipse rx={rx + 4} ry={ry + 4} fill={C.ledGlow} opacity={0.3} />
        <ellipse rx={rx} ry={ry} fill="none" stroke={C.led} strokeWidth={4.5} />
      </g>
    );
  } else {
    const w = 9 + face.mouthW * 7;
    const c = face.mouthCurve * 9;
    const slyTilt = face.sly * 4;
    mouth = (
      <g>
        <path d={`M${-w},${-slyTilt} Q0,${c * 2 - slyTilt * 0.5} ${w},${slyTilt * 0.2 - c * 0.2}`} stroke={C.ledGlow} strokeWidth={10} fill="none" strokeLinecap="round" opacity={0.3} />
        <path d={`M${-w},${-slyTilt} Q0,${c * 2 - slyTilt * 0.5} ${w},${slyTilt * 0.2 - c * 0.2}`} stroke={C.led} strokeWidth={5} fill="none" strokeLinecap="round" />
      </g>
    );
  }
  return (
    <g>
      {face.blush > 0.02 ? (
        <g opacity={face.blush * 0.8}>
          <ellipse cx={-38 + ox * 0.6} cy={-160} rx={9} ry={5} fill={C.ledPink} />
          <ellipse cx={38 + ox * 0.6} cy={-160} rx={9} ry={5} fill={C.ledPink} />
        </g>
      ) : null}
      <LedEye id={`${id}-L`} cx={-ex + ox} cy={cy + oy} face={face} blink={blink} inner={1} extraLid={face.sly * 0.12} frame={frame} />
      <LedEye id={`${id}-R`} cx={ex + ox} cy={cy + oy + face.sly * -2} face={face} blink={blink} inner={-1} extraLid={-face.sly * 0.15} frame={frame} />
      <g transform={`translate(${mx},${my})`}>{mouth}</g>
    </g>
  );
};
