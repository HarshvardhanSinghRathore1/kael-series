/**
 * World-geometry ink outline pass for KAEL (silhouettes & creases on layer 0).
 * Uses an intermediate tmpTarget + copy pass with needsSwap=false to prevent WebGL
 * read/write feedback loops while keeping the composer's depth buffer intact.
 */
import * as THREE from "three";
import { Pass } from "postprocessing";

export const NOINK_LAYER = 3;

export interface InkPassOptions {
  color?: THREE.ColorRepresentation;
  strength?: number;
  widthNear?: number;
  widthFar?: number;
  distNear?: number;
  distFar?: number;
  creaseScale?: number;
  depthLo?: number;
  depthHi?: number;
  angleLo?: number;
  angleHi?: number;
  concaveGain?: number;
  farOpacity?: number;
  fadeNear?: number;
  fadeFar?: number;
}

const DEF: Required<InkPassOptions> = {
  color: "#0D0B12",
  strength: 0.96,
  widthNear: 4.2,
  widthFar: 2.6,
  distNear: 4.5,
  distFar: 85,
  creaseScale: 0.78,
  depthLo: 0.012,
  depthHi: 0.032,
  angleLo: 34,
  angleHi: 52,
  concaveGain: 0.72,
  farOpacity: 0.9,
  fadeNear: 120,
  fadeFar: 380,
};

const FS_VERT = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

const NORMAL_VERT = /* glsl */ `
#include <common>
uniform mat3 cutUv;
varying vec3 vN;
varying vec3 vV;
varying vec2 vCut;
void main() {
  #include <beginnormal_vertex>
  #include <defaultnormal_vertex>
  vN = transformedNormal;
  vCut = (cutUv * vec3(uv, 1.0)).xy;
  #include <begin_vertex>
  #include <project_vertex>
  vV = mvPosition.xyz;
}`;

const NORMAL_FRAG = /* glsl */ `
uniform sampler2D tCut;
uniform float cut;
varying vec3 vN;
varying vec3 vV;
varying vec2 vCut;
void main() {
  if (cut > 0.0 && texture2D(tCut, vCut).a < cut) discard;
  vec3 n;
  if (dot(vN, vN) < 1e-8) n = normalize(cross(dFdx(vV), dFdy(vV)));
  else n = normalize(vN) * (gl_FrontFacing ? 1.0 : -1.0);
  gl_FragColor = vec4(n, 1.0);
}`;

