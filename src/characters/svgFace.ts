/**
 * Phase 0.6 Korean Manhwa & Dark-Fantasy Anime Face, Expression & Hair System.
 * Upgrades over Phase 0.5:
 *  - Full directional view support (front, 3/4 left/right, side left/right, rear) + vertical lookPitchDeg (-25..+25)
 *  - Continuous emotional facial rig (independent upper/lower lids, brow arches, pupil dilation, jaw drop, tear meniscus)
 *  - 16 authored expression presets + progressive interpolation support for emotional acting sequences
 *  - Layered volumetric S-curve hair locks, feathered bangs, glossy anime highlight ribbons & cast face shadows
 */
import type { CharacterDesignSpec, ExpressionId, ViewAngle } from "./types";
import type { CharacterPoseState } from "./poseTypes";

export interface FaceLayerOutput {
  backHair: string;
  head: string;
  eyes: string;
  pupils: string;
  eyelids: string;
  eyebrows: string;
  mouth: string;
  frontHair: string;
  headAccessories: string;
}

export interface ResolvedFacialState {
  browRaiseL: number;
  browRaiseR: number;
  browTiltL: number;
  browTiltR: number;
  upperLidPos: number;
  lowerLidPos: number;
  pupilScale: number;
  mouthCurve: number;
  jawDrop: number;
  foreheadStress: number;
  cheekFlush: number;
}

const EXPR_DEFAULTS: Record<ExpressionId, ResolvedFacialState> = {
  neutral:        { browRaiseL: 0.0,  browRaiseR: 0.0,  browTiltL: -0.05, browTiltR: -0.05, upperLidPos: 0.14, lowerLidPos: 0.04, pupilScale: 1.0,  mouthCurve: 0.05,  jawDrop: 0.0,  foreheadStress: 0.0,  cheekFlush: 0.08 },
  gentle_smile:   { browRaiseL: 0.16, browRaiseR: 0.16, browTiltL: 0.08,  browTiltR: 0.08,  upperLidPos: 0.20, lowerLidPos: 0.18, pupilScale: 1.06, mouthCurve: 0.58,  jawDrop: 0.0,  foreheadStress: 0.0,  cheekFlush: 0.24 },
  happiness:      { browRaiseL: 0.25, browRaiseR: 0.25, browTiltL: 0.12,  browTiltR: 0.12,  upperLidPos: 0.18, lowerLidPos: 0.26, pupilScale: 1.10, mouthCurve: 0.85,  jawDrop: 0.08, foreheadStress: 0.0,  cheekFlush: 0.30 },
  sadness:        { browRaiseL: 0.10, browRaiseR: 0.10, browTiltL: 0.62,  browTiltR: 0.62,  upperLidPos: 0.26, lowerLidPos: 0.14, pupilScale: 1.04, mouthCurve: -0.52, jawDrop: 0.02, foreheadStress: 0.18, cheekFlush: 0.10 },
  fear:           { browRaiseL: 0.62, browRaiseR: 0.62, browTiltL: 0.72,  browTiltR: 0.72,  upperLidPos: 0.0,  lowerLidPos: 0.08, pupilScale: 0.58, mouthCurve: -0.62, jawDrop: 0.42, foreheadStress: 0.44, cheekFlush: 0.0 },
  shock:          { browRaiseL: 0.80, browRaiseR: 0.80, browTiltL: 0.35,  browTiltR: 0.35,  upperLidPos: 0.0,  lowerLidPos: 0.0,  pupilScale: 0.52, mouthCurve: -0.25, jawDrop: 0.65, foreheadStress: 0.30, cheekFlush: 0.0 },
  anger:          { browRaiseL: -0.35,browRaiseR: -0.35,browTiltL: -0.82, browTiltR: -0.82, upperLidPos: 0.22, lowerLidPos: 0.28, pupilScale: 0.78, mouthCurve: -0.65, jawDrop: 0.22, foreheadStress: 0.28, cheekFlush: 0.0 },
  determination:  { browRaiseL: -0.15,browRaiseR: -0.15,browTiltL: -0.46, browTiltR: -0.46, upperLidPos: 0.18, lowerLidPos: 0.22, pupilScale: 0.90, mouthCurve: -0.10, jawDrop: 0.0,  foreheadStress: 0.12, cheekFlush: 0.0 },
  grief:          { browRaiseL: 0.20, browRaiseR: 0.20, browTiltL: 0.86,  browTiltR: 0.86,  upperLidPos: 0.38, lowerLidPos: 0.26, pupilScale: 0.96, mouthCurve: -0.80, jawDrop: 0.14, foreheadStress: 0.50, cheekFlush: 0.14 },
  exhaustion:     { browRaiseL: -0.10,browRaiseR: -0.10,browTiltL: 0.36,  browTiltR: 0.36,  upperLidPos: 0.48, lowerLidPos: 0.22, pupilScale: 0.88, mouthCurve: -0.38, jawDrop: 0.08, foreheadStress: 0.62, cheekFlush: 0.02 },
  suspicion:      { browRaiseL: -0.24,browRaiseR: 0.22, browTiltL: -0.45, browTiltR: -0.12, upperLidPos: 0.34, lowerLidPos: 0.28, pupilScale: 0.82, mouthCurve: 0.12,  jawDrop: 0.0,  foreheadStress: 0.22, cheekFlush: 0.0 },
  sinister_smile: { browRaiseL: -0.20,browRaiseR: 0.10, browTiltL: -0.62, browTiltR: -0.52, upperLidPos: 0.28, lowerLidPos: 0.30, pupilScale: 0.75, mouthCurve: 0.64,  jawDrop: 0.02, foreheadStress: 0.32, cheekFlush: 0.0 },
  desperation:    { browRaiseL: 0.42, browRaiseR: 0.42, browTiltL: 0.85,  browTiltR: 0.85,  upperLidPos: 0.12, lowerLidPos: 0.22, pupilScale: 0.70, mouthCurve: -0.75, jawDrop: 0.48, foreheadStress: 0.52, cheekFlush: 0.16 },
  weakness:       { browRaiseL: -0.05,browRaiseR: -0.05,browTiltL: 0.50,  browTiltR: 0.50,  upperLidPos: 0.56, lowerLidPos: 0.18, pupilScale: 0.92, mouthCurve: -0.45, jawDrop: 0.18, foreheadStress: 0.66, cheekFlush: 0.0 },
  breakdown:      { browRaiseL: 0.18, browRaiseR: 0.18, browTiltL: 0.95,  browTiltR: 0.95,  upperLidPos: 0.72, lowerLidPos: 0.42, pupilScale: 0.86, mouthCurve: -0.90, jawDrop: 0.32, foreheadStress: 0.60, cheekFlush: 0.22 },
  relief:         { browRaiseL: 0.18, browRaiseR: 0.18, browTiltL: 0.22,  browTiltR: 0.22,  upperLidPos: 0.34, lowerLidPos: 0.24, pupilScale: 1.08, mouthCurve: 0.42,  jawDrop: 0.05, foreheadStress: 0.04, cheekFlush: 0.22 },
};

export function resolveFacialState(pose: CharacterPoseState): ResolvedFacialState {
  const base = EXPR_DEFAULTS[pose.expression] ?? EXPR_DEFAULTS.neutral;
  const f = pose.facial;
  if (!f) return base;
  return {
    browRaiseL: f.browRaiseL ?? base.browRaiseL,
    browRaiseR: f.browRaiseR ?? base.browRaiseR,
    browTiltL: f.browTiltL ?? base.browTiltL,
    browTiltR: f.browTiltR ?? base.browTiltR,
    upperLidPos: f.upperLidPos ?? base.upperLidPos,
    lowerLidPos: f.lowerLidPos ?? base.lowerLidPos,
    pupilScale: f.pupilScale ?? base.pupilScale,
    mouthCurve: f.mouthCurve ?? base.mouthCurve,
    jawDrop: f.jawDrop ?? base.jawDrop,
    foreheadStress: f.foreheadStress ?? base.foreheadStress,
    cheekFlush: f.cheekFlush ?? base.cheekFlush,
  };
}

