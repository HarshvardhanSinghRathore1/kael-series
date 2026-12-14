/**
 * Core 2.5D Three.js + Postprocessing Stage Renderer for KAEL.
 * Shared by both the Interactive Asset Gallery Viewer and Remotion Technical Tests.
 * Post-processing chain:
 *   InkPass (world layer 0) -> LensBlur (pre + main) -> Bloom (HDR > threshold) -> NEUTRAL ToneMapping -> GradeEffect
 */
import React, { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import { BlendFunction, BloomEffect, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";

import { initColorManagement } from "../lighting/palette";
import { LIGHTING_PRESETS, type LightingPresetId } from "../lighting/presets";
import { KaelLightingRig } from "../lighting/lightingRig";
import { InkPass, NOINK_LAYER } from "../shaders/inkPass";
import { LensBlur } from "../shaders/lensBlur";
import { GradeEffect } from "../shaders/gradeEffect";
import { KAEL_CHAR_GLOBAL_UNIFORMS } from "../shaders/kaelCharacterShader";
import { loadKaelGLB } from "../asset-loader/gltfLoader";
import { KaelCharacterRig3D, getCharacterCacheStats, whenAllCharacterTexturesReady } from "../characters/characterRig3D";
import type { CharacterPoseState, WalkHeading } from "../characters/poseTypes";
import type { CharacterId, ExpressionId, ViewAngle } from "../characters/types";
import { evaluateAction, type ActionId } from "../animation/actionLibrary";
import { ENVIRONMENT_SPECS, type EnvironmentId, type SceneVariant, VARIANT_TO_LIGHTING } from "../environments/registry";
import { evaluateCameraTrack, type CameraKeyframe } from "../camera/cameraGrammar";
import { KaelVfxLayer, type VfxConfig } from "../effects/vfxSystem";

export interface SceneActorConfig {
  id: CharacterId;
  position: [number, number, number];
  yawRad?: number;
  action?: ActionId;
  expression?: ExpressionId;
  forcedView?: ViewAngle;
  poseOverrides?: Partial<CharacterPoseState>;
  /** Attach baby to another actor's cradle anchor by index */
  attachToActorIndex?: number;
  /** Optional second holder index + blend [0..1] for seamless handover transitions */
  attachBlendToActorIndex?: number;
  attachBlendAlpha?: number;
  /** Direction-aware walking heading & speed */
  walkHeading?: WalkHeading;
  walkSpeedScale?: number;
  walkDebug?: boolean;
}

export interface KaelStageProps {
  mode: "environment" | "character" | "prop";
  environmentId?: EnvironmentId;
  sceneVariant?: SceneVariant;
  propGlbUrl?: string;
  actors?: SceneActorConfig[];
  lightingPreset: LightingPresetId;
  timeSec: number;
  cameraKeys?: CameraKeyframe[];
  interactiveOrbit?: boolean;
  transparentBg?: boolean;
  inkStrength?: number;
  shadowIntensity?: number;
  dofStrength?: number;
  dofFocusDist?: number;
  gradeStrength?: number;
  exposure?: number;
  vfxConfigs?: Partial<VfxConfig>[];
  width?: number;
  height?: number;
  canvasRefOut?: React.MutableRefObject<HTMLCanvasElement | null>;
  onReady?: () => void;
}

export const StageInner: React.FC<Omit<KaelStageProps, "width" | "height" | "canvasRefOut">> = ({
  mode,
  environmentId = "royal_nursery",
  sceneVariant,
  propGlbUrl,
  actors = [],
  lightingPreset,
  timeSec,
  cameraKeys,
  interactiveOrbit = false,
  transparentBg = false,
  inkStrength = 1.0,
  shadowIntensity = 1.0,
  dofStrength = 6.0,
  dofFocusDist = 4.5,
  gradeStrength,
  exposure,
  vfxConfigs = [],
  onReady,
}) => {
  const { gl, scene, camera, size } = useThree();
  const rootGroup = useMemo(() => new THREE.Group(), []);
  const rig = useMemo(() => new KaelLightingRig(2048), []);
  const orbitRef = useRef<OrbitControls | null>(null);
  const envGroupRef = useRef<THREE.Group | null>(null);
  const propGroupRef = useRef<THREE.Group | null>(null);
  const actorRigsRef = useRef<KaelCharacterRig3D[]>([]);
  const vfxLayersRef = useRef<KaelVfxLayer[]>([]);
  const [loadedAssetKey, setLoadedAssetKey] = useState("");

  useEffect(() => {
    initColorManagement(gl);
    gl.shadowMap.enabled = true;
    gl.shadowMap.type = THREE.PCFSoftShadowMap;
    (camera as THREE.PerspectiveCamera).layers.enable(NOINK_LAYER);
  }, [gl, camera]);

  // Setup OrbitControls if interactive
  useEffect(() => {
    if (!interactiveOrbit) {
      orbitRef.current?.dispose();
      orbitRef.current = null;
      return;
    }
    const ctrl = new OrbitControls(camera, gl.domElement);
    ctrl.enableDamping = true;
    ctrl.dampingFactor = 0.08;
    ctrl.target.set(0, mode === "prop" ? 0.45 : 1.1, 0);
    ctrl.update();
    orbitRef.current = ctrl;
    return () => {
      ctrl.dispose();
      orbitRef.current = null;
    };
  }, [interactiveOrbit, camera, gl.domElement, mode]);

  // Load environment or prop GLB
  useEffect(() => {
    let cancelled = false;
    const url =
      mode === "environment"
        ? ENVIRONMENT_SPECS[environmentId].glbUrl
        : mode === "prop" && propGlbUrl
        ? propGlbUrl
        : "";

    if (envGroupRef.current) {
      rootGroup.remove(envGroupRef.current);
      envGroupRef.current = null;
    }
    if (propGroupRef.current) {
      rootGroup.remove(propGroupRef.current);
      propGroupRef.current = null;
    }

    if (!url) {
      // Minimal studio floor disc in character-only inspection mode (if not transparent)
      if (!transparentBg && mode === "character") {
        const disc = new THREE.Mesh(
          new THREE.CylinderGeometry(2.4, 2.4, 0.08, 40),
          new THREE.MeshLambertMaterial({ color: "#3D324A" })
        );
        disc.position.y = -0.04;
        disc.receiveShadow = true;
        const grp = new THREE.Group();
        grp.add(disc);
        envGroupRef.current = grp;
        rootGroup.add(grp);
      }
      setLoadedAssetKey(`${mode}:none`);
      whenAllCharacterTexturesReady().then(() => { if (!cancelled) onReady?.(); });
      return;
    }

    loadKaelGLB(url)
      .then(async (loaded) => {
        if (cancelled) return;
        if (mode === "prop") {
          // Center prop gracefully on inspection turntable
          const box = new THREE.Box3().setFromObject(loaded);
          const center = box.getCenter(new THREE.Vector3());
          loaded.position.set(-center.x, -box.min.y, -center.z);
          const maxDim = Math.max(box.getSize(new THREE.Vector3()).length(), 0.25);
          const scale = 1.6 / maxDim;
          loaded.scale.setScalar(scale);
          propGroupRef.current = loaded;
          rootGroup.add(loaded);
        } else {
          envGroupRef.current = loaded;
          rootGroup.add(loaded);
        }
        setLoadedAssetKey(`${mode}:${url}`);
        await whenAllCharacterTexturesReady();
        if (!cancelled) onReady?.();
      })
      .catch((err) => {
        console.error("Failed to load GLB", url, err);
        onReady?.();
      });

    return () => {
      cancelled = true;
    };
  }, [mode, environmentId, propGlbUrl, transparentBg, rootGroup]);

  // Rebuild actor rigs when actor list changes
  const actorSignature = JSON.stringify(actors.map((a) => [a.id, a.forcedView]));
  useEffect(() => {
    actorRigsRef.current.forEach((r) => {
      rootGroup.remove(r.root);
      r.dispose();
    });
    actorRigsRef.current = actors.map((a) => {
      const r = new KaelCharacterRig3D(
        a.id,
        { view: a.forcedView ?? "three_quarter", expression: a.expression ?? "neutral" },
        !a.forcedView
      );
      r.setFacingYaw(a.yawRad ?? 0);
      rootGroup.add(r.root);
      return r;
    });
  }, [actorSignature, rootGroup]);

  // Rebuild VFX layers when vfxConfigs change
  const vfxSig = JSON.stringify(vfxConfigs);
  useEffect(() => {
    vfxLayersRef.current.forEach((v) => {
      rootGroup.remove(v.root);
      v.dispose();
    });
    vfxLayersRef.current = vfxConfigs.map((cfg) => {
      const layer = new KaelVfxLayer(cfg);
      rootGroup.add(layer.root);
      return layer;
    });
  }, [vfxSig, rootGroup]);

  // Post-processing effects
  const fx = useMemo(() => {
    const cam = camera as THREE.PerspectiveCamera;
    const ink = new InkPass(scene, cam);
    const lens = new LensBlur({ maxCoC: 22, nearScale: 1.2 });
    const bloom = new BloomEffect({
      blendFunction: BlendFunction.ADD,
      intensity: 0.45,
      luminanceThreshold: 1.0,
      luminanceSmoothing: 0.25,
      mipmapBlur: true,
      levels: 5,
      radius: 0.6,
    });
    const tone = new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL });
    const grade = new GradeEffect();
    return { ink, lens, bloom, tone, grade };
  }, [scene, camera]);

  useEffect(() => () => {
    fx.ink.dispose();
    fx.lens.dispose();
    rig.dispose();
  }, [fx, rig]);

  // Apply deterministic pose, camera, lighting & uniforms each render/frame
  const applyFrameState = (tSec: number) => {
    const cam = camera as THREE.PerspectiveCamera;
    let activeFocus = dofFocusDist;
    let activeDof = dofStrength;

    if (cameraKeys && cameraKeys.length > 0 && !interactiveOrbit) {
      const bounds = mode === "environment" ? ENVIRONMENT_SPECS[environmentId]?.boundsMeters : undefined;
      const ev = evaluateCameraTrack(cameraKeys, tSec * 30, bounds);
      cam.position.copy(ev.pos);
      cam.lookAt(ev.look);
      cam.fov = ev.fov;
      cam.rotation.z += ev.rollRad;
      cam.updateProjectionMatrix();
      activeFocus = ev.focusDist;
      activeDof = ev.dofStrength;
    } else if (!interactiveOrbit) {
      if (mode === "environment") {
        const spec = ENVIRONMENT_SPECS[environmentId];
        cam.position.set(...spec.defaultCamPos);
        cam.lookAt(...spec.defaultCamLook);
      } else if (mode === "prop") {
        cam.position.set(1.6, 1.15, 2.1);
        cam.lookAt(0, 0.55, 0);
      } else {
        cam.position.set(0, 1.25, 2.75);
        cam.lookAt(0, 0.95, 0);
      }
      cam.updateProjectionMatrix();
    }

    const effPresetId = sceneVariant ? VARIANT_TO_LIGHTING[sceneVariant] : lightingPreset;
    const lookTarget = new THREE.Vector3(0, 1.0, 0);
    const frustumHalf = mode === "environment" && (environmentId === "sun_kingdom_city" || environmentId === "battlefield_forest" || environmentId === "escape_road_skyline") ? 20 : 8.5;
    const preset = rig.applyPreset(effPresetId, scene, cam.position, lookTarget, tSec, shadowIntensity, frustumHalf);

    if (transparentBg) {
      rig.skyMesh.visible = false;
      scene.fog = null;
      gl.setClearColor(0x000000, 0);
    } else {
      rig.skyMesh.visible = true;
      gl.setClearColor(preset.fogColor, 1);
    }

    gl.toneMappingExposure = exposure ?? preset.exposure;
    KAEL_CHAR_GLOBAL_UNIFORMS.uCharPx.value = Math.max(0.5, size.height / 1920);

    // Update actors & attachment sockets (supports seamless 2-actor baby handover)
    actors.forEach((a, idx) => {
      const charRig = actorRigsRef.current[idx];
      if (!charRig) return;
      charRig.setWalkDebug(!!a.walkDebug);
      const evaluated = evaluateAction(
        a.action ?? "idle_breathing",
        tSec,
        a.expression ?? "neutral",
        {
          ...(a.forcedView ? { view: a.forcedView } : {}),
          ...(a.poseOverrides ?? {}),
        },
        a.walkHeading ?? "three_quarter",
        a.walkSpeedScale ?? 1.0
      );
      if (a.attachToActorIndex !== undefined && actorRigsRef.current[a.attachToActorIndex]) {
        const holder = actorRigsRef.current[a.attachToActorIndex];
        const attach = holder.getCradleAttachment(cam.position);
        let targetPos = attach.position.clone();
        let targetTilt = attach.infantTiltDeg;
        if (
          a.attachBlendToActorIndex !== undefined &&
          a.attachBlendAlpha !== undefined &&
          actorRigsRef.current[a.attachBlendToActorIndex]
        ) {
          const holderB = actorRigsRef.current[a.attachBlendToActorIndex];
          const attachB = holderB.getCradleAttachment(cam.position);
          const alpha = Math.max(0, Math.min(1, a.attachBlendAlpha));
          targetPos.lerp(attachB.position, alpha);
          targetTilt = THREE.MathUtils.lerp(attach.infantTiltDeg, attachB.infantTiltDeg, alpha);
        }
        charRig.root.position.set(
          targetPos.x + a.position[0],
          targetPos.y + a.position[1] + evaluated.rootOffset[1],
          targetPos.z + a.position[2]
        );
        evaluated.pose.torsoTiltDeg = targetTilt;
      } else {
        charRig.root.position.set(
          a.position[0] + evaluated.rootOffset[0],
          a.position[1] + evaluated.rootOffset[1],
          a.position[2] + evaluated.rootOffset[2]
        );
      }
      charRig.applyPose(evaluated.pose);
      charRig.updateForCamera(cam.position, rig.sunDir);
    });

    // Subtle deterministic ambient motion for environment banners & distant birds
    if (envGroupRef.current) {
      let idx = 0;
      envGroupRef.current.traverse((obj) => {
        if (obj.name.includes("banner") || obj.name.endsWith("_cloth")) {
          obj.rotation.x = Math.sin(tSec * 2.4 + idx * 0.9) * 0.045;
          idx++;
        } else if (obj.name.startsWith("sky_bird")) {
          if (obj.userData.baseX === undefined) {
            obj.userData.baseX = obj.position.x;
            obj.userData.baseY = obj.position.y;
          }
          obj.position.y = (obj.userData.baseY as number) + Math.sin(tSec * 2.2 + idx) * 0.35;
          obj.position.x = (obj.userData.baseX as number) + Math.cos(tSec * 0.7 + idx * 1.3) * 1.4;
          idx++;
        }
      });
    }

    // Update VFX
    vfxLayersRef.current.forEach((v) => v.update(tSec, cam.position));

    // Update post FX uniforms
    fx.ink.setStrength(transparentBg ? 0 : inkStrength);
    fx.lens.focus = Math.max(0.3, activeFocus);
    fx.lens.cInf = transparentBg ? 0 : activeDof;
    fx.bloom.intensity = preset.bloomIntensity;
    fx.bloom.luminanceMaterial.threshold = preset.bloomThreshold;
    fx.grade.setParams(preset.grade, gradeStrength ?? (transparentBg ? 0 : preset.gradeStrength));
  };

  useFrame((_state, delta) => {
    orbitRef.current?.update();
    if (interactiveOrbit && mode === "prop" && propGroupRef.current) {
      propGroupRef.current.rotation.y += delta * 0.28;
    }
    applyFrameState(timeSec);
    if (typeof window !== "undefined") {
      let visibleMeshes = 0;
      let sceneTriangles = 0;
      scene.traverse((obj) => {
        const m = obj as THREE.Mesh & { isInstancedMesh?: boolean; isPoints?: boolean; count?: number };
        if (!m.visible || (!m.isMesh && !m.isPoints)) return;
        visibleMeshes += 1;
        const g = m.geometry;
        if (!g) return;
        const tri = g.index ? g.index.count / 3 : (g.attributes.position?.count ?? 0) / 3;
        sceneTriangles += Math.round(tri * (m.isInstancedMesh ? m.count ?? 1 : 1));
      });
      (window as unknown as { __KAEL_TELEMETRY?: unknown }).__KAEL_TELEMETRY = {
        visibleMeshes,
        sceneTriangles,
        geometries: gl.info.memory.geometries,
        textures: gl.info.memory.textures,
        cache: getCharacterCacheStats(),
      };
    }
  });

  // Ensure initial frame state runs synchronously for Remotion still captures
  applyFrameState(timeSec);

  return (
    <>
      <primitive object={rig.group} dispose={null} />
      <primitive object={rootGroup} dispose={null} />
      <EffectComposer multisampling={4}>
        <primitive object={fx.ink} dispose={null} />
        <primitive object={fx.lens.pre} dispose={null} />
        <primitive object={fx.lens.main} dispose={null} />
        <primitive object={fx.bloom} dispose={null} />
        <primitive object={fx.tone} dispose={null} />
        <primitive object={fx.grade} dispose={null} />
      </EffectComposer>
    </>
  );
};

export const KaelSceneCanvas: React.FC<KaelStageProps> = (props) => {
  const { width, height, canvasRefOut, transparentBg, ...rest } = props;
  const style: React.CSSProperties =
    width && height ? { width, height, position: "relative" } : { width: "100%", height: "100%", position: "relative" };

  return (
    <div style={style}>
      <Canvas
        shadows
        dpr={[1, 1.5]}
        gl={{
          antialias: false,
          alpha: true,
          preserveDrawingBuffer: true,
          powerPreference: "high-performance",
        }}
        camera={{ fov: 38, near: 0.15, far: 1200, position: [0, 1.7, 4.4] }}
        onCreated={({ gl }) => {
          if (canvasRefOut) canvasRefOut.current = gl.domElement;
        }}
        style={{ background: transparentBg ? "transparent" : "#172139" }}
      >
        <StageInner {...rest} transparentBg={transparentBg} />
      </Canvas>
    </div>
  );
};