const MASK_FRAG = /* glsl */ `
#include <packing>
uniform sampler2D tNormal;
uniform sampler2D tDepth;
uniform sampler2D tMainDepth;
uniform vec2 texel;
uniform float cNear;
uniform float cFar;
uniform float p00;
uniform float p11;
uniform float wNear;
uniform float wFar;
uniform float dNear;
uniform float dFar;
uniform float creaseScale;
uniform float depthLo;
uniform float depthHi;
uniform float cosLo;
uniform float cosHi;
uniform float concaveGain;
uniform float farOpacity;
uniform float fadeNear;
uniform float fadeFar;
uniform float strength;
uniform float useMain;
uniform float pxScale;
uniform vec2 fogRange;
uniform float fogStart;
varying vec2 vUv;

const vec2 STEP[4] = vec2[4](vec2(1.0, 0.0), vec2(0.0, 1.0), vec2(1.0, 1.0), vec2(1.0, -1.0));
const float SLEN[4] = float[4](1.0, 1.0, 1.41421, 1.41421);
#define RMAX 8

float dist(sampler2D t, vec2 uv) { return -perspectiveDepthToViewZ(textureLod(t, uv, 0.0).x, cNear, cFar); }
vec3 viewPos(vec2 uv, float d) { vec2 n = uv * 2.0 - 1.0; return vec3(n.x * d / p00, n.y * d / p11, -d); }

float crease(vec3 n0, vec3 P0, float zc, vec2 uq, float zq) {
  vec4 nq = textureLod(tNormal, uq, 0.0);
  if (nq.a < 0.5 || abs(zq - zc) > zc * depthLo) return 0.0;
  float k = 1.0 - smoothstep(cosHi, cosLo, dot(n0, nq.xyz));
  if (dot(viewPos(uq, zq) - P0, n0) > 0.0) k *= concaveGain;
  return k;
}

void main() {
  vec4 nc = textureLod(tNormal, vUv, 0.0);
  if (nc.a < 0.5) { gl_FragColor = vec4(0.0); return; }
  float zc = dist(tDepth, vUv);

  if (useMain > 0.5) {
    float zm = dist(tMainDepth, vUv);
    zm = min(zm, dist(tMainDepth, vUv + vec2(texel.x, 0.0)));
    zm = min(zm, dist(tMainDepth, vUv - vec2(texel.x, 0.0)));
    zm = min(zm, dist(tMainDepth, vUv + vec2(0.0, texel.y)));
    zm = min(zm, dist(tMainDepth, vUv - vec2(0.0, texel.y)));
    if (zm < zc * 0.985 - 0.03) { gl_FragColor = vec4(0.0); return; }
  }

  float t = clamp(log(max(zc, 0.01) / dNear) / log(dFar / dNear), 0.0, 1.0);
  float w = mix(wNear, wFar, t) * pxScale;
  float hc = 0.5 * w * creaseScale;
  float Wc = 1.0 / max(zc, 0.01);
  vec3 n0 = nc.xyz;
  vec3 P0 = viewPos(vUv, zc);
  float eD = 0.0, eN = 0.0;
  for (int a = 0; a < 4; a++) {
    for (int r = 1; r <= RMAX; r++) {
      vec2 o = STEP[a] * texel * float(r);
      float d = (float(r) - 0.5) * SLEN[a];
      float cw = clamp(w + 0.5 - d, 0.0, 1.0);
      float ch = clamp(hc + 0.5 - d, 0.0, 1.0);
      if (cw <= 0.0 && ch <= 0.0) break;
      float z1 = dist(tDepth, vUv - o), z2 = dist(tDepth, vUv + o);
      float s = (1.0 / max(z1, 0.01) + 1.0 / max(z2, 0.01) - 2.0 * Wc) / Wc;
      eD = max(eD, smoothstep(depthLo, depthHi, -s) * cw);
      if (ch > 0.0) eN = max(eN, max(crease(n0, P0, zc, vUv - o, z1), crease(n0, P0, zc, vUv + o, z2)) * ch);
    }
  }

  float ink = max(eD, eN) * strength * mix(1.0, farOpacity, t) * (1.0 - smoothstep(fadeNear, fadeFar, zc));
  float f0 = max(fogRange.x, fogStart);
  float fogK = fogRange.y > f0 ? clamp((zc - f0) / (fogRange.y - f0), 0.0, 1.0) : 0.0;
  gl_FragColor = vec4(ink, fogK, 0.0, 1.0);
}`;

const COMP_FRAG = /* glsl */ `
uniform sampler2D inputBuffer;
uniform sampler2D tMask;
uniform vec2 texel;
uniform vec3 inkColor;
uniform vec3 fogColor;
uniform float fogInk;
varying vec2 vUv;
float m(float x, float y) { return texture2D(tMask, vUv + vec2(x, y) * texel).r; }
void main() {
  float a = (4.0 * m(0.0, 0.0)
    + 2.0 * (m(1.0, 0.0) + m(-1.0, 0.0) + m(0.0, 1.0) + m(0.0, -1.0))
    + m(1.0, 1.0) + m(-1.0, 1.0) + m(1.0, -1.0) + m(-1.0, -1.0)) / 16.0;
  vec4 c = texture2D(inputBuffer, vUv);
  float fogK = texture2D(tMask, vUv).g;
  vec3 col = mix(inkColor, fogColor, fogK * fogInk);
  vec3 disp = pow(max(c.rgb, 0.0), vec3(1.0 / 2.2));
  vec3 inkD = pow(max(col, 0.0), vec3(1.0 / 2.2));
  vec3 outLin = pow(mix(disp, inkD, clamp(a, 0.0, 1.0)), vec3(2.2));
  gl_FragColor = vec4(outLin, c.a);
}`;

const COPY_FRAG = /* glsl */ `
uniform sampler2D tSrc;
varying vec2 vUv;
void main() {
  gl_FragColor = texture2D(tSrc, vUv);
}`;

