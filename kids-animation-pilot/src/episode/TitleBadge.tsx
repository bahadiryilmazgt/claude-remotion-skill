// Final: dizi + bölüm adı rozeti (son ~1 sn).
import React from "react";
import { interpolate, spring, useVideoConfig } from "remotion";
import { C, FONT } from "../theme/palette";

export const TitleBadge: React.FC<{ frame: number; start: number }> = ({ frame, start }) => {
  const { fps } = useVideoConfig();
  const t = frame - start;
  if (t < 0) return null;
  const p = spring({ frame: t, fps, config: { damping: 11, stiffness: 160, mass: 0.7 } });
  const p2 = spring({ frame: t - 5, fps, config: { damping: 12, stiffness: 150, mass: 0.7 } });
  const y = interpolate(p, [0, 1], [60, 0]);
  return (
    <div
      style={{
        position: "absolute",
        right: 70,
        bottom: 60,
        transform: `translateY(${y}px) rotate(${interpolate(p, [0, 1], [-8, -3])}deg) scale(${interpolate(p, [0, 1], [0.7, 1])})`,
        opacity: p,
        fontFamily: FONT,
        textAlign: "center",
      }}
    >
      <div
        style={{
          background: C.wood,
          border: `6px solid ${C.line}`,
          borderRadius: 26,
          padding: "14px 34px 10px",
          boxShadow: `0 10px 0 ${C.woodDeep}`,
        }}
      >
        <div style={{ fontSize: 30, fontWeight: 800, color: C.lemon, WebkitTextStroke: `2px ${C.line}`, letterSpacing: 1 }}>TUHAF İŞLER ATÖLYESİ</div>
        <div
          style={{
            fontSize: 52,
            fontWeight: 800,
            color: C.white,
            WebkitTextStroke: `3px ${C.line}`,
            lineHeight: 1.05,
            transform: `scale(${interpolate(p2, [0, 1], [0.6, 1])})`,
            opacity: Math.max(0, Math.min(1, p2)),
          }}
        >
          Bulutun Peşinde!
        </div>
      </div>
    </div>
  );
};
