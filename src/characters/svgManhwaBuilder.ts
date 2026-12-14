/**
 * Unified Korean Manhwa Layered SVG Builder for KAEL (Phase 0.6).
 */
import { CHARACTER_SPECS } from "./bible";
import { buildCharacterHeadLayers, buildCharacterDefs, normalizeViewMeta } from "./svgFace";
import { buildAdultBodyLayers, buildNewbornBodyLayers, buildCradleHandsOverlayMarkup } from "./svgBody";
import { DEFAULT_POSE, mergePose, type CharacterPoseState } from "./poseTypes";
import { ALL_EXPRESSIONS, ALL_VIEWS, type CharacterId, type ExpressionId, type ViewAngle } from "./types";

export interface BuiltCharacterSVG {
  svg: string;
  width: number;
  height: number;
  layers: Record<string, string>;
}

/** Build full layered SVG + individual layer snippets for any character & pose state. */
export function buildCharacterSVG(
  characterId: CharacterId,
  poseInput?: Partial<CharacterPoseState>,
  prefix: string = characterId
): BuiltCharacterSVG {
  const spec = CHARACTER_SPECS[characterId];
  const pose: CharacterPoseState = mergePose(poseInput);
  const w = spec.isInfant ? 400 : 600;
  const h = spec.isInfant ? 500 : 1000;
  const defs = buildCharacterDefs(spec, prefix);

  const headCx = (spec.isInfant ? 200 : 300) + (spec.isInfant ? 0 : pose.hipSwayX * 0.35);
  const headCy = spec.isInfant ? 168 : 116;

  const face = buildCharacterHeadLayers(spec, pose, headCx, headCy, prefix);
  const body = spec.isInfant
    ? buildNewbornBodyLayers(spec, pose, prefix)
    : buildAdultBodyLayers(spec, pose, prefix);

  const headGroup = (content: string) =>
    `<g transform="rotate(${pose.headTiltDeg} ${headCx} ${headCy + 42})">${content}</g>`;

  const { base: baseView } = normalizeViewMeta(pose.view);

  // Depth-aware leg ordering during frontal walking so near-foot overlaps far-foot cleanly
  const swapLegs =
    pose.walkPhase !== null &&
    baseView !== "side" &&
    Math.sin(pose.walkPhase * Math.PI * 2) * (pose.walkHeading === "away" ? -1 : 1) > 0;
  const legsOrdered = swapLegs
    ? `${body.upperLegR}${body.lowerLegR}${body.footR}${body.upperLegL}${body.lowerLegL}${body.footL}`
    : `${body.upperLegL}${body.lowerLegL}${body.footL}${body.upperLegR}${body.lowerLegR}${body.footR}`;

  const rearOverlay =
    baseView === "rear"
      ? `${headGroup(face.head + face.backHair + face.frontHair + face.headAccessories)}`
      : `${headGroup(face.backHair + face.head + face.eyes + face.pupils + face.eyelids + face.eyebrows + face.mouth + face.frontHair + face.headAccessories)}`;

  const layers: Record<string, string> = {
    cape: body.cape,
    back_hair: face.backHair,
    upper_arm_l: body.upperArmL,
    forearm_l: body.forearmL,
    hand_l: body.handL,
    upper_leg_l: body.upperLegL,
    lower_leg_l: body.lowerLegL,
    foot_l: body.footL,
    upper_leg_r: body.upperLegR,
    lower_leg_r: body.lowerLegR,
    foot_r: body.footR,
    torso: body.torso,
    clothing: body.clothing,
    neck: body.neck,
    head: face.head,
    eyes: face.eyes,
    pupils: face.pupils,
    eyelids: face.eyelids,
    eyebrows: face.eyebrows,
    mouth: face.mouth,
    front_hair: face.frontHair,
    upper_arm_r: body.upperArmR,
    forearm_r: body.forearmR,
    hand_r: body.handR,
    accessories: body.accessories + face.headAccessories,
  };

  const bodyOrdered =
    baseView === "rear"
      ? `
        ${body.upperArmL}${body.forearmL}${body.handL}
        ${body.upperArmR}${body.forearmR}${body.handR}
        ${legsOrdered}
        ${body.neck}${body.torso}${body.clothing}
        ${rearOverlay}
        ${body.cape}
        ${body.accessories}
      `
      : `
        ${body.cape}
        ${headGroup(face.backHair)}
        ${body.upperArmL}${body.forearmL}${body.handL}
        ${legsOrdered}
        ${body.torso}${body.clothing}${body.neck}
        ${headGroup(face.head + face.eyes + face.pupils + face.eyelids + face.eyebrows + face.mouth + face.frontHair + face.headAccessories)}
        ${body.upperArmR}${body.forearmR}${body.handR}
        ${body.accessories}
      `;

  const tx = pose.trembleOffset[0];
  const ty = pose.bobY + pose.trembleOffset[1];
  const rootPivotX = w / 2;
  const rootPivotY = spec.isInfant ? 260 : 965;
  const svgTiltDeg = spec.isInfant ? 0 : pose.torsoTiltDeg;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">
  ${defs}
  <g transform="translate(${tx.toFixed(1)} ${ty.toFixed(1)}) rotate(${svgTiltDeg.toFixed(2)} ${rootPivotX} ${rootPivotY})">
    ${bodyOrdered}
  </g>
</svg>`;

  return { svg, width: w, height: h, layers };
}

/** Standalone foreground hand/forearm SVG rendered in front of cradled newborn swaddles. */
export function buildForegroundCradleHandsSVG(
  characterId: CharacterId,
  poseInput?: Partial<CharacterPoseState>,
  prefix: string = `${characterId}_ov`
): string {
  const spec = CHARACTER_SPECS[characterId];
  const pose = mergePose(poseInput);
  const w = 600;
  const h = 1000;
  const defs = buildCharacterDefs(spec, prefix);
  const markup = buildCradleHandsOverlayMarkup(spec, pose, prefix);
  const tx = pose.trembleOffset[0];
  const ty = pose.bobY + pose.trembleOffset[1];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">
  ${defs}
  <g transform="translate(${tx.toFixed(1)} ${ty.toFixed(1)}) rotate(${pose.torsoTiltDeg.toFixed(2)} 300 965)">
    ${markup}
  </g>
</svg>`;
}

