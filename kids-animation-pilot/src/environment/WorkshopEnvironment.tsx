// ADA'NIN ÇATI KATI ATÖLYESİ — arka plan katmanları (duvar, eğik tavan, pencere, raflar, masa, zemin)
// ve ön plan katmanları (güneş huzmesi, toz zerreleri, parallax ön plan süsleri).
import React from "react";
import { C, LINE_W, FONT } from "../theme/palette";
import { WindowView, WIN } from "./WindowView";
import { CloudMachine } from "./CloudMachine";
import { Plant } from "./Plant";
import { hash, noise1 } from "../animation/noise";

const st = (w = LINE_W) => ({ stroke: C.line, strokeWidth: w, strokeLinejoin: "round" as const });

const Walls: React.FC = () => {
  const stripes = [];
  for (let x = -400; x < 2400; x += 64) stripes.push(<rect key={x} x={x} y={-300} width={24} height={900} fill={C.wallShade} opacity={0.35} />);
  const dots = [];
  for (let x = -380; x < 2400; x += 64)
    for (let y = -260; y < 600; y += 72) dots.push(<circle key={`${x}-${y}`} cx={x + 44} cy={y + ((x / 64) % 2) * 36} r={3} fill={C.wallDeep} opacity={0.35} />);
  const panels = [];
  for (let x = -400; x < 2400; x += 128)
    panels.push(
      <g key={x}>
        <rect x={x + 10} y={622} width={108} height={160} rx={6} fill="none" stroke={C.woodDark} strokeWidth={3} opacity={0.55} />
        <path d={`M${x + 14},${628} L${x + 114},${628}`} stroke={C.woodLight} strokeWidth={3} opacity={0.6} />
      </g>,
    );
  return (
    <g>
      <rect x={-400} y={-300} width={2800} height={1120} fill={C.wall} />
      {stripes}
      {dots}
      {/* lambri */}
      <rect x={-400} y={604} width={2800} height={210} fill={C.woodLight} />
      {panels}
      <rect x={-400} y={592} width={2800} height={16} fill={C.woodDark} {...st(3)} />
      <rect x={-400} y={800} width={2800} height={24} fill={C.woodDeep} />
      {/* sağ köşe: yan duvar */}
      <path d="M2090,-300 L2600,-300 L2600,1000 L2090,812 Z" fill={C.wallShade} />
      <path d="M2090,604 L2600,560 L2600,960 L2090,812 Z" fill={C.wood} opacity={0.9} />
      <path d="M2090,-300 L2090,812" stroke={C.wallDeep} strokeWidth={6} />
      {/* eğik tavan (sol / sağ) */}
      <path d="M-400,470 L520,-120 L520,-300 L-400,-300 Z" fill={C.woodLight} />
      <path d="M2400,470 L1480,-120 L1480,-300 L2400,-300 Z" fill={C.woodLight} />
      {[0, 1, 2, 3, 4].map((i) => (
        <g key={i} opacity={0.5}>
          <path d={`M${-400 + i * 70},${470 - i * 100} L${520},${-120 - i * 40}`} stroke={C.woodDark} strokeWidth={2.5} />
          <path d={`M${2400 - i * 70},${470 - i * 100} L${1480},${-120 - i * 40}`} stroke={C.woodDark} strokeWidth={2.5} />
        </g>
      ))}
      <path d="M-400,488 L540,-112" stroke={C.line} strokeWidth={46} strokeLinecap="round" />
      <path d="M-400,488 L540,-112" stroke={C.woodDark} strokeWidth={38} strokeLinecap="round" />
      <path d="M-400,476 L540,-124" stroke={C.wood} strokeWidth={10} />
      <path d="M2400,488 L1460,-112" stroke={C.line} strokeWidth={46} strokeLinecap="round" />
      <path d="M2400,488 L1460,-112" stroke={C.woodDark} strokeWidth={38} strokeLinecap="round" />
      <path d="M2400,476 L1460,-124" stroke={C.wood} strokeWidth={10} />
      {/* tavan altı gölge */}
      <path d="M-400,500 L560,-100 L1440,-100 L2400,500 L2400,540 L1440,-60 L560,-60 L-400,540 Z" fill={C.wallDeep} opacity={0.25} />
    </g>
  );
};

