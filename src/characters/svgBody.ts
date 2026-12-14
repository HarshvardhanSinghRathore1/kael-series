/**
 * Phase 0.5 Cinematic Dark-Fantasy Anime Body, Clothing, Armour, Hands & Newborn Swaddle Builder.
 * Upgrades:
 *  - Natural neck length (~30px visible with chin shadow + trapezius collarbones; NO giraffe tubes!)
 *  - Broad sculpted shoulders, curved waist-to-hip anatomy, tapered forearm/wrist silhouettes
 *  - Detailed 5-fingered / cupped anatomical hands (including dedicated foreground cradling hands)
 *  - 3-level cel shading on drapery folds, armour plates, and swaddles
 *  - Royal embroidery, corsetry lacing, jewellery, and Commander's intimidating pauldron mantle
 */
import type { CharacterDesignSpec, ViewAngle } from "./types";
import type { CharacterPoseState } from "./poseTypes";

export interface BodyLayerOutput {
  cape: string;
  upperLegL: string;
  lowerLegL: string;
  footL: string;
  upperLegR: string;
  lowerLegR: string;
  footR: string;
  upperArmL: string;
  forearmL: string;
  handL: string;
  torso: string;
  clothing: string;
  neck: string;
  upperArmR: string;
  forearmR: string;
  handR: string;
  accessories: string;
}

export function miniSunCrest(cx: number, cy: number, r: number, ink = "#1E1626"): string {
  const rays: string[] = [];
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    const len = i % 2 === 0 ? r * 1.45 : r * 1.12;
    const w = i % 2 === 0 ? 2.2 : 1.4;
    const x1 = cx + Math.cos(a) * (r * 0.52);
    const y1 = cy + Math.sin(a) * (r * 0.52);
    const x2 = cx + Math.cos(a) * len;
    const y2 = cy + Math.sin(a) * len;
    rays.push(`<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="#D8AE50" stroke-width="${w}" stroke-linecap="round"/>`);
  }
  return `
    <g class="sun-crest">
      ${rays.join("")}
      <circle cx="${cx}" cy="${cy}" r="${r * 0.66}" fill="#481B29" stroke="${ink}" stroke-width="1.5"/>
      <circle cx="${cx}" cy="${cy}" r="${r * 0.48}" fill="#D8AE50" stroke="#922D39" stroke-width="1.1"/>
      <circle cx="${cx}" cy="${cy}" r="${r * 0.20}" fill="#FFF4D1"/>
    </g>
  `;
}

/** Draw an articulated 5-fingered anime hand at wrist (wx, wy). */
function drawAnimeHand(
  wx: number,
  wy: number,
  skinUrl: string,
  ink: string,
  mode: "relaxed" | "cup_left" | "cup_right" | "fist",
  side: -1 | 1
): string {
  if (mode === "cup_left" || mode === "cup_right") {
    const dir = mode === "cup_left" ? 1 : -1;
    return `
      <g>
        <!-- Palm cupping infant -->
        <path d="M ${wx - 7} ${wy} C ${wx - 10} ${wy + 12}, ${wx + dir * 16} ${wy + 20}, ${wx + dir * 24} ${wy + 12}
                 C ${wx + dir * 27} ${wy + 6}, ${wx + dir * 18} ${wy - 5}, ${wx + 6} ${wy - 3} Z"
              fill="${skinUrl}" stroke="${ink}" stroke-width="1.8" stroke-linejoin="round"/>
        <!-- Articulated fingers wrapping infant blanket -->
        <path d="M ${wx + dir * 10} ${wy + 14} l ${dir * 12} -3 M ${wx + dir * 11} ${wy + 9} l ${dir * 13} -4 M ${wx + dir * 9} ${wy + 4} l ${dir * 11} -4"
              stroke="${ink}" stroke-width="1.2" stroke-linecap="round" opacity="0.78"/>
      </g>
    `;
  }
  if (mode === "fist") {
    return `
      <path d="M ${wx - 8} ${wy - 1} C ${wx - 11} ${wy + 10}, ${wx - 7} ${wy + 20}, ${wx} ${wy + 20}
               C ${wx + 8} ${wy + 20}, ${wx + 11} ${wy + 10}, ${wx + 8} ${wy - 1} Z"
            fill="${skinUrl}" stroke="${ink}" stroke-width="1.8"/>
      <path d="M ${wx - 4} ${wy + 10} l 8 0" stroke="${ink}" stroke-width="1.2" opacity="0.65"/>
    `;
  }
  // Relaxed elegant hand with thumb + tapered fingers
  return `
    <g>
      <path d="M ${wx - 7} ${wy - 2}
               C ${wx - 10} ${wy + 8}, ${wx - 12} ${wy + 20}, ${wx - 5} ${wy + 27}
               Q ${wx - 1} ${wy + 30} ${wx + 3} ${wy + 26}
               C ${wx + 9} ${wy + 22}, ${wx + 10} ${wy + 9}, ${wx + 7} ${wy - 2} Z"
            fill="${skinUrl}" stroke="${ink}" stroke-width="1.7" stroke-linejoin="round"/>
      <!-- Thumb & finger crease ticks -->
      <path d="M ${wx - side * 7} ${wy + 5} q ${-side * 5} 6 ${-side * 2} 11" fill="none" stroke="${ink}" stroke-width="1.4" stroke-linecap="round"/>
      <path d="M ${wx - 2} ${wy + 16} l 0 9 M ${wx + 2} ${wy + 16} l 1 8" stroke="${ink}" stroke-width="1.0" opacity="0.6" stroke-linecap="round"/>
    </g>
  `;
}

