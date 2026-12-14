/**
 * Articulated Pose, Locomotion, Baby-Holding & Continuous Facial Rig State (Phase 0.6).
 */
import type { ExpressionId, ViewAngle } from "./types";

export type WalkHeading = "toward" | "away" | "side" | "three_quarter";

export interface FacialRigOverrides {
  /** Independent brow lift (-1 = furrowed down, +1 = raised high) */
  browRaiseL?: number;
  browRaiseR?: number;
  /** Inner-brow tilt (-1 = angry slant in, +1 = pleading worry arch) */
  browTiltL?: number;
  browTiltR?: number;
  /** Upper eyelid droop (0 = wide open, 0.5 = half, 1 = closed) */
  upperLidPos?: number;
  /** Lower eyelid tension/lift (0 = relaxed, 1 = squinted/tense) */
  lowerLidPos?: number;
  /** Pupil scale multiplier (0.55 = pinpoint fear/shock, 1.15 = warm soft) */
  pupilScale?: number;
  /** Mouth smile/frown curve (-1 = sorrowful frown, 0 = neutral, +1 = gentle smile) */
  mouthCurve?: number;
  /** Jaw separation / opening (0..1) */
  jawDrop?: number;
  /** Forehead / temple shadow stress (0..1) */
  foreheadStress?: number;
  /** Cheek blush / warmth (0..1) */
  cheekFlush?: number;
}

export interface CharacterPoseState {
  view: ViewAngle;
  expression: ExpressionId;
  /** Vertical head pitch in degrees (-25 = looking up, +25 = looking down) */
  lookPitchDeg: number;
  /** 0 = eyes open, 1 = fully closed */
  blink: number;
  /** 0 = closed, 1 = wide speaking vowel */
  mouthOpen: number;
  /** Pupil horizontal/vertical look offset [-1..1] */
  lookX: number;
  lookY: number;
  /** Continuous emotional rig overrides (when provided, blends seamlessly over expression defaults) */
  facial?: FacialRigOverrides;
  /** Body vertical bob in design pixels */
  bobY: number;
  /** Horizontal hip/pelvis weight shift in design pixels */
  hipSwayX: number;
  /** Shoulder counter-rotation factor [-1..1] */
  shoulderTwist: number;
  /** Torso pitch/lean in degrees */
  torsoTiltDeg: number;
  /** Head tilt in degrees */
  headTiltDeg: number;
  /** Left & right upper arm / forearm / wrist angles (deg, 0 = hanging down) */
  armLDeg: number;
  forearmLDeg: number;
  wristLDeg: number;
  armRDeg: number;
  forearmRDeg: number;
  wristRDeg: number;
  /** Left & right leg stride angles (deg) */
  legLDeg: number;
  kneeLDeg: number;
  ankleLDeg: number;
  legRDeg: number;
  kneeRDeg: number;
  ankleRDeg: number;
  /** Direction-aware walking kinematics (0..1 cycle when walking, null when static) */
  walkPhase: number | null;
  walkHeading: WalkHeading;
  /** Secondary motion: cape & hair sway (deg) */
  capeSwayDeg: number;
  hairSwayDeg: number;
  /** Posture state */
  kneelFactor: number; // 0 = standing, 1 = kneeling
  sitFactor: number;   // 0 = standing, 1 = seated
  cradleMode: boolean; // arms folded forward cradling an infant
  /** 0 = nestled against chest, 1 = reaching outward (for baby handover) */
  cradleExtend: number;
  /** Custom hand reach override for non-cradling recipient reaching out */
  reachExtend: number;
  trembleOffset: [number, number];
  /** Emotion & supernatural effects */
  tearsIntensity: number; // 0..1
  eyeGlow: number;        // 0..1
  shadowAura: number;     // 0..1
}

export const DEFAULT_POSE: CharacterPoseState = {
  view: "three_quarter",
  expression: "neutral",
  lookPitchDeg: 0,
  blink: 0,
  mouthOpen: 0,
  lookX: 0,
  lookY: 0,
  bobY: 0,
  hipSwayX: 0,
  shoulderTwist: 0,
  torsoTiltDeg: 0,
  headTiltDeg: 0,
  armLDeg: 8,
  forearmLDeg: -10,
  wristLDeg: 0,
  armRDeg: -8,
  forearmRDeg: 10,
  wristRDeg: 0,
  legLDeg: -2,
  kneeLDeg: 3,
  ankleLDeg: 0,
  legRDeg: 2,
  kneeRDeg: 2,
  ankleRDeg: 0,
  walkPhase: null,
  walkHeading: "three_quarter",
  capeSwayDeg: 0,
  hairSwayDeg: 0,
  kneelFactor: 0,
  sitFactor: 0,
  cradleMode: false,
  cradleExtend: 0,
  reachExtend: 0,
  trembleOffset: [0, 0],
  tearsIntensity: 0,
  eyeGlow: 0,
  shadowAura: 0,
};

export function mergePose(partial?: Partial<CharacterPoseState>): CharacterPoseState {
  return { ...DEFAULT_POSE, ...partial };
}
