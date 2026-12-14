/**
 * Custom 2.5D Character Cel-Lighting & Rim-Shadow Shader for KAEL.
 * Combines:
 *  - Directional key-light side gradient (with optional normal/shading mask)
 *  - Chromatic shadow tinting (never grey/black crush)
 *  - Cast shadow reception with readability floor (faces remain clear in night/dark scenes)
 *  - Crisp inner-edge silhouette rim light (detects alpha boundary inward, zero outer box halo)
 *  - Gold metallic highlight lift & supernatural eye/aura glow support
 */
import * as THREE from "three";
import { LFB_SHADOW_CAPTURE } from "./kaelWorldShader";

export const KAEL_CHAR_GLOBAL_UNIFORMS = {
  uCharTint: { value: new THREE.Vector3(1.0, 0.97, 0.94) },
  uCharShadowTint: { value: new THREE.Vector3(0.68, 0.66, 0.86) },
  uCharShadeFloor: { value: 0.78 },
  uCharHeadGrad: { value: 0.22 },
  uCharBodyGrad: { value: 0.28 },
  uCharRimCol: { value: new THREE.Vector3(1.15, 0.88, 0.42) },
  uCharRimStrength: { value: 0.45 },
  uCharRimPower: { value: 2.5 },
  uCharPx: { value: 1.0 },
};

const CHAR_DECL = /* glsl */ `
#include <common>
uniform vec3 uCharTint;
uniform vec3 uCharShadowTint;
uniform float uCharShadeFloor;
uniform float uCharHeadGrad;
uniform float uCharBodyGrad;
uniform vec3 uCharRimCol;
uniform float uCharRimStrength;
uniform float uCharRimPower;
uniform float uCharPx;
uniform vec3 uGlowColor;
uniform float uGlowStrength;
uniform float uGoldLift;
uniform float uFlipFacing;
`;

const CHAR_LIGHT_FRAG = /* glsl */ `
vec3 baseCol = diffuseColor.rgb;
// Normalize tint brightness slightly so skin/ivory stay readable across light presets
float tintLum = max( dot( uCharTint, vec3( 0.2126, 0.7152, 0.0722 ) ), 0.25 );
vec3 normTint = mix( uCharTint, uCharTint / pow( tintLum, 0.55 ), 0.65 );
vec3 outgoingLight = baseCol * normTint;

#if NUM_DIR_LIGHTS > 0
{
  vec3 sunV = normalize( directionalLights[ 0 ].direction );
  // Horizontal light alignment on the 2D card (+1 = sun on screen right, -1 = left)
  float side = sign( sunV.x ) * smoothstep( 0.0, 0.35, abs( sunV.x ) );
  // Vertical zone split: head (~upper 36% of character card) vs body
  float headZone = smoothstep( 0.60, 0.68, vMapUv.y );
  float halfW = mix( 0.22, 0.18, headZone );
  float cardX = clamp( ( vMapUv.x - 0.5 ) / halfW, -1.0, 1.0 ) * ( uFlipFacing < 0.0 ? -1.0 : 1.0 );
  float lightAlign = cardX * side; // +1 on sun-facing side, -1 on shadow side

  float gradAmt = mix( uCharBodyGrad, uCharHeadGrad, headZone );
  float farMask = smoothstep( -0.18, 0.88, -lightAlign );
  float celStep = smoothstep( -0.25, 0.15, -lightAlign ) * 0.45 + farMask * 0.55;

  // Apply chromatic shadow tint rather than desaturating
  vec3 formTint = mix( vec3( 1.0 ), uCharShadowTint, celStep * gradAmt * 1.45 );
  float shadeDarken = 1.0 - gradAmt * 0.58 * celStep;

  // Gold metallic warmth preservation (detect warm high-chroma gold hues)
  float goldness = smoothstep( 0.12, 0.35, baseCol.r - baseCol.b ) * smoothstep( 0.18, 0.45, baseCol.g );
  float goldSpec = goldness * uGoldLift * smoothstep( 0.05, 0.85, lightAlign );

  // Cast shadow reception with readability floor
  float shadowFactor = mix( uCharShadeFloor, 1.0, sunVis );
  vec3 castTint = mix( uCharShadowTint * 0.92, vec3( 1.0 ), sunVis );

  outgoingLight *= formTint * shadeDarken * shadowFactor * castTint;
  outgoingLight += baseCol * vec3( 1.25, 1.05, 0.55 ) * goldSpec;

  // Top-of-head & shoulder subtle zenith catchlight
  float topBoost = 1.0 + 0.06 * smoothstep( 0.55, 0.95, vMapUv.y ) * max( sunV.y, 0.0 );
  outgoingLight *= topBoost;

  #ifdef USE_MAP
  {
    // Crisp INNER silhouette rim light toward key/rim direction (zero outer halo)
    float sl = length( sunV.xy );
    vec2 dir2 = sl > 1e-4 ? sunV.xy / sl : vec2( 0.7, 0.7 );
    vec2 stepUv = ( 2.4 * uCharPx ) * ( dir2.x * dFdx( vMapUv ) + dir2.y * dFdy( vMapUv ) );
    float outsideAlpha = texture2D( map, clamp( vMapUv + stepUv, 0.0, 1.0 ) ).a;
    float innerEdge = smoothstep( 0.65, 0.15, outsideAlpha );
    float rimMask = pow( innerEdge, max( 0.5, 3.0 - uCharRimPower ) ) * smoothstep( 0.05, 0.45, sl + 0.25 );
    float rimVis = mix( 0.45, 1.0, sunVis );
    outgoingLight += uCharRimCol * uCharRimStrength * rimMask * rimVis;
  }
  #endif
}
#endif

// Optional supernatural eye/aura glow (triggers HDR bloom when > 1.0)
outgoingLight += uGlowColor * uGlowStrength;
`;

export interface KaelCharMaterialOptions {
  map: THREE.Texture;
  goldLift?: number;
  glowColor?: THREE.ColorRepresentation;
  glowStrength?: number;
  alphaTest?: number;
}

export function createKaelCharacterMaterial(opts: KaelCharMaterialOptions): THREE.MeshLambertMaterial {
  const mat = new THREE.MeshLambertMaterial({
    map: opts.map,
    transparent: false,
    alphaTest: opts.alphaTest ?? 0.5,
    side: THREE.DoubleSide,
  });
  mat.alphaToCoverage = false;
  const perMatUniforms = {
    uGlowColor: { value: new THREE.Color(opts.glowColor ?? "#D8AE50") },
    uGlowStrength: { value: opts.glowStrength ?? 0.0 },
    uGoldLift: { value: opts.goldLift ?? 0.35 },
    uFlipFacing: { value: 1.0 },
  };
  mat.userData.kaelUniforms = perMatUniforms;

  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, KAEL_CHAR_GLOBAL_UNIFORMS, perMatUniforms);
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", CHAR_DECL)
      .replace("#include <lights_fragment_begin>", `float sunVis = 1.0;\n${LFB_SHADOW_CAPTURE}`)
      .replace(
        "vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;",
        CHAR_LIGHT_FRAG
      );
  };
  mat.customProgramCacheKey = () => "kaelCharShader_v1";
  return mat;
}
