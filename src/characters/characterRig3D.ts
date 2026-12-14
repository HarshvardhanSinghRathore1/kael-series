/**
 * Articulated 2.5D Three.js Character Rig for KAEL (Phase 0.5).
 * Upgrades:
 *  - Bounded LRU GPU texture cache (evicts & disposes unused CanvasTextures to cap VRAM)
 *  - Pose-dependent infant attachment transform (derived from torso/arm/hand kinematics)
 *  - Alpha-tested directional silhouette cast shadows + subtle twin-foot contact AO (no big dark oval blob)
 *  - Optional foreground cradling-hand overlay mesh for realistic baby support occlusion
 */
import * as THREE from "three";
import { CHARACTER_SPECS } from "./bible";
import { buildCharacterSVG, buildForegroundCradleHandsSVG } from "./svgManhwaBuilder";
import { mergePose, type CharacterPoseState } from "./poseTypes";
import { createKaelCharacterMaterial } from "../shaders/kaelCharacterShader";
import { NOINK_LAYER } from "../shaders/inkPass";
import type { CharacterId, ViewAngle } from "./types";

const MAX_CACHED_TEXTURES = 96;

interface CacheEntry {
  tex: THREE.CanvasTexture;
  refs: number;
  lastUsed: number;
}

const TEXTURE_CACHE = new Map<string, CacheEntry>();
const PENDING_LOADS = new Set<Promise<void>>();
let cacheTick = 0;

export async function whenAllCharacterTexturesReady(): Promise<void> {
  while (PENDING_LOADS.size > 0) {
    await Promise.all(Array.from(PENDING_LOADS));
  }
}

function retainCacheKey(key: string) {
  const e = TEXTURE_CACHE.get(key);
  if (e) {
    e.refs += 1;
    e.lastUsed = ++cacheTick;
  }
}

function releaseCacheKey(key: string) {
  const e = TEXTURE_CACHE.get(key);
  if (e && e.refs > 0) e.refs -= 1;
}

function evictLRUIfNeeded() {
  if (TEXTURE_CACHE.size <= MAX_CACHED_TEXTURES) return;
  const candidates = Array.from(TEXTURE_CACHE.entries())
    .filter(([, entry]) => entry.refs <= 0)
    .sort((a, b) => a[1].lastUsed - b[1].lastUsed);
  while (TEXTURE_CACHE.size > MAX_CACHED_TEXTURES && candidates.length > 0) {
    const [oldKey, oldEntry] = candidates.shift()!;
    oldEntry.tex.dispose();
    TEXTURE_CACHE.delete(oldKey);
  }
}

export function clearCharacterTextureCache() {
  for (const [, entry] of TEXTURE_CACHE) entry.tex.dispose();
  TEXTURE_CACHE.clear();
}

export function getCharacterCacheStats() {
  return { count: TEXTURE_CACHE.size, max: MAX_CACHED_TEXTURES };
}

/** Subtle twin-foot grounding AO texture (soft warm-charcoal shadow directly beneath soles, never an oval blob). */
let CONTACT_SHADOW_TEX: THREE.CanvasTexture | null = null;
function getContactShadowTex(): THREE.CanvasTexture {
  if (CONTACT_SHADOW_TEX) return CONTACT_SHADOW_TEX;
  const cv = document.createElement("canvas");
  cv.width = 128;
  cv.height = 64;
  const ctx = cv.getContext("2d")!;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, 128, 64);
  for (const fx of [46, 82]) {
    const g = ctx.createRadialGradient(fx, 32, 3, fx, 32, 26);
    g.addColorStop(0, "rgba(38, 36, 46, 0.42)");
    g.addColorStop(0.55, "rgba(38, 36, 46, 0.16)");
    g.addColorStop(1, "rgba(38, 36, 46, 0.0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 64);
  }
  CONTACT_SHADOW_TEX = new THREE.CanvasTexture(cv);
  CONTACT_SHADOW_TEX.colorSpace = THREE.SRGBColorSpace;
  CONTACT_SHADOW_TEX.generateMipmaps = false;
  CONTACT_SHADOW_TEX.minFilter = THREE.LinearFilter;
  return CONTACT_SHADOW_TEX;
}

