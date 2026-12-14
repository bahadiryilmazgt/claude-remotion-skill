// MİNİ BULUT — konuşmaz; gözleri, yanakları ve şişme/üfleme ile oynar.
import React from "react";
import { C } from "../../theme/palette";
import { CloudState } from "../../timeline/performance";
import { clamp } from "../../animation/easing";

const PUFFS: [number, number, number][] = [
  [-70, 8, 36],
  [-40, -18, 44],
  [2, -32, 50],
  [46, -16, 42],
  [76, 10, 32],
  [44, 22, 38],
  [0, 24, 42],
  [-44, 24, 36],
];

export const MiniCloud: React.FC<{ s: CloudState; frame: number; id?: string }> = ({ s, frame, id = "cloud" }) => {
  const stretch = clamp(Math.abs(s.vx) / 22, 0, 0.22);
  const lean = clamp(s.vx * 0.9, -14, 14);
  const inflate = 1 + s.puff * 0.22 - s.blow * 0.12;
  const sxk = (1 + stretch) * inflate;
  const syk = (1 - stretch * 0.6) * (1 + s.puff * 0.16 - s.blow * 0.08);
  const wob = (i: number) => Math.sin(frame / 9 + i * 1.7) * 1.6;
  const f = s.face;
  const ex = 26;
  const eyeY = -2;
  const lx = s.lookX * 5;
  const ly = s.lookY * 4;
  const blink = s.blink;
  const eye = (side: number) => {
    const slyLid = f.sly * (side > 0 ? 0.55 : 0.4);
    const open = clamp(f.open * (1 - blink) * (1 - f.puff * 0.3));
    if (f.arc > 0.5 || open < 0.15) {
      return (
        <path
          d={f.arc > 0.5 ? `M${side * ex - 9},${eyeY + 3} Q${side * ex},${eyeY - 9} ${side * ex + 9},${eyeY + 3}` : `M${side * ex - 8},${eyeY} Q${side * ex},${eyeY + 5} ${side * ex + 8},${eyeY}`}
          stroke={C.line}
          strokeWidth={4.5}
          fill="none"
          strokeLinecap="round"
        />
      );
    }
    return (
      <g transform={`translate(${side * ex + lx},${eyeY + ly})`}>
        <ellipse rx={8} ry={11 * open} fill={C.line} />
        <circle cx={-2.5} cy={-4 * open} r={3} fill={C.white} />
        <circle cx={2.5} cy={3 * open} r={1.4} fill={C.white} />
        {slyLid > 0.05 ? <rect x={-11} y={-14} width={22} height={14 * slyLid + 4} fill={C.cloud} /> : null}
        {slyLid > 0.05 ? <path d={`M-10,${-10 + 14 * slyLid} L10,${-12 + 14 * slyLid}`} stroke={C.line} strokeWidth={3.5} strokeLinecap="round" /> : null}
      </g>
    );
  };
  return (
    <g transform={`translate(${s.x},${s.y}) rotate(${lean}) scale(${sxk},${syk})`}>
      <defs>
        <clipPath id={`${id}-clip`}>
          {PUFFS.map(([x, y, r], i) => (
            <circle key={i} cx={x} cy={y + wob(i)} r={r} />
          ))}
        </clipPath>
        <radialGradient id={`${id}-glow`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor={C.white} stopOpacity={0.55} />
          <stop offset="1" stopColor={C.white} stopOpacity={0} />
        </radialGradient>
      </defs>
      <ellipse cx={0} cy={0} rx={150} ry={100} fill={`url(#${id}-glow)`} />
      {/* kontur: önce kalın çizgili daireler, sonra dolgular → birleşik siluet */}
      {PUFFS.map(([x, y, r], i) => (
        <circle key={`o${i}`} cx={x} cy={y + wob(i)} r={r + 4} fill={C.cloudLine} />
      ))}
      {PUFFS.map(([x, y, r], i) => (
        <circle key={`f${i}`} cx={x} cy={y + wob(i)} r={r} fill={C.cloud} />
      ))}
      <g clipPath={`url(#${id}-clip)`}>
        <ellipse cx={8} cy={52} rx={120} ry={34} fill={C.cloudShade} />
        <ellipse cx={58} cy={30} rx={40} ry={26} fill={C.cloudShade} opacity={0.6} />
        <ellipse cx={-36} cy={-40} rx={30} ry={14} fill={C.white} />
        <ellipse cx={4} cy={-56} rx={26} ry={11} fill={C.white} opacity={0.9} />
      </g>
      {/* yüz */}
      <ellipse cx={-46} cy={16} rx={11 + s.puff * 6} ry={6 + s.puff * 3} fill={C.blush} opacity={0.45 + s.puff * 0.3} />
      <ellipse cx={46} cy={16} rx={11 + s.puff * 6} ry={6 + s.puff * 3} fill={C.blush} opacity={0.45 + s.puff * 0.3} />
      {eye(-1)}
      {eye(1)}
      {s.blow > 0.1 ? (
        <ellipse cx={4} cy={18} rx={5} ry={6} fill={C.line} />
      ) : s.puff > 0.2 ? (
        <path d="M-4,18 Q0,14 4,18" stroke={C.line} strokeWidth={4} fill="none" strokeLinecap="round" />
      ) : (
        <path d={`M-10,14 Q0,${14 + f.smile * 9} 10,14`} stroke={C.line} strokeWidth={4} fill="none" strokeLinecap="round" />
      )}
      {/* üfleme rüzgâr çizgileri */}
      {s.blow > 0.1 ? (
        <g opacity={s.blow} stroke={C.white} strokeWidth={5} fill="none" strokeLinecap="round">
          <path d={`M0,40 q-20,${30 + s.blow * 20} 10,${60 + s.blow * 40}`} />
          <path d={`M-24,40 q-26,${30 + s.blow * 20} -6,${70 + s.blow * 40}`} />
          <path d={`M24,40 q-10,${30 + s.blow * 20} 18,${60 + s.blow * 40}`} />
        </g>
      ) : null}
    </g>
  );
};
