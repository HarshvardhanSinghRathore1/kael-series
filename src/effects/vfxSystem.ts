/**
 * Deterministic Seeded Visual Effects System for KAEL (Phase 0.6).
 * Preserves all 15 VfxTypes while upgrading Supernatural Awakening VFX:
 *  - Organic dark-indigo & violet shadow wisps orbiting cleanly around (never blurring out) Kael's face
 *  - Crisp pinpoint gold-violet motes instead of muddy oversized blobs
 *  - Foreground dust / sunlight shafts scaled for 9:16 portrait readability
 */
import * as THREE from "three";
import { NOINK_LAYER } from "../shaders/inkPass";

export type VfxType =
  | "golden_sunlight"
  | "divine_energy"
  | "living_shadows"
  | "magical_glowing_eyes"
  | "floating_dust"
  | "flower_petals"
  | "rain"
  | "fire"
  | "smoke"
  | "embers"
  | "fog"
  | "candle_flicker"
  | "wind"
  | "tears"
  | "magical_particles";

export interface VfxConfig {
  type: VfxType;
  enabled: boolean;
  seed: number;
  intensity: number;
  color: string;
  speed: number;
  direction: [number, number, number];
  size: number;
  duration: number;
  origin: [number, number, number];
  spread: [number, number, number];
  count?: number;
}

export const DEFAULT_VFX_CONFIG: VfxConfig = {
  type: "floating_dust",
  enabled: true,
  seed: 42,
  intensity: 1.0,
  color: "#FFE28A",
  speed: 1.0,
  direction: [0.15, 0.3, 0.0],
  size: 1.0,
  duration: 10.0,
  origin: [0, 1.5, 0],
  spread: [4.5, 3.0, 4.5],
  count: 48,
};

