/**
 * Phase 0.5 Cinematic Dark-Fantasy Anime Face, Hair & Headpiece SVG Renderer.
 * Upgrades:
 *  - Natural anatomical head-to-neck proportions (refined jawlines, delicate chin/cheekbone planes)
 *  - Hair-cast shadow bands across forehead and cheekbones
 *  - Multi-layered hair locks with glossy anime hair highlights & organic tapered tips (no flat rear slabs)
 *  - Expressive soulful anime eyes (double eyelid fold, curved winged lashes, multi-stop iris, warm sclera shadow)
 *  - 3-level cel shading & sculpted jewellery/crowns/helms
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

interface ExprConfig {
  browL: [number, number, number]; // yOffset, innerTiltDeg, arch
  browR: [number, number, number];
  eyeOpenY: number;
  pupilScale: number;
  irisTuck: number;
  mouthKind: "neutral" | "smile" | "sad" | "fear" | "shock" | "anger" | "firm" | "grief" | "exhausted" | "smirk" | "sinister";
  blushAlpha: number;
  shadowStress: number;
}

const EXPR_MAP: Record<ExpressionId, ExprConfig> = {
  neutral:        { browL: [0, -2, 2],   browR: [0, 2, 2],   eyeOpenY: 0.92, pupilScale: 1.0,  irisTuck: 0.24, mouthKind: "neutral",   blushAlpha: 0.06, shadowStress: 0.0 },
  happiness:      { browL: [-3, -4, 5],  browR: [-3, 4, 5],  eyeOpenY: 0.84, pupilScale: 1.06, irisTuck: 0.22, mouthKind: "smile",     blushAlpha: 0.22, shadowStress: 0.0 },
  sadness:        { browL: [-1, 13, 4],  browR: [-1, -13, 4],eyeOpenY: 0.82, pupilScale: 1.04, irisTuck: 0.30, mouthKind: "sad",       blushAlpha: 0.08, shadowStress: 0.14 },
  fear:           { browL: [-6, 15, 6],  browR: [-6, -15, 6],eyeOpenY: 1.12, pupilScale: 0.62, irisTuck: 0.02, mouthKind: "fear",      blushAlpha: 0.0,  shadowStress: 0.42 },
  shock:          { browL: [-8, 8, 7],   browR: [-8, -8, 7], eyeOpenY: 1.18, pupilScale: 0.55, irisTuck: 0.0,  mouthKind: "shock",     blushAlpha: 0.0,  shadowStress: 0.28 },
  anger:          { browL: [4, -18, 2],  browR: [4, 18, 2],  eyeOpenY: 0.80, pupilScale: 0.82, irisTuck: 0.32, mouthKind: "anger",     blushAlpha: 0.0,  shadowStress: 0.26 },
  determination:  { browL: [2, -11, 3],  browR: [2, 11, 3],  eyeOpenY: 0.86, pupilScale: 0.92, irisTuck: 0.26, mouthKind: "firm",      blushAlpha: 0.0,  shadowStress: 0.10 },
  grief:          { browL: [-2, 18, 5],  browR: [-2, -18, 5],eyeOpenY: 0.70, pupilScale: 0.98, irisTuck: 0.38, mouthKind: "grief",     blushAlpha: 0.10, shadowStress: 0.48 },
  exhaustion:     { browL: [2, 8, 2],    browR: [2, -8, 2],  eyeOpenY: 0.58, pupilScale: 0.90, irisTuck: 0.44, mouthKind: "exhausted", blushAlpha: 0.0,  shadowStress: 0.65 },
  suspicion:      { browL: [3, -10, 1],  browR: [-2, -4, 4], eyeOpenY: 0.66, pupilScale: 0.84, irisTuck: 0.38, mouthKind: "smirk",     blushAlpha: 0.0,  shadowStress: 0.22 },
  sinister_smile: { browL: [3, -14, 4],  browR: [1, 14, 5],  eyeOpenY: 0.74, pupilScale: 0.78, irisTuck: 0.32, mouthKind: "sinister",  blushAlpha: 0.0,  shadowStress: 0.30 },
};

export function buildCharacterDefs(spec: CharacterDesignSpec, prefix: string): string {
  const p = spec.palette;
  return `
  <defs>
    <linearGradient id="${prefix}_skin" x1="0.18" y1="0" x2="0.82" y2="1">
      <stop offset="0%" stop-color="${p.skinBase}"/>
      <stop offset="62%" stop-color="${p.skinBase}"/>
      <stop offset="100%" stop-color="${p.skinShadow}"/>
    </linearGradient>
    <linearGradient id="${prefix}_skinDeep" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${p.skinShadow}"/>
      <stop offset="100%" stop-color="#9B6E5E"/>
    </linearGradient>
    <linearGradient id="${prefix}_hair" x1="0.15" y1="0" x2="0.85" y2="1">
      <stop offset="0%" stop-color="${p.hairHighlight}"/>
      <stop offset="26%" stop-color="${p.hairBase}"/>
      <stop offset="80%" stop-color="${p.hairShadow}"/>
      <stop offset="100%" stop-color="${p.hairShadow}"/>
    </linearGradient>
    <linearGradient id="${prefix}_cloth1" x1="0.1" y1="0" x2="0.9" y2="1">
      <stop offset="0%" stop-color="${p.primaryCloth}"/>
      <stop offset="60%" stop-color="${p.primaryCloth}"/>
      <stop offset="100%" stop-color="${p.primaryClothShadow}"/>
    </linearGradient>
    <linearGradient id="${prefix}_cloth2" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${p.secondaryCloth}"/>
      <stop offset="68%" stop-color="${p.secondaryCloth}"/>
      <stop offset="100%" stop-color="${p.primaryClothShadow}"/>
    </linearGradient>
    <linearGradient id="${prefix}_metal" x1="0.1" y1="0" x2="0.9" y2="1">
      <stop offset="0%" stop-color="${p.metalHighlight}"/>
      <stop offset="38%" stop-color="${p.metalPrimary}"/>
      <stop offset="78%" stop-color="${p.metalPrimary}"/>
      <stop offset="100%" stop-color="${p.primaryClothShadow}"/>
    </linearGradient>
    <linearGradient id="${prefix}_iris" x1="0.5" y1="0" x2="0.5" y2="1">
      <stop offset="0%" stop-color="${p.inkColor}"/>
      <stop offset="26%" stop-color="${p.eyeIris}"/>
      <stop offset="78%" stop-color="${p.eyeAccent}"/>
      <stop offset="100%" stop-color="${p.eyeIris}"/>
    </linearGradient>
    <linearGradient id="${prefix}_sclera" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#CFD3E2"/>
      <stop offset="30%" stop-color="#FAF7F2"/>
      <stop offset="100%" stop-color="#FFFDFB"/>
    </linearGradient>
    <radialGradient id="${prefix}_glow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#FFF6C4" stop-opacity="0.95"/>
      <stop offset="45%" stop-color="#D8AE50" stop-opacity="0.65"/>
      <stop offset="100%" stop-color="#30234D" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="${prefix}_stress" cx="50%" cy="10%" r="82%">
      <stop offset="0%" stop-color="#20212A" stop-opacity="0.48"/>
      <stop offset="58%" stop-color="#20212A" stop-opacity="0.14"/>
      <stop offset="100%" stop-color="#20212A" stop-opacity="0"/>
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
  ex: ExprConfig,
  prefix: string
): { eye: string; pupil: string; lid: string } {
  const ink = spec.palette.inkColor;
  const openRatio = Math.max(0.04, ex.eyeOpenY * (1 - pose.blink));
  const effRy = ry * openRatio;
  const isSharp = spec.id === "royal_commander" || spec.id === "king" || spec.id === "enemy_soldier";
  const isInfant = spec.isInfant;

  if (pose.blink > 0.82) {
    const curveY = cy + ry * 0.25;
    return {
      eye: "",
      pupil: "",
      lid: `<path d="M ${cx - rx * 1.04} ${curveY - 2} Q ${cx} ${curveY + 5} ${cx + rx * 1.04} ${curveY - 1}" fill="none" stroke="${ink}" stroke-width="2.8" stroke-linecap="round"/>
            <path d="M ${cx + side * rx * 0.90} ${curveY - 1} l ${side * 5} ${-2.5}" stroke="${ink}" stroke-width="2.0" stroke-linecap="round"/>`,
    };
  }

  const wingX = cx + side * (rx + (isSharp ? 5.5 : 4));
  const topArch = cy - effRy * (isSharp ? 0.78 : 0.95);
  const botArch = cy + effRy * (isInfant ? 0.92 : 0.74);
  const innerX = cx - side * rx;
  const outerX = cx + side * rx;

  const scleraPath = `M ${innerX} ${cy + 1} C ${innerX + side * rx * 0.4} ${topArch - 2}, ${outerX - side * rx * 0.25} ${topArch}, ${outerX} ${cy - 1} C ${outerX - side * rx * 0.3} ${botArch}, ${innerX + side * rx * 0.4} ${botArch}, ${innerX} ${cy + 1} Z`;

  const irisRx = rx * (isInfant ? 0.60 : 0.56);
  const irisRy = ry * (isInfant ? 0.86 : 0.88);
  const lookDx = pose.lookX * rx * 0.20;
  const lookDy = pose.lookY * ry * 0.12;
  const ix = cx + lookDx;
  const iy = cy + lookDy - irisRy * ex.irisTuck * 0.44;
  const pupilR = irisRx * 0.42 * ex.pupilScale;
  const clipId = `${prefix}_ec_${side > 0 ? "r" : "l"}`;

  const eye = `
    <clipPath id="${clipId}"><path d="${scleraPath}"/></clipPath>
    <path d="${scleraPath}" fill="url(#${prefix}_sclera)" stroke="none"/>
  `;

  const glowRing =
    pose.eyeGlow > 0.05
      ? `<circle cx="${ix}" cy="${iy}" r="${irisRx * 1.6}" fill="url(#${prefix}_glow)" opacity="${(pose.eyeGlow * 0.92).toFixed(2)}"/>`
      : "";

  const pupil = `
    <g clip-path="url(#${clipId})">
      ${glowRing}
      <ellipse cx="${ix}" cy="${iy}" rx="${irisRx}" ry="${irisRy}" fill="url(#${prefix}_iris)" stroke="${ink}" stroke-width="1.4"/>
      <ellipse cx="${ix}" cy="${iy + 1}" rx="${pupilR}" ry="${pupilR * 1.18}" fill="${pose.eyeGlow > 0.4 ? "#FFF8DC" : ink}"/>
      <!-- Upper lid cast shadow across sclera and iris -->
      <path d="M ${innerX - 4} ${cy - effRy * 1.15} L ${outerX + 4} ${cy - effRy * 1.15} L ${outerX + 4} ${cy - effRy * 0.30} Q ${cx} ${cy - effRy * 0.52} ${innerX - 4} ${cy - effRy * 0.30} Z" fill="#20212A" opacity="0.22"/>
      <path d="M ${ix - irisRx * 0.55} ${iy + irisRy * 0.32} Q ${ix} ${iy + irisRy * 0.78} ${ix + irisRx * 0.55} ${iy + irisRy * 0.32}" fill="none" stroke="${spec.palette.eyeAccent}" stroke-width="2.2" stroke-linecap="round" opacity="0.9"/>
      <ellipse cx="${ix - irisRx * 0.34}" cy="${iy - irisRy * 0.22}" rx="${irisRx * 0.26}" ry="${irisRx * 0.20}" fill="#FFFFFF" opacity="0.94"/>
      <circle cx="${ix + irisRx * 0.30}" cy="${iy + irisRy * 0.30}" r="${irisRx * 0.11}" fill="#FFFFFF" opacity="0.86"/>
    </g>
  `;

  // Tapered anime upper eyelash + delicate double eyelid crease
  const lid = `
    <path d="M ${innerX + side * 2} ${topArch - 4} Q ${cx} ${topArch - 7.5} ${outerX - side * 2} ${topArch - 3}" fill="none" stroke="${spec.palette.skinShadow}" stroke-width="1.15" opacity="0.78" stroke-linecap="round"/>
    <path d="M ${innerX} ${cy + 1} C ${innerX + side * rx * 0.38} ${topArch - 2.8}, ${outerX - side * rx * 0.22} ${topArch - 1.2}, ${wingX} ${cy - 3.5}
             C ${outerX - side * rx * 0.25} ${topArch + 1.8}, ${innerX + side * rx * 0.40} ${topArch + 0.8}, ${innerX} ${cy + 1} Z"
          fill="${ink}"/>
    <path d="M ${outerX - side * 1.5} ${cy - 2} l ${side * 3.5} ${-3.5}" stroke="${ink}" stroke-width="1.5" stroke-linecap="round"/>
    <path d="M ${innerX + side * rx * 0.28} ${botArch - 0.5} Q ${cx} ${botArch + 1.0} ${outerX - side * rx * 0.20} ${botArch - 1}" fill="none" stroke="${ink}" stroke-width="1.15" opacity="0.58" stroke-linecap="round"/>
  `;

  return { eye, pupil, lid };
}

function renderMouth(
  mx: number,
  my: number,
  scale: number,
  spec: CharacterDesignSpec,
  pose: CharacterPoseState,
  ex: ExprConfig
): string {
  const ink = spec.palette.inkColor;
  const lip = spec.isInfant ? "#D48486" : "#AD5B63";
  const open = pose.mouthOpen;

  if (open > 0.18 || ex.mouthKind === "shock" || ex.mouthKind === "fear") {
    const w = (ex.mouthKind === "shock" ? 7.5 : 9) * scale;
    const h = (ex.mouthKind === "shock" ? 9 : 4.8 + open * 6.5) * scale;
    return `
      <ellipse cx="${mx}" cy="${my + 1.5}" rx="${w}" ry="${h}" fill="#521D29" stroke="${ink}" stroke-width="1.7"/>
      <path d="M ${mx - w * 0.7} ${my + 1.5 - h * 0.52} Q ${mx} ${my + 1.5 - h * 0.34} ${mx + w * 0.7} ${my + 1.5 - h * 0.52}" fill="#FFFDF9"/>
      <ellipse cx="${mx}" cy="${my + 1.5 + h * 0.4}" rx="${w * 0.52}" ry="${h * 0.32}" fill="#D66873" opacity="0.85"/>
    `;
  }

  switch (ex.mouthKind) {
    case "smile":
      return `
        <path d="M ${mx - 9.5 * scale} ${my} Q ${mx} ${my + 5.5 * scale} ${mx + 9.5 * scale} ${my}" fill="none" stroke="${ink}" stroke-width="1.8" stroke-linecap="round"/>
        <path d="M ${mx - 4.5 * scale} ${my + 3.5 * scale} Q ${mx} ${my + 5 * scale} ${mx + 4.5 * scale} ${my + 3.5 * scale}" fill="none" stroke="${lip}" stroke-width="1.3" opacity="0.72" stroke-linecap="round"/>
      `;
    case "sad":
    case "grief":
      return `
        <path d="M ${mx - 8.5 * scale} ${my + 3.5 * scale} Q ${mx} ${my - 2.5 * scale} ${mx + 8.5 * scale} ${my + 3.5 * scale}" fill="none" stroke="${ink}" stroke-width="1.8" stroke-linecap="round"/>
        <path d="M ${mx - 4 * scale} ${my + 5 * scale} Q ${mx} ${my + 6 * scale} ${mx + 4 * scale} ${my + 5 * scale}" fill="none" stroke="${spec.palette.skinShadow}" stroke-width="1.2" opacity="0.7"/>
      `;
    case "anger":
      return `
        <path d="M ${mx - 9.5 * scale} ${my + 1.5} Q ${mx} ${my - 3.5 * scale} ${mx + 9.5 * scale} ${my + 1.5} Q ${mx} ${my + 5 * scale} ${mx - 9.5 * scale} ${my + 1.5} Z" fill="#FFFDF9" stroke="${ink}" stroke-width="1.7"/>
        <line x1="${mx - 8 * scale}" y1="${my + 1.2}" x2="${mx + 8 * scale}" y2="${my + 1.2}" stroke="${ink}" stroke-width="1.0" opacity="0.55"/>
      `;
    case "sinister":
      return `
        <path d="M ${mx - 10.5 * scale} ${my + 1.5} Q ${mx + 2} ${my + 6.5 * scale} ${mx + 12.5 * scale} ${my - 3.5 * scale}" fill="none" stroke="${ink}" stroke-width="2.0" stroke-linecap="round"/>
        <path d="M ${mx - 3.5 * scale} ${my + 5 * scale} Q ${mx + 2.5} ${my + 6.8 * scale} ${mx + 7.5 * scale} ${my + 2.5 * scale}" fill="none" stroke="${lip}" stroke-width="1.3" opacity="0.72" stroke-linecap="round"/>
      `;
    case "smirk":
      return `<path d="M ${mx - 7.5 * scale} ${my + 1} Q ${mx + 2.5} ${my + 2.8 * scale} ${mx + 10 * scale} ${my - 1.8 * scale}" fill="none" stroke="${ink}" stroke-width="1.8" stroke-linecap="round"/>`;
    case "exhausted":
      return `<path d="M ${mx - 7.5 * scale} ${my + 2} Q ${mx - 2} ${my - 1} ${mx + 7.5 * scale} ${my + 2.5}" fill="none" stroke="${ink}" stroke-width="1.7" stroke-linecap="round"/>`;
    case "firm":
      return `<path d="M ${mx - 8.5 * scale} ${my + 1} L ${mx + 8.5 * scale} ${my + 1}" fill="none" stroke="${ink}" stroke-width="1.9" stroke-linecap="round"/>`;
    default:
      return `
        <path d="M ${mx - 7.5 * scale} ${my + 1} Q ${mx} ${my + 2.4} ${mx + 7.5 * scale} ${my + 1}" fill="none" stroke="${ink}" stroke-width="1.7" stroke-linecap="round"/>
        <path d="M ${mx - 3.5 * scale} ${my + 3.8} Q ${mx} ${my + 4.8} ${mx + 3.5 * scale} ${my + 3.8}" fill="none" stroke="${lip}" stroke-width="1.2" opacity="0.6" stroke-linecap="round"/>
      `;
  }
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
  const ex = EXPR_MAP[pose.expression];
  const v: ViewAngle = pose.view;

  // Realistic anime/manhwa proportions (newborn head ~52px half-width instead of giant circle)
  const rw = spec.isInfant ? 54 : spec.buildType === "heroic_broad" || spec.buildType === "armored_heavy" ? 44 : 40;
  const rh = spec.isInfant ? 56 : 56;
  const faceShiftX = v === "front" ? 0 : v === "three_quarter" ? 8 : v === "side" ? 16 : 0;

  let headContour = "";
  let earSvg = "";
  let earJewel = "";

  if (v === "rear") {
    headContour = `<ellipse cx="${cx}" cy="${cy - 4}" rx="${rw * 0.96}" ry="${rh * 0.94}" fill="url(#${prefix}_skin)" stroke="${ink}" stroke-width="2.4"/>`;
  } else if (spec.isInfant) {
    if (v === "side") {
      headContour = `M ${cx - rw * 0.80} ${cy - rh * 0.2} C ${cx - rw * 0.84} ${cy - rh * 1.02}, ${cx + rw * 0.80} ${cy - rh * 1.02}, ${cx + rw * 0.86} ${cy - 8}
                     L ${cx + rw * 0.94} ${cy + 5} L ${cx + rw * 0.86} ${cy + 14}
                     C ${cx + rw * 0.84} ${cy + rh * 0.78}, ${cx + rw * 0.22} ${cy + rh * 0.94}, ${cx - rw * 0.25} ${cy + rh * 0.84}
                     C ${cx - rw * 0.76} ${cy + rh * 0.62}, ${cx - rw * 0.80} ${cy + 16}, ${cx - rw * 0.80} ${cy - rh * 0.2} Z`;
      earSvg = `<path d="M ${cx - rw * 0.36} ${cy + 4} C ${cx - rw * 0.60} ${cy - 6}, ${cx - rw * 0.60} ${cy + 20}, ${cx - rw * 0.30} ${cy + 20}" fill="url(#${prefix}_skin)" stroke="${ink}" stroke-width="2.0"/>`;
    } else {
      const sh = v === "three_quarter" ? 6 : 0;
      headContour = `M ${cx - rw} ${cy - rh * 0.14}
                     C ${cx - rw * 1.02} ${cy - rh * 1.02}, ${cx + rw * 1.02} ${cy - rh * 1.02}, ${cx + rw} ${cy - rh * 0.14}
                     C ${cx + rw * 1.04} ${cy + rh * 0.54}, ${cx + rw * 0.56} ${cy + rh * 0.92}, ${cx + sh} ${cy + rh * 0.94}
                     C ${cx - rw * 0.56} ${cy + rh * 0.92}, ${cx - rw * 1.04} ${cy + rh * 0.54}, ${cx - rw} ${cy - rh * 0.14} Z`;
      earSvg =
        v === "front"
          ? `<path d="M ${cx - rw * 0.96} ${cy + 2} C ${cx - rw * 1.15} ${cy - 6}, ${cx - rw * 1.12} ${cy + 20}, ${cx - rw * 0.90} ${cy + 20}" fill="url(#${prefix}_skin)" stroke="${ink}" stroke-width="1.9"/>
             <path d="M ${cx + rw * 0.96} ${cy + 2} C ${cx + rw * 1.15} ${cy - 6}, ${cx + rw * 1.12} ${cy + 20}, ${cx + rw * 0.90} ${cy + 20}" fill="url(#${prefix}_skin)" stroke="${ink}" stroke-width="1.9"/>`
          : `<path d="M ${cx - rw * 0.92} ${cy + 2} C ${cx - rw * 1.14} ${cy - 6}, ${cx - rw * 1.10} ${cy + 20}, ${cx - rw * 0.86} ${cy + 20}" fill="url(#${prefix}_skin)" stroke="${ink}" stroke-width="1.9"/>`;
    }
  } else if (v === "side") {
    headContour = `M ${cx - rw * 0.78} ${cy - rh * 0.35} C ${cx - rw * 0.8} ${cy - rh * 1.02}, ${cx + rw * 0.78} ${cy - rh * 1.04}, ${cx + rw * 0.85} ${cy - rh * 0.25} L ${cx + rw * 0.92} ${cy - 3} L ${cx + rw * 1.05} ${cy + 9} L ${cx + rw * 0.86} ${cy + 15} L ${cx + rw * 0.82} ${cy + 32} C ${cx + rw * 0.65} ${cy + rh * 0.90}, ${cx + rw * 0.1} ${cy + rh * 0.96}, ${cx - rw * 0.35} ${cy + rh * 0.76} C ${cx - rw * 0.72} ${cy + rh * 0.55}, ${cx - rw * 0.78} ${cy + rh * 0.1}, ${cx - rw * 0.78} ${cy - rh * 0.35} Z`;
    earSvg = `<path d="M ${cx - rw * 0.36} ${cy + 2} C ${cx - rw * 0.58} ${cy - 7}, ${cx - rw * 0.58} ${cy + 20}, ${cx - rw * 0.32} ${cy + 20}" fill="url(#${prefix}_skin)" stroke="${ink}" stroke-width="2.0"/>`;
  } else if (v === "three_quarter") {
    headContour = `M ${cx - rw * 0.96} ${cy - rh * 0.20} C ${cx - rw * 0.98} ${cy - rh * 1.02}, ${cx + rw * 1.00} ${cy - rh * 1.02}, ${cx + rw * 0.94} ${cy - rh * 0.16} C ${cx + rw * 0.92} ${cy + rh * 0.42}, ${cx + rw * 0.68} ${cy + rh * 0.78}, ${cx + 16} ${cy + rh * 0.90} Q ${cx + 7} ${cy + rh * 0.94} ${cx - 4} ${cy + rh * 0.90} C ${cx - rw * 0.48} ${cy + rh * 0.78}, ${cx - rw * 0.88} ${cy + rh * 0.46}, ${cx - rw * 0.96} ${cy - rh * 0.20} Z`;
    earSvg = `<path d="M ${cx - rw * 0.94} ${cy + 1} C ${cx - rw * 1.12} ${cy - 8}, ${cx - rw * 1.10} ${cy + 20}, ${cx - rw * 0.88} ${cy + 20}" fill="url(#${prefix}_skin)" stroke="${ink}" stroke-width="1.9"/>`;
  } else {
    headContour = `M ${cx - rw} ${cy - rh * 0.20} C ${cx - rw * 1.02} ${cy - rh * 1.02}, ${cx + rw * 1.02} ${cy - rh * 1.02}, ${cx + rw} ${cy - rh * 0.20} C ${cx + rw * 0.95} ${cy + rh * 0.42}, ${cx + rw * 0.62} ${cy + rh * 0.78}, ${cx + 11} ${cy + rh * 0.91} Q ${cx} ${cy + rh * 0.95} ${cx - 11} ${cy + rh * 0.91} C ${cx - rw * 0.62} ${cy + rh * 0.78}, ${cx - rw * 0.95} ${cy + rh * 0.42}, ${cx - rw} ${cy - rh * 0.20} Z`;
    earSvg = `
      <path d="M ${cx - rw * 0.96} ${cy + 1} C ${cx - rw * 1.14} ${cy - 7}, ${cx - rw * 1.12} ${cy + 18}, ${cx - rw * 0.90} ${cy + 18}" fill="url(#${prefix}_skin)" stroke="${ink}" stroke-width="1.9"/>
      <path d="M ${cx + rw * 0.96} ${cy + 1} C ${cx + rw * 1.14} ${cy - 7}, ${cx + rw * 1.12} ${cy + 18}, ${cx + rw * 0.90} ${cy + 18}" fill="url(#${prefix}_skin)" stroke="${ink}" stroke-width="1.9"/>
    `;
  }

  // Queen's solar pearl drop earrings
  if (spec.id === "queen" && v !== "rear") {
    const exL = v === "side" ? cx - rw * 0.44 : cx - rw * 0.98;
    earJewel = `<circle cx="${exL}" cy="${cy + 22}" r="3.8" fill="#D8AE50" stroke="${ink}" stroke-width="1.2"/>
                <ellipse cx="${exL}" cy="${cy + 28}" rx="3.0" ry="4.2" fill="#FFF7E2" stroke="${ink}" stroke-width="1.1"/>`;
    if (v === "front") {
      earJewel += `<circle cx="${cx + rw * 0.98}" cy="${cy + 22}" r="3.8" fill="#D8AE50" stroke="${ink}" stroke-width="1.2"/>
                   <ellipse cx="${cx + rw * 0.98}" cy="${cy + 28}" rx="3.0" ry="4.2" fill="#FFF7E2" stroke="${ink}" stroke-width="1.1"/>`;
    }
  }

  // 3-Level Face Cel Shading: jaw shadow plane + bangs cast shadow on forehead
  const headClipId = `${prefix}_hclip`;
  const faceCelShading =
    v === "rear"
      ? ""
      : `
    <clipPath id="${headClipId}"><path d="${headContour}"/></clipPath>
    <g clip-path="url(#${headClipId})">
      <!-- Side cheek & jaw cel shadow band (3-level shading) -->
      <path d="M ${cx - rw * 1.05} ${cy - rh} L ${cx - rw * 0.56} ${cy - rh * 0.4} C ${cx - rw * 0.65} ${cy + 18}, ${cx - rw * 0.25} ${cy + rh * 0.85}, ${cx + 6} ${cy + rh} L ${cx - rw * 1.1} ${cy + rh} Z"
            fill="${p.skinShadow}" opacity="0.46"/>
      <!-- Bangs cast shadow across upper forehead -->
      <path d="M ${cx - rw} ${cy - rh} L ${cx + rw} ${cy - rh} L ${cx + rw} ${cy - rh * 0.24} Q ${cx} ${cy - rh * 0.42} ${cx - rw} ${cy - rh * 0.22} Z"
            fill="${p.skinShadow}" opacity="0.34"/>
    </g>
  `;

  const stressOverlay =
    ex.shadowStress > 0.05 && v !== "rear"
      ? `<path d="${headContour}" fill="url(#${prefix}_stress)" opacity="${ex.shadowStress.toFixed(2)}"/>`
      : "";

  const noseSvg =
    v === "rear" || v === "side"
      ? ""
      : v === "three_quarter"
      ? `<path d="M ${cx + faceShiftX + 1.5} ${cy - 2} L ${cx + faceShiftX + 5.5} ${cy + 12} L ${cx + faceShiftX + 1.5} ${cy + 14.5}" fill="none" stroke="${ink}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" opacity="0.72"/>
         <path d="M ${cx + faceShiftX + 0.5} ${cy + 2} L ${cx + faceShiftX + 4.5} ${cy + 12} L ${cx + faceShiftX + 1} ${cy + 13.5} Z" fill="${p.skinShadow}" opacity="0.32"/>`
      : `<path d="M ${cx} ${cy + 3} L ${cx + 1.5} ${cy + 12.5} L ${cx - 1.5} ${cy + 14}" fill="none" stroke="${p.skinShadow}" stroke-width="1.8" stroke-linecap="round"/>`;

  const blushSvg =
    (ex.blushAlpha > 0 || spec.isInfant) && v !== "rear"
      ? `<ellipse cx="${cx + faceShiftX - rw * 0.46}" cy="${cy + 16}" rx="9.5" ry="4.5" fill="#E88B84" opacity="${Math.max(ex.blushAlpha, spec.isInfant ? 0.22 : 0).toFixed(2)}"/>
         <ellipse cx="${cx + faceShiftX + rw * 0.44}" cy="${cy + 16}" rx="9.5" ry="4.5" fill="#E88B84" opacity="${Math.max(ex.blushAlpha, spec.isInfant ? 0.22 : 0).toFixed(2)}"/>`
      : "";

  let eyesSvg = "";
  let pupilsSvg = "";
  let eyelidsSvg = "";
  let eyebrowsSvg = "";
  let mouthSvg = "";
  const tearAlpha = Math.max(pose.tearsIntensity, pose.expression === "grief" ? 0.78 : pose.expression === "sadness" ? 0.35 : 0);

  if (v !== "rear") {
    const eyeY = cy + (spec.isInfant ? 4 : -2);
    const eyeRx = spec.isInfant ? 12.2 : v === "side" ? 9.5 : 11.4;
    const eyeRy = spec.isInfant ? 11.0 : 8.2;
    const eyeSpread = v === "front" ? rw * 0.44 : v === "three_quarter" ? rw * 0.41 : 0;

    if (v === "side") {
      const exX = cx + rw * 0.44;
      const r = renderEye(exX, eyeY, eyeRx, eyeRy, 1, spec, pose, ex, prefix);
      eyesSvg = r.eye;
      pupilsSvg = r.pupil;
      eyelidsSvg = r.lid;
      const by = eyeY - eyeRy - 8 + ex.browR[0];
      eyebrowsSvg = `<path d="M ${exX - 9} ${by} Q ${exX} ${by - 3.5} ${exX + 11} ${by}" fill="none" stroke="${p.hairShadow}" stroke-width="2.5" stroke-linecap="round"/>`;
      mouthSvg = renderMouth(cx + rw * 0.65, cy + rh * 0.44, 0.74, spec, pose, ex);
    } else {
      const lx = cx + faceShiftX - eyeSpread * (v === "three_quarter" ? 1.04 : 1);
      const rxX = cx + faceShiftX + eyeSpread * (v === "three_quarter" ? 0.84 : 1);
      const rightScale = v === "three_quarter" ? 0.86 : 1.0;

      const L = renderEye(lx, eyeY, eyeRx, eyeRy, -1, spec, pose, ex, `${prefix}L`);
      const R = renderEye(rxX, eyeY, eyeRx * rightScale, eyeRy, 1, spec, pose, ex, `${prefix}R`);
      eyesSvg = L.eye + R.eye;
      pupilsSvg = L.pupil + R.pupil;
      eyelidsSvg = L.lid + R.lid;

      const bLy = eyeY - eyeRy - 8 + ex.browL[0];
      const bRy = eyeY - eyeRy - 8 + ex.browR[0];
      const bW = 12.5;
      eyebrowsSvg = `
        <path d="M ${lx - bW} ${bLy - ex.browL[1] * 0.24} Q ${lx} ${bLy - ex.browL[2]} ${lx + bW} ${bLy + ex.browL[1] * 0.24}" fill="none" stroke="${p.hairShadow}" stroke-width="2.5" stroke-linecap="round"/>
        <path d="M ${rxX - bW * rightScale} ${bRy + ex.browR[1] * 0.24} Q ${rxX} ${bRy - ex.browR[2]} ${rxX + bW * rightScale} ${bRy - ex.browR[1] * 0.24}" fill="none" stroke="${p.hairShadow}" stroke-width="2.5" stroke-linecap="round"/>
      `;

      mouthSvg = renderMouth(cx + faceShiftX * 1.05, cy + rh * (spec.isInfant ? 0.44 : 0.48), spec.isInfant ? 0.74 : 0.96, spec, pose, ex);

      if (tearAlpha > 0.05) {
        eyelidsSvg += `
          <path d="M ${lx - 4} ${eyeY + eyeRy * 0.7} Q ${lx - 6} ${eyeY + 22} ${lx - 3} ${eyeY + 36}" fill="none" stroke="#DCEEFF" stroke-width="2.8" stroke-linecap="round" opacity="${tearAlpha.toFixed(2)}"/>
          <path d="M ${rxX + 3} ${eyeY + eyeRy * 0.7} Q ${rxX + 5} ${eyeY + 20} ${rxX + 2} ${eyeY + 32}" fill="none" stroke="#DCEEFF" stroke-width="2.4" stroke-linecap="round" opacity="${tearAlpha.toFixed(2)}"/>
        `;
      }
    }
  }

  // Refined royal beard for King Aurelius (sculpted chin taper, subtle shading, no thick loop)
  const beardSvg =
    spec.id === "king" && v !== "rear"
      ? `<path d="M ${cx + faceShiftX - 18} ${cy + 26} Q ${cx + faceShiftX} ${cy + 56} ${cx + faceShiftX + 18} ${cy + 26} Q ${cx + faceShiftX} ${cy + 42} ${cx + faceShiftX - 18} ${cy + 26} Z" fill="url(#${prefix}_hair)" stroke="${ink}" stroke-width="1.5"/>`
      : "";

  const poisonTint =
    spec.id === "queen" && (pose.expression === "exhaustion" || pose.expression === "grief") && v !== "rear"
      ? `<ellipse cx="${cx + faceShiftX}" cy="${cy + 14}" rx="28" ry="20" fill="#5A456E" opacity="0.14"/>`
      : "";

  // Variable-width outer ink contour: slightly thicker on jaw/chin underside
  const head = `
    <g id="layer_head">
      ${earSvg}
      ${earJewel}
      <path d="${headContour}" fill="url(#${prefix}_skin)" stroke="${ink}" stroke-width="2.5" stroke-linejoin="round"/>
      ${faceCelShading}
      ${stressOverlay}
      ${poisonTint}
      ${blushSvg}
      ${noseSvg}
      ${beardSvg}
    </g>
  `;

  let backHair = "";
  let frontHair = "";
  if (spec.isInfant) {
    backHair =
      v === "rear"
        ? `<ellipse cx="${cx}" cy="${cy - 4}" rx="${rw * 1.02}" ry="${rh * 0.98}" fill="url(#${prefix}_hair)" stroke="${ink}" stroke-width="2.4"/>`
        : `<ellipse cx="${cx}" cy="${cy - 7}" rx="${rw * 1.02}" ry="${rh * 0.95}" fill="url(#${prefix}_hair)" stroke="${ink}" stroke-width="2.2"/>`;
    frontHair =
      v === "rear"
        ? ""
        : `
      <path d="M ${cx - rw * 0.88} ${cy - 8}
               C ${cx - rw * 0.88} ${cy - rh * 1.06}, ${cx + rw * 0.88} ${cy - rh * 1.06}, ${cx + rw * 0.88} ${cy - 8}
               Q ${cx + rw * 0.48} ${cy - rh * 0.36} ${cx + 22} ${cy - rh * 0.18}
               Q ${cx + 10} ${cy - rh * 0.44} ${cx - 2} ${cy - rh * 0.20}
               Q ${cx - 16} ${cy - rh * 0.44} ${cx - 32} ${cy - rh * 0.18}
               Q ${cx - rw * 0.66} ${cy - rh * 0.36} ${cx - rw * 0.88} ${cy - 8} Z"
            fill="url(#${prefix}_hair)" stroke="${ink}" stroke-width="2.0" stroke-linejoin="round"/>
      <path d="M ${cx - 18} ${cy - rh * 0.72} Q ${cx} ${cy - rh * 0.84} ${cx + 18} ${cy - rh * 0.70}" fill="none" stroke="${p.hairHighlight}" stroke-width="3.2" stroke-linecap="round" opacity="0.65"/>
      <path d="M ${cx - 4} ${cy - rh * 0.94} Q ${cx + 9} ${cy - rh * 1.15} ${cx + 18} ${cy - rh * 0.88}" fill="none" stroke="${ink}" stroke-width="2.0" stroke-linecap="round"/>
    `;
  } else if (spec.id === "queen") {
    const sway = pose.hairSwayDeg * 1.8;
    // Layered S-curved flowing silver-ivory locks (organic silhouette, zero flat trapezoid slabs)
    backHair = `
      <path d="M ${cx - rw * 1.15} ${cy - rh * 0.48}
               C ${cx - rw * 1.48} ${cy + 55}, ${cx - rw * 1.25 + sway * 0.4} ${cy + 185}, ${cx - rw * 1.50 + sway * 0.8} ${cy + 320}
               C ${cx - rw * 1.56 + sway} ${cy + 400}, ${cx - rw * 1.15 + sway} ${cy + 465}, ${cx - rw * 0.65 + sway} ${cy + 492}
               L ${cx - 18 + sway} ${cy + 462} L ${cx + 4 + sway} ${cy + 506} L ${cx + 26 + sway} ${cy + 465}
               C ${cx + rw * 0.95 + sway} ${cy + 485}, ${cx + rw * 1.52 + sway} ${cy + 410}, ${cx + rw * 1.46 + sway * 0.8} ${cy + 310}
               C ${cx + rw * 1.25 + sway * 0.4} ${cy + 180}, ${cx + rw * 1.45} ${cy + 55}, ${cx + rw * 1.15} ${cy - rh * 0.48}
               C ${cx + rw * 0.75} ${cy - rh * 1.12}, ${cx - rw * 0.75} ${cy - rh * 1.12}, ${cx - rw * 1.15} ${cy - rh * 0.48} Z"
            fill="url(#${prefix}_hair)" stroke="${ink}" stroke-width="2.6" stroke-linejoin="round"/>
      <!-- Flowing interior hair strand & highlight ribbons -->
      <path d="M ${cx - 26} ${cy + 75} C ${cx - 42 + sway * 0.4} ${cy + 195}, ${cx - 20 + sway * 0.7} ${cy + 335}, ${cx - 28 + sway} ${cy + 455}" fill="none" stroke="${p.hairShadow}" stroke-width="1.5" opacity="0.55"/>
      <path d="M ${cx + 28} ${cy + 75} C ${cx + 44 + sway * 0.4} ${cy + 195}, ${cx + 22 + sway * 0.7} ${cy + 335}, ${cx + 30 + sway} ${cy + 455}" fill="none" stroke="${p.hairShadow}" stroke-width="1.5" opacity="0.55"/>
    `;
    frontHair =
      v === "rear"
        ? `<path d="M ${cx - rw * 1.05} ${cy - 8} C ${cx - rw * 1.08} ${cy - rh * 1.08}, ${cx + rw * 1.08} ${cy - rh * 1.08}, ${cx + rw * 1.05} ${cy - 8}
                   C ${cx + rw * 1.15} ${cy + 90}, ${cx + rw * 1.08} ${cy + 165}, ${cx + rw * 0.65} ${cy + 210}
                   Q ${cx} ${cy + 235} ${cx - rw * 0.65} ${cy + 210}
                   C ${cx - rw * 1.08} ${cy + 165}, ${cx - rw * 1.15} ${cy + 90}, ${cx - rw * 1.05} ${cy - 8} Z"
                fill="url(#${prefix}_hair)" stroke="${ink}" stroke-width="2.2"/>
           <path d="M ${cx - 26} ${cy - rh * 0.55} Q ${cx} ${cy - rh * 0.65} ${cx + 26} ${cy - rh * 0.55}" fill="none" stroke="${p.hairHighlight}" stroke-width="4.5" stroke-linecap="round" opacity="0.72"/>`
        : `
      <path d="M ${cx - rw * 1.04} ${cy - 6} C ${cx - rw * 1.10} ${cy - rh * 1.06}, ${cx + rw * 1.10} ${cy - rh * 1.06}, ${cx + rw * 1.04} ${cy - 6}
               C ${cx + rw * 0.80} ${cy - rh * 0.48}, ${cx + 22} ${cy - rh * 0.44}, ${cx + 4} ${cy - rh * 0.64}
               C ${cx - 14} ${cy - rh * 0.44}, ${cx - rw * 0.80} ${cy - rh * 0.48}, ${cx - rw * 1.04} ${cy - 6} Z"
            fill="url(#${prefix}_hair)" stroke="${ink}" stroke-width="2.2"/>
      <!-- Softly waved cheek-framing bridal/regal locks -->
      <path d="M ${cx - rw * 1.02} ${cy - 18} C ${cx - rw * 1.15} ${cy + 42}, ${cx - rw * 0.82} ${cy + 100}, ${cx - rw * 0.62} ${cy + 146} C ${cx - rw * 0.72} ${cy + 95}, ${cx - rw * 0.80} ${cy + 32}, ${cx - rw * 0.82} ${cy - 18} Z"
            fill="url(#${prefix}_hair)" stroke="${ink}" stroke-width="1.9"/>
      <path d="M ${cx + rw * 1.02} ${cy - 18} C ${cx + rw * 1.15} ${cy + 42}, ${cx + rw * 0.82} ${cy + 100}, ${cx + rw * 0.62} ${cy + 146} C ${cx + rw * 0.72} ${cy + 95}, ${cx + rw * 0.80} ${cy + 32}, ${cx + rw * 0.82} ${cy - 18} Z"
            fill="url(#${prefix}_hair)" stroke="${ink}" stroke-width="1.9"/>
      <path d="M ${cx - 26} ${cy - rh * 0.76} Q ${cx} ${cy - rh * 0.88} ${cx + 26} ${cy - rh * 0.74}" fill="none" stroke="${p.hairHighlight}" stroke-width="4.0" stroke-linecap="round" opacity="0.72"/>
    `;
  } else if (spec.id === "royal_maid") {
    backHair =
      v === "rear"
        ? `
      <path d="M ${cx - rw * 1.02} ${cy - 10} C ${cx - rw * 1.05} ${cy - rh * 1.04}, ${cx + rw * 1.05} ${cy - rh * 1.04}, ${cx + rw * 1.02} ${cy - 10} C ${cx + rw * 0.92} ${cy + 68}, ${cx - rw * 0.92} ${cy + 68}, ${cx - rw * 1.02} ${cy - 10} Z" fill="url(#${prefix}_hair)" stroke="${ink}" stroke-width="2.4"/>
      <circle cx="${cx}" cy="${cy + 10}" r="24" fill="url(#${prefix}_hair)" stroke="${ink}" stroke-width="2.4"/>
      <path d="M ${cx - 16} ${cy + 6} Q ${cx} ${cy - 4} ${cx + 16} ${cy + 6}" fill="none" stroke="${p.hairHighlight}" stroke-width="2.4" opacity="0.55"/>
    `
        : `
      <circle cx="${cx + (v === "side" ? -36 : 0)}" cy="${cy - 10}" r="22" fill="url(#${prefix}_hair)" stroke="${ink}" stroke-width="2.3"/>
      <path d="M ${cx - rw * 1.02} ${cy - 10} C ${cx - rw * 1.05} ${cy - rh * 1.04}, ${cx + rw * 1.05} ${cy - rh * 1.04}, ${cx + rw * 1.02} ${cy - 10} C ${cx + rw * 0.88} ${cy + 40}, ${cx - rw * 0.88} ${cy + 40}, ${cx - rw * 1.02} ${cy - 10} Z" fill="url(#${prefix}_hair)" stroke="${ink}" stroke-width="2.2"/>
    `;
    frontHair =
      v === "rear"
        ? ""
        : `
      <path d="M ${cx - rw * 1.02} ${cy - 8} C ${cx - rw * 1.04} ${cy - rh * 1.04}, ${cx + rw * 1.04} ${cy - rh * 1.04}, ${cx + rw * 1.02} ${cy - 8}
               Q ${cx + 26} ${cy - rh * 0.44} ${cx + 6} ${cy - rh * 0.24}
               Q ${cx - 10} ${cy - rh * 0.46} ${cx - rw * 0.62} ${cy - rh * 0.30} Z"
            fill="url(#${prefix}_hair)" stroke="${ink}" stroke-width="2.1"/>
      <!-- Softly curved face-framing strands (no stiff vertical spikes) -->
      <path d="M ${cx - rw * 0.94} ${cy - 10} C ${cx - rw * 1.02} ${cy + 25}, ${cx - rw * 0.88} ${cy + 60}, ${cx - rw * 0.64} ${cy + 78} C ${cx - rw * 0.78} ${cy + 52}, ${cx - rw * 0.82} ${cy + 18}, ${cx - rw * 0.82} ${cy - 10} Z" fill="url(#${prefix}_hair)" stroke="${ink}" stroke-width="1.7"/>
      <path d="M ${cx + rw * 0.94} ${cy - 10} C ${cx + rw * 1.02} ${cy + 25}, ${cx + rw * 0.88} ${cy + 60}, ${cx + rw * 0.64} ${cy + 78} C ${cx + rw * 0.78} ${cy + 52}, ${cx + rw * 0.82} ${cy + 18}, ${cx + rw * 0.82} ${cy - 10} Z" fill="url(#${prefix}_hair)" stroke="${ink}" stroke-width="1.7"/>
      <path d="M ${cx - 22} ${cy - rh * 0.68} Q ${cx} ${cy - rh * 0.78} ${cx + 22} ${cy - rh * 0.68}" fill="none" stroke="${p.hairHighlight}" stroke-width="3.0" stroke-linecap="round" opacity="0.65"/>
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
               L ${cx + rw * 0.90} ${cy + 62} L ${cx + 16} ${cy + 54} L ${cx} ${cy + 74} L ${cx - 16} ${cy + 54} L ${cx - rw * 0.90} ${cy + 62} Z"
            fill="url(#${prefix}_hair)" stroke="${ink}" stroke-width="2.4"/>
    `;
    frontHair =
      v === "rear"
        ? ""
        : `
      <path d="M ${cx - rw * 1.04} ${cy - 12} C ${cx - rw * 1.04} ${cy - rh * 1.08}, ${cx + rw * 1.04} ${cy - rh * 1.08}, ${cx + rw * 1.04} ${cy - 12}
               L ${cx + rw * 0.70} ${cy - rh * 0.42} L ${cx + 14} ${cy - rh * 0.16} L ${cx + 4} ${cy - rh * 0.44} L ${cx - 22} ${cy - rh * 0.24} L ${cx - rw * 0.70} ${cy - rh * 0.45} Z"
            fill="url(#${prefix}_hair)" stroke="${ink}" stroke-width="2.2" stroke-linejoin="round"/>
      ${spec.id === "royal_commander" ? `<path d="M ${cx + 8} ${cy - rh * 0.65} Q ${cx + 18} ${cy - 16} ${cx + 6} ${cy + 8}" fill="none" stroke="#9AA8CC" stroke-width="2.8" stroke-linecap="round"/>` : ""}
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
