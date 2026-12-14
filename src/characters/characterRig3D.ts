/**
 * Articulated 2.5D Three.js Character Rig for KAEL.
 * - Renders layered manhwa SVG art onto cached high-DPI CanvasTextures (sRGB, zero edge halos).
 * - Switches dynamically across authored views (front / three_quarter / side / rear) relative to camera angle.
 * - Integrates with createKaelCharacterMaterial for scene lighting, chromatic shadows, and rim light.
 * - Provides grounded contact shadow + cradle attachment socket for newborn characters.
 */
import * as THREE from "three";
import { CHARACTER_SPECS } from "./bible";
import { buildCharacterSVG } from "./svgManhwaBuilder";
import { mergePose, type CharacterPoseState } from "./poseTypes";
import { createKaelCharacterMaterial } from "../shaders/kaelCharacterShader";
import { NOINK_LAYER } from "../shaders/inkPass";
import type { CharacterId, ViewAngle } from "./types";

const TEXTURE_CACHE = new Map<string, THREE.CanvasTexture>();
const PENDING_LOADS = new Set<Promise<void>>();

export async function whenAllCharacterTexturesReady(): Promise<void> {
  while (PENDING_LOADS.size > 0) {
    await Promise.all(Array.from(PENDING_LOADS));
  }
}

/** Creates a soft radial contact shadow texture for grounding characters. */
let CONTACT_SHADOW_TEX: THREE.CanvasTexture | null = null;
function getContactShadowTex(): THREE.CanvasTexture {
  if (CONTACT_SHADOW_TEX) return CONTACT_SHADOW_TEX;
  const cv = document.createElement("canvas");
  cv.width = 128;
  cv.height = 128;
  const ctx = cv.getContext("2d")!;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, 128, 128);
  const g = ctx.createRadialGradient(64, 64, 12, 64, 64, 60);
  g.addColorStop(0, "rgba(42, 34, 62, 0.72)");
  g.addColorStop(0.55, "rgba(42, 34, 62, 0.38)");
  g.addColorStop(1, "rgba(42, 34, 62, 0.0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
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

/** Quantizes pose numbers to keep cache warm during animations while staying smooth. */
function poseKey(id: CharacterId, p: CharacterPoseState): string {
  const q = (v: number, step = 1) => Math.round(v / step) * step;
  return [
    id,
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

/** Rasterizes an SVG string into an offscreen HTMLCanvasElement asynchronously and notifies callback. */
function rasterizeSvgToCanvasTexture(
  key: string,
  svgStr: string,
  texW: number,
  texH: number,
  onReady: (tex: THREE.CanvasTexture) => void
): THREE.CanvasTexture | null {
  const cached = TEXTURE_CACHE.get(key);
  if (cached) return cached;

  const cv = document.createElement("canvas");
  cv.width = texW;
  cv.height = texH;
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  TEXTURE_CACHE.set(key, tex);

  const blob = new Blob([svgStr], { type: "image/svg+xml;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const img = new Image();
  let resolveLoad!: () => void;
  const loadPromise = new Promise<void>((res) => { resolveLoad = res; });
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

/** Select the authored view & horizontal mirror from camera position relative to character facing yaw. */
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

export class KaelCharacterRig3D {
  readonly id: CharacterId;
  readonly root = new THREE.Group();
  readonly cardMesh: THREE.Mesh;
  readonly shadowMesh: THREE.Mesh;
  readonly mat: THREE.MeshLambertMaterial;
  readonly depthMat: THREE.MeshDepthMaterial;
  readonly spec;

  private lastKey = "";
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

    // Anchor bottom of feet cleanly at y = 0 for adults; center newborn around swaddle waist so cradle tilt stays centered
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

    // Grounded multiply contact shadow
    const shadowSize = this.spec.isInfant ? 0.35 : 0.72;
    const sGeo = new THREE.PlaneGeometry(shadowSize, shadowSize * 0.65);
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
    this.shadowMesh.position.y = 0.015;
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

  /** Updates pose, expression, and shader glow uniforms; redraws texture only when pose key changes. */
  applyPose(poseInput: Partial<CharacterPoseState>) {
    this.currentPose = { ...this.currentPose, ...poseInput };
    const p = this.currentPose;

    const u = this.mat.userData.kaelUniforms;
    if (u) {
      u.uGlowStrength.value = p.eyeGlow * 0.45 + p.shadowAura * 0.22;
      if (this.id === "kael_baby") {
        u.uGlowColor.value.set(p.shadowAura > 0.3 ? "#A678FF" : "#FFD56B");
      }
    }
    // Allow tilted cradling angle for newborns (e.g. torsoTiltDeg when held horizontally/diagonally)
    this.cardMesh.rotation.z = this.spec.isInfant ? (-p.torsoTiltDeg * Math.PI) / 180 : 0;

    const key = poseKey(this.id, p);
    if (key === this.lastKey) return;
    this.lastKey = key;

    const built = buildCharacterSVG(this.id, p, `${this.id}_rt`);
    const texW = this.spec.isInfant ? 512 : 768;
    const texH = this.spec.isInfant ? 640 : 1280;
    const tex = rasterizeSvgToCanvasTexture(key, built.svg, texW, texH, (readyTex) => {
      this.mat.map = readyTex;
      this.depthMat.map = readyTex;
      this.mat.needsUpdate = true;
    });
    if (tex) {
      this.mat.map = tex;
      this.depthMat.map = tex;
      this.mat.needsUpdate = true;
    }
  }

  /** Billboards card yaw toward camera while selecting authored front / 3/4 / side / rear view. */
  updateForCamera(cameraPos: THREE.Vector3, sunDirWorld?: THREE.Vector3) {
    const worldPos = new THREE.Vector3();
    this.root.getWorldPosition(worldPos);

    // Face card cleanly toward camera in XZ plane so 2D silhouette never exposes flat edge
    const dx = cameraPos.x - worldPos.x;
    const dz = cameraPos.z - worldPos.z;
    const yawToCam = Math.atan2(dx, dz);
    this.cardMesh.rotation.y = yawToCam - this.root.rotation.y;

    if (this.autoView) {
      const { view, mirror } = selectViewForCamera(worldPos, this.facingYaw, cameraPos);
      this.cardMesh.scale.x = mirror ? -1 : 1;
      const u = this.mat.userData.kaelUniforms;
      if (u) u.uFlipFacing.value = mirror ? -1 : 1;
      if (view !== this.currentPose.view) {
        this.applyPose({ view });
      }
    } else {
      this.cardMesh.scale.x = 1;
      const u = this.mat.userData.kaelUniforms;
      if (u) u.uFlipFacing.value = 1;
    }

    if (sunDirWorld && this.shadowMesh.visible) {
      this.shadowMesh.position.x = -sunDirWorld.x * 0.14;
      this.shadowMesh.position.z = -sunDirWorld.z * 0.14;
    }
  }

  /** Returns local cradle socket position (chest/arm-fold height slightly forward toward camera) for holding an infant. */
  getCradleAnchorPosition(cameraPos: THREE.Vector3): THREE.Vector3 {
    const p = new THREE.Vector3();
    this.root.getWorldPosition(p);
    const dir = new THREE.Vector3(cameraPos.x - p.x, 0, cameraPos.z - p.z).normalize();
    return p.add(new THREE.Vector3(dir.x * 0.16, this.spec.heightMeters * 0.62, dir.z * 0.16));
  }

  dispose() {
    this.cardMesh.geometry.dispose();
    this.shadowMesh.geometry.dispose();
    this.mat.dispose();
    this.depthMat.dispose();
  }
}
