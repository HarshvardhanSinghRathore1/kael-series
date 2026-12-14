/**
 * Articulated 2.5D Three.js Character Rig for KAEL (Phase 0.6).
 * Upgrades:
 *  - Bounded LRU GPU texture cache (evicts & disposes unused CanvasTextures to cap VRAM)
 *  - Exact 2D-FK-derived infant attachment & wrist/forearm/head/body sockets (zero chest approximation!)
 *  - Authored 6-direction camera view selection without mirror-flipping asymmetric armor/scars
 *  - Optional walk debug visualization (hip pivot, stance/swing contact rings, stride ruler, velocity vector)
 */
import * as THREE from "three";
import { CHARACTER_SPECS } from "./bible";
import { buildCharacterSVG, buildForegroundCradleHandsSVG } from "./svgManhwaBuilder";
import { computeArmFK } from "./svgBody";
import { normalizeViewMeta } from "./svgFace";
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

/** Subtle twin-foot grounding AO texture (soft charcoal shadow directly beneath soles, never an oval blob). */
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
    g.addColorStop(0, "rgba(32, 30, 40, 0.44)");
    g.addColorStop(0.55, "rgba(32, 30, 40, 0.16)");
    g.addColorStop(1, "rgba(32, 30, 40, 0.0)");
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
  const f = p.facial;
  return [
    id,
    suffix,
    p.view,
    p.expression,
    q(p.lookPitchDeg, 3),
    q(p.blink, 0.2),
    q(p.mouthOpen, 0.15),
    q(p.lookX, 0.2),
    q(p.lookY, 0.2),
    f ? `${q(f.browRaiseL ?? 0, 0.12)},${q(f.browTiltL ?? 0, 0.12)},${q(f.upperLidPos ?? 0, 0.12)},${q(f.mouthCurve ?? 0, 0.12)},${q(f.jawDrop ?? 0, 0.12)},${q(f.pupilScale ?? 1, 0.1)}` : "-",
    q(p.bobY, 1),
    q(p.hipSwayX, 1),
    q(p.shoulderTwist, 0.2),
    q(p.torsoTiltDeg, 1),
    q(p.headTiltDeg, 1),
    q(p.armLDeg, 2),
    q(p.forearmLDeg, 2),
    q(p.armRDeg, 2),
    q(p.forearmRDeg, 2),
    p.walkPhase === null ? "-" : `${p.walkHeading}:${q(p.walkPhase, 0.04)}`,
    p.walkPhase === null ? `${q(p.legLDeg, 2)},${q(p.kneeLDeg, 2)},${q(p.legRDeg, 2)},${q(p.kneeRDeg, 2)}` : "w",
    q(p.capeSwayDeg, 2),
    q(p.hairSwayDeg, 2),
    q(p.kneelFactor, 0.1),
    q(p.sitFactor, 0.1),
    p.cradleMode ? `c:${q(p.cradleExtend, 0.1)}` : `r:${q(p.reachExtend, 0.1)}`,
    q(p.tearsIntensity, 0.15),
    q(p.eyeGlow, 0.15),
    q(p.shadowAura, 0.15),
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
  const toCamAngle = Math.atan2(cameraPos.x - charWorldPos.x, cameraPos.z - charWorldPos.z);
  let rel = toCamAngle - charYawRad;
  while (rel > Math.PI) rel -= Math.PI * 2;
  while (rel < -Math.PI) rel += Math.PI * 2;
  const absDeg = Math.abs((rel * 180) / Math.PI);

  // Use true authored left/right views (zero horizontal mirror-flipping so asymmetric scarves & scars hold true!)
  if (absDeg <= 24) return { view: "front", mirror: false };
  if (absDeg <= 68) return { view: rel >= 0 ? "three_quarter_right" : "three_quarter_left", mirror: false };
  if (absDeg <= 122) return { view: rel >= 0 ? "side_right" : "side_left", mirror: false };
  return { view: "rear", mirror: false };
}

export interface CradleTransformResult {
  position: THREE.Vector3;
  infantTiltDeg: number;
  chestSupportY: number;
  wristLSocket: THREE.Vector3;
  wristRSocket: THREE.Vector3;
  forearmSocket: THREE.Vector3;
  headSupportSocket: THREE.Vector3;
  bodySupportSocket: THREE.Vector3;
}

