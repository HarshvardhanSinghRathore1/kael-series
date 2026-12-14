/**
 * Reusable Deterministic Animation Action Library for KAEL (Phase 0.6).
 * Preserves all 18 core ActionIds while adding:
 *  - Direction-aware 4-phase walking kinematics (Contact / Down / Passing / Up) with frontal perspective foreshortening & planted feet
 *  - Dedicated baby holding, comforting & two-person handover actions
 *  - Continuous progressive emotional timeline interpolation (evaluateMaidEmotionalTimeline, smoothStep)
 */
import { mergePose, type CharacterPoseState, type FacialRigOverrides, type WalkHeading } from "../characters/poseTypes";
import type { ExpressionId } from "../characters/types";

export type ActionId =
  | "idle_breathing"
  | "blinking"
  | "looking_around"
  | "head_turning"
  | "speaking"
  | "walking"
  | "running"
  | "kneeling"
  | "sitting"
  | "holding_baby"
  | "comforting_baby"
  | "crying"
  | "trembling"
  | "falling"
  | "reaching_out"
  | "hair_movement"
  | "clothing_movement"
  | "cape_movement";

export const ALL_ACTIONS: ActionId[] = [
  "idle_breathing",
  "blinking",
  "looking_around",
  "head_turning",
  "speaking",
  "walking",
  "running",
  "kneeling",
  "sitting",
  "holding_baby",
  "comforting_baby",
  "crying",
  "trembling",
  "falling",
  "reaching_out",
  "hair_movement",
  "clothing_movement",
  "cape_movement",
];

function easeInOut(t: number): number {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * clamp01(t);
}

/** Smooth single blink curve peaking at 1.0 every `periodSec`. */
function blinkEnvelope(t: number, periodSec = 3.1, offset = 0.4): number {
  const local = ((t + offset) % periodSec) + periodSec;
  const phase = local % periodSec;
  if (phase > 0.16) return 0;
  return Math.sin((phase / 0.16) * Math.PI);
}

