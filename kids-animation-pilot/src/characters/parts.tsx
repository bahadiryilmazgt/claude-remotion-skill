// Ortak çizim parçaları: konturlu uzuvlar, eller, gölge yönü.
import React from "react";
import { C, LINE_W } from "../theme/palette";

export type P = { x: number; y: number };
export const rad = (d: number) => (d * Math.PI) / 180;
/** Açı konvansiyonu: 0 = aşağı, + = ileri (+x). */
export const dirOf = (deg: number): P => ({ x: Math.sin(rad(deg)), y: Math.cos(rad(deg)) });
export const add = (a: P, b: P, k = 1): P => ({ x: a.x + b.x * k, y: a.y + b.y * k });
const poly = (pts: P[]) => pts.map((p, i) => `${i ? "L" : "M"}${p.x.toFixed(2)},${p.y.toFixed(2)}`).join(" ");

/** Konturlu, gölgeli uzuv (kol / bacak). sh: gölge tarafı (+1 sağ, -1 sol, yerel uzayda). */
export const Limb: React.FC<{ pts: P[]; w: number; fill: string; shade?: string; sh: number; line?: string }> = ({
  pts,
  w,
  fill,
  shade,
  sh,
  line = C.line,
}) => {
  const d = poly(pts);
  const shades: string[] = [];
  if (shade) {
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const len = Math.hypot(dx, dy) || 1;
      let nx = -dy / len;
      let ny = dx / len;
      if (nx * sh + ny * 0.35 < 0) {
        nx = -nx;
        ny = -ny;
      }
      const o = w * 0.25;
      const inset = Math.min(len * 0.3, w * 0.2);
      const ux = dx / len;
      const uy = dy / len;
      shades.push(
        `M${(a.x + nx * o + ux * inset).toFixed(2)},${(a.y + ny * o + uy * inset).toFixed(2)} L${(b.x + nx * o - ux * inset * 0.2).toFixed(2)},${(b.y + ny * o - uy * inset * 0.2).toFixed(2)}`,
      );
    }
  }
  return (
    <g>
      <path d={d} stroke={line} strokeWidth={w + LINE_W * 2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <path d={d} stroke={fill} strokeWidth={w} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      {shade ? (
        <path d={shades.join(" ")} stroke={shade} strokeWidth={w * 0.34} fill="none" strokeLinecap="round" opacity={0.9} />
      ) : null}
    </g>
  );
};

/** Eldiven tarzı el. Yerel: bilek (0,0), parmaklar +y yönünde. kind: 0 rahat 1 yumruk 2 işaret 3 açık 4 başparmak 5 tutuş */
export const Hand: React.FC<{ kind: number; fill: string; shade: string; size?: number; flipThumb?: boolean }> = ({
  kind,
  fill,
  shade,
  size = 1,
  flipThumb = false,
}) => {
  const k = Math.round(kind);
  const tx = flipThumb ? -1 : 1;
  const st = { stroke: C.line, strokeWidth: LINE_W * 0.85, strokeLinejoin: "round" as const };
  return (
    <g transform={`scale(${size})`}>
      {k === 2 ? (
        <path d="M-4,12 C-5,26 -4,36 0,40 C4,41 8,36 7,26 L7,12 Z" fill={fill} {...st} />
      ) : null}
      {k === 4 ? <path d={`M${-8 * tx},4 C${-20 * tx},2 ${-22 * tx},-8 ${-16 * tx},-12 C${-10 * tx},-14 ${-6 * tx},-6 ${-4 * tx},2 Z`} fill={fill} {...st} /> : null}
      {k === 3 ? (
        <g>
          <path d="M-13,4 C-17,14 -16,28 -8,32 C-2,35 8,35 12,30 C17,24 16,12 12,4 Z" fill={fill} {...st} />
          <path d={`M${12 * tx},10 C${22 * tx},8 ${24 * tx},18 ${16 * tx},22`} fill={fill} {...st} />
          <path d="M-5,22 L-5,32 M1,22 L1,33 M7,21 L7,31" stroke={C.line} strokeWidth={2.2} strokeLinecap="round" />
        </g>
      ) : k === 1 || k === 2 || k === 4 || k === 5 ? (
        <g>
          <ellipse cx={0} cy={14} rx={13} ry={13} fill={fill} {...st} />
          <path d="M-7,20 Q0,25 7,20" stroke={shade} strokeWidth={3} fill="none" strokeLinecap="round" />
        </g>
      ) : (
        <g>
          <path d="M-11,3 C-14,12 -12,26 -4,29 C3,32 11,27 12,18 C13,10 11,4 9,2 Z" fill={fill} {...st} />
          <path d={`M${10 * tx},8 C${17 * tx},9 ${18 * tx},16 ${12 * tx},19`} fill={fill} {...st} />
        </g>
      )}
    </g>
  );
};

/** Yer gölgesi: zıplarken küçülür, hafifler */
export const ContactShadow: React.FC<{ x: number; y: number; w: number; hop: number }> = ({ x, y, w, hop }) => {
  const k = Math.max(0.35, 1 - hop / 260);
  return <ellipse cx={x} cy={y + 4} rx={w * k} ry={w * 0.16 * k} fill="#4A2A20" opacity={0.22 * k + 0.05} />;
};