export class KaelCharacterRig3D {
  readonly id: CharacterId;
  readonly root = new THREE.Group();
  readonly cardMesh: THREE.Mesh;
  readonly overlayHandMesh: THREE.Mesh | null = null;
  readonly shadowMesh: THREE.Mesh;
  readonly debugGroup: THREE.Group;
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

    // Optional walk debug visualization gizmos (hidden by default unless enabled)
    this.debugGroup = new THREE.Group();
    this.debugGroup.visible = false;
    this.debugGroup.layers.set(NOINK_LAYER);
    const markerGeo = new THREE.SphereGeometry(0.032, 10, 8);
    const hipM = new THREE.Mesh(markerGeo, new THREE.MeshBasicMaterial({ color: "#FFE066" }));
    hipM.name = "dbg_hip";
    const fLM = new THREE.Mesh(markerGeo, new THREE.MeshBasicMaterial({ color: "#4EE88C" }));
    fLM.name = "dbg_foot_l";
    const fRM = new THREE.Mesh(markerGeo, new THREE.MeshBasicMaterial({ color: "#FF6B7A" }));
    fRM.name = "dbg_foot_r";
    const rulerGeo = new THREE.RingGeometry(0.36, 0.39, 24);
    rulerGeo.rotateX(-Math.PI / 2);
    const rulerM = new THREE.Mesh(rulerGeo, new THREE.MeshBasicMaterial({ color: "#D8AE50", side: THREE.DoubleSide }));
    rulerM.position.y = 0.02;
    this.debugGroup.add(hipM, fLM, fRM, rulerM);
    this.root.add(this.debugGroup);