const BLANK_TEX = (() => {
  const c = document.createElement("canvas");
  c.width = 4;
  c.height = 4;
  return new THREE.CanvasTexture(c);
})();

function poseKey(id: CharacterId, p: CharacterPoseState, suffix = ""): string {
  const q = (v: number, step = 1) => Math.round(v / step) * step;
  return [
    id,
    suffix,
    p.view,
    p.expression,
    q(p.blink, 0.25),
    q(p.mouthOpen, 0.2),
    q(p.lookX, 0.25),
    q(p.torsoTiltDeg, 1),
    q(p.headTiltDeg, 1),
    q(p.armLDeg, 2),
    q(p.forearmLDeg, 2),
    q(p.armRDeg, 2),
    q(p.forearmRDeg, 2),
    q(p.legLDeg, 2),
    q(p.kneeLDeg, 2),
    q(p.legRDeg, 2),
    q(p.kneeRDeg, 2),
    q(p.capeSwayDeg, 2),
    q(p.hairSwayDeg, 2),
    q(p.kneelFactor, 0.1),
    q(p.sitFactor, 0.1),
    p.cradleMode ? 1 : 0,
    q(p.tearsIntensity, 0.25),
    q(p.eyeGlow, 0.2),
    q(p.shadowAura, 0.2),
  ].join("|");
}

