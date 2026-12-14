// BULUT MAKİNESİ: masa üstündeki komik cihaz (yanıp sönen ışıklar, gösterge, kırmızı düğme, huni, çark).
import React from "react";
import { C, LINE_W, FONT } from "../theme/palette";
import { getMachine } from "../timeline/performance";

export const MACHINE = { x: 430, y: 700, button: { x: 610, y: 662 } };

export const CloudMachine: React.FC<{ frame: number }> = ({ frame }) => {
  const m = getMachine(frame);
  const st = { stroke: C.line, strokeWidth: LINE_W, strokeLinejoin: "round" as const };
  const lights = [C.light1, C.light2, C.light3, C.light4];
  const seq = (i: number) => {
    if (m.active > 0.5) return (Math.floor(frame / 2) + i) % 2 === 0;
    return (Math.floor(frame / 9) + i) % 4 !== 3 && (Math.floor(frame / 9) * 3 + i * 5) % 7 > 1;
  };
  const gearRot = frame * 2 + m.active * frame * 14;
  return (
    <g transform={`translate(${MACHINE.x + m.shake},${MACHINE.y}) rotate(${m.shake * 0.4})`}>
      {/* hortum */}
      <path d="M-100,-20 C-150,-10 -160,60 -130,120 C-120,150 -60,170 -10,200" stroke={C.line} strokeWidth={16} fill="none" strokeLinecap="round" />
      <path d="M-100,-20 C-150,-10 -160,60 -130,120 C-120,150 -60,170 -10,200" stroke={C.roofBlue} strokeWidth={9} fill="none" strokeLinecap="round" strokeDasharray="12 6" />
      {/* basınç tankı */}
      <rect x={-130} y={-120} width={46} height={104} rx={22} fill={C.brass} {...st} />
      <path d="M-120,-100 L-120,-40" stroke="#FFE3A0" strokeWidth={6} strokeLinecap="round" />
      {/* çark */}
      <g transform={`translate(-88,-130) rotate(${gearRot})`}>
        {Array.from({ length: 8 }).map((_, i) => (
          <rect key={i} x={-5} y={-30} width={10} height={14} fill={C.joint} stroke={C.line} strokeWidth={2.5} transform={`rotate(${i * 45})`} />
        ))}
        <circle r={20} fill={C.joint} stroke={C.line} strokeWidth={3} />
        <circle r={7} fill={C.chrome} stroke={C.line} strokeWidth={2} />
      </g>
      {/* ana gövde */}
      <rect x={-100} y={-140} width={220} height={140} rx={26} fill={C.machine} {...st} />
      <path d="M96,-132 Q114,-126 114,-100 L114,-24 Q112,-6 92,-4 Q104,-40 96,-132 Z" fill={C.machineShade} />
      <path d="M-84,-128 Q-92,-110 -92,-90" stroke="#C8F2E4" strokeWidth={7} fill="none" strokeLinecap="round" />
      {/* cam kubbe — içinde dönen pus */}
      <path d="M-46,-140 C-46,-200 46,-200 46,-140 Z" fill="#DFF4FF" opacity={0.85} {...st} />
      {[0, 1, 2].map((i) => (
        <circle key={i} cx={Math.sin(frame / 10 + i * 2) * 18} cy={-160 + Math.cos(frame / 12 + i) * 6} r={10 + i * 3} fill={C.white} opacity={0.75} />
      ))}
      <path d="M-30,-176 Q-20,-186 -6,-188" stroke={C.white} strokeWidth={5} fill="none" strokeLinecap="round" />
      {/* pirinç huni */}
      <path d="M30,-176 L46,-236 L96,-262 L104,-240 L62,-222 L46,-168 Z" fill={C.brass} {...st} />
      <path d="M96,-262 Q118,-262 104,-240" fill={C.brassShade} {...st} />
      {/* zil (bitişte "ding") */}
      <g transform={`translate(-60,-150) rotate(${Math.sin(frame * 1.5) * 18 * m.ding})`}>
        <path d="M0,0 L0,-12" stroke={C.line} strokeWidth={4} />
        <path d="M-12,0 Q-12,-22 0,-22 Q12,-22 12,0 Z" fill={C.lemon} {...st} />
      </g>
      {/* ışıklar */}
      {lights.map((c, i) => {
        const on = seq(i);
        return (
          <g key={i}>
            {on ? <circle cx={-70 + i * 30} cy={-108} r={17} fill={c} opacity={0.35} /> : null}
            <circle cx={-70 + i * 30} cy={-108} r={10} fill={on ? c : "#6E7C86"} stroke={C.line} strokeWidth={3} />
            {on ? <circle cx={-73 + i * 30} cy={-111} r={3} fill={C.white} /> : null}
          </g>
        );
      })}
      {/* gösterge */}
      <circle cx={78} cy={-100} r={22} fill={C.white} stroke={C.line} strokeWidth={3.5} />
      <path d="M62,-100 A16,16 0 0 1 94,-100" stroke={C.red} strokeWidth={3} fill="none" strokeDasharray="4 3" />
      <path d={`M78,-100 L${78 + Math.sin((m.needle * Math.PI) / 180) * 16},${-100 - Math.cos((m.needle * Math.PI) / 180) * 16}`} stroke={C.line} strokeWidth={3.5} strokeLinecap="round" />
      {/* etiket */}
      <rect x={-86} y={-64} width={172} height={42} rx={10} fill="#FFF3DD" stroke={C.line} strokeWidth={3.5} />
      <text x={0} y={-36} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={22} fill={C.line} letterSpacing={0.5}>
        BULUT MAKİNESİ
      </text>
      {/* yan kutu + kırmızı düğme */}
      <rect x={116} y={-74} width={44} height={60} rx={10} fill={C.lemon} {...st} />
      <g transform={`translate(${160 - m.buttonDown * 8},-38)`}>
        <rect x={-2} y={-12} width={10} height={24} rx={3} fill={C.joint} stroke={C.line} strokeWidth={3} />
        <path d="M6,-16 C26,-16 26,16 6,16 Z" fill={C.red} {...st} />
        <path d="M12,-9 Q18,-6 19,0" stroke="#FFB3B3" strokeWidth={4} fill="none" strokeLinecap="round" />
      </g>
      {/* buhar / minik bulut puf'ları */}
      {[m.puff1, m.puff2].map((p, i) =>
        p > 0 && p < 1 ? (
          <g key={i} opacity={1 - p} transform={`translate(${104 + p * 40},${-258 - p * 70})`}>
            <circle r={10 + p * 26} fill={C.white} stroke={C.cloudLine} strokeWidth={2} />
            <circle cx={-14 - p * 10} cy={6} r={8 + p * 16} fill={C.white} stroke={C.cloudLine} strokeWidth={2} />
          </g>
        ) : null,
      )}
    </g>
  );
};
