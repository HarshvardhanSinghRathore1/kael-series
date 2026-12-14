/**
 * Rick's Clips Cinematic Camera Grammar & Reusable Preset System for KAEL (Phase 0.6).
 * - 14 named cinematic camera presets composed for 9:16 portrait framing
 * - Smootherstep ease-in/ease-out glides (18-40 frames) & gentle creeping push-ins
 * - Safe wall/floor collision & headroom checks (prevents clipping geometry or cutting heads)
 */
import * as THREE from "three";

export type Vec3 = [number, number, number];

export type CameraPresetId =
  | "establishing_aerial"
  | "wide_env"
  | "medium_char"
  | "emotional_cu"
  | "extreme_eye_cu"
  | "over_the_shoulder"
  | "low_angle_intimidating"
  | "high_angle_vulnerable"
  | "slow_dolly_in"
  | "tracking_shot"
  | "handheld_subtle"
  | "reveal_shot"
  | "parallax_move"
  | "rack_focus";

export interface CameraKeyframe {
  frame: number;
  dur?: number;
  cut?: boolean;
  pos: Vec3;
  look: Vec3;
  fov?: number;
  rollDeg?: number;
  focusDist?: number;
  dofStrength?: number; // cInf px at 1080x1920 (0 = sharp wide, 10-16 = shallow CU)
  handheldAmp?: number; // optional subtle handheld breath meters
}

export interface EvaluatedCamera {
  pos: THREE.Vector3;
  look: THREE.Vector3;
  fov: number;
  rollRad: number;
  focusDist: number;
  dofStrength: number;
}

export function smootherstep(u: number): number {
  const x = Math.max(0, Math.min(1, u));
  return x * x * x * (x * (6 * x - 15) + 10);
}

/** Generate keyframe sequence for any of the 14 named cinematic presets around `subject`. */
export function buildCameraPreset(
  preset: CameraPresetId,
  subject: Vec3 = [0, 1.15, 0],
  durFrames = 120
): CameraKeyframe[] {
  const [sx, sy, sz] = subject;
  switch (preset) {
    case "establishing_aerial":
      return [
        { frame: 0, pos: [sx + 3.2, 6.2, sz + 22.0], look: [sx, 3.0, sz - 8.0], fov: 42, dofStrength: 0, focusDist: 24 },
        { frame: 10, dur: durFrames, pos: [sx - 1.4, 4.4, sz + 13.0], look: [sx, 2.8, sz - 10.0], fov: 40, dofStrength: 2, focusDist: 16 },
      ];
    case "wide_env":
      return [
        { frame: 0, pos: [sx + 1.8, 2.2, sz + 8.0], look: [sx, 1.6, sz - 2.0], fov: 42, dofStrength: 2, focusDist: 10 },
        { frame: 15, dur: durFrames, pos: [sx - 0.8, 2.1, sz + 6.8], look: [sx, 1.5, sz - 2.0], fov: 40, dofStrength: 3, focusDist: 8.8 },
      ];
    case "medium_char":
      return [
        { frame: 0, pos: [sx + 0.35, sy + 0.25, sz + 3.1], look: [sx, sy + 0.05, sz], fov: 36, dofStrength: 7, focusDist: 3.1 },
        { frame: 20, dur: durFrames, pos: [sx - 0.18, sy + 0.22, sz + 2.75], look: [sx, sy + 0.08, sz], fov: 36, dofStrength: 8, focusDist: 2.75 },
      ];
    case "emotional_cu":
      return [
        { frame: 0, pos: [sx + 0.14, sy + 0.32, sz + 2.05], look: [sx, sy + 0.22, sz], fov: 34, dofStrength: 10, focusDist: 2.05 },
        { frame: 24, dur: durFrames, pos: [sx, sy + 0.30, sz + 1.62], look: [sx, sy + 0.24, sz], fov: 32, dofStrength: 12, focusDist: 1.62 },
      ];
    case "extreme_eye_cu":
      return [
        { frame: 0, pos: [sx + 0.06, sy + 0.36, sz + 1.25], look: [sx, sy + 0.34, sz], fov: 30, dofStrength: 13, focusDist: 1.25 },
        { frame: 18, dur: durFrames, pos: [sx, sy + 0.36, sz + 1.02], look: [sx, sy + 0.34, sz], fov: 28, dofStrength: 15, focusDist: 1.02 },
      ];
    case "over_the_shoulder":
      return [
        { frame: 0, pos: [sx - 0.52, sy + 0.40, sz + 1.85], look: [sx + 0.45, sy + 0.22, sz - 0.4], fov: 36, dofStrength: 10, focusDist: 2.3 },
      ];
    case "low_angle_intimidating":
      return [
        { frame: 0, pos: [sx + 0.28, 0.72, sz + 3.2], look: [sx, sy + 0.22, sz], fov: 38, rollDeg: -1.8, dofStrength: 7, focusDist: 3.2 },
        { frame: 20, dur: durFrames, pos: [sx - 0.15, 0.85, sz + 2.8], look: [sx, sy + 0.25, sz], fov: 36, rollDeg: -2.5, dofStrength: 8, focusDist: 2.8 },
      ];
    case "high_angle_vulnerable":
      return [
        { frame: 0, pos: [sx + 0.35, sy + 1.25, sz + 2.6], look: [sx, sy - 0.05, sz], fov: 38, rollDeg: 1.5, dofStrength: 9, focusDist: 2.8 },
      ];
    case "slow_dolly_in":
      return [
        { frame: 0, pos: [sx, sy + 0.24, sz + 3.4], look: [sx, sy + 0.08, sz], fov: 36, dofStrength: 6, focusDist: 3.4 },
        { frame: 0, dur: durFrames, pos: [sx, sy + 0.22, sz + 2.2], look: [sx, sy + 0.14, sz], fov: 34, dofStrength: 10, focusDist: 2.2 },
      ];
    case "tracking_shot":
      return [
        { frame: 0, pos: [sx + 0.4, sy + 0.28, sz + 4.4], look: [sx, sy, sz], fov: 38, dofStrength: 6, focusDist: 4.4 },
        { frame: 0, dur: durFrames, pos: [sx - 0.25, sy + 0.26, sz + 6.4], look: [sx, sy + 0.04, sz + 2.6], fov: 36, dofStrength: 8, focusDist: 3.8 },
      ];
    case "handheld_subtle":
      return [
        { frame: 0, pos: [sx + 0.12, sy + 0.26, sz + 2.2], look: [sx, sy + 0.16, sz], fov: 35, dofStrength: 9, focusDist: 2.2, handheldAmp: 0.014 },
      ];
    case "reveal_shot":
      return [
        { frame: 0, pos: [sx - 1.35, sy + 0.20, sz + 3.2], look: [sx - 0.4, sy + 0.15, sz], fov: 36, dofStrength: 8, focusDist: 3.4 },
        { frame: 18, dur: Math.round(durFrames * 0.65), pos: [sx + 0.2, sy + 0.26, sz + 2.6], look: [sx, sy + 0.18, sz], fov: 34, dofStrength: 10, focusDist: 2.6 },
      ];
    case "parallax_move":
      return [
        { frame: 0, pos: [sx - 1.1, sy + 0.28, sz + 3.1], look: [sx, sy + 0.12, sz], fov: 36, dofStrength: 8, focusDist: 3.2 },
        { frame: 0, dur: durFrames, pos: [sx + 1.1, sy + 0.28, sz + 3.1], look: [sx, sy + 0.12, sz], fov: 36, dofStrength: 8, focusDist: 3.2 },
      ];
    case "rack_focus":
      return [
        { frame: 0, pos: [sx + 0.22, sy + 0.26, sz + 2.65], look: [sx, sy + 0.15, sz], fov: 35, dofStrength: 11, focusDist: 1.5 },
        { frame: Math.round(durFrames * 0.35), dur: 30, pos: [sx + 0.20, sy + 0.26, sz + 2.55], look: [sx, sy + 0.15, sz], fov: 35, dofStrength: 11, focusDist: 2.55 },
      ];
  }
}

