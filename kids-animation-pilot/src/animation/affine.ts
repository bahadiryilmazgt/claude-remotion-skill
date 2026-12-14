// Küçük 2B afin matris yardımcıları (SVG transform zinciriyle birebir aynı sıra).
export type M = [number, number, number, number, number, number]; // a b c d e f
export const I: M = [1, 0, 0, 1, 0, 0];
export const mul = (m: M, n: M): M => [
  m[0] * n[0] + m[2] * n[1],
  m[1] * n[0] + m[3] * n[1],
  m[0] * n[2] + m[2] * n[3],
  m[1] * n[2] + m[3] * n[3],
  m[0] * n[4] + m[2] * n[5] + m[4],
  m[1] * n[4] + m[3] * n[5] + m[5],
];
export const T = (x: number, y: number): M => [1, 0, 0, 1, x, y];
export const S = (x: number, y = x): M => [x, 0, 0, y, 0, 0];
export const R = (deg: number): M => {
  const r = (deg * Math.PI) / 180;
  return [Math.cos(r), Math.sin(r), -Math.sin(r), Math.cos(r), 0, 0];
};
/** px,py etrafında döndür */
export const Rp = (deg: number, px: number, py: number): M => mul(T(px, py), mul(R(deg), T(-px, -py)));
export const chain = (...ms: M[]) => ms.reduce((a, b) => mul(a, b), I);
export const apply = (m: M, x: number, y: number) => ({ x: m[0] * x + m[2] * y + m[4], y: m[1] * x + m[3] * y + m[5] });