const RoundWindow: React.FC<{ frame: number; camX: number; camY: number }> = ({ frame, camX, camY }) => (
  <g>
    <circle cx={WIN.x + 10} cy={WIN.y + 14} r={WIN.r + 30} fill={C.wallDeep} opacity={0.35} />
    <WindowView frame={frame} camX={camX} camY={camY} />
    {/* cam yansıması */}
    <path d={`M${WIN.x - 120},${WIN.y - 60} Q${WIN.x - 90},${WIN.y - 130} ${WIN.x - 20},${WIN.y - 150}`} stroke={C.white} strokeWidth={12} fill="none" opacity={0.35} strokeLinecap="round" />
    {/* kayıtlar */}
    <path d={`M${WIN.x - WIN.r},${WIN.y} L${WIN.x + WIN.r},${WIN.y} M${WIN.x},${WIN.y - WIN.r} L${WIN.x},${WIN.y + WIN.r}`} stroke={C.line} strokeWidth={16} />
    <path d={`M${WIN.x - WIN.r},${WIN.y} L${WIN.x + WIN.r},${WIN.y} M${WIN.x},${WIN.y - WIN.r} L${WIN.x},${WIN.y + WIN.r}`} stroke={C.wood} strokeWidth={9} />
    <circle cx={WIN.x} cy={WIN.y} r={WIN.r + 12} fill="none" stroke={C.line} strokeWidth={34} />
    <circle cx={WIN.x} cy={WIN.y} r={WIN.r + 12} fill="none" stroke={C.wood} strokeWidth={26} />
    <circle cx={WIN.x} cy={WIN.y} r={WIN.r + 8} fill="none" stroke={C.woodLight} strokeWidth={6} opacity={0.7} />
    {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
      <circle key={a} cx={WIN.x + Math.cos((a * Math.PI) / 180) * (WIN.r + 12)} cy={WIN.y + Math.sin((a * Math.PI) / 180) * (WIN.r + 12)} r={4} fill={C.woodDeep} />
    ))}
    {/* pervaz */}
    <rect x={WIN.x - 150} y={WIN.y + WIN.r + 18} width={300} height={20} rx={5} fill={C.wood} {...st(4)} />
    {/* pervazda minik oyuncak yel değirmeni */}
    <g transform={`translate(${WIN.x + 96},${WIN.y + WIN.r + 18})`}>
      <path d="M-10,0 L-6,-34 L6,-34 L10,0 Z" fill={C.lilac} {...st(3)} />
      <g transform={`translate(0,-34) rotate(${frame * 4})`}>
        {[0, 90, 180, 270].map((r) => (
          <rect key={r} x={-3} y={-24} width={6} height={22} fill={C.lemon} stroke={C.line} strokeWidth={2} transform={`rotate(${r})`} />
        ))}
      </g>
    </g>
    <g transform={`translate(${WIN.x - 100},${WIN.y + WIN.r + 18})`}>
      <path d="M-14,0 L-10,-18 L10,-18 L14,0 Z" fill={C.terracotta} {...st(3)} />
      <path d="M0,-18 C-4,-34 -10,-38 -14,-36 M0,-18 C2,-36 8,-40 12,-36 M0,-18 L0,-40" stroke={C.leafShade} strokeWidth={5} strokeLinecap="round" fill="none" />
    </g>
  </g>
);