function rasterizeSvgToCanvasTexture(
  key: string,
  svgStr: string,
  texW: number,
  texH: number,
  onReady: (tex: THREE.CanvasTexture) => void
): THREE.CanvasTexture {
  const existing = TEXTURE_CACHE.get(key);
  if (existing) {
    existing.lastUsed = ++cacheTick;
    return existing.tex;
  }

  evictLRUIfNeeded();

  const cv = document.createElement("canvas");
  cv.width = texW;
  cv.height = texH;
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  TEXTURE_CACHE.set(key, { tex, refs: 0, lastUsed: ++cacheTick });

  const blob = new Blob([svgStr], { type: "image/svg+xml;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const img = new Image();
  let resolveLoad!: () => void;
  const loadPromise = new Promise<void>((res) => {
    resolveLoad = res;
  });
  PENDING_LOADS.add(loadPromise);

  img.onload = () => {
    const ctx = cv.getContext("2d")!;
    ctx.clearRect(0, 0, texW, texH);
    ctx.drawImage(img, 0, 0, texW, texH);
    URL.revokeObjectURL(url);
    tex.needsUpdate = true;
    onReady(tex);
    PENDING_LOADS.delete(loadPromise);
    resolveLoad();
  };
  img.onerror = () => {
    URL.revokeObjectURL(url);
    PENDING_LOADS.delete(loadPromise);
    resolveLoad();
  };
  img.src = url;
  return tex;
}

export function selectViewForCamera(
  charWorldPos: THREE.Vector3,
  charYawRad: number,
  cameraPos: THREE.Vector3
): { view: ViewAngle; mirror: boolean } {
  const dx = cameraPos.x - charWorldPos.x;
  const dz = cameraPos.z - charWorldPos.z;
  const camAngle = Math.atan2(dx, dz);
  let rel = camAngle - charYawRad;
  while (rel > Math.PI) rel -= Math.PI * 2;
  while (rel < -Math.PI) rel += Math.PI * 2;
  const absRel = Math.abs(rel);
  const mirror = rel < 0;
  if (absRel < 0.36) return { view: "front", mirror: false };
  if (absRel < 1.15) return { view: "three_quarter", mirror };
  if (absRel < 2.25) return { view: "side", mirror };
  return { view: "rear", mirror: false };
}

export interface CradleTransformResult {
  position: THREE.Vector3;
  infantTiltDeg: number;
  chestSupportY: number;
}

export class KaelCharacterRig3D {
  readonly id: CharacterId;
  readonly root = new THREE.Group();
  readonly cardMesh: THREE.Mesh;
  readonly overlayHandMesh: THREE.Mesh | null = null;
  readonly shadowMesh: THREE.Mesh;
  readonly mat: THREE.MeshLambertMaterial;
  readonly overlayMat: THREE.MeshLambertMaterial | null = null;
  readonly depthMat: THREE.MeshDepthMaterial;
  readonly spec;

  private lastKey = "";
  private lastOverlayKey = "";
  private currentPose: CharacterPoseState;
  private autoView = true;
  private facingYaw = 0;

  constructor(characterId: CharacterId, initialPose?: Partial<CharacterPoseState>, autoView = true) {
    this.id = characterId;
    this.spec = CHARACTER_SPECS[characterId];
    this.autoView = autoView;
    this.currentPose = mergePose(initialPose);

    const aspect = this.spec.isInfant ? 400 / 500 : 600 / 1000;
    const hMeters = this.spec.heightMeters / (this.spec.isInfant ? 0.72 : 0.87);
    const wMeters = hMeters * aspect;

    // Anchor soles at y = 0 for adults; center newborn around swaddle waist for cradle tilt
    const anchorOffset = this.spec.isInfant ? (260 / 500 - 0.5) * hMeters : (965 / 1000 - 0.5) * hMeters;
    const geo = new THREE.PlaneGeometry(wMeters, hMeters);
    geo.translate(0, anchorOffset, 0);

    this.mat = createKaelCharacterMaterial({
      map: BLANK_TEX,
      goldLift: this.spec.hasSunEmblem ? 0.42 : 0.18,
    });
    this.depthMat = new THREE.MeshDepthMaterial({
      depthPacking: THREE.RGBADepthPacking,
      map: BLANK_TEX,
      alphaTest: 0.5,
      side: THREE.DoubleSide,
    });

    this.cardMesh = new THREE.Mesh(geo, this.mat);
    this.cardMesh.customDepthMaterial = this.depthMat;
    this.cardMesh.castShadow = true;
    this.cardMesh.receiveShadow = true;
    this.cardMesh.renderOrder = 2;
    this.cardMesh.layers.set(NOINK_LAYER);
    this.cardMesh.userData.noInk = true;
    this.root.add(this.cardMesh);

    // Foreground hand/forearm overlay mesh for adult caregivers cradling an infant
    if (!this.spec.isInfant) {
      const ovGeo = geo.clone();
      this.overlayMat = createKaelCharacterMaterial({
        map: BLANK_TEX,
        goldLift: 0.25,
      });
      this.overlayHandMesh = new THREE.Mesh(ovGeo, this.overlayMat);
      this.overlayHandMesh.castShadow = false;
      this.overlayHandMesh.receiveShadow = true;
      this.overlayHandMesh.renderOrder = 5;
      this.overlayHandMesh.layers.set(NOINK_LAYER);
      this.overlayHandMesh.userData.noInk = true;
      this.overlayHandMesh.visible = false;
      this.root.add(this.overlayHandMesh);
    }

    // Subtle twin-foot grounding AO (never an artificial oval blob)
    const sGeo = new THREE.PlaneGeometry(0.42, 0.22);
    sGeo.rotateX(-Math.PI / 2);
    const sMat = new THREE.MeshBasicMaterial({
      map: getContactShadowTex(),
      transparent: false,
      depthWrite: false,
      fog: false,
      toneMapped: false,
      blending: THREE.CustomBlending,
      blendEquation: THREE.AddEquation,
      blendSrc: THREE.ZeroFactor,
      blendDst: THREE.SrcColorFactor,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    this.shadowMesh = new THREE.Mesh(sGeo, sMat);
    this.shadowMesh.position.y = 0.012;
    this.shadowMesh.renderOrder = 1;
    this.shadowMesh.layers.set(NOINK_LAYER);
    this.shadowMesh.userData.noInk = true;
    this.shadowMesh.visible = !this.spec.isInfant;
    this.root.add(this.shadowMesh);

    this.root.name = `CharRig_${characterId}`;
    this.applyPose(this.currentPose);
  }

  setFacingYaw(yawRad: number) {
    this.facingYaw = yawRad;
  }

  setAutoView(enabled: boolean) {
    this.autoView = enabled;
  }

  applyPose(poseInput: Partial<CharacterPoseState>) {
    this.currentPose = { ...this.currentPose, ...poseInput };
    const p = this.currentPose;

    const u = this.mat.userData.kaelUniforms;
    if (u) {
      // Keep shader glow subtle so facial features, dark hair & crimson swaddle remain crisp during aura ramp
      u.uGlowStrength.value = p.eyeGlow * 0.06 + p.shadowAura * 0.06;
      if (this.id === "kael_baby") {
        u.uGlowColor.value.set(p.shadowAura > 0.3 ? "#6B45B8" : "#D8AE50");
      }
    }
    this.cardMesh.rotation.z = this.spec.isInfant ? (-p.torsoTiltDeg * Math.PI) / 180 : 0;

    // Hide ground contact AO when sitting/kneeling/infant
    this.shadowMesh.visible = !this.spec.isInfant && p.kneelFactor < 0.3 && p.sitFactor < 0.3;

    const key = poseKey(this.id, p);
    if (key !== this.lastKey) {
      if (this.lastKey) releaseCacheKey(this.lastKey);
      this.lastKey = key;
      const built = buildCharacterSVG(this.id, p, `${this.id}_rt`);
      const texW = this.spec.isInfant ? 512 : 768;
      const texH = this.spec.isInfant ? 640 : 1280;
      const tex = rasterizeSvgToCanvasTexture(key, built.svg, texW, texH, (readyTex) => {
        this.mat.map = readyTex;
        this.depthMat.map = readyTex;
        this.mat.needsUpdate = true;
      });
      retainCacheKey(key);
      this.mat.map = tex;
      this.depthMat.map = tex;
      this.mat.needsUpdate = true;
    }

    // Foreground cradling hands overlay
    if (this.overlayHandMesh && this.overlayMat) {
      if (p.cradleMode && p.view !== "rear") {
        this.overlayHandMesh.visible = true;
        const ovKey = poseKey(this.id, p, "ovhands");
        if (ovKey !== this.lastOverlayKey) {
          if (this.lastOverlayKey) releaseCacheKey(this.lastOverlayKey);
          this.lastOverlayKey = ovKey;
          const ovSvg = buildForegroundCradleHandsSVG(this.id, p, `${this.id}_ov`);
          const ovTex = rasterizeSvgToCanvasTexture(ovKey, ovSvg, 768, 1280, (readyTex) => {
            this.overlayMat!.map = readyTex;
            this.overlayMat!.needsUpdate = true;
          });
          retainCacheKey(ovKey);
          this.overlayMat.map = ovTex;
          this.overlayMat.needsUpdate = true;
        }
      } else {
        this.overlayHandMesh.visible = false;
      }
    }
  }

  updateForCamera(cameraPos: THREE.Vector3, sunDirWorld?: THREE.Vector3) {
    const worldPos = new THREE.Vector3();
    this.root.getWorldPosition(worldPos);

    const dx = cameraPos.x - worldPos.x;
    const dz = cameraPos.z - worldPos.z;
    const yawToCam = Math.atan2(dx, dz);
    this.cardMesh.rotation.y = yawToCam - this.root.rotation.y;

    if (this.autoView) {
      const { view, mirror } = selectViewForCamera(worldPos, this.facingYaw, cameraPos);
      this.cardMesh.scale.x = mirror ? -1 : 1;
      const u = this.mat.userData.kaelUniforms;
      if (u) u.uFlipFacing.value = mirror ? -1 : 1;
      if (this.overlayHandMesh && this.overlayMat) {
        this.overlayHandMesh.rotation.y = this.cardMesh.rotation.y;
        this.overlayHandMesh.scale.x = this.cardMesh.scale.x;
        const ou = this.overlayMat.userData.kaelUniforms;
        if (ou) ou.uFlipFacing.value = mirror ? -1 : 1;
      }
      if (view !== this.currentPose.view) {
        this.applyPose({ view });
      }
    } else {
      this.cardMesh.scale.x = 1;
      const u = this.mat.userData.kaelUniforms;
      if (u) u.uFlipFacing.value = 1;
      if (this.overlayHandMesh && this.overlayMat) {
        this.overlayHandMesh.rotation.y = this.cardMesh.rotation.y;
        this.overlayHandMesh.scale.x = 1;
        this.overlayHandMesh.position.z = 0.055; // sits cleanly in front of cradled infant plane (+0.035)
        const ou = this.overlayMat.userData.kaelUniforms;
        if (ou) ou.uFlipFacing.value = 1;
      }
    }

    if (this.overlayHandMesh && this.overlayHandMesh.visible) {
      // Position hand overlay just forward of the cradled infant along view axis
      const dirToCam = new THREE.Vector3(dx, 0, dz).normalize();
      this.overlayHandMesh.position.set(dirToCam.x * 0.065, 0, dirToCam.z * 0.065);
    }

    if (sunDirWorld && this.shadowMesh.visible) {
      this.shadowMesh.position.x = -sunDirWorld.x * 0.06;
      this.shadowMesh.position.z = -sunDirWorld.z * 0.06;
    }
  }

  /**
   * Pose-dependent infant attachment derived from the caregiver's actual animated torso,
   * bob, arm/forearm cradle geometry, and camera-facing direction.
   */
  getCradleAttachment(cameraPos: THREE.Vector3): CradleTransformResult {
    const worldPos = new THREE.Vector3();
    this.root.getWorldPosition(worldPos);
    const p = this.currentPose;

    const toCam = new THREE.Vector3(cameraPos.x - worldPos.x, 0, cameraPos.z - worldPos.z);
    if (toCam.lengthSq() < 1e-4) toCam.set(0, 0, 1);
    toCam.normalize();
    const camRight = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), toCam).normalize();

    const pxToM = this.spec.heightMeters / 870;
    const bobM = p.bobY * pxToM;
    const kneelDrop = p.kneelFactor * 0.34 + p.sitFactor * 0.28;
    const torsoTiltRad = (p.torsoTiltDeg * Math.PI) / 180;

    // Cradle pocket sits cleanly above the supporting right forearm (~0.698 * heightMeters)
    const chestY = this.spec.heightMeters * 0.698 - kneelDrop - bobM;
    const lateralShift = (p.armLDeg + p.armRDeg) * 0.0015 + Math.sin(torsoTiltRad) * 0.08;
    const forwardChestOffset = 0.032; // snug against chest, behind foreground hands at +0.065

    const pos = worldPos
      .clone()
      .addScaledVector(toCam, forwardChestOffset)
      .addScaledVector(camRight, 0.028 + lateralShift);
    pos.y += chestY;

    // Infant tilts at a gentle 56 deg nursing cradle angle (single rotation on cardMesh.rotation.z)
    const infantTiltDeg = -56 + p.torsoTiltDeg * 0.55 + Math.sin(p.bobY * 0.3) * 2.2;
    return { position: pos, infantTiltDeg, chestSupportY: chestY };
  }

  dispose() {
    if (this.lastKey) releaseCacheKey(this.lastKey);
    if (this.lastOverlayKey) releaseCacheKey(this.lastOverlayKey);
    this.cardMesh.geometry.dispose();
    this.shadowMesh.geometry.dispose();
    this.mat.dispose();
    this.depthMat.dispose();
    if (this.overlayHandMesh) this.overlayHandMesh.geometry.dispose();
    if (this.overlayMat) this.overlayMat.dispose();
  }
}
