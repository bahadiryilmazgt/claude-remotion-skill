// KAMERA: dünya koordinatından ekrana dönüşüm. parallax < 1 uzak katman, > 1 ön plan.
import React from "react";
import { Cam } from "../timeline/performance";

export const cameraTransform = (cam: Cam, parallax = 1, anchor = { x: 960, y: 600 }) => {
  const z = 1 + (cam.z - 1) * parallax;
  const cx = anchor.x + (cam.x - anchor.x) * parallax;
  const cy = anchor.y + (cam.y - anchor.y) * parallax;
  return `translate(960,540) scale(${z}) translate(${-cx},${-cy})`;
};

export const CameraLayer: React.FC<{ cam: Cam; parallax?: number; children: React.ReactNode }> = ({ cam, parallax = 1, children }) => (
  <g transform={cameraTransform(cam, parallax)}>{children}</g>
);