export function wrapSingleLayerSVG(
  characterId: CharacterId,
  layerId: string,
  layerMarkup: string
): string {
  const spec = CHARACTER_SPECS[characterId];
  const w = spec.isInfant ? 400 : 600;
  const h = spec.isInfant ? 500 : 1000;
  const defs = buildCharacterDefs(spec, characterId);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">
  ${defs}
  <g id="isolated_${layerId}">
    ${layerMarkup}
  </g>
</svg>`;
}

export function buildTurnaroundSheetSVG(characterId: CharacterId): string {
  const spec = CHARACTER_SPECS[characterId];
  const labels = ["FRONT VIEW", "3/4 VIEW", "SIDE PROFILE", "REAR VIEW"];
  const panels = ALL_VIEWS.map((view, idx) => {
    const built = buildCharacterSVG(characterId, { view, expression: "neutral" }, `${characterId}_t_${view}`);
    const inner = built.svg.replace(/^<svg[^>]*>/, "").replace(/<\/svg>$/, "");
    const px = 80 + idx * 450;
    const scale = spec.isInfant ? 0.92 : 0.72;
    const tx = px + (420 - built.width * scale) / 2;
    const ty = spec.isInfant ? 185 : 155;
    return `
      <rect x="${px}" y="135" width="420" height="750" rx="14" fill="#182032" stroke="#D8AE50" stroke-width="1.4" opacity="0.9"/>
      <text x="${px + 210}" y="172" text-anchor="middle" fill="#F1E5CB" font-family="Georgia,serif" font-size="18" letter-spacing="2">${labels[idx]}</text>
      <g transform="translate(${tx.toFixed(1)}, ${ty}) scale(${scale})">${inner}</g>
    `;
  }).join("");

  const paletteEntries = Object.entries(spec.palette).slice(0, 8);
  const swatches = paletteEntries
    .map(([k, hex], i) => {
      const sx = 95 + i * 222;
      return `
        <rect x="${sx}" y="925" width="42" height="42" rx="6" fill="${hex}" stroke="#F1E5CB" stroke-width="1.5"/>
        <text x="${sx + 52}" y="943" fill="#F1E5CB" font-family="Segoe UI,sans-serif" font-size="13">${k}</text>
        <text x="${sx + 52}" y="961" fill="#D8AE50" font-family="monospace" font-size="12">${hex}</text>
      `;
    })
    .join("");

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1920 1080" width="1920" height="1080">
    <rect width="1920" height="1080" fill="#141620"/>
    <rect x="24" y="24" width="1872" height="1032" rx="18" fill="none" stroke="#D8AE50" stroke-width="2" opacity="0.7"/>
    <text x="95" y="76" fill="#D8AE50" font-family="Georgia,serif" font-size="34" font-weight="bold" letter-spacing="3">${spec.assetCode} — ${spec.name.toUpperCase()}</text>
    <text x="95" y="108" fill="#C9C5D6" font-family="Segoe UI,sans-serif" font-size="18">Height: ${spec.heightMeters}m (${spec.headHeights} head-heights) | ${spec.role}</text>
    ${panels}
    ${swatches}
  </svg>`;
}

