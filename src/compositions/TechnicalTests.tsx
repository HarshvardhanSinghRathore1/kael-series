/**
 * Remotion Technical Quality Assurance Compositions (Stage 6 & 8).
 * These are technical asset tests only (NOT Episode 1).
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
  dofStrength = 7.0,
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
      // Wait 2 animation frames after GLB + SVG textures finish so WebGL paints cleanly before still capture
      requestAnimationFrame(() => requestAnimationFrame(() => continueRender(handle)));
    }
  }, [handle]);

  // Safety timeout so render never hangs even if an optional resource stalls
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
        camera={{ fov: 38, near: 0.15, far: 1200, position: [0, 1.7, 4.4] }}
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

/** Test 1: Queen holding baby Kael inside the Royal Nursery */
export const TechTest1_QueenHoldingKael: React.FC = () => {
  const f = useCurrentFrame();
  const camKeys: CameraKeyframe[] = [
    { frame: 0, pos: [-0.45, 1.58, 3.2], look: [0.0, 1.15, 0.35], fov: 36, dofStrength: 9, focusDist: 2.9 },
    { frame: 30, dur: 45, pos: [0.22, 1.48, 2.35], look: [0.0, 1.18, 0.35], fov: 34, dofStrength: 11, focusDist: 2.0 },
  ];
  const actors: SceneActorConfig[] = [
    { id: "queen", position: [0.0, 0.0, 0.35], action: "comforting_baby", expression: f > 45 ? "sadness" : "happiness" },
    {
      id: "kael_baby",
      position: [0.02, 0.14, 0.08],
      action: "idle_breathing",
      expression: "happiness",
      attachToActorIndex: 0,
      poseOverrides: { torsoTiltDeg: -38, view: "three_quarter" },
    },
  ];
  const vfx: Partial<VfxConfig>[] = [
    { type: "golden_sunlight", origin: [0.2, 2.2, 1.2], intensity: 0.85, color: "#FFE5A3" },
    { type: "floating_dust", origin: [0, 1.5, 0.6], spread: [3.2, 2.2, 2.5], count: 48, intensity: 0.55, color: "#FFF2C9" },
  ];
  return <RemotionKaelStage environmentId="royal_nursery" lightingPreset="soft_royal_interior" actors={actors} cameraKeys={camKeys} vfxConfigs={vfx} />;
};

/** Test 2: Maid Elena transitioning from happiness to fear */
export const TechTest2_MaidHappinessToFear: React.FC = () => {
  const f = useCurrentFrame();
  // Blink cleanly around frame 44-47 to mask expression swap
  const blink = f >= 43 && f <= 47 ? 1.0 : 0.0;
  const expr = f < 45 ? "happiness" : f < 62 ? "shock" : "fear";
  const action = f < 45 ? "idle_breathing" : "trembling";
  const camKeys: CameraKeyframe[] = [
    { frame: 0, pos: [0.18, 1.46, 2.15], look: [0, 1.32, 0], fov: 34, dofStrength: 12, focusDist: 2.15 },
    { frame: 45, dur: 24, pos: [0.0, 1.44, 1.65], look: [0, 1.34, 0], fov: 32, rollDeg: -2.2, dofStrength: 14, focusDist: 1.65 },
  ];
  const actors: SceneActorConfig[] = [
    { id: "royal_maid", position: [0, 0, 0], action, expression: expr, poseOverrides: { blink, view: "three_quarter" } },
  ];
  return <RemotionKaelStage environmentId="royal_nursery" lightingPreset={f < 45 ? "royal_golden_morning" : "candlelit_bedroom"} actors={actors} cameraKeys={camKeys} />;
};

/** Test 3: Commander Vaelen walking through a palace corridor */
export const TechTest3_CommanderCorridor: React.FC = () => {
  const f = useCurrentFrame();
  const camKeys: CameraKeyframe[] = [
    { frame: 0, pos: [0.35, 1.52, 4.8], look: [0, 1.25, 0], fov: 38, dofStrength: 8, focusDist: 4.5 },
    { frame: 30, dur: 50, pos: [-0.25, 1.48, 2.6], look: [0, 1.25, -1.2], fov: 36, dofStrength: 10, focusDist: 3.4 },
  ];
  const actors: SceneActorConfig[] = [
    { id: "royal_commander", position: [0, 0, -2.5], action: "walking", expression: f > 50 ? "sinister_smile" : "suspicion" },
  ];
  const vfx: Partial<VfxConfig>[] = [
    { type: "floating_dust", origin: [0, 1.6, 0], spread: [3.2, 2.4, 8.0], count: 48, color: "#FFCFA3" },
  ];
  return <RemotionKaelStage environmentId="palace_corridor" lightingPreset="dramatic_sunset" actors={actors} cameraKeys={camKeys} vfxConfigs={vfx} />;
};

