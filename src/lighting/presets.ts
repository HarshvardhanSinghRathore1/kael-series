/**
 * 8 Reusable Lighting & Atmosphere Presets for KAEL (Phase 0.5 Color-Balanced).
 * Fixes:
 *  - Removed heavy magenta/purple contamination in daylight, morning, and interior presets
 *  - Clean neutral white balance baseline with warm key + cool-slate fill separation
 *  - Preserved Royal Gold (#D8AE50), Warm Ivory (#F1E5CB), Royal Crimson (#922D39), Deep Burgundy (#481B29)
 *  - Supernatural violet (#30234D) strictly reserved for dark_supernatural magic moments
 */
import type { GradeParams } from "../shaders/gradeEffect";

export type LightingPresetId =
  | "royal_golden_morning"
  | "celebration_daylight"
  | "soft_royal_interior"
  | "dramatic_sunset"
  | "candlelit_bedroom"
  | "cold_moonlight"
  | "burning_kingdom"
  | "dark_supernatural";

export type RGB3 = [number, number, number];

export interface KaelLightingPreset {
  id: LightingPresetId;
  label: string;
  isNight: boolean;
  az: number;
  el: number;
  /** World two-tone shader parameters (linear RGB multipliers) */
  litCol: RGB3;
  shadeCol: RGB3;
  shadeLift: RGB3;
  lambert: number;
  sideK: number;
  term: number;
  bounce: RGB3;
  worldSat: number;
  /** Character 2.5D shader parameters */
  charTint: RGB3;
  charShadowTint: RGB3;
  charShadeFloor: number;
  charHeadGrad: number;
  charBodyGrad: number;
  charRimCol: RGB3;
  charRimStrength: number;
  charRimPower: number;
  /** Three.js light rig parameters */
  sunColor: string;
  sunIntensity: number;
  fillColor: string;
  fillIntensity: number;
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  rimLightColor: string;
  rimLightIntensity: number;
  /** Sky & fog */
  skyStops: string[];
  skyElevations: number[];
  fogColor: string;
  fogNear: number;
  fogFar: number;
  sunDiscColor: string;
  /** Post-processing */
  exposure: number;
  bloomThreshold: number;
  bloomIntensity: number;
  grade: GradeParams;
  gradeStrength: number;
  contactShadowOpacity: number;
  contactShadowTint: string;
}

