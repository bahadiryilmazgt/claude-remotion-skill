import React from "react";
import { Composition } from "remotion";
import { loadFonts } from "./theme/fonts";
import { Episode } from "./episode/Episode";
import { FPS, TOTAL_FRAMES, WIDTH, HEIGHT } from "./timeline/episode";
import { ModelSheetAda, ModelSheetBip, ModelSheetCloud } from "./sheets/ModelSheets";

loadFonts();

export const Root: React.FC = () => (
  <>
    <Composition id="Episode" component={Episode} durationInFrames={TOTAL_FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{ withAudio: true }} />
    {/* Karakter model paftaları (tek kare): npx remotion still src/index.ts ModelSheetAda characters/model_sheet_ada.png */}
    <Composition id="ModelSheetAda" component={ModelSheetAda} durationInFrames={1} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="ModelSheetBip" component={ModelSheetBip} durationInFrames={1} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="ModelSheetCloud" component={ModelSheetCloud} durationInFrames={1} fps={FPS} width={WIDTH} height={HEIGHT} />
  </>
);