/** Test 4: Camera moving through the Sun Kingdom */
export const TechTest4_SunKingdomFlythrough: React.FC = () => {
  const camKeys: CameraKeyframe[] = [
    { frame: 0, pos: [0.0, 4.6, 20.0], look: [0.0, 3.2, -4.0], fov: 42, dofStrength: 0, focusDist: 18 },
    { frame: 10, dur: 75, pos: [1.8, 3.0, 5.5], look: [0.0, 3.5, -12.0], fov: 38, dofStrength: 4, focusDist: 14 },
  ];
  const actors: SceneActorConfig[] = [
    { id: "royal_guard", position: [-1.4, 0, 2.5], action: "idle_breathing", expression: "determination" },
    { id: "royal_guard", position: [1.4, 0, 2.5], action: "idle_breathing", expression: "determination" },
    { id: "kingdom_citizen", position: [-2.8, 0, 7.2], action: "walking", expression: "happiness" },
  ];
  const vfx: Partial<VfxConfig>[] = [
    { type: "flower_petals", origin: [0, 4.5, 4.0], spread: [12, 5, 16], count: 55, color: "#FFF0D6" },
  ];
  return <RemotionKaelStage environmentId="sun_kingdom_city" lightingPreset="royal_golden_morning" actors={actors} cameraKeys={camKeys} vfxConfigs={vfx} />;
};

/** Test 5: Characters under all 8 lighting presets (cycles every 15 frames or via inputProps) */
export const TechTest5_LightingComparison: React.FC = () => {
  const f = useCurrentFrame();
  const idx = Math.min(LIGHTING_PRESET_IDS.length - 1, Math.floor(f / 15));
  const preset = LIGHTING_PRESET_IDS[idx];
  const actors: SceneActorConfig[] = [
    { id: "queen", position: [-0.42, 0, 0.25], action: "idle_breathing", expression: "neutral" },
    { id: "royal_maid", position: [0.42, 0, 0.25], action: "holding_baby", expression: "determination" },
    { id: "kael_baby", position: [0.02, 0.14, 0.08], action: "idle_breathing", expression: "neutral", attachToActorIndex: 1, poseOverrides: { torsoTiltDeg: -38, view: "three_quarter" } },
  ];
  const camKeys: CameraKeyframe[] = [
    { frame: 0, pos: [0, 1.38, 4.25], look: [0, 1.0, 0.25], fov: 40, dofStrength: 4, focusDist: 4.0 },
  ];
  return <RemotionKaelStage environmentId="royal_nursery" lightingPreset={preset} actors={actors} cameraKeys={camKeys} />;
};

/** Test 6: Kael's supernatural shadow effect */
export const TechTest6_KaelSupernaturalShadow: React.FC = () => {
  const f = useCurrentFrame();
  const glowRamp = Math.min(1, f / 35);
  const camKeys: CameraKeyframe[] = [
    { frame: 0, pos: [0.08, 1.15, -0.20], look: [0, 0.72, -1.55], fov: 36, dofStrength: 8, focusDist: 1.42 },
    { frame: 20, dur: 45, pos: [0.18, 1.05, -0.52], look: [0, 0.72, -1.55], fov: 34, rollDeg: 2.2, dofStrength: 10, focusDist: 1.10 },
  ];
  const actors: SceneActorConfig[] = [
    {
      id: "kael_baby",
      position: [0, 0.72, -1.55],
      action: "idle_breathing",
      expression: f > 30 ? "anger" : "shock",
      poseOverrides: { eyeGlow: glowRamp, shadowAura: glowRamp, view: "front" },
    },
  ];
  const vfx: Partial<VfxConfig>[] = [
    { type: "living_shadows", origin: [0, 0.75, -1.55], spread: [1.1, 1.1, 0.7], count: 36, intensity: 0.45 + glowRamp * 1.1, color: "#30234D" },
    { type: "divine_energy", origin: [0, 0.78, -1.55], spread: [0.9, 0.9, 0.6], count: 28, intensity: glowRamp * 1.15, color: "#D8AE50" },
    { type: "magical_particles", origin: [0, 0.85, -1.55], spread: [2.2, 1.6, 1.8], count: 44, color: "#FFE184" },
  ];
  return <RemotionKaelStage environmentId="royal_nursery" lightingPreset="dark_supernatural" actors={actors} cameraKeys={camKeys} vfxConfigs={vfx} />;
};
