// Köşedeki susuz saksı çiçeği: sarkık → doğrulma → açma → hapşırma.
import React from "react";
import { C, LINE_W } from "../theme/palette";
import { getPlant, POT } from "../timeline/performance";
import { lerp, clamp } from "../animation/easing";

const mixHex = (a: string, b: string, t: number) => {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return `rgb(${pa.map((v, i) => Math.round(lerp(v, pb[i], t))).join(",")})`;
};

const PETAL_COLORS = [C.rugC, C.pink, C.lemon, C.lilac, C.rugC, C.pink, C.lemon, C.lilac];

export const Plant: React.FC<{ frame: number }> = ({ frame }) => {
  const p = getPlant(frame);
  const leafFill = mixHex(C.leafDry, C.leaf, p.health);
  const leafShade = mixHex(C.leafDryShade, C.leafShade, p.health);
  const base = { x: POT.x, y: POT.soilY + 2 };
  // gövde ucu: sarkık (sola eğik, aşağı) → dik
  const rot = p.sway + p.sneezeLean;
  const tipUp = { x: base.x + 6, y: base.y - 200 };
  const tipDroop = { x: base.x + 92, y: base.y - 70 }; // sağa (duvar köşesine) doğru sarkık
  const tip0 = { x: lerp(tipUp.x, tipDroop.x, p.droop), y: lerp(tipUp.y, tipDroop.y, p.droop) };
  const ctrl0 = { x: lerp(base.x - 4, base.x + 4, p.droop), y: lerp(base.y - 110, base.y - 170, p.droop) };
  const rp = (q: { x: number; y: number }) => {
    const r = (rot * Math.PI) / 180;
    const dx = q.x - base.x;
    const dy = q.y - base.y;
    return { x: base.x + dx * Math.cos(r) - dy * Math.sin(r), y: base.y + dx * Math.sin(r) + dy * Math.cos(r) };
  };
  const tip = rp(tip0);
  const ctrl = rp(ctrl0);
  const at = (t: number) => ({
    x: (1 - t) * (1 - t) * base.x + 2 * (1 - t) * t * ctrl.x + t * t * tip.x,
    y: (1 - t) * (1 - t) * base.y + 2 * (1 - t) * t * ctrl.y + t * t * tip.y,
  });
  const tangent = (t: number) => {
    const a = at(Math.max(0, t - 0.01));
    const b = at(Math.min(1, t + 0.01));
    return (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
  };
  const stem = `M${base.x},${base.y} Q${ctrl.x},${ctrl.y} ${tip.x},${tip.y}`;
  const headAng = tangent(0.98) + 90; // çiçek başı gövde yönünde
  const leaves = [
    { t: 0.28, side: -1 },
    { t: 0.42, side: 1 },
    { t: 0.58, side: -1 },
    { t: 0.72, side: 1 },
  ];
  const bloom = p.bloom;
  const budScale = 1 + clamp(p.health * 0.3) - bloom * 0.4;
  const inhale = p.inhale;
  return (
    <g>
      {/* saksı gölgesi */}
      <ellipse cx={POT.x + 10} cy={POT.y + 4} rx={86} ry={14} fill="#4A2A20" opacity={0.25} />
      {/* gövde ve yapraklar */}
      <path d={stem} stroke={C.line} strokeWidth={13} fill="none" strokeLinecap="round" />
      <path d={stem} stroke={leafShade} strokeWidth={7} fill="none" strokeLinecap="round" />
      {leaves.map(({ t, side }, i) => {
        const q = at(t);
        const tg = tangent(t);
        const perky = -55 * side;
        const droopAng = 150 * side;
        const a = tg + 90 + lerp(perky, droopAng, p.droop) + Math.sin(frame / 14 + i) * 3 * (1 - p.droop);
        const len = lerp(46, 64, p.health);
        return (
          <g key={i} transform={`translate(${q.x},${q.y}) rotate(${a})`}>
            <path d={`M0,0 C${12},${-len * 0.3} ${12},${-len * 0.8} 0,${-len} C${-14},${-len * 0.75} ${-12},${-len * 0.3} 0,0 Z`} fill={leafFill} stroke={C.line} strokeWidth={LINE_W * 0.8} strokeLinejoin="round" />
            <path d={`M0,-4 L0,${-len * 0.85}`} stroke={leafShade} strokeWidth={2.5} strokeLinecap="round" />
          </g>
        );
      })}
      {/* çiçek başı */}
      <g transform={`translate(${tip.x},${tip.y}) rotate(${headAng}) scale(${1 + inhale * 0.08},${1 - inhale * 0.06})`}>
        {bloom > 0.02
          ? PETAL_COLORS.map((c, i) => {
              const ang = (i / 8) * 360 + 22.5 * (i % 2);
              const L = 34 * bloom * (1 - inhale * 0.25);
              return (
                <g key={i} transform={`rotate(${ang + Math.sin(frame / 10 + i) * 2})`}>
                  <path d={`M0,-6 C${14},${-L * 0.5} ${12},${-L - 10} 0,${-L - 14} C${-12},${-L - 10} ${-14},${-L * 0.5} 0,-6 Z`} fill={c} stroke={C.line} strokeWidth={LINE_W * 0.8} strokeLinejoin="round" />
                </g>
              );
            })
          : null}
        {/* tomurcuk */}
        {bloom < 0.6 ? (
          <g opacity={1 - clamp(bloom * 1.8)} transform={`scale(${budScale})`}>
            <path d="M0,-34 C16,-28 18,-6 10,4 L-10,4 C-18,-6 -16,-28 0,-34 Z" fill={mixHex("#C98A6B", C.rugC, p.health)} stroke={C.line} strokeWidth={LINE_W * 0.8} strokeLinejoin="round" />
            <path d="M-10,4 C-12,-8 -6,-14 0,-10 C6,-14 12,-8 10,4 Z" fill={leafFill} stroke={C.line} strokeWidth={LINE_W * 0.7} strokeLinejoin="round" />
          </g>
        ) : null}
        {bloom > 0.3 ? (
          <g transform={`scale(${clamp(bloom * 1.2)})`}>
            <circle r={19} fill={C.lemon} stroke={C.line} strokeWidth={LINE_W * 0.8} />
            <circle r={19} fill="#F5B83D" opacity={0.35} transform="translate(4,4) scale(0.8)" />
            {p.face > 0.05 ? (
              <g opacity={p.face}>
                {inhale > 0.3 ? (
                  <>
                    <path d="M-10,-3 L-4,-1 M10,-3 L4,-1" stroke={C.line} strokeWidth={2.6} strokeLinecap="round" />
                    <ellipse cx={0} cy={8} rx={4} ry={5 * inhale} fill={C.mouth} />
                  </>
                ) : (
                  <>
                    <path d="M-11,-2 Q-7,-7 -3,-2 M3,-2 Q7,-7 11,-2" stroke={C.line} strokeWidth={2.6} fill="none" strokeLinecap="round" />
                    <path d="M-6,6 Q0,12 6,6" stroke={C.line} strokeWidth={2.6} fill="none" strokeLinecap="round" />
                  </>
                )}
                <circle cx={-12} cy={5} r={3} fill={C.blush} opacity={0.7} />
                <circle cx={12} cy={5} r={3} fill={C.blush} opacity={0.7} />
              </g>
            ) : null}
          </g>
        ) : null}
      </g>
      {/* saksı */}
      <path d={`M${POT.x - 56},${POT.soilY + 14} L${POT.x - 46},${POT.y} Q${POT.x},${POT.y + 8} ${POT.x + 46},${POT.y} L${POT.x + 56},${POT.soilY + 14} Z`} fill={C.terracotta} stroke={C.line} strokeWidth={LINE_W} strokeLinejoin="round" />
      <path d={`M${POT.x + 24},${POT.soilY + 20} L${POT.x + 26},${POT.y - 4} Q${POT.x + 40},${POT.y - 2} ${POT.x + 46},${POT.y - 2} L${POT.x + 54},${POT.soilY + 18} Z`} fill={C.terracottaShade} />
      <path d={`M${POT.x - 40},${POT.soilY + 64} q10,-10 20,0 t20,0 t20,0 t20,0`} stroke={C.lemon} strokeWidth={4} fill="none" strokeLinecap="round" opacity={0.85} />
      <rect x={POT.x - POT.rimHalfW} y={POT.soilY - 6} width={POT.rimHalfW * 2} height={24} rx={6} fill={C.terracotta} stroke={C.line} strokeWidth={LINE_W} />
      <rect x={POT.x + 30} y={POT.soilY - 4} width={36} height={20} rx={5} fill={C.terracottaShade} />
      <ellipse cx={POT.x} cy={POT.soilY - 4} rx={POT.rimHalfW - 9} ry={7} fill={mixHex(C.soil, C.soilWet, p.soilWet)} />
      {/* kuru toprak çatlakları → ıslanınca kaybolur */}
      <path d={`M${POT.x - 30},${POT.soilY - 5} l8,2 l6,-2 M${POT.x + 12},${POT.soilY - 3} l8,-2 l6,2`} stroke="#8A6146" strokeWidth={2} opacity={1 - p.soilWet} fill="none" />
    </g>
  );
};