/** Build newborn infant swaddle body with realistic newborn head-to-body ratio (canvas 400 x 500). */
export function buildNewbornBodyLayers(
  spec: CharacterDesignSpec,
  pose: CharacterPoseState,
  prefix: string
): BodyLayerOutput {
  const p = spec.palette;
  const ink = p.inkColor;
  const cx = 200;
  const ty = 282;
  const v = pose.view;

  const auraTendrils =
    pose.shadowAura > 0.05 && spec.id === "kael_baby"
      ? `<g opacity="${Math.min(0.95, pose.shadowAura).toFixed(2)}">
           <path d="M ${cx - 56} ${ty + 52} C ${cx - 118} ${ty + 15}, ${cx - 130} ${ty - 64}, ${cx - 82} ${ty - 112} C ${cx - 102} ${ty - 52}, ${cx - 84} ${ty - 6}, ${cx - 48} ${ty + 24} Z" fill="#172139" stroke="#D8AE50" stroke-width="1.8"/>
           <path d="M ${cx + 56} ${ty + 52} C ${cx + 120} ${ty + 12}, ${cx + 126} ${ty - 72}, ${cx + 84} ${ty - 116} C ${cx + 102} ${ty - 54}, ${cx + 86} ${ty - 4}, ${cx + 48} ${ty + 24} Z" fill="#30234D" stroke="#D8AE50" stroke-width="1.8"/>
           <path d="M ${cx - 14} ${ty + 124} C ${cx - 48} ${ty + 160}, ${cx + 52} ${ty + 164}, ${cx + 80} ${ty + 126}" fill="none" stroke="#30234D" stroke-width="7.0" stroke-linecap="round" opacity="0.72"/>
         </g>`
      : "";

  const swaddleW = v === "side" ? 50 : 60;
  const torso = `
    ${auraTendrils}
    <g id="layer_swaddle_torso">
      <!-- Plush quilted collar nestling softly under infant chin -->
      <ellipse cx="${cx}" cy="${ty - 56}" rx="${swaddleW * 0.88}" ry="18" fill="url(#${prefix}_cloth1)" stroke="${ink}" stroke-width="2.4"/>
      <path d="M ${cx - swaddleW * 0.84} ${ty - 56}
               C ${cx - swaddleW * 1.14} ${ty - 4}, ${cx - swaddleW * 1.06} ${ty + 96}, ${cx - 30} ${ty + 132}
               Q ${cx} ${ty + 146} ${cx + 30} ${ty + 132}
               C ${cx + swaddleW * 1.06} ${ty + 96}, ${cx + swaddleW * 1.14} ${ty - 4}, ${cx + swaddleW * 0.84} ${ty - 56}
               Q ${cx} ${ty - 40} ${cx - swaddleW * 0.84} ${ty - 56} Z"
            fill="url(#${prefix}_cloth1)" stroke="${ink}" stroke-width="2.7" stroke-linejoin="round"/>
      <!-- Cel-shaded left fold shadow -->
      <path d="M ${cx - swaddleW * 0.84} ${ty - 52} C ${cx - swaddleW * 1.06} ${ty + 12}, ${cx - swaddleW * 0.96} ${ty + 92}, ${cx - 24} ${ty + 130} L ${cx - 4} ${ty + 138} C ${cx - 44} ${ty + 80}, ${cx - 50} ${ty + 10}, ${cx - 42} ${ty - 46} Z"
            fill="${p.primaryClothShadow}" opacity="0.48"/>
    </g>
  `;

  const clothing =
    v === "rear"
      ? `
      <g id="layer_swaddle_back">
        <path d="M ${cx - swaddleW * 0.92} ${ty + 16} Q ${cx} ${ty + 28} ${cx + swaddleW * 0.92} ${ty + 16} L ${cx + swaddleW * 0.88} ${ty + 44} Q ${cx} ${ty + 54} ${cx - swaddleW * 0.88} ${ty + 44} Z"
              fill="url(#${prefix}_cloth2)" stroke="${ink}" stroke-width="2.2"/>
        <path d="M ${cx - 22} ${ty - 38} Q ${cx} ${ty - 14} ${cx + 22} ${ty - 38}" fill="none" stroke="${ink}" stroke-width="1.8" opacity="0.48"/>
      </g>`
      : `
      <g id="layer_swaddle_folds">
        <!-- Layered draped swaddle folds with gold embroidery hem -->
        <path d="M ${cx - swaddleW * 0.82} ${ty - 38} Q ${cx + 6} ${ty + 2} ${cx + swaddleW * 0.88} ${ty - 12}" fill="none" stroke="${ink}" stroke-width="2.0" stroke-linecap="round"/>
        <path d="M ${cx + swaddleW * 0.82} ${ty - 42} Q ${cx - 6} ${ty + 14} ${cx - swaddleW * 0.88} ${ty + 8}" fill="none" stroke="${ink}" stroke-width="2.0" stroke-linecap="round"/>
        <path d="M ${cx - swaddleW * 0.94} ${ty + 14} Q ${cx} ${ty + 34} ${cx + swaddleW * 0.94} ${ty + 14} L ${cx + swaddleW * 0.90} ${ty + 44} Q ${cx} ${ty + 62} ${cx - swaddleW * 0.90} ${ty + 44} Z"
              fill="url(#${prefix}_cloth2)" stroke="${ink}" stroke-width="2.3"/>
        ${spec.hasSunEmblem ? `<path d="M ${cx - swaddleW * 0.72} ${ty - 48} Q ${cx} ${ty - 32} ${cx + swaddleW * 0.72} ${ty - 48}" fill="none" stroke="#D8AE50" stroke-width="2.8" stroke-linecap="round"/>` : ""}
      </g>
    `;

  const peekHandX = v === "side" ? cx + 24 : cx + 26;
  const peekHandY = ty - 24 + Math.sin((pose.armRDeg * Math.PI) / 180) * 5;
  const handR =
    v === "rear"
      ? ""
      : `<g><circle cx="${peekHandX}" cy="${peekHandY}" r="9.5" fill="url(#${prefix}_skin)" stroke="${ink}" stroke-width="1.9"/>
            <path d="M ${peekHandX - 4} ${peekHandY - 2} q 4 -3 8 0" fill="none" stroke="${ink}" stroke-width="1.2" opacity="0.6"/></g>`;

  const accessories = spec.hasSunEmblem && v !== "rear" ? miniSunCrest(cx + (v === "side" ? 16 : 0), ty + 28, 11.5, ink) : "";

  return {
    cape: "",
    upperLegL: "",
    lowerLegL: "",
    footL: "",
    upperLegR: "",
    lowerLegR: "",
    footR: "",
    upperArmL: "",
    forearmL: "",
    handL: "",
    torso,
    clothing,
    neck: "",
    upperArmR: "",
    forearmR: "",
    handR,
    accessories,
  };
}

