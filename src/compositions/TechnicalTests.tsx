/**
 * Remotion Technical Quality Assurance Compositions (Phase 0.5).
 * 6 Deterministic 30 FPS 9:16 Technical Tests (5s/5s/5s/8s/8s/5s).
 */
import React, { useCallback, useEffect, useRef, useState } from "react";
import { AbsoluteFill, continueRender, delayRender, getInputProps, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { StageInner, type SceneActorConfig } from "../viewer/KaelSceneCanvas";
import { LIGHTING_PRESET_IDS, type LightingPresetId } from "../lighting/presets";
import type { EnvironmentId } from "../environments/registry";
import type { CameraKeyframe } from "../camera/cameraGrammar";
import type { VfxConfig } from "../effects/vfxSystem";

interface TechSceneProps {
  environmentId?: EnvironmentId;
  lightingPreset?: LightingPresetId;
  actors: SceneActorConfig[];
  cameraKeys?: CameraKeyframe[];
  vfxConfigs?: Partial<VfxConfig>[];
  dofStrength?: number;
  dofFocusDist?: number;
}

const RemotionKaelStage: React.FC<TechSceneProps> = ({
  environmentId = "royal_nursery",
  lightingPreset = "soft_royal_interior",
  actors,
  cameraKeys,
  vfxConfigs,
  dofStrength = 6.0,
  dofFocusDist = 3.8,
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const timeSec = frame / fps;
  const [handle] = useState(() => delayRender(`kael_tech_${environmentId}_${frame}`));
  const doneRef = useRef(false);

  const onReady = useCallback(() => {
    if (!doneRef.current) {
      doneRef.current = true;
      requestAnimationFrame(() => requestAnimationFrame(() => continueRender(handle)));
    }
  }, [handle]);

  useEffect(() => {
    const id = setTimeout(() => onReady(), 8000);
    return () => clearTimeout(id);
  }, [onReady]);

  const inputProps = getInputProps() as { lightingPreset?: LightingPresetId };
  const activeLighting = inputProps.lightingPreset ?? lightingPreset;

  return (
    <AbsoluteFill style={{ background: "#172139" }}>
      <ThreeCanvas
        width={width}
        height={height}
        shadows
        gl={{ antialias: false, alpha: true, preserveDrawingBuffer: true, powerPreference: "high-performance" }}
        camera={{ fov: 38, near: 0.15, far: 1200, position: [0, 1.65, 4.2] }}
      >
        <StageInner
          mode="environment"
          environmentId={environmentId}
          lightingPreset={activeLighting}
          actors={actors}
          timeSec={timeSec}
          cameraKeys={cameraKeys}
          vfxConfigs={vfxConfigs}
          dofStrength={dofStrength}
          dofFocusDist={dofFocusDist}
          onReady={onReady}
        />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};

/** Test 1 (5s / 150f): Queen holding baby Kael inside the Royal Nursery */
export const TechTest1_QueenHoldingKael: React.FC = () => {
  const f = useCurrentFrame();
  const camKeys: CameraKeyframe[] = [
    { frame: 0, pos: [-0.38, 1.50, 3.05], look: [0.0, 1.15, 0.35], fov: 36, dofStrength: 8, focusDist: 2.7 },
    { frame: 40, dur: 70, pos: [0.22, 1.46, 2.48], look: [0.0, 1.24, 0.35], fov: 36, dofStrength: 10, focusDist: 2.13 },
  ];
  const actors: SceneActorConfig[] = [
    { id: "queen", position: [0.0, 0.0, 0.35], action: "comforting_baby", expression: f > 85 ? "sadness" : "happiness" },
    {
      id: "kael_baby",
      position: [0.0, 0.0, 0.0],
      action: "idle_breathing",
      expression: "happiness",
      attachToActorIndex: 0,
      poseOverrides: { view: "three_quarter" },
    },
  ];
  const vfx: Partial<VfxConfig>[] = [
    { type: "golden_sunlight", origin: [0.2, 2.2, 1.2], intensity: 0.75, color: "#FFE8B0" },
    { type: "floating_dust", origin: [0, 1.5, 0.6], spread: [3.2, 2.2, 2.5], count: 44, intensity: 0.45, color: "#FFF4D4" },
  ];
  return <RemotionKaelStage environmentId="royal_nursery" lightingPreset="soft_royal_interior" actors={actors} cameraKeys={camKeys} vfxConfigs={vfx} />;
};

/** Test 2 (5s / 150f): Maid Elena transitioning from happiness to fear */
export const TechTest2_MaidHappinessToFear: React.FC = () => {
  const f = useCurrentFrame();
  const blink = f >= 68 && f <= 72 ? 1.0 : 0.0;
  const expr = f < 70 ? "happiness" : f < 98 ? "shock" : "fear";
  const action = f < 70 ? "idle_breathing" : "trembling";
  const camKeys: CameraKeyframe[] = [
    { frame: 0, pos: [0.16, 1.44, 2.25], look: [0, 1.26, 0], fov: 34, dofStrength: 10, focusDist: 2.25 },
    { frame: 70, dur: 32, pos: [0.0, 1.42, 1.72], look: [0, 1.28, 0], fov: 32, rollDeg: -2.0, dofStrength: 12, focusDist: 1.72 },
  ];
  const actors: SceneActorConfig[] = [
    { id: "royal_maid", position: [0, 0, 0], action, expression: expr, poseOverrides: { blink, view: "three_quarter" } },
  ];
  return <RemotionKaelStage environmentId="royal_nursery" lightingPreset={f < 70 ? "royal_golden_morning" : "candlelit_bedroom"} actors={actors} cameraKeys={camKeys} />;
};

/** Test 3 (5s / 150f): Commander Vaelen walking through a palace corridor */
export const TechTest3_CommanderCorridor: React.FC = () => {
  const f = useCurrentFrame();
  const camKeys: CameraKeyframe[] = [
    { frame: 0, pos: [0.35, 1.50, 4.4], look: [0, 1.16, -1.6], fov: 38, dofStrength: 7, focusDist: 6.8 },
    { frame: 45, dur: 90, pos: [-0.24, 1.44, 6.4], look: [0, 1.18, 1.8], fov: 36, dofStrength: 9, focusDist: 3.8 },
  ];
  const actors: SceneActorConfig[] = [
    { id: "royal_commander", position: [0, 0, -2.6], action: "walking", expression: f > 85 ? "sinister_smile" : "suspicion" },
  ];
  const vfx: Partial<VfxConfig>[] = [
    { type: "floating_dust", origin: [0, 1.6, 0], spread: [3.2, 2.4, 8.0], count: 44, intensity: 0.45, color: "#FFE0BA" },
  ];
  return <RemotionKaelStage environmentId="palace_corridor" lightingPreset="dramatic_sunset" actors={actors} cameraKeys={camKeys} vfxConfigs={vfx} />;
};

/** Test 4 (8s / 240f): Camera moving through the Sun Kingdom */
export const TechTest4_SunKingdomFlythrough: React.FC = () => {
  const camKeys: CameraKeyframe[] = [
    { frame: 0, pos: [0.0, 4.8, 22.0], look: [0.0, 3.0, -4.0], fov: 42, dofStrength: 0, focusDist: 18 },
    { frame: 20, dur: 110, pos: [1.5, 3.2, 8.5], look: [0.0, 3.2, -12.0], fov: 38, dofStrength: 3, focusDist: 14 },
    { frame: 140, dur: 90, pos: [-0.8, 2.8, -1.5], look: [0.0, 4.5, -24.0], fov: 38, dofStrength: 4, focusDist: 18 },
  ];
  const actors: SceneActorConfig[] = [
    { id: "royal_guard", position: [-1.5, 0, 2.2], action: "idle_breathing", expression: "determination" },
    { id: "royal_guard", position: [1.5, 0, 2.2], action: "idle_breathing", expression: "determination" },
    { id: "kingdom_citizen", position: [-2.6, 0, 6.2], action: "walking", expression: "happiness" },
    { id: "kingdom_citizen", position: [2.4, 0, 10.5], action: "idle_breathing", expression: "happiness" },
  ];
  const vfx: Partial<VfxConfig>[] = [
    { type: "flower_petals", origin: [0, 4.5, 4.0], spread: [12, 5, 16], count: 55, color: "#FFF2D9" },
  ];
  return <RemotionKaelStage environmentId="sun_kingdom_city" lightingPreset="royal_golden_morning" actors={actors} cameraKeys={camKeys} vfxConfigs={vfx} />;
};

/** Test 5 (8s / 240f): Characters under all 8 lighting presets (30 frames per preset) */
export const TechTest5_LightingComparison: React.FC = () => {
  const f = useCurrentFrame();
  const idx = Math.min(LIGHTING_PRESET_IDS.length - 1, Math.floor(f / 30));
  const preset = LIGHTING_PRESET_IDS[idx];
  const actors: SceneActorConfig[] = [
    { id: "queen", position: [-0.42, 0, 0.25], action: "idle_breathing", expression: "neutral" },
    { id: "royal_maid", position: [0.42, 0, 0.25], action: "holding_baby", expression: "determination" },
    { id: "kael_baby", position: [0, 0, 0], action: "idle_breathing", expression: "neutral", attachToActorIndex: 1, poseOverrides: { view: "three_quarter" } },
  ];
  const camKeys: CameraKeyframe[] = [
    { frame: 0, pos: [0, 1.38, 4.25], look: [0, 1.0, 0.25], fov: 40, dofStrength: 4, focusDist: 4.0 },
  ];
  return <RemotionKaelStage environmentId="royal_nursery" lightingPreset={preset} actors={actors} cameraKeys={camKeys} />;
};

/** Test 6 (5s / 150f): Kael's supernatural shadow effect */
export const TechTest6_KaelSupernaturalShadow: React.FC = () => {
  const f = useCurrentFrame();
  const glowRamp = Math.min(1, f / 60);
  const camKeys: CameraKeyframe[] = [
    { frame: 0, pos: [0.06, 1.20, 0.05], look: [0, 0.86, -1.48], fov: 36, dofStrength: 7, focusDist: 1.55 },
    { frame: 35, dur: 80, pos: [0.16, 1.12, -0.22], look: [0, 0.86, -1.48], fov: 34, rollDeg: 2.0, dofStrength: 9, focusDist: 1.28 },
  ];
  const actors: SceneActorConfig[] = [
    {
      id: "kael_baby",
      position: [0, 0.86, -1.48],
      action: "idle_breathing",
      expression: f > 55 ? "anger" : "shock",
      poseOverrides: { eyeGlow: glowRamp, shadowAura: glowRamp, view: "front" },
    },
  ];
  const vfx: Partial<VfxConfig>[] = [
    { type: "living_shadows", origin: [0, 0.88, -1.48], spread: [1.1, 1.1, 0.7], count: 36, intensity: 0.45 + glowRamp * 1.1, color: "#30234D" },
    { type: "divine_energy", origin: [0, 0.90, -1.48], spread: [0.9, 0.9, 0.6], count: 28, intensity: glowRamp * 1.15, color: "#D8AE50" },
    { type: "magical_particles", origin: [0, 0.96, -1.48], spread: [2.2, 1.6, 1.8], count: 44, color: "#FFE184" },
  ];
  return <RemotionKaelStage environmentId="royal_nursery" lightingPreset="dark_supernatural" actors={actors} cameraKeys={camKeys} vfxConfigs={vfx} />;
};
