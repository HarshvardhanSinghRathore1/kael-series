/**
 * Phase 0.6 Manhwa Dark-Fantasy Body, Armour, Drapery, FK Sockets & Direction-Aware Walking System.
 * Upgrades over Phase 0.5:
 *  - Proportional heroic/regal anime silhouettes (broad shoulders, shaped ribcage/waist/hips, natural sleeve thickness)
 *  - Exact 2D Forward Kinematics exported via computeArmFK() for pose-dependent infant hand/forearm sockets
 *  - Direction-aware walking kinematics (4-phase gait with frontal perspective foreshortening & planted feet — NO scissor legs!)
 *  - Intricate Queen embroidery/bell sleeves, Maid gathered linen bodice, Commander layered gorget/pauldrons/sword baldric
 *  - Organic newborn swaddle drapery folds & tiny articulated infant hand
 */
import type { CharacterDesignSpec } from "./types";
import type { CharacterPoseState } from "./poseTypes";
import { normalizeViewMeta } from "./svgFace";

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

export interface ArmFKCoords {
  cx: number;
  shoulderHalf: number;
  shoulderY: number;
  upperLen: number;
  foreLen: number;
  isBroad: boolean;
  dir: 1 | -1;
  baseView: "front" | "three_quarter" | "side" | "rear";
  armLUpper: number;
  armLFore: number;
  armRUpper: number;
  armRFore: number;
  shoulderL: [number, number];
  elbowL: [number, number];
  wristL: [number, number];
  shoulderR: [number, number];
  elbowR: [number, number];
  wristR: [number, number];
}