    this.root.name = `CharRig_${characterId}`;
    this.applyPose(this.currentPose);
  }

  setWalkDebug(enabled: boolean) {
    this.debugGroup.visible = enabled && !this.spec.isInfant;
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
      // Subtle edge/aura highlight only — never washes out facial details or dark irises
      u.uGlowStrength.value = p.eyeGlow * 0.045 + p.shadowAura * 0.045;
      if (this.id === "kael_baby") {
        u.uGlowColor.value.set(p.shadowAura > 0.3 ? "#5A38A8" : "#D8AE50");
      }
    }
    this.cardMesh.rotation.z = this.spec.isInfant ? (-p.torsoTiltDeg * Math.PI) / 180 : 0;

    // Ground contact AO stays synchronized with planted feet; hides when crouching/seated
    this.shadowMesh.visible = !this.spec.isInfant && p.kneelFactor < 0.3 && p.sitFactor < 0.3;

    if (this.debugGroup.visible) {
      const pxToM = this.spec.heightMeters / 870;
      const hip = this.debugGroup.getObjectByName("dbg_hip");
      const fl = this.debugGroup.getObjectByName("dbg_foot_l");
      const fr = this.debugGroup.getObjectByName("dbg_foot_r");
      if (hip) hip.position.set(p.hipSwayX * pxToM, this.spec.heightMeters * 0.56 - p.bobY * pxToM, 0.06);
      const stepOffset = p.walkPhase !== null ? Math.sin(p.walkPhase * Math.PI * 2) * 0.28 : 0;
      if (fl) fl.position.set(-0.14, 0.03 + Math.max(0, -stepOffset) * 0.14, stepOffset);
      if (fr) fr.position.set(0.14, 0.03 + Math.max(0, stepOffset) * 0.14, -stepOffset);
    }

    const key = poseKey(this.id, p);
    if (key !== this.lastKey) {
      if (this.lastKey) releaseCacheKey(this.lastKey);
      this.lastKey = key;
      const built = buildCharacterSVG(this.id, p, `${this.id}_rt`);
      const texW = this.spec.isInfant ? 512 : 896;
      const texH = this.spec.isInfant ? 640 : 1493;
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

    const { base: baseView } = normalizeViewMeta(p.view);
    if (this.overlayHandMesh && this.overlayMat) {
      if ((p.cradleMode || p.reachExtend > 0.45) && baseView !== "rear") {
        this.overlayHandMesh.visible = true;
        const ovKey = poseKey(this.id, p, "ovhands");
        if (ovKey !== this.lastOverlayKey) {
          if (this.lastOverlayKey) releaseCacheKey(this.lastOverlayKey);
          this.lastOverlayKey = ovKey;
          const ovSvg = buildForegroundCradleHandsSVG(this.id, p, `${this.id}_ov`);
          const ovTex = rasterizeSvgToCanvasTexture(ovKey, ovSvg, 896, 1493, (readyTex) => {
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
        const ou = this.overlayMat.userData.kaelUniforms;
        if (ou) ou.uFlipFacing.value = 1;
      }
    }

    if (this.overlayHandMesh && this.overlayHandMesh.visible) {
      const dirToCam = new THREE.Vector3(dx, 0, dz).normalize();
      const fwdDist = 0.068 + this.currentPose.cradleExtend * 0.16;
      this.overlayHandMesh.position.set(dirToCam.x * fwdDist, 0, dirToCam.z * fwdDist);
    }

    if (sunDirWorld && this.shadowMesh.visible) {
      this.shadowMesh.position.x = -sunDirWorld.x * 0.06;
      this.shadowMesh.position.z = -sunDirWorld.z * 0.06;
    }
  }

  /**
   * True FK-socket infant attachment derived directly from computeArmFK() wrist/elbow/shoulder coordinates.
   * Converts exact SVG design space coordinates into world space sockets (wristL, wristR, forearm, head, body).
   */
  getCradleAttachment(cameraPos: THREE.Vector3): CradleTransformResult {
    const worldPos = new THREE.Vector3();
    this.root.getWorldPosition(worldPos);
    const p = this.currentPose;

    const toCam = new THREE.Vector3(cameraPos.x - worldPos.x, 0, cameraPos.z - worldPos.z);
    if (toCam.lengthSq() < 1e-4) toCam.set(0, 0, 1);
    toCam.normalize();
    const camRight = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), toCam).normalize();

    const hMeters = this.spec.heightMeters / 0.87;
    const pxToM = hMeters / 1000;
    const bobM = p.bobY * pxToM;
    const kneelDrop = p.kneelFactor * 0.34 + p.sitFactor * 0.28;
    const torsoTiltRad = (p.torsoTiltDeg * Math.PI) / 180;

    const fk = computeArmFK(this.spec, p);
    const toWorld = (px: [number, number], fwdOffset: number) => {
      const lx = (px[0] - 300) * pxToM + Math.sin(torsoTiltRad) * 0.06;
      const ly = (965 - px[1]) * pxToM - kneelDrop - bobM;
      return worldPos.clone().addScaledVector(toCam, fwdOffset).addScaledVector(camRight, lx).setY(worldPos.y + ly);
    };

    const fwd = 0.032 + Math.max(p.cradleExtend, p.reachExtend) * 0.14;
    const wristLSocket = toWorld(fk.wristL, fwd);
    const wristRSocket = toWorld(fk.wristR, fwd + 0.015);
    const forearmPx: [number, number] = [
      (fk.wristR[0] + fk.elbowL[0]) * 0.5 + 16,
      0.52 * fk.wristR[1] + 0.48 * fk.elbowL[1] - 12,
    ];
    const forearmSocket = toWorld(forearmPx, fwd);
    const headSupportSocket = toWorld(fk.elbowL, fwd - 0.01);
    const bodySupportSocket = toWorld(fk.wristR, fwd);

    const pos = forearmSocket.clone();
    const chestSupportY = pos.y - worldPos.y;
    const infantTiltDeg = -56 + p.torsoTiltDeg * 0.55 + p.cradleExtend * 8.0 + Math.sin(p.bobY * 0.3) * 2.0;

    return {
      position: pos,
      infantTiltDeg,
      chestSupportY,
      wristLSocket,
      wristRSocket,
      forearmSocket,
      headSupportSocket,
      bodySupportSocket,
    };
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
    this.debugGroup.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) {
        (o as THREE.Mesh).geometry.dispose();
        const m = (o as THREE.Mesh).material;
        if (Array.isArray(m)) m.forEach((mm) => mm.dispose());
        else if (m) m.dispose();
      }
    });
  }
}