const Sign: React.FC = () => (
  <g transform="translate(420,300) rotate(-2)">
    <path d="M-170,-46 L-120,-84 L120,-84 L170,-46" stroke={C.woodDeep} strokeWidth={3} fill="none" />
    <circle cx={-120} cy={-84} r={5} fill={C.joint} stroke={C.line} strokeWidth={2} />
    <circle cx={120} cy={-84} r={5} fill={C.joint} stroke={C.line} strokeWidth={2} />
    <rect x={-210} y={-46} width={420} height={78} rx={14} fill={C.wood} {...st()} />
    <rect x={-200} y={-38} width={400} height={62} rx={10} fill="none" stroke={C.woodDark} strokeWidth={3} />
    <text x={0} y={2} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={36} fill={C.lemon} stroke={C.line} strokeWidth={6} paintOrder="stroke" letterSpacing={1}>
      TUHAF İŞLER ATÖLYESİ
    </text>
    <path d="M-186,14 l10,-6 l6,8 M176,10 l8,8" stroke={C.woodDark} strokeWidth={2} fill="none" />
  </g>
);

const Pegboard: React.FC<{ frame: number }> = ({ frame }) => {
  const holes = [];
  for (let x = 170; x < 670; x += 26) for (let y = 400; y < 576; y += 26) holes.push(<circle key={`${x}-${y}`} cx={x} cy={y} r={2.6} fill={C.woodDark} opacity={0.5} />);
  return (
    <g>
      <rect x={150} y={380} width={540} height={210} rx={10} fill="#E9C48E" {...st()} />
      {holes}
      {/* kroki: bulut makinesi planı */}
      <g transform={`translate(260,486) rotate(${-4 + Math.sin(frame / 30) * 0.6})`}>
        <rect x={-74} y={-66} width={148} height={126} fill="#DCEEFF" stroke={C.line} strokeWidth={3} />
        <circle cx={0} cy={-62} r={5} fill={C.red} />
        <path d="M-40,10 a18,18 0 0 1 20,-26 a24,24 0 0 1 40,4 a16,16 0 0 1 16,24 Z" fill="none" stroke={C.roofBlue} strokeWidth={3} />
        <path d="M-30,24 l-4,12 M-8,26 l-4,12 M14,24 l-4,12" stroke={C.roofBlue} strokeWidth={3} strokeLinecap="round" />
        <path d="M-56,-40 L-20,-40 M-56,-30 L0,-30 M30,30 L60,30 M30,40 L52,40" stroke={C.roofBlue} strokeWidth={2.5} opacity={0.7} />
        <text x={0} y={-42} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={13} fill={C.roofBlue}>
          PLAN B?
        </text>
      </g>
      {/* kroki: BİP */}
      <g transform="translate(410,472) rotate(5)">
        <rect x={-56} y={-56} width={112} height={110} fill="#FFF6E2" stroke={C.line} strokeWidth={3} />
        <circle cx={0} cy={-52} r={5} fill={C.roofBlue} />
        <rect x={-26} y={-34} width={52} height={38} rx={12} fill="none" stroke={C.woodDeep} strokeWidth={3} />
        <rect x={-16} y={-26} width={32} height={20} rx={7} fill="none" stroke={C.woodDeep} strokeWidth={2.5} />
        <path d="M0,-34 L0,-46" stroke={C.woodDeep} strokeWidth={2.5} />
        <circle cx={0} cy={-48} r={4} fill={C.bulb} stroke={C.woodDeep} strokeWidth={2} />
        <ellipse cx={0} cy={22} rx={18} ry={16} fill="none" stroke={C.woodDeep} strokeWidth={3} />
        <path d="M-6,-16 l0,0 M6,-16 l0,0" stroke={C.woodDeep} strokeWidth={5} strokeLinecap="round" />
      </g>
      {/* aletler */}
      <g transform="translate(545,470) rotate(20)">
        <rect x={-6} y={-60} width={12} height={90} rx={5} fill={C.joint} {...st(3)} />
        <path d="M-18,-60 a18,18 0 1 1 36,0 l-8,0 a10,10 0 1 0 -20,0 Z" fill={C.joint} {...st(3)} />
      </g>
      <g transform="translate(610,460) rotate(-8)">
        <rect x={-5} y={-30} width={10} height={70} rx={3} fill={C.chrome} {...st(3)} />
        <rect x={-12} y={-62} width={24} height={36} rx={8} fill={C.red} {...st(3)} />
      </g>
      <g transform="translate(655,520)">
        <circle cx={-10} cy={0} r={12} fill="none" stroke={C.roofBlue} strokeWidth={6} />
        <circle cx={14} cy={4} r={12} fill="none" stroke={C.roofBlue} strokeWidth={6} />
      </g>
    </g>
  );
};

