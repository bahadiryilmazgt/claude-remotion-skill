// Ses tasarımı için zaman çizelgesinden kare bazlı işaret (cue) dökümü üretir.
// Animasyonla aynı TS modüllerini kullandığı için sesler görüntüyle kare kare eşleşir.
// Çıktı: src/generated/audio_cues.json → scripts/build_audio.py okur.
import { writeFileSync } from "node:fs";
import { FPS, TOTAL_FRAMES, SCENES, DIALOGUE, EV } from "../src/timeline/episode";
import { getAda, getBip, getCloud, getPlant, getMachine, getCamera, footstepCues, panicJitter, Cam } from "../src/timeline/performance";
import { getDrops } from "../src/effects/rainSim";

const r3 = (v: number) => Math.round(v * 1000) / 1000;
/** Dünya x'ini o karedeki kamera görüntüsünde stereo konuma çevirir (-1 sol … +1 sağ) */
const panAt = (x: number, f: number) => {
  const cam: Cam = getCamera(Math.max(0, Math.min(TOTAL_FRAMES - 1, Math.round(f))));
  const sx = (x - cam.x) * cam.z + 960;
  return r3(Math.max(-1, Math.min(1, (sx - 960) / 960)));
};
const numSum = (a: object, b: object) =>
  Object.keys(a).reduce((acc, k) => {
    const va = (a as Record<string, unknown>)[k];
    const vb = (b as Record<string, unknown>)[k];
    return typeof va === "number" && typeof vb === "number" ? acc + Math.abs(va - vb) : acc;
  }, 0);

const frames = {
  rain: [] as number[],
  cloudPan: [] as number[],
  cloudPuff: [] as number[],
  cloudBlow: [] as number[],
  bipMotion: [] as number[],
  bipPan: [] as number[],
  bipPanic: [] as number[],
  adaPan: [] as number[],
  plantHealth: [] as number[],
  plantBloom: [] as number[],
  machine: [] as number[],
  camZoom: [] as number[],
};
for (let f = 0; f < TOTAL_FRAMES; f++) {
  const b = getBip(f);
  const pb = getBip(Math.max(0, f - 1));
  const c = getCloud(f);
  const p = getPlant(f);
  frames.rain.push(r3(c.rain));
  frames.cloudPan.push(panAt(c.x, f));
  frames.cloudPuff.push(r3(c.puff));
  frames.cloudBlow.push(r3(c.blow));
  // servo hareket enerjisi: eklem açılarındaki kare-kare değişim
  const motion = numSum(b.arms, pb.arms) + numSum(b.head, pb.head) * 1.5 + numSum(b.body, pb.body) * 0.6;
  frames.bipMotion.push(r3(f === 0 ? 0 : motion));
  frames.bipPan.push(panAt(b.x, f));
  frames.bipPanic.push(r3(Math.min(1, panicJitter(f))));
  frames.adaPan.push(panAt(getAda(f).x, f));
  frames.plantHealth.push(r3(p.health));
  frames.plantBloom.push(r3(p.bloom));
  frames.machine.push(r3(getMachine(f).active));
  frames.camZoom.push(r3(getCamera(f).z));
}

const drops = getDrops()
  .filter((d) => d.land >= 0 && d.land < TOTAL_FRAMES)
  .map((d) => ({ t: r3(d.land), s: d.surface, pan: panAt(d.x + d.vx * (d.land - d.spawn), d.land) }));

const steps = footstepCues();
const footsteps = [
  ...steps.ada.map((s) => ({ who: "ADA", t: s.frame, gait: s.gait, pan: panAt(s.x, s.frame) })),
  ...steps.bip.map((s) => ({ who: "BIP", t: s.frame, gait: s.gait, pan: panAt(s.x, s.frame) })),
].sort((a, b) => a.t - b.t);

const dialogue = DIALOGUE.map((d) => {
  const mid = (d.start + d.end) / 2;
  const x = d.speaker === "ADA" ? getAda(Math.round(mid)).x : d.speaker === "BIP" ? getBip(Math.round(mid)).x : 1606;
  return { id: d.id, speaker: d.speaker, start: d.start, end: d.end, pan: panAt(x, mid) };
});

const out = {
  fps: FPS,
  totalFrames: TOTAL_FRAMES,
  scenes: SCENES.map((s) => ({ id: s.id, from: s.from, to: s.to, title: s.title })),
  ev: EV,
  dialogue,
  footsteps,
  drops,
  frames,
};
writeFileSync(new URL("../src/generated/audio_cues.json", import.meta.url), JSON.stringify(out));
console.log(`audio_cues.json: ${dialogue.length} replik, ${footsteps.length} adım, ${drops.length} damla`);