/** Keep camera above floor and safely inside room bounds so walls never bisect lens. */
export function clampCameraSafe(pos: THREE.Vector3, bounds?: [number, number, number]): THREE.Vector3 {
  pos.y = Math.max(0.28, pos.y);
  if (bounds) {
    const hw = bounds[0] * 0.46;
    const hd = bounds[2] * 0.46;
    pos.x = Math.max(-hw, Math.min(hw, pos.x));
    pos.z = Math.max(-hd, Math.min(hd, pos.z));
    pos.y = Math.min(bounds[1] * 0.92, pos.y);
  }
  return pos;
}

export function evaluateCameraTrack(
  keys: CameraKeyframe[],
  frame: number,
  bounds?: [number, number, number]
): EvaluatedCamera {
  if (keys.length === 0) {
    return {
      pos: new THREE.Vector3(0, 1.5, 4.5),
      look: new THREE.Vector3(0, 1.2, 0),
      fov: 38,
      rollRad: 0,
      focusDist: 4.5,
      dofStrength: 8,
    };
  }

  let curPos = new THREE.Vector3(...keys[0].pos);
  let curLook = new THREE.Vector3(...keys[0].look);
  let curFov = keys[0].fov ?? 38;
  let curRoll = keys[0].rollDeg ?? 0;
  let curFocus = keys[0].focusDist ?? curPos.distanceTo(curLook);
  let curDof = keys[0].dofStrength ?? 8;
  let curAmp = keys[0].handheldAmp ?? 0;

  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    if (frame < k.frame) break;
    const nPos = new THREE.Vector3(...k.pos);
    const nLook = new THREE.Vector3(...k.look);
    const nFov = k.fov ?? 38;
    const nRoll = k.rollDeg ?? 0;
    const nFocus = k.focusDist ?? nPos.distanceTo(nLook);
    const nDof = k.dofStrength ?? 8;
    const nAmp = k.handheldAmp ?? curAmp;

    const alpha = k.cut ? 1 : smootherstep((frame - k.frame) / Math.max(1, k.dur ?? 24));
    curPos.lerp(nPos, alpha);
    curLook.lerp(nLook, alpha);
    curFov = THREE.MathUtils.lerp(curFov, nFov, alpha);
    curRoll = THREE.MathUtils.lerp(curRoll, nRoll, alpha);
    curFocus = THREE.MathUtils.lerp(curFocus, nFocus, alpha);
    curDof = THREE.MathUtils.lerp(curDof, nDof, alpha);
    curAmp = THREE.MathUtils.lerp(curAmp, nAmp, alpha);
  }

  // Gentle creeping push-in on static holds (Rick's Clips rule)
  const push = Math.min(0.08, (frame / 30) * 0.012);
  const dir = new THREE.Vector3().subVectors(curLook, curPos).normalize();
  curPos.addScaledVector(dir, push);

  // Subtle deterministic handheld breath when requested
  if (curAmp > 0.0001) {
    const t = frame / 30;
    curPos.x += Math.sin(t * 2.1) * curAmp + Math.cos(t * 3.7) * curAmp * 0.35;
    curPos.y += Math.cos(t * 1.8) * curAmp * 0.7;
  }

  clampCameraSafe(curPos, bounds);

  return {
    pos: curPos,
    look: curLook,
    fov: curFov,
    rollRad: (curRoll * Math.PI) / 180,
    focusDist: curFocus,
    dofStrength: curDof,
  };
}