const Shelves: React.FC<{ frame: number }> = ({ frame }) => {
  const shelf = (y: number) => (
    <g>
      <rect x={1256} y={y} width={510} height={16} rx={4} fill={C.wood} {...st()} />
      <path d={`M1300,${y + 16} l0,30 l30,-30 M1716,${y + 16} l0,30 l-30,-30`} stroke={C.woodDark} strokeWidth={7} fill="none" strokeLinejoin="round" />
      <rect x={1256} y={y + 16} width={510} height={10} fill={C.wallDeep} opacity={0.35} />
    </g>
  );
  const tick = Math.floor(frame / 24);
  return (
    <g>
      {/* duvar saati */}
      <g transform="translate(1660,206)">
        <circle r={40} fill={C.mint} {...st()} />
        <circle r={31} fill="#FFF8EA" stroke={C.line} strokeWidth={3} />
        {Array.from({ length: 12 }).map((_, i) => (
          <circle key={i} cx={Math.sin((i * Math.PI) / 6) * 25} cy={-Math.cos((i * Math.PI) / 6) * 25} r={2} fill={C.line} />
        ))}
        <path d="M0,0 L0,-18" stroke={C.line} strokeWidth={4} strokeLinecap="round" transform={`rotate(${tick * 6 * 0.2 + 40})`} />
        <path d="M0,0 L0,-24" stroke={C.red} strokeWidth={2.5} strokeLinecap="round" transform={`rotate(${tick * 6})`} />
        <circle r={4} fill={C.line} />
      </g>
      {shelf(318)}
      {shelf(488)}
      {/* üst raf */}
      <g transform="translate(1300,318)">
        <path d="M0,0 L-18,0 L-14,-22 Z M0,0 L18,0 L14,-22 Z" fill={C.roofBlue} {...st(3)} />
        <path d="M-12,-10 C-14,-50 -6,-80 0,-92 C6,-80 14,-50 12,-10 Z" fill={C.white} {...st(3.5)} />
        <path d="M-9,-60 C-4,-84 4,-84 9,-60 Z" fill={C.red} />
        <circle cx={0} cy={-46} r={6} fill={C.light4} stroke={C.line} strokeWidth={2.5} />
      </g>
      {[
        [1360, C.roofBlue, 70, 0],
        [1386, C.rugC, 80, 0],
        [1410, C.lemon, 62, -8],
      ].map(([x, c, h, r], i) => (
        <rect key={i} x={(x as number) - 11} y={318 - (h as number)} width={22} height={h as number} rx={3} fill={c as string} {...st(3)} transform={`rotate(${r},${x},318)`} />
      ))}
      <g transform="translate(1490,318)">
        <rect x={-26} y={-64} width={52} height={64} rx={10} fill="#DFF4FF" opacity={0.85} {...st(3)} />
        <rect x={-28} y={-72} width={56} height={12} rx={4} fill={C.red} {...st(3)} />
        {[0, 1, 2].map((i) => (
          <path key={i} d={`M${-16 + i * 14},-10 q-6,-6 0,-12 q6,-6 0,-12 q-6,-6 0,-12`} stroke={C.joint} strokeWidth={3} fill="none" />
        ))}
      </g>
      {/* mini oyuncak robot (BİP'in kuzeni) */}
      <g transform={`translate(1580,318) rotate(${Math.sin(frame / 6) * 2})`}>
        <rect x={-18} y={-30} width={36} height={30} rx={8} fill={C.lilac} {...st(3)} />
        <rect x={-20} y={-62} width={40} height={32} rx={10} fill={C.lilac} {...st(3)} />
        <rect x={-13} y={-55} width={26} height={16} rx={5} fill={C.panel} />
        <circle cx={-6} cy={-47} r={2.5} fill={C.led} />
        <circle cx={6} cy={-47} r={2.5} fill={C.led} />
        <path d="M0,-62 L0,-72" stroke={C.line} strokeWidth={3} />
        <circle cx={0} cy={-74} r={4} fill={(Math.floor(frame / 12) % 2 ? C.light1 : C.light3)} stroke={C.line} strokeWidth={2} />
      </g>
      <g transform="translate(1690,318)">
        <circle cx={0} cy={-34} r={30} fill={C.light4} {...st(3)} />
        <path d="M-20,-50 Q-4,-40 -10,-20 Q6,-30 18,-14 M4,-62 Q10,-52 22,-50" stroke={C.light3} strokeWidth={6} fill="none" strokeLinecap="round" />
        <path d="M-14,0 L14,0" stroke={C.woodDark} strokeWidth={6} />
      </g>
      {/* alt raf */}
      <g transform="translate(1310,488)">
        <ellipse cx={0} cy={-18} rx={26} ry={18} fill={C.lemon} {...st(3)} />
        <circle cx={14} cy={-40} r={14} fill={C.lemon} {...st(3)} />
        <path d="M26,-40 l10,2 l-10,4" fill={C.rugC} {...st(2)} />
        <circle cx={17} cy={-44} r={2.5} fill={C.line} />
        <g transform={`translate(14,-56) rotate(${frame * 9})`}>
          <path d="M-14,0 L14,0" stroke={C.roofBlue} strokeWidth={4} strokeLinecap="round" />
        </g>
        <path d="M14,-54 L14,-58" stroke={C.line} strokeWidth={2} />
      </g>
      {[
        [1400, "VİDA", C.rugA],
        [1474, "YAY", C.rugC],
      ].map(([x, label, c]) => (
        <g key={label as string} transform={`translate(${x},488)`}>
          <rect x={-32} y={-48} width={64} height={48} rx={6} fill={c as string} {...st(3)} />
          <rect x={-22} y={-36} width={44} height={20} rx={3} fill="#FFF3DD" stroke={C.line} strokeWidth={2} />
          <text x={0} y={-21} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={15} fill={C.line}>
            {label}
          </text>
        </g>
      ))}
      <g transform="translate(1560,488)">
        <path d="M-22,0 L-22,-34 A22,22 0 0 1 22,-34 L22,0 L10,0 L10,-34 A10,10 0 0 0 -10,-34 L-10,0 Z" fill={C.red} {...st(3)} />
        <rect x={-22} y={-10} width={12} height={10} fill={C.chrome} />
        <rect x={10} y={-10} width={12} height={10} fill={C.chrome} />
      </g>
      <g transform="translate(1640,488)">
        <rect x={-22} y={-10} width={44} height={10} rx={3} fill={C.woodDark} {...st(3)} />
        <circle cx={0} cy={-34} r={26} fill="#DFF4FF" opacity={0.9} {...st(3)} />
        <path d="M-8,-24 L0,-44 L8,-24 Z" fill={C.leafShade} />
        {[0, 1, 2, 3].map((i) => (
          <circle key={i} cx={Math.sin(frame / 10 + i * 2) * 14} cy={-34 + Math.cos(frame / 13 + i) * 12} r={1.8} fill={C.white} />
        ))}
      </g>
      <g transform="translate(1712,488)">
        {[0, 1, 2].map((i) => (
          <g key={i} transform={`translate(${(i - 1) * 6},${-10 - i * 14}) rotate(${frame * (i % 2 ? -1 : 1) * 1.2})`}>
            <circle r={16 - i * 3} fill={C.brass} {...st(2.5)} />
            <circle r={5} fill={C.brassShade} />
          </g>
        ))}
      </g>
    </g>
  );
};