export const LIGHTING_PRESETS: Record<LightingPresetId, KaelLightingPreset> = {
  royal_golden_morning: {
    id: "royal_golden_morning",
    label: "1. Royal Golden Morning",
    isNight: false,
    az: 54,
    el: 34,
    litCol: [1.38, 1.30, 1.12],
    shadeCol: [0.54, 0.54, 0.62],
    shadeLift: [0.02, 0.02, 0.03],
    lambert: 0.46,
    sideK: 0.88,
    term: 0.22,
    bounce: [0.05, 0.04, 0.02],
    worldSat: 1.0,
    charTint: [1.02, 0.97, 0.90],
    charShadowTint: [0.85, 0.84, 0.92],
    charShadeFloor: 0.84,
    charHeadGrad: 0.16,
    charBodyGrad: 0.22,
    charRimCol: [1.10, 0.92, 0.54],
    charRimStrength: 0.36,
    charRimPower: 2.8,
    sunColor: "#FFE2AE",
    sunIntensity: 3.1,
    fillColor: "#C5D7F2",
    fillIntensity: 0.9,
    hemiSky: "#E3ECFA",
    hemiGround: "#A68E72",
    hemiIntensity: 0.72,
    rimLightColor: "#FFE5AD",
    rimLightIntensity: 1.0,
    skyStops: ["#F5E3C3", "#D8E4F2", "#8FB2DE", "#5582C2", "#2C5494"],
    skyElevations: [0, 5, 13, 24, 48],
    fogColor: "#DCE4EF",
    fogNear: 36,
    fogFar: 320,
    sunDiscColor: "#FFEBC2",
    exposure: 1.0,
    bloomThreshold: 1.08,
    bloomIntensity: 0.32,
    grade: {
      ky: [0.0, 0.10, 0.26, 0.54, 0.79, 0.935, 1.0],
      sat: [0.96, 1.02, 1.0],
      tintS: [0.004, -0.002],
      tintM: [0.0, 0.0],
      tintH: [-0.005, 0.003],
      vig: [0.12, 0.48],
    },
    gradeStrength: 0.75,
    contactShadowOpacity: 0.24,
    contactShadowTint: "#2A2B36",
  },

  celebration_daylight: {
    id: "celebration_daylight",
    label: "2. Celebration Daylight",
    isNight: false,
    az: 64,
    el: 48,
    litCol: [1.38, 1.36, 1.30],
    shadeCol: [0.56, 0.58, 0.66],
    shadeLift: [0.02, 0.025, 0.035],
    lambert: 0.44,
    sideK: 0.90,
    term: 0.24,
    bounce: [0.04, 0.04, 0.03],
    worldSat: 1.02,
    charTint: [1.0, 0.99, 0.97],
    charShadowTint: [0.84, 0.86, 0.94],
    charShadeFloor: 0.86,
    charHeadGrad: 0.14,
    charBodyGrad: 0.20,
    charRimCol: [1.02, 0.98, 0.88],
    charRimStrength: 0.26,
    charRimPower: 2.9,
    sunColor: "#FFF7EA",
    sunIntensity: 3.0,
    fillColor: "#C2D7F5",
    fillIntensity: 0.95,
    hemiSky: "#D9E8FC",
    hemiGround: "#B09A80",
    hemiIntensity: 0.78,
    rimLightColor: "#FFF5DF",
    rimLightIntensity: 0.85,
    skyStops: ["#E8EFF7", "#C6DCF2", "#7FB0E3", "#4C83CB", "#285AA0"],
    skyElevations: [0, 4, 11, 22, 46],
    fogColor: "#D6E3F2",
    fogNear: 42,
    fogFar: 350,
    sunDiscColor: "#FFF8EA",
    exposure: 1.0,
    bloomThreshold: 1.12,
    bloomIntensity: 0.26,
    grade: {
      ky: [0.0, 0.10, 0.265, 0.55, 0.80, 0.94, 1.0],
      sat: [0.95, 1.02, 1.0],
      tintS: [0.005, -0.002],
      tintM: [0.0, 0.0],
      tintH: [0.0, 0.0],
      vig: [0.10, 0.52],
    },
    gradeStrength: 0.7,
    contactShadowOpacity: 0.22,
    contactShadowTint: "#282C38",
  },

  soft_royal_interior: {
    id: "soft_royal_interior",
    label: "3. Soft Royal Interior",
    isNight: false,
    az: -48,
    el: 34,
    litCol: [1.30, 1.25, 1.16],
    shadeCol: [0.50, 0.49, 0.55],
    shadeLift: [0.025, 0.022, 0.03],
    lambert: 0.48,
    sideK: 0.86,
    term: 0.28,
    bounce: [0.06, 0.05, 0.035],
    worldSat: 0.98,
    charTint: [1.0, 0.97, 0.93],
    charShadowTint: [0.84, 0.82, 0.88],
    charShadeFloor: 0.84,
    charHeadGrad: 0.16,
    charBodyGrad: 0.22,
    charRimCol: [1.04, 0.92, 0.72],
    charRimStrength: 0.30,
    charRimPower: 2.6,
    sunColor: "#FFEED6",
    sunIntensity: 2.5,
    fillColor: "#BAC8E4",
    fillIntensity: 1.05,
    hemiSky: "#E0E4EE",
    hemiGround: "#8E7360",
    hemiIntensity: 0.80,
    rimLightColor: "#FFE4B8",
    rimLightIntensity: 0.9,
    skyStops: ["#EDE5D8", "#C8D5E8", "#8BA6CF", "#5A7EB8", "#35558C"],
    skyElevations: [0, 6, 16, 30, 50],
    fogColor: "#D8D2C8",
    fogNear: 28,
    fogFar: 220,
    sunDiscColor: "#000000",
    exposure: 1.0,
    bloomThreshold: 1.08,
    bloomIntensity: 0.28,
    grade: {
      ky: [0.005, 0.10, 0.255, 0.53, 0.785, 0.93, 1.0],
      sat: [0.95, 1.0, 1.0],
      tintS: [0.004, -0.001],
      tintM: [0.0, 0.0],
      tintH: [-0.003, 0.002],
      vig: [0.16, 0.46],
    },
    gradeStrength: 0.75,
    contactShadowOpacity: 0.24,
    contactShadowTint: "#28252E",
  },

  dramatic_sunset: {
    id: "dramatic_sunset",
    label: "4. Dramatic Sunset",
    isNight: false,
    az: 22,
    el: 14,
    litCol: [1.44, 0.98, 0.64],
    shadeCol: [0.36, 0.34, 0.48],
    shadeLift: [0.025, 0.02, 0.04],
    lambert: 0.44,
    sideK: 0.84,
    term: 0.16,
    bounce: [0.07, 0.04, 0.02],
    worldSat: 1.02,
    charTint: [1.04, 0.89, 0.76],
    charShadowTint: [0.74, 0.70, 0.88],
    charShadeFloor: 0.78,
    charHeadGrad: 0.22,
    charBodyGrad: 0.28,
    charRimCol: [1.35, 0.78, 0.34],
    charRimStrength: 0.58,
    charRimPower: 2.4,
    sunColor: "#FFA863",
    sunIntensity: 3.8,
    fillColor: "#9AA5D0",
    fillIntensity: 0.85,
    hemiSky: "#D69B98",
    hemiGround: "#6E4A46",
    hemiIntensity: 0.65,
    rimLightColor: "#FF9642",
    rimLightIntensity: 1.5,
    skyStops: ["#FFBE7B", "#ED8F72", "#B56674", "#6B4C74", "#2E2E54"],
    skyElevations: [0, 5, 12, 24, 48],
    fogColor: "#D99278",
    fogNear: 30,
    fogFar: 280,
    sunDiscColor: "#FFC987",
    exposure: 1.0,
    bloomThreshold: 1.02,
    bloomIntensity: 0.40,
    grade: {
      ky: [0.005, 0.095, 0.245, 0.52, 0.79, 0.935, 1.0],
      sat: [0.95, 1.04, 1.06],
      tintS: [0.010, 0.0],
      tintM: [-0.004, 0.005],
      tintH: [-0.010, 0.007],
      vig: [0.20, 0.44],
    },
    gradeStrength: 0.82,
    contactShadowOpacity: 0.28,
    contactShadowTint: "#282438",
  },

  candlelit_bedroom: {
    id: "candlelit_bedroom",
    label: "5. Candlelit Bedroom",
    isNight: true,
    az: -38,
    el: 22,
    litCol: [1.32, 0.94, 0.58],
    shadeCol: [0.26, 0.22, 0.28],
    shadeLift: [0.025, 0.018, 0.025],
    lambert: 0.50,
    sideK: 0.82,
    term: 0.24,
    bounce: [0.08, 0.045, 0.02],
    worldSat: 0.98,
    charTint: [1.04, 0.88, 0.72],
    charShadowTint: [0.72, 0.64, 0.76],
    charShadeFloor: 0.76,
    charHeadGrad: 0.22,
    charBodyGrad: 0.28,
    charRimCol: [1.25, 0.84, 0.38],
    charRimStrength: 0.50,
    charRimPower: 2.3,
    sunColor: "#FFB96B",
    sunIntensity: 2.3,
    fillColor: "#6B7296",
    fillIntensity: 0.70,
    hemiSky: "#5A5678",
    hemiGround: "#4D3028",
    hemiIntensity: 0.62,
    rimLightColor: "#FFB459",
    rimLightIntensity: 1.25,
    skyStops: ["#3B2B33", "#2E2638", "#232136", "#191B2C", "#111320"],
    skyElevations: [0, 6, 16, 30, 50],
    fogColor: "#2C222B",
    fogNear: 20,
    fogFar: 130,
    sunDiscColor: "#000000",
    exposure: 1.04,
    bloomThreshold: 0.98,
    bloomIntensity: 0.44,
    grade: {
      ky: [0.010, 0.095, 0.24, 0.51, 0.77, 0.92, 1.0],
      sat: [0.94, 1.02, 1.04],
      tintS: [0.008, 0.002],
      tintM: [-0.006, 0.006],
      tintH: [-0.010, 0.006],
      vig: [0.24, 0.38],
    },
    gradeStrength: 0.80,
    contactShadowOpacity: 0.28,
    contactShadowTint: "#201822",
  },

  cold_moonlight: {
    id: "cold_moonlight",
    label: "6. Cold Moonlight",
    isNight: true,
    az: 36,
    el: 34,
    litCol: [0.78, 0.92, 1.24],
    shadeCol: [0.22, 0.27, 0.40],
    shadeLift: [0.02, 0.028, 0.048],
    lambert: 0.46,
    sideK: 0.82,
    term: 0.18,
    bounce: [0.015, 0.03, 0.06],
    worldSat: 0.90,
    charTint: [0.84, 0.91, 1.06],
    charShadowTint: [0.64, 0.70, 0.88],
    charShadeFloor: 0.78,
    charHeadGrad: 0.20,
    charBodyGrad: 0.26,
    charRimCol: [0.78, 0.96, 1.32],
    charRimStrength: 0.55,
    charRimPower: 2.5,
    sunColor: "#B8D2FF",
    sunIntensity: 2.4,
    fillColor: "#4E6294",
    fillIntensity: 0.72,
    hemiSky: "#4B649E",
    hemiGround: "#212840",
    hemiIntensity: 0.62,
    rimLightColor: "#BBD8FF",
    rimLightIntensity: 1.35,
    skyStops: ["#344B7A", "#273B66", "#1B2A4F", "#141F3A", "#0D1326"],
    skyElevations: [0, 5, 14, 28, 50],
    fogColor: "#25365C",
    fogNear: 24,
    fogFar: 240,
    sunDiscColor: "#DCE9FF",
    exposure: 1.04,
    bloomThreshold: 1.02,
    bloomIntensity: 0.36,
    grade: {
      ky: [0.010, 0.092, 0.23, 0.48, 0.75, 0.91, 1.0],
      sat: [0.88, 0.94, 1.0],
      tintS: [0.016, -0.004],
      tintM: [0.010, -0.004],
      tintH: [0.008, -0.004],
      vig: [0.22, 0.40],
    },
    gradeStrength: 0.82,
    contactShadowOpacity: 0.28,
    contactShadowTint: "#172139",
  },

  burning_kingdom: {
    id: "burning_kingdom",
    label: "7. Burning Kingdom",
    isNight: true,
    az: -24,
    el: 16,
    litCol: [1.54, 0.82, 0.42],
    shadeCol: [0.28, 0.20, 0.24],
    shadeLift: [0.03, 0.018, 0.02],
    lambert: 0.48,
    sideK: 0.80,
    term: 0.16,
    bounce: [0.12, 0.045, 0.015],
    worldSat: 1.06,
    charTint: [1.06, 0.82, 0.64],
    charShadowTint: [0.68, 0.56, 0.64],
    charShadeFloor: 0.74,
    charHeadGrad: 0.24,
    charBodyGrad: 0.30,
    charRimCol: [1.45, 0.62, 0.22],
    charRimStrength: 0.68,
    charRimPower: 2.2,
    sunColor: "#FF7B3E",
    sunIntensity: 3.4,
    fillColor: "#635472",
    fillIntensity: 0.65,
    hemiSky: "#694148",
    hemiGround: "#4A221A",
    hemiIntensity: 0.60,
    rimLightColor: "#FF6A2E",
    rimLightIntensity: 1.7,
    skyStops: ["#C85632", "#8A3634", "#542732", "#321D2B", "#1A141E"],
    skyElevations: [0, 5, 13, 25, 48],
    fogColor: "#6B3330",
    fogNear: 20,
    fogFar: 200,
    sunDiscColor: "#000000",
    exposure: 1.0,
    bloomThreshold: 0.96,
    bloomIntensity: 0.50,
    grade: {
      ky: [0.012, 0.095, 0.24, 0.50, 0.78, 0.93, 1.0],
      sat: [0.95, 1.06, 1.08],
      tintS: [0.008, 0.004],
      tintM: [-0.010, 0.012],
      tintH: [-0.014, 0.012],
      vig: [0.24, 0.38],
    },
    gradeStrength: 0.85,
    contactShadowOpacity: 0.30,
    contactShadowTint: "#201418",
  },

  dark_supernatural: {
    id: "dark_supernatural",
    label: "8. Dark Supernatural",
    isNight: true,
    az: 16,
    el: 22,
    litCol: [0.92, 0.80, 1.28],
    shadeCol: [0.16, 0.13, 0.30],
    shadeLift: [0.025, 0.02, 0.06],
    lambert: 0.45,
    sideK: 0.78,
    term: 0.16,
    bounce: [0.06, 0.035, 0.10],
    worldSat: 0.95,
    charTint: [0.90, 0.88, 1.04],
    charShadowTint: [0.56, 0.48, 0.82],
    charShadeFloor: 0.76,
    charHeadGrad: 0.22,
    charBodyGrad: 0.28,
    charRimCol: [1.30, 1.02, 0.46],
    charRimStrength: 0.72,
    charRimPower: 2.2,
    sunColor: "#9F84FF",
    sunIntensity: 2.5,
    fillColor: "#4C3B78",
    fillIntensity: 0.68,
    hemiSky: "#413073",
    hemiGround: "#1B1630",
    hemiIntensity: 0.58,
    rimLightColor: "#E8BF54",
    rimLightIntensity: 1.75,
    skyStops: ["#3B275E", "#2A1E4D", "#1E163D", "#14102C", "#0B0A1B"],
    skyElevations: [0, 6, 15, 28, 50],
    fogColor: "#24193E",
    fogNear: 18,
    fogFar: 170,
    sunDiscColor: "#000000",
    exposure: 1.03,
    bloomThreshold: 0.95,
    bloomIntensity: 0.55,
    grade: {
      ky: [0.014, 0.095, 0.23, 0.48, 0.76, 0.92, 1.0],
      sat: [0.94, 1.04, 1.08],
      tintS: [0.022, 0.004],
      tintM: [0.012, 0.003],
      tintH: [-0.005, 0.006],
      vig: [0.28, 0.34],
    },
    gradeStrength: 0.88,
    contactShadowOpacity: 0.30,
    contactShadowTint: "#161028",
  },
};

export const LIGHTING_PRESET_IDS = Object.keys(LIGHTING_PRESETS) as LightingPresetId[];