export class InkPass extends Pass {
  private opt: Required<InkPassOptions>;
  private normTarget: THREE.WebGLRenderTarget;
  private maskTarget: THREE.WebGLRenderTarget;
  private tmpTarget: THREE.WebGLRenderTarget;
  private normMat: THREE.ShaderMaterial;
  private maskMat: THREE.ShaderMaterial;
  private compMat: THREE.ShaderMaterial;
  private copyMat: THREE.ShaderMaterial;
  private fsScene = new THREE.Scene();
  private fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private fsMesh: THREE.Mesh;
  private mainDepth: THREE.Texture | null = null;
  private onePx: THREE.DataTexture;

  constructor(scene: THREE.Scene, camera: THREE.PerspectiveCamera, options: InkPassOptions = {}) {
    super("KaelInkPass", scene, camera);
    this.opt = { ...DEF, ...options };
    this.needsSwap = false;
    this.needsDepthTexture = true;
    camera.layers.enable(NOINK_LAYER);

    this.onePx = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
    this.onePx.needsUpdate = true;

    const dt = new THREE.DepthTexture(1, 1, THREE.UnsignedIntType);
    dt.minFilter = dt.magFilter = THREE.NearestFilter;
    this.normTarget = new THREE.WebGLRenderTarget(1, 1, {
      minFilter: THREE.NearestFilter,
      magFilter: THREE.NearestFilter,
      format: THREE.RGBAFormat,
      type: THREE.HalfFloatType,
      depthBuffer: true,
      depthTexture: dt,
    });
    this.maskTarget = new THREE.WebGLRenderTarget(1, 1, {
      minFilter: THREE.NearestFilter,
      magFilter: THREE.NearestFilter,
      format: THREE.RGBAFormat,
      type: THREE.UnsignedByteType,
      depthBuffer: false,
    });
    this.tmpTarget = new THREE.WebGLRenderTarget(1, 1, {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat,
      type: THREE.HalfFloatType,
      depthBuffer: false,
    });

    this.normMat = new THREE.ShaderMaterial({
      vertexShader: NORMAL_VERT,
      fragmentShader: NORMAL_FRAG,
      uniforms: { tCut: { value: this.onePx }, cut: { value: 0 }, cutUv: { value: new THREE.Matrix3() } },
      side: THREE.DoubleSide,
    });
    this.normMat.onBeforeRender = (_r, _s, _c, _g, object) => {
      const m = (object as THREE.Mesh).material as THREE.MeshStandardMaterial | THREE.MeshLambertMaterial | undefined;
      const mat = Array.isArray(m) ? m[0] : m;
      const u = this.normMat.uniforms;
      if (mat && mat.alphaTest > 0 && mat.map) {
        u.tCut.value = mat.map;
        u.cut.value = mat.alphaTest;
        mat.map.updateMatrix();
        u.cutUv.value.copy(mat.map.matrix);
      } else {
        u.tCut.value = this.onePx;
        u.cut.value = 0;
      }
    };

    const rad = Math.PI / 180;
    this.maskMat = new THREE.ShaderMaterial({
      vertexShader: FS_VERT,
      fragmentShader: MASK_FRAG,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        tNormal: { value: this.normTarget.texture },
        tDepth: { value: this.normTarget.depthTexture },
        tMainDepth: { value: null },
        texel: { value: new THREE.Vector2(1, 1) },
        cNear: { value: camera.near },
        cFar: { value: camera.far },
        p00: { value: 1 },
        p11: { value: 1 },
        wNear: { value: this.opt.widthNear },
        wFar: { value: this.opt.widthFar },
        dNear: { value: this.opt.distNear },
        dFar: { value: this.opt.distFar },
        creaseScale: { value: this.opt.creaseScale },
        depthLo: { value: this.opt.depthLo },
        depthHi: { value: this.opt.depthHi },
        cosLo: { value: Math.cos(this.opt.angleLo * rad) },
        cosHi: { value: Math.cos(this.opt.angleHi * rad) },
        concaveGain: { value: this.opt.concaveGain },
        farOpacity: { value: this.opt.farOpacity },
        fadeNear: { value: this.opt.fadeNear },
        fadeFar: { value: this.opt.fadeFar },
        strength: { value: this.opt.strength },
        useMain: { value: 0 },
        pxScale: { value: 1 },
        fogRange: { value: new THREE.Vector2(100, 100) },
        fogStart: { value: 45 },
      },
    });