/** Progressive emotional timeline for Maid receiving news across 0..6s (Section 9). */
export function evaluateMaidEmotionalTimeline(t: number): {
  expression: ExpressionId;
  facial: FacialRigOverrides;
  headTiltDeg: number;
  lookPitchDeg: number;
  lookX: number;
  lookY: number;
  armLDeg: number;
  forearmLDeg: number;
  armRDeg: number;
  forearmRDeg: number;
  tearsIntensity: number;
  trembleOffset: [number, number];
  bobY: number;
} {
  // 0.0-0.5s: happy idle -> subtle eye shift toward speaker
  // 0.5-1.0s: eyebrows rise, breathing pauses (confusion)
  // 1.0-1.8s: eyes widen, pupils contract, lips part (shock)
  // 1.8-2.6s: shoulders tense, right hand rises to chest/heart (fear)
  // 2.6-3.8s: tear meniscus floods eyes, brow pitches inner-up (grief)
  // 3.8-6.0s: head lowers slowly, quiet trembling breakdown -> determined grief
  const kEye = easeInOut((t - 0.15) / 0.45);
  const kConf = easeInOut((t - 0.55) / 0.55);
  const kShock = easeInOut((t - 1.10) / 0.65);
  const kHand = easeInOut((t - 1.75) / 0.75);
  const kGrief = easeInOut((t - 2.65) / 0.95);
  const kBow = easeInOut((t - 3.85) / 1.15);

  const expression: ExpressionId =
    t < 0.7 ? "happiness" : t < 1.3 ? "neutral" : t < 2.2 ? "shock" : t < 3.0 ? "fear" : t < 4.5 ? "grief" : "desperation";

  const browRaise = lerp(0.22, 0.30, kConf) + kShock * 0.48 - kGrief * 0.42;
  const browTilt = lerp(0.10, 0.24, kConf) + kShock * 0.25 + kGrief * 0.56;
  const upperLid = lerp(0.18, 0.14, kConf) * (1 - kShock) + kGrief * 0.36 + kBow * 0.16;
  const pupilScale = lerp(1.06, 0.92, kConf) - kShock * 0.38 + kGrief * 0.22;
  const mouthCurve = lerp(0.75, -0.05, kConf) - kShock * 0.35 - kGrief * 0.45;
  const jawDrop = kShock * 0.58 * (1 - kGrief * 0.55) + kGrief * 0.22;
  const cheekFlush = Math.max(0, 0.26 * (1 - kConf) + kGrief * 0.16);
  const stress = kConf * 0.15 + kShock * 0.25 + kGrief * 0.30;

  const breathPause = kConf > 0.2 && kHand < 0.5 ? 0.25 : 1.0;
  const trembleK = clamp01((t - 2.0) / 1.0) * (1 - kBow * 0.35);

  return {
    expression,
    facial: {
      browRaiseL: browRaise,
      browRaiseR: browRaise,
      browTiltL: browTilt,
      browTiltR: browTilt,
      upperLidPos: clamp01(upperLid),
      lowerLidPos: kGrief * 0.26,
      pupilScale: Math.max(0.50, pupilScale),
      mouthCurve,
      jawDrop,
      foreheadStress: stress,
      cheekFlush,
    },
    headTiltDeg: -kConf * 2.5 + kGrief * 3.0 + kBow * 5.5,
    lookPitchDeg: -kConf * 3 + kBow * 14,
    lookX: kEye * 0.48 * (1 - kGrief * 0.45),
    lookY: kBow * 0.35,
    armLDeg: lerp(6, 15, kHand),
    forearmLDeg: lerp(-8, -32, kHand),
    armRDeg: lerp(-6, -22, kHand),
    forearmRDeg: lerp(8, 142, kHand),
    tearsIntensity: clamp01((t - 2.55) / 1.35) * 0.95,
    trembleOffset: [Math.sin(t * 32) * 1.4 * trembleK, Math.cos(t * 29) * 1.0 * trembleK],
    bobY: Math.sin(t * 2.2) * 1.8 * breathPause + kBow * 3.5,
  };
}

export interface EvaluatedAction {
  pose: CharacterPoseState;
  rootOffset: [number, number, number];
}