/** Shared helper for adult shoulder/arm geometry so both full-body and foreground-hand overlays match identically. */
function computeAdultArmGeometry(spec: CharacterDesignSpec, pose: CharacterPoseState) {
  const v: ViewAngle = pose.view;
  const cx = 300;
  const isBroad = spec.buildType === "heroic_broad" || spec.buildType === "armored_heavy";
  const viewWidthK = v === "side" ? 0.64 : v === "three_quarter" ? 0.90 : 1.0;
  const shoulderHalf = (isBroad ? 78 : 62) * viewWidthK;
  const shoulderY = 208;
  const upperLen = 124;
  const foreLen = 108;

  const armLUpper = pose.cradleMode ? 18 : pose.armLDeg;
  const armLFore = pose.cradleMode ? -114 : pose.forearmLDeg;
  const armRUpper = pose.cradleMode ? -12 : pose.armRDeg;
  const armRFore = pose.cradleMode ? 78 : pose.forearmRDeg;

  return { cx, isBroad, shoulderHalf, shoulderY, upperLen, foreLen, armLUpper, armLFore, armRUpper, armRFore };
}

/** Build adult articulated body layers on 600 x 1000 design canvas (soles at y = 965). */
export function buildAdultBodyLayers(
  spec: CharacterDesignSpec,
  pose: CharacterPoseState,
  prefix: string
): BodyLayerOutput {
  const p = spec.palette;
  const ink = p.inkColor;
  const v: ViewAngle = pose.view;
  const { cx, isBroad, shoulderHalf, shoulderY, upperLen, foreLen, armLUpper, armLFore, armRUpper, armRFore } =
    computeAdultArmGeometry(spec, pose);

  const viewWidthK = v === "side" ? 0.64 : v === "three_quarter" ? 0.90 : 1.0;
  const isGown = spec.id === "queen" || spec.id === "royal_maid";
  const waistHalf = (isBroad ? 48 : 37) * viewWidthK;
  const hipHalf = (isBroad ? 56 : 50) * viewWidthK;
  const waistY = 374;
  const pelvisY = 456;
  const kneelOffset = pose.kneelFactor * 120;
  const sitOffset = pose.sitFactor * 95;
  const hipY = pelvisY + kneelOffset * 0.45 + sitOffset * 0.4;

  // Flowing cloak / mantle
  let cape = "";
  if (spec.id === "queen" || spec.id === "king" || spec.id === "royal_commander" || spec.id === "enemy_soldier") {
    const sway = pose.capeSwayDeg * 2.2;
    const capeHalf = shoulderHalf * 1.38;
    const capeBot = spec.id === "queen" || spec.id === "king" ? 944 : 856;
    const capeCol =
      spec.id === "queen" || spec.id === "king"
        ? "#842230"
        : spec.id === "royal_commander"
        ? "#151F36"
        : "#231D30";
    cape = `
      <g id="layer_cape">
        <path d="M ${cx - shoulderHalf * 0.94} ${shoulderY - 10}
                 C ${cx - capeHalf - 26} ${shoulderY + 180}, ${cx - capeHalf - 42 + sway} ${capeBot - 160}, ${cx - capeHalf - 30 + sway} ${capeBot}
                 Q ${cx + sway * 0.8} ${capeBot + 18} ${cx + capeHalf + 30 + sway} ${capeBot}
                 C ${cx + capeHalf + 42 + sway} ${capeBot - 160}, ${cx + capeHalf + 26} ${shoulderY + 180}, ${cx + shoulderHalf * 0.94} ${shoulderY - 10} Z"
              fill="${capeCol}" stroke="${ink}" stroke-width="2.6" stroke-linejoin="round"/>
        <!-- Drapery fold shading lines -->
        <path d="M ${cx - 28} ${shoulderY + 60} Q ${cx - 42 + sway * 0.5} ${shoulderY + 340} ${cx - 52 + sway} ${capeBot - 24}" fill="none" stroke="${ink}" stroke-width="1.5" opacity="0.45"/>
        <path d="M ${cx + 28} ${shoulderY + 60} Q ${cx + 42 + sway * 0.5} ${shoulderY + 340} ${cx + 52 + sway} ${capeBot - 24}" fill="none" stroke="${ink}" stroke-width="1.5" opacity="0.45"/>
        ${spec.id === "queen" || spec.id === "king" ? `<path d="M ${cx - capeHalf - 26 + sway} ${capeBot - 12} Q ${cx + sway * 0.8} ${capeBot + 6} ${cx + capeHalf + 26 + sway} ${capeBot - 12}" fill="none" stroke="#D8AE50" stroke-width="3.5" opacity="0.88"/>` : ""}
      </g>
    `;
  }

  // Anatomically proportional neck tucked seamlessly behind jawline with trapezius curve & subtle collarbones
  const neckW = isBroad ? 16.5 : 12.2;
  const neckTopY = 148;
  const neck =
    v === "rear"
      ? `<g id="layer_neck"><path d="M ${cx - neckW} ${neckTopY} L ${cx + neckW} ${neckTopY} L ${cx + neckW * 1.3} ${shoulderY + 10} L ${cx - neckW * 1.3} ${shoulderY + 10} Z" fill="url(#${prefix}_skin)" stroke="${ink}" stroke-width="2.0"/></g>`
      : `
    <g id="layer_neck">
      <path d="M ${cx - neckW} ${neckTopY}
               C ${cx - neckW * 0.98} ${178}, ${cx - neckW * 1.45} ${shoulderY - 6}, ${cx - neckW * 2.25} ${shoulderY + 10}
               Q ${cx} ${shoulderY + 24} ${cx + neckW * 2.25} ${shoulderY + 10}
               C ${cx + neckW * 1.45} ${shoulderY - 6}, ${cx + neckW * 0.98} ${178}, ${cx + neckW} ${neckTopY} Z"
            fill="url(#${prefix}_skin)" stroke="none"/>
      <path d="M ${cx - neckW} ${neckTopY + 12} C ${cx - neckW * 0.98} ${178}, ${cx - neckW * 1.45} ${shoulderY - 6}, ${cx - neckW * 2.25} ${shoulderY + 10}" fill="none" stroke="${ink}" stroke-width="2.0" stroke-linecap="round"/>
      <path d="M ${cx + neckW} ${neckTopY + 12} C ${cx + neckW * 0.98} ${178}, ${cx + neckW * 1.45} ${shoulderY - 6}, ${cx + neckW * 2.25} ${shoulderY + 10}" fill="none" stroke="${ink}" stroke-width="2.0" stroke-linecap="round"/>
      <!-- Chin cast shadow crescent across upper neck -->
      <path d="M ${cx - neckW} ${neckTopY + 10} Q ${cx} ${184} ${cx + neckW} ${neckTopY + 10} L ${cx + neckW} ${182} Q ${cx} ${195} ${cx - neckW} ${182} Z" fill="${p.skinShadow}" opacity="0.54"/>
      <!-- Subtle collarbone hints -->
      <path d="M ${cx - 21} ${shoulderY + 2} Q ${cx - 8} ${shoulderY + 7} ${cx - 2} ${shoulderY + 5}" fill="none" stroke="${p.skinShadow}" stroke-width="1.35" opacity="0.72" stroke-linecap="round"/>
      <path d="M ${cx + 21} ${shoulderY + 2} Q ${cx + 8} ${shoulderY + 7} ${cx + 2} ${shoulderY + 5}" fill="none" stroke="${p.skinShadow}" stroke-width="1.35" opacity="0.72" stroke-linecap="round"/>
    </g>
  `;

  // Legs with sculpted thighs, knee joints, calves & boots
  const buildLeg = (side: -1 | 1, hipAngle: number, kneeAngle: number) => {
    const hx = cx + side * (v === "side" ? 4 : hipHalf * 0.42);
    const thighLen = 216;
    const shinLen = 218;
    const thighW = isBroad ? 24 : 18;
    const shinW = isBroad ? 18 : 14;
    const legCol = spec.id === "royal_guard" || spec.id === "enemy_soldier" ? `url(#${prefix}_metal)` : p.primaryClothShadow;
    const bootCol = spec.id === "royal_guard" || spec.id === "enemy_soldier" || spec.id === "royal_commander" ? `url(#${prefix}_metal)` : "#281E24";
    const footDir = v === "side" ? 1 : side;

    return {
      upper: `
        <g transform="rotate(${hipAngle} ${hx} ${hipY})">
          <path d="M ${hx - thighW} ${hipY} C ${hx - thighW * 1.12} ${hipY + thighLen * 0.45}, ${hx - shinW * 1.1} ${hipY + thighLen}, ${hx - shinW} ${hipY + thighLen}
                   L ${hx + shinW} ${hipY + thighLen} C ${hx + shinW * 1.1} ${hipY + thighLen}, ${hx + thighW * 1.12} ${hipY + thighLen * 0.45}, ${hx + thighW} ${hipY} Z"
                fill="${legCol}" stroke="${ink}" stroke-width="2.4" stroke-linejoin="round"/>
        </g>`,
      lower: `
        <g transform="rotate(${hipAngle} ${hx} ${hipY}) rotate(${kneeAngle} ${hx} ${hipY + thighLen})">
          <path d="M ${hx - shinW} ${hipY + thighLen - 6} C ${hx - shinW * 1.18} ${hipY + thighLen + shinLen * 0.36}, ${hx - shinW * 0.72} ${hipY + thighLen + shinLen}, ${hx - shinW * 0.65} ${hipY + thighLen + shinLen}
                   L ${hx + shinW * 0.65} ${hipY + thighLen + shinLen} C ${hx + shinW * 0.72} ${hipY + thighLen + shinLen}, ${hx + shinW * 1.18} ${hipY + thighLen + shinLen * 0.36}, ${hx + shinW} ${hipY + thighLen - 6} Z"
                fill="${bootCol}" stroke="${ink}" stroke-width="2.4" stroke-linejoin="round"/>
          <!-- Knee guard / boot cuff line -->
          <path d="M ${hx - shinW * 0.95} ${hipY + thighLen + 14} Q ${hx} ${hipY + thighLen + 20} ${hx + shinW * 0.95} ${hipY + thighLen + 14}" fill="none" stroke="${ink}" stroke-width="1.5" opacity="0.65"/>
        </g>`,
      foot: `
        <g transform="rotate(${hipAngle} ${hx} ${hipY}) rotate(${kneeAngle} ${hx} ${hipY + thighLen})">
          <path d="M ${hx - shinW * 0.65} ${hipY + thighLen + shinLen - 4}
                   L ${hx + footDir * 29} ${hipY + thighLen + shinLen + 11}
                   Q ${hx + footDir * 32} ${hipY + thighLen + shinLen + 24} ${hx - footDir * 14} ${hipY + thighLen + shinLen + 22}
                   Z"
                fill="${bootCol}" stroke="${ink}" stroke-width="2.4" stroke-linejoin="round"/>
        </g>`,
    };
  };

  const legL = buildLeg(-1, pose.legLDeg + pose.sitFactor * -68 + pose.kneelFactor * -40, pose.kneeLDeg + pose.sitFactor * 72 + pose.kneelFactor * 95);
  const legR = buildLeg(1, pose.legRDeg + pose.sitFactor * -68 + pose.kneelFactor * 15, pose.kneeRDeg + pose.sitFactor * 72 + pose.kneelFactor * 85);

  // Curved anatomical torso (sloped shoulders -> sculpted ribcage -> waist -> hip flare)
  const torso = `
    <g id="layer_torso">
      <path d="M ${cx - 26} ${shoulderY - 12}
               Q ${cx - shoulderHalf * 0.72} ${shoulderY - 8} ${cx - shoulderHalf} ${shoulderY + 8}
               C ${cx - shoulderHalf * 0.96} ${shoulderY + 58}, ${cx - waistHalf * 1.04} ${waistY - 36}, ${cx - waistHalf} ${waistY}
               C ${cx - hipHalf * 0.95} ${waistY + 35}, ${cx - hipHalf} ${pelvisY - 15}, ${cx - hipHalf} ${pelvisY}
               L ${cx + hipHalf} ${pelvisY}
               C ${cx + hipHalf} ${pelvisY - 15}, ${cx + hipHalf * 0.95} ${waistY + 35}, ${cx + waistHalf} ${waistY}
               C ${cx + waistHalf * 1.04} ${waistY - 36}, ${cx + shoulderHalf * 0.96} ${shoulderY + 58}, ${cx + shoulderHalf} ${shoulderY + 8}
               Q ${cx + shoulderHalf * 0.72} ${shoulderY - 8} ${cx + 26} ${shoulderY - 12} Z"
            fill="url(#${prefix}_cloth1)" stroke="${ink}" stroke-width="2.5" stroke-linejoin="round"/>
    </g>
  `;

  let clothing = "";
  if (spec.id === "queen") {
    clothing = `
      <g id="layer_clothing">
        ${
          v === "rear"
            ? ""
            : `<!-- Regal Crimson Velvet Bodice Panel with Gold Filigree Embroidery -->
               <path d="M ${cx - shoulderHalf * 0.72} ${shoulderY + 2} Q ${cx} ${shoulderY + 40} ${cx + shoulderHalf * 0.72} ${shoulderY + 2}
                        C ${cx + waistHalf * 0.75} ${waistY - 60}, ${cx + waistHalf * 0.62} ${waistY}, ${cx + waistHalf * 0.62} ${waistY}
                        L ${cx - waistHalf * 0.62} ${waistY}
                        C ${cx - waistHalf * 0.62} ${waistY}, ${cx - waistHalf * 0.75} ${waistY - 60}, ${cx - shoulderHalf * 0.72} ${shoulderY + 2} Z"
                     fill="url(#${prefix}_cloth2)" stroke="${ink}" stroke-width="2.1"/>
               <path d="M ${cx - shoulderHalf * 0.64} ${shoulderY + 5} Q ${cx} ${shoulderY + 38} ${cx + shoulderHalf * 0.64} ${shoulderY + 5}" fill="none" stroke="#D8AE50" stroke-width="4.2" stroke-linecap="round"/>
               <!-- Gold solar necklace -->
               <path d="M ${cx - 24} ${shoulderY + 4} Q ${cx} ${shoulderY + 24} ${cx + 24} ${shoulderY + 4}" fill="none" stroke="#D8AE50" stroke-width="2.2"/>
               <circle cx="${cx}" cy="${shoulderY + 22}" r="4.5" fill="#922D39" stroke="#D8AE50" stroke-width="1.6"/>`
        }
        <!-- Flowing draped silk gown skirt with soft vertical pleats & 3-level cel shading -->
        <path d="M ${cx - waistHalf * 1.02} ${waistY}
                 C ${cx - hipHalf * 1.55} ${waistY + 170}, ${cx - hipHalf * 2.15} ${780}, ${cx - hipHalf * 2.25} ${958}
                 Q ${cx} ${978} ${cx + hipHalf * 2.25} ${958}
                 C ${cx + hipHalf * 2.15} ${780}, ${cx + hipHalf * 1.55} ${waistY + 170}, ${cx + waistHalf * 1.02} ${waistY} Z"
              fill="url(#${prefix}_cloth1)" stroke="${ink}" stroke-width="2.6" stroke-linejoin="round"/>
        <path d="M ${cx - waistHalf * 1.02} ${waistY} C ${cx - hipHalf * 1.5} ${waistY + 190}, ${cx - hipHalf * 2.1} ${780}, ${cx - hipHalf * 2.2} ${956} L ${cx - hipHalf * 1.25} ${964} C ${cx - hipHalf * 1.05} ${740}, ${cx - waistHalf * 0.65} ${waistY + 160}, ${cx - waistHalf * 0.55} ${waistY} Z"
              fill="${p.primaryClothShadow}" opacity="0.45"/>
        ${
          v === "rear"
            ? ""
            : `<path d="M ${cx - 20} ${waistY} L ${cx - 46} ${964} L ${cx + 46} ${964} L ${cx + 20} ${waistY} Z"
                     fill="url(#${prefix}_cloth2)" stroke="${ink}" stroke-width="2.0"/>
               <path d="M ${cx - 44} ${950} Q ${cx} ${962} ${cx + 44} ${950}" fill="none" stroke="#D8AE50" stroke-width="3.6"/>
               <path d="M ${cx - 58} ${waistY + 180} Q ${cx - 72} ${720} ${cx - 88} ${948}" fill="none" stroke="${ink}" stroke-width="1.3" opacity="0.35"/>
               <path d="M ${cx + 58} ${waistY + 180} Q ${cx + 72} ${720} ${cx + 88} ${948}" fill="none" stroke="${ink}" stroke-width="1.3" opacity="0.35"/>`
        }
        <!-- Ornate golden waist sash -->
        <path d="M ${cx - waistHalf * 1.04} ${waistY - 6} Q ${cx} ${waistY + 14} ${cx + waistHalf * 1.04} ${waistY - 6} L ${cx + waistHalf * 1.06} ${waistY + 12} Q ${cx} ${waistY + 32} ${cx - waistHalf * 1.06} ${waistY + 12} Z"
              fill="url(#${prefix}_metal)" stroke="${ink}" stroke-width="2.0"/>
      </g>
    `;
  } else if (spec.id === "royal_maid") {
    clothing = `
      <g id="layer_clothing">
        ${
          v === "rear"
            ? ""
            : `<!-- Warm ivory linen collar & laced servant corset bodice -->
               <path d="M ${cx - 30} ${shoulderY - 4} Q ${cx} ${shoulderY + 42} ${cx + 30} ${shoulderY - 4} L ${cx + 22} ${shoulderY + 26} Q ${cx} ${shoulderY + 46} ${cx - 22} ${shoulderY + 26} Z"
                     fill="#F1E5CB" stroke="${ink}" stroke-width="1.9"/>
               <path d="M ${cx - 12} ${shoulderY + 56} l 24 14 M ${cx + 12} ${shoulderY + 56} l -24 14 M ${cx - 12} ${shoulderY + 84} l 24 14 M ${cx + 12} ${shoulderY + 84} l -24 14"
                     stroke="#D8AE50" stroke-width="1.6" stroke-linecap="round" opacity="0.72"/>`
        }
        <!-- Pleated burgundy wool skirt with shadow fold -->
        <path d="M ${cx - waistHalf * 1.05} ${waistY}
                 C ${cx - hipHalf * 1.48} ${waistY + 160}, ${cx - hipHalf * 1.85} ${740}, ${cx - hipHalf * 1.95} ${908}
                 Q ${cx} ${924} ${cx + hipHalf * 1.95} ${908}
                 C ${cx + hipHalf * 1.85} ${740}, ${cx + hipHalf * 1.48} ${waistY + 160}, ${cx + waistHalf * 1.05} ${waistY} Z"
              fill="url(#${prefix}_cloth1)" stroke="${ink}" stroke-width="2.5"/>
        <path d="M ${cx - waistHalf * 1.05} ${waistY} C ${cx - hipHalf * 1.45} ${waistY + 180}, ${cx - hipHalf * 1.8} ${740}, ${cx - hipHalf * 1.9} ${906} L ${cx - hipHalf * 1.15} ${914} C ${cx - hipHalf * 0.9} ${720}, ${cx - waistHalf * 0.6} ${waistY + 160}, ${cx - waistHalf * 0.55} ${waistY} Z"
              fill="${p.primaryClothShadow}" opacity="0.45"/>
        ${
          v === "rear"
            ? `<path d="M ${cx - 18} ${waistY + 8} Q ${cx - 32} ${waistY + 70} ${cx - 22} ${waistY + 145}" fill="none" stroke="#F1E5CB" stroke-width="10" stroke-linecap="round"/>
               <path d="M ${cx + 18} ${waistY + 8} Q ${cx + 32} ${waistY + 70} ${cx + 22} ${waistY + 145}" fill="none" stroke="#F1E5CB" stroke-width="10" stroke-linecap="round"/>
               <ellipse cx="${cx}" cy="${waistY + 12}" rx="17" ry="11" fill="#F1E5CB" stroke="${ink}" stroke-width="2.0"/>`
            : `<path d="M ${cx - waistHalf * 0.9} ${waistY + 6}
                        C ${cx - hipHalf * 1.12} ${waistY + 180}, ${cx - hipHalf * 1.28} ${680}, ${cx - hipHalf * 1.34} ${852}
                        Q ${cx} ${868} ${cx + hipHalf * 1.34} ${852}
                        C ${cx + hipHalf * 1.28} ${680}, ${cx + hipHalf * 1.12} ${waistY + 180}, ${cx + waistHalf * 0.9} ${waistY + 6} Z"
                     fill="#F1E5CB" stroke="${ink}" stroke-width="2.2"/>
               <path d="M ${cx - 22} ${waistY + 110} Q ${cx - 28} ${660} ${cx - 34} ${845}" fill="none" stroke="#C9B79A" stroke-width="1.6" opacity="0.65"/>
               <path d="M ${cx + 22} ${waistY + 110} Q ${cx + 28} ${660} ${cx + 34} ${845}" fill="none" stroke="#C9B79A" stroke-width="1.6" opacity="0.65"/>`
        }
        <rect x="${cx - waistHalf * 1.06}" y="${waistY - 6}" width="${waistHalf * 2.12}" height="15" rx="4" fill="#20212A" stroke="${ink}" stroke-width="1.9"/>
      </g>
    `;
  } else {
    const isArmored = spec.id === "king" || spec.id === "royal_commander" || spec.id === "royal_guard" || spec.id === "enemy_soldier";
    clothing = `
      <g id="layer_clothing">
        ${
          isArmored
            ? `<!-- Sculpted breastplate with beveled chest planes -->
               <path d="M ${cx - shoulderHalf * 0.92} ${shoulderY + 4} L ${cx + shoulderHalf * 0.92} ${shoulderY + 4}
                        C ${cx + shoulderHalf * 0.84} ${shoulderY + 68}, ${cx + waistHalf * 0.96} ${waistY}, ${cx + waistHalf * 0.96} ${waistY}
                        L ${cx - waistHalf * 0.96} ${waistY}
                        C ${cx - waistHalf * 0.96} ${waistY}, ${cx - shoulderHalf * 0.84} ${shoulderY + 68}, ${cx - shoulderHalf * 0.92} ${shoulderY + 4} Z"
                     fill="url(#${prefix}_metal)" stroke="${ink}" stroke-width="2.4"/>
               <path d="M ${cx} ${shoulderY + 12} L ${cx} ${waistY - 6}" stroke="${ink}" stroke-width="1.6" opacity="0.45"/>
               <path d="M ${cx - waistHalf * 0.92} ${waistY + 8} L ${cx - hipHalf * 1.12} ${pelvisY + 135} Q ${cx} ${pelvisY + 150} ${cx + hipHalf * 1.12} ${pelvisY + 135} L ${cx + waistHalf * 0.92} ${waistY + 8} Z"
                     fill="url(#${prefix}_cloth2)" stroke="${ink}" stroke-width="2.4"/>`
            : `<path d="M ${cx - waistHalf * 0.98} ${waistY} L ${cx - hipHalf * 1.1} ${pelvisY + 110} Q ${cx} ${pelvisY + 124} ${cx + hipHalf * 1.1} ${pelvisY + 110} L ${cx + waistHalf * 0.98} ${waistY} Z"
                     fill="url(#${prefix}_cloth2)" stroke="${ink}" stroke-width="2.3"/>`
        }
        <rect x="${cx - waistHalf * 1.04}" y="${waistY - 8}" width="${waistHalf * 2.08}" height="17" rx="4" fill="${isArmored ? `url(#${prefix}_metal)` : "#2B1E24"}" stroke="${ink}" stroke-width="2.1"/>
      </g>
    `;
  }

  // Sculpted arms (deltoid -> elbow -> tapered wrist -> 5-fingered hand)
  const buildArm = (side: -1 | 1, upperDeg: number, foreDeg: number) => {
    const sx = cx + side * (shoulderHalf * 0.87);
    const sy = shoulderY + 13;
    const sleeveCol =
      spec.id === "royal_guard" || spec.id === "enemy_soldier" ? `url(#${prefix}_metal)` : `url(#${prefix}_cloth1)`;
    const armW = isBroad ? 16 : 12.5;
    const elbowW = isBroad ? 12.5 : 9.8;
    const wristW = spec.id === "queen" ? 19 : isBroad ? 10 : 8.2;
    const ex = sx;
    const ey = sy + upperLen;

    const handMode = pose.cradleMode
      ? side < 0
        ? "cup_left"
        : "cup_right"
      : spec.id === "royal_guard" || spec.id === "enemy_soldier"
      ? "fist"
      : "relaxed";

    // Left arm stays on the base body behind the cradled infant's shoulders; only Right forearm+hand go to foreground overlay
    const suppressForearmOnBase = pose.cradleMode && v !== "rear" && side > 0;
    return {
      upper: `
        <g transform="rotate(${upperDeg} ${sx} ${sy})">
          <path d="M ${sx - armW} ${sy + 4} Q ${sx} ${sy - armW * 0.9} ${sx + armW} ${sy + 4}
                   C ${sx + armW * 1.05} ${sy + upperLen * 0.45}, ${sx + elbowW * 1.02} ${ey - 8}, ${sx + elbowW} ${ey + 4}
                   Q ${sx} ${ey + elbowW * 0.7} ${sx - elbowW} ${ey + 4}
                   C ${sx - elbowW * 1.02} ${ey - 8}, ${sx - armW * 1.05} ${sy + upperLen * 0.45}, ${sx - armW} ${sy + 4} Z"
                fill="${sleeveCol}" stroke="none"/>
          <path d="M ${sx - armW} ${sy + 4} C ${sx - armW * 1.05} ${sy + upperLen * 0.45}, ${sx - elbowW * 1.02} ${ey - 8}, ${sx - elbowW} ${ey}"
                fill="none" stroke="${ink}" stroke-width="2.2" stroke-linecap="round"/>
          <path d="M ${sx + armW} ${sy + 4} C ${sx + armW * 1.05} ${sy + upperLen * 0.45}, ${sx + elbowW * 1.02} ${ey - 8}, ${sx + elbowW} ${ey}"
                fill="none" stroke="${ink}" stroke-width="2.2" stroke-linecap="round"/>
        </g>`,
      fore: suppressForearmOnBase
        ? ""
        : `
        <g transform="rotate(${upperDeg} ${sx} ${sy}) rotate(${foreDeg} ${ex} ${ey})">
          <circle cx="${ex}" cy="${ey}" r="${elbowW * 0.94}" fill="${spec.id === "queen" ? "#F1E5CB" : sleeveCol}"/>
          <path d="M ${ex - elbowW} ${ey} C ${ex - elbowW * 0.92} ${ey + foreLen * 0.45}, ${ex - wristW * 1.02} ${ey + foreLen}, ${ex - wristW} ${ey + foreLen}
                   L ${ex + wristW} ${ey + foreLen} C ${ex + wristW * 1.02} ${ey + foreLen}, ${ex + elbowW * 0.92} ${ey + foreLen * 0.45}, ${ex + elbowW} ${ey} Z"
                fill="${spec.id === "queen" ? "#F1E5CB" : sleeveCol}" stroke="none"/>
          <path d="M ${ex - elbowW} ${ey} C ${ex - elbowW * 0.92} ${ey + foreLen * 0.45}, ${ex - wristW * 1.02} ${ey + foreLen}, ${ex - wristW} ${ey + foreLen}
                   L ${ex + wristW} ${ey + foreLen} C ${ex + wristW * 1.02} ${ey + foreLen}, ${ex + elbowW * 0.92} ${ey + foreLen * 0.45}, ${ex + elbowW} ${ey}"
                fill="none" stroke="${ink}" stroke-width="2.1" stroke-linejoin="round" stroke-linecap="round"/>
          ${spec.id === "queen" ? `<line x1="${ex - wristW}" y1="${ey + foreLen - 6}" x2="${ex + wristW}" y2="${ey + foreLen - 6}" stroke="#D8AE50" stroke-width="3.6"/>` : ""}
        </g>`,
      hand: suppressForearmOnBase
        ? ""
        : `
        <g transform="rotate(${upperDeg} ${sx} ${sy}) rotate(${foreDeg} ${ex} ${ey})">
          ${drawAnimeHand(ex, ey + foreLen - 1, `url(#${prefix}_skin)`, ink, handMode, side)}
        </g>`,
    };
  };

  const armL = buildArm(-1, armLUpper, armLFore);
  const armR = buildArm(1, armRUpper, armRFore);

  let accessories = "";
  if (spec.hasSunEmblem && v !== "rear") {
    accessories += miniSunCrest(cx, shoulderY + 72, 15, ink);
  }
  if (spec.id === "king" || spec.id === "royal_commander" || spec.id === "royal_guard" || spec.id === "enemy_soldier") {
    accessories += `
      <path d="M ${cx - shoulderHalf * 1.24} ${shoulderY + 24} Q ${cx - shoulderHalf * 0.92} ${shoulderY - 18} ${cx - shoulderHalf * 0.44} ${shoulderY + 6} Z" fill="url(#${prefix}_metal)" stroke="${ink}" stroke-width="2.2"/>
      <path d="M ${cx + shoulderHalf * 1.24} ${shoulderY + 24} Q ${cx + shoulderHalf * 0.92} ${shoulderY - 18} ${cx + shoulderHalf * 0.44} ${shoulderY + 6} Z" fill="url(#${prefix}_metal)" stroke="${ink}" stroke-width="2.2"/>
    `;
  }
  if (spec.id === "royal_commander" || spec.id === "enemy_soldier" || spec.id === "king") {
    accessories += `
      <line x1="${cx - hipHalf * 0.95}" y1="${waistY + 12}" x2="${cx - hipHalf * 1.85}" y2="${pelvisY + 195}" stroke="#2A2636" stroke-width="8" stroke-linecap="round"/>
      <line x1="${cx - hipHalf * 0.95}" y1="${waistY + 12}" x2="${cx - hipHalf * 1.85}" y2="${pelvisY + 195}" stroke="#D8AE50" stroke-width="2.0" stroke-linecap="round"/>
      <line x1="${cx - hipHalf * 1.2}" y1="${waistY + 4}" x2="${cx - hipHalf * 0.7}" y2="${waistY + 22}" stroke="#D8AE50" stroke-width="4.5" stroke-linecap="round"/>
    `;
  } else if (spec.id === "royal_guard") {
    accessories += `
      <line x1="${cx + shoulderHalf * 1.48}" y1="${955}" x2="${cx + shoulderHalf * 1.48}" y2="${130}" stroke="#4E3427" stroke-width="6.5" stroke-linecap="round"/>
      <path d="M ${cx + shoulderHalf * 1.48} ${70} L ${cx + shoulderHalf * 1.66} ${145} L ${cx + shoulderHalf * 1.48} ${165} L ${cx + shoulderHalf * 1.30} ${145} Z" fill="url(#${prefix}_metal)" stroke="${ink}" stroke-width="2.1"/>
    `;
  } else if (spec.id === "royal_messenger") {
    accessories += `
      <line x1="${cx - shoulderHalf * 0.72}" y1="${shoulderY}" x2="${cx + hipHalf * 0.98}" y2="${waistY + 28}" stroke="#593525" stroke-width="8"/>
      <rect x="${cx + hipHalf * 0.72}" y="${waistY + 20}" width="32" height="42" rx="6" fill="#6D432E" stroke="${ink}" stroke-width="2.1"/>
    `;
  }

  return {
    cape,
    upperLegL: isGown ? "" : legL.upper,
    lowerLegL: isGown ? "" : legL.lower,
    footL: legL.foot,
    upperLegR: isGown ? "" : legR.upper,
    lowerLegR: isGown ? "" : legR.lower,
    footR: legR.foot,
    upperArmL: armL.upper,
    forearmL: armL.fore,
    handL: armL.hand,
    torso,
    clothing,
    neck,
    upperArmR: armR.upper,
    forearmR: armR.fore,
    handR: armR.hand,
    accessories,
  };
}

/**
 * Generates ONLY the foreground cradling forearms & cupped hands for an adult caregiver
 * so they render cleanly IN FRONT of the cradled newborn swaddle (zero clipping / floating).
 */
export function buildCradleHandsOverlayMarkup(
  spec: CharacterDesignSpec,
  pose: CharacterPoseState,
  prefix: string
): string {
  const { cx, isBroad, shoulderHalf, shoulderY, upperLen, foreLen, armLUpper, armLFore, armRUpper, armRFore } =
    computeAdultArmGeometry(spec, pose);
  const ink = spec.palette.inkColor;
  const elbowW = isBroad ? 12.5 : 9.8;
  const wristW = spec.id === "queen" ? 18 : isBroad ? 10 : 8.2;
  const sleeveCol =
    spec.id === "queen" ? "#F1E5CB" : spec.id === "royal_guard" || spec.id === "enemy_soldier" ? `url(#${prefix}_metal)` : `url(#${prefix}_cloth1)`;

  const makeSide = (side: -1 | 1, uDeg: number, fDeg: number) => {
    const sx = cx + side * (shoulderHalf * 0.87);
    const sy = shoulderY + 13;
    const ex = sx;
    const ey = sy + upperLen;
    return `
      <g transform="rotate(${uDeg} ${sx} ${sy}) rotate(${fDeg} ${ex} ${ey})">
        <circle cx="${ex}" cy="${ey}" r="${elbowW * 0.94}" fill="${sleeveCol}"/>
        <path d="M ${ex - elbowW} ${ey}
                 C ${ex - elbowW * 0.92} ${ey + foreLen * 0.45}, ${ex - wristW * 1.02} ${ey + foreLen}, ${ex - wristW} ${ey + foreLen}
                 L ${ex + wristW} ${ey + foreLen}
                 C ${ex + wristW * 1.02} ${ey + foreLen}, ${ex + elbowW * 0.92} ${ey + foreLen * 0.45}, ${ex + elbowW} ${ey} Z"
              fill="${sleeveCol}" stroke="none"/>
        <path d="M ${ex - elbowW} ${ey}
                 C ${ex - elbowW * 0.92} ${ey + foreLen * 0.45}, ${ex - wristW * 1.02} ${ey + foreLen}, ${ex - wristW} ${ey + foreLen}
                 L ${ex + wristW} ${ey + foreLen}
                 C ${ex + wristW * 1.02} ${ey + foreLen}, ${ex + elbowW * 0.92} ${ey + foreLen * 0.45}, ${ex + elbowW} ${ey}"
              fill="none" stroke="${ink}" stroke-width="2.1" stroke-linejoin="round" stroke-linecap="round"/>
        ${spec.id === "queen" ? `<line x1="${ex - wristW}" y1="${ey + foreLen - 6}" x2="${ex + wristW}" y2="${ey + foreLen - 6}" stroke="#D8AE50" stroke-width="3.6"/>` : ""}
        ${drawAnimeHand(ex, ey + foreLen - 1, `url(#${prefix}_skin)`, ink, side < 0 ? "cup_left" : "cup_right", side)}
      </g>
    `;
  };

  // Only Right forearm & cupped hand render IN FRONT of the swaddle belly; Left arm supports cleanly behind his shoulders
  return makeSide(1, armRUpper, armRFore);
}
