/**
 * Korean Manhwa / Dark-Fantasy Anime Face, Hair & Headpiece SVG Renderer (v2 Refined).
 * Upgrades:
 *  - Soulful manhwa eyes with upper-eyelid iris tuck (no startled stare), soft upper lash shadow & layered iris
 *  - Natural rounded infant cheeks for newborn characters (no pointy chin, no neck gap)
 *  - Flush maid ruffled cap/headband & refined Queen hair strands with organic tapered tips
 *  - Proper rear-view hair coverage (hiding front face/neck cleanly)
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
  irisTuck: number; // how much upper lid covers top of iris (0 = startled, 0.25 = calm/manhwa)
  mouthKind: "neutral" | "smile" | "sad" | "fear" | "shock" | "anger" | "firm" | "grief" | "exhausted" | "smirk" | "sinister";
  blushAlpha: number;
  shadowStress: number;
}

const EXPR_MAP: Record<ExpressionId, ExprConfig> = {
  neutral:        { browL: [0, -2, 2],   browR: [0, 2, 2],   eyeOpenY: 0.94, pupilScale: 1.0,  irisTuck: 0.22, mouthKind: "neutral",   blushAlpha: 0.05, shadowStress: 0.0 },
  happiness:      { browL: [-4, -4, 5],  browR: [-4, 4, 5],  eyeOpenY: 0.86, pupilScale: 1.06, irisTuck: 0.20, mouthKind: "smile",     blushAlpha: 0.26, shadowStress: 0.0 },
  sadness:        { browL: [-2, 12, 4],  browR: [-2, -12, 4],eyeOpenY: 0.84, pupilScale: 1.04, irisTuck: 0.28, mouthKind: "sad",       blushAlpha: 0.08, shadowStress: 0.18 },
  fear:           { browL: [-6, 15, 6],  browR: [-6, -15, 6],eyeOpenY: 1.15, pupilScale: 0.64, irisTuck: 0.02, mouthKind: "fear",      blushAlpha: 0.0,  shadowStress: 0.52 },
  shock:          { browL: [-8, 8, 7],   browR: [-8, -8, 7], eyeOpenY: 1.20, pupilScale: 0.56, irisTuck: 0.0,  mouthKind: "shock",     blushAlpha: 0.0,  shadowStress: 0.35 },
  anger:          { browL: [4, -18, 2],  browR: [4, 18, 2],  eyeOpenY: 0.82, pupilScale: 0.82, irisTuck: 0.30, mouthKind: "anger",     blushAlpha: 0.0,  shadowStress: 0.32 },
  determination:  { browL: [2, -11, 3],  browR: [2, 11, 3],  eyeOpenY: 0.88, pupilScale: 0.92, irisTuck: 0.25, mouthKind: "firm",      blushAlpha: 0.0,  shadowStress: 0.12 },
  grief:          { browL: [-3, 18, 5],  browR: [-3, -18, 5],eyeOpenY: 0.72, pupilScale: 0.98, irisTuck: 0.36, mouthKind: "grief",     blushAlpha: 0.12, shadowStress: 0.62 },
  exhaustion:     { browL: [2, 8, 2],    browR: [2, -8, 2],  eyeOpenY: 0.60, pupilScale: 0.90, irisTuck: 0.44, mouthKind: "exhausted", blushAlpha: 0.0,  shadowStress: 0.82 },
  suspicion:      { browL: [3, -10, 1],  browR: [-2, -4, 4], eyeOpenY: 0.68, pupilScale: 0.84, irisTuck: 0.38, mouthKind: "smirk",     blushAlpha: 0.0,  shadowStress: 0.28 },
  sinister_smile: { browL: [3, -14, 4],  browR: [1, 14, 5],  eyeOpenY: 0.76, pupilScale: 0.78, irisTuck: 0.32, mouthKind: "sinister",  blushAlpha: 0.0,  shadowStress: 0.38 },
};

export function buildCharacterDefs(spec: CharacterDesignSpec, prefix: string): string {
  const p = spec.palette;
  return `
  <defs>
    <linearGradient id="${prefix}_skin" x1="0.15" y1="0" x2="0.85" y2="1">
      <stop offset="0%" stop-color="${p.skinBase}"/>
      <stop offset="70%" stop-color="${p.skinBase}"/>
      <stop offset="100%" stop-color="${p.skinShadow}"/>
    </linearGradient>
    <linearGradient id="${prefix}_hair" x1="0.2" y1="0" x2="0.8" y2="1">
      <stop offset="0%" stop-color="${p.hairHighlight}"/>
      <stop offset="30%" stop-color="${p.hairBase}"/>
      <stop offset="86%" stop-color="${p.hairShadow}"/>
      <stop offset="100%" stop-color="${p.hairShadow}"/>
    </linearGradient>
    <linearGradient id="${prefix}_cloth1" x1="0.1" y1="0" x2="0.9" y2="1">
      <stop offset="0%" stop-color="${p.primaryCloth}"/>
      <stop offset="68%" stop-color="${p.primaryCloth}"/>
      <stop offset="100%" stop-color="${p.primaryClothShadow}"/>
    </linearGradient>
    <linearGradient id="${prefix}_cloth2" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${p.secondaryCloth}"/>
      <stop offset="100%" stop-color="${p.primaryClothShadow}"/>
    </linearGradient>
    <linearGradient id="${prefix}_metal" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${p.metalHighlight}"/>
      <stop offset="45%" stop-color="${p.metalPrimary}"/>
      <stop offset="100%" stop-color="${p.primaryClothShadow}"/>
    </linearGradient>
    <linearGradient id="${prefix}_iris" x1="0.5" y1="0" x2="0.5" y2="1">
      <stop offset="0%" stop-color="${p.inkColor}"/>
      <stop offset="22%" stop-color="${p.eyeIris}"/>
      <stop offset="78%" stop-color="${p.eyeAccent}"/>
      <stop offset="100%" stop-color="${p.eyeIris}"/>
    </linearGradient>
    <linearGradient id="${prefix}_sclera" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#C8CBE0"/>
      <stop offset="28%" stop-color="#F9F6F0"/>
      <stop offset="100%" stop-color="#FFFDFB"/>
    </linearGradient>
    <radialGradient id="${prefix}_glow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#FFF6C4" stop-opacity="0.95"/>
      <stop offset="45%" stop-color="#D8AE50" stop-opacity="0.65"/>
      <stop offset="100%" stop-color="#30234D" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="${prefix}_stress" cx="50%" cy="15%" r="85%">
      <stop offset="0%" stop-color="#172139" stop-opacity="0.62"/>
      <stop offset="60%" stop-color="#30234D" stop-opacity="0.18"/>
      <stop offset="100%" stop-color="#30234D" stop-opacity="0"/>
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
      lid: `<path d="M ${cx - rx * 1.05} ${curveY - 2} Q ${cx} ${curveY + 5} ${cx + rx * 1.05} ${curveY - 1}" fill="none" stroke="${ink}" stroke-width="3.2" stroke-linecap="round"/>
            <path d="M ${cx + side * rx * 0.92} ${curveY - 1} l ${side * 5} ${-2}" stroke="${ink}" stroke-width="2.2" stroke-linecap="round"/>`,
    };
  }

  const wingX = cx + side * (rx + (isSharp ? 6 : 4));
  const topArch = cy - effRy * (isSharp ? 0.82 : 0.98);
  const botArch = cy + effRy * (isInfant ? 0.96 : 0.78);
  const innerX = cx - side * rx;
  const outerX = cx + side * rx;

  const scleraPath = `M ${innerX} ${cy + 1} C ${innerX + side * rx * 0.4} ${topArch - 2}, ${outerX - side * rx * 0.25} ${topArch}, ${outerX} ${cy - 1} C ${outerX - side * rx * 0.3} ${botArch}, ${innerX + side * rx * 0.4} ${botArch}, ${innerX} ${cy + 1} Z`;

  // Larger vertical oval iris tucked under upper lid so gaze looks calm & soulful
  const irisRx = rx * (isInfant ? 0.62 : 0.56);
  const irisRy = ry * (isInfant ? 0.86 : 0.88);
  const lookDx = pose.lookX * rx * 0.20;
  const lookDy = pose.lookY * ry * 0.12;
  const ix = cx + lookDx;
  const iy = cy + lookDy - irisRy * ex.irisTuck * 0.45;
  const pupilR = irisRx * 0.44 * ex.pupilScale;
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
      <ellipse cx="${ix}" cy="${iy}" rx="${irisRx}" ry="${irisRy}" fill="url(#${prefix}_iris)" stroke="${ink}" stroke-width="1.5"/>
      <ellipse cx="${ix}" cy="${iy + 1}" rx="${pupilR}" ry="${pupilR * 1.18}" fill="${pose.eyeGlow > 0.4 ? "#FFF8DC" : ink}"/>
      <!-- Upper eyelid shadow band across sclera & iris -->
      <path d="M ${innerX - 4} ${cy - effRy * 1.1} L ${outerX + 4} ${cy - effRy * 1.1} L ${outerX + 4} ${cy - effRy * 0.35} Q ${cx} ${cy - effRy * 0.55} ${innerX - 4} ${cy - effRy * 0.35} Z" fill="#2A223D" opacity="0.22"/>
      <!-- Lower luminous iris reflection -->
      <path d="M ${ix - irisRx * 0.55} ${iy + irisRy * 0.32} Q ${ix} ${iy + irisRy * 0.78} ${ix + irisRx * 0.55} ${iy + irisRy * 0.32}" fill="none" stroke="${spec.palette.eyeAccent}" stroke-width="2.4" stroke-linecap="round" opacity="0.9"/>
      <!-- Crisp manhwa catchlights -->
      <ellipse cx="${ix - irisRx * 0.36}" cy="${iy - irisRy * 0.22}" rx="${irisRx * 0.28}" ry="${irisRx * 0.22}" fill="#FFFFFF" opacity="0.94"/>
      <circle cx="${ix + irisRx * 0.32}" cy="${iy + irisRy * 0.32}" r="${irisRx * 0.12}" fill="#FFFFFF" opacity="0.86"/>
    </g>
  `;

  const lashThick = isSharp ? 4.2 : 3.8;
  const lid = `
    <path d="M ${innerX + side * 2} ${topArch - 4.5} Q ${cx} ${topArch - 8} ${outerX - side * 2} ${topArch - 3.5}" fill="none" stroke="${spec.palette.skinShadow}" stroke-width="1.2" opacity="0.72" stroke-linecap="round"/>
    <path d="M ${innerX} ${cy + 1} C ${innerX + side * rx * 0.4} ${topArch - 2}, ${outerX - side * rx * 0.25} ${topArch}, ${wingX} ${cy - 3}" fill="none" stroke="${ink}" stroke-width="${lashThick}" stroke-linecap="round"/>
    <path d="M ${innerX + side * rx * 0.25} ${botArch - 0.5} Q ${cx} ${botArch + 1.2} ${outerX - side * rx * 0.2} ${botArch - 1}" fill="none" stroke="${ink}" stroke-width="1.3" opacity="0.62" stroke-linecap="round"/>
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
  const lip = spec.isInfant ? "#D48486" : "#A8565E";
  const open = pose.mouthOpen;

  if (open > 0.18 || ex.mouthKind === "shock" || ex.mouthKind === "fear") {
    const w = (ex.mouthKind === "shock" ? 8.5 : 10) * scale;
    const h = (ex.mouthKind === "shock" ? 10 : 5.5 + open * 7.5) * scale;
    return `
      <ellipse cx="${mx}" cy="${my + 2}" rx="${w}" ry="${h}" fill="#521D29" stroke="${ink}" stroke-width="2.0"/>
      <path d="M ${mx - w * 0.72} ${my + 2 - h * 0.55} Q ${mx} ${my + 2 - h * 0.35} ${mx + w * 0.72} ${my + 2 - h * 0.55}" fill="#FFFDF9"/>
      <ellipse cx="${mx}" cy="${my + 2 + h * 0.42}" rx="${w * 0.55}" ry="${h * 0.35}" fill="#D66873" opacity="0.85"/>
    `;
  }

  switch (ex.mouthKind) {
    case "smile":
      return `
        <path d="M ${mx - 11 * scale} ${my} Q ${mx} ${my + 6.5 * scale} ${mx + 11 * scale} ${my}" fill="none" stroke="${ink}" stroke-width="2.1" stroke-linecap="round"/>
        <path d="M ${mx - 5 * scale} ${my + 4 * scale} Q ${mx} ${my + 5.5 * scale} ${mx + 5 * scale} ${my + 4 * scale}" fill="none" stroke="${lip}" stroke-width="1.4" opacity="0.7" stroke-linecap="round"/>
      `;
    case "sad":
    case "grief":
      return `
        <path d="M ${mx - 9 * scale} ${my + 4 * scale} Q ${mx} ${my - 3 * scale} ${mx + 9 * scale} ${my + 4 * scale}" fill="none" stroke="${ink}" stroke-width="2.0" stroke-linecap="round"/>
        <path d="M ${mx - 4.5 * scale} ${my + 5.5 * scale} Q ${mx} ${my + 6.5 * scale} ${mx + 4.5 * scale} ${my + 5.5 * scale}" fill="none" stroke="${spec.palette.skinShadow}" stroke-width="1.3" opacity="0.7"/>
      `;
    case "anger":
      return `
        <path d="M ${mx - 11 * scale} ${my + 2} Q ${mx} ${my - 4 * scale} ${mx + 11 * scale} ${my + 2} Q ${mx} ${my + 6 * scale} ${mx - 11 * scale} ${my + 2} Z" fill="#FFFDF9" stroke="${ink}" stroke-width="1.9"/>
        <line x1="${mx - 9 * scale}" y1="${my + 1.5}" x2="${mx + 9 * scale}" y2="${my + 1.5}" stroke="${ink}" stroke-width="1.1" opacity="0.6"/>
      `;
    case "sinister":
      return `
        <path d="M ${mx - 12 * scale} ${my + 2} Q ${mx + 2} ${my + 7.5 * scale} ${mx + 14 * scale} ${my - 4 * scale}" fill="none" stroke="${ink}" stroke-width="2.2" stroke-linecap="round"/>
        <path d="M ${mx - 4 * scale} ${my + 5.5 * scale} Q ${mx + 3} ${my + 7.5 * scale} ${mx + 8.5 * scale} ${my + 3 * scale}" fill="none" stroke="${lip}" stroke-width="1.4" opacity="0.75" stroke-linecap="round"/>
      `;
    case "smirk":
      return `<path d="M ${mx - 8.5 * scale} ${my + 1} Q ${mx + 3} ${my + 3 * scale} ${mx + 11 * scale} ${my - 2 * scale}" fill="none" stroke="${ink}" stroke-width="2.0" stroke-linecap="round"/>`;
    case "exhausted":
      return `<path d="M ${mx - 8 * scale} ${my + 2} Q ${mx - 2} ${my - 1} ${mx + 8 * scale} ${my + 3}" fill="none" stroke="${ink}" stroke-width="1.8" stroke-linecap="round"/>`;
    case "firm":
      return `<path d="M ${mx - 9 * scale} ${my + 1} L ${mx + 9 * scale} ${my + 1}" fill="none" stroke="${ink}" stroke-width="2.2" stroke-linecap="round"/>`;
    default:
      return `
        <path d="M ${mx - 8 * scale} ${my + 1} Q ${mx} ${my + 2.8} ${mx + 8 * scale} ${my + 1}" fill="none" stroke="${ink}" stroke-width="1.9" stroke-linecap="round"/>
        <path d="M ${mx - 3.5 * scale} ${my + 4.2} Q ${mx} ${my + 5.2} ${mx + 3.5 * scale} ${my + 4.2}" fill="none" stroke="${lip}" stroke-width="1.3" opacity="0.58" stroke-linecap="round"/>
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

  const rw = spec.isInfant ? 68 : spec.buildType === "heroic_broad" || spec.buildType === "armored_heavy" ? 48 : 44;
  const rh = spec.isInfant ? 66 : 60;
  const faceShiftX = v === "front" ? 0 : v === "three_quarter" ? 9 : v === "side" ? 18 : 0;

  let headContour = "";
  let earSvg = "";

  if (v === "rear") {
    // Full skull contour covered by hair in rear view
    headContour = `<ellipse cx="${cx}" cy="${cy - 4}" rx="${rw * 0.96}" ry="${rh * 0.94}" fill="url(#${prefix}_skin)" stroke="${ink}" stroke-width="2.8"/>`;
  } else if (spec.isInfant) {
    // Soft rounded chubby infant cheeks & gentle jaw
    if (v === "side") {
      headContour = `M ${cx - rw * 0.82} ${cy - rh * 0.2} C ${cx - rw * 0.85} ${cy - rh * 1.05}, ${cx + rw * 0.82} ${cy - rh * 1.05}, ${cx + rw * 0.88} ${cy - 10}
                     L ${cx + rw * 0.96} ${cy + 6} L ${cx + rw * 0.88} ${cy + 16}
                     C ${cx + rw * 0.88} ${cy + rh * 0.82}, ${cx + rw * 0.25} ${cy + rh * 0.96}, ${cx - rw * 0.25} ${cy + rh * 0.86}
                     C ${cx - rw * 0.78} ${cy + rh * 0.65}, ${cx - rw * 0.82} ${cy + 18}, ${cx - rw * 0.82} ${cy - rh * 0.2} Z`;
      earSvg = `<path d="M ${cx - rw * 0.36} ${cy + 4} C ${cx - rw * 0.62} ${cy - 8}, ${cx - rw * 0.64} ${cy + 24}, ${cx - rw * 0.32} ${cy + 24}" fill="url(#${prefix}_skin)" stroke="${ink}" stroke-width="2.4"/>`;
    } else {
      const sh = v === "three_quarter" ? 7 : 0;
      headContour = `M ${cx - rw} ${cy - rh * 0.14}
                     C ${cx - rw * 1.04} ${cy - rh * 1.04}, ${cx + rw * 1.04} ${cy - rh * 1.04}, ${cx + rw} ${cy - rh * 0.14}
                     C ${cx + rw * 1.06} ${cy + rh * 0.56}, ${cx + rw * 0.62} ${cy + rh * 0.95}, ${cx + sh} ${cy + rh * 0.96}
                     C ${cx - rw * 0.62} ${cy + rh * 0.95}, ${cx - rw * 1.06} ${cy + rh * 0.56}, ${cx - rw} ${cy - rh * 0.14} Z`;
      earSvg =
        v === "front"
          ? `<path d="M ${cx - rw * 0.98} ${cy + 2} C ${cx - rw * 1.18} ${cy - 8}, ${cx - rw * 1.16} ${cy + 24}, ${cx - rw * 0.92} ${cy + 24}" fill="url(#${prefix}_skin)" stroke="${ink}" stroke-width="2.2"/>
             <path d="M ${cx + rw * 0.98} ${cy + 2} C ${cx + rw * 1.18} ${cy - 8}, ${cx + rw * 1.16} ${cy + 24}, ${cx + rw * 0.92} ${cy + 24}" fill="url(#${prefix}_skin)" stroke="${ink}" stroke-width="2.2"/>`
          : `<path d="M ${cx - rw * 0.94} ${cy + 2} C ${cx - rw * 1.16} ${cy - 8}, ${cx - rw * 1.14} ${cy + 24}, ${cx - rw * 0.88} ${cy + 24}" fill="url(#${prefix}_skin)" stroke="${ink}" stroke-width="2.2"/>`;
    }
  } else if (v === "side") {
    headContour = `M ${cx - rw * 0.78} ${cy - rh * 0.35} C ${cx - rw * 0.8} ${cy - rh * 1.02}, ${cx + rw * 0.78} ${cy - rh * 1.04}, ${cx + rw * 0.85} ${cy - rh * 0.25} L ${cx + rw * 0.92} ${cy - 4} L ${cx + rw * 1.06} ${cy + 10} L ${cx + rw * 0.86} ${cy + 16} L ${cx + rw * 0.82} ${cy + 34} C ${cx + rw * 0.65} ${cy + rh * 0.92}, ${cx + rw * 0.1} ${cy + rh * 0.98}, ${cx - rw * 0.35} ${cy + rh * 0.78} C ${cx - rw * 0.72} ${cy + rh * 0.55}, ${cx - rw * 0.78} ${cy + rh * 0.1}, ${cx - rw * 0.78} ${cy - rh * 0.35} Z`;
    earSvg = `<path d="M ${cx - rw * 0.36} ${cy + 2} C ${cx - rw * 0.62} ${cy - 8}, ${cx - rw * 0.64} ${cy + 22}, ${cx - rw * 0.34} ${cy + 24}" fill="url(#${prefix}_skin)" stroke="${ink}" stroke-width="2.4"/>`;
  } else if (v === "three_quarter") {
    headContour = `M ${cx - rw * 0.95} ${cy - rh * 0.22} C ${cx - rw * 0.98} ${cy - rh * 1.05}, ${cx + rw * 1.02} ${cy - rh * 1.05}, ${cx + rw * 0.95} ${cy - rh * 0.20} C ${cx + rw * 0.92} ${cy + rh * 0.42}, ${cx + rw * 0.56} ${cy + rh * 0.80}, ${cx + 8} ${cy + rh * 0.98} C ${cx - rw * 0.35} ${cy + rh * 0.82}, ${cx - rw * 0.86} ${cy + rh * 0.48}, ${cx - rw * 0.95} ${cy - rh * 0.22} Z`;
    earSvg = `<path d="M ${cx - rw * 0.94} ${cy} C ${cx - rw * 1.14} ${cy - 10}, ${cx - rw * 1.12} ${cy + 22}, ${cx - rw * 0.90} ${cy + 22}" fill="url(#${prefix}_skin)" stroke="${ink}" stroke-width="2.3"/>`;
  } else {
    headContour = `M ${cx - rw} ${cy - rh * 0.22} C ${cx - rw * 1.02} ${cy - rh * 1.05}, ${cx + rw * 1.02} ${cy - rh * 1.05}, ${cx + rw} ${cy - rh * 0.22} C ${cx + rw * 0.94} ${cy + rh * 0.44}, ${cx + rw * 0.52} ${cy + rh * 0.82}, ${cx} ${cy + rh * 0.98} C ${cx - rw * 0.52} ${cy + rh * 0.82}, ${cx - rw * 0.94} ${cy + rh * 0.44}, ${cx - rw} ${cy - rh * 0.22} Z`;
    earSvg = `
      <path d="M ${cx - rw * 0.98} ${cy} C ${cx - rw * 1.16} ${cy - 8}, ${cx - rw * 1.15} ${cy + 20}, ${cx - rw * 0.93} ${cy + 20}" fill="url(#${prefix}_skin)" stroke="${ink}" stroke-width="2.2"/>
      <path d="M ${cx + rw * 0.98} ${cy} C ${cx + rw * 1.16} ${cy - 8}, ${cx + rw * 1.15} ${cy + 20}, ${cx + rw * 0.93} ${cy + 20}" fill="url(#${prefix}_skin)" stroke="${ink}" stroke-width="2.2"/>
    `;
  }

  const stressOverlay =
    ex.shadowStress > 0.05 && v !== "rear"
      ? `<path d="${headContour}" fill="url(#${prefix}_stress)" opacity="${ex.shadowStress.toFixed(2)}"/>`
      : "";

  const noseSvg =
    v === "rear" || v === "side"
      ? ""
      : v === "three_quarter"
      ? `<path d="M ${cx + faceShiftX + 2} ${cy + 1} L ${cx + faceShiftX + 5.5} ${cy + 14} L ${cx + faceShiftX + 1.5} ${cy + 16.5}" fill="none" stroke="${ink}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" opacity="0.72"/>`
      : `<path d="M ${cx} ${cy + 4} L ${cx + 1.8} ${cy + 14} L ${cx - 1.5} ${cy + 15.5}" fill="none" stroke="${p.skinShadow}" stroke-width="1.9" stroke-linecap="round"/>`;

  const blushSvg =
    (ex.blushAlpha > 0 || spec.isInfant) && v !== "rear"
      ? `<ellipse cx="${cx + faceShiftX - rw * 0.48}" cy="${cy + 19}" rx="11" ry="5.5" fill="#E88B84" opacity="${Math.max(ex.blushAlpha, spec.isInfant ? 0.24 : 0).toFixed(2)}"/>
         <ellipse cx="${cx + faceShiftX + rw * 0.45}" cy="${cy + 19}" rx="11" ry="5.5" fill="#E88B84" opacity="${Math.max(ex.blushAlpha, spec.isInfant ? 0.24 : 0).toFixed(2)}"/>`
      : "";

  let eyesSvg = "";
  let pupilsSvg = "";
  let eyelidsSvg = "";
  let eyebrowsSvg = "";
  let mouthSvg = "";
  const tearAlpha = Math.max(pose.tearsIntensity, pose.expression === "grief" ? 0.78 : pose.expression === "sadness" ? 0.35 : 0);

  if (v !== "rear") {
    const eyeY = cy + (spec.isInfant ? 4 : -1);
    const eyeRx = spec.isInfant ? 14.5 : v === "side" ? 10.5 : 12.5;
    const eyeRy = spec.isInfant ? 12.5 : 9.0;
    const eyeSpread = v === "front" ? rw * 0.44 : v === "three_quarter" ? rw * 0.40 : 0;

    if (v === "side") {
      const exX = cx + rw * 0.42;
      const r = renderEye(exX, eyeY, eyeRx, eyeRy, 1, spec, pose, ex, prefix);
      eyesSvg = r.eye;
      pupilsSvg = r.pupil;
      eyelidsSvg = r.lid;
      const by = eyeY - eyeRy - 9 + ex.browR[0];
      eyebrowsSvg = `<path d="M ${exX - 10} ${by} Q ${exX} ${by - 4} ${exX + 12} ${by}" fill="none" stroke="${p.hairShadow}" stroke-width="2.8" stroke-linecap="round"/>`;
      mouthSvg = renderMouth(cx + rw * 0.65, cy + rh * 0.44, 0.75, spec, pose, ex);
    } else {
      const lx = cx + faceShiftX - eyeSpread * (v === "three_quarter" ? 1.05 : 1);
      const rxX = cx + faceShiftX + eyeSpread * (v === "three_quarter" ? 0.85 : 1);
      const rightScale = v === "three_quarter" ? 0.86 : 1.0;

      const L = renderEye(lx, eyeY, eyeRx, eyeRy, -1, spec, pose, ex, `${prefix}L`);
      const R = renderEye(rxX, eyeY, eyeRx * rightScale, eyeRy, 1, spec, pose, ex, `${prefix}R`);
      eyesSvg = L.eye + R.eye;
      pupilsSvg = L.pupil + R.pupil;
      eyelidsSvg = L.lid + R.lid;

      const bLy = eyeY - eyeRy - 9 + ex.browL[0];
      const bRy = eyeY - eyeRy - 9 + ex.browR[0];
      const bW = 13.5;
      eyebrowsSvg = `
        <path d="M ${lx - bW} ${bLy - ex.browL[1] * 0.25} Q ${lx} ${bLy - ex.browL[2]} ${lx + bW} ${bLy + ex.browL[1] * 0.25}" fill="none" stroke="${p.hairShadow}" stroke-width="2.8" stroke-linecap="round"/>
        <path d="M ${rxX - bW * rightScale} ${bRy + ex.browR[1] * 0.25} Q ${rxX} ${bRy - ex.browR[2]} ${rxX + bW * rightScale} ${bRy - ex.browR[1] * 0.25}" fill="none" stroke="${p.hairShadow}" stroke-width="2.8" stroke-linecap="round"/>
      `;

      mouthSvg = renderMouth(cx + faceShiftX * 1.1, cy + rh * (spec.isInfant ? 0.45 : 0.48), spec.isInfant ? 0.76 : 1.0, spec, pose, ex);

      if (tearAlpha > 0.05) {
        eyelidsSvg += `
          <path d="M ${lx - 4} ${eyeY + eyeRy * 0.7} Q ${lx - 7} ${eyeY + 24} ${lx - 4} ${eyeY + 38}" fill="none" stroke="#DCEEFF" stroke-width="3.0" stroke-linecap="round" opacity="${tearAlpha.toFixed(2)}"/>
          <path d="M ${rxX + 3} ${eyeY + eyeRy * 0.7} Q ${rxX + 6} ${eyeY + 22} ${rxX + 3} ${eyeY + 34}" fill="none" stroke="#DCEEFF" stroke-width="2.6" stroke-linecap="round" opacity="${tearAlpha.toFixed(2)}"/>
        `;
      }
    }
  }

  const beardSvg =
    spec.id === "king" && v !== "rear"
      ? `<path d="M ${cx + faceShiftX - 23} ${cy + 28} Q ${cx + faceShiftX} ${cy + 66} ${cx + faceShiftX + 23} ${cy + 28} Q ${cx + faceShiftX} ${cy + 54} ${cx + faceShiftX - 23} ${cy + 28} Z" fill="url(#${prefix}_hair)" stroke="${ink}" stroke-width="2.1"/>`
      : "";

  const poisonTint =
    spec.id === "queen" && (pose.expression === "exhaustion" || pose.expression === "grief") && v !== "rear"
      ? `<ellipse cx="${cx + faceShiftX}" cy="${cy + 14}" rx="34" ry="26" fill="#5A3E6E" opacity="0.16"/>`
      : "";

  const head = `
    <g id="layer_head">
      ${earSvg}
      <path d="${headContour}" fill="url(#${prefix}_skin)" stroke="${ink}" stroke-width="3.0" stroke-linejoin="round"/>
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
        ? `<ellipse cx="${cx}" cy="${cy - 4}" rx="${rw * 1.02}" ry="${rh * 0.98}" fill="url(#${prefix}_hair)" stroke="${ink}" stroke-width="2.8"/>`
        : `<ellipse cx="${cx}" cy="${cy - 8}" rx="${rw * 1.02}" ry="${rh * 0.95}" fill="url(#${prefix}_hair)" stroke="${ink}" stroke-width="2.6"/>`;
    frontHair =
      v === "rear"
        ? ""
        : `
      <path d="M ${cx - rw * 0.88} ${cy - 8}
               C ${cx - rw * 0.88} ${cy - rh * 1.08}, ${cx + rw * 0.88} ${cy - rh * 1.08}, ${cx + rw * 0.88} ${cy - 8}
               Q ${cx + rw * 0.52} ${cy - rh * 0.34} ${cx + 22} ${cy - rh * 0.16}
               Q ${cx + 12} ${cy - rh * 0.44} ${cx - 2} ${cy - rh * 0.18}
               Q ${cx - 18} ${cy - rh * 0.45} ${cx - 34} ${cy - rh * 0.18}
               Q ${cx - rw * 0.68} ${cy - rh * 0.36} ${cx - rw * 0.88} ${cy - 8} Z"
            fill="url(#${prefix}_hair)" stroke="${ink}" stroke-width="2.4" stroke-linejoin="round"/>
      <path d="M ${cx - 6} ${cy - rh * 0.95} Q ${cx + 10} ${cy - rh * 1.18} ${cx + 20} ${cy - rh * 0.90}" fill="none" stroke="${ink}" stroke-width="2.4" stroke-linecap="round"/>
    `;
  } else if (spec.id === "queen") {
    const sway = pose.hairSwayDeg * 1.8;
    backHair = `
      <path d="M ${cx - rw * 1.15} ${cy - rh * 0.50} C ${cx - rw * 1.38} ${cy + 90}, ${cx - rw * 1.48 + sway} ${cy + 290}, ${cx - rw * 1.12 + sway} ${cy + 468}
               Q ${cx + sway} ${cy + 505} ${cx + rw * 1.12 + sway} ${cy + 468}
               C ${cx + rw * 1.48 + sway} ${cy + 290}, ${cx + rw * 1.38} ${cy + 90}, ${cx + rw * 1.15} ${cy - rh * 0.50}
               C ${cx + rw * 0.8} ${cy - rh * 1.12}, ${cx - rw * 0.8} ${cy - rh * 1.12}, ${cx - rw * 1.15} ${cy - rh * 0.50} Z"
            fill="url(#${prefix}_hair)" stroke="${ink}" stroke-width="3.0"/>
      <path d="M ${cx - 24} ${cy + 80} Q ${cx - 32 + sway * 0.6} ${cy + 260} ${cx - 18 + sway} ${cy + 440}" fill="none" stroke="${p.hairShadow}" stroke-width="1.6" opacity="0.5"/>
      <path d="M ${cx + 26} ${cy + 80} Q ${cx + 34 + sway * 0.6} ${cy + 260} ${cx + 22 + sway} ${cy + 440}" fill="none" stroke="${p.hairShadow}" stroke-width="1.6" opacity="0.5"/>
    `;
    frontHair =
      v === "rear"
        ? `<path d="M ${cx - rw * 1.06} ${cy - 8} C ${cx - rw * 1.08} ${cy - rh * 1.08}, ${cx + rw * 1.08} ${cy - rh * 1.08}, ${cx + rw * 1.06} ${cy - 8} L ${cx + rw * 1.12} ${cy + 140} L ${cx - rw * 1.12} ${cy + 140} Z" fill="url(#${prefix}_hair)" stroke="${ink}" stroke-width="2.6"/>`
        : `
      <path d="M ${cx - rw * 1.04} ${cy - 6} C ${cx - rw * 1.10} ${cy - rh * 1.06}, ${cx + rw * 1.10} ${cy - rh * 1.06}, ${cx + rw * 1.04} ${cy - 6}
               C ${cx + rw * 0.84} ${cy - rh * 0.52}, ${cx + 24} ${cy - rh * 0.48}, ${cx + 4} ${cy - rh * 0.66}
               C ${cx - 16} ${cy - rh * 0.48}, ${cx - rw * 0.84} ${cy - rh * 0.50}, ${cx - rw * 1.04} ${cy - 6} Z"
            fill="url(#${prefix}_hair)" stroke="${ink}" stroke-width="2.6"/>
      <path d="M ${cx - rw * 1.02} ${cy - 18} C ${cx - rw * 1.12} ${cy + 45}, ${cx - rw * 0.88} ${cy + 115}, ${cx - rw * 0.68} ${cy + 148} C ${cx - rw * 0.75} ${cy + 95}, ${cx - rw * 0.82} ${cy + 30}, ${cx - rw * 0.85} ${cy - 18} Z"
            fill="url(#${prefix}_hair)" stroke="${ink}" stroke-width="2.3"/>
      <path d="M ${cx + rw * 1.02} ${cy - 18} C ${cx + rw * 1.12} ${cy + 45}, ${cx + rw * 0.88} ${cy + 115}, ${cx + rw * 0.68} ${cy + 148} C ${cx + rw * 0.75} ${cy + 95}, ${cx + rw * 0.82} ${cy + 30}, ${cx + rw * 0.85} ${cy - 18} Z"
            fill="url(#${prefix}_hair)" stroke="${ink}" stroke-width="2.3"/>
      <path d="M ${cx - 28} ${cy - rh * 0.78} Q ${cx} ${cy - rh * 0.88} ${cx + 28} ${cy - rh * 0.76}" fill="none" stroke="${p.hairHighlight}" stroke-width="4.2" stroke-linecap="round" opacity="0.68"/>
    `;
  } else if (spec.id === "royal_maid") {
    backHair =
      v === "rear"
        ? `
      <path d="M ${cx - rw * 1.02} ${cy - 10} C ${cx - rw * 1.05} ${cy - rh * 1.04}, ${cx + rw * 1.05} ${cy - rh * 1.04}, ${cx + rw * 1.02} ${cy - 10} C ${cx + rw * 0.94} ${cy + 72}, ${cx - rw * 0.94} ${cy + 72}, ${cx - rw * 1.02} ${cy - 10} Z" fill="url(#${prefix}_hair)" stroke="${ink}" stroke-width="2.8"/>
      <circle cx="${cx}" cy="${cy + 10}" r="26" fill="url(#${prefix}_hair)" stroke="${ink}" stroke-width="2.8"/>
    `
        : `
      <circle cx="${cx + (v === "side" ? -38 : 0)}" cy="${cy - 12}" r="24" fill="url(#${prefix}_hair)" stroke="${ink}" stroke-width="2.8"/>
      <path d="M ${cx - rw * 1.02} ${cy - 10} C ${cx - rw * 1.05} ${cy - rh * 1.04}, ${cx + rw * 1.05} ${cy - rh * 1.04}, ${cx + rw * 1.02} ${cy - 10} C ${cx + rw * 0.9} ${cy + 45}, ${cx - rw * 0.9} ${cy + 45}, ${cx - rw * 1.02} ${cy - 10} Z" fill="url(#${prefix}_hair)" stroke="${ink}" stroke-width="2.6"/>
    `;
    frontHair =
      v === "rear"
        ? ""
        : `
      <path d="M ${cx - rw * 1.02} ${cy - 8} C ${cx - rw * 1.04} ${cy - rh * 1.04}, ${cx + rw * 1.04} ${cy - rh * 1.04}, ${cx + rw * 1.02} ${cy - 8}
               Q ${cx + 28} ${cy - rh * 0.45} ${cx + 6} ${cy - rh * 0.25}
               Q ${cx - 12} ${cy - rh * 0.48} ${cx - rw * 0.65} ${cy - rh * 0.30} Z"
            fill="url(#${prefix}_hair)" stroke="${ink}" stroke-width="2.6"/>
      <path d="M ${cx - rw * 0.96} ${cy - 10} Q ${cx - rw * 1.05} ${cy + 45} ${cx - rw * 0.78} ${cy + 85} Q ${cx - rw * 0.85} ${cy + 30} ${cx - rw * 0.84} ${cy - 12} Z" fill="url(#${prefix}_hair)" stroke="${ink}" stroke-width="2.1"/>
      <path d="M ${cx + rw * 0.96} ${cy - 10} Q ${cx + rw * 1.05} ${cy + 45} ${cx + rw * 0.78} ${cy + 85} Q ${cx + rw * 0.85} ${cy + 30} ${cx + rw * 0.84} ${cy - 12} Z" fill="url(#${prefix}_hair)" stroke="${ink}" stroke-width="2.1"/>
    `;
  } else if (spec.id === "king") {
    backHair = `
      <path d="M ${cx - rw * 1.25} ${cy - 20} C ${cx - rw * 1.38} ${cy + 55}, ${cx - rw * 1.15} ${cy + 130}, ${cx - rw * 0.85} ${cy + 150}
               L ${cx + rw * 0.85} ${cy + 150} C ${cx + rw * 1.15} ${cy + 130}, ${cx + rw * 1.38} ${cy + 55}, ${cx + rw * 1.25} ${cy - 20}
               C ${cx + rw} ${cy - rh * 1.12}, ${cx - rw} ${cy - rh * 1.12}, ${cx - rw * 1.25} ${cy - 20} Z"
            fill="url(#${prefix}_hair)" stroke="${ink}" stroke-width="3.0"/>
    `;
    frontHair =
      v === "rear"
        ? ""
        : `
      <path d="M ${cx - rw * 1.08} ${cy - 14} C ${cx - rw * 1.02} ${cy - rh * 1.12}, ${cx + rw * 1.02} ${cy - rh * 1.12}, ${cx + rw * 1.08} ${cy - 14}
               L ${cx + rw * 0.78} ${cy - rh * 0.45} L ${cx + 18} ${cy - rh * 0.58} L ${cx - 4} ${cy - rh * 0.34} L ${cx - 22} ${cy - rh * 0.58} Z"
            fill="url(#${prefix}_hair)" stroke="${ink}" stroke-width="2.6"/>
    `;
  } else {
    backHair = `
      <path d="M ${cx - rw * 1.06} ${cy - 8} C ${cx - rw * 1.08} ${cy - rh * 1.08}, ${cx + rw * 1.08} ${cy - rh * 1.08}, ${cx + rw * 1.06} ${cy - 8}
               L ${cx + rw * 0.92} ${cy + 68} L ${cx} ${cy + 78} L ${cx - rw * 0.92} ${cy + 68} Z"
            fill="url(#${prefix}_hair)" stroke="${ink}" stroke-width="2.8"/>
    `;
    frontHair =
      v === "rear"
        ? ""
        : `
      <path d="M ${cx - rw * 1.05} ${cy - 12} C ${cx - rw * 1.05} ${cy - rh * 1.10}, ${cx + rw * 1.05} ${cy - rh * 1.10}, ${cx + rw * 1.05} ${cy - 12}
               L ${cx + rw * 0.72} ${cy - rh * 0.42} L ${cx + 14} ${cy - rh * 0.16} L ${cx + 4} ${cy - rh * 0.44} L ${cx - 24} ${cy - rh * 0.24} L ${cx - rw * 0.72} ${cy - rh * 0.45} Z"
            fill="url(#${prefix}_hair)" stroke="${ink}" stroke-width="2.6" stroke-linejoin="round"/>
      ${spec.id === "royal_commander" ? `<path d="M ${cx + 8} ${cy - rh * 0.65} Q ${cx + 18} ${cy - 16} ${cx + 6} ${cy + 8}" fill="none" stroke="#9AA8CC" stroke-width="3.0" stroke-linecap="round"/>` : ""}
    `;
  }

  let headAccessories = "";
  if (spec.id === "queen") {
    headAccessories = `
      <g id="layer_crown">
        <path d="M ${cx - 34} ${cy - rh * 0.76} L ${cx - 22} ${cy - rh * 1.14} L ${cx - 8} ${cy - rh * 0.88} L ${cx} ${cy - rh * 1.28} L ${cx + 8} ${cy - rh * 0.88} L ${cx + 22} ${cy - rh * 1.14} L ${cx + 34} ${cy - rh * 0.76} Z"
              fill="url(#${prefix}_metal)" stroke="${ink}" stroke-width="2.5" stroke-linejoin="round"/>
        <circle cx="${cx}" cy="${cy - rh * 0.92}" r="5.2" fill="#922D39" stroke="${ink}" stroke-width="1.8"/>
      </g>
    `;
  } else if (spec.id === "king") {
    headAccessories = `
      <g id="layer_crown">
        <path d="M ${cx - 42} ${cy - rh * 0.80} L ${cx - 36} ${cy - rh * 1.30} L ${cx - 18} ${cy - rh * 1.00} L ${cx} ${cy - rh * 1.44} L ${cx + 18} ${cy - rh * 1.00} L ${cx + 36} ${cy - rh * 1.30} L ${cx + 42} ${cy - rh * 0.80} Z"
              fill="url(#${prefix}_metal)" stroke="${ink}" stroke-width="2.6" stroke-linejoin="round"/>
        <circle cx="${cx}" cy="${cy - rh * 1.02}" r="6.0" fill="#922D39" stroke="${ink}" stroke-width="1.8"/>
      </g>
    `;
  } else if (spec.id === "royal_guard") {
    headAccessories = `
      <g id="layer_helm">
        <path d="M ${cx - rw * 1.12} ${cy - 8} C ${cx - rw * 1.16} ${cy - rh * 1.22}, ${cx + rw * 1.16} ${cy - rh * 1.22}, ${cx + rw * 1.12} ${cy - 8}
                 L ${cx + rw * 0.72} ${cy - 20} L ${cx} ${cy - 4} L ${cx - rw * 0.72} ${cy - 20} Z"
              fill="url(#${prefix}_metal)" stroke="${ink}" stroke-width="2.8"/>
        <path d="M ${cx - 8} ${cy - rh * 1.16} Q ${cx} ${cy - rh * 1.50} ${cx + 10} ${cy - rh * 1.15}" fill="#922D39" stroke="${ink}" stroke-width="2.3"/>
      </g>
    `;
  } else if (spec.id === "enemy_soldier") {
    headAccessories = `
      <g id="layer_helm">
        <path d="M ${cx - rw * 1.14} ${cy + 6} C ${cx - rw * 1.18} ${cy - rh * 1.26}, ${cx + rw * 1.18} ${cy - rh * 1.26}, ${cx + rw * 1.14} ${cy + 6}
                 L ${cx + 14} ${cy - 14} L ${cx} ${cy + 14} L ${cx - 14} ${cy - 14} Z"
              fill="url(#${prefix}_metal)" stroke="${ink}" stroke-width="3.0"/>
        <polygon points="${cx - rw * 0.95},${cy - 42} ${cx - rw * 1.45},${cy - 92} ${cx - rw * 0.65},${cy - 56}" fill="#20212A" stroke="${ink}" stroke-width="2.5"/>
        <polygon points="${cx + rw * 0.95},${cy - 42} ${cx + rw * 1.45},${cy - 92} ${cx + rw * 0.65},${cy - 56}" fill="#20212A" stroke="${ink}" stroke-width="2.5"/>
      </g>
    `;
  } else if (spec.id === "royal_maid") {
    // Flush maid linen headdress band sitting snugly on hair crown (no floating gap!)
    headAccessories = `
      <path d="M ${cx - rw * 0.98} ${cy - rh * 0.42}
               C ${cx - rw * 0.76} ${cy - rh * 1.06}, ${cx + rw * 0.76} ${cy - rh * 1.06}, ${cx + rw * 0.98} ${cy - rh * 0.42}
               C ${cx + rw * 0.70} ${cy - rh * 0.80}, ${cx - rw * 0.70} ${cy - rh * 0.80}, ${cx - rw * 0.98} ${cy - rh * 0.42} Z"
            fill="#F1E5CB" stroke="${ink}" stroke-width="2.4" stroke-linejoin="round"/>
      <path d="M ${cx - rw * 0.65} ${cy - rh * 0.86} Q ${cx} ${cy - rh * 0.96} ${cx + rw * 0.65} ${cy - rh * 0.86}" fill="none" stroke="${ink}" stroke-width="1.2" opacity="0.55" stroke-dasharray="4 4"/>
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
