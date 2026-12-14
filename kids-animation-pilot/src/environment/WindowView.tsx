// Yuvarlak pencereden görünen renkli fantastik mahalle — kameradan daha yavaş kayan (parallax) uzak katman.
import React from "react";
import { C, LINE_W } from "../theme/palette";

export const WIN = { x: 1000, y: 330, r: 176 };

const House: React.FC<{ x: number; y: number; w: number; h: number; body: string; roof: string; tilt?: number; round?: boolean; chimney?: boolean; frame: number }> = ({
  x,
  y,
  w,
  h,
  body,
  roof,
  tilt = 0,
  round,
  chimney,
  frame,
}) => (
  <g transform={`translate(${x},${y}) rotate(${tilt})`}>
    {chimney ? (
      <>
        <rect x={w * 0.18} y={-h - w * 0.55} width={10} height={26} fill={C.roofRed} stroke={C.line} strokeWidth={2} />
        {[0, 1, 2].map((i) => {
          const t = ((frame / 40 + i / 3) % 1 + 1) % 1;
          return <circle key={i} cx={w * 0.18 + 5 + t * 14} cy={-h - w * 0.55 - 6 - t * 34} r={4 + t * 7} fill={C.white} opacity={0.7 * (1 - t)} />;
        })}
      </>
    ) : null}
    <rect x={-w / 2} y={-h} width={w} height={h} fill={body} stroke={C.line} strokeWidth={2.2} />
    {round ? (
      <path d={`M${-w / 2 - 6},${-h} Q0,${-h - w * 0.9} ${w / 2 + 6},${-h} Z`} fill={roof} stroke={C.line} strokeWidth={2.2} strokeLinejoin="round" />
    ) : (
      <path d={`M${-w / 2 - 8},${-h} L0,${-h - w * 0.6} L${w / 2 + 8},${-h} Z`} fill={roof} stroke={C.line} strokeWidth={2.2} strokeLinejoin="round" />
    )}
    <rect x={-w * 0.25 - 5} y={-h * 0.72} width={10} height={12} rx={3} fill={C.lemon} stroke={C.line} strokeWidth={1.6} />
    <rect x={w * 0.25 - 5} y={-h * 0.72} width={10} height={12} rx={3} fill={C.lemon} stroke={C.line} strokeWidth={1.6} />
    <path d={`M-6,0 L-6,${-h * 0.34} Q0,${-h * 0.42} 6,${-h * 0.34} L6,0`} fill={C.woodDark} stroke={C.line} strokeWidth={1.6} />
  </g>
);