const Desk: React.FC<{ frame: number }> = ({ frame }) => (
  <g>
    {/* masa altı gölgesi */}
    <ellipse cx={410} cy={905} rx={330} ry={22} fill="#4A2A20" opacity={0.22} />
    {/* bacaklar */}
    <rect x={130} y={730} width={30} height={176} fill={C.woodDark} {...st()} />
    <rect x={656} y={730} width={30} height={176} fill={C.woodDark} {...st()} />
    {/* çekmeceler */}
    <rect x={170} y={732} width={230} height={140} rx={8} fill={C.wood} {...st()} />
    <rect x={182} y={744} width={206} height={56} rx={6} fill={C.woodLight} {...st(3)} />
    <rect x={182} y={808} width={206} height={56} rx={6} fill={C.woodLight} {...st(3)} />
    <circle cx={285} cy={772} r={7} fill={C.brass} stroke={C.line} strokeWidth={3} />
    <circle cx={285} cy={836} r={7} fill={C.brass} stroke={C.line} strokeWidth={3} />
    {/* masa tablası */}
    <path d="M118,688 L702,688 L714,712 L106,712 Z" fill={C.woodLight} {...st()} />
    <rect x={100} y={710} width={620} height={26} rx={6} fill={C.wood} {...st()} />
    <path d="M110,716 L710,716" stroke={C.woodLight} strokeWidth={3} opacity={0.7} />
    {/* masa lambası */}
    <g transform="translate(170,690)">
      <ellipse cx={0} cy={0} rx={30} ry={8} fill={C.rugA} {...st(3)} />
      <path d="M0,-4 L18,-90 L-20,-150" stroke={C.line} strokeWidth={10} fill="none" strokeLinejoin="round" />
      <path d="M0,-4 L18,-90 L-20,-150" stroke={C.rugA} strokeWidth={5} fill="none" strokeLinejoin="round" />
      <circle cx={18} cy={-90} r={7} fill={C.joint} stroke={C.line} strokeWidth={3} />
      <g transform="translate(-20,-150) rotate(-35)">
        <path d="M-10,-6 L-34,34 L34,34 L10,-6 Z" fill={C.rugA} {...st(3.5)} />
        <ellipse cx={0} cy={34} rx={34} ry={7} fill={C.lemon} {...st(3)} />
      </g>
      <path d="M8,-120 L120,-8 L-20,-8 Z" fill={C.sunbeam} opacity={0.18} />
    </g>
    {/* kalemlik, rulo plan */}
    <g transform="translate(250,690)">
      <rect x={-18} y={-44} width={36} height={44} rx={6} fill={C.rugC} {...st(3)} />
      <path d="M-8,-44 L-12,-74 M2,-44 L4,-80 M10,-44 L18,-68" stroke={C.line} strokeWidth={6} strokeLinecap="round" />
      <path d="M-8,-44 L-12,-74 M2,-44 L4,-80 M10,-44 L18,-68" stroke={C.lemon} strokeWidth={3} strokeLinecap="round" />
    </g>
    <g transform="translate(640,686) rotate(-6)">
      <rect x={-46} y={-14} width={92} height={22} rx={11} fill="#DCEEFF" {...st(3)} />
      <ellipse cx={-46} cy={-3} rx={6} ry={11} fill="#BFD8F2" {...st(2.5)} />
    </g>
    <CloudMachine frame={frame} />
  </g>
);