export function buildExpressionSheetSVG(characterId: CharacterId): string {
  const spec = CHARACTER_SPECS[characterId];
  const cells = ALL_EXPRESSIONS.map((expr, idx) => {
    const col = idx % 4;
    const row = Math.floor(idx / 4);
    const x = 70 + col * 455;
    const y = 135 + row * 305;
    const built = buildCharacterSVG(
      characterId,
      { view: "three_quarter", expression: expr, tearsIntensity: expr === "grief" || expr === "sadness" ? 0.8 : 0 },
      `${characterId}_e_${expr}`
    );
    const inner = built.svg.replace(/^<svg[^>]*>/, "").replace(/<\/svg>$/, "");
    const clipId = `clip_expr_${idx}`;
    const zoomScale = spec.isInfant ? 1.05 : 1.05;
    const offsetY = spec.isInfant ? -24 : -10;
    return `
      <clipPath id="${clipId}"><rect x="${x + 12}" y="${y + 38}" width="416" height="238" rx="10"/></clipPath>
      <rect x="${x}" y="${y}" width="440" height="288" rx="14" fill="#182032" stroke="#D8AE50" stroke-width="1.3"/>
      <text x="${x + 220}" y="${y + 28}" text-anchor="middle" fill="#D8AE50" font-family="Georgia,serif" font-size="17" letter-spacing="2">${expr.replace("_", " ").toUpperCase()}</text>
      <g clip-path="url(#${clipId})">
        <g transform="translate(${x + 220 - (spec.isInfant ? 200 : 300) * zoomScale}, ${y + offsetY}) scale(${zoomScale})">${inner}</g>
      </g>
    `;
  }).join("");

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1920 1080" width="1920" height="1080">
    <rect width="1920" height="1080" fill="#141620"/>
    <rect x="24" y="24" width="1872" height="1032" rx="18" fill="none" stroke="#D8AE50" stroke-width="2" opacity="0.7"/>
    <text x="72" y="76" fill="#D8AE50" font-family="Georgia,serif" font-size="34" font-weight="bold" letter-spacing="3">${spec.assetCode} — ${spec.name.toUpperCase()} — 11 EXPRESSION CLOSE-UPS</text>
    <text x="72" y="106" fill="#C9C5D6" font-family="Segoe UI,sans-serif" font-size="17">${spec.facialStructure} | ${spec.eyeShape}</text>
    ${cells}
  </svg>`;
}

export { DEFAULT_POSE };