export const WindowView: React.FC<{ frame: number; camX: number; camY: number }> = ({ frame, camX, camY }) => {
  const px = (camX - 960) * 0.32;
  const py = (camY - 600) * 0.18;
  const drift = (frame * 0.12) % 600;
  const balloonX = 880 + frame * 0.09;
  return (
    <g>
      <defs>
        <clipPath id="win-clip">
          <circle cx={WIN.x} cy={WIN.y} r={WIN.r} />
        </clipPath>
        <linearGradient id="sky-g" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8ED0F4" />
          <stop offset="0.65" stopColor={C.sky} />
          <stop offset="1" stopColor={C.skyWarm} />
        </linearGradient>
        <radialGradient id="sun-g">
          <stop offset="0" stopColor="#FFFBE0" />
          <stop offset="0.35" stopColor={C.sun} stopOpacity={0.9} />
          <stop offset="1" stopColor={C.sun} stopOpacity={0} />
        </radialGradient>
      </defs>
      <g clipPath="url(#win-clip)">
        <rect x={WIN.x - 260} y={WIN.y - 260} width={520} height={520} fill="url(#sky-g)" />
        <g transform={`translate(${px * 0.4},${py * 0.4})`}>
          <circle cx={1090} cy={230} r={120} fill="url(#sun-g)" />
          <circle cx={1090} cy={230} r={30} fill="#FFF8D6" />
          {[0, 1, 2].map((i) => {
            const x = 760 + ((drift + i * 210) % 600);
            const y = 200 + i * 38;
            return (
              <g key={i} transform={`translate(${x},${y})`} opacity={0.95}>
                <ellipse cx={0} cy={0} rx={46} ry={18} fill={C.white} />
                <ellipse cx={-18} cy={-10} rx={22} ry={16} fill={C.white} />
                <ellipse cx={14} cy={-14} rx={26} ry={20} fill={C.white} />
              </g>
            );
          })}
          <g transform={`translate(${balloonX},${215 + Math.sin(frame / 30) * 6})`}>
            <path d="M0,0 C-22,0 -24,-36 0,-40 C24,-36 22,0 0,0 Z" fill={C.pink} stroke={C.line} strokeWidth={2} />
            <path d="M0,-40 C-8,-30 -8,-8 0,0 C8,-8 8,-30 0,-40" fill={C.lemon} stroke={C.line} strokeWidth={1.5} />
            <path d="M-6,2 L-4,12 M6,2 L4,12" stroke={C.line} strokeWidth={1.5} />
            <rect x={-6} y={11} width={12} height={8} fill={C.woodDark} stroke={C.line} strokeWidth={1.5} />
          </g>
        </g>
        <g transform={`translate(${px * 0.6},${py * 0.6})`}>
          <path d="M760,420 C840,350 920,360 990,380 C1070,330 1160,340 1260,390 L1260,560 L760,560 Z" fill={C.hillFar} />
        </g>
        <g transform={`translate(${px},${py})`}>
          <path d="M760,450 C860,400 950,420 1020,430 C1100,410 1180,420 1260,450 L1260,560 L760,560 Z" fill={C.hill} />
          {/* eğri kule ve fırıldak */}
          <g transform="translate(1110,436) rotate(4)">
            <rect x={-14} y={-110} width={28} height={110} fill={C.lilac} stroke={C.line} strokeWidth={2.2} />
            <path d="M-22,-110 L0,-150 L22,-110 Z" fill={C.roofBlue} stroke={C.line} strokeWidth={2.2} strokeLinejoin="round" />
            <circle cx={0} cy={-80} r={7} fill={C.lemon} stroke={C.line} strokeWidth={1.6} />
            <g transform={`translate(0,-150) rotate(${frame * 6})`}>
              {[0, 90, 180, 270].map((r) => (
                <path key={r} d="M0,0 L14,-4 L12,6 Z" fill={r % 180 ? C.rugC : C.lemon} stroke={C.line} strokeWidth={1.2} transform={`rotate(${r})`} />
              ))}
            </g>
          </g>
          <House x={880} y={462} w={56} h={50} body={C.pink} roof={C.roofBlue} tilt={-3} chimney frame={frame} />
          <House x={950} y={470} w={50} h={64} body={C.mint} roof={C.roofRed} round frame={frame} />
          <House x={1010} y={466} w={46} h={44} body={C.lemon} roof={C.lilac} tilt={4} frame={frame} />
          <House x={1180} y={466} w={60} h={52} body={C.rugC} roof={C.roofBlue} round chimney frame={frame} />
          <House x={1240} y={472} w={44} h={40} body={C.lilac} roof={C.roofRed} tilt={-5} frame={frame} />
          {[
            [830, 470, 22],
            [1056, 474, 18],
            [1146, 478, 16],
            [800, 486, 26],
          ].map(([x, y, r], i) => (
            <g key={i}>
              <rect x={x - 3} y={y} width={6} height={18} fill={C.woodDark} />
              <circle cx={x} cy={y - r * 0.4} r={r} fill={i % 2 ? "#7CCB8A" : "#5DB67A"} stroke={C.line} strokeWidth={2} />
            </g>
          ))}
          <path d="M760,500 L1260,500 L1260,560 L760,560 Z" fill="#A7D88F" />
          <path d="M800,520 Q1000,505 1220,524" stroke={C.lemon} strokeWidth={8} fill="none" opacity={0.8} />
        </g>
        {/* kuşlar */}
        {[0, 1].map((i) => {
          const x = 840 + ((frame * 1.1 + i * 90) % 360);
          const y = 260 + i * 26 + Math.sin(frame / 8 + i) * 6;
          const wing = Math.sin(frame / 2 + i) * 5;
          return <path key={i} d={`M${x - 8},${y - wing} Q${x - 4},${y - 4} ${x},${y} Q${x + 4},${y - 4} ${x + 8},${y - wing}`} stroke={C.line} strokeWidth={2} fill="none" strokeLinecap="round" />;
        })}
      </g>
    </g>
  );
};
