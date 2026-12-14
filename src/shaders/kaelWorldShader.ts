/**
 * Stylized World Material Shader for KAEL 3D Environments & Props.
 * Phase 0.5 Upgrade:
 *  - Clean linear-space lighting with neutral-warm / cool-slate separation (no purple contamination)
 *  - Preserves true Royal Crimson (#922D39), Warm Ivory (#F1E5CB), and Royal Gold (#D8AE50) hues
 *  - Subtle height-based architectural crevice Ambient Occlusion near floor/wall junctions
 *  - Respects single PBR-Neutral tone-mapping pass in EffectComposer
 */
import * as THREE from "three";

export const KAEL_WORLD_UNIFORMS = {
  uLitCol: { value: new THREE.Vector3(1.38, 1.32, 1.22) },
  uShadeCol: { value: new THREE.Vector3(0.52, 0.53, 0.59) },
  uShadeLift: { value: new THREE.Vector3(0.02, 0.02, 0.03) },
  uLambert: { value: 0.48 },
  uSideK: { value: 0.88 },
  uTerm: { value: 0.22 },
  uBounce: { value: new THREE.Vector3(0.04, 0.035, 0.025) },
  uSat: { value: 1.0 },
  uAoStrength: { value: 0.22 },
};

export const LFB_SHADOW_CAPTURE = THREE.ShaderChunk.lights_fragment_begin
  .replace(
    "directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ]",
    "sunVis = ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ]"
  )
  .replace(
    "vDirectionalShadowCoord[ i ] ) : 1.0;",
    "vDirectionalShadowCoord[ i ] ) : 1.0;\n\t\tdirectLight.color *= sunVis;"
  );

if (!LFB_SHADOW_CAPTURE.includes("directLight.color *= sunVis")) {
  throw new Error("kaelWorldShader.ts: Three.js lights_fragment_begin chunk mismatch");
}

const WORLD_VERT_EXT = /* glsl */ `
#include <common>
varying vec3 vKaelWorldPos;
`;

const WORLD_VERT_POS = /* glsl */ `
#include <worldpos_vertex>
vec4 kWp = vec4( transformed, 1.0 );
#ifdef USE_INSTANCING
  kWp = instanceMatrix * kWp;
#endif
vKaelWorldPos = ( modelMatrix * kWp ).xyz;
`;

const TWO_TONE_WORLD_GLSL = /* glsl */ `
#if NUM_DIR_LIGHTS > 0
{
  vec3 sunV = normalize( directionalLights[ 0 ].direction );
  vec3 upV = normalize( ( viewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz );
  float ndl = max( dot( geometryNormal, sunV ), 0.0 );
  float sunTerm = sunVis * smoothstep( 0.0, max( uTerm, 0.03 ), ndl );
  float skyK = mix( uSideK, 1.0, 0.5 + 0.5 * dot( geometryNormal, upV ) );
  vec3 lit = uLitCol * mix( 1.0, ndl, uLambert );
  float facing = max( dot( geometryNormal, geometryViewDir ), 0.0 );
  float lum = dot( diffuseColor.rgb, vec3( 0.2126, 0.7152, 0.0722 ) );
  vec3 alb = max( mix( vec3( lum ), diffuseColor.rgb, uSat ), 0.0 );

  // Subtle floor-junction / furniture contact Ambient Occlusion (no crushed black)
  float floorAO = 1.0 - uAoStrength * ( 1.0 - smoothstep( 0.0, 0.38, max( vKaelWorldPos.y, 0.0 ) ) ) * ( 1.0 - abs( dot( geometryNormal, upV ) ) * 0.55 );

  vec3 shadeTarget = mix( uShadeCol, lit, sunTerm );
  reflectedLight.directDiffuse = alb * floorAO * (
    shadeTarget * skyK
    + uBounce * facing * clamp( 1.0 - dot( geometryNormal, upV ), 0.0, 1.0 ) * ( 1.0 - sunTerm )
  ) + uShadeLift * LIFT_K * ( 1.0 - sunTerm );

  // Preserve subtle natural hemisphere fill so shadows retain architectural detail
  reflectedLight.indirectDiffuse *= 0.42 * floorAO;
}
#endif
`;

const WORLD_DECL = /* glsl */ `
#include <common>
varying vec3 vKaelWorldPos;
uniform vec3 uLitCol;
uniform vec3 uShadeCol;
uniform vec3 uShadeLift;
uniform float uLambert;
uniform float uSideK;
uniform float uTerm;
uniform vec3 uBounce;
uniform float uSat;
uniform float uAoStrength;
`;

export function applyKaelWorldShader<T extends THREE.MeshLambertMaterial | THREE.MeshPhongMaterial>(
  mat: T,
  liftK = 1.0
): T {
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, KAEL_WORLD_UNIFORMS);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", WORLD_VERT_EXT)
      .replace("#include <worldpos_vertex>", WORLD_VERT_POS);
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `${WORLD_DECL}\n#define LIFT_K ${liftK.toFixed(3)}`)
      .replace("#include <lights_fragment_begin>", `float sunVis = 1.0;\n${LFB_SHADOW_CAPTURE}`)
      .replace("#include <lights_fragment_end>", `#include <lights_fragment_end>\n${TWO_TONE_WORLD_GLSL}`);
  };
  mat.customProgramCacheKey = () => `kaelWorld_v2_${liftK.toFixed(3)}`;
  mat.needsUpdate = true;
  return mat;
}

/** Pre-invert PBR Neutral tone map so target hex colors for self-lit sky/emissives hit exact sRGB targets. */
function neutralCurve(c: number[]): number[] {
  const x = Math.min(c[0], c[1], c[2]);
  const off = x < 0.08 ? x - 6.25 * x * x : 0.04;
  const v = c.map((k) => k - off);
  const peak = Math.max(v[0], v[1], v[2]);
  const S = 0.76;
  if (peak < S) return v;
  const d = 1 - S;
  const np = 1 - (d * d) / (peak + d - S);
  const g = 1 - 1 / (0.15 * (peak - np) + 1);
  return v.map((k) => ((k * np) / peak) * (1 - g) + np * g);
}

export function untoneColor(target: THREE.ColorRepresentation, out = new THREE.Color()): THREE.Color {
  const t = new THREE.Color(target);
  const tt = [t.r, t.g, t.b].map((k) => Math.min(k, 0.985));
  let c = tt.slice();
  for (let i = 0; i < 60; i++) {
    const y = neutralCurve(c);
    c = c.map((k, j) => Math.max(0, k + (tt[j] - y[j])));
  }
  return out.setRGB(c[0], c[1], c[2], THREE.LinearSRGBColorSpace);
}
