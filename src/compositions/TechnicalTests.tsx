/**
 * Remotion Phase 0.6 Mandatory Technical Test Compositions (+ Preserved Phase 0.5 Compositions).
 * All 8 Phase 0.6 Tests render cleanly at 720x1280 @ 30 FPS (1080x1920 selected QA frames),
 * vertical 9:16, zero watermark/captions/text overlays.
 */
import React, { useCallback, useEffect, useRef, useState } from "react";
import { AbsoluteFill, continueRender, delayRender, getInputProps, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { StageInner, type SceneActorConfig } from "../viewer/KaelSceneCanvas";
import { LIGHTING_PRESET_IDS, type LightingPresetId } from "../lighting/presets";
import type { EnvironmentId } from "../environments/registry";
import type { CameraKeyframe } from "../camera/cameraGrammar";
import type { VfxConfig } from "../effects/vfxSystem";
import { evaluateMaidEmotionalTimeline } from "../animation/actionLibrary";
import type { CharacterId } from "../characters/types";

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

const smooth01 = (x: number) => {
  const t = Math.max(0, Math.min(1, x));
  return t * t * (3 - 2 * t);
};

/** ========================================================================
 *  PHASE 0.6 MANDATORY TECHNICAL TESTS (TEST 01 - TEST 08)
 *  ======================================================================== */

/** TEST 01 (6s / 180f): Queen looking down at Kael, smiling, blinking & gently comforting him */
export const Phase06_Test01_QueenAndKael: React.FC = () => {
  const f = useCurrentFrame();
  const t = f / 30;
  // Natural double blink around f=52 and f=134
  const blinkEnv =
    f >= 49 && f <= 55
      ? Math.sin(((f - 49) / 6) * Math.PI)
      : f >= 132 && f <= 138
      ? Math.sin(((f - 132) / 6) * Math.PI)
      : 0;
  const kLookDown = smooth01((t - 0.5) / 1.4);
  const camKeys: CameraKeyframe[] = [
    { frame: 0, pos: [-0.34, 1.52, 3.05], look: [0.0, 1.18, 0.35], fov: 36, dofStrength: 8, focusDist: 2.7 },
    { frame: 35, dur: 95, pos: [0.20, 1.46, 2.48], look: [0.0, 1.24, 0.35], fov: 35, dofStrength: 10, focusDist: 2.13 },
  ];
  const actors: SceneActorConfig[] = [
    {
      id: "queen",
      position: [0.0, 0.0, 0.35],
      action: "comforting_baby",
      expression: t > 2.2 ? "happiness" : "gentle_smile",
      poseOverrides: {
        lookPitchDeg: 6 + kLookDown * 12,
        lookY: 0.15 + kLookDown * 0.25,
        blink: blinkEnv,
      },
    },
    {
      id: "kael_baby",
      position: [0.0, 0.0, 0.0],
      action: "idle_breathing",
      expression: "happiness",
      attachToActorIndex: 0,
      poseOverrides: { view: "three_quarter_right" },
    },
  ];
  const vfx: Partial<VfxConfig>[] = [
    { type: "golden_sunlight", origin: [0.2, 2.2, 1.2], intensity: 0.72, color: "#FFE8B0" },
    { type: "floating_dust", origin: [0, 1.5, 0.6], spread: [3.2, 2.2, 2.5], count: 40, intensity: 0.42, color: "#FFF4D4" },
  ];
  return <RemotionKaelStage environmentId="royal_nursery" lightingPreset="soft_royal_interior" actors={actors} cameraKeys={camKeys} vfxConfigs={vfx} />;
};

/** TEST 02 (6s / 180f): Maid progressive emotional acting (happy -> confusion -> shock -> fear -> grief) */
export const Phase06_Test02_MaidEmotionalActing: React.FC = () => {
  const f = useCurrentFrame();
  const t = f / 30;
  const emo = evaluateMaidEmotionalTimeline(t);
  const camKeys: CameraKeyframe[] = [
    { frame: 0, pos: [0.18, 1.45, 2.30], look: [0, 1.28, 0], fov: 35, dofStrength: 9, focusDist: 2.30 },
    { frame: 48, dur: 65, pos: [0.0, 1.44, 1.72], look: [0, 1.32, 0], fov: 32, rollDeg: -1.8, dofStrength: 12, focusDist: 1.72 },
  ];
  const actors: SceneActorConfig[] = [
    {
      id: "royal_maid",
      position: [0, 0, 0],
      action: "idle_breathing",
      expression: emo.expression,
      poseOverrides: {
        view: "three_quarter_right",
        facial: emo.facial,
        headTiltDeg: emo.headTiltDeg,
        lookPitchDeg: emo.lookPitchDeg,
        lookX: emo.lookX,
        lookY: emo.lookY,
        armLDeg: emo.armLDeg,
        forearmLDeg: emo.forearmLDeg,
        armRDeg: emo.armRDeg,
        forearmRDeg: emo.forearmRDeg,
        tearsIntensity: emo.tearsIntensity,
        trembleOffset: emo.trembleOffset,
        bobY: emo.bobY,
      },
    },
  ];
  return (
    <RemotionKaelStage
      environmentId="royal_nursery"
      lightingPreset={t < 1.8 ? "royal_golden_morning" : t < 3.6 ? "soft_royal_interior" : "candlelit_bedroom"}
      actors={actors}
      cameraKeys={camKeys}
    />
  );
};

/** TEST 03 (6s / 180f): Commander walking naturally toward camera with foreshortened strides & planted feet */
export const Phase06_Test03_CommanderWalking: React.FC = () => {
  const f = useCurrentFrame();
  const t = f / 30;
  const camKeys: CameraKeyframe[] = [
    { frame: 0, pos: [0.30, 1.48, 4.4], look: [0, 1.15, -2.0], fov: 38, dofStrength: 6, focusDist: 6.4 },
    { frame: 15, dur: 150, pos: [-0.22, 1.42, 7.2], look: [0, 1.18, 2.2], fov: 36, dofStrength: 8, focusDist: 5.0 },
  ];
  const actors: SceneActorConfig[] = [
    {
      id: "royal_commander",
      position: [0, 0, -2.8],
      action: "walking",
      walkHeading: "toward",
      walkSpeedScale: 0.92,
      expression: t > 3.2 ? "sinister_smile" : "suspicion",
      poseOverrides: { view: "three_quarter_right" },
    },
  ];
  const vfx: Partial<VfxConfig>[] = [
    { type: "floating_dust", origin: [0, 1.6, 0], spread: [3.2, 2.4, 8.0], count: 44, intensity: 0.42, color: "#FFE0BA" },
  ];
  return <RemotionKaelStage environmentId="palace_corridor" lightingPreset="dramatic_sunset" actors={actors} cameraKeys={camKeys} vfxConfigs={vfx} />;
};

/** TEST 04 (8s / 240f): Queen carefully hands Kael to Maid with coordinated wrist/forearm sockets */
export const Phase06_Test04_CharacterHandover: React.FC = () => {
  const f = useCurrentFrame();
  const t = f / 30;
  // 0..2.2s: Queen comforts & turns gaze to Maid
  // 2.2..4.4s: Queen extends arms (cradleExtend 0->1), Maid reaches forward (reachExtend 0->1)
  // 3.5..5.1s: Baby Kael transitions smoothly from Queen's wrist/forearm socket (0) to Maid's (1)
  // 5.1..8.0s: Maid draws Kael tightly against chest (cradleExtend 1->0)
  const kQueenExtend = smooth01((t - 2.0) / 1.4) * (1 - smooth01((t - 5.2) / 1.0));
  const kMaidReach = smooth01((t - 2.2) / 1.2);
  const kHandoverAlpha = smooth01((t - 3.4) / 1.4);
  const kMaidDrawIn = smooth01((t - 4.8) / 1.3);
  const maidHasBaby = t >= 4.25;

  const camKeys: CameraKeyframe[] = [
    { frame: 0, pos: [0.0, 1.48, 4.18], look: [0.02, 1.18, 0.25], fov: 40, dofStrength: 7, focusDist: 3.9 },
    { frame: 60, dur: 90, pos: [0.02, 1.44, 3.68], look: [0.04, 1.20, 0.25], fov: 38, dofStrength: 9, focusDist: 3.45 },
  ];

  const queenPosX = -0.38 + kQueenExtend * 0.08;
  const maidPosX = 0.44 - kMaidReach * 0.08;

  const actors: SceneActorConfig[] = [
    {
      id: "queen",
      position: [queenPosX, 0, 0.25],
      action: maidHasBaby ? "idle_breathing" : "holding_baby",
      expression: t < 3.0 ? "sadness" : "weakness",
      poseOverrides: {
        view: "three_quarter_right",
        cradleMode: !maidHasBaby,
        cradleExtend: maidHasBaby ? 0 : kQueenExtend,
        reachExtend: 0,
        armLDeg: maidHasBaby ? lerpAngle(10, 6, kMaidDrawIn) : 8,
        forearmLDeg: maidHasBaby ? lerpAngle(-40, -10, kMaidDrawIn) : -10,
        armRDeg: maidHasBaby ? lerpAngle(-18, -6, kMaidDrawIn) : -8,
        forearmRDeg: maidHasBaby ? lerpAngle(42, 10, kMaidDrawIn) : 10,
        lookPitchDeg: maidHasBaby ? 6 : 12,
        torsoTiltDeg: kQueenExtend * 4.5,
      },
    },
    {
      id: "royal_maid",
      position: [maidPosX, 0, 0.28],
      action: maidHasBaby ? "holding_baby" : "idle_breathing",
      expression: t < 3.5 ? "desperation" : "determination",
      poseOverrides: {
        view: "three_quarter_left",
        cradleMode: maidHasBaby,
        cradleExtend: maidHasBaby ? 1 - kMaidDrawIn : 0,
        reachExtend: maidHasBaby ? 0 : kMaidReach,
        lookPitchDeg: 10,
        torsoTiltDeg: -kMaidReach * 3.5 * (1 - kMaidDrawIn),
        tearsIntensity: 0.65,
      },
    },
    {
      id: "kael_baby",
      position: [0, 0, 0],
      action: "idle_breathing",
      expression: "neutral",
      attachToActorIndex: 0,
      attachBlendToActorIndex: 1,
      attachBlendAlpha: kHandoverAlpha,
      poseOverrides: { view: "three_quarter_right" },
    },
  ];
  return <RemotionKaelStage environmentId="royal_nursery" lightingPreset="soft_royal_interior" actors={actors} cameraKeys={camKeys} />;
};

function lerpAngle(a: number, b: number, t: number) {
  return a + (b - a) * Math.max(0, Math.min(1, t));
}

/** TEST 05 (8s / 240f): Populated Sun Kingdom cinematic establishing glide */
export const Phase06_Test05_SunKingdom: React.FC = () => {
  const camKeys: CameraKeyframe[] = [
    { frame: 0, pos: [2.2, 5.4, 22.5], look: [0.0, 3.4, -6.0], fov: 42, dofStrength: 0, focusDist: 22 },
    { frame: 20, dur: 110, pos: [-1.1, 3.6, 9.0], look: [0.0, 3.2, -14.0], fov: 39, dofStrength: 3, focusDist: 16 },
    { frame: 135, dur: 95, pos: [0.6, 2.9, -1.8], look: [0.0, 4.4, -24.0], fov: 38, dofStrength: 4, focusDist: 18 },
  ];
  const actors: SceneActorConfig[] = [
    { id: "royal_guard", position: [-1.5, 0, 2.2], action: "idle_breathing", expression: "determination" },
    { id: "royal_guard", position: [1.5, 0, 2.2], action: "idle_breathing", expression: "determination" },
    { id: "royal_guard", position: [-1.6, 0, -18.5], action: "idle_breathing", expression: "determination" },
    { id: "royal_guard", position: [1.6, 0, -18.5], action: "idle_breathing", expression: "determination" },
    { id: "kingdom_citizen", position: [-2.4, 0, 6.2], action: "walking", walkHeading: "toward", walkSpeedScale: 0.72, expression: "happiness" },
    { id: "kingdom_citizen", position: [2.4, 0, 10.2], action: "idle_breathing", expression: "gentle_smile" },
    { id: "kingdom_citizen", position: [-2.2, 0, -9.5], action: "idle_breathing", expression: "happiness" },
    { id: "royal_messenger", position: [1.9, 0, 14.0], action: "walking", walkHeading: "away", walkSpeedScale: 0.85, expression: "neutral" },
  ];
  const vfx: Partial<VfxConfig>[] = [
    { type: "flower_petals", origin: [0, 4.5, 4.0], spread: [12, 5, 16], count: 48, color: "#FFF2D9" },
  ];
  return <RemotionKaelStage environmentId="sun_kingdom_city" lightingPreset="royal_golden_morning" actors={actors} cameraKeys={camKeys} vfxConfigs={vfx} />;
};

/** TEST 06 (8s / 240f): 6 Cinematic Lighting Conditions (daylight, candlelight, sunset, moonlight, firelight, supernatural) */
export const Phase06_Test06_CinematicLighting: React.FC = () => {
  const f = useCurrentFrame();
  const PRESET_SEQ: LightingPresetId[] = [
    "celebration_daylight",
    "candlelit_bedroom",
    "dramatic_sunset",
    "cold_moonlight",
    "burning_kingdom",
    "dark_supernatural",
  ];
  const idx = Math.min(PRESET_SEQ.length - 1, Math.floor(f / 40));
  const preset = PRESET_SEQ[idx];
  const actors: SceneActorConfig[] = [
    { id: "queen", position: [-0.44, 0, 0.25], action: "idle_breathing", expression: "neutral" },
    { id: "royal_maid", position: [0.44, 0, 0.25], action: "holding_baby", expression: "determination" },
    { id: "kael_baby", position: [0, 0, 0], action: "idle_breathing", expression: "neutral", attachToActorIndex: 1, poseOverrides: { view: "three_quarter_right" } },
  ];
  const camKeys: CameraKeyframe[] = [
    { frame: 0, pos: [0, 1.40, 4.25], look: [0, 1.05, 0.25], fov: 40, dofStrength: 4, focusDist: 4.0 },
  ];
  return <RemotionKaelStage environmentId="royal_nursery" lightingPreset={preset} actors={actors} cameraKeys={camKeys} />;
};

/** TEST 07 (6s / 180f): Kael's Supernatural Awakening — crisp eyes & golden pupils with living black shadow wisps */
export const Phase06_Test07_SupernaturalAwakening: React.FC = () => {
  const f = useCurrentFrame();
  const t = f / 30;
  // 0..1.4s asleep; 1.4..2.4s lids part; 2.4..6.0s golden eye ignition + living black shadow tentacles
  const eyeOpenProgress = smooth01((t - 1.3) / 1.0);
  const blinkClosed = 1.0 - eyeOpenProgress;
  const auraRamp = smooth01((t - 1.0) / 2.2);
  const eyeGlowRamp = smooth01((t - 2.0) / 1.8);

  const camKeys: CameraKeyframe[] = [
    { frame: 0, pos: [0.06, 1.22, 0.08], look: [0, 0.86, -1.48], fov: 36, dofStrength: 7, focusDist: 1.56 },
    { frame: 45, dur: 105, pos: [0.14, 1.12, -0.24], look: [0, 0.86, -1.48], fov: 33, rollDeg: 1.8, dofStrength: 10, focusDist: 1.25 },
  ];
  const actors: SceneActorConfig[] = [
    {
      id: "kael_baby",
      position: [0, 0.86, -1.48],
      action: "idle_breathing",
      expression: t > 2.8 ? "determination" : t > 1.8 ? "shock" : "neutral",
      poseOverrides: {
        view: "front",
        blink: blinkClosed,
        eyeGlow: eyeGlowRamp,
        shadowAura: auraRamp,
      },
    },
  ];
  const vfx: Partial<VfxConfig>[] = [
    { type: "living_shadows", origin: [0, 0.88, -1.52], spread: [1.2, 1.1, 0.6], count: 32, intensity: 0.4 + auraRamp * 0.85, color: "#1C132E" },
    { type: "divine_energy", origin: [0, 0.90, -1.50], spread: [1.0, 0.9, 0.5], count: 22, intensity: eyeGlowRamp * 0.72, color: "#D8AE50" },
    { type: "floating_dust", origin: [0, 0.96, -1.48], spread: [2.2, 1.6, 1.8], count: 32, intensity: 0.35, color: "#9F84E8" },
  ];
  return <RemotionKaelStage environmentId="royal_nursery" lightingPreset="dark_supernatural" actors={actors} cameraKeys={camKeys} vfxConfigs={vfx} />;
};

/** TEST 08 (8s / 240f): Authored Multi-View Character Turnaround across Queen, Maid, Commander & Baby Kael */
export const Phase06_Test08_CharacterTurnaround: React.FC = () => {
  const f = useCurrentFrame();
  const CAST: CharacterId[] = ["queen", "royal_maid", "royal_commander", "kael_baby"];
  const idx = Math.min(3, Math.floor(f / 60));
  const localT = (f % 60) / 60; // 0..1 across 2 seconds per character
  const theta = localT * Math.PI * 2;
  const charId = CAST[idx];
  const radius = charId === "kael_baby" ? 1.75 : 2.95;
  const camY = charId === "kael_baby" ? 0.68 : 1.15;
  const lookY = charId === "kael_baby" ? 0.34 : 0.96;

  const camKeys: CameraKeyframe[] = [
    {
      frame: 0,
      pos: [Math.sin(theta) * radius, camY, Math.cos(theta) * radius],
      look: [0, lookY, 0],
      fov: 38,
      dofStrength: 0,
      focusDist: radius,
    },
  ];
  const actors: SceneActorConfig[] = [
    {
      id: charId,
      position: [0, charId === "kael_baby" ? 0.32 : 0, 0],
      action: "idle_breathing",
      expression: charId === "royal_commander" ? "determination" : "gentle_smile",
    },
  ];
  return <RemotionKaelStage environmentId="royal_nursery" lightingPreset="celebration_daylight" actors={actors} cameraKeys={camKeys} />;
};

/** ========================================================================
 *  PRESERVED PHASE 0.5 COMPOSITIONS (Backward Compatibility)
 *  ======================================================================== */
export const TechTest1_QueenHoldingKael = Phase06_Test01_QueenAndKael;
export const TechTest2_MaidHappinessToFear = Phase06_Test02_MaidEmotionalActing;
export const TechTest3_CommanderCorridor = Phase06_Test03_CommanderWalking;
export const TechTest4_SunKingdomFlythrough = Phase06_Test05_SunKingdom;
export const TechTest5_LightingComparison: React.FC = () => {
  const f = useCurrentFrame();
  const idx = Math.min(LIGHTING_PRESET_IDS.length - 1, Math.floor(f / 30));
  const preset = LIGHTING_PRESET_IDS[idx];
  const actors: SceneActorConfig[] = [
    { id: "queen", position: [-0.42, 0, 0.25], action: "idle_breathing", expression: "neutral" },
    { id: "royal_maid", position: [0.42, 0, 0.25], action: "holding_baby", expression: "determination" },
    { id: "kael_baby", position: [0, 0, 0], action: "idle_breathing", expression: "neutral", attachToActorIndex: 1, poseOverrides: { view: "three_quarter" } },
  ];
  const camKeys: CameraKeyframe[] = [{ frame: 0, pos: [0, 1.38, 4.25], look: [0, 1.0, 0.25], fov: 40, dofStrength: 4, focusDist: 4.0 }];
  return <RemotionKaelStage environmentId="royal_nursery" lightingPreset={preset} actors={actors} cameraKeys={camKeys} />;
};
export const TechTest6_KaelSupernaturalShadow = Phase06_Test07_SupernaturalAwakening;
