// Parıltı ve çiçek yaprağı efektleri (deterministik parçacıklar).
import React from "react";
import { C } from "../theme/palette";
import { hash } from "../animation/noise";
import { clamp, ease } from "../animation/easing";

const Star: React.FC<{ x: number; y: number; r: number; rot: number; color: string; op: number }> = ({ x, y, r, rot, color, op }) => (
  <g transform={`translate(${x},${y}) rotate(${rot})`} opacity={op}>
    <path d={`M0,${-r} Q${r * 0.18},${-r * 0.18} ${r},0 Q${r * 0.18},${r * 0.18} 0,${r} Q${-r * 0.18},${r * 0.18} ${-r},0 Q${-r * 0.18},${-r * 0.18} 0,${-r} Z`} fill={color} stroke={C.line} strokeWidth={Math.max(1.2, r * 0.12)} strokeLinejoin="round" />
  </g>
);

/** Çiçek açınca etrafa yayılan ışık parçacıkları */
export const BloomSparkles: React.FC<{ frame: number; x: number; y: number; start: number }> = ({ frame, x, y, start }) => {
  const t = frame - start;
  if (t < 0 || t > 70) return null;
  const colors = [C.lemon, C.white, C.pink, C.led, C.lemon];
  return (
    <g>
      {Array.from({ length: 22 }).map((_, i) => {
        const ang = (i / 22) * Math.PI * 2 + hash(i) * 0.4;
        const speed = 2.2 + hash(i * 3.3) * 3.2;
        const life = 34 + hash(i * 5.1) * 30;
        const k = clamp(t / life);
        if (k >= 1) return null;
        const d = ease.out(k) * speed * life * 0.9;
        const px = x + Math.cos(ang) * d;
        const py = y + Math.sin(ang) * d * 0.8 - k * 30;
        const r = (5 + hash(i * 9) * 8) * Math.sin(Math.PI * Math.min(1, k * 1.2 + 0.05));
        return <Star key={i} x={px} y={py} r={Math.max(0.5, r)} rot={t * 6 + i * 20} color={colors[i % colors.length]} op={1 - k * 0.6} />;
      })}
      <circle cx={x} cy={y} r={20 + t * 3} fill="none" stroke={C.white} strokeWidth={Math.max(0, 6 - t * 0.3)} opacity={clamp(1 - t / 18)} />
    </g>
  );
};

/** Hapşırıkla saçılan rengârenk yapraklar: havada süzülür, yere iner */
export const PetalBurst: React.FC<{ frame: number; x: number; y: number; start: number; floorY: number }> = ({ frame, x, y, start, floorY }) => {
  const t = frame - start;
  if (t < 0) return null;
  const colors = [C.rugC, C.pink, C.lemon, C.lilac, C.rugA];
  return (
    <g>
      {Array.from({ length: 26 }).map((_, i) => {
        const ang = -Math.PI * (0.05 + hash(i * 1.3) * 0.9) - (hash(i) > 0.7 ? 0.3 : 0);
        const v = 6 + hash(i * 4.4) * 9;
        const drag = 0.9;
        // sürüklenmeli fırlatma + yavaş düşüş (yaprak)
        const k = (1 - Math.pow(drag, t)) / (1 - drag);
        let px = x + Math.cos(ang) * v * k - 10 * (hash(i * 2) - 0.2) * Math.min(t, 30) * 0.3;
        let py = y + Math.sin(ang) * v * k + Math.max(0, t - 8) * (0.9 + hash(i * 6) * 0.6);
        px += Math.sin(t / 6 + i) * 10 * Math.min(1, t / 20);
        const landed = py >= floorY - hash(i * 8) * 20;
        if (landed) py = floorY - hash(i * 8) * 20;
        const rot = landed ? i * 37 : t * (8 + hash(i) * 10) + i * 40;
        const sx = landed ? 1 : Math.cos(t / 4 + i);
        return (
          <g key={i} transform={`translate(${px},${py}) rotate(${rot}) scale(${sx},1)`}>
            <path d="M0,-11 C7,-7 7,6 0,10 C-7,6 -7,-7 0,-11 Z" fill={colors[i % colors.length]} stroke={C.line} strokeWidth={2} />
          </g>
        );
      })}
      {/* polen pufu */}
      {t < 20 ? <circle cx={x + 30} cy={y} r={10 + t * 4} fill={C.lemon} opacity={0.5 * (1 - t / 20)} /> : null}
    </g>
  );
};

/** Ada'nın "fikir" anı: kafasının yanında parlayan yıldız + ışın çizgileri */
export const IdeaSpark: React.FC<{ frame: number; x: number; y: number; start: number }> = ({ frame, x, y, start }) => {
  const t = frame - start;
  if (t < 0 || t > 40) return null;
  const pop = ease.outBack(clamp(t / 6));
  const fade = clamp(1 - (t - 26) / 14);
  return (
    <g opacity={fade} transform={`translate(${x},${y}) scale(${pop})`}>
      {Array.from({ length: 8 }).map((_, i) => {
        const a = (i / 8) * Math.PI * 2;
        const r0 = 34 + t * 0.6;
        return <path key={i} d={`M${Math.cos(a) * r0},${Math.sin(a) * r0} L${Math.cos(a) * (r0 + 18)},${Math.sin(a) * (r0 + 18)}`} stroke={C.lemon} strokeWidth={6} strokeLinecap="round" />;
      })}
      <Star x={0} y={0} r={26} rot={t * 4} color={C.lemon} op={1} />
      <circle r={6} fill={C.white} />
    </g>
  );
};

/** Çizgi film şok çizgileri (BİP'in ilk şaşkınlığı, hapşırık irkilmesi) */
export const ShockLines: React.FC<{ frame: number; x: number; y: number; start: number; dur: number; r?: number }> = ({ frame, x, y, start, dur, r = 90 }) => {
  const t = frame - start;
  if (t < 0 || t > dur) return null;
  const k = clamp(t / dur);
  const op = Math.sin(Math.PI * Math.min(1, k * 1.3));
  return (
    <g opacity={op}>
      {Array.from({ length: 9 }).map((_, i) => {
        const a = -Math.PI / 2 + (i - 4) * 0.28;
        const jitter = (Math.floor(t / 2) % 2) * 4;
        const r0 = r + jitter;
        return <path key={i} d={`M${x + Math.cos(a) * r0},${y + Math.sin(a) * r0} L${x + Math.cos(a) * (r0 + 26)},${y + Math.sin(a) * (r0 + 26)}`} stroke={C.line} strokeWidth={5} strokeLinecap="round" />;
      })}
    </g>
  );
};

/** Hız çizgileri (koşu) */
export const SpeedLines: React.FC<{ frame: number; x: number; y: number; dir: number; amount: number }> = ({ frame, x, y, dir, amount }) => {
  if (amount < 0.05) return null;
  return (
    <g opacity={amount * 0.8}>
      {[0, 1, 2, 3].map((i) => {
        const yy = y - 40 - i * 34;
        const len = 40 + hash(i + Math.floor(frame / 2)) * 50;
        const x0 = x - dir * (70 + i * 6);
        return <path key={i} d={`M${x0},${yy} L${x0 - dir * len},${yy}`} stroke={C.line} strokeWidth={4} strokeLinecap="round" opacity={0.6} />;
      })}
    </g>
  );
};
