/**
 * Shared colour identity and sRGB <-> Linear colour-management utilities for KAEL.
 * Enforces single-pass colour space conversion so sRGB textures and hex palettes
 * convert cleanly to linear lighting space without double gamma correction.
 */
import * as THREE from "three";

export const SUN_KINGDOM_PALETTE = {
  royalGold: "#D8AE50",
  royalGoldHighlight: "#F3D98B",
  royalGoldShadow: "#8C6520",
  warmIvory: "#F1E5CB",
  ivoryShade: "#C9B79A",
  royalCrimson: "#922D39",
  crimsonBright: "#B43E4B",
  deepBurgundy: "#481B29",
  midnightBlue: "#172139",
  shadowViolet: "#30234D",
  charcoal: "#20212A",
  inkCharacter: "#1E1626",
  inkWorld: "#0D0B12",
  parchmentStone: "#C7B89E",
  warmLimestone: "#D8CCB4",
  weatheredSlate: "#4E5568",
  darkTimber: "#4E3427",
  royalOak: "#765038",
  enemySteel: "#383B48",
  enemyCrimson: "#631F28",
} as const;

export const SKIN_PALETTE = {
  royalPorcelain: { base: "#F7DEC9", shadow: "#D7AC96", blush: "#E5A59A", lip: "#B85D66" },
  warmIvory: { base: "#EED0B7", shadow: "#C79C84", blush: "#D9968A", lip: "#A8595F" },
  sunKissed: { base: "#DFB08C", shadow: "#B37E5F", blush: "#CA816E", lip: "#964E4A" },
  weatheredBronze: { base: "#BA8765", shadow: "#8B5D44", blush: "#9F6852", lip: "#7B3F3B" },
  newbornPeach: { base: "#FAE3D3", shadow: "#DFB8A6", blush: "#F2B6AE", lip: "#D48486" },
} as const;

/** Convert sRGB hex color to THREE.Color in linear working space (Three r175 color management). */
export function srgbToLinearColor(hex: string): THREE.Color {
  return new THREE.Color(hex); // Three r175 Color(hex) automatically converts sRGB -> Linear when ColorManagement.enabled = true
}

/** Convert linear [r, g, b] to sRGB hex string. */
export function linearToSrgbHex(r: number, g: number, b: number): string {
  const c = new THREE.Color().setRGB(r, g, b, THREE.LinearSRGBColorSpace);
  return `#${c.getHexString(THREE.SRGBColorSpace)}`;
}

/** Multiply hex sRGB color in linear space (preserves hue/chroma cleanly under lighting). */
export function scaleHexLinear(hex: string, factor: [number, number, number]): string {
  const c = new THREE.Color(hex);
  const lin = [c.r * factor[0], c.g * factor[1], c.b * factor[2]];
  return linearToSrgbHex(
    Math.min(1, Math.max(0, lin[0])),
    Math.min(1, Math.max(0, lin[1])),
    Math.min(1, Math.max(0, lin[2]))
  );
}

/** Ensure Three.js global color management is enabled (called once on renderer/engine init). */
export function initColorManagement(renderer?: THREE.WebGLRenderer): void {
  THREE.ColorManagement.enabled = true;
  if (renderer) {
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NoToneMapping; // Handled cleanly once by EffectComposer ToneMappingEffect (NEUTRAL)
    renderer.toneMappingExposure = 1.0;
  }
}
