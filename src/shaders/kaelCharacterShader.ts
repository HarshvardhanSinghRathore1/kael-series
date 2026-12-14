/**
 * Custom 2.5D Character Cel-Lighting & Rim-Shadow Shader for KAEL (Phase 0.5).
 * Upgrades:
 *  - Natural skin-tone protection (prevents purple/grey mud in shadows)
 *  - Smooth 3-band anime cel shading (lit -> mid -> shadow) aligned with key light
 *  - Crisp metallic gold specular response & material-specific cloth contrast
 *  - Clean inner silhouette rim light (zero outer card halo)
 *  - Supernatural glow hook reserved for Kael magic moments
 */
import * as THREE from "three";
import { LFB_SHADOW_CAPTURE } from "./kaelWorldShader";

export const KAEL_CHAR_GLOBAL_UNIFORMS = {
  uCharTint: { value: new THREE.Vector3(1.0, 0.98, 0.95) },
  uCharShadowTint: { value: new THREE.Vector3(0.84, 0.85, 0.92) },
  uCharShadeFloor: { value: 0.84 },
  uCharHeadGrad: { value: 0.16 },
  uCharBodyGrad: { value: 0.22 },
  uCharRimCol: { value: new THREE.Vector3(1.05, 0.90, 0.62) },
  uCharRimStrength: { value: 0.34 },
  uCharRimPower: { value: 2.6 },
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

// White-balance-safe tint normalization so skin and Warm Ivory stay natural
float tintLum = max( dot( uCharTint, vec3( 0.2126, 0.7152, 0.0722 ) ), 0.35 );
vec3 normTint = mix( uCharTint, uCharTint / pow( tintLum, 0.65 ), 0.72 );

// Detect warm skin & pale porcelain pixels to prevent muddy purple/grey contamination
float skinMask = smoothstep( 0.04, 0.18, baseCol.r - baseCol.b )
               * smoothstep( 0.01, 0.10, baseCol.r - baseCol.g )
               * smoothstep( 0.22, 0.45, baseCol.r );
vec3 safeTint = mix( normTint, mix( vec3( 1.0 ), normTint, 0.48 ), skinMask );
vec3 outgoingLight = baseCol * safeTint;
float rimGlowAcc = 0.0;

#if NUM_DIR_LIGHTS > 0
{
  vec3 sunV = normalize( directionalLights[ 0 ].direction );
  float side = sign( sunV.x ) * smoothstep( 0.0, 0.35, abs( sunV.x ) );
  float headZone = smoothstep( 0.62, 0.72, vMapUv.y );
  float halfW = mix( 0.22, 0.16, headZone );
  float cardX = clamp( ( vMapUv.x - 0.5 ) / halfW, -1.0, 1.0 ) * ( uFlipFacing < 0.0 ? -1.0 : 1.0 );
  float lightAlign = cardX * side;

  float gradAmt = mix( uCharBodyGrad, uCharHeadGrad, headZone );
  // 3-level cel shading step: crisp highlight, clean midtone, soft shadow edge
  float midStep = smoothstep( -0.10, 0.18, -lightAlign );
  float deepStep = smoothstep( 0.32, 0.72, -lightAlign );
  float celFactor = midStep * 0.42 + deepStep * 0.58;

  // Skin shadows shift subtly warm-peach/rose instead of purple/grey
  vec3 skinShadowCol = vec3( 0.94, 0.82, 0.80 );
  vec3 effectiveShadowTint = mix( uCharShadowTint, mix( skinShadowCol, uCharShadowTint, 0.28 ), skinMask );

  vec3 formTint = mix( vec3( 1.0 ), effectiveShadowTint, celFactor * gradAmt * 1.2 );
  float shadeDarken = 1.0 - gradAmt * 0.42 * celFactor;

  // Material-specific metallic gold highlight response
  float goldness = smoothstep( 0.14, 0.36, baseCol.r - baseCol.b ) * smoothstep( 0.20, 0.48, baseCol.g ) * ( 1.0 - skinMask );
  float goldSpec = goldness * uGoldLift * smoothstep( 0.0, 0.82, lightAlign );

  // Preserve luminous golden/pale eyes in dark scenes while grounding cloth & shadows
  float eyeHighlight = headZone * smoothstep( 0.58, 0.90, dot( baseCol, vec3( 0.28, 0.50, 0.22 ) ) ) * ( 1.0 - skinMask );
  float effFloor = mix( uCharShadeFloor, max( uCharShadeFloor, 0.84 ), max( skinMask, eyeHighlight ) );
  float shadowFactor = mix( effFloor, 1.0, sunVis );

  outgoingLight *= formTint * shadeDarken * shadowFactor;
  outgoingLight += baseCol * vec3( 1.25, 1.05, 0.52 ) * goldSpec;
  outgoingLight += baseCol * eyeHighlight * 0.14 * ( 1.0 - sunVis );

  // Subtle zenith key catchlight on hair crown & shoulders
  float topBoost = 1.0 + 0.05 * smoothstep( 0.62, 0.95, vMapUv.y ) * max( sunV.y, 0.0 );
  outgoingLight *= topBoost;

  #ifdef USE_MAP
  {
    // Crisp INNER silhouette rim light (never leaks outside alpha boundary)
    float sl = length( sunV.xy );
    vec2 dir2 = sl > 1e-4 ? sunV.xy / sl : vec2( 0.7, 0.7 );
    vec2 stepUv = ( 2.0 * uCharPx ) * ( dir2.x * dFdx( vMapUv ) + dir2.y * dFdy( vMapUv ) );
    float outsideAlpha = texture2D( map, clamp( vMapUv + stepUv, 0.0, 1.0 ) ).a;
    float innerEdge = smoothstep( 0.65, 0.15, outsideAlpha );
    float rimMask = pow( innerEdge, max( 0.5, 3.0 - uCharRimPower ) ) * smoothstep( 0.05, 0.45, sl + 0.25 );
    float rimVis = mix( 0.45, 1.0, sunVis );
    rimGlowAcc = rimMask;
    outgoingLight += uCharRimCol * uCharRimStrength * rimMask * rimVis * ( 1.0 - skinMask * 0.35 );
  }
  #endif
}
#endif

// Rim- and eye-selective supernatural energy glow (never washes out face/clothing)
outgoingLight += uGlowColor * uGlowStrength * ( 0.25 + 1.6 * rimGlowAcc );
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
    uGoldLift: { value: opts.goldLift ?? 0.38 },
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
  mat.customProgramCacheKey = () => "kaelCharShader_v2";
  return mat;
}