export function miniSunCrest(cx: number, cy: number, r: number, ink = "#1E1626"): string {
  const rays: string[] = [];
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    const len = i % 2 === 0 ? r * 1.48 : r * 1.12;
    const w = i % 2 === 0 ? 2.3 : 1.4;
    const x1 = cx + Math.cos(a) * (r * 0.50);
    const y1 = cy + Math.sin(a) * (r * 0.50);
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

function drawAnimeHand(
  wx: number,
  wy: number,
  skinUrl: string,
  ink: string,
  mode: "relaxed" | "cup_left" | "cup_right" | "fist",
  side: -1 | 1,
  wristRotDeg = 0
): string {
  const wrap = (inner: string) =>
    Math.abs(wristRotDeg) > 0.5 ? `<g transform="rotate(${wristRotDeg.toFixed(1)} ${wx} ${wy})">${inner}</g>` : inner;

  if (mode === "cup_left" || mode === "cup_right") {
    const dir = mode === "cup_left" ? 1 : -1;
    return wrap(`
      <g>
        <path d="M ${wx - 7} ${wy} C ${wx - 11} ${wy + 12}, ${wx + dir * 18} ${wy + 22}, ${wx + dir * 26} ${wy + 13}
                 C ${wx + dir * 29} ${wy + 6}, ${wx + dir * 19} ${wy - 5}, ${wx + 6} ${wy - 3} Z"
              fill="${skinUrl}" stroke="${ink}" stroke-width="1.8" stroke-linejoin="round"/>
        <path d="M ${wx + dir * 10} ${wy + 15} l ${dir * 13} -3 M ${wx + dir * 12} ${wy + 9} l ${dir * 14} -4 M ${wx + dir * 9} ${wy + 4} l ${dir * 11} -4"
              stroke="${ink}" stroke-width="1.25" stroke-linecap="round" opacity="0.80"/>
      </g>
    `);
  }
  if (mode === "fist") {
    return wrap(`
      <g>
        <path d="M ${wx - 9} ${wy - 1} C ${wx - 12} ${wy + 11}, ${wx - 8} ${wy + 21}, ${wx} ${wy + 21}
                 C ${wx + 8} ${wy + 21}, ${wx + 12} ${wy + 11}, ${wx + 9} ${wy - 1} Z"
              fill="${skinUrl}" stroke="${ink}" stroke-width="1.8"/>
        <path d="M ${wx - 5} ${wy + 11} l 10 0 M ${wx - 4} ${wy + 16} l 8 0" stroke="${ink}" stroke-width="1.2" opacity="0.65" stroke-linecap="round"/>
      </g>
    `);
  }
  return wrap(`
    <g>
      <path d="M ${wx - 7.5} ${wy - 2}
               C ${wx - 11} ${wy + 9}, ${wx - 13} ${wy + 22}, ${wx - 5.5} ${wy + 29}
               Q ${wx - 1} ${wy + 32} ${wx + 3.5} ${wy + 28}
               C ${wx + 10} ${wy + 23}, ${wx + 11} ${wy + 9}, ${wx + 7.5} ${wy - 2} Z"
            fill="${skinUrl}" stroke="${ink}" stroke-width="1.7" stroke-linejoin="round"/>
      <path d="M ${wx - side * 7.5} ${wy + 5} q ${-side * 5.5} 6.5 ${-side * 2} 12" fill="none" stroke="${ink}" stroke-width="1.4" stroke-linecap="round"/>
      <path d="M ${wx - 2.5} ${wy + 17} l 0 10 M ${wx + 2.5} ${wy + 17} l 1 9" stroke="${ink}" stroke-width="1.05" opacity="0.62" stroke-linecap="round"/>
    </g>
  `);
}

export function buildNewbornBodyLayers(
  spec: CharacterDesignSpec,
  pose: CharacterPoseState,
  prefix: string
): BodyLayerOutput {
  const p = spec.palette;
  const ink = p.inkColor;
  const cx = 200;
  const ty = 282;
  const { base: v } = normalizeViewMeta(pose.view);

  const auraTendrils =
    pose.shadowAura > 0.05 && spec.id === "kael_baby"
      ? `<g opacity="${Math.min(0.95, pose.shadowAura).toFixed(2)}">
           <path d="M ${cx - 58} ${ty + 54} C ${cx - 122} ${ty + 14}, ${cx - 132} ${ty - 66}, ${cx - 84} ${ty - 116} C ${cx - 104} ${ty - 54}, ${cx - 86} ${ty - 6}, ${cx - 50} ${ty + 24} Z" fill="#172139" stroke="#D8AE50" stroke-width="1.6"/>
           <path d="M ${cx + 58} ${ty + 54} C ${cx + 124} ${ty + 10}, ${cx + 128} ${ty - 74}, ${cx + 86} ${ty - 118} C ${cx + 104} ${ty - 56}, ${cx + 88} ${ty - 4}, ${cx + 50} ${ty + 24} Z" fill="#30234D" stroke="#D8AE50" stroke-width="1.6"/>
           <path d="M ${cx - 16} ${ty + 126} C ${cx - 50} ${ty + 162}, ${cx + 54} ${ty + 166}, ${cx + 84} ${ty + 128}" fill="none" stroke="#30234D" stroke-width="6.5" stroke-linecap="round" opacity="0.72"/>
         </g>`
      : "";

  const swaddleW = v === "side" ? 54 : 66;
  const torso = `
    ${auraTendrils}
    <g id="layer_swaddle_torso">
      <ellipse cx="${cx}" cy="${ty - 56}" rx="${swaddleW * 0.88}" ry="19" fill="url(#${prefix}_cloth1)" stroke="${ink}" stroke-width="2.4"/>
      <path d="M ${cx - swaddleW * 0.84} ${ty - 56}
               C ${cx - swaddleW * 1.15} ${ty - 4}, ${cx - swaddleW * 1.06} ${ty + 96}, ${cx - 34} ${ty + 134}
               Q ${cx} ${ty + 148} ${cx + 34} ${ty + 134}
               C ${cx + swaddleW * 1.06} ${ty + 96}, ${cx + swaddleW * 1.15} ${ty - 4}, ${cx + swaddleW * 0.84} ${ty - 56}
               Q ${cx} ${ty - 38} ${cx - swaddleW * 0.84} ${ty - 56} Z"
            fill="url(#${prefix}_cloth1)" stroke="${ink}" stroke-width="2.6" stroke-linejoin="round"/>
      <!-- Soft organic drapery crease & cel shadow -->
      <path d="M ${cx - swaddleW * 0.84} ${ty - 52} C ${cx - swaddleW * 1.06} ${ty + 12}, ${cx - swaddleW * 0.96} ${ty + 92}, ${cx - 26} ${ty + 132} L ${cx - 4} ${ty + 140} C ${cx - 44} ${ty + 80}, ${cx - 52} ${ty + 10}, ${cx - 44} ${ty - 46} Z"
            fill="${p.primaryClothShadow}" opacity="0.44"/>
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
        <path d="M ${cx - swaddleW * 0.82} ${ty - 38} Q ${cx + 8} ${ty + 4} ${cx + swaddleW * 0.88} ${ty - 10}" fill="none" stroke="${ink}" stroke-width="2.0" stroke-linecap="round"/>
        <path d="M ${cx + swaddleW * 0.82} ${ty - 42} Q ${cx - 6} ${ty + 16} ${cx - swaddleW * 0.88} ${ty + 8}" fill="none" stroke="${ink}" stroke-width="2.0" stroke-linecap="round"/>
        <path d="M ${cx - swaddleW * 0.94} ${ty + 14} Q ${cx} ${ty + 34} ${cx + swaddleW * 0.94} ${ty + 14} L ${cx + swaddleW * 0.90} ${ty + 44} Q ${cx} ${ty + 62} ${cx - swaddleW * 0.90} ${ty + 44} Z"
              fill="url(#${prefix}_cloth2)" stroke="${ink}" stroke-width="2.3"/>
        ${spec.hasSunEmblem ? `<path d="M ${cx - swaddleW * 0.72} ${ty - 48} Q ${cx} ${ty - 30} ${cx + swaddleW * 0.72} ${ty - 48}" fill="none" stroke="#D8AE50" stroke-width="3.0" stroke-linecap="round"/>` : ""}
      </g>
    `;

  const peekHandX = v === "side" ? cx + 24 : cx + 28;
  const peekHandY = ty - 24 + Math.sin((pose.armRDeg * Math.PI) / 180) * 5;
  const handR =
    v === "rear"
      ? ""
      : `<g><circle cx="${peekHandX}" cy="${peekHandY}" r="10.2" fill="url(#${prefix}_skin)" stroke="${ink}" stroke-width="1.8"/>
            <path d="M ${peekHandX - 4.5} ${peekHandY - 2} q 4.5 -3.5 9 0" fill="none" stroke="${ink}" stroke-width="1.2" opacity="0.6"/></g>`;

  const accessories = spec.hasSunEmblem && v !== "rear" ? miniSunCrest(cx, ty + 28, 12.2, ink) : "";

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

/** Rotate 2D offset (0, len) clockwise-as-SVG (`rotate(deg)` where +deg rotates +Y toward -X). */
function rotVecSVG(dx: number, dy: number, deg: number): [number, number] {
  const r = (deg * Math.PI) / 180;
  const c = Math.cos(r);
  const s = Math.sin(r);
  return [dx * c - dy * s, dx * s + dy * c];
}

/** Exact shared 2D Forward Kinematics for adult shoulders, elbows & wrists in 600x1000 design space. */
export function computeArmFK(spec: CharacterDesignSpec, pose: CharacterPoseState): ArmFKCoords {
  const { base: baseView, dir } = normalizeViewMeta(pose.view);
  const cx = 300 + pose.hipSwayX * 0.45;
  const isBroad = spec.buildType === "heroic_broad" || spec.buildType === "armored_heavy";
  const isGown = spec.id === "queen" || spec.id === "royal_maid";
  const viewWidthK = baseView === "side" ? 0.62 : baseView === "three_quarter" ? 0.92 : 1.0;

  // Broad, realistic anime shoulder widths (eliminates Phase 0.5 skinny rectangles)
  const shoulderHalf = (isBroad ? 94 : isGown ? 72 : 78) * viewWidthK;
  const shoulderY = 208;
  const upperLen = 126;
  const foreLen = 112;

  const ext = pose.cradleExtend; // 0 = snug at chest, 1 = extended out in handover
  const reach = pose.reachExtend; // 0 = natural, 1 = recipient Maid reaching to receive baby

  let armLUpper = pose.armLDeg;
  let armLFore = pose.forearmLDeg;
  let armRUpper = pose.armRDeg;
  let armRFore = pose.forearmRDeg;

  if (pose.cradleMode) {
    // Support infant cleanly: forearm stays cradling under baby while shifting gently right (+X via negative SVG rot) for handover
    armLUpper = 18 - ext * 32;
    armLFore = -110 + ext * 26;
    armRUpper = -12 - ext * 14;
    armRFore = 78 + ext * 12;
  } else if (reach > 0.01) {
    // Receiving caregiver opens & reaches LEFT (-X via positive SVG rotation) toward outstretched baby
    armLUpper = 34 * reach + pose.armLDeg * (1 - reach);
    armLFore = 40 * reach + pose.forearmLDeg * (1 - reach);
    armRUpper = 24 * reach + pose.armRDeg * (1 - reach);
    armRFore = 54 * reach + pose.forearmRDeg * (1 - reach);
  }

  const twistShift = pose.shoulderTwist * 6;
  const shoulderL: [number, number] = [cx - shoulderHalf * 0.87 + twistShift, shoulderY + 13];
  const shoulderR: [number, number] = [cx + shoulderHalf * 0.87 + twistShift, shoulderY + 13];

  const [uLx, uLy] = rotVecSVG(0, upperLen, armLUpper);
  const elbowL: [number, number] = [shoulderL[0] + uLx, shoulderL[1] + uLy];
  const [fLx, fLy] = rotVecSVG(0, foreLen, armLUpper + armLFore);
  const wristL: [number, number] = [elbowL[0] + fLx, elbowL[1] + fLy];

  const [uRx, uRy] = rotVecSVG(0, upperLen, armRUpper);
  const elbowR: [number, number] = [shoulderR[0] + uRx, shoulderR[1] + uRy];
  const [fRx, fRy] = rotVecSVG(0, foreLen, armRUpper + armRFore);
  const wristR: [number, number] = [elbowR[0] + fRx, elbowR[1] + fRy];

  return {
    cx,
    shoulderHalf,
    shoulderY,
    upperLen,
    foreLen,
    isBroad,
    dir,
    baseView,
    armLUpper,
    armLFore,
    armRUpper,
    armRFore,
    shoulderL,
    elbowL,
    wristL,
    shoulderR,
    elbowR,
    wristR,
  };
}

export function buildAdultBodyLayers(
  spec: CharacterDesignSpec,
  pose: CharacterPoseState,
  prefix: string
): BodyLayerOutput {
  const p = spec.palette;
  const ink = p.inkColor;
  const fk = computeArmFK(spec, pose);
  const { cx, baseView: v, dir, isBroad, shoulderHalf, shoulderY, upperLen, foreLen, armLUpper, armLFore, armRUpper, armRFore } = fk;

  const viewWidthK = v === "side" ? 0.62 : v === "three_quarter" ? 0.92 : 1.0;
  const isGown = spec.id === "queen" || spec.id === "royal_maid";
  const waistHalf = (isBroad ? 54 : isGown ? 41 : 48) * viewWidthK;
  const hipHalf = (isBroad ? 64 : isGown ? 60 : 58) * viewWidthK;
  const waistY = 376;
  const pelvisY = 456;
  const kneelOffset = pose.kneelFactor * 120;
  const sitOffset = pose.sitFactor * 95;
  const hipY = pelvisY + kneelOffset * 0.45 + sitOffset * 0.4;

  // Flowing cloak / mantle
  let cape = "";
  if (spec.id === "queen" || spec.id === "king" || spec.id === "royal_commander" || spec.id === "enemy_soldier") {
    const sway = pose.capeSwayDeg * 2.2;
    const capeHalf = shoulderHalf * 1.32;
    const capeBot = spec.id === "queen" || spec.id === "king" ? 944 : 860;
    const capeCol =
      spec.id === "queen" || spec.id === "king"
        ? "#842230"
        : spec.id === "royal_commander"
        ? "#151F36"
        : "#231D30";
    cape = `
      <g id="layer_cape">
        <path d="M ${cx - shoulderHalf * 0.94} ${shoulderY - 10}
                 C ${cx - capeHalf - 24} ${shoulderY + 180}, ${cx - capeHalf - 38 + sway} ${capeBot - 160}, ${cx - capeHalf - 28 + sway} ${capeBot}
                 Q ${cx + sway * 0.8} ${capeBot + 18} ${cx + capeHalf + 28 + sway} ${capeBot}
                 C ${cx + capeHalf + 38 + sway} ${capeBot - 160}, ${cx + capeHalf + 24} ${shoulderY + 180}, ${cx + shoulderHalf * 0.94} ${shoulderY - 10} Z"
              fill="${capeCol}" stroke="${ink}" stroke-width="2.6" stroke-linejoin="round"/>
        <path d="M ${cx - 32} ${shoulderY + 60} Q ${cx - 46 + sway * 0.5} ${shoulderY + 340} ${cx - 56 + sway} ${capeBot - 24}" fill="none" stroke="${ink}" stroke-width="1.5" opacity="0.45"/>
        <path d="M ${cx + 32} ${shoulderY + 60} Q ${cx + 46 + sway * 0.5} ${shoulderY + 340} ${cx + 56 + sway} ${capeBot - 24}" fill="none" stroke="${ink}" stroke-width="1.5" opacity="0.45"/>
        ${spec.id === "queen" || spec.id === "king" || spec.id === "royal_commander" ? `<path d="M ${cx - capeHalf - 24 + sway} ${capeBot - 12} Q ${cx + sway * 0.8} ${capeBot + 6} ${cx + capeHalf + 24 + sway} ${capeBot - 12}" fill="none" stroke="#D8AE50" stroke-width="3.2" opacity="0.86"/>` : ""}
      </g>
    `;
  }

  // Natural anatomical neck tucked cleanly behind chin contour with sculpted trapezius slope
  const neckW = isBroad ? 18.5 : 13.5;
  const neckTopY = 152;
  const neck =
    v === "rear"
      ? `<g id="layer_neck"><path d="M ${cx - neckW} ${neckTopY} L ${cx + neckW} ${neckTopY} L ${cx + neckW * 1.4} ${shoulderY + 12} L ${cx - neckW * 1.4} ${shoulderY + 12} Z" fill="url(#${prefix}_skin)" stroke="${ink}" stroke-width="2.0"/></g>`
      : `
    <g id="layer_neck">
      <path d="M ${cx - neckW} ${neckTopY}
               C ${cx - neckW * 0.98} ${180}, ${cx - neckW * 1.55} ${shoulderY - 6}, ${cx - neckW * 2.4} ${shoulderY + 12}
               Q ${cx} ${shoulderY + 26} ${cx + neckW * 2.4} ${shoulderY + 12}
               C ${cx + neckW * 1.55} ${shoulderY - 6}, ${cx + neckW * 0.98} ${180}, ${cx + neckW} ${neckTopY} Z"
            fill="url(#${prefix}_skin)" stroke="none"/>
      <path d="M ${cx - neckW} ${neckTopY + 12} C ${cx - neckW * 0.98} ${180}, ${cx - neckW * 1.55} ${shoulderY - 6}, ${cx - neckW * 2.4} ${shoulderY + 12}" fill="none" stroke="${ink}" stroke-width="2.1" stroke-linecap="round"/>
      <path d="M ${cx + neckW} ${neckTopY + 12} C ${cx + neckW * 0.98} ${180}, ${cx + neckW * 1.55} ${shoulderY - 6}, ${cx + neckW * 2.4} ${shoulderY + 12}" fill="none" stroke="${ink}" stroke-width="2.1" stroke-linecap="round"/>
      <path d="M ${cx - neckW} ${neckTopY + 12} Q ${cx} ${188} ${cx + neckW} ${neckTopY + 12} L ${cx + neckW} ${184} Q ${cx} ${198} ${cx - neckW} ${184} Z" fill="${p.skinShadow}" opacity="0.54"/>
      <path d="M ${cx - 24} ${shoulderY + 3} Q ${cx - 9} ${shoulderY + 8} ${cx - 2} ${shoulderY + 6}" fill="none" stroke="${p.skinShadow}" stroke-width="1.4" opacity="0.72" stroke-linecap="round"/>
      <path d="M ${cx + 24} ${shoulderY + 3} Q ${cx + 9} ${shoulderY + 8} ${cx + 2} ${shoulderY + 6}" fill="none" stroke="${p.skinShadow}" stroke-width="1.4" opacity="0.72" stroke-linecap="round"/>
    </g>
  `;

  // Direction-aware legs with foreshortened perspective gait when walking toward/away/3-4!
  const isFrontalWalk = pose.walkPhase !== null && pose.walkHeading !== "side" && v !== "side";

  const buildLeg = (side: -1 | 1, hipAngle: number, kneeAngle: number) => {
    const hx = cx + side * (v === "side" ? 5 : hipHalf * 0.44);
    const baseThighLen = 216;
    const baseShinLen = 218;
    const thighW = isBroad ? 26 : 19.5;
    const shinW = isBroad ? 19.5 : 15;
    const legCol = spec.id === "royal_guard" || spec.id === "enemy_soldier" ? `url(#${prefix}_metal)` : p.primaryClothShadow;
    const bootCol = spec.id === "royal_guard" || spec.id === "enemy_soldier" || spec.id === "royal_commander" ? `url(#${prefix}_metal)` : "#281E24";
    const footDir = v === "side" ? dir : side * 0.55;

    if (isFrontalWalk && pose.walkPhase !== null) {
      // Phase for this leg: 0..2pi (L leads at 0, R leads at pi)
      const ph = (pose.walkPhase + (side < 0 ? 0 : 0.5)) * Math.PI * 2;
      const forwardSin = Math.sin(ph); // +1 = swinging forward toward cam, -1 = pushing back
      const liftPhase = Math.max(0, Math.sin(ph - 0.35)); // highest knee bend during Passing phase
      // Near-camera leg renders larger & hangs slightly lower/lifted knee; far leg foreshortens subtly inward
      const legDepthBias = pose.walkHeading === "away" ? -forwardSin : forwardSin;
      const thighScale = 1.0 - Math.max(0, forwardSin) * 0.14 - Math.max(0, -forwardSin) * 0.05;
      const shinScale = 1.0 - liftPhase * 0.18 - Math.max(0, -forwardSin) * 0.08;
      const tLen = baseThighLen * thighScale;
      const sLen = baseShinLen * shinScale;
      const latSplay = side * (3.2 - forwardSin * 1.4); // tight hip tracking under pelvis — zero scissor!
      const kneeSplay = -latSplay * 0.4;
      const depthShade = legDepthBias < -0.1 ? `<rect x="${hx - thighW * 1.2}" y="${hipY}" width="${thighW * 2.4}" height="${tLen + sLen + 26}" fill="#0E111A" opacity="0.22"/>` : "";
      const bootLiftScale = 1.0 + legDepthBias * 0.06;

      return {
        isNear: legDepthBias >= 0,
        upper: `
          <g transform="rotate(${latSplay.toFixed(1)} ${hx} ${hipY})">
            <path d="M ${hx - thighW * bootLiftScale} ${hipY} C ${hx - thighW * 1.12} ${hipY + tLen * 0.45}, ${hx - shinW * 1.1} ${hipY + tLen}, ${hx - shinW} ${hipY + tLen}
                     L ${hx + shinW} ${hipY + tLen} C ${hx + shinW * 1.1} ${hipY + tLen}, ${hx + thighW * 1.12} ${hipY + tLen * 0.45}, ${hx + thighW * bootLiftScale} ${hipY} Z"
                  fill="${legCol}" stroke="${ink}" stroke-width="2.4" stroke-linejoin="round"/>
          </g>`,
        lower: `
          <g transform="rotate(${latSplay.toFixed(1)} ${hx} ${hipY}) rotate(${kneeSplay.toFixed(1)} ${hx} ${hipY + tLen})">
            <path d="M ${hx - shinW} ${hipY + tLen - 6} C ${hx - shinW * 1.18} ${hipY + tLen + sLen * 0.36}, ${hx - shinW * 0.72} ${hipY + tLen + sLen}, ${hx - shinW * 0.65} ${hipY + tLen + sLen}
                     L ${hx + shinW * 0.65} ${hipY + tLen + sLen} C ${hx + shinW * 0.72} ${hipY + tLen + sLen}, ${hx + shinW * 1.18} ${hipY + tLen + sLen * 0.36}, ${hx + shinW} ${hipY + tLen - 6} Z"
                  fill="${bootCol}" stroke="${ink}" stroke-width="2.4" stroke-linejoin="round"/>
            <path d="M ${hx - shinW * 0.95} ${hipY + tLen + 12} Q ${hx} ${hipY + tLen + 18} ${hx + shinW * 0.95} ${hipY + tLen + 12}" fill="none" stroke="${ink}" stroke-width="1.6" opacity="0.68"/>
            ${depthShade}
          </g>`,
        foot: `
          <g transform="rotate(${latSplay.toFixed(1)} ${hx} ${hipY}) rotate(${kneeSplay.toFixed(1)} ${hx} ${hipY + tLen})">
            <path d="M ${hx - shinW * 0.68} ${hipY + tLen + sLen - 4}
                     Q ${hx + footDir * 24 * bootLiftScale} ${hipY + tLen + sLen + 8 * bootLiftScale} ${hx + footDir * 20 * bootLiftScale} ${hipY + tLen + sLen + 22 * bootLiftScale}
                     Q ${hx} ${hipY + tLen + sLen + 25 * bootLiftScale} ${hx - footDir * 14} ${hipY + tLen + sLen + 21}
                     Z"
                  fill="${bootCol}" stroke="${ink}" stroke-width="2.4" stroke-linejoin="round"/>
          </g>`,
      };
    }

    // Standard sagittal / static leg
    const tLen = baseThighLen;
    const sLen = baseShinLen;
    return {
      isNear: side > 0,
      upper: `
        <g transform="rotate(${hipAngle} ${hx} ${hipY})">
          <path d="M ${hx - thighW} ${hipY} C ${hx - thighW * 1.12} ${hipY + tLen * 0.45}, ${hx - shinW * 1.1} ${hipY + tLen}, ${hx - shinW} ${hipY + tLen}
                   L ${hx + shinW} ${hipY + tLen} C ${hx + shinW * 1.1} ${hipY + tLen}, ${hx + thighW * 1.12} ${hipY + tLen * 0.45}, ${hx + thighW} ${hipY} Z"
                fill="${legCol}" stroke="${ink}" stroke-width="2.4" stroke-linejoin="round"/>
        </g>`,
      lower: `
        <g transform="rotate(${hipAngle} ${hx} ${hipY}) rotate(${kneeAngle} ${hx} ${hipY + tLen})">
          <path d="M ${hx - shinW} ${hipY + tLen - 6} C ${hx - shinW * 1.18} ${hipY + tLen + sLen * 0.36}, ${hx - shinW * 0.72} ${hipY + tLen + sLen}, ${hx - shinW * 0.65} ${hipY + tLen + sLen}
                   L ${hx + shinW * 0.65} ${hipY + tLen + sLen} C ${hx + shinW * 0.72} ${hipY + tLen + sLen}, ${hx + shinW * 1.18} ${hipY + tLen + sLen * 0.36}, ${hx + shinW} ${hipY + tLen - 6} Z"
                fill="${bootCol}" stroke="${ink}" stroke-width="2.4" stroke-linejoin="round"/>
          <path d="M ${hx - shinW * 0.95} ${hipY + tLen + 14} Q ${hx} ${hipY + tLen + 20} ${hx + shinW * 0.95} ${hipY + tLen + 14}" fill="none" stroke="${ink}" stroke-width="1.6" opacity="0.65"/>
        </g>`,
      foot: `
        <g transform="rotate(${hipAngle} ${hx} ${hipY}) rotate(${kneeAngle} ${hx} ${hipY + tLen})">
          <path d="M ${hx - shinW * 0.65} ${hipY + tLen + sLen - 4}
                   L ${hx + footDir * 28} ${hipY + tLen + sLen + 11}
                   Q ${hx + footDir * 30} ${hipY + tLen + sLen + 24} ${hx - footDir * 14} ${hipY + tLen + sLen + 22}
                   Z"
                fill="${bootCol}" stroke="${ink}" stroke-width="2.4" stroke-linejoin="round"/>
        </g>`,
    };
  };

  const legL = buildLeg(-1, pose.legLDeg + pose.sitFactor * -68 + pose.kneelFactor * -40, pose.kneeLDeg + pose.sitFactor * 72 + pose.kneelFactor * 95);
  const legR = buildLeg(1, pose.legRDeg + pose.sitFactor * -68 + pose.kneelFactor * 15, pose.kneeRDeg + pose.sitFactor * 72 + pose.kneelFactor * 85);

  // Curved anatomical torso (deltoid shoulder shelf -> tapered ribcage -> waist -> sculpted hips)
  const torso = `
    <g id="layer_torso">
      <path d="M ${cx - 28} ${shoulderY - 12}
               Q ${cx - shoulderHalf * 0.74} ${shoulderY - 10} ${cx - shoulderHalf} ${shoulderY + 10}
               C ${cx - shoulderHalf * 0.96} ${shoulderY + 62}, ${cx - waistHalf * 1.05} ${waistY - 36}, ${cx - waistHalf} ${waistY}
               C ${cx - hipHalf * 0.96} ${waistY + 36}, ${cx - hipHalf} ${pelvisY - 14}, ${cx - hipHalf} ${pelvisY}
               L ${cx + hipHalf} ${pelvisY}
               C ${cx + hipHalf} ${pelvisY - 14}, ${cx + hipHalf * 0.96} ${waistY + 36}, ${cx + waistHalf} ${waistY}
               C ${cx + waistHalf * 1.05} ${waistY - 36}, ${cx + shoulderHalf * 0.96} ${shoulderY + 62}, ${cx + shoulderHalf} ${shoulderY + 10}
               Q ${cx + shoulderHalf * 0.74} ${shoulderY - 10} ${cx + 28} ${shoulderY - 12} Z"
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
            : `<!-- Layered crimson velvet bodice with royal gold filigree embroidery & jewelled brooch -->
               <path d="M ${cx - shoulderHalf * 0.70} ${shoulderY + 2} Q ${cx} ${shoulderY + 42} ${cx + shoulderHalf * 0.70} ${shoulderY + 2}
                        C ${cx + waistHalf * 0.78} ${waistY - 62}, ${cx + waistHalf * 0.64} ${waistY}, ${cx + waistHalf * 0.64} ${waistY}
                        L ${cx - waistHalf * 0.64} ${waistY}
                        C ${cx - waistHalf * 0.64} ${waistY}, ${cx - waistHalf * 0.78} ${waistY - 62}, ${cx - shoulderHalf * 0.70} ${shoulderY + 2} Z"
                     fill="url(#${prefix}_cloth2)" stroke="${ink}" stroke-width="2.1"/>
               <path d="M ${cx - shoulderHalf * 0.62} ${shoulderY + 6} Q ${cx} ${shoulderY + 40} ${cx + shoulderHalf * 0.62} ${shoulderY + 6}" fill="none" stroke="#D8AE50" stroke-width="4.4" stroke-linecap="round"/>
               <path d="M ${cx - 26} ${shoulderY + 4} Q ${cx} ${shoulderY + 26} ${cx + 26} ${shoulderY + 4}" fill="none" stroke="#D8AE50" stroke-width="2.3"/>
               <circle cx="${cx}" cy="${shoulderY + 24}" r="4.8" fill="#922D39" stroke="#D8AE50" stroke-width="1.6"/>`
        }
        <!-- Flowing draped ivory silk gown with deep crimson center panel & natural vertical drapery -->
        <path d="M ${cx - waistHalf * 1.04} ${waistY}
                 C ${cx - hipHalf * 1.50} ${waistY + 170}, ${cx - hipHalf * 1.98} ${780}, ${cx - hipHalf * 2.08} ${958}
                 Q ${cx} ${978} ${cx + hipHalf * 2.08} ${958}
                 C ${cx + hipHalf * 1.98} ${780}, ${cx + hipHalf * 1.50} ${waistY + 170}, ${cx + waistHalf * 1.04} ${waistY} Z"
              fill="url(#${prefix}_cloth1)" stroke="${ink}" stroke-width="2.6" stroke-linejoin="round"/>
        <path d="M ${cx - waistHalf * 1.04} ${waistY} C ${cx - hipHalf * 1.46} ${waistY + 190}, ${cx - hipHalf * 1.92} ${780}, ${cx - hipHalf * 2.02} ${956} L ${cx - hipHalf * 1.15} ${964} C ${cx - hipHalf * 0.95} ${740}, ${cx - waistHalf * 0.65} ${waistY + 160}, ${cx - waistHalf * 0.55} ${waistY} Z"
              fill="${p.primaryClothShadow}" opacity="0.44"/>
        ${
          v === "rear"
            ? ""
            : `<path d="M ${cx - 24} ${waistY} L ${cx - 52} ${964} L ${cx + 52} ${964} L ${cx + 24} ${waistY} Z"
                     fill="url(#${prefix}_cloth2)" stroke="${ink}" stroke-width="2.0"/>
               <path d="M ${cx - 48} ${948} Q ${cx} ${962} ${cx + 48} ${948}" fill="none" stroke="#D8AE50" stroke-width="3.8"/>
               <path d="M ${cx - 64} ${waistY + 170} Q ${cx - 78} ${720} ${cx - 94} ${948}" fill="none" stroke="${ink}" stroke-width="1.35" opacity="0.38"/>
               <path d="M ${cx + 64} ${waistY + 170} Q ${cx + 78} ${720} ${cx + 94} ${948}" fill="none" stroke="${ink}" stroke-width="1.35" opacity="0.38"/>`
        }
        <path d="M ${cx - waistHalf * 1.05} ${waistY - 6} Q ${cx} ${waistY + 14} ${cx + waistHalf * 1.05} ${waistY - 6} L ${cx + waistHalf * 1.08} ${waistY + 13} Q ${cx} ${waistY + 34} ${cx - waistHalf * 1.08} ${waistY + 13} Z"
              fill="url(#${prefix}_metal)" stroke="${ink}" stroke-width="2.0"/>
      </g>
    `;
  } else if (spec.id === "royal_maid") {
    clothing = `
      <g id="layer_clothing">
        ${
          v === "rear"
            ? ""
            : `<!-- Gathered ivory linen peasant chemise & laced burgundy wool bodice -->
               <path d="M ${cx - 34} ${shoulderY - 4} Q ${cx} ${shoulderY + 46} ${cx + 34} ${shoulderY - 4} L ${cx + 24} ${shoulderY + 28} Q ${cx} ${shoulderY + 48} ${cx - 24} ${shoulderY + 28} Z"
                     fill="#F1E5CB" stroke="${ink}" stroke-width="1.9"/>
               <path d="M ${cx - 14} ${shoulderY + 56} l 28 15 M ${cx + 14} ${shoulderY + 56} l -28 15 M ${cx - 14} ${shoulderY + 86} l 28 15 M ${cx + 14} ${shoulderY + 86} l -28 15"
                     stroke="#D8AE50" stroke-width="1.7" stroke-linecap="round" opacity="0.74"/>`
        }
        <path d="M ${cx - waistHalf * 1.05} ${waistY}
                 C ${cx - hipHalf * 1.44} ${waistY + 160}, ${cx - hipHalf * 1.76} ${740}, ${cx - hipHalf * 1.84} ${908}
                 Q ${cx} ${924} ${cx + hipHalf * 1.84} ${908}
                 C ${cx + hipHalf * 1.76} ${740}, ${cx + hipHalf * 1.44} ${waistY + 160}, ${cx + waistHalf * 1.05} ${waistY} Z"
              fill="url(#${prefix}_cloth1)" stroke="${ink}" stroke-width="2.5"/>
        <path d="M ${cx - waistHalf * 1.05} ${waistY} C ${cx - hipHalf * 1.40} ${waistY + 180}, ${cx - hipHalf * 1.72} ${740}, ${cx - hipHalf * 1.80} ${906} L ${cx - hipHalf * 1.08} ${914} C ${cx - hipHalf * 0.85} ${720}, ${cx - waistHalf * 0.58} ${waistY + 160}, ${cx - waistHalf * 0.54} ${waistY} Z"
              fill="${p.primaryClothShadow}" opacity="0.45"/>
        ${
          v === "rear"
            ? `<path d="M ${cx - 18} ${waistY + 8} Q ${cx - 32} ${waistY + 70} ${cx - 22} ${waistY + 145}" fill="none" stroke="#F1E5CB" stroke-width="10" stroke-linecap="round"/>
               <path d="M ${cx + 18} ${waistY + 8} Q ${cx + 32} ${waistY + 70} ${cx + 22} ${waistY + 145}" fill="none" stroke="#F1E5CB" stroke-width="10" stroke-linecap="round"/>
               <ellipse cx="${cx}" cy="${waistY + 12}" rx="18" ry="12" fill="#F1E5CB" stroke="${ink}" stroke-width="2.0"/>`
            : `<path d="M ${cx - waistHalf * 0.90} ${waistY + 6}
                        C ${cx - hipHalf * 1.08} ${waistY + 180}, ${cx - hipHalf * 1.24} ${680}, ${cx - hipHalf * 1.28} ${852}
                        Q ${cx} ${868} ${cx + hipHalf * 1.28} ${852}
                        C ${cx + hipHalf * 1.24} ${680}, ${cx + hipHalf * 1.08} ${waistY + 180}, ${cx + waistHalf * 0.90} ${waistY + 6} Z"
                     fill="#F1E5CB" stroke="${ink}" stroke-width="2.2"/>
               <path d="M ${cx - 24} ${waistY + 110} Q ${cx - 30} ${660} ${cx - 36} ${845}" fill="none" stroke="#C9B79A" stroke-width="1.6" opacity="0.65"/>
               <path d="M ${cx + 24} ${waistY + 110} Q ${cx + 30} ${660} ${cx + 36} ${845}" fill="none" stroke="#C9B79A" stroke-width="1.6" opacity="0.65"/>`
        }
        <rect x="${cx - waistHalf * 1.06}" y="${waistY - 6}" width="${waistHalf * 2.12}" height="16" rx="4" fill="#20212A" stroke="${ink}" stroke-width="1.9"/>
      </g>
    `;
  } else {
    const isArmored = spec.id === "king" || spec.id === "royal_commander" || spec.id === "royal_guard" || spec.id === "enemy_soldier";
    clothing = `
      <g id="layer_clothing">
        ${
          isArmored
            ? `<!-- Layered gorget + beveled breastplate + faulds & burgundy tasset surcoat -->
               <path d="M ${cx - shoulderHalf * 0.92} ${shoulderY + 2} L ${cx + shoulderHalf * 0.92} ${shoulderY + 2}
                        C ${cx + shoulderHalf * 0.84} ${shoulderY + 72}, ${cx + waistHalf * 0.98} ${waistY}, ${cx + waistHalf * 0.98} ${waistY}
                        L ${cx - waistHalf * 0.98} ${waistY}
                        C ${cx - waistHalf * 0.98} ${waistY}, ${cx - shoulderHalf * 0.84} ${shoulderY + 72}, ${cx - shoulderHalf * 0.92} ${shoulderY + 2} Z"
                     fill="url(#${prefix}_metal)" stroke="${ink}" stroke-width="2.5"/>
               <path d="M ${cx - 36} ${shoulderY + 4} Q ${cx} ${shoulderY + 24} ${cx + 36} ${shoulderY + 4}" fill="none" stroke="#D8AE50" stroke-width="3.0" opacity="0.88"/>
               <path d="M ${cx} ${shoulderY + 22} L ${cx} ${waistY - 6}" stroke="${ink}" stroke-width="1.7" opacity="0.48"/>
               <path d="M ${cx - waistHalf * 0.94} ${waistY + 8} L ${cx - hipHalf * 1.12} ${pelvisY + 135} Q ${cx} ${pelvisY + 150} ${cx + hipHalf * 1.12} ${pelvisY + 135} L ${cx + waistHalf * 0.94} ${waistY + 8} Z"
                     fill="url(#${prefix}_cloth2)" stroke="${ink}" stroke-width="2.4"/>
               <path d="M ${cx - 18} ${waistY + 20} Q ${cx - 24} ${pelvisY + 60} ${cx - 28} ${pelvisY + 130}" fill="none" stroke="${ink}" stroke-width="1.35" opacity="0.45"/>
               <path d="M ${cx + 18} ${waistY + 20} Q ${cx + 24} ${pelvisY + 60} ${cx + 28} ${pelvisY + 130}" fill="none" stroke="${ink}" stroke-width="1.35" opacity="0.45"/>`
            : `<path d="M ${cx - waistHalf * 0.98} ${waistY} L ${cx - hipHalf * 1.12} ${pelvisY + 110} Q ${cx} ${pelvisY + 124} ${cx + hipHalf * 1.12} ${pelvisY + 110} L ${cx + waistHalf * 0.98} ${waistY} Z"
                     fill="url(#${prefix}_cloth2)" stroke="${ink}" stroke-width="2.3"/>`
        }
        <rect x="${cx - waistHalf * 1.05}" y="${waistY - 8}" width="${waistHalf * 2.10}" height="18" rx="4" fill="${isArmored ? `url(#${prefix}_metal)` : "#2B1E24"}" stroke="${ink}" stroke-width="2.1"/>
      </g>
    `;
  }

  // Sculpted arms with thicker realistic proportions (bell cuffs for Queen!)
  const buildArm = (side: -1 | 1, upperDeg: number, foreDeg: number) => {
    const sx = side < 0 ? fk.shoulderL[0] : fk.shoulderR[0];
    const sy = side < 0 ? fk.shoulderL[1] : fk.shoulderR[1];
    const sleeveCol =
      spec.id === "royal_guard" || spec.id === "enemy_soldier" ? `url(#${prefix}_metal)` : `url(#${prefix}_cloth1)`;
    const armW = isBroad ? 19.5 : 15.0;
    const elbowW = isBroad ? 14.5 : 11.8;
    const wristW = spec.id === "queen" ? 21 : isBroad ? 11.5 : 9.6;
    const ex = sx;
    const ey = sy + upperLen;

    const handMode = pose.cradleMode
      ? side < 0
        ? "cup_left"
        : "cup_right"
      : pose.reachExtend > 0.45
      ? side < 0
        ? "cup_left"
        : "cup_right"
      : spec.id === "royal_guard" || spec.id === "enemy_soldier"
      ? "fist"
      : "relaxed";

    const suppressForearmOnBase = pose.cradleMode && v !== "rear" && side > 0;
    const wristRot = side < 0 ? pose.wristLDeg : pose.wristRDeg;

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
          ${spec.id === "queen" ? `<line x1="${ex - wristW}" y1="${ey + foreLen - 6}" x2="${ex + wristW}" y2="${ey + foreLen - 6}" stroke="#D8AE50" stroke-width="3.8"/>` : ""}
        </g>`,
      hand: suppressForearmOnBase
        ? ""
        : `
        <g transform="rotate(${upperDeg} ${sx} ${sy}) rotate(${foreDeg} ${ex} ${ey})">
          ${drawAnimeHand(ex, ey + foreLen - 1, `url(#${prefix}_skin)`, ink, handMode, side, wristRot)}
        </g>`,
    };
  };

  const armL = buildArm(-1, armLUpper, armLFore);
  const armR = buildArm(1, armRUpper, armRFore);

  let accessories = "";
  if (spec.hasSunEmblem && v !== "rear") {
    accessories += miniSunCrest(cx, shoulderY + 74, 16.5, ink);
  }
  if (spec.id === "king" || spec.id === "royal_commander" || spec.id === "royal_guard" || spec.id === "enemy_soldier") {
    // Layered laminated shoulder pauldrons with beveled gold/steel edge trim
    accessories += `
      <path d="M ${cx - shoulderHalf * 1.24} ${shoulderY + 26} Q ${cx - shoulderHalf * 0.92} ${shoulderY - 22} ${cx - shoulderHalf * 0.42} ${shoulderY + 4} Z" fill="url(#${prefix}_metal)" stroke="${ink}" stroke-width="2.2"/>
      <path d="M ${cx - shoulderHalf * 1.14} ${shoulderY + 14} Q ${cx - shoulderHalf * 0.86} ${shoulderY - 10} ${cx - shoulderHalf * 0.50} ${shoulderY + 4}" fill="none" stroke="#D8AE50" stroke-width="2.0" opacity="0.85"/>
      <path d="M ${cx + shoulderHalf * 1.24} ${shoulderY + 26} Q ${cx + shoulderHalf * 0.92} ${shoulderY - 22} ${cx + shoulderHalf * 0.42} ${shoulderY + 4} Z" fill="url(#${prefix}_metal)" stroke="${ink}" stroke-width="2.2"/>
      <path d="M ${cx + shoulderHalf * 1.14} ${shoulderY + 14} Q ${cx + shoulderHalf * 0.86} ${shoulderY - 10} ${cx + shoulderHalf * 0.50} ${shoulderY + 4}" fill="none" stroke="#D8AE50" stroke-width="2.0" opacity="0.85"/>
    `;
  }
  if (spec.id === "royal_commander" || spec.id === "enemy_soldier" || spec.id === "king") {
    accessories += `
      <line x1="${cx - hipHalf * 0.95}" y1="${waistY + 12}" x2="${cx - hipHalf * 1.80}" y2="${pelvisY + 195}" stroke="#2A2636" stroke-width="8.5" stroke-linecap="round"/>
      <line x1="${cx - hipHalf * 0.95}" y1="${waistY + 12}" x2="${cx - hipHalf * 1.80}" y2="${pelvisY + 195}" stroke="#D8AE50" stroke-width="2.2" stroke-linecap="round"/>
      <line x1="${cx - hipHalf * 1.22}" y1="${waistY + 4}" x2="${cx - hipHalf * 0.72}" y2="${waistY + 22}" stroke="#D8AE50" stroke-width="4.5" stroke-linecap="round"/>
    `;
  } else if (spec.id === "royal_guard") {
    accessories += `
      <line x1="${cx + shoulderHalf * 1.38}" y1="${955}" x2="${cx + shoulderHalf * 1.38}" y2="${130}" stroke="#4E3427" stroke-width="6.5" stroke-linecap="round"/>
      <path d="M ${cx + shoulderHalf * 1.38} ${70} L ${cx + shoulderHalf * 1.56} ${145} L ${cx + shoulderHalf * 1.38} ${165} L ${cx + shoulderHalf * 1.20} ${145} Z" fill="url(#${prefix}_metal)" stroke="${ink}" stroke-width="2.1"/>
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
 * Generates foreground cradling forearm & cupped hand(s) rendered in front of cradled infant swaddles.
 * Uses exact shared computeArmFK() coordinates so zero hand/sleeve separation occurs.
 */
export function buildCradleHandsOverlayMarkup(
  spec: CharacterDesignSpec,
  pose: CharacterPoseState,
  prefix: string
): string {
  const fk = computeArmFK(spec, pose);
  const { isBroad, upperLen, foreLen, armLUpper, armLFore, armRUpper, armRFore } = fk;
  const ink = spec.palette.inkColor;
  const elbowW = isBroad ? 14.5 : 11.8;
  const wristW = spec.id === "queen" ? 21 : isBroad ? 11.5 : 9.6;
  const sleeveCol =
    spec.id === "queen" ? "#F1E5CB" : spec.id === "royal_guard" || spec.id === "enemy_soldier" ? `url(#${prefix}_metal)` : `url(#${prefix}_cloth1)`;

  const makeSide = (side: -1 | 1, uDeg: number, fDeg: number) => {
    const [sx, sy] = side < 0 ? fk.shoulderL : fk.shoulderR;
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
        ${spec.id === "queen" ? `<line x1="${ex - wristW}" y1="${ey + foreLen - 6}" x2="${ex + wristW}" y2="${ey + foreLen - 6}" stroke="#D8AE50" stroke-width="3.8"/>` : ""}
        ${drawAnimeHand(ex, ey + foreLen - 1, `url(#${prefix}_skin)`, ink, side < 0 ? "cup_left" : "cup_right", side)}
      </g>
    `;
  };

  if (pose.reachExtend > 0.45 && !pose.cradleMode) {
    // Receiving Maid extending both forearms forward
    return makeSide(-1, armLUpper, armLFore) + makeSide(1, armRUpper, armRFore);
  }
  return makeSide(1, armRUpper, armRFore);
}