export function normalizeViewMeta(v: ViewAngle): { base: "front" | "three_quarter" | "side" | "rear"; dir: 1 | -1 } {
  if (v === "rear") return { base: "rear", dir: 1 };
  if (v === "front") return { base: "front", dir: 1 };
  if (v === "three_quarter_left") return { base: "three_quarter", dir: -1 };
  if (v === "side_left") return { base: "side", dir: -1 };
  if (v === "side" || v === "side_right") return { base: "side", dir: 1 };
  return { base: "three_quarter", dir: 1 };
}

export function buildCharacterDefs(spec: CharacterDesignSpec, prefix: string): string {
  const p = spec.palette;
  return `
  <defs>
    <linearGradient id="${prefix}_skin" x1="0.16" y1="0" x2="0.84" y2="1">
      <stop offset="0%" stop-color="${p.skinBase}"/>
      <stop offset="58%" stop-color="${p.skinBase}"/>
      <stop offset="100%" stop-color="${p.skinShadow}"/>
    </linearGradient>
    <linearGradient id="${prefix}_skinDeep" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${p.skinShadow}"/>
      <stop offset="100%" stop-color="#9A6C5C"/>
    </linearGradient>
    <linearGradient id="${prefix}_hair" x1="0.14" y1="0" x2="0.86" y2="1">
      <stop offset="0%" stop-color="${p.hairHighlight}"/>
      <stop offset="22%" stop-color="${p.hairBase}"/>
      <stop offset="76%" stop-color="${p.hairShadow}"/>
      <stop offset="100%" stop-color="${p.hairShadow}"/>
    </linearGradient>
    <linearGradient id="${prefix}_cloth1" x1="0.08" y1="0" x2="0.92" y2="1">
      <stop offset="0%" stop-color="${p.primaryCloth}"/>
      <stop offset="56%" stop-color="${p.primaryCloth}"/>
      <stop offset="100%" stop-color="${p.primaryClothShadow}"/>
    </linearGradient>
    <linearGradient id="${prefix}_cloth2" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${p.secondaryCloth}"/>
      <stop offset="66%" stop-color="${p.secondaryCloth}"/>
      <stop offset="100%" stop-color="${p.primaryClothShadow}"/>
    </linearGradient>
    <linearGradient id="${prefix}_metal" x1="0.12" y1="0" x2="0.88" y2="1">
      <stop offset="0%" stop-color="${p.metalHighlight}"/>
      <stop offset="34%" stop-color="${p.metalPrimary}"/>
      <stop offset="74%" stop-color="${p.metalPrimary}"/>
      <stop offset="100%" stop-color="${p.primaryClothShadow}"/>
    </linearGradient>
    <radialGradient id="${prefix}_iris" cx="50%" cy="42%" r="58%">
      <stop offset="0%" stop-color="${p.inkColor}"/>
      <stop offset="34%" stop-color="${p.eyeIris}"/>
      <stop offset="74%" stop-color="${p.eyeAccent}"/>
      <stop offset="100%" stop-color="${p.inkColor}"/>
    </radialGradient>
    <linearGradient id="${prefix}_sclera" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#C8CDE0"/>
      <stop offset="28%" stop-color="#FAF7F2"/>
      <stop offset="100%" stop-color="#FFFDFB"/>
    </linearGradient>
    <radialGradient id="${prefix}_eye_glow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#FFF8C8" stop-opacity="0.96"/>
      <stop offset="48%" stop-color="#E6B64E" stop-opacity="0.72"/>
      <stop offset="100%" stop-color="#5C3BB8" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="${prefix}_stress" cx="50%" cy="8%" r="80%">
      <stop offset="0%" stop-color="#1E1F2A" stop-opacity="0.44"/>
      <stop offset="56%" stop-color="#1E1F2A" stop-opacity="0.12"/>
      <stop offset="100%" stop-color="#1E1F2A" stop-opacity="0"/>
    </radialGradient>
  </defs>`;
}

function renderEye(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  side: -1 | 1,
  spec: CharacterDesignSpec,
  pose: CharacterPoseState,
  fs: ResolvedFacialState,
  tearAlpha: number,
  prefix: string
): { eye: string; pupil: string; lid: string } {
  const ink = spec.palette.inkColor;
  const effUpperDroop = Math.min(0.96, Math.max(0.0, fs.upperLidPos + pose.blink * (1 - fs.upperLidPos)));
  const openRatio = Math.max(0.05, 1.0 - effUpperDroop * 0.90 - fs.lowerLidPos * 0.22);
  const effRy = ry * openRatio;
  const isSharp = spec.id === "royal_commander" || spec.id === "king" || spec.id === "enemy_soldier";
  const isQueen = spec.id === "queen";
  const isInfant = spec.isInfant;

  if (effUpperDroop > 0.84) {
    const curveY = cy + ry * 0.26;
    const tearDrop =
      tearAlpha > 0.2
        ? `<path d="M ${cx + side * rx * 0.52} ${curveY + 2} Q ${cx + side * rx * 0.6} ${curveY + 8} ${cx + side * rx * 0.45} ${curveY + 12}" fill="none" stroke="#E2F1FF" stroke-width="2.2" stroke-linecap="round" opacity="${tearAlpha.toFixed(2)}"/>`
        : "";
    return {
      eye: "",
      pupil: "",
      lid: `
        <path d="M ${cx - rx * 1.05} ${curveY - 1} Q ${cx} ${curveY + 6.5} ${cx + rx * 1.05} ${curveY - 0.5}" fill="none" stroke="${ink}" stroke-width="2.7" stroke-linecap="round"/>
        <path d="M ${cx + side * rx * 0.88} ${curveY - 0.5} l ${side * 6} ${-3.0}" stroke="${ink}" stroke-width="1.9" stroke-linecap="round"/>
        ${tearDrop}
      `,
    };
  }

  const wingX = cx + side * (rx + (isQueen ? 6.5 : isSharp ? 5.5 : 4.2));
  const topArch = cy - effRy * (isSharp ? 0.80 : 1.02) + effUpperDroop * 3.5;
  const botLift = fs.lowerLidPos * effRy * 0.34;
  const botArch = cy + effRy * (isInfant ? 0.95 : 0.78) - botLift;
  const innerX = cx - side * rx;
  const outerX = cx + side * rx;

  const scleraPath = `M ${innerX} ${cy + 1} C ${innerX + side * rx * 0.36} ${topArch - 2.5}, ${outerX - side * rx * 0.22} ${topArch}, ${outerX} ${cy - 1.5} C ${outerX - side * rx * 0.28} ${botArch}, ${innerX + side * rx * 0.36} ${botArch}, ${innerX} ${cy + 1} Z`;

  const irisRx = rx * (isInfant ? 0.62 : 0.55);
  const irisRy = ry * (isInfant ? 0.88 : 0.90);
  const lookDx = pose.lookX * rx * 0.22;
  const lookDy = pose.lookY * ry * 0.14;
  const ix = cx + lookDx;
  const iy = cy + lookDy - irisRy * (0.14 + effUpperDroop * 0.15);
  const pupilR = irisRx * 0.42 * fs.pupilScale;
  const clipId = `${prefix}_ec_${side > 0 ? "r" : "l"}`;

  const eye = `
    <clipPath id="${clipId}"><path d="${scleraPath}"/></clipPath>
    <path d="${scleraPath}" fill="url(#${prefix}_sclera)" stroke="none"/>
  `;

  const eyeGlow =
    pose.eyeGlow > 0.05
      ? `<circle cx="${ix}" cy="${iy}" r="${irisRx * 1.18}" fill="url(#${prefix}_eye_glow)" opacity="${(pose.eyeGlow * 0.88).toFixed(2)}"/>
         <circle cx="${ix}" cy="${iy}" r="${pupilR * 1.15}" fill="#FFF9D6" opacity="${(pose.eyeGlow * 0.95).toFixed(2)}"/>`
      : "";

  const pupil = `
    <g clip-path="url(#${clipId})">
      <ellipse cx="${ix}" cy="${iy}" rx="${irisRx}" ry="${irisRy}" fill="url(#${prefix}_iris)" stroke="${ink}" stroke-width="1.35"/>
      <!-- Radial iris depth ring & inner amber highlight arc -->
      <ellipse cx="${ix}" cy="${iy}" rx="${irisRx * 0.78}" ry="${irisRy * 0.78}" fill="none" stroke="${spec.palette.eyeIris}" stroke-width="1.2" opacity="0.65"/>
      <ellipse cx="${ix}" cy="${iy + 0.8}" rx="${pupilR}" ry="${pupilR * 1.2}" fill="${pose.eyeGlow > 0.4 ? "#FFEAA0" : ink}"/>
      ${eyeGlow}
      <path d="M ${ix - irisRx * 0.56} ${iy + irisRy * 0.30} Q ${ix} ${iy + irisRy * 0.82} ${ix + irisRx * 0.56} ${iy + irisRy * 0.30}" fill="none" stroke="${spec.palette.eyeAccent}" stroke-width="2.4" stroke-linecap="round" opacity="0.92"/>
      <!-- Upper lid sclera/iris cast shadow -->
      <path d="M ${innerX - 4} ${cy - ry * 1.3} L ${outerX + 4} ${cy - ry * 1.3} L ${outerX + 4} ${topArch + effRy * 0.44} Q ${cx} ${topArch + effRy * 0.24} ${innerX - 4} ${topArch + effRy * 0.44} Z" fill="#1D1F2C" opacity="0.24"/>
      <ellipse cx="${ix - irisRx * 0.34}" cy="${iy - irisRy * 0.24}" rx="${irisRx * 0.28}" ry="${irisRx * 0.22}" fill="#FFFFFF" opacity="0.96"/>
      <circle cx="${ix + irisRx * 0.32}" cy="${iy + irisRy * 0.32}" r="${irisRx * 0.12}" fill="#FFFFFF" opacity="0.88"/>
      ${tearAlpha > 0.15 ? `<path d="M ${innerX + side * 2} ${botArch - 2} Q ${cx} ${botArch + 1} ${outerX - side * 2} ${botArch - 2}" fill="none" stroke="#EAF5FF" stroke-width="2.5" opacity="${Math.min(0.9, tearAlpha * 1.1).toFixed(2)}" stroke-linecap="round"/>` : ""}
    </g>
  `;

  // Tapered anime upper eyelash + double eyelid crease + delicate outer lashes
  const wingLift = isQueen ? -4.8 : isSharp ? -3.2 : -3.6;
  const lashExtras = isQueen || spec.id === "royal_maid"
    ? `<path d="M ${outerX - side * 1.5} ${cy - 2} l ${side * 4.8} ${-3.8} M ${outerX - side * 3.5} ${cy - 3.6} l ${side * 4.2} ${-4.2}" stroke="${ink}" stroke-width="1.3" stroke-linecap="round"/>`
    : `<path d="M ${outerX - side * 1.5} ${cy - 2} l ${side * 3.5} ${-3.2}" stroke="${ink}" stroke-width="1.4" stroke-linecap="round"/>`;

  const lid = `
    <path d="M ${innerX + side * 2.2} ${topArch - 4.4} Q ${cx} ${topArch - 8.0} ${outerX - side * 2} ${topArch - 3.2}" fill="none" stroke="${spec.palette.skinShadow}" stroke-width="1.2" opacity="0.82" stroke-linecap="round"/>
    <path d="M ${innerX} ${cy + 1} C ${innerX + side * rx * 0.34} ${topArch - 3.0}, ${outerX - side * rx * 0.20} ${topArch - 1.4}, ${wingX} ${cy + wingLift}
             C ${outerX - side * rx * 0.22} ${topArch + 2.0}, ${innerX + side * rx * 0.38} ${topArch + 1.0}, ${innerX} ${cy + 1} Z"
          fill="${ink}"/>
    ${lashExtras}
    <path d="M ${innerX + side * rx * 0.26} ${botArch - 0.5} Q ${cx} ${botArch + 1.2} ${outerX - side * rx * 0.18} ${botArch - 1.2}" fill="none" stroke="${ink}" stroke-width="1.15" opacity="0.62" stroke-linecap="round"/>
    <path d="M ${innerX + side * rx * 0.22} ${botArch + 3.2} Q ${cx} ${botArch + 5.0} ${outerX - side * rx * 0.22} ${botArch + 3.0}" fill="none" stroke="${spec.palette.skinShadow}" stroke-width="1.05" opacity="0.48" stroke-linecap="round"/>
  `;

  return { eye, pupil, lid };
}

