/**
 * Unified 3D Lighting Rig & Sky Dome Controller for KAEL (Phase 0.5).
 * Features:
 *  - Tightened directional shadow frustum for crisp character silhouette & furniture shadows
 *  - Calibrated shadow bias to prevent shadow acne and peter-panning
 *  - Clean camera-relative or scene-coherent sun placement
 */
import * as THREE from "three";
import { LIGHTING_PRESETS, type LightingPresetId, type KaelLightingPreset } from "./presets";
import { KAEL_WORLD_UNIFORMS, untoneColor } from "../shaders/kaelWorldShader";
import { KAEL_CHAR_GLOBAL_UNIFORMS } from "../shaders/kaelCharacterShader";
import { NOINK_LAYER } from "../shaders/inkPass";

const SKY_VERT = /* glsl */ `
varying vec3 vDir;
void main() {
  vDir = normalize(position);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

const SKY_FRAG = /* glsl */ `
uniform vec3 c0, c1, c2, c3, c4;
uniform vec4 el;
varying vec3 vDir;
void main() {
  float a = degrees(asin(clamp(vDir.y, -1.0, 1.0)));
  vec3 col = mix(c0, c1, smoothstep(el.x, el.y, a));
  col = mix(col, c2, smoothstep(el.y, el.z, a));
  col = mix(col, c3, smoothstep(el.z, el.w, a));
  col = mix(col, c4, smoothstep(el.w, el.w + 22.0, a));
  gl_FragColor = vec4(col, 1.0);
}`;

export class KaelLightingRig {
  readonly group = new THREE.Group();
  readonly keyLight: THREE.DirectionalLight;
  readonly fillLight: THREE.DirectionalLight;
  readonly rimLight: THREE.DirectionalLight;
  readonly hemiLight: THREE.HemisphereLight;
  readonly candlePoint: THREE.PointLight;
  readonly skyMesh: THREE.Mesh;
  readonly skyMat: THREE.ShaderMaterial;
  readonly sunDir = new THREE.Vector3(0.5, 0.7, 0.4).normalize();

  private currentPreset: KaelLightingPreset = LIGHTING_PRESETS.royal_golden_morning;

  constructor(shadowMapSize = 2048) {
    this.group.name = "KaelLightingRig";

    this.keyLight = new THREE.DirectionalLight("#FFE2AE", 3.1);
    this.keyLight.castShadow = true;
    this.keyLight.shadow.mapSize.set(shadowMapSize, shadowMapSize);
    this.keyLight.shadow.camera.near = 0.5;
    this.keyLight.shadow.camera.far = 65;
    const d = 8.5;
    this.keyLight.shadow.camera.left = -d;
    this.keyLight.shadow.camera.right = d;
    this.keyLight.shadow.camera.top = d;
    this.keyLight.shadow.camera.bottom = -d;
    this.keyLight.shadow.bias = -0.00022;
    this.keyLight.shadow.normalBias = 0.014;
    this.keyLight.shadow.radius = 2.2;
    this.group.add(this.keyLight);
    this.group.add(this.keyLight.target);

    this.fillLight = new THREE.DirectionalLight("#C5D7F2", 0.9);
    this.group.add(this.fillLight);

    this.rimLight = new THREE.DirectionalLight("#FFE5AD", 1.0);
    this.group.add(this.rimLight);

    this.hemiLight = new THREE.HemisphereLight("#E3ECFA", "#A68E72", 0.72);
    this.group.add(this.hemiLight);

    this.candlePoint = new THREE.PointLight("#FFAE52", 0, 12, 1.6);
    this.candlePoint.position.set(1.8, 1.4, -1.6);
    this.group.add(this.candlePoint);

    this.skyMat = new THREE.ShaderMaterial({
      vertexShader: SKY_VERT,
      fragmentShader: SKY_FRAG,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: {
        c0: { value: new THREE.Color() },
        c1: { value: new THREE.Color() },
        c2: { value: new THREE.Color() },
        c3: { value: new THREE.Color() },
        c4: { value: new THREE.Color() },
        el: { value: new THREE.Vector4(0, 5, 13, 24) },
      },
    });
    this.skyMesh = new THREE.Mesh(new THREE.SphereGeometry(500, 32, 20), this.skyMat);
    this.skyMesh.layers.set(NOINK_LAYER);
    this.skyMesh.userData.noInk = true;
    this.group.add(this.skyMesh);
  }

  /** Dynamically adjust shadow frustum size for tight interiors vs wide exterior cityscapes. */
  setShadowFrustumHalfSize(halfSize: number) {
    const cam = this.keyLight.shadow.camera;
    if (Math.abs(cam.right - halfSize) > 0.1) {
      cam.left = -halfSize;
      cam.right = halfSize;
      cam.top = halfSize;
      cam.bottom = -halfSize;
      cam.updateProjectionMatrix();
    }
  }

  applyPreset(
    presetId: LightingPresetId,
    scene: THREE.Scene,
    cameraPos: THREE.Vector3,
    focusTarget: THREE.Vector3 = new THREE.Vector3(0, 1.0, 0),
    timeSec = 0,
    shadowIntensity = 1.0,
    frustumHalfSize = 8.5
  ): KaelLightingPreset {
    const p = LIGHTING_PRESETS[presetId];
    this.currentPreset = p;
    this.setShadowFrustumHalfSize(frustumHalfSize);

    const fwd = new THREE.Vector3().subVectors(focusTarget, cameraPos).setY(0);
    if (fwd.lengthSq() < 1e-4) fwd.set(0, 0, -1);
    fwd.normalize();
    const right = new THREE.Vector3().crossVectors(fwd, new THREE.Vector3(0, 1, 0)).normalize();

    const az = (p.az * Math.PI) / 180;
    const el = (p.el * Math.PI) / 180;
    this.sunDir
      .copy(fwd)
      .multiplyScalar(Math.cos(az) * Math.cos(el))
      .addScaledVector(right, Math.sin(az) * Math.cos(el))
      .addScaledVector(new THREE.Vector3(0, 1, 0), Math.sin(el))
      .normalize();

    this.keyLight.position.copy(focusTarget).addScaledVector(this.sunDir, 22);
    this.keyLight.target.position.copy(focusTarget);
    this.keyLight.color.set(p.sunColor);
    this.keyLight.intensity = p.sunIntensity;
    this.keyLight.castShadow = shadowIntensity > 0.05;

    this.fillLight.position.copy(focusTarget).addScaledVector(right, -12).add(new THREE.Vector3(0, 8, 7));
    this.fillLight.color.set(p.fillColor);
    this.fillLight.intensity = p.fillIntensity;

    this.rimLight.position.copy(focusTarget).addScaledVector(fwd, 10).add(new THREE.Vector3(0, 5.5, 0));
    this.rimLight.color.set(p.rimLightColor);
    this.rimLight.intensity = p.rimLightIntensity;

    this.hemiLight.color.set(p.hemiSky);
    this.hemiLight.groundColor.set(p.hemiGround);
    this.hemiLight.intensity = p.hemiIntensity;

    if (presetId === "candlelit_bedroom" || presetId === "burning_kingdom") {
      const flicker = 1.0 + 0.11 * Math.sin(timeSec * 9.3) + 0.06 * Math.cos(timeSec * 17.1);
      this.candlePoint.intensity = (presetId === "burning_kingdom" ? 4.8 : 2.6) * flicker;
      this.candlePoint.color.set(presetId === "burning_kingdom" ? "#FF5C24" : "#FFB459");
    } else {
      this.candlePoint.intensity = 0;
    }

    const stops = p.skyStops;
    untoneColor(stops[0], this.skyMat.uniforms.c0.value);
    untoneColor(stops[1], this.skyMat.uniforms.c1.value);
    untoneColor(stops[2], this.skyMat.uniforms.c2.value);
    untoneColor(stops[3], this.skyMat.uniforms.c3.value);
    untoneColor(stops[4], this.skyMat.uniforms.c4.value);
    this.skyMat.uniforms.el.value.set(p.skyElevations[0], p.skyElevations[1], p.skyElevations[2], p.skyElevations[3]);
    this.skyMesh.position.copy(cameraPos);

    scene.fog = new THREE.Fog(untoneColor(p.fogColor), p.fogNear, p.fogFar);

    KAEL_WORLD_UNIFORMS.uLitCol.value.set(...p.litCol);
    KAEL_WORLD_UNIFORMS.uShadeCol.value.set(...p.shadeCol);
    KAEL_WORLD_UNIFORMS.uShadeLift.value.set(...p.shadeLift);
    KAEL_WORLD_UNIFORMS.uLambert.value = p.lambert;
    KAEL_WORLD_UNIFORMS.uSideK.value = p.sideK;
    KAEL_WORLD_UNIFORMS.uTerm.value = p.term;
    KAEL_WORLD_UNIFORMS.uBounce.value.set(...p.bounce);
    KAEL_WORLD_UNIFORMS.uSat.value = p.worldSat;

    KAEL_CHAR_GLOBAL_UNIFORMS.uCharTint.value.set(...p.charTint);
    KAEL_CHAR_GLOBAL_UNIFORMS.uCharShadowTint.value.set(...p.charShadowTint);
    KAEL_CHAR_GLOBAL_UNIFORMS.uCharShadeFloor.value = THREE.MathUtils.lerp(1.0, p.charShadeFloor, shadowIntensity);
    KAEL_CHAR_GLOBAL_UNIFORMS.uCharHeadGrad.value = p.charHeadGrad;
    KAEL_CHAR_GLOBAL_UNIFORMS.uCharBodyGrad.value = p.charBodyGrad;
    KAEL_CHAR_GLOBAL_UNIFORMS.uCharRimCol.value.set(...p.charRimCol);
    KAEL_CHAR_GLOBAL_UNIFORMS.uCharRimStrength.value = p.charRimStrength;
    KAEL_CHAR_GLOBAL_UNIFORMS.uCharRimPower.value = p.charRimPower;

    return p;
  }

  getPreset() {
    return this.currentPreset;
  }

  dispose() {
    this.skyMesh.geometry.dispose();
    this.skyMat.dispose();
  }
}