const Floor: React.FC = () => {
  const lines = [];
  for (let i = -20; i <= 30; i++) {
    const x0 = 960 + i * 92;
    const x1 = 960 + i * 92 * 2.2;
    lines.push(<path key={i} d={`M${x0},822 L${x1},1300`} stroke={C.floorDark} strokeWidth={3} opacity={0.55} />);
  }
  const seams = [];
  for (const [y, k] of [
    [860, 0],
    [915, 1],
    [985, 0],
    [1070, 1],
    [1170, 0],
  ] as [number, number][]) {
    for (let i = -10; i < 20; i++) {
      const x = 960 + (i + k * 0.5) * 300 * (1 + (y - 822) / 400);
      seams.push(<path key={`${y}-${i}`} d={`M${x},${y} l0,${12 + (y - 822) / 18}`} stroke={C.floorDark} strokeWidth={3} opacity={0.5} />);
    }
  }
  return (
    <g>
      <defs>
        <linearGradient id="floor-ao" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#5A3420" stopOpacity={0.45} />
          <stop offset="1" stopColor="#5A3420" stopOpacity={0} />
        </linearGradient>
      </defs>
      <rect x={-400} y={822} width={2800} height={500} fill={C.floor} />
      <path d="M2090,812 L2600,1000 L2600,1320 L2090,1320 Z" fill={C.floor} />
      {lines}
      {seams}
      <rect x={-400} y={822} width={2800} height={60} fill="url(#floor-ao)" />
      {/* halı */}
      <ellipse cx={1150} cy={1012} rx={600} ry={96} fill={C.rugA} {...st(4)} />
      <ellipse cx={1150} cy={1012} rx={520} ry={76} fill="none" stroke={C.rugB} strokeWidth={14} />
      <ellipse cx={1150} cy={1012} rx={420} ry={58} fill="none" stroke={C.rugC} strokeWidth={10} strokeDasharray="30 18" />
      <ellipse cx={1150} cy={1012} rx={300} ry={40} fill="none" stroke={C.rugB} strokeWidth={8} />
      {/* masanın yanındaki alet kutusu */}
      <g transform="translate(60,930)">
        <rect x={-70} y={-56} width={140} height={60} rx={8} fill={C.red} {...st()} />
        <path d="M-30,-56 L-30,-74 L30,-74 L30,-56" stroke={C.line} strokeWidth={9} fill="none" />
        <path d="M-30,-56 L-30,-74 L30,-74 L30,-56" stroke={C.joint} strokeWidth={4} fill="none" />
        <rect x={-70} y={-40} width={140} height={6} fill={C.shoeShade} />
      </g>
      {/* priz kutusu */}
      <g transform="translate(500,905)">
        <rect x={-34} y={-24} width={68} height={28} rx={6} fill={C.white} {...st(3)} />
        <circle cx={-14} cy={-10} r={5} fill={C.joint} />
        <circle cx={14} cy={-10} r={5} fill={C.joint} />
      </g>
    </g>
  );
};

