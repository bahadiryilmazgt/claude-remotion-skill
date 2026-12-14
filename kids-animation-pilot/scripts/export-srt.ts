// Türkçe altyazı (.srt) — merkezi zaman çizelgesindeki replik zamanlarından üretilir.
// Okunabilirlik: her altyazı en az 1.2 sn ekranda kalır, sonraki replikle çakışmaz.
import { mkdirSync, writeFileSync } from "node:fs";
import { DIALOGUE, FPS, TOTAL_FRAMES } from "../src/timeline/episode";

const MIN_S = 1.2;
const TAIL_S = 0.35;
const GAP_FRAMES = 2;

const ts = (sec: number) => {
  const ms = Math.round(sec * 1000);
  const h = Math.floor(ms / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  const s = Math.floor((ms % 60000) / 1000);
  const r = ms % 1000;
  const p = (n: number, w = 2) => String(n).padStart(w, "0");
  return `${p(h)}:${p(m)}:${p(s)},${p(r, 3)}`;
};

const label: Record<string, string> = { FLOWER: "[Çiçek] " };
const blocks = DIALOGUE.map((d, i) => {
  const next = DIALOGUE[i + 1];
  const start = d.start / FPS;
  let end = Math.max(d.end / FPS + TAIL_S, start + MIN_S);
  const limit = (next ? next.start - GAP_FRAMES : TOTAL_FRAMES) / FPS;
  end = Math.min(end, limit);
  return `${i + 1}\n${ts(start)} --> ${ts(end)}\n${label[d.speaker] ?? ""}${d.text}\n`;
});
const srt = blocks.join("\n");
const root = new URL("../", import.meta.url);
mkdirSync(new URL("subtitles/", root), { recursive: true });
writeFileSync(new URL("subtitles/bulutun_pesinde.tr.srt", root), srt);
writeFileSync(new URL("final_episode.tr.srt", root), srt);
console.log(srt);
