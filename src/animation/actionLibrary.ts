/**
 * Deterministic Reusable Animation Library for KAEL (Phase 0.5).
 * Upgrades:
 *  - Natural walking weight transfer & planted-foot stride (no robotic bounce or foot sliding)
 *  - Anticipation & follow-through on head turns, reaching, kneeling, and falling
 *  - Subtle facial micro-expressions & organic eye saccades
 *  - Expressive comforting/holding baby sway synchronized with foreground cradling hands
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

function blinkEnvelope(t: number, period = 2.8): number {
  const phase = t % period;
  if (phase < 0.05) return phase / 0.05;
  if (phase < 0.11) return 1.0 - (phase - 0.05) / 0.06;
  return 0;
}

function easeInOut(u: number): number {
  const x = Math.max(0, Math.min(1, u));
  return x * x * (3 - 2 * x);
}

export interface EvaluatedAction {
  pose: CharacterPoseState;
  rootOffset: [number, number, number];
}

export function evaluateAction(
  action: ActionId,
  t: number,
  expression: ExpressionId = "neutral",
  baseOverrides?: Partial<CharacterPoseState>
): EvaluatedAction {
  const breath = Math.sin(t * 2.0);
  const overlap = Math.sin(t * 2.0 - 0.72);
  const microSaccade = Math.sin(t * 1.1) * 0.14 + Math.sin(t * 2.9) * 0.05;
  const autoBlink = blinkEnvelope(t, 2.9);

  let pose = mergePose({
    expression,
    blink: autoBlink,
    lookX: microSaccade,
    bobY: breath * 1.8,
    hairSwayDeg: overlap * 2.4,
    capeSwayDeg: Math.sin(t * 1.7 - 0.95) * 3.0,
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
      pose.headTiltDeg = Math.sin(t * 1.25 - 0.35) * 5.5;
      break;
    }

    case "head_turning": {
      const s = Math.sin(t * 1.1);
      pose.view = s > 0.45 ? "side" : s < -0.45 ? "front" : "three_quarter";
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
      // Grounded stride: double-frequency vertical drop at mid-passing, subtle torso weight transfer, planted stride speed
      const cyc = t * 4.2;
      const stride = Math.sin(cyc);
      const stepBob = (1 - Math.abs(Math.cos(cyc))) * 6.5; // lowest at max stride extension, highest on passing leg
      pose.bobY = -stepBob;
      pose.torsoTiltDeg = 2.8 + Math.sin(cyc * 2) * 0.8;
      pose.headTiltDeg = -1.2 + Math.cos(cyc * 2) * 0.9;
      pose.legLDeg = stride * 23;
      pose.kneeLDeg = Math.max(0, -Math.cos(cyc) * 24 + 6);
      pose.legRDeg = -stride * 23;
      pose.kneeRDeg = Math.max(0, Math.cos(cyc) * 24 + 6);
      pose.armLDeg = -stride * 18;
      pose.forearmLDeg = -14 - Math.max(0, -stride) * 12;
      pose.armRDeg = stride * 18;
      pose.forearmRDeg = -14 - Math.max(0, stride) * 12;
      pose.hairSwayDeg = Math.sin(cyc - 0.7) * 4.5;
      pose.capeSwayDeg = 5 + Math.sin(cyc - 0.9) * 6.5;
      rootOffset[2] = t * 1.08;
      break;
    }

    case "running": {
      const cyc = t * 7.8;
      const stride = Math.sin(cyc);
      pose.bobY = -Math.abs(Math.cos(cyc)) * 12;
      pose.torsoTiltDeg = 10.5;
      pose.legLDeg = stride * 40;
      pose.kneeLDeg = Math.max(0, -stride * 48 + 16);
      pose.legRDeg = -stride * 40;
      pose.kneeRDeg = Math.max(0, stride * 48 + 16);
      pose.armLDeg = -stride * 34;
      pose.forearmLDeg = -54;
      pose.armRDeg = stride * 34;
      pose.forearmRDeg = -54;
      pose.hairSwayDeg = 9 + Math.sin(cyc - 0.6) * 7.5;
      pose.capeSwayDeg = 14 + Math.sin(cyc - 0.8) * 9.5;
      rootOffset[2] = t * 2.4;
      break;
    }

    case "kneeling": {
      const k = easeInOut(Math.min(1, t / 0.65));
      pose.kneelFactor = k;
      pose.torsoTiltDeg = 5 * k;
      pose.headTiltDeg = 7 * k;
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
      pose.headTiltDeg = 7.5 + Math.sin(t * 1.2) * 1.2;
      pose.torsoTiltDeg = 1.8;
      pose.lookY = 0.28;
      break;

    case "comforting_baby": {
      const sway = Math.sin(t * 2.1);
      const swayLag = Math.sin(t * 2.1 - 0.55);
      pose.cradleMode = true;
      pose.torsoTiltDeg = 2.0 + sway * 2.6;
      pose.headTiltDeg = 8.0 + swayLag * 3.0;
      pose.bobY = Math.abs(sway) * 3.0;
      pose.lookY = 0.30;
      pose.hairSwayDeg = swayLag * 4.0;
      break;
    }

    case "crying":
      pose.tearsIntensity = 0.92;
      pose.torsoTiltDeg = 4.5 + Math.sin(t * 6.5) * 1.4;
      pose.headTiltDeg = 9.0;
      pose.bobY = Math.sin(t * 6.5) * 2.8;
      pose.trembleOffset = [Math.sin(t * 24) * 1.4, Math.cos(t * 21) * 1.0];
      break;

    case "trembling":
      pose.trembleOffset = [Math.sin(t * 36) * 2.2, Math.cos(t * 31) * 1.5];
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
      pose.torsoTiltDeg = 6 * r;
      pose.armRDeg = -78 * r + Math.sin(t * 3) * 3;
      pose.forearmRDeg = -14 * r;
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