function seededRand(seed: number, idx: number): number {
  const x = Math.sin(seed * 127.1 + idx * 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

function makeGlowSpriteTex(mode: "soft" | "petal" | "streak" | "flame" | "shadow" | "mote"): THREE.CanvasTexture {
  const cv = document.createElement("canvas");
  cv.width = 128;
  cv.height = 128;
  const ctx = cv.getContext("2d")!;
  if (mode === "soft") {
    const g = ctx.createRadialGradient(64, 64, 3, 64, 64, 58);
    g.addColorStop(0, "rgba(255,255,255,0.92)");
    g.addColorStop(0.35, "rgba(255,255,255,0.36)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
  } else if (mode === "mote") {
    // Crisp crystalline 4-point pinpoint mote (never muddy)
    const g = ctx.createRadialGradient(64, 64, 1, 64, 64, 42);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.25, "rgba(255,255,255,0.55)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    ctx.beginPath();
    ctx.moveTo(64, 16); ctx.quadraticCurveTo(68, 60, 112, 64);
    ctx.quadraticCurveTo(68, 68, 64, 112); ctx.quadraticCurveTo(60, 68, 16, 64);
    ctx.quadraticCurveTo(60, 60, 64, 16);
    ctx.fill();
  } else if (mode === "petal") {
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.moveTo(64, 18);
    ctx.bezierCurveTo(106, 36, 98, 96, 64, 112);
    ctx.bezierCurveTo(30, 96, 22, 36, 64, 18);
    ctx.fill();
  } else if (mode === "streak") {
    const g = ctx.createLinearGradient(0, 0, 0, 128);
    g.addColorStop(0, "rgba(255,255,255,0)");
    g.addColorStop(0.5, "rgba(255,255,255,0.9)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.fillRect(58, 4, 12, 120);
  } else if (mode === "flame") {
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.moveTo(64, 10);
    ctx.bezierCurveTo(108, 56, 100, 108, 64, 118);
    ctx.bezierCurveTo(28, 108, 20, 56, 64, 10);
    ctx.fill();
  } else {
    // Crisp dark ink-edged organic crescent shadow tendril (never blurry violet smudge)
    ctx.clearRect(0, 0, 128, 128);
    ctx.fillStyle = "rgba(18, 12, 30, 0.94)";
    ctx.beginPath();
    ctx.moveTo(26, 114);
    ctx.bezierCurveTo(18, 62, 46, 18, 96, 10);
    ctx.bezierCurveTo(64, 34, 52, 68, 62, 110);
    ctx.quadraticCurveTo(44, 120, 26, 114);
    ctx.fill();
    ctx.strokeStyle = "rgba(116, 86, 196, 0.72)";
    ctx.lineWidth = 2.6;
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const TEX_CACHE = new Map<string, THREE.CanvasTexture>();
function getVfxTex(mode: "soft" | "petal" | "streak" | "flame" | "shadow" | "mote"): THREE.CanvasTexture {
  let t = TEX_CACHE.get(mode);
  if (!t) {
    t = makeGlowSpriteTex(mode);
    TEX_CACHE.set(mode, t);
  }
  return t;
}

export class KaelVfxLayer {
  readonly root = new THREE.Group();
  private cfg: VfxConfig;
  private sprites: THREE.Sprite[] = [];
  private mat: THREE.SpriteMaterial;
  private beams: THREE.Mesh[] = [];

  constructor(config: Partial<VfxConfig>) {
    this.cfg = { ...DEFAULT_VFX_CONFIG, ...config };
    this.root.name = `VFX_${this.cfg.type}`;

    const isAdditive =
      this.cfg.type === "golden_sunlight" ||
      this.cfg.type === "divine_energy" ||
      this.cfg.type === "magical_glowing_eyes" ||
      this.cfg.type === "floating_dust" ||
      this.cfg.type === "fire" ||
      this.cfg.type === "embers" ||
      this.cfg.type === "candle_flicker" ||
      this.cfg.type === "magical_particles";

    const mode =
      this.cfg.type === "flower_petals"
        ? "petal"
        : this.cfg.type === "rain" || this.cfg.type === "wind" || this.cfg.type === "tears"
        ? "streak"
        : this.cfg.type === "fire"
        ? "flame"
        : this.cfg.type === "living_shadows"
        ? "shadow"
        : this.cfg.type === "magical_particles" || this.cfg.type === "divine_energy"
        ? "mote"
        : "soft";

    this.mat = new THREE.SpriteMaterial({
      map: getVfxTex(mode),
      color: new THREE.Color(this.cfg.color),
      transparent: true,
      opacity: (mode === "mote" ? 0.58 : 0.78) * this.cfg.intensity,
      depthWrite: false,
      blending: isAdditive ? THREE.AdditiveBlending : THREE.NormalBlending,
      toneMapped: !isAdditive,
    });

    if (this.cfg.type === "golden_sunlight") {
      const beamGeo = new THREE.PlaneGeometry(1.4, 7.0);
      for (let i = 0; i < 4; i++) {
        const bMat = new THREE.MeshBasicMaterial({
          map: getVfxTex("soft"),
          color: new THREE.Color(this.cfg.color).multiplyScalar(1.15),
          transparent: true,
          opacity: 0.14 * this.cfg.intensity,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          side: THREE.DoubleSide,
          toneMapped: false,
        });
        const m = new THREE.Mesh(beamGeo, bMat);
        m.position.set(this.cfg.origin[0] + (i - 1.5) * 1.15, this.cfg.origin[1] + 1.4, this.cfg.origin[2] - i * 0.4);
        m.rotation.z = -0.35;
        m.layers.set(NOINK_LAYER);
        m.userData.noInk = true;
        this.root.add(m);
        this.beams.push(m);
      }
    } else {
      const count = this.cfg.count ?? 42;
      for (let i = 0; i < count; i++) {
        const sp = new THREE.Sprite(this.mat);
        sp.layers.set(NOINK_LAYER);
        sp.userData.noInk = true;
        this.root.add(sp);
        this.sprites.push(sp);
      }
    }
  }

  update(timeSec: number, cameraPos?: THREE.Vector3) {
    this.root.visible = this.cfg.enabled;
    if (!this.cfg.enabled) return;

    const { seed, intensity, speed, direction, size, origin, spread, type } = this.cfg;
    const t = timeSec * speed;

    if (type === "golden_sunlight") {
      this.beams.forEach((b, i) => {
        const pulse = 0.78 + 0.22 * Math.sin(t * 0.9 + i * 1.3);
        (b.material as THREE.MeshBasicMaterial).opacity = 0.14 * intensity * pulse;
        if (cameraPos) b.lookAt(cameraPos.x, b.position.y, cameraPos.z);
      });
      return;
    }

    const baseOp = type === "divine_energy" || type === "magical_particles" ? 0.55 : 0.78;
    this.mat.opacity = Math.min(1, baseOp * intensity);
    const dirLen = Math.hypot(direction[0], direction[1], direction[2]) || 1;
    const dx = direction[0] / dirLen;
    const dy = direction[1] / dirLen;
    const dz = direction[2] / dirLen;

    const n = this.sprites.length;
    for (let i = 0; i < n; i++) {
      const sp = this.sprites[i];
      const rx = seededRand(seed, i * 3 + 0) - 0.5;
      const ry = seededRand(seed, i * 3 + 1) - 0.5;
      const rz = seededRand(seed, i * 3 + 2) - 0.5;
      const phase = seededRand(seed, i * 7 + 5);

      if (type === "living_shadows") {
        // Slow autonomous serpentine shadow tendrils coiling BEHIND & flanking the hero (never crossing face!)
        const ang = phase * Math.PI * 2 + t * 0.85 + i * 0.42;
        const rad = (0.42 + 0.38 * seededRand(seed, i + 99)) * size;
        const lift = ((phase + t * 0.16) % 1.0) * spread[1] * 0.65;
        const behindZ = -Math.abs(Math.sin(ang)) * 0.28 - 0.08;
        sp.position.set(
          origin[0] + Math.cos(ang) * rad,
          origin[1] - 0.18 + lift,
          origin[2] + behindZ
        );
        const s = (0.14 + 0.10 * Math.sin(ang * 2)) * size;
        sp.scale.set(s, s * 1.7, 1);
      } else if (type === "divine_energy") {
        // Fine perimeter sparks rising gently around outer silhouette (never covering eyes/face)
        const ang = phase * Math.PI * 2 + t * 0.9 + i * 0.48;
        const rad = (0.38 + 0.24 * seededRand(seed, i + 77)) * size;
        const lift = ((phase + t * 0.22) % 1.0) * spread[1] * 0.72;
        sp.position.set(
          origin[0] + Math.cos(ang) * rad,
          origin[1] - 0.20 + lift,
          origin[2] - 0.05 + Math.sin(ang) * rad * 0.35
        );
        const s = (0.045 + 0.03 * Math.sin(ang * 3)) * size;
        sp.scale.set(s, s, 1);
      } else if (type === "rain") {
        const cycle = (phase + t * 2.4) % 1.0;
        sp.position.set(
          origin[0] + rx * spread[0] + cycle * dx * 0.8,
          origin[1] + spread[1] * (0.5 - cycle),
          origin[2] + rz * spread[2]
        );
        sp.scale.set(0.04 * size, 0.55 * size, 1);
      } else if (type === "fire" || type === "embers" || type === "smoke") {
        const cycle = (phase + t * (type === "smoke" ? 0.28 : 0.75)) % 1.0;
        const sway = Math.sin(t * 2.5 + i) * 0.16;
        sp.position.set(
          origin[0] + rx * spread[0] * 0.5 + sway,
          origin[1] + cycle * spread[1],
          origin[2] + rz * spread[2] * 0.5
        );
        const s =
          type === "smoke"
            ? (0.4 + cycle * 0.9) * size
            : type === "embers"
            ? (0.035 + 0.035 * (1 - cycle)) * size
            : (0.28 + 0.28 * (1 - cycle)) * size;
        sp.scale.set(s, s * (type === "fire" ? 1.4 : 1.0), 1);
      } else if (type === "candle_flicker" || type === "magical_glowing_eyes") {
        const pulse = 0.85 + 0.22 * Math.sin(t * 11 + i * 2.1);
        sp.position.set(origin[0] + rx * 0.06, origin[1] + ry * 0.04, origin[2] + rz * 0.04);
        sp.scale.set(0.14 * size * pulse, 0.18 * size * pulse, 1);
      } else {
        const cycle = (phase + t * 0.18) % 1.0;
        const driftX = Math.sin(t * 0.8 + i * 1.7) * 0.25 + cycle * dx * spread[0] * 0.5;
        const driftY =
          type === "flower_petals" || type === "tears"
            ? spread[1] * (0.5 - cycle)
            : ry * spread[1] + Math.cos(t * 0.6 + i) * 0.18;
        sp.position.set(
          origin[0] + rx * spread[0] + driftX,
          origin[1] + driftY,
          origin[2] + rz * spread[2] + cycle * dz * spread[2] * 0.5
        );
        const baseScale = type === "fog" ? 1.4 : type === "wind" ? 0.55 : type === "floating_dust" ? 0.028 : 0.042;
        sp.scale.set(baseScale * size * (type === "wind" ? 2.2 : 1.0), baseScale * size, 1);
      }
    }
  }

  dispose() {
    this.mat.dispose();
    this.beams.forEach((b) => {
      b.geometry.dispose();
      (b.material as THREE.Material).dispose();
    });
  }
}
