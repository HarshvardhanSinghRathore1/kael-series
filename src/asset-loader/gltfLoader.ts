/**
 * Cached GLB Loader & Material Integrator for KAEL.
 * Ensures sRGB albedo textures, world two-tone shading, metallic gold speculars,
 * and HDR emissive preservation without double gamma or duplicate GPU allocations.
 */
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { applyKaelWorldShader } from "../shaders/kaelWorldShader";

const loader = new GLTFLoader();
const sceneCache = new Map<string, Promise<THREE.Group>>();

/** Enhance imported glTF materials to unify with KAEL's two-tone + metallic + emissive pipeline. */
export function upgradeKaelMaterials(root: THREE.Object3D): THREE.Object3D {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.layers.set(0);

    const srcMat = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
    if (!srcMat) return;
    const std = srcMat as THREE.MeshStandardMaterial;
    const matName = (std.name || "").toLowerCase();

    // Preserve HDR emissives (candle flames, glowing window panes, poison glow, fire)
    if (std.emissive && (std.emissive.r + std.emissive.g + std.emissive.b > 0.05) && (std.emissiveIntensity ?? 1) > 0.3) {
      const emMat = new THREE.MeshBasicMaterial({
        color: std.emissive.clone().multiplyScalar(Math.max(1.2, std.emissiveIntensity ?? 1.2)),
        toneMapped: false,
      });
      if (matName.includes("window")) {
        emMat.color.set("#FFEAC4").multiplyScalar(1.15);
      } else if (matName.includes("flame") || matName.includes("fire") || matName.includes("lava")) {
        emMat.color.set("#FFB648").multiplyScalar(2.4);
      }
      mesh.material = emMat;
      mesh.castShadow = false;
      return;
    }

    // Metallic gold/iron keep Phong specular highlight inside the two-tone shader
    if (matName.includes("gold") || matName.includes("iron") || matName.includes("steel") || (std.metalness ?? 0) > 0.45) {
      const isGold = matName.includes("gold");
      const phong = new THREE.MeshPhongMaterial({
        color: std.color ? std.color.clone() : new THREE.Color(isGold ? "#D8AE50" : "#5B6478"),
        map: std.map ?? null,
        specular: new THREE.Color(isGold ? "#FFF0B3" : "#A6B4D0"),
        shininess: isGold ? 46 : 32,
        side: std.side,
      });
      if (phong.map) phong.map.colorSpace = THREE.SRGBColorSpace;
      mesh.material = applyKaelWorldShader(phong, 0.7);
      return;
    }

    // Standard stylized Lambert with KAEL two-tone shader
    const lam = new THREE.MeshLambertMaterial({
      color: std.color ? std.color.clone() : new THREE.Color("#ffffff"),
      map: std.map ?? null,
      side: std.side,
      alphaTest: std.alphaTest ?? 0,
    });
    if (lam.map) lam.map.colorSpace = THREE.SRGBColorSpace;
    mesh.material = applyKaelWorldShader(lam, 1.0);
  });
  return root;
}

/** Resolve asset URL seamlessly across both Vite (/assets/...) and Remotion (/public/assets/...). */
export function resolveKaelAssetUrl(url: string): string {
  const clean = url.startsWith("/") ? url : `/${url}`;
  if (typeof window !== "undefined") {
    const w = window as unknown as Record<string, unknown>;
    if (w.remotion_staticFiles !== undefined || w.remotion_isStudio !== undefined || window.location.port === "3000") {
      return clean.startsWith("/public/") ? clean : `/public${clean}`;
    }
  }
  return clean;
}

/** Load and cache a GLB scene by public URL path (e.g. `/assets/environments/royal_nursery.glb`). */
export function loadKaelGLB(url: string): Promise<THREE.Group> {
  const resolved = resolveKaelAssetUrl(url);
  let p = sceneCache.get(resolved);
  if (!p) {
    p = loader
      .loadAsync(resolved)
      .catch(() => loader.loadAsync(resolved.startsWith("/public/") ? resolved.replace(/^\/public/, "") : `/public${resolved}`))
      .then((gltf) => {
        const cloned = gltf.scene.clone(true);
        upgradeKaelMaterials(cloned);
        return cloned;
      });
    sceneCache.set(resolved, p);
  }
  return p.then((g) => g.clone(true));
}

export function clearGLBCache() {
  sceneCache.clear();
}
