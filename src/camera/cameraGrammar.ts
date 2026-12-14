/**
 * Rick's Clips Cinematic Camera Grammar for KAEL (9:16 vertical, 30 fps).
 * - Smootherstep ease-in/ease-out glides (18-40 frames)
 * - Slow creeping push-ins on holds (no dead static frames)
 * - Controlled impact flip-shakes (never continuous jitter)
 */
import * as THREE from "three";

export type Vec3 = [number, number, number];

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

export function evaluateCameraTrack(keys: CameraKeyframe[], frame: number): EvaluatedCamera {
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

  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    if (frame < k.frame) break;
    const nPos = new THREE.Vector3(...k.pos);
    const nLook = new THREE.Vector3(...k.look);
    const nFov = k.fov ?? 38;
    const nRoll = k.rollDeg ?? 0;
    const nFocus = k.focusDist ?? nPos.distanceTo(nLook);
    const nDof = k.dofStrength ?? 8;

    const alpha = k.cut ? 1 : smootherstep((frame - k.frame) / Math.max(1, k.dur ?? 24));
    curPos.lerp(nPos, alpha);
    curLook.lerp(nLook, alpha);
    curFov = THREE.MathUtils.lerp(curFov, nFov, alpha);
    curRoll = THREE.MathUtils.lerp(curRoll, nRoll, alpha);
    curFocus = THREE.MathUtils.lerp(curFocus, nFocus, alpha);
    curDof = THREE.MathUtils.lerp(curDof, nDof, alpha);
  }

  // Subtle creeping push-in (0.18% per second) so no hold is completely frozen
  const push = Math.min(0.08, (frame / 30) * 0.012);
  const dir = new THREE.Vector3().subVectors(curLook, curPos).normalize();
  curPos.addScaledVector(dir, push);

  return {
    pos: curPos,
    look: curLook,
    fov: curFov,
    rollRad: (curRoll * Math.PI) / 180,
    focusDist: curFocus,
    dofStrength: curDof,
  };
}
