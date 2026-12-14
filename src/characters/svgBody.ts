/**
 * Korean Manhwa / Dark-Fantasy Articulated Body, Clothing, Armour, Capes & Newborn Swaddle SVG Builder (v2 Refined).
 * Upgrades:
 *  - Seamless newborn neck-to-swaddle tuck (no floating neck ring or awkward stick arm)
 *  - Proper rear views for Maid (back apron ties), Queen (full cape & gown back), Baby (wrapped blanket back)
 *  - Graceful Queen royal bell sleeves & natural angled elbows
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
    const w = i % 2 === 0 ? 2.4 : 1.6;
    const x1 = cx + Math.cos(a) * (r * 0.55);
    const y1 = cy + Math.sin(a) * (r * 0.55);
    const x2 = cx + Math.cos(a) * len;
    const y2 = cy + Math.sin(a) * len;
    rays.push(`<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="#D8AE50" stroke-width="${w}" stroke-linecap="round"/>`);
  }
  return `
    <g class="sun-crest">
      ${rays.join("")}
      <circle cx="${cx}" cy="${cy}" r="${r * 0.68}" fill="#481B29" stroke="${ink}" stroke-width="1.6"/>
      <circle cx="${cx}" cy="${cy}" r="${r * 0.50}" fill="#D8AE50" stroke="#922D39" stroke-width="1.2"/>
      <circle cx="${cx}" cy="${cy}" r="${r * 0.22}" fill="#FFF4D1"/>
    </g>
  `;
}

export function buildNewbornBodyLayers(
  spec: CharacterDesignSpec,
  pose: CharacterPoseState,
  prefix: string
): BodyLayerOutput {
  const p = spec.palette;
  const ink = p.inkColor;
  const cx = 200;
  const ty = 294;
  const v = pose.view;

  const auraTendrils =
    pose.shadowAura > 0.05 && spec.id === "kael_baby"
      ? `<g opacity="${Math.min(0.95, pose.shadowAura).toFixed(2)}">
           <path d="M ${cx - 64} ${ty + 50} C ${cx - 122} ${ty + 10}, ${cx - 134} ${ty - 68}, ${cx - 86} ${ty - 115} C ${cx - 106} ${ty - 55}, ${cx - 88} ${ty - 8}, ${cx - 54} ${ty + 22} Z" fill="#172139" stroke="#D8AE50" stroke-width="1.8"/>
           <path d="M ${cx + 64} ${ty + 50} C ${cx + 124} ${ty + 8}, ${cx + 130} ${ty - 76}, ${cx + 88} ${ty - 120} C ${cx + 106} ${ty - 58}, ${cx + 90} ${ty - 6}, ${cx + 54} ${ty + 22} Z" fill="#30234D" stroke="#D8AE50" stroke-width="1.8"/>
           <path d="M ${cx - 15} ${ty + 115} C ${cx - 50} ${ty + 152}, ${cx + 55} ${ty + 156}, ${cx + 84} ${ty + 118}" fill="none" stroke="#30234D" stroke-width="7.5" stroke-linecap="round" opacity="0.72"/>
         </g>`
      : "";

  const swaddleW = v === "side" ? 56 : 68;
  const torso = `
    ${auraTendrils}
    <g id="layer_swaddle_torso">
      <!-- Soft blanket collar nestling under chin (no floating neck gap) -->
      <ellipse cx="${cx}" cy="${ty - 62}" rx="${swaddleW * 0.85}" ry="20" fill="url(#${prefix}_cloth1)" stroke="${ink}" stroke-width="2.8"/>
      <path d="M ${cx - swaddleW * 0.84} ${ty - 62} C ${cx - swaddleW * 1.15} ${ty - 10}, ${cx - swaddleW * 1.05} ${ty + 85}, ${cx - 34} ${ty + 116}
               Q ${cx} ${ty + 130} ${cx + 34} ${ty + 116}
               C ${cx + swaddleW * 1.05} ${ty + 85}, ${cx + swaddleW * 1.15} ${ty - 10}, ${cx + swaddleW * 0.84} ${ty - 62}
               Q ${cx} ${ty - 46} ${cx - swaddleW * 0.84} ${ty - 62} Z"
            fill="url(#${prefix}_cloth1)" stroke="${ink}" stroke-width="3.0" stroke-linejoin="round"/>
    </g>
  `;

  const clothing =
    v === "rear"
      ? `
      <g id="layer_swaddle_back">
        <path d="M ${cx - swaddleW * 0.92} ${ty + 12} Q ${cx} ${ty + 24} ${cx + swaddleW * 0.92} ${ty + 12} L ${cx + swaddleW * 0.88} ${ty + 40} Q ${cx} ${ty + 50} ${cx - swaddleW * 0.88} ${ty + 40} Z"
              fill="url(#${prefix}_cloth2)" stroke="${ink}" stroke-width="2.5"/>
        <path d="M ${cx - 24} ${ty - 42} Q ${cx} ${ty - 18} ${cx + 24} ${ty - 42}" fill="none" stroke="${ink}" stroke-width="2.0" opacity="0.5"/>
      </g>`
      : `
      <g id="layer_swaddle_folds">
        <path d="M ${cx - swaddleW * 0.82} ${ty - 42} Q ${cx + 8} ${ty - 4} ${cx + swaddleW * 0.88} ${ty - 16}" fill="none" stroke="${ink}" stroke-width="2.2" stroke-linecap="round"/>
        <path d="M ${cx + swaddleW * 0.82} ${ty - 46} Q ${cx - 8} ${ty + 10} ${cx - swaddleW * 0.88} ${ty + 4}" fill="none" stroke="${ink}" stroke-width="2.2" stroke-linecap="round"/>
        <path d="M ${cx - swaddleW * 0.92} ${ty + 10} Q ${cx} ${ty + 30} ${cx + swaddleW * 0.92} ${ty + 10} L ${cx + swaddleW * 0.88} ${ty + 38} Q ${cx} ${ty + 56} ${cx - swaddleW * 0.88} ${ty + 38} Z"
              fill="url(#${prefix}_cloth2)" stroke="${ink}" stroke-width="2.5"/>
        ${spec.hasSunEmblem ? `<path d="M ${cx - swaddleW * 0.72} ${ty - 52} Q ${cx} ${ty - 36} ${cx + swaddleW * 0.72} ${ty - 52}" fill="none" stroke="#D8AE50" stroke-width="3.0" stroke-linecap="round"/>` : ""}
      </g>
    `;

  const neck = ""; // Seamlessly tucked into blanket collar

  // Tiny soft fist peeking out near upper chest on front / 3/4 / side
  const peekHandX = v === "side" ? cx + 28 : cx + 32;
  const peekHandY = ty - 28 + Math.sin((pose.armRDeg * Math.PI) / 180) * 6;
  const handR =
    v === "rear"
      ? ""
      : `<g><circle cx="${peekHandX}" cy="${peekHandY}" r="10.5" fill="url(#${prefix}_skin)" stroke="${ink}" stroke-width="2.1"/>
            <path d="M ${peekHandX - 4} ${peekHandY - 2} q 4 -3 8 0" fill="none" stroke="${ink}" stroke-width="1.3" opacity="0.6"/></g>`;

  const accessories = spec.hasSunEmblem && v !== "rear" ? miniSunCrest(cx + (v === "side" ? 18 : 0), ty + 24, 12, ink) : "";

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
    neck,
    upperArmR: "",
    forearmR: "",
    handR,
    accessories,
  };
}

export function buildAdultBodyLayers(
  spec: CharacterDesignSpec,
  pose: CharacterPoseState,
  prefix: string
): BodyLayerOutput {
  const p = spec.palette;
  const ink = p.inkColor;
  const v: ViewAngle = pose.view;
  const cx = 300;

  const isBroad = spec.buildType === "heroic_broad" || spec.buildType === "armored_heavy";
  const isGown = spec.id === "queen" || spec.id === "royal_maid";
  const viewWidthK = v === "side" ? 0.62 : v === "three_quarter" ? 0.88 : 1.0;

  const shoulderHalf = (isBroad ? 74 : 55) * viewWidthK;
  const waistHalf = (isBroad ? 46 : 34) * viewWidthK;
  const hipHalf = (isBroad ? 54 : 46) * viewWidthK;

  const shoulderY = 232;
  const waistY = 392;
  const pelvisY = 468;
  const kneelOffset = pose.kneelFactor * 120;
  const sitOffset = pose.sitFactor * 95;
  const hipY = pelvisY + kneelOffset * 0.45 + sitOffset * 0.4;

  let cape = "";
  if (spec.id === "queen" || spec.id === "king" || spec.id === "royal_commander" || spec.id === "enemy_soldier") {
    const sway = pose.capeSwayDeg * 2.4;
    const capeHalf = shoulderHalf * 1.38;
    const capeBot = spec.id === "queen" || spec.id === "king" ? 940 : 840;
    cape = `
      <g id="layer_cape">
        <path d="M ${cx - shoulderHalf * 0.92} ${shoulderY - 8}
                 C ${cx - capeHalf - 28} ${shoulderY + 180}, ${cx - capeHalf - 46 + sway} ${capeBot - 160}, ${cx - capeHalf - 34 + sway} ${capeBot}
                 Q ${cx + sway * 0.8} ${capeBot + 18} ${cx + capeHalf + 34 + sway} ${capeBot}
                 C ${cx + capeHalf + 46 + sway} ${capeBot - 160}, ${cx + capeHalf + 28} ${shoulderY + 180}, ${cx + shoulderHalf * 0.92} ${shoulderY - 8} Z"
              fill="${spec.id === "queen" || spec.id === "king" ? "#7D202C" : spec.id === "royal_commander" ? "#121A2E" : "#251B3A"}"
              stroke="${ink}" stroke-width="3.0" stroke-linejoin="round"/>
        <path d="M ${cx - 24} ${shoulderY + 60} Q ${cx - 38 + sway * 0.5} ${shoulderY + 340} ${cx - 48 + sway} ${capeBot - 24}" fill="none" stroke="${ink}" stroke-width="1.6" opacity="0.45"/>
        <path d="M ${cx + 24} ${shoulderY + 60} Q ${cx + 38 + sway * 0.5} ${shoulderY + 340} ${cx + 48 + sway} ${capeBot - 24}" fill="none" stroke="${ink}" stroke-width="1.6" opacity="0.45"/>
      </g>
    `;
  }

  const neck =
    v === "rear"
      ? `<g id="layer_neck"><path d="M ${cx - 15} ${174} L ${cx + 15} ${174} L ${cx + 19} ${shoulderY + 6} L ${cx - 19} ${shoulderY + 6} Z" fill="url(#${prefix}_skin)" stroke="${ink}" stroke-width="2.4"/></g>`
      : `
    <g id="layer_neck">
      <path d="M ${cx - 16} ${174} L ${cx + 16} ${174} L ${cx + 20} ${shoulderY + 8} Q ${cx} ${shoulderY + 18} ${cx - 20} ${shoulderY + 8} Z"
            fill="url(#${prefix}_skin)" stroke="${ink}" stroke-width="2.5"/>
      <path d="M ${cx - 12} ${194} Q ${cx} ${204} ${cx + 12} ${194}" fill="none" stroke="${p.skinShadow}" stroke-width="2.0" opacity="0.62"/>
    </g>
  `;

  const buildLeg = (side: -1 | 1, hipAngle: number, kneeAngle: number) => {
    const hx = cx + side * (v === "side" ? 4 : hipHalf * 0.44);
    const thighLen = 210;
    const shinLen = 215;
    const thighW = isBroad ? 24 : 18;
    const shinW = isBroad ? 18 : 13.5;
    const legCol = spec.id === "royal_guard" || spec.id === "enemy_soldier" ? `url(#${prefix}_metal)` : p.primaryClothShadow;
    const bootCol = spec.id === "royal_guard" || spec.id === "enemy_soldier" || spec.id === "royal_commander" ? `url(#${prefix}_metal)` : "#281E24";
    const footDir = v === "side" ? 1 : side;

    return {
      upper: `
        <g transform="rotate(${hipAngle} ${hx} ${hipY})">
          <path d="M ${hx - thighW} ${hipY} C ${hx - thighW * 1.08} ${hipY + thighLen * 0.5}, ${hx - shinW * 1.1} ${hipY + thighLen}, ${hx - shinW} ${hipY + thighLen}
                   L ${hx + shinW} ${hipY + thighLen} C ${hx + shinW * 1.1} ${hipY + thighLen}, ${hx + thighW * 1.08} ${hipY + thighLen * 0.5}, ${hx + thighW} ${hipY} Z"
                fill="${legCol}" stroke="${ink}" stroke-width="2.7" stroke-linejoin="round"/>
        </g>`,
      lower: `
        <g transform="rotate(${hipAngle} ${hx} ${hipY}) rotate(${kneeAngle} ${hx} ${hipY + thighLen})">
          <path d="M ${hx - shinW} ${hipY + thighLen - 6} C ${hx - shinW * 1.15} ${hipY + thighLen + shinLen * 0.4}, ${hx - shinW * 0.72} ${hipY + thighLen + shinLen}, ${hx - shinW * 0.65} ${hipY + thighLen + shinLen}
                   L ${hx + shinW * 0.65} ${hipY + thighLen + shinLen} C ${hx + shinW * 0.72} ${hipY + thighLen + shinLen}, ${hx + shinW * 1.15} ${hipY + thighLen + shinLen * 0.4}, ${hx + shinW} ${hipY + thighLen - 6} Z"
                fill="${bootCol}" stroke="${ink}" stroke-width="2.7" stroke-linejoin="round"/>
        </g>`,
      foot: `
        <g transform="rotate(${hipAngle} ${hx} ${hipY}) rotate(${kneeAngle} ${hx} ${hipY + thighLen})">
          <path d="M ${hx - shinW * 0.65} ${hipY + thighLen + shinLen - 4}
                   L ${hx + footDir * 30} ${hipY + thighLen + shinLen + 12}
                   Q ${hx + footDir * 32} ${hipY + thighLen + shinLen + 25} ${hx - footDir * 14} ${hipY + thighLen + shinLen + 23}
                   Z"
                fill="${bootCol}" stroke="${ink}" stroke-width="2.7" stroke-linejoin="round"/>
        </g>`,
    };
  };

  const legL = buildLeg(-1, pose.legLDeg + pose.sitFactor * -68 + pose.kneelFactor * -40, pose.kneeLDeg + pose.sitFactor * 72 + pose.kneelFactor * 95);
  const legR = buildLeg(1, pose.legRDeg + pose.sitFactor * -68 + pose.kneelFactor * 15, pose.kneeRDeg + pose.sitFactor * 72 + pose.kneelFactor * 85);

  const torso = `
    <g id="layer_torso">
      <path d="M ${cx - shoulderHalf} ${shoulderY}
               C ${cx - shoulderHalf * 0.92} ${shoulderY + 55}, ${cx - waistHalf} ${waistY - 35}, ${cx - waistHalf} ${waistY}
               L ${cx - hipHalf} ${pelvisY} L ${cx + hipHalf} ${pelvisY}
               L ${cx + waistHalf} ${waistY}
               C ${cx + waistHalf} ${waistY - 35}, ${cx + shoulderHalf * 0.92} ${shoulderY + 55}, ${cx + shoulderHalf} ${shoulderY}
               Q ${cx} ${shoulderY - 16} ${cx - shoulderHalf} ${shoulderY} Z"
            fill="url(#${prefix}_cloth1)" stroke="${ink}" stroke-width="3.0" stroke-linejoin="round"/>
    </g>
  `;

  let clothing = "";
  if (spec.id === "queen") {
    clothing = `
      <g id="layer_clothing">
        ${
          v === "rear"
            ? ""
            : `<path d="M ${cx - shoulderHalf * 0.86} ${shoulderY} Q ${cx} ${shoulderY + 38} ${cx + shoulderHalf * 0.86} ${shoulderY} L ${cx + waistHalf * 0.65} ${waistY} L ${cx - waistHalf * 0.65} ${waistY} Z"
                     fill="url(#${prefix}_cloth2)" stroke="${ink}" stroke-width="2.5"/>
               <path d="M ${cx - shoulderHalf * 0.65} ${shoulderY + 4} Q ${cx} ${shoulderY + 34} ${cx + shoulderHalf * 0.65} ${shoulderY + 4}" fill="none" stroke="#D8AE50" stroke-width="4.5" stroke-linecap="round"/>`
        }
        <path d="M ${cx - waistHalf * 1.02} ${waistY}
                 C ${cx - hipHalf * 1.65} ${waistY + 180}, ${cx - hipHalf * 2.35} ${800}, ${cx - hipHalf * 2.45} ${958}
                 Q ${cx} ${978} ${cx + hipHalf * 2.45} ${958}
                 C ${cx + hipHalf * 2.35} ${800}, ${cx + hipHalf * 1.65} ${waistY + 180}, ${cx + waistHalf * 1.02} ${waistY} Z"
              fill="url(#${prefix}_cloth1)" stroke="${ink}" stroke-width="3.0" stroke-linejoin="round"/>
        ${
          v === "rear"
            ? ""
            : `<path d="M ${cx - 20} ${waistY} L ${cx - 44} ${964} L ${cx + 44} ${964} L ${cx + 20} ${waistY} Z"
                     fill="url(#${prefix}_cloth2)" stroke="${ink}" stroke-width="2.3"/>
               <path d="M ${cx - 42} ${952} Q ${cx} ${964} ${cx + 42} ${952}" fill="none" stroke="#D8AE50" stroke-width="4"/>`
        }
        <path d="M ${cx - waistHalf * 1.04} ${waistY - 6} Q ${cx} ${waistY + 14} ${cx + waistHalf * 1.04} ${waistY - 6} L ${cx + waistHalf * 1.06} ${waistY + 12} Q ${cx} ${waistY + 32} ${cx - waistHalf * 1.06} ${waistY + 12} Z"
              fill="url(#${prefix}_metal)" stroke="${ink}" stroke-width="2.3"/>
      </g>
    `;
  } else if (spec.id === "royal_maid") {
    clothing = `
      <g id="layer_clothing">
        ${
          v === "rear"
            ? ""
            : `<path d="M ${cx - 26} ${shoulderY - 4} Q ${cx} ${shoulderY + 44} ${cx + 26} ${shoulderY - 4} Z" fill="#F1E5CB" stroke="${ink}" stroke-width="2.2"/>`
        }
        <path d="M ${cx - waistHalf * 1.05} ${waistY}
                 C ${cx - hipHalf * 1.55} ${waistY + 160}, ${cx - hipHalf * 1.95} ${740}, ${cx - hipHalf * 2.05} ${905}
                 Q ${cx} ${922} ${cx + hipHalf * 2.05} ${905}
                 C ${cx + hipHalf * 1.95} ${740}, ${cx + hipHalf * 1.55} ${waistY + 160}, ${cx + waistHalf * 1.05} ${waistY} Z"
              fill="url(#${prefix}_cloth1)" stroke="${ink}" stroke-width="2.9"/>
        ${
          v === "rear"
            ? `<!-- Rear tied apron bow & sashes -->
               <path d="M ${cx - 18} ${waistY + 8} Q ${cx - 34} ${waistY + 70} ${cx - 22} ${waistY + 145}" fill="none" stroke="#F1E5CB" stroke-width="11" stroke-linecap="round"/>
               <path d="M ${cx + 18} ${waistY + 8} Q ${cx + 34} ${waistY + 70} ${cx + 22} ${waistY + 145}" fill="none" stroke="#F1E5CB" stroke-width="11" stroke-linecap="round"/>
               <ellipse cx="${cx}" cy="${waistY + 12}" rx="18" ry="12" fill="#F1E5CB" stroke="${ink}" stroke-width="2.2"/>`
            : `<path d="M ${cx - waistHalf * 0.9} ${waistY + 6}
                        C ${cx - hipHalf * 1.15} ${waistY + 180}, ${cx - hipHalf * 1.32} ${680}, ${cx - hipHalf * 1.38} ${848}
                        Q ${cx} ${862} ${cx + hipHalf * 1.38} ${848}
                        C ${cx + hipHalf * 1.32} ${680}, ${cx + hipHalf * 1.15} ${waistY + 180}, ${cx + waistHalf * 0.9} ${waistY + 6} Z"
                     fill="#F1E5CB" stroke="${ink}" stroke-width="2.5"/>`
        }
        <rect x="${cx - waistHalf * 1.06}" y="${waistY - 6}" width="${waistHalf * 2.12}" height="15" rx="4" fill="#20212A" stroke="${ink}" stroke-width="2.1"/>
      </g>
    `;
  } else {
    const isArmored = spec.id === "king" || spec.id === "royal_commander" || spec.id === "royal_guard" || spec.id === "enemy_soldier";
    clothing = `
      <g id="layer_clothing">
        ${
          isArmored
            ? `<path d="M ${cx - shoulderHalf * 0.95} ${shoulderY + 4} L ${cx + shoulderHalf * 0.95} ${shoulderY + 4} L ${cx + waistHalf * 0.96} ${waistY} L ${cx - waistHalf * 0.96} ${waistY} Z"
                     fill="url(#${prefix}_metal)" stroke="${ink}" stroke-width="2.7"/>
               <path d="M ${cx - waistHalf * 0.92} ${waistY + 8} L ${cx - hipHalf * 1.12} ${pelvisY + 135} Q ${cx} ${pelvisY + 150} ${cx + hipHalf * 1.12} ${pelvisY + 135} L ${cx + waistHalf * 0.92} ${waistY + 8} Z"
                     fill="url(#${prefix}_cloth2)" stroke="${ink}" stroke-width="2.7"/>`
            : `<path d="M ${cx - waistHalf * 0.98} ${waistY} L ${cx - hipHalf * 1.1} ${pelvisY + 110} Q ${cx} ${pelvisY + 124} ${cx + hipHalf * 1.1} ${pelvisY + 110} L ${cx + waistHalf * 0.98} ${waistY} Z"
                     fill="url(#${prefix}_cloth2)" stroke="${ink}" stroke-width="2.5"/>`
        }
        <rect x="${cx - waistHalf * 1.04}" y="${waistY - 8}" width="${waistHalf * 2.08}" height="17" rx="4" fill="${isArmored ? `url(#${prefix}_metal)` : "#2B1E24"}" stroke="${ink}" stroke-width="2.3"/>
      </g>
    `;
  }

  const buildArm = (side: -1 | 1, upperDeg: number, foreDeg: number) => {
    const sx = cx + side * (shoulderHalf * 0.94);
    const sy = shoulderY + 16;
    const upperLen = 122;
    const foreLen = 112;
    const sleeveCol =
      spec.id === "royal_guard" || spec.id === "enemy_soldier" ? `url(#${prefix}_metal)` : `url(#${prefix}_cloth1)`;
    const armW = isBroad ? 17 : 12.5;
    const cuffW = spec.id === "queen" ? 22 : armW * 0.65;

    const effUpper = pose.cradleMode ? side * 20 : upperDeg;
    const effFore = pose.cradleMode ? side * 46 : foreDeg;
    const ex = sx;
    const ey = sy + upperLen;

    return {
      upper: `
        <g transform="rotate(${effUpper} ${sx} ${sy})">
          <circle cx="${sx}" cy="${sy + 2}" r="${armW * 0.96}" fill="${sleeveCol}" stroke="${ink}" stroke-width="2.4"/>
          <path d="M ${sx - armW} ${sy} C ${sx - armW * 1.1} ${sy + upperLen * 0.5}, ${sx - armW * 0.85} ${ey}, ${sx - armW * 0.78} ${ey}
                   L ${sx + armW * 0.78} ${ey} C ${sx + armW * 0.85} ${ey}, ${sx + armW * 1.1} ${sy + upperLen * 0.5}, ${sx + armW} ${sy} Z"
                fill="${sleeveCol}" stroke="${ink}" stroke-width="2.6" stroke-linejoin="round"/>
        </g>`,
      fore: `
        <g transform="rotate(${effUpper} ${sx} ${sy}) rotate(${effFore} ${ex} ${ey})">
          <path d="M ${ex - armW * 0.78} ${ey - 4} L ${ex - cuffW} ${ey + foreLen} L ${ex + cuffW} ${ey + foreLen} L ${ex + armW * 0.78} ${ey - 4} Z"
                fill="${spec.id === "queen" ? "#F1E5CB" : sleeveCol}" stroke="${ink}" stroke-width="2.5" stroke-linejoin="round"/>
          ${spec.id === "queen" ? `<line x1="${ex - cuffW}" y1="${ey + foreLen - 6}" x2="${ex + cuffW}" y2="${ey + foreLen - 6}" stroke="#D8AE50" stroke-width="4"/>` : ""}
        </g>`,
      hand: `
        <g transform="rotate(${effUpper} ${sx} ${sy}) rotate(${effFore} ${ex} ${ey})">
          <path d="M ${ex - 8} ${ey + foreLen - 2} C ${ex - 12} ${ey + foreLen + 14}, ${ex - 7} ${ey + foreLen + 26}, ${ex} ${ey + foreLen + 26}
                   C ${ex + 7} ${ey + foreLen + 26}, ${ex + 12} ${ey + foreLen + 14}, ${ex + 8} ${ey + foreLen - 2} Z"
                fill="url(#${prefix}_skin)" stroke="${ink}" stroke-width="2.1"/>
        </g>`,
    };
  };

  const armL = buildArm(-1, pose.armLDeg, pose.forearmLDeg);
  const armR = buildArm(1, pose.armRDeg, pose.forearmRDeg);

  let accessories = "";
  if (spec.hasSunEmblem && v !== "rear") {
    accessories += miniSunCrest(cx, shoulderY + 78, 16, ink);
  }
  if (spec.id === "king" || spec.id === "royal_commander" || spec.id === "royal_guard" || spec.id === "enemy_soldier") {
    accessories += `
      <path d="M ${cx - shoulderHalf * 1.24} ${shoulderY + 26} Q ${cx - shoulderHalf * 0.92} ${shoulderY - 18} ${cx - shoulderHalf * 0.45} ${shoulderY + 6} Z" fill="url(#${prefix}_metal)" stroke="${ink}" stroke-width="2.5"/>
      <path d="M ${cx + shoulderHalf * 1.24} ${shoulderY + 26} Q ${cx + shoulderHalf * 0.92} ${shoulderY - 18} ${cx + shoulderHalf * 0.45} ${shoulderY + 6} Z" fill="url(#${prefix}_metal)" stroke="${ink}" stroke-width="2.5"/>
    `;
  }
  if (spec.id === "royal_commander" || spec.id === "enemy_soldier" || spec.id === "king") {
    accessories += `
      <line x1="${cx - hipHalf * 0.95}" y1="${waistY + 12}" x2="${cx - hipHalf * 1.85}" y2="${pelvisY + 195}" stroke="#2A2636" stroke-width="9" stroke-linecap="round"/>
      <line x1="${cx - hipHalf * 0.95}" y1="${waistY + 12}" x2="${cx - hipHalf * 1.85}" y2="${pelvisY + 195}" stroke="#D8AE50" stroke-width="2.2" stroke-linecap="round"/>
      <line x1="${cx - hipHalf * 1.2}" y1="${waistY + 4}" x2="${cx - hipHalf * 0.7}" y2="${waistY + 22}" stroke="#D8AE50" stroke-width="5" stroke-linecap="round"/>
    `;
  } else if (spec.id === "royal_guard") {
    accessories += `
      <line x1="${cx + shoulderHalf * 1.48}" y1="${955}" x2="${cx + shoulderHalf * 1.48}" y2="${130}" stroke="#4E3427" stroke-width="7" stroke-linecap="round"/>
      <path d="M ${cx + shoulderHalf * 1.48} ${70} L ${cx + shoulderHalf * 1.68} ${145} L ${cx + shoulderHalf * 1.48} ${165} L ${cx + shoulderHalf * 1.28} ${145} Z" fill="url(#${prefix}_metal)" stroke="${ink}" stroke-width="2.3"/>
    `;
  } else if (spec.id === "royal_messenger") {
    accessories += `
      <line x1="${cx - shoulderHalf * 0.72}" y1="${shoulderY}" x2="${cx + hipHalf * 0.98}" y2="${waistY + 28}" stroke="#593525" stroke-width="9"/>
      <rect x="${cx + hipHalf * 0.72}" y="${waistY + 20}" width="32" height="42" rx="6" fill="#6D432E" stroke="${ink}" stroke-width="2.3"/>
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
