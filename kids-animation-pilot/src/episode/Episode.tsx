// ─────────────────────────────────────────────────────────────────────────────
// TUHAF İŞLER ATÖLYESİ — Bölüm 1: "Bulutun Peşinde!"  (60 sn · 1920×1080 · 24 fps)
// Tek SVG sahne + kamera; tüm hareket src/timeline/performance.ts'den okunur.
// ─────────────────────────────────────────────────────────────────────────────
import React from "react";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame, getStaticFiles, Img } from "remotion";
import { C } from "../theme/palette";
import { getAda, getBip, getCloud, getCamera, POT } from "../timeline/performance";
import { EV } from "../timeline/episode";
import { CameraLayer } from "../camera/CameraController";
import { WorkshopBack, Sunbeam, ForegroundDecor } from "../environment/WorkshopEnvironment";
import { CharacterAda } from "../characters/ada/CharacterAda";
import { CharacterBip } from "../characters/bip/CharacterBip";
import { MiniCloud } from "../characters/cloud/MiniCloud";
import { ContactShadow } from "../characters/parts";
import { RainEffect } from "../effects/RainEffect";
import { BloomSparkles, PetalBurst, IdeaSpark, ShockLines, SpeedLines } from "../effects/Sparkles";
import { TitleBadge } from "./TitleBadge";

export const MIX_FILE = "audio/mix/episode_mix.wav";

export const EpisodeFrame: React.FC<{ frame: number }> = ({ frame }) => {
  const cam = getCamera(frame);
  const ada = getAda(frame);
  const bip = getBip(frame);
  const cloud = getCloud(frame);
  const runAmt = frame >= 374 && frame < 404 ? Math.min(1, Math.max(0, (Math.abs(bip.x - getBip(Math.max(0, frame - 1)).x) - 8) / 8)) : 0;
  return (
    <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: "absolute", inset: 0 }}>
      <CameraLayer cam={cam}>
        <WorkshopBack frame={frame} camX={cam.x} camY={cam.y} />
        <ContactShadow x={ada.x} y={ada.y} w={92} hop={ada.body.hop} />
        <ContactShadow x={bip.x} y={bip.y} w={62} hop={bip.body.hop} />
        <CharacterAda s={ada} />
        <SpeedLines frame={frame} x={bip.x} y={bip.y} dir={bip.facing} amount={runAmt} />
        <CharacterBip s={bip} frame={frame} />
        <PetalBurst frame={frame} x={POT.x + 18} y={640} start={EV.sneeze} floorY={990} />
        <BloomSparkles frame={frame} x={POT.x + 8} y={640} start={EV.flowerBloom[0] + 8} />
        <MiniCloud s={cloud} frame={frame} />
        <RainEffect frame={frame} />
        <ShockLines frame={frame} x={bip.x} y={bip.y - 170} start={0} dur={16} r={100} />
        <ShockLines frame={frame} x={bip.x} y={bip.y - 170 - bip.body.hop} start={EV.sneeze} dur={14} r={100} />
        <ShockLines frame={frame} x={ada.x} y={ada.y - 390} start={EV.adaLooksUp} dur={14} r={110} />
        <IdeaSpark frame={frame} x={ada.x + 110} y={ada.y - 500} start={EV.adaIdea} />
        <Sunbeam frame={frame} />
      </CameraLayer>
      <CameraLayer cam={cam} parallax={1.28}>
        <ForegroundDecor frame={frame} />
      </CameraLayer>
    </svg>
  );
};

export const Episode: React.FC<{ withAudio?: boolean }> = ({ withAudio = true }) => {
  const frame = useCurrentFrame();
  const hasMix = withAudio && getStaticFiles().some((f) => f.name === MIX_FILE);
  return (
    <AbsoluteFill style={{ background: C.wall }}>
      <EpisodeFrame frame={frame} />
      {/* sıcak ışık derecelendirmesi + kağıt dokusu + vinyet */}
      <AbsoluteFill
        style={{
          background: "radial-gradient(ellipse at 52% 18%, rgba(255,226,160,0.22), rgba(255,226,160,0) 60%)",
          mixBlendMode: "soft-light",
        }}
      />
      <AbsoluteFill style={{ opacity: 0.07, mixBlendMode: "multiply" }}>
        <Img src={staticFile("textures/paper.png")} style={{ width: 1920, height: 1080, objectFit: "cover" }} />
      </AbsoluteFill>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at center, rgba(0,0,0,0) 62%, rgba(60,30,20,0.28) 100%)" }} />
      <TitleBadge frame={frame} start={EV.titleIn} />
      {hasMix ? <Audio src={staticFile(MIX_FILE)} /> : null}
    </AbsoluteFill>
  );
};