export function evaluateAction(
  action: ActionId,
  t: number,
  expression: ExpressionId = "neutral",
  baseOverrides?: Partial<CharacterPoseState>,
  walkHeading: WalkHeading = "three_quarter",
  walkSpeedScale = 1.0
): EvaluatedAction {
  const breath = Math.sin(t * 2.0);
  const overlap = Math.sin(t * 2.0 - 0.72);
  const microSaccade = Math.sin(t * 1.1) * 0.14 + Math.sin(t * 2.9) * 0.05;
  const autoBlink = blinkEnvelope(t, 2.9);

  let pose = mergePose({
    expression,
    blink: autoBlink,
    lookX: microSaccade,
    bobY: breath * 1.6,
    hairSwayDeg: overlap * 2.2,
    capeSwayDeg: Math.sin(t * 1.7 - 0.95) * 2.8,
    walkHeading,
  });
  const rootOffset: [number, number, number] = [0, 0, 0];

  switch (action) {
    case "idle_breathing":
      pose.armLDeg = 5 + breath * 1.4;
      pose.forearmLDeg = -8 - overlap * 1.2;
      pose.armRDeg = -5 - breath * 1.4;
      pose.forearmRDeg = 8 + overlap * 1.2;
      break;

    case "blinking":
      pose.blink = blinkEnvelope(t, 1.35);
      break;

    case "looking_around": {
      const scan = Math.sin(t * 1.25);
      pose.lookX = scan * 0.85;
      pose.lookY = Math.sin(t * 0.7) * 0.2;
      pose.headTiltDeg = Math.sin(t * 1.25 - 0.35) * 5.2;
      break;
    }

    case "head_turning": {
      const s = Math.sin(t * 1.1);
      pose.view = s > 0.45 ? "side_right" : s < -0.45 ? "front" : "three_quarter_right";
      pose.headTiltDeg = s * 4.5;
      pose.hairSwayDeg = Math.cos(t * 1.1) * 4.5;
      break;
    }

    case "speaking": {
      const syl = Math.max(0, Math.sin(t * 11.2) * 0.45 + Math.sin(t * 17.8) * 0.45);
      pose.mouthOpen = syl;
      pose.headTiltDeg = Math.sin(t * 2.7) * 2.8;
      pose.armRDeg = -14 + Math.sin(t * 3.6) * 7;
      pose.forearmRDeg = -26 + Math.cos(t * 3.6) * 9;
      break;
    }

    case "walking": {
      // 4-phase direction-aware gait (Contact 0 -> Down 0.15 -> Passing 0.45 -> Up 0.75)
      const gaitFreq = 0.82 * walkSpeedScale; // full 2-step cycle ~1.22s (natural commanding walk)
      const phase = ((t * gaitFreq) % 1 + 1) % 1;
      const rad = phase * Math.PI * 2;
      const strideSin = Math.sin(rad);
      const stepBob = Math.abs(Math.sin(rad - 0.35)) * 5.5;

      pose.walkPhase = phase;
      pose.bobY = -stepBob;
      // Pelvis shifts subtly laterally over the planted foot & shoulder counter-twists opposite
      pose.hipSwayX = -strideSin * 4.5;
      pose.shoulderTwist = strideSin * 0.55;
      pose.torsoTiltDeg = 2.0 + Math.sin(rad * 2) * 0.6;
      pose.headTiltDeg = -1.0 - Math.sin(rad * 2) * 0.4; // stabilized head

      if (walkHeading === "side") {
        // Sagittal leg stride when viewed side-on
        pose.legLDeg = strideSin * 22;
        pose.kneeLDeg = Math.max(0, -Math.cos(rad) * 24 + 6);
        pose.legRDeg = -strideSin * 22;
        pose.kneeRDeg = Math.max(0, Math.cos(rad) * 24 + 6);
      } else {
        // Frontal / 3/4 walk keeps feet cleanly under hips (perspective foreshortening handles depth!)
        pose.legLDeg = 0;
        pose.kneeLDeg = 0;
        pose.legRDeg = 0;
        pose.kneeRDeg = 0;
      }

      // Natural counter-balanced arm swing (sword arm kept slightly poised)
      pose.armLDeg = 8 + strideSin * 11;
      pose.forearmLDeg = -10 - Math.max(0, strideSin) * 10;
      pose.armRDeg = -8 - strideSin * 11;
      pose.forearmRDeg = 10 + Math.max(0, -strideSin) * 10;
      pose.hairSwayDeg = Math.sin(rad - 0.65) * 4.2;
      pose.capeSwayDeg = 4 + Math.sin(rad - 0.85) * 5.5;

      // Synchronized ground travel: ~0.62m per half-step * 2 = 1.24m per cycle * gaitFreq
      rootOffset[2] = t * 1.24 * gaitFreq;
      break;
    }

    case "running": {
      const gaitFreq = 1.45 * walkSpeedScale;
      const phase = ((t * gaitFreq) % 1 + 1) % 1;
      const rad = phase * Math.PI * 2;
      const stride = Math.sin(rad);
      pose.walkPhase = phase;
      pose.bobY = -Math.abs(Math.cos(rad)) * 10;
      pose.torsoTiltDeg = 10.5;
      pose.hipSwayX = -stride * 5.5;
      pose.shoulderTwist = stride * 0.85;
      pose.legLDeg = stride * 36;
      pose.kneeLDeg = Math.max(0, -stride * 44 + 14);
      pose.legRDeg = -stride * 36;
      pose.kneeRDeg = Math.max(0, stride * 44 + 14);
      pose.armLDeg = -stride * 28;
      pose.forearmLDeg = -54;
      pose.armRDeg = stride * 28;
      pose.forearmRDeg = 54;
      pose.hairSwayDeg = 9 + Math.sin(rad - 0.6) * 7.5;
      pose.capeSwayDeg = 14 + Math.sin(rad - 0.8) * 9.5;
      rootOffset[2] = t * 2.45 * walkSpeedScale;
      break;
    }

    case "kneeling": {
      const k = easeInOut(Math.min(1, t / 0.65));
      pose.kneelFactor = k;
      pose.torsoTiltDeg = 5 * k;
      pose.headTiltDeg = 7 * k;
      pose.lookPitchDeg = 8 * k;
      rootOffset[1] = -0.34 * k;
      break;
    }

    case "sitting":
      pose.sitFactor = 1.0;
      pose.torsoTiltDeg = -2;
      rootOffset[1] = -0.30;
      break;

    case "holding_baby":
      pose.cradleMode = true;
      pose.headTiltDeg = 6.5 + Math.sin(t * 1.2) * 1.0;
      pose.lookPitchDeg = 14; // tenderly looking down at cradled Kael
      pose.torsoTiltDeg = 1.5;
      pose.lookY = 0.34;
      break;

    case "comforting_baby": {
      const sway = Math.sin(t * 1.9);
      const swayLag = Math.sin(t * 1.9 - 0.55);
      pose.cradleMode = true;
      pose.torsoTiltDeg = 1.8 + sway * 2.2;
      pose.headTiltDeg = 7.0 + swayLag * 2.4;
      pose.lookPitchDeg = 14 + sway * 2.0;
      pose.bobY = Math.abs(sway) * 2.6;
      pose.lookY = 0.35;
      pose.hairSwayDeg = swayLag * 3.8;
      break;
    }

    case "crying":
      pose.tearsIntensity = 0.92;
      pose.torsoTiltDeg = 4.5 + Math.sin(t * 6.5) * 1.4;
      pose.headTiltDeg = 9.0;
      pose.lookPitchDeg = 10;
      pose.bobY = Math.sin(t * 6.5) * 2.6;
      pose.trembleOffset = [Math.sin(t * 24) * 1.3, Math.cos(t * 21) * 0.9];
      break;

    case "trembling":
      pose.trembleOffset = [Math.sin(t * 34) * 1.8, Math.cos(t * 30) * 1.2];
      pose.armLDeg = 16;
      pose.forearmLDeg = -34;
      pose.armRDeg = -22;
      pose.forearmRDeg = 142;
      pose.headTiltDeg = 3.5;
      break;

    case "falling": {
      const f = easeInOut(Math.min(1, t / 0.85));
      pose.torsoTiltDeg = f * 68;
      pose.armLDeg = -50 - f * 35;
      pose.armRDeg = 50 + f * 35;
      rootOffset[1] = -f * f * 0.92;
      break;
    }

    case "reaching_out": {
      const r = easeInOut(Math.min(1, t / 0.5));
      pose.torsoTiltDeg = 5 * r;
      pose.armRDeg = -26 * r;
      pose.forearmRDeg = 62 * r;
      pose.armLDeg = 22 * r;
      pose.forearmLDeg = -72 * r;
      pose.reachExtend = r;
      break;
    }

    case "hair_movement":
      pose.hairSwayDeg = Math.sin(t * 3.2) * 8 + Math.cos(t * 5.6) * 3;
      break;

    case "clothing_movement":
      pose.bobY = Math.sin(t * 2.8) * 2.5;
      pose.capeSwayDeg = Math.sin(t * 3.1 - 0.4) * 5.5;
      break;

    case "cape_movement":
      pose.capeSwayDeg = Math.sin(t * 3.4) * 11 + Math.cos(t * 6.2) * 3.5;
      break;
  }

  if (baseOverrides) {
    pose = { ...pose, ...baseOverrides };
  }
  return { pose, rootOffset };
}
