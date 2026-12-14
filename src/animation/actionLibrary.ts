/**
 * Deterministic Reusable Animation Library for KAEL (18 Actions).
 * Provides anticipation, follow-through, overlapping hair/cape motion,
 * natural blink cadence, and grounded foot stride kinematics.
 */
import { mergePose, type CharacterPoseState } from "../characters/poseTypes";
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

function blinkEnvelope(t: number, period = 2.4): number {
  const phase = t % period;
  if (phase < 0.06) return phase / 0.06;
  if (phase < 0.12) return 1.0 - (phase - 0.06) / 0.06;
  return 0;
}

export interface EvaluatedAction {
  pose: CharacterPoseState;
  /** World root translation delta [dx, dy, dz] relative to action start */
  rootOffset: [number, number, number];
}

export function evaluateAction(
  action: ActionId,
  t: number,
  expression: ExpressionId = "neutral",
  baseOverrides?: Partial<CharacterPoseState>
): EvaluatedAction {
  const breath = Math.sin(t * 2.2);
  const overlap = Math.sin(t * 2.2 - 0.65);
  const autoBlink = blinkEnvelope(t, 2.7);
  let pose = mergePose({
    expression,
    blink: autoBlink,
    bobY: breath * 2.5,
    hairSwayDeg: overlap * 2.2,
    capeSwayDeg: Math.sin(t * 1.9 - 0.9) * 2.8,
  });
  const rootOffset: [number, number, number] = [0, 0, 0];

  switch (action) {
    case "idle_breathing":
      pose.armLDeg = 7 + breath * 1.5;
      pose.armRDeg = -7 - breath * 1.5;
      break;

    case "blinking":
      pose.blink = blinkEnvelope(t, 1.2);
      break;

    case "looking_around": {
      const scan = Math.sin(t * 1.4);
      pose.lookX = scan * 0.9;
      pose.headTiltDeg = scan * 6;
      break;
    }

    case "head_turning": {
      const s = Math.sin(t * 1.1);
      pose.view = s > 0.45 ? "side" : s < -0.45 ? "front" : "three_quarter";
      pose.headTiltDeg = s * 5;
      break;
    }

    case "speaking": {
      const syl = Math.max(0, Math.sin(t * 12.5) * 0.5 + Math.sin(t * 19.3) * 0.5);
      pose.mouthOpen = syl;
      pose.headTiltDeg = Math.sin(t * 3.1) * 3;
      pose.armRDeg = -16 + Math.sin(t * 4.2) * 8;
      pose.forearmRDeg = -26 + Math.cos(t * 4.2) * 10;
      break;
    }

    case "walking": {
      const cyc = t * 4.8;
      const stride = Math.sin(cyc);
      const lift = Math.abs(Math.cos(cyc));
      pose.bobY = -lift * 9;
      pose.torsoTiltDeg = 3.5;
      pose.legLDeg = stride * 26;
      pose.kneeLDeg = Math.max(0, -stride * 22);
      pose.legRDeg = -stride * 26;
      pose.kneeRDeg = Math.max(0, stride * 22);
      pose.armLDeg = -stride * 20;
      pose.forearmLDeg = -16;
      pose.armRDeg = stride * 20;
      pose.forearmRDeg = -16;
      pose.hairSwayDeg = Math.sin(cyc - 0.7) * 5;
      pose.capeSwayDeg = 6 + Math.sin(cyc - 0.9) * 7;
      rootOffset[2] = t * 1.15;
      break;
    }

    case "running": {
      const cyc = t * 8.4;
      const stride = Math.sin(cyc);
      pose.bobY = -Math.abs(Math.cos(cyc)) * 16;
      pose.torsoTiltDeg = 11;
      pose.legLDeg = stride * 44;
      pose.kneeLDeg = Math.max(0, -stride * 52 + 16);
      pose.legRDeg = -stride * 44;
      pose.kneeRDeg = Math.max(0, stride * 52 + 16);
      pose.armLDeg = -stride * 38;
      pose.forearmLDeg = -58;
      pose.armRDeg = stride * 38;
      pose.forearmRDeg = -58;
      pose.hairSwayDeg = 10 + Math.sin(cyc - 0.6) * 8;
      pose.capeSwayDeg = 15 + Math.sin(cyc - 0.8) * 10;
      rootOffset[2] = t * 2.6;
      break;
    }

    case "kneeling":
      pose.kneelFactor = 1.0;
      pose.torsoTiltDeg = 6;
      pose.headTiltDeg = 8;
      rootOffset[1] = -0.34;
      break;

    case "sitting":
      pose.sitFactor = 1.0;
      pose.torsoTiltDeg = -2;
      rootOffset[1] = -0.30;
      break;

    case "holding_baby":
      pose.cradleMode = true;
      pose.headTiltDeg = 9 + Math.sin(t * 1.4) * 1.5;
      pose.torsoTiltDeg = 2.5;
      break;

    case "comforting_baby":
      pose.cradleMode = true;
      pose.torsoTiltDeg = 3 + Math.sin(t * 2.4) * 2.8;
      pose.headTiltDeg = 10 + Math.sin(t * 2.4 - 0.5) * 3.5;
      pose.bobY = Math.sin(t * 2.4) * 4;
      break;

    case "crying":
      pose.tearsIntensity = 0.92;
      pose.torsoTiltDeg = 5 + Math.sin(t * 7.5) * 1.5;
      pose.headTiltDeg = 10;
      pose.bobY = Math.sin(t * 7.5) * 3.5;
      pose.trembleOffset = [Math.sin(t * 28) * 1.8, Math.cos(t * 23) * 1.2];
      break;

    case "trembling":
      pose.trembleOffset = [Math.sin(t * 42) * 3.2, Math.cos(t * 37) * 2.0];
      pose.armLDeg = 18;
      pose.forearmLDeg = -48;
      pose.armRDeg = -18;
      pose.forearmRDeg = 48;
      break;

    case "falling": {
      const f = Math.min(1, t / 0.85);
      pose.torsoTiltDeg = f * 72;
      pose.armLDeg = -55 - f * 40;
      pose.armRDeg = 55 + f * 40;
      rootOffset[1] = -f * f * 0.95;
      break;
    }

    case "reaching_out":
      pose.torsoTiltDeg = 7;
      pose.armRDeg = -82 + Math.sin(t * 3) * 4;
      pose.forearmRDeg = -16;
      break;

    case "hair_movement":
      pose.hairSwayDeg = Math.sin(t * 3.6) * 9 + Math.cos(t * 6.2) * 3.5;
      break;

    case "clothing_movement":
      pose.bobY = Math.sin(t * 3.0) * 3;
      pose.capeSwayDeg = Math.sin(t * 3.4 - 0.4) * 6;
      break;

    case "cape_movement":
      pose.capeSwayDeg = Math.sin(t * 3.8) * 13 + Math.cos(t * 6.7) * 4;
      break;
  }

  if (baseOverrides) {
    pose = { ...pose, ...baseOverrides };
  }
  return { pose, rootOffset };
}