function renderMouth(
  mx: number,
  my: number,
  scale: number,
  spec: CharacterDesignSpec,
  pose: CharacterPoseState,
  fs: ResolvedFacialState
): string {
  const ink = spec.palette.inkColor;
  const lipUpper = spec.isInfant ? "#D8898C" : "#B5616A";
  const lipLower = spec.palette.skinShadow;
  const openAmt = Math.max(pose.mouthOpen, fs.jawDrop);

  if (openAmt > 0.16) {
    const w = (7.2 + (1 - Math.abs(fs.mouthCurve)) * 2.2) * scale;
    const h = (2.6 + openAmt * 7.8) * scale;
    const cyM = my + 1.2 + fs.jawDrop * 1.4;
    return `
      <ellipse cx="${mx}" cy="${cyM}" rx="${w}" ry="${h}" fill="#521C29" stroke="${ink}" stroke-width="1.75"/>
      <path d="M ${mx - w * 0.68} ${cyM - h * 0.52} Q ${mx} ${cyM - h * 0.34} ${mx + w * 0.68} ${cyM - h * 0.52}" fill="#FFFDF9"/>
      <ellipse cx="${mx}" cy="${cyM + h * 0.42}" rx="${w * 0.50}" ry="${h * 0.30}" fill="#D86B76" opacity="0.88"/>
      <path d="M ${mx - w * 0.48} ${cyM + h + 2.8} Q ${mx} ${cyM + h + 4.4} ${mx + w * 0.48} ${cyM + h + 2.8}" fill="none" stroke="${lipLower}" stroke-width="1.2" opacity="0.65" stroke-linecap="round"/>
    `;
  }

  const c = fs.mouthCurve; // -1..+1
  const halfW = (8.2 + Math.abs(c) * 2.2) * scale;
  const cornerDy = -c * 4.2 * scale;
  const midDy = (c >= 0 ? c * 3.8 : c * 2.2) * scale;
  const isAsym = pose.expression === "suspicion" || pose.expression === "sinister_smile";
  const leftDy = isAsym ? 1.5 * scale : cornerDy;
  const rightDy = isAsym ? -4.0 * scale : cornerDy;

  return `
    <!-- Sculpted anime mouth with subtle cupid's bow upper lip and lower lip shadow -->
    <path d="M ${mx - halfW} ${my + leftDy} Q ${mx} ${my + midDy} ${mx + halfW} ${my + rightDy}" fill="none" stroke="${ink}" stroke-width="1.85" stroke-linecap="round"/>
    <path d="M ${mx - halfW * 0.45} ${my - 1.2 + leftDy * 0.3} Q ${mx - 2} ${my - 2.2} ${mx} ${my - 1.1} Q ${mx + 2} ${my - 2.2} ${mx + halfW * 0.45} ${my - 1.2 + rightDy * 0.3}" fill="none" stroke="${lipUpper}" stroke-width="1.1" opacity="0.58" stroke-linecap="round"/>
    <path d="M ${mx - halfW * 0.44} ${my + 4.0 + Math.max(0, midDy * 0.4)} Q ${mx} ${my + 5.6 + Math.max(0, midDy * 0.4)} ${mx + halfW * 0.44} ${my + 4.0 + Math.max(0, midDy * 0.4)}" fill="none" stroke="${lipLower}" stroke-width="1.35" opacity="0.68" stroke-linecap="round"/>
  `;
}

