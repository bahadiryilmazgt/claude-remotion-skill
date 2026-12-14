// BİP'in çıkarılabilir anteni: klips + çubuk + sarı ışıklı ampul. Yerel orijin: taban, uç yukarıda (-42).
import React from "react";
import { C, LINE_W } from "../../theme/palette";

export const Antenna: React.FC<{ glow: number; clip?: boolean }> = ({ glow, clip = true }) => (
  <g>
    <circle cx={0} cy={-42} r={34 * glow} fill={C.bulbGlow} opacity={0.18 * glow} />
    <circle cx={0} cy={-42} r={22 * glow} fill={C.bulbGlow} opacity={0.3 * glow} />
    {clip ? (
      <path d="M-10,2 L10,2 L8,-6 L-8,-6 Z" fill={C.bulb} stroke={C.line} strokeWidth={LINE_W * 0.7} strokeLinejoin="round" />
    ) : null}
    <path d="M0,-4 C2,-16 -2,-26 0,-34" stroke={C.line} strokeWidth={8} fill="none" strokeLinecap="round" />
    <path d="M0,-4 C2,-16 -2,-26 0,-34" stroke={C.chrome} strokeWidth={4} fill="none" strokeLinecap="round" />
    <circle cx={0} cy={-42} r={10.5} fill={C.bulb} stroke={C.line} strokeWidth={LINE_W * 0.8} />
    <circle cx={0} cy={-42} r={6} fill={C.bulbHot} opacity={0.6 + 0.4 * Math.min(1, glow)} />
    <circle cx={-3.5} cy={-45.5} r={2.6} fill={C.white} />
  </g>
);
