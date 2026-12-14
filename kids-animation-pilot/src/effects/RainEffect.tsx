// Yağmur damlaları + sıçrama efektleri (dünya uzayında).
import React from "react";
import { C } from "../theme/palette";
import { getDrops, dropY } from "./rainSim";

const SPLASH = 8;

export const RainEffect: React.FC<{ frame: number }> = ({ frame }) => {
  const drops = getDrops();
  const items: React.ReactNode[] = [];
  for (const d of drops) {
    if (frame < d.spawn || frame >= d.land + SPLASH) continue;
    if (frame < d.land) {
      const t = frame - d.spawn;
      const y = Math.min(dropY(d, frame), d.landY - 2);
      const x = d.x + d.vx * t;
      const len = 14 + Math.min(16, t * 1.6);
      items.push(
        <g key={d.id}>
          <path d={`M${x},${y - len} Q${x + 5},${y - 4} ${x},${y} Q${x - 5},${y - 4} ${x},${y - len} Z`} fill={C.drop} stroke={C.dropLine} strokeWidth={1.6} strokeLinejoin="round" />
          <path d={`M${x - 1.2},${y - len * 0.65} L${x - 1.2},${y - len * 0.35}`} stroke={C.white} strokeWidth={1.6} strokeLinecap="round" opacity={0.8} />
        </g>,
      );
    } else {
      const a = (frame - d.land) / SPLASH;
      const x = d.x + d.vx * (d.land - d.spawn);
      const y = d.landY;
      const spread = 6 + a * 16;
      const up = Math.sin(a * Math.PI) * 14;
      const op = 1 - a;
      const soft = d.surface === "soil" || d.surface === "hair";
      items.push(
        <g key={d.id} opacity={op}>
          <ellipse cx={x} cy={y} rx={spread} ry={spread * 0.28} fill="none" stroke={C.dropLine} strokeWidth={2} opacity={0.7} />
          {!soft ? (
            <>
              <circle cx={x - spread * 0.8} cy={y - up} r={2.6 * (1 - a * 0.5)} fill={C.drop} stroke={C.dropLine} strokeWidth={1} />
              <circle cx={x + spread * 0.9} cy={y - up * 0.8} r={2.2 * (1 - a * 0.5)} fill={C.drop} stroke={C.dropLine} strokeWidth={1} />
              <circle cx={x + spread * 0.2} cy={y - up * 1.3} r={1.8} fill={C.drop} />
            </>
          ) : (
            <circle cx={x} cy={y - up * 0.4} r={2} fill={C.drop} />
          )}
        </g>,
      );
    }
  }
  return <g>{items}</g>;
};