export function buildCharacterHeadLayers(
  spec: CharacterDesignSpec,
  pose: CharacterPoseState,
  cx: number,
  cy: number,
  prefix: string
): FaceLayerOutput {
  const p = spec.palette;
  const ink = p.inkColor;
  const fs = resolveFacialState(pose);
  const { base: v, dir } = normalizeViewMeta(pose.view);

  // Subtle vertical feature shift for looking upward / downward (-25..+25 deg)
  const pitchNorm = Math.max(-1, Math.min(1, pose.lookPitchDeg / 25));
  const pitchDy = pitchNorm * 8.5;

  const rw = spec.isInfant ? 56 : spec.buildType === "heroic_broad" || spec.buildType === "armored_heavy" ? 46 : 42;
  const rh = spec.isInfant ? 55 : 58;
  const faceShiftX = v === "front" ? 0 : v === "three_quarter" ? 8.5 * dir : 17 * dir;

  let headContour = "";
  let earSvg = "";
  let earJewel = "";

  if (v === "rear") {
    headContour = `<ellipse cx="${cx}" cy="${cy - 4}" rx="${rw * 0.96}" ry="${rh * 0.94}" fill="url(#${prefix}_skin)" stroke="${ink}" stroke-width="2.4"/>`;
  } else if (spec.isInfant) {
    if (v === "side") {
      headContour = `M ${cx - dir * rw * 0.80} ${cy - rh * 0.2} C ${cx - dir * rw * 0.84} ${cy - rh * 1.02}, ${cx + dir * rw * 0.80} ${cy - rh * 1.02}, ${cx + dir * rw * 0.86} ${cy - 8}
                     L ${cx + dir * rw * 0.96} ${cy + 5} L ${cx + dir * rw * 0.86} ${cy + 14}
                     C ${cx + dir * rw * 0.84} ${cy + rh * 0.82}, ${cx + dir * rw * 0.20} ${cy + rh * 0.94}, ${cx - dir * rw * 0.25} ${cy + rh * 0.84}
                     C ${cx - dir * rw * 0.76} ${cy + rh * 0.62}, ${cx - dir * rw * 0.80} ${cy + 16}, ${cx - dir * rw * 0.80} ${cy - rh * 0.2} Z`;
      earSvg = `<path d="M ${cx - dir * rw * 0.36} ${cy + 4} C ${cx - dir * rw * 0.60} ${cy - 6}, ${cx - dir * rw * 0.60} ${cy + 20}, ${cx - dir * rw * 0.30} ${cy + 20}" fill="url(#${prefix}_skin)" stroke="${ink}" stroke-width="2.0"/>`;
    } else {
      const sh = v === "three_quarter" ? 6 * dir : 0;
      headContour = `M ${cx - rw} ${cy - rh * 0.14}
                     C ${cx - rw * 1.02} ${cy - rh * 1.02}, ${cx + rw * 1.02} ${cy - rh * 1.02}, ${cx + rw} ${cy - rh * 0.14}
                     C ${cx + rw * 1.04} ${cy + rh * 0.56}, ${cx + rw * 0.56} ${cy + rh * 0.92}, ${cx + sh} ${cy + rh * 0.94}
                     C ${cx - rw * 0.56} ${cy + rh * 0.92}, ${cx - rw * 1.04} ${cy + rh * 0.56}, ${cx - rw} ${cy - rh * 0.14} Z`;
      earSvg =
        v === "front"
          ? `<path d="M ${cx - rw * 0.96} ${cy + 2} C ${cx - rw * 1.14} ${cy - 6}, ${cx - rw * 1.12} ${cy + 20}, ${cx - rw * 0.90} ${cy + 20}" fill="url(#${prefix}_skin)" stroke="${ink}" stroke-width="1.9"/>
             <path d="M ${cx + rw * 0.96} ${cy + 2} C ${cx + rw * 1.14} ${cy - 6}, ${cx + rw * 1.12} ${cy + 20}, ${cx + rw * 0.90} ${cy + 20}" fill="url(#${prefix}_skin)" stroke="${ink}" stroke-width="1.9"/>`
          : `<path d="M ${cx - dir * rw * 0.92} ${cy + 2} C ${cx - dir * rw * 1.14} ${cy - 6}, ${cx - dir * rw * 1.10} ${cy + 20}, ${cx - dir * rw * 0.86} ${cy + 20}" fill="url(#${prefix}_skin)" stroke="${ink}" stroke-width="1.9"/>`;
    }
  } else if (v === "side") {
    headContour = `M ${cx - dir * rw * 0.78} ${cy - rh * 0.35} C ${cx - dir * rw * 0.8} ${cy - rh * 1.02}, ${cx + dir * rw * 0.78} ${cy - rh * 1.04}, ${cx + dir * rw * 0.85} ${cy - rh * 0.25} L ${cx + dir * rw * 0.92} ${cy - 3 + pitchDy * 0.4} L ${cx + dir * rw * 1.06} ${cy + 9 + pitchDy * 0.6} L ${cx + dir * rw * 0.86} ${cy + 15 + pitchDy * 0.6} L ${cx + dir * rw * 0.82} ${cy + 32} C ${cx + dir * rw * 0.65} ${cy + rh * 0.90}, ${cx + dir * rw * 0.1} ${cy + rh * 0.96}, ${cx - dir * rw * 0.35} ${cy + rh * 0.76} C ${cx - dir * rw * 0.72} ${cy + rh * 0.55}, ${cx - dir * rw * 0.78} ${cy + rh * 0.1}, ${cx - dir * rw * 0.78} ${cy - rh * 0.35} Z`;
    earSvg = `<path d="M ${cx - dir * rw * 0.36} ${cy + 2} C ${cx - dir * rw * 0.58} ${cy - 7}, ${cx - dir * rw * 0.58} ${cy + 20}, ${cx - dir * rw * 0.32} ${cy + 20}" fill="url(#${prefix}_skin)" stroke="${ink}" stroke-width="2.0"/>`;
  } else if (v === "three_quarter") {
    const chinX = cx + 7.5 * dir;
    const farX = cx + rw * 0.95 * dir;
    const nearX = cx - rw * 0.97 * dir;
    headContour = `M ${nearX} ${cy - rh * 0.20}
                   C ${nearX - 2 * dir} ${cy - rh * 1.02}, ${farX + 2 * dir} ${cy - rh * 1.02}, ${farX} ${cy - rh * 0.16}
                   C ${farX - 2 * dir} ${cy + rh * 0.42}, ${cx + rw * 0.68 * dir} ${cy + rh * 0.78}, ${chinX + 10 * dir} ${cy + rh * 0.90}
                   Q ${chinX} ${cy + rh * 0.94 + pitchDy * 0.25} ${chinX - 10 * dir} ${cy + rh * 0.90}
                   C ${cx - rw * 0.48 * dir} ${cy + rh * 0.78}, ${cx - rw * 0.88 * dir} ${cy + rh * 0.46}, ${nearX} ${cy - rh * 0.20} Z`;
    earSvg = `<path d="M ${cx - dir * rw * 0.94} ${cy + 1} C ${cx - dir * rw * 1.12} ${cy - 8}, ${cx - dir * rw * 1.10} ${cy + 20}, ${cx - dir * rw * 0.88} ${cy + 20}" fill="url(#${prefix}_skin)" stroke="${ink}" stroke-width="1.9"/>`;
  } else {
    headContour = `M ${cx - rw} ${cy - rh * 0.20} C ${cx - rw * 1.02} ${cy - rh * 1.02}, ${cx + rw * 1.02} ${cy - rh * 1.02}, ${cx + rw} ${cy - rh * 0.20} C ${cx + rw * 0.95} ${cy + rh * 0.44}, ${cx + rw * 0.64} ${cy + rh * 0.78}, ${cx + 12} ${cy + rh * 0.91} Q ${cx} ${cy + rh * 0.95 + pitchDy * 0.25} ${cx - 12} ${cy + rh * 0.91} C ${cx - rw * 0.64} ${cy + rh * 0.78}, ${cx - rw * 0.95} ${cy + rh * 0.44}, ${cx - rw} ${cy - rh * 0.20} Z`;
    earSvg = `
      <path d="M ${cx - rw * 0.96} ${cy + 1} C ${cx - rw * 1.14} ${cy - 7}, ${cx - rw * 1.12} ${cy + 18}, ${cx - rw * 0.90} ${cy + 18}" fill="url(#${prefix}_skin)" stroke="${ink}" stroke-width="1.9"/>
      <path d="M ${cx + rw * 0.96} ${cy + 1} C ${cx + rw * 1.14} ${cy - 7}, ${cx + rw * 1.12} ${cy + 18}, ${cx + rw * 0.90} ${cy + 18}" fill="url(#${prefix}_skin)" stroke="${ink}" stroke-width="1.9"/>
    `;
  }

  // Queen's solar pearl drop earrings
  if (spec.id === "queen" && v !== "rear") {
    const exL = v === "side" ? cx - dir * rw * 0.44 : cx - dir * rw * 0.98;
    earJewel = `<circle cx="${exL}" cy="${cy + 22}" r="4.0" fill="#D8AE50" stroke="${ink}" stroke-width="1.2"/>
                <ellipse cx="${exL}" cy="${cy + 29}" rx="3.2" ry="4.6" fill="#FFF7E2" stroke="${ink}" stroke-width="1.1"/>`;
    if (v === "front") {
      earJewel += `<circle cx="${cx + rw * 0.98}" cy="${cy + 22}" r="4.0" fill="#D8AE50" stroke="${ink}" stroke-width="1.2"/>
                   <ellipse cx="${cx + rw * 0.98}" cy="${cy + 29}" rx="3.2" ry="4.6" fill="#FFF7E2" stroke="${ink}" stroke-width="1.1"/>`;
    }
  }

  // 3-Level Face Cel Shading: jaw/cheekbone shadow plane + bangs cast shadow
  const headClipId = `${prefix}_hclip`;
  const faceCelShading =
    v === "rear"
      ? ""
      : `
    <clipPath id="${headClipId}"><path d="${headContour}"/></clipPath>
    <g clip-path="url(#${headClipId})">
      <path d="M ${cx - dir * rw * 1.05} ${cy - rh} L ${cx - dir * rw * 0.52} ${cy - rh * 0.4} C ${cx - dir * rw * 0.60} ${cy + 18}, ${cx - dir * rw * 0.22} ${cy + rh * 0.85}, ${cx + dir * 6} ${cy + rh} L ${cx - dir * rw * 1.1} ${cy + rh} Z"
            fill="${p.skinShadow}" opacity="0.46"/>
      <path d="M ${cx - rw} ${cy - rh} L ${cx + rw} ${cy - rh} L ${cx + rw} ${cy - rh * 0.22 + pitchDy * 0.4} Q ${cx} ${cy - rh * 0.38 + pitchDy * 0.4} ${cx - rw} ${cy - rh * 0.20 + pitchDy * 0.4} Z"
            fill="${p.skinShadow}" opacity="0.34"/>
      <ellipse cx="${cx + faceShiftX + dir * rw * 0.25}" cy="${cy + 14 + pitchDy}" rx="12" ry="7" fill="#FFF8F2" opacity="0.22"/>
    </g>
  `;

  const stressOverlay =
    fs.foreheadStress > 0.05 && v !== "rear"
      ? `<path d="${headContour}" fill="url(#${prefix}_stress)" opacity="${fs.foreheadStress.toFixed(2)}"/>`
      : "";

  const scarSvg =
    spec.id === "royal_commander" && v !== "rear" && v !== "side"
      ? `<path d="M ${cx + faceShiftX - 18} ${cy - 18 + pitchDy} L ${cx + faceShiftX - 13} ${cy - 4 + pitchDy}" stroke="#A06B66" stroke-width="1.8" stroke-linecap="round" opacity="0.82"/>`
      : "";

  const noseSvg =
    v === "rear" || v === "side"
      ? ""
      : v === "three_quarter"
      ? `<path d="M ${cx + faceShiftX + 1.5 * dir} ${cy - 2 + pitchDy} L ${cx + faceShiftX + 6.0 * dir} ${cy + 12 + pitchDy} L ${cx + faceShiftX + 1.5 * dir} ${cy + 14.5 + pitchDy}" fill="none" stroke="${ink}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" opacity="0.74"/>
         <path d="M ${cx + faceShiftX + 0.5 * dir} ${cy + 2 + pitchDy} L ${cx + faceShiftX + 5.0 * dir} ${cy + 12 + pitchDy} L ${cx + faceShiftX + 1 * dir} ${cy + 13.5 + pitchDy} Z" fill="${p.skinShadow}" opacity="0.34"/>`
      : `<path d="M ${cx} ${cy + 3 + pitchDy} L ${cx + 1.8} ${cy + 12.5 + pitchDy} L ${cx - 1.5} ${cy + 14 + pitchDy}" fill="none" stroke="${p.skinShadow}" stroke-width="1.8" stroke-linecap="round"/>`;

  const blushA = Math.max(fs.cheekFlush, spec.isInfant ? 0.24 : 0);
  const blushSvg =
    blushA > 0.02 && v !== "rear"
      ? `<ellipse cx="${cx + faceShiftX - rw * 0.46}" cy="${cy + 16 + pitchDy}" rx="9.5" ry="4.5" fill="#E88B84" opacity="${blushA.toFixed(2)}"/>
         <ellipse cx="${cx + faceShiftX + rw * 0.44}" cy="${cy + 16 + pitchDy}" rx="9.5" ry="4.5" fill="#E88B84" opacity="${blushA.toFixed(2)}"/>`
      : "";

  let eyesSvg = "";
  let pupilsSvg = "";
  let eyelidsSvg = "";
  let eyebrowsSvg = "";
  let mouthSvg = "";
  const tearAlpha = Math.max(
    pose.tearsIntensity,
    pose.expression === "grief" || pose.expression === "breakdown" ? 0.85 : pose.expression === "sadness" || pose.expression === "desperation" ? 0.45 : 0
  );

  if (v !== "rear") {
    const eyeY = cy + (spec.isInfant ? 4 : -2) + pitchDy;
    const eyeRx = spec.isInfant ? 12.4 : v === "side" ? 9.8 : 11.8;
    const eyeRy = spec.isInfant ? 11.2 : 8.6;
    const eyeSpread = v === "front" ? rw * 0.44 : rw * 0.41;

    if (v === "side") {
      const exX = cx + dir * rw * 0.44;
      const r = renderEye(exX, eyeY, eyeRx, eyeRy, dir, spec, pose, fs, tearAlpha, prefix);
      eyesSvg = r.eye;
      pupilsSvg = r.pupil;
      eyelidsSvg = r.lid;
      const by = eyeY - eyeRy - 7.5 - fs.browRaiseR * 7.0;
      const tilt = fs.browTiltR * 4.5;
      eyebrowsSvg = `<path d="M ${exX - 9} ${by + tilt} Q ${exX} ${by - 4.0} ${exX + 11} ${by - tilt * 0.6}" fill="none" stroke="${p.hairShadow}" stroke-width="2.5" stroke-linecap="round"/>`;
      mouthSvg = renderMouth(cx + dir * rw * 0.65, cy + rh * 0.44 + pitchDy, 0.74, spec, pose, fs);
    } else {
      const nearBias = v === "three_quarter" ? (dir > 0 ? 1.04 : 0.84) : 1.0;
      const farBias = v === "three_quarter" ? (dir > 0 ? 0.84 : 1.04) : 1.0;
      const lx = cx + faceShiftX - eyeSpread * nearBias;
      const rxX = cx + faceShiftX + eyeSpread * farBias;
      const leftScale = v === "three_quarter" && dir < 0 ? 0.86 : 1.0;
      const rightScale = v === "three_quarter" && dir > 0 ? 0.86 : 1.0;

      const L = renderEye(lx, eyeY, eyeRx * leftScale, eyeRy, -1, spec, pose, fs, tearAlpha, `${prefix}L`);
      const R = renderEye(rxX, eyeY, eyeRx * rightScale, eyeRy, 1, spec, pose, fs, tearAlpha, `${prefix}R`);
      eyesSvg = L.eye + R.eye;
      pupilsSvg = L.pupil + R.pupil;
      eyelidsSvg = L.lid + R.lid;

      const bLy = eyeY - eyeRy - 7.5 - fs.browRaiseL * 7.2;
      const bRy = eyeY - eyeRy - 7.5 - fs.browRaiseR * 7.2;
      const bW = 13.0;
      const lTilt = fs.browTiltL * 4.6;
      const rTilt = fs.browTiltR * 4.6;
      eyebrowsSvg = `
        <path d="M ${lx - bW * leftScale} ${bLy - lTilt * 0.55} Q ${lx} ${bLy - 3.6 - Math.max(0, fs.browRaiseL) * 2.5} ${lx + bW * leftScale} ${bLy + lTilt * 0.55}" fill="none" stroke="${p.hairShadow}" stroke-width="2.5" stroke-linecap="round"/>
        <path d="M ${rxX - bW * rightScale} ${bRy + rTilt * 0.55} Q ${rxX} ${bRy - 3.6 - Math.max(0, fs.browRaiseR) * 2.5} ${rxX + bW * rightScale} ${bRy - rTilt * 0.55}" fill="none" stroke="${p.hairShadow}" stroke-width="2.5" stroke-linecap="round"/>
      `;

      mouthSvg = renderMouth(cx + faceShiftX * 1.04, cy + rh * (spec.isInfant ? 0.44 : 0.48) + pitchDy, spec.isInfant ? 0.76 : 0.98, spec, pose, fs);

      if (tearAlpha > 0.25) {
        const overflow = Math.min(1, (tearAlpha - 0.25) / 0.75);
        eyelidsSvg += `
          <path d="M ${lx - 4} ${eyeY + eyeRy * 0.65} Q ${lx - 6} ${eyeY + 18} ${lx - 3} ${eyeY + 28 * overflow}" fill="none" stroke="#DFF0FF" stroke-width="2.7" stroke-linecap="round" opacity="${(tearAlpha * 0.9).toFixed(2)}"/>
          <path d="M ${rxX + 3} ${eyeY + eyeRy * 0.65} Q ${rxX + 5} ${eyeY + 16} ${rxX + 2} ${eyeY + 24 * overflow}" fill="none" stroke="#DFF0FF" stroke-width="2.3" stroke-linecap="round" opacity="${(tearAlpha * 0.85).toFixed(2)}"/>
        `;
      }
    }
  }

  const beardSvg =
    spec.id === "king" && v !== "rear"
      ? `<path d="M ${cx + faceShiftX - 18} ${cy + 27 + pitchDy * 0.5} Q ${cx + faceShiftX} ${cy + 58 + pitchDy * 0.5} ${cx + faceShiftX + 18} ${cy + 27 + pitchDy * 0.5} Q ${cx + faceShiftX} ${cy + 43 + pitchDy * 0.5} ${cx + faceShiftX - 18} ${cy + 27 + pitchDy * 0.5} Z" fill="url(#${prefix}_hair)" stroke="${ink}" stroke-width="1.5"/>`
      : "";

  const poisonTint =
    spec.id === "queen" && (pose.expression === "exhaustion" || pose.expression === "grief" || pose.expression === "weakness") && v !== "rear"
      ? `<ellipse cx="${cx + faceShiftX}" cy="${cy + 14 + pitchDy}" rx="28" ry="20" fill="#5A456E" opacity="0.14"/>`
      : "";

  const head = `
    <g id="layer_head">
      ${earSvg}
      ${earJewel}
      <path d="${headContour}" fill="url(#${prefix}_skin)" stroke="${ink}" stroke-width="2.5" stroke-linejoin="round"/>
      ${faceCelShading}
      ${stressOverlay}
      ${poisonTint}
      ${blushSvg}
      ${scarSvg}
      ${noseSvg}
      ${beardSvg}
    </g>
  `;

  let backHair = "";
  let frontHair = "";
  if (spec.isInfant) {
    backHair = `<ellipse cx="${cx}" cy="${cy - 6}" rx="${rw * 1.02}" ry="${rh * 0.96}" fill="url(#${prefix}_hair)" stroke="${ink}" stroke-width="2.2"/>`;
    frontHair =
      v === "rear"
        ? ""
        : `
      <path d="M ${cx - rw * 0.90} ${cy - 8}
               C ${cx - rw * 0.92} ${cy - rh * 1.06}, ${cx + rw * 0.92} ${cy - rh * 1.06}, ${cx + rw * 0.90} ${cy - 8}
               Q ${cx + rw * 0.52} ${cy - rh * 0.34} ${cx + 22} ${cy - rh * 0.16}
               Q ${cx + 8} ${cy - rh * 0.44} ${cx - 4} ${cy - rh * 0.18}
               Q ${cx - 18} ${cy - rh * 0.44} ${cx - 34} ${cy - rh * 0.16}
               Q ${cx - rw * 0.66} ${cy - rh * 0.34} ${cx - rw * 0.90} ${cy - 8} Z"
            fill="url(#${prefix}_hair)" stroke="${ink}" stroke-width="2.0" stroke-linejoin="round"/>
      <path d="M ${cx - 20} ${cy - rh * 0.68} Q ${cx - 4} ${cy - rh * 0.80} ${cx + 12} ${cy - rh * 0.70} Q ${cx + 22} ${cy - rh * 0.76} ${cx + 26} ${cy - rh * 0.64}" fill="none" stroke="${p.hairHighlight}" stroke-width="3.4" stroke-linecap="round" opacity="0.68"/>
      <path d="M ${cx - 4} ${cy - rh * 0.94} Q ${cx + 10} ${cy - rh * 1.15} ${cx + 18} ${cy - rh * 0.88}" fill="none" stroke="${ink}" stroke-width="1.9" stroke-linecap="round"/>
    `;
  } else if (spec.id === "queen") {
    const sway = pose.hairSwayDeg * 2.0;
    backHair = `
      <path d="M ${cx - rw * 1.16} ${cy - rh * 0.48}
               C ${cx - rw * 1.52} ${cy + 58}, ${cx - rw * 1.30 + sway * 0.4} ${cy + 185}, ${cx - rw * 1.54 + sway * 0.8} ${cy + 325}
               C ${cx - rw * 1.58 + sway} ${cy + 405}, ${cx - rw * 1.15 + sway} ${cy + 472}, ${cx - rw * 0.68 + sway} ${cy + 500}
               L ${cx - 22 + sway} ${cy + 468} L ${cx + 4 + sway} ${cy + 516} L ${cx + 28 + sway} ${cy + 470}
               C ${cx + rw * 0.98 + sway} ${cy + 492}, ${cx + rw * 1.54 + sway} ${cy + 412}, ${cx + rw * 1.48 + sway * 0.8} ${cy + 315}
               C ${cx + rw * 1.28 + sway * 0.4} ${cy + 182}, ${cx + rw * 1.48} ${cy + 58}, ${cx + rw * 1.16} ${cy - rh * 0.48}
               C ${cx + rw * 0.78} ${cy - rh * 1.12}, ${cx - rw * 0.78} ${cy - rh * 1.12}, ${cx - rw * 1.16} ${cy - rh * 0.48} Z"
            fill="url(#${prefix}_hair)" stroke="${ink}" stroke-width="2.5" stroke-linejoin="round"/>
      <!-- Multi-strand flowing ink & pearl highlight locks -->
      <path d="M ${cx - 28} ${cy + 75} C ${cx - 46 + sway * 0.4} ${cy + 195}, ${cx - 22 + sway * 0.7} ${cy + 335}, ${cx - 32 + sway} ${cy + 462}" fill="none" stroke="${p.hairShadow}" stroke-width="1.5" opacity="0.58"/>
      <path d="M ${cx + 30} ${cy + 75} C ${cx + 48 + sway * 0.4} ${cy + 195}, ${cx + 24 + sway * 0.7} ${cy + 335}, ${cx + 34 + sway} ${cy + 462}" fill="none" stroke="${p.hairShadow}" stroke-width="1.5" opacity="0.58"/>
      <path d="M ${cx - 10} ${cy + 180} C ${cx - 18 + sway * 0.6} ${cy + 300}, ${cx + 12 + sway * 0.9} ${cy + 410}, ${cx + 4 + sway} ${cy + 495}" fill="none" stroke="${p.hairHighlight}" stroke-width="3.2" opacity="0.45"/>
    `;
    frontHair =
      v === "rear"
        ? `<path d="M ${cx - rw * 1.06} ${cy - 8} C ${cx - rw * 1.10} ${cy - rh * 1.08}, ${cx + rw * 1.10} ${cy - rh * 1.08}, ${cx + rw * 1.06} ${cy - 8}
                   C ${cx + rw * 1.16} ${cy + 92}, ${cx + rw * 1.08} ${cy + 168}, ${cx + rw * 0.65} ${cy + 216}
                   Q ${cx} ${cy + 242} ${cx - rw * 0.65} ${cy + 216}
                   C ${cx - rw * 1.08} ${cy + 168}, ${cx - rw * 1.16} ${cy + 92}, ${cx - rw * 1.06} ${cy - 8} Z"
                fill="url(#${prefix}_hair)" stroke="${ink}" stroke-width="2.2"/>
           <path d="M ${cx - 28} ${cy - rh * 0.56} Q ${cx} ${cy - rh * 0.68} ${cx + 28} ${cy - rh * 0.56}" fill="none" stroke="${p.hairHighlight}" stroke-width="4.5" stroke-linecap="round" opacity="0.72"/>`
        : `
      <path d="M ${cx - rw * 1.05} ${cy - 6} C ${cx - rw * 1.12} ${cy - rh * 1.06}, ${cx + rw * 1.12} ${cy - rh * 1.06}, ${cx + rw * 1.05} ${cy - 6}
               C ${cx + rw * 0.80} ${cy - rh * 0.44}, ${cx + 24} ${cy - rh * 0.40}, ${cx + 5} ${cy - rh * 0.62}
               C ${cx - 14} ${cy - rh * 0.40}, ${cx - rw * 0.80} ${cy - rh * 0.44}, ${cx - rw * 1.05} ${cy - 6} Z"
            fill="url(#${prefix}_hair)" stroke="${ink}" stroke-width="2.2"/>
      <!-- Braided temple strands framing cheekbones & collarbones -->
      <path d="M ${cx - rw * 1.04} ${cy - 18} C ${cx - rw * 1.18} ${cy + 42}, ${cx - rw * 0.84 + sway * 0.15} ${cy + 104}, ${cx - rw * 0.64 + sway * 0.25} ${cy + 154} C ${cx - rw * 0.72} ${cy + 98}, ${cx - rw * 0.82} ${cy + 34}, ${cx - rw * 0.82} ${cy - 18} Z"
            fill="url(#${prefix}_hair)" stroke="${ink}" stroke-width="1.85"/>
      <path d="M ${cx + rw * 1.04} ${cy - 18} C ${cx + rw * 1.18} ${cy + 42}, ${cx + rw * 0.84 + sway * 0.15} ${cy + 104}, ${cx + rw * 0.64 + sway * 0.25} ${cy + 154} C ${cx + rw * 0.72} ${cy + 98}, ${cx + rw * 0.82} ${cy + 34}, ${cx + rw * 0.82} ${cy - 18} Z"
            fill="url(#${prefix}_hair)" stroke="${ink}" stroke-width="1.85"/>
      <path d="M ${cx - 28} ${cy - rh * 0.74} Q ${cx - 8} ${cy - rh * 0.88} ${cx + 10} ${cy - rh * 0.78} Q ${cx + 24} ${cy - rh * 0.84} ${cx + 30} ${cy - rh * 0.70}" fill="none" stroke="${p.hairHighlight}" stroke-width="4.2" stroke-linecap="round" opacity="0.76"/>
    `;
  } else if (spec.id === "royal_maid") {
    const sway = pose.hairSwayDeg * 1.2;
    backHair =
      v === "rear"
        ? `
      <path d="M ${cx - rw * 1.02} ${cy - 10} C ${cx - rw * 1.05} ${cy - rh * 1.04}, ${cx + rw * 1.05} ${cy - rh * 1.04}, ${cx + rw * 1.02} ${cy - 10} C ${cx + rw * 0.92} ${cy + 68}, ${cx - rw * 0.92} ${cy + 68}, ${cx - rw * 1.02} ${cy - 10} Z" fill="url(#${prefix}_hair)" stroke="${ink}" stroke-width="2.4"/>
      <circle cx="${cx}" cy="${cy + 10}" r="24" fill="url(#${prefix}_hair)" stroke="${ink}" stroke-width="2.4"/>
      <path d="M ${cx - 16} ${cy + 6} Q ${cx} ${cy - 4} ${cx + 16} ${cy + 6}" fill="none" stroke="${p.hairHighlight}" stroke-width="2.6" opacity="0.58"/>
    `
        : `
      <circle cx="${cx + (v === "side" ? -38 * dir : 0)}" cy="${cy - 8}" r="22" fill="url(#${prefix}_hair)" stroke="${ink}" stroke-width="2.3"/>
      <path d="M ${cx - rw * 1.02} ${cy - 10} C ${cx - rw * 1.05} ${cy - rh * 1.04}, ${cx + rw * 1.05} ${cy - rh * 1.04}, ${cx + rw * 1.02} ${cy - 10} C ${cx + rw * 0.88} ${cy + 40}, ${cx - rw * 0.88} ${cy + 40}, ${cx - rw * 1.02} ${cy - 10} Z" fill="url(#${prefix}_hair)" stroke="${ink}" stroke-width="2.2"/>
    `;
    frontHair =
      v === "rear"
        ? ""
        : `
      <path d="M ${cx - rw * 1.02} ${cy - 8} C ${cx - rw * 1.04} ${cy - rh * 1.04}, ${cx + rw * 1.04} ${cy - rh * 1.04}, ${cx + rw * 1.02} ${cy - 8}
               Q ${cx + 26} ${cy - rh * 0.42} ${cx + 6} ${cy - rh * 0.22}
               Q ${cx - 10} ${cy - rh * 0.44} ${cx - rw * 0.62} ${cy - rh * 0.28} Z"
            fill="url(#${prefix}_hair)" stroke="${ink}" stroke-width="2.1"/>
      <path d="M ${cx - rw * 0.94} ${cy - 10} C ${cx - rw * 1.02} ${cy + 26}, ${cx - rw * 0.86 + sway * 0.2} ${cy + 62}, ${cx - rw * 0.62 + sway * 0.3} ${cy + 82} C ${cx - rw * 0.78} ${cy + 54}, ${cx - rw * 0.82} ${cy + 18}, ${cx - rw * 0.82} ${cy - 10} Z" fill="url(#${prefix}_hair)" stroke="${ink}" stroke-width="1.7"/>
      <path d="M ${cx + rw * 0.94} ${cy - 10} C ${cx + rw * 1.02} ${cy + 26}, ${cx + rw * 0.86 + sway * 0.2} ${cy + 62}, ${cx + rw * 0.62 + sway * 0.3} ${cy + 82} C ${cx + rw * 0.78} ${cy + 54}, ${cx + rw * 0.82} ${cy + 18}, ${cx + rw * 0.82} ${cy - 10} Z" fill="url(#${prefix}_hair)" stroke="${ink}" stroke-width="1.7"/>
      <path d="M ${cx - 22} ${cy - rh * 0.68} Q ${cx} ${cy - rh * 0.80} ${cx + 22} ${cy - rh * 0.68}" fill="none" stroke="${p.hairHighlight}" stroke-width="3.2" stroke-linecap="round" opacity="0.68"/>
    `;
  } else if (spec.id === "king") {
    backHair = `
      <path d="M ${cx - rw * 1.24} ${cy - 16} C ${cx - rw * 1.40} ${cy + 52}, ${cx - rw * 1.18} ${cy + 115}, ${cx - rw * 0.82} ${cy + 142}
               L ${cx - 18} ${cy + 128} L ${cx} ${cy + 148} L ${cx + 18} ${cy + 128} L ${cx + rw * 0.82} ${cy + 142}
               C ${cx + rw * 1.18} ${cy + 115}, ${cx + rw * 1.40} ${cy + 52}, ${cx + rw * 1.24} ${cy - 16}
               C ${cx + rw} ${cy - rh * 1.12}, ${cx - rw} ${cy - rh * 1.12}, ${cx - rw * 1.24} ${cy - 16} Z"
            fill="url(#${prefix}_hair)" stroke="${ink}" stroke-width="2.5"/>
    `;
    frontHair =
      v === "rear"
        ? ""
        : `
      <path d="M ${cx - rw * 1.06} ${cy - 14} C ${cx - rw * 1.02} ${cy - rh * 1.10}, ${cx + rw * 1.02} ${cy - rh * 1.10}, ${cx + rw * 1.06} ${cy - 14}
               L ${cx + rw * 0.74} ${cy - rh * 0.44} L ${cx + 16} ${cy - rh * 0.56} L ${cx - 4} ${cy - rh * 0.30} L ${cx - 22} ${cy - rh * 0.56} Z"
            fill="url(#${prefix}_hair)" stroke="${ink}" stroke-width="2.2"/>
      <path d="M ${cx - 24} ${cy - rh * 0.78} Q ${cx} ${cy - rh * 0.88} ${cx + 24} ${cy - rh * 0.78}" fill="none" stroke="${p.hairHighlight}" stroke-width="3.6" stroke-linecap="round" opacity="0.65"/>
    `;
  } else {
    backHair = `
      <path d="M ${cx - rw * 1.06} ${cy - 8} C ${cx - rw * 1.08} ${cy - rh * 1.08}, ${cx + rw * 1.08} ${cy - rh * 1.08}, ${cx + rw * 1.06} ${cy - 8}
               C ${cx + rw * 0.98} ${cy + 42}, ${cx + rw * 0.92} ${cy + 66}, ${cx + rw * 0.84} ${cy + 74}
               L ${cx + 18} ${cy + 58} L ${cx} ${cy + 76} L ${cx - 18} ${cy + 58} L ${cx - rw * 0.84} ${cy + 74}
               C ${cx - rw * 0.92} ${cy + 66}, ${cx - rw * 0.98} ${cy + 42}, ${cx - rw * 1.06} ${cy - 8} Z"
            fill="url(#${prefix}_hair)" stroke="${ink}" stroke-width="2.4"/>
    `;
    frontHair =
      v === "rear"
        ? ""
        : `
      <path d="M ${cx - rw * 1.04} ${cy - 12} C ${cx - rw * 1.04} ${cy - rh * 1.08}, ${cx + rw * 1.04} ${cy - rh * 1.08}, ${cx + rw * 1.04} ${cy - 12}
               L ${cx + rw * 0.72} ${cy - rh * 0.42} L ${cx + 16} ${cy - rh * 0.14} L ${cx + 4} ${cy - rh * 0.44} L ${cx - 20} ${cy - rh * 0.22} L ${cx - rw * 0.72} ${cy - rh * 0.45} Z"
            fill="url(#${prefix}_hair)" stroke="${ink}" stroke-width="2.2" stroke-linejoin="round"/>
      ${spec.id === "royal_commander" ? `<path d="M ${cx + 9} ${cy - rh * 0.68} Q ${cx + 21} ${cy - 14} ${cx + 6} ${cy + 12}" fill="none" stroke="#9AA8CC" stroke-width="3.2" stroke-linecap="round"/>` : ""}
      <path d="M ${cx - 20} ${cy - rh * 0.75} Q ${cx} ${cy - rh * 0.84} ${cx + 20} ${cy - rh * 0.75}" fill="none" stroke="${p.hairHighlight}" stroke-width="3.2" stroke-linecap="round" opacity="0.58"/>
    `;
  }

  let headAccessories = "";
  if (spec.id === "queen") {
    headAccessories = `
      <g id="layer_crown">
        <path d="M ${cx - 34} ${cy - rh * 0.76} L ${cx - 22} ${cy - rh * 1.14} L ${cx - 8} ${cy - rh * 0.88} L ${cx} ${cy - rh * 1.28} L ${cx + 8} ${cy - rh * 0.88} L ${cx + 22} ${cy - rh * 1.14} L ${cx + 34} ${cy - rh * 0.76} Z"
              fill="url(#${prefix}_metal)" stroke="${ink}" stroke-width="2.2" stroke-linejoin="round"/>
        <circle cx="${cx}" cy="${cy - rh * 0.92}" r="4.8" fill="#922D39" stroke="${ink}" stroke-width="1.5"/>
        <circle cx="${cx - 18}" cy="${cy - rh * 0.90}" r="2.5" fill="#FFF4D1"/>
        <circle cx="${cx + 18}" cy="${cy - rh * 0.90}" r="2.5" fill="#FFF4D1"/>
      </g>
    `;
  } else if (spec.id === "king") {
    headAccessories = `
      <g id="layer_crown">
        <path d="M ${cx - 40} ${cy - rh * 0.80} L ${cx - 34} ${cy - rh * 1.28} L ${cx - 16} ${cy - rh * 0.98} L ${cx} ${cy - rh * 1.42} L ${cx + 16} ${cy - rh * 0.98} L ${cx + 34} ${cy - rh * 1.28} L ${cx + 40} ${cy - rh * 0.80} Z"
              fill="url(#${prefix}_metal)" stroke="${ink}" stroke-width="2.3" stroke-linejoin="round"/>
        <circle cx="${cx}" cy="${cy - rh * 1.02}" r="5.5" fill="#922D39" stroke="${ink}" stroke-width="1.6"/>
      </g>
    `;
  } else if (spec.id === "royal_guard") {
    headAccessories = `
      <g id="layer_helm">
        <path d="M ${cx - rw * 1.12} ${cy - 8} C ${cx - rw * 1.16} ${cy - rh * 1.22}, ${cx + rw * 1.16} ${cy - rh * 1.22}, ${cx + rw * 1.12} ${cy - 8}
                 L ${cx + rw * 0.72} ${cy - 20} L ${cx} ${cy - 4} L ${cx - rw * 0.72} ${cy - 20} Z"
              fill="url(#${prefix}_metal)" stroke="${ink}" stroke-width="2.5"/>
        <path d="M ${cx - 8} ${cy - rh * 1.16} Q ${cx} ${cy - rh * 1.48} ${cx + 10} ${cy - rh * 1.15}" fill="#922D39" stroke="${ink}" stroke-width="2.1"/>
      </g>
    `;
  } else if (spec.id === "enemy_soldier") {
    headAccessories = `
      <g id="layer_helm">
        <path d="M ${cx - rw * 1.14} ${cy + 6} C ${cx - rw * 1.18} ${cy - rh * 1.26}, ${cx + rw * 1.18} ${cy - rh * 1.26}, ${cx + rw * 1.14} ${cy + 6}
                 L ${cx + 14} ${cy - 14} L ${cx} ${cy + 14} L ${cx - 14} ${cy - 14} Z"
              fill="url(#${prefix}_metal)" stroke="${ink}" stroke-width="2.6"/>
        <polygon points="${cx - rw * 0.95},${cy - 40} ${cx - rw * 1.42},${cy - 88} ${cx - rw * 0.65},${cy - 54}" fill="#20212A" stroke="${ink}" stroke-width="2.2"/>
        <polygon points="${cx + rw * 0.95},${cy - 40} ${cx + rw * 1.42},${cy - 88} ${cx + rw * 0.65},${cy - 54}" fill="#20212A" stroke="${ink}" stroke-width="2.2"/>
      </g>
    `;
  } else if (spec.id === "royal_maid") {
    headAccessories = `
      <path d="M ${cx - rw * 0.98} ${cy - rh * 0.42}
               C ${cx - rw * 0.76} ${cy - rh * 1.04}, ${cx + rw * 0.76} ${cy - rh * 1.04}, ${cx + rw * 0.98} ${cy - rh * 0.42}
               C ${cx + rw * 0.70} ${cy - rh * 0.78}, ${cx - rw * 0.70} ${cy - rh * 0.78}, ${cx - rw * 0.98} ${cy - rh * 0.42} Z"
            fill="#F1E5CB" stroke="${ink}" stroke-width="2.1" stroke-linejoin="round"/>
      <path d="M ${cx - rw * 0.62} ${cy - rh * 0.84} Q ${cx} ${cy - rh * 0.94} ${cx + rw * 0.62} ${cy - rh * 0.84}" fill="none" stroke="${ink}" stroke-width="1.1" opacity="0.55" stroke-dasharray="3 4"/>
    `;
  }

  return {
    backHair,
    head,
    eyes: eyesSvg,
    pupils: pupilsSvg,
    eyelids: eyelidsSvg,
    eyebrows: eyebrowsSvg,
    mouth: mouthSvg,
    frontHair,
    headAccessories,
  };
}
