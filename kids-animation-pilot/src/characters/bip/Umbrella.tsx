// Şemsiye: kapalı → açılma → ters dönme. Yerel orijin: sap tutamağı (el), kanopi merkezi `top`ta.
import React from "react";
import { C, LINE_W } from "../../theme/palette";
import { clamp, ease } from "../../animation/easing";

export const UMBRELLA_TOP = { x: -58, y: -154 }; // tutamaktan kanopi merkezine (yerel)

const Canopy: React.FC<{ open: number; flip: number; frame: number }> = ({ open, flip, frame }) => {
  const hw = 18 + 80 * open;
  const domeH = 12 + 50 * open;
  // flip: 0 normal kubbe, 1 ters (kâse) — kubbenin y ölçeği -1'e döner, kenarlar yukarı savrulur
  const sy = 1 - 2 * flip;
  const flap = flip * Math.sin(frame * 1.3) * 6;
  const segs = 6;
  const edge: string[] = [];
  for (let i = 0; i < segs; i++) {
    const x0 = -hw + (2 * hw * i) / segs;
    const x1 = -hw + (2 * hw * (i + 1)) / segs;
    edge.push(`Q${(x0 + x1) / 2},${-10 * open + (i % 2 ? flap : -flap)} ${x1},0`);
  }
  const d = `M${-hw},0 C${-hw},${-domeH * 1.1} ${hw},${-domeH * 1.1} ${hw},0 ${edge.reverse().join(" ").replace(/Q/g, "Q")}`;
  // şerit paneller
  const stripes = [];
  for (let i = 0; i < segs; i += 2) {
    const x0 = -hw + (2 * hw * i) / segs;
    const x1 = -hw + (2 * hw * (i + 1)) / segs;
    stripes.push(<path key={i} d={`M${(x0 + x1) / 2},${-domeH * 0.86} L${x0},0 L${x1},0 Z`} fill={C.light2} opacity={0.95} />);
  }
  return (
    <g transform={`scale(1,${sy})`}>
      <path d={`M${-hw},0 C${-hw},${-domeH * 1.1} ${hw},${-domeH * 1.1} ${hw},0 Z`} fill={C.red} stroke={C.line} strokeWidth={LINE_W} strokeLinejoin="round" />
      <g clipPath="none">{open > 0.5 ? stripes : null}</g>
      <path d={d} fill="none" stroke={C.line} strokeWidth={LINE_W * 0.6} opacity={0.5} />
      {open > 0.3
        ? [-0.66, -0.33, 0, 0.33, 0.66].map((k) => (
            <path key={k} d={`M0,${-domeH * 0.86} Q${k * hw * 0.6},${-domeH * 0.7} ${k * hw},0`} stroke={C.line} strokeWidth={2} fill="none" opacity={0.45} />
          ))
        : null}
      <path d={`M0,${-domeH * 0.84} l0,-14`} stroke={C.line} strokeWidth={5} strokeLinecap="round" />
    </g>
  );
};

export const Umbrella: React.FC<{ state: string; age: number; frame: number }> = ({ state, age, frame }) => {
  if (state === "none") return null;
  const open = state === "closed" ? 0 : state === "open" ? ease.outBack(clamp(age / 5)) : 1;
  const flip = state === "flipped" || state === "thrown" ? ease.outBack(clamp(age / 4)) : 0;
  let tx = 0;
  let ty = 0;
  let rot = 0;
  if (state === "thrown") {
    tx = age * 30;
    ty = -age * 34 + age * age * 0.3;
    rot = age * 26;
  }
  const top = UMBRELLA_TOP;
  const shaftAng = (Math.atan2(top.x, -top.y) * 180) / Math.PI;
  return (
    <g transform={`translate(${tx},${ty}) rotate(${rot})`}>
      {/* J tutamak */}
      <path d="M0,0 C0,12 14,14 14,4" stroke={C.line} strokeWidth={9} fill="none" strokeLinecap="round" />
      <path d="M0,0 C0,12 14,14 14,4" stroke={C.woodDark} strokeWidth={5} fill="none" strokeLinecap="round" />
      <path d={`M0,0 L${top.x},${top.y}`} stroke={C.line} strokeWidth={7} strokeLinecap="round" />
      <path d={`M0,0 L${top.x},${top.y}`} stroke={C.chrome} strokeWidth={3.5} strokeLinecap="round" />
      <g transform={`translate(${top.x},${top.y}) rotate(${shaftAng})`}>
        {open < 0.05 ? (
          <path d="M-10,0 C-12,-40 -4,-90 0,-104 C4,-90 12,-40 10,0 Z" fill={C.red} stroke={C.line} strokeWidth={LINE_W} strokeLinejoin="round" transform="translate(0,70)" />
        ) : (
          <Canopy open={open} flip={flip} frame={frame} />
        )}
      </g>
    </g>
  );
};