    this.compMat = new THREE.ShaderMaterial({
      vertexShader: FS_VERT,
      fragmentShader: COMP_FRAG,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        inputBuffer: { value: null },
        tMask: { value: this.maskTarget.texture },
        texel: { value: new THREE.Vector2(1, 1) },
        inkColor: { value: new THREE.Color(this.opt.color) },
        fogColor: { value: new THREE.Color("#000000") },
        fogInk: { value: 0.3 },
      },
    });

    this.copyMat = new THREE.ShaderMaterial({
      vertexShader: FS_VERT,
      fragmentShader: COPY_FRAG,
      depthTest: false,
      depthWrite: false,
      uniforms: { tSrc: { value: this.tmpTarget.texture } },
    });

    this.fsMesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.maskMat);
    this.fsMesh.frustumCulled = false;
    this.fsScene.add(this.fsMesh);
  }

  setStrength(v: number) {
    this.maskMat.uniforms.strength.value = v;
  }

  override setDepthTexture(depthTexture: THREE.Texture) {
    this.mainDepth = depthTexture ?? null;
  }

  override setSize(w: number, h: number) {
    this.normTarget.setSize(w, h);
    this.maskTarget.setSize(w, h);
    this.tmpTarget.setSize(w, h);
    this.maskMat.uniforms.texel.value.set(1 / Math.max(w, 1), 1 / Math.max(h, 1));
    this.compMat.uniforms.texel.value.set(1 / Math.max(w, 1), 1 / Math.max(h, 1));
    this.maskMat.uniforms.pxScale.value = Math.max(0.5, h / 1920);
  }

  override render(renderer: THREE.WebGLRenderer, inputBuffer: THREE.WebGLRenderTarget) {
    if ((this.maskMat.uniforms.strength.value as number) <= 0.001) return;
    const cam = this.camera as THREE.PerspectiveCamera;
    const sc = this.scene;
    const savedMask = cam.layers.mask;
    const savedOverride = sc.overrideMaterial;
    const savedBg = sc.background;
    const savedClearColor = renderer.getClearColor(new THREE.Color());
    const savedClearAlpha = renderer.getClearAlpha();
    const savedAutoClear = renderer.autoClear;
    const savedShadowAuto = renderer.shadowMap.autoUpdate;

    cam.layers.disable(NOINK_LAYER);
    sc.overrideMaterial = this.normMat;
    sc.background = null;
    renderer.shadowMap.autoUpdate = false;
    renderer.autoClear = false;
    renderer.setRenderTarget(this.normTarget);
    renderer.setClearColor(0x000000, 0);
    renderer.clear(true, true, false);
    renderer.render(sc, cam);

    sc.overrideMaterial = savedOverride;
    sc.background = savedBg;
    cam.layers.mask = savedMask;
    renderer.shadowMap.autoUpdate = savedShadowAuto;
    renderer.setClearColor(savedClearColor, savedClearAlpha);

    const u = this.maskMat.uniforms;
    u.cNear.value = cam.near;
    u.cFar.value = cam.far;
    u.p00.value = cam.projectionMatrix.elements[0];
    u.p11.value = cam.projectionMatrix.elements[5];
    u.tMainDepth.value = this.mainDepth;
    u.useMain.value = this.mainDepth ? 1 : 0;

    if (sc.fog instanceof THREE.Fog) {
      u.fogRange.value.set(sc.fog.near, sc.fog.far);
      this.compMat.uniforms.fogColor.value.copy(sc.fog.color);
    } else {
      u.fogRange.value.set(100, 100);
    }

    this.fsMesh.material = this.maskMat;
    renderer.setRenderTarget(this.maskTarget);
    renderer.render(this.fsScene, this.fsCam);

    this.compMat.uniforms.inputBuffer.value = inputBuffer.texture;
    this.fsMesh.material = this.compMat;
    renderer.setRenderTarget(this.tmpTarget);
    renderer.render(this.fsScene, this.fsCam);

    this.fsMesh.material = this.copyMat;
    renderer.setRenderTarget(this.renderToScreen ? null : inputBuffer);
    renderer.render(this.fsScene, this.fsCam);

    renderer.autoClear = savedAutoClear;
  }

  override dispose() {
    this.normTarget.depthTexture?.dispose();
    this.normTarget.dispose();
    this.maskTarget.dispose();
    this.tmpTarget.dispose();
    this.normMat.dispose();
    this.maskMat.dispose();
    this.compMat.dispose();
    this.copyMat.dispose();
    this.fsMesh.geometry.dispose();
    this.onePx.dispose();
  }
}
