/**
 * Articulated pose & facial animation state for KAEL 2.5D character rigs.
 */
import type { ExpressionId, ViewAngle } from "./types";

export interface CharacterPoseState {
  view: ViewAngle;
  expression: ExpressionId;
  /** 0 = eyes open, 1 = fully closed */
  blink: number;
  /** 0 = closed, 1 = wide speaking vowel */
  mouthOpen: number;
  /** Pupil horizontal/vertical look offset [-1..1] */
  lookX: number;
  lookY: number;
  /** Body vertical bob in design pixels */
  bobY: number;
  /** Torso pitch/lean in degrees */
  torsoTiltDeg: number;
  /** Head tilt in degrees */
  headTiltDeg: number;
  /** Left & right upper arm angles (deg, 0 = hanging down, + = forward/up) */
  armLDeg: number;
  forearmLDeg: number;
  armRDeg: number;
  forearmRDeg: number;
  /** Left & right leg stride angles (deg) */
  legLDeg: number;
  kneeLDeg: number;
  legRDeg: number;
  kneeRDeg: number;
  /** Secondary motion: cape & hair sway (deg) */
  capeSwayDeg: number;
  hairSwayDeg: number;
  /** Posture state */
  kneelFactor: number; // 0 = standing, 1 = kneeling
  sitFactor: number;   // 0 = standing, 1 = seated
  cradleMode: boolean; // arms folded forward cradling an infant
  trembleOffset: [number, number];
  /** Supernatural effects */
  tearsIntensity: number; // 0..1
  eyeGlow: number;        // 0..1
  shadowAura: number;     // 0..1
}

export const DEFAULT_POSE: CharacterPoseState = {
  view: "three_quarter",
  expression: "neutral",
  blink: 0,
  mouthOpen: 0,
  lookX: 0,
  lookY: 0,
  bobY: 0,
  torsoTiltDeg: 0,
  headTiltDeg: 0,
  armLDeg: 8,
  forearmLDeg: -10,
  armRDeg: -8,
  forearmRDeg: 10,
  legLDeg: -3,
  kneeLDeg: 3,
  legRDeg: 3,
  kneeRDeg: 2,
  capeSwayDeg: 0,
  hairSwayDeg: 0,
  kneelFactor: 0,
  sitFactor: 0,
  cradleMode: false,
  trembleOffset: [0, 0],
  tearsIntensity: 0,
  eyeGlow: 0,
  shadowAura: 0,
};

export function mergePose(partial?: Partial<CharacterPoseState>): CharacterPoseState {
  return { ...DEFAULT_POSE, ...partial };
}