const PendantLamp: React.FC<{ frame: number }> = ({ frame }) => {
  const swing = Math.sin(frame / 38) * 2.2;
  return (
    <g transform={`rotate(${swing},1250,-200)`}>
      <path d="M1250,-200 L1250,96" stroke={C.line} strokeWidth={4} />
      <path d="M1210,140 L1226,96 L1274,96 L1290,140 Z" fill={C.rugC} {...st()} />
      <circle cx={1250} cy={146} r={11} fill={C.bulbHot} stroke={C.line} strokeWidth={3} />
      <circle cx={1250} cy={146} r={44} fill={C.bulbGlow} opacity={0.18} />
    </g>
  );
};

export const WorkshopBack: React.FC<{ frame: number; camX: number; camY: number }> = ({ frame, camX, camY }) => (
  <g>
    <Walls />
    <RoundWindow frame={frame} camX={camX} camY={camY} />
    <Sign />
    <Pegboard frame={frame} />
    <Shelves frame={frame} />
    <PendantLamp frame={frame} />
    <Floor />
    {/* zemindeki güneş lekesi */}
    <path d="M1180,1000 L1560,990 L1660,1060 L1240,1074 Z" fill={C.sunbeam} opacity={0.35} />
    <Desk frame={frame} />
    <Plant frame={frame} />
  </g>
);

