// KARAKTER MODEL PAFTALARI — bölümdeki aynı rig'lerle çizilir (tutarlılık referansı).
// Pozlar bölümün gerçek karelerinden alınır; yalnızca konum, ıslaklık ve göz kırpma sıfırlanır.
import React from "react";
import { AbsoluteFill } from "remotion";
import { C, FONT } from "../theme/palette";
import { getAda, getBip, getCloud } from "../timeline/performance";
import { CharacterAda } from "../characters/ada/CharacterAda";
import { CharacterBip } from "../characters/bip/CharacterBip";
import { MiniCloud } from "../characters/cloud/MiniCloud";
import { ContactShadow } from "../characters/parts";
import { Plant } from "../environment/Plant";
import { POT } from "../timeline/performance";
import { ADA_FACES, BIP_FACES } from "../animation/FacialExpressions";
import { VISEMES, Speech } from "../animation/TalkingAnimation";

const SILENT: Speech = { speaking: false, shape: VISEMES.X, env: 0, lineId: null, t: 0 };

const Frame: React.FC<{ title: string; subtitle: string; swatches: [string, string][]; children: React.ReactNode }> = ({ title, subtitle, swatches, children }) => (
  <AbsoluteFill style={{ background: "#FBF5EA" }}>
    <svg width={1920} height={1080} viewBox="0 0 1920 1080">
      <defs>
        <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
          <path d="M40 0H0V40" fill="none" stroke="#EADFCB" strokeWidth={1.5} />
        </pattern>
      </defs>
      <rect width={1920} height={1080} fill="url(#grid)" />
      <rect width={1920} height={110} fill={C.line} />
      <text x={48} y={64} fontFamily={FONT} fontWeight={800} fontSize={46} fill="#FFE29A">{title}</text>
      <text x={50} y={96} fontFamily={FONT} fontWeight={600} fontSize={24} fill="#EDE3F5">{subtitle}</text>
      {swatches.map(([name, hex], i) => (
        <g key={name} transform={`translate(${1890 - (swatches.length - i) * 118},28)`}>
          <rect width={56} height={56} rx={12} fill={hex} stroke="#fff" strokeWidth={3} />
          <text x={28} y={78} textAnchor="middle" fontFamily={FONT} fontSize={15} fill="#fff">{name}</text>
        </g>
      ))}
      {children}
    </svg>
  </AbsoluteFill>
);

const Label: React.FC<{ x: number; y: number; text: string; sub?: string }> = ({ x, y, text, sub }) => (
  <g>
    <text x={x} y={y} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={30} fill={C.line}>{text}</text>
    {sub && <text x={x} y={y + 28} textAnchor="middle" fontFamily={FONT} fontWeight={500} fontSize={20} fill={C.lineSoft}>{sub}</text>}
  </g>
);

// [kare, ifade adı, Türkçe etiket, açıklama]
const ADA_POSES: [number, keyof typeof ADA_FACES, string, string][] = [
  [176, "curious", "Meraklı", "makineyi inceler"],
  [1180, "joy", "Mutlu", "alkışlar"],
  [1340, "surprised", "Şaşkın", "yukarı bakar"],
  [304, "sheepish", "Mahcup", "omuz silker"],
  [690, "idea", "Fikir!", "parmak kalkar"],
  [1400, "annoyed", "Sitemkâr", "eller belde"],
];
export const ModelSheetAda: React.FC = () => (
  <Frame
    title="ADA — model paftası"
    subtitle="9 yaş · iki topuz · mercan tişört · turkuaz tulum · kırmızı spor ayakkabı · çiller"
    swatches={[["saç", C.hair], ["ten", C.skin], ["tişört", C.shirt], ["tulum", C.overall], ["ayakkabı", C.shoe]]}
  >
    {ADA_POSES.map(([f, face, label, sub], i) => {
      const base = getAda(f);
      const s = { ...base, x: 0, y: 0, wet: 0, blink: 0, face: ADA_FACES[face], speech: SILENT, hasAntenna: false, body: { ...base.body, hop: 0 } };
      const cx = 165 + i * 318;
      return (
        <g key={f}>
          <g transform={`translate(${cx},850) scale(1.0)`}>
            <ContactShadow x={0} y={0} w={92} hop={0} />
            <CharacterAda s={s} id={`ms-ada-${i}`} />
          </g>
          <Label x={cx} y={935} text={label} sub={sub} />
        </g>
      );
    })}
  </Frame>
);

