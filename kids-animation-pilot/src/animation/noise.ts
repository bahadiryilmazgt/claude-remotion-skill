// Deterministik gürültü: her render aynı sonucu verir (Math.random yok).
export function hash(n: number): number {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
}
/** 1B değer gürültüsü (yumuşak), çıktı -1..1 */
export function noise1(x: number, seed = 0): number {
  const i = Math.floor(x);
  const f = x - i;
  const u = f * f * (3 - 2 * f);
  const a = hash(i + seed * 101.3);
  const b = hash(i + 1 + seed * 101.3);
  return (a + (b - a) * u) * 2 - 1;
}