/** Güneş huzmesi + toz zerreleri (karakterlerin üstünde, 'screen' karışımıyla) */
export const Sunbeam: React.FC<{ frame: number }> = ({ frame }) => {
  const motes = [];
  for (let i = 0; i < 34; i++) {
    const t = hash(i * 3.1);
    const bx = 940 + t * 520 + noise1(frame / 90 + i, i) * 40;
    const by = 260 + hash(i * 7.7) * 700 + Math.sin(frame / 50 + i) * 20 - ((frame * 0.15 + i * 30) % 60);
    // huzmenin içinde mi? (yaklaşık)
    const k = (by - 260) / 760;
    const left = 900 + k * 260;
    const right = 1100 + k * 520;
    if (bx < left || bx > right) continue;
    motes.push(<circle key={i} cx={bx} cy={by} r={1.6 + hash(i) * 2.2} fill={C.white} opacity={0.35 + 0.35 * Math.sin(frame / 15 + i)} />);
  }
  return (
    <g style={{ mixBlendMode: "screen" }}>
      <defs>
        <linearGradient id="beam-g" x1="0" y1="0" x2="0.35" y2="1">
          <stop offset="0" stopColor={C.sunbeam} stopOpacity={0.42} />
          <stop offset="0.7" stopColor={C.sunbeam} stopOpacity={0.12} />
          <stop offset="1" stopColor={C.sunbeam} stopOpacity={0} />
        </linearGradient>
      </defs>
      <path d={`M${WIN.x - 110},${WIN.y - 80} L${WIN.x + 120},${WIN.y + 40} L1680,1060 L1160,1080 Z`} fill="url(#beam-g)" />
      {motes}
    </g>
  );
};

/** Parallax ön plan: süs bayrakları + ampul dizisi, alt köşe objeleri */
export const ForegroundDecor: React.FC<{ frame: number }> = ({ frame }) => {
  const flags = [];
  const n = 14;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const x = 280 + t * 1400;
    const y = 96 + Math.sin(t * Math.PI) * 70 + Math.sin(frame / 25 + i) * 2;
    const colors = [C.rugC, C.lemon, C.rugA, C.pink, C.lilac];
    flags.push(
      <g key={i}>
        {i % 2 === 0 ? (
          <g>
            <circle cx={x} cy={y + 8} r={9} fill={C.bulbGlow} opacity={0.35} />
            <circle cx={x} cy={y + 8} r={5.5} fill={C.bulbHot} stroke={C.line} strokeWidth={2} />
          </g>
        ) : (
          <path d={`M${x - 18},${y} L${x + 18},${y} L${x},${y + 38} Z`} fill={colors[i % colors.length]} stroke={C.line} strokeWidth={3} strokeLinejoin="round" transform={`rotate(${Math.sin(frame / 20 + i) * 4},${x},${y})`} />
        )}
      </g>,
    );
  }
  const pts = Array.from({ length: 30 }, (_, i) => {
    const t = i / 29;
    return `${280 + t * 1400},${96 + Math.sin(t * Math.PI) * 70}`;
  }).join(" L");
  return (
    <g>
      <path d={`M${pts}`} stroke={C.line} strokeWidth={3} fill="none" />
      {flags}
      {/* alt sol: kasa */}
      <g transform="translate(-60,1120) rotate(-4)">
        <rect x={-160} y={-110} width={300} height={170} rx={10} fill={C.wood} {...st(5)} />
        <path d="M-150,-60 L130,-60 M-150,-10 L130,-10" stroke={C.woodDark} strokeWidth={6} />
        <g transform="translate(60,-118)">
          <circle r={34} fill={C.brass} {...st(4)} transform={`rotate(${frame})`} />
          <circle r={12} fill={C.brassShade} />
        </g>
      </g>
      {/* alt sağ: kablo makarası */}
      <g transform="translate(2190,1130)">
        <circle r={110} fill={C.woodDark} {...st(5)} />
        <circle r={86} fill="none" stroke={C.roofBlue} strokeWidth={22} />
        <circle r={30} fill={C.woodLight} {...st(4)} />
      </g>
    </g>
  );
};