const BIP_POSES: [number, keyof typeof BIP_FACES, string, string][] = [
  [600, "curious", "Meraklı", "etrafına bakar"],
  [24, "panic", "Panik", "zıplar"],
  [1118, "surprised", "Şaşkın", "geri sıçrar"],
  [790, "determined", "Kararlı", "“peşimden gel!”"],
  [1180, "joy", "Mutlu", "zafer dansı"],
  [1262, "sly", "Kurnaz", "anteni elinde"],
];
export const ModelSheetBip: React.FC = () => (
  <Frame
    title="BİP — model paftası"
    subtitle="~50 cm robot · krem gövde · mavi yüz paneli · LED gözler · sarı ışıklı, çıkarılabilir anten"
    swatches={[["gövde", C.bip], ["panel", C.panel], ["LED", C.led], ["ampul", C.bulb], ["eklem", C.joint]]}
  >
    {BIP_POSES.map(([f, face, label, sub], i) => {
      const base = getBip(f);
      const s = { ...base, x: 0, y: 0, wet: 0, blink: 0, face: BIP_FACES[face], speech: SILENT, umbrella: "none" as const, body: { ...base.body, hop: 0 } };
      const cx = 165 + i * 318;
      return (
        <g key={f}>
          <g transform={`translate(${cx},800) scale(1.55)`}>
            <ContactShadow x={0} y={0} w={62} hop={0} />
            <CharacterBip s={s} frame={f} id={`ms-bip-${i}`} />
          </g>
          <Label x={cx} y={935} text={label} sub={sub} />
        </g>
      );
    })}
  </Frame>
);

const CLOUD_POSES: [number, string, string][] = [
  [60, "Mutlu", "BİP'i takip eder"],
  [430, "Yanak şişirir", "üflemeye hazır"],
  [1030, "Neşeli", "çiçek açınca"],
  [1300, "Kurnaz", "yön değiştirir"],
];
export const ModelSheetCloud: React.FC = () => (
  <Frame
    title="MİNİ BULUT ve ÇİÇEK — model paftası"
    subtitle="Bulut konuşmaz; antenin ışığını takip eder ve yağmur damlaları oluşturur · Çiçek: susuz → canlı"
    swatches={[["bulut", C.cloud], ["gölge", C.cloudShade], ["damla", C.drop], ["saksı", C.terracotta]]}
  >
    {CLOUD_POSES.map(([f, label, sub], i) => {
      const base = getCloud(f);
      const s = { ...base, x: 0, y: 0, vx: 0, rain: 0, blink: 0 };
      const cx = 270 + i * 460;
      return (
        <g key={f}>
          <g transform={`translate(${cx},290) scale(1.25)`}>
            <MiniCloud s={s} frame={f} id={`ms-cloud-${i}`} />
          </g>
          <Label x={cx} y={420} text={label} sub={sub} />
        </g>
      );
    })}
    {(
      [
        [600, "Susuz", "yapraklar sarkık, tomurcuk kapalı"],
        [992, "Canlanıyor", "sap doğrulur, yapraklar yeşerir"],
        [1160, "Çiçek açtı", "sekiz renkli taç yaprak, yüzlü"],
      ] as const
    ).map(([f, label, sub], i) => {
      const cx = 560 + i * 400;
      return (
        <g key={f}>
          <g transform={`translate(${cx - POT.x},${960 - POT.y})`}>
            <Plant frame={f} />
          </g>
          <Label x={cx} y={1010} text={label} sub={sub} />
        </g>
      );
    })}
  </Frame>
);
