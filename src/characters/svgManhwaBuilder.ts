/**
 * Unified Korean Manhwa Layered SVG Builder for KAEL (Phase 0.5).
 */
import { CHARACTER_SPECS } from "./bible";
import { buildCharacterHeadLayers, buildCharacterDefs } from "./svgFace";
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

  const headCx = spec.isInfant ? 200 : 300;
  const headCy = spec.isInfant ? 168 : 114; // Adjusted upward to match anatomically realistic neck!

  const face = buildCharacterHeadLayers(spec, pose, headCx, headCy, prefix);
  const body = spec.isInfant
    ? buildNewbornBodyLayers(spec, pose, prefix)
    : buildAdultBodyLayers(spec, pose, prefix);

  const headGroup = (content: string) =>
    `<g transform="rotate(${pose.headTiltDeg} ${headCx} ${headCy + 42})">${content}</g>`;

  const rearOverlay =
    pose.view === "rear"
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
    pose.view === "rear"
      ? `
        ${body.upperArmL}${body.forearmL}${body.handL}
        ${body.upperArmR}${body.forearmR}${body.handR}
        ${body.upperLegL}${body.lowerLegL}${body.footL}
        ${body.upperLegR}${body.lowerLegR}${body.footR}
        ${body.neck}${body.torso}${body.clothing}
        ${rearOverlay}
        ${body.cape}
        ${body.accessories}
      `
      : `
        ${body.cape}
        ${headGroup(face.backHair)}
        ${body.upperArmL}${body.forearmL}${body.handL}
        ${body.upperLegL}${body.lowerLegL}${body.footL}
        ${body.upperLegR}${body.lowerLegR}${body.footR}
        ${body.torso}${body.clothing}${body.neck}
        ${headGroup(face.head + face.eyes + face.pupils + face.eyelids + face.eyebrows + face.mouth + face.frontHair + face.headAccessories)}
        ${body.upperArmR}${body.forearmR}${body.handR}
        ${body.accessories}
      `;

  const tx = pose.trembleOffset[0];
  const ty = pose.bobY + pose.trembleOffset[1];
  const rootPivotX = w / 2;
  const rootPivotY = spec.isInfant ? 260 : 965;
  // Infants receive world-space Z rotation on KaelCharacterRig3D.cardMesh; avoid double-rotating inside SVG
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
  const sheetW = 1920;
  const sheetH = 1080;
  const panelW = 430;
  const labels: Record<ViewAngle, string> = {
    front: "FRONT VIEW",
    three_quarter: "3/4 VIEW",
    side: "SIDE PROFILE",
    rear: "REAR VIEW",
  };

  const panels = ALL_VIEWS.map((view, idx) => {
    const built = buildCharacterSVG(characterId, { ...DEFAULT_POSE, view }, `${characterId}_${view}`);
    const x = 95 + idx * 440;
    const scale = spec.isInfant ? 1.35 : 0.78;
    const drawW = built.width * scale;
    const drawH = built.height * scale;
    const drawX = x + (panelW - drawW) / 2;
    const drawY = spec.isInfant ? 260 : 185;
    const inner = built.svg.replace(/^<svg[^>]*>/, "").replace(/<\/svg>$/, "");
    return `
      <g>
        <rect x="${x}" y="145" width="${panelW}" height="820" rx="14" fill="#172139" fill-opacity="0.55" stroke="#D8AE50" stroke-opacity="0.45" stroke-width="2"/>
        <text x="${x + panelW / 2}" y="182" text-anchor="middle" fill="#F1E5CB" font-family="Georgia, serif" font-size="18" letter-spacing="2">${labels[view]}</text>
        <svg x="${drawX}" y="${drawY}" width="${drawW}" height="${drawH}" viewBox="0 0 ${built.width} ${built.height}">
          ${inner}
        </svg>
      </g>
    `;
  }).join("\n");

  const swatches = Object.entries(spec.palette)
    .slice(0, 8)
    .map(([key, hex], i) => {
      const sx = 95 + i * 215;
      return `
        <g>
          <rect x="${sx}" y="988" width="42" height="42" rx="6" fill="${hex}" stroke="#F1E5CB" stroke-width="1.5"/>
          <text x="${sx + 52}" y="1006" fill="#F1E5CB" font-family="monospace" font-size="13">${key}</text>
          <text x="${sx + 52}" y="1024" fill="#D8AE50" font-family="monospace" font-size="13">${hex}</text>
        </g>
      `;
    })
    .join("");

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${sheetW} ${sheetH}" width="${sheetW}" height="${sheetH}">
  <rect width="${sheetW}" height="${sheetH}" fill="#20212A"/>
  <rect x="28" y="24" width="${sheetW - 56}" height="${sheetH - 48}" rx="18" fill="none" stroke="#D8AE50" stroke-width="2.5" stroke-opacity="0.6"/>
  <text x="95" y="76" fill="#D8AE50" font-family="Georgia, serif" font-size="34" font-weight="bold" letter-spacing="3">${spec.assetCode} — ${spec.name.toUpperCase()}</text>
  <text x="95" y="112" fill="#F1E5CB" font-family="sans-serif" font-size="18" opacity="0.88">Height: ${spec.heightMeters}m (${spec.headHeights} head-heights)  |  ${spec.role}</text>
  ${panels}
  ${swatches}
</svg>`;
}

export function buildExpressionSheetSVG(characterId: CharacterId): string {
  const spec = CHARACTER_SPECS[characterId];
  const sheetW = 1920;
  const sheetH = 1080;
  const cols = 4;
  const cellW = 435;
  const cellH = 285;
  const vbY = spec.isInfant ? 45 : 8;
  const vbH = spec.isInfant ? 250 : 225;
  const vbX = spec.isInfant ? 70 : 170;
  const vbW = 260;

  const cards = ALL_EXPRESSIONS.map((expr: ExpressionId, idx: number) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const x = 85 + col * (cellW + 15);
    const y = 135 + row * (cellH + 18);
    const built = buildCharacterSVG(
      characterId,
      {
        ...DEFAULT_POSE,
        view: "three_quarter",
        expression: expr,
        tearsIntensity: expr === "grief" ? 0.85 : expr === "sadness" ? 0.35 : 0,
        eyeGlow: characterId === "kael_baby" && (expr === "anger" || expr === "fear" || expr === "shock") ? 0.85 : 0,
      },
      `${characterId}_ex_${expr}`
    );
    const inner = built.svg.replace(/^<svg[^>]*>/, "").replace(/<\/svg>$/, "");
    return `
      <g>
        <rect x="${x}" y="${y}" width="${cellW}" height="${cellH}" rx="12" fill="#172139" fill-opacity="0.62" stroke="#D8AE50" stroke-opacity="0.45" stroke-width="2"/>
        <svg x="${x + 95}" y="${y + 12}" width="245" height="225" viewBox="${vbX} ${vbY} ${vbW} ${vbH}">
          ${inner}
        </svg>
        <text x="${x + cellW / 2}" y="${y + cellH - 18}" text-anchor="middle" fill="#F1E5CB" font-family="Georgia, serif" font-size="18" letter-spacing="1.5">${expr.replace("_", " ").toUpperCase()}</text>
      </g>
    `;
  }).join("\n");

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${sheetW} ${sheetH}" width="${sheetW}" height="${sheetH}">
  <rect width="${sheetW}" height="${sheetH}" fill="#20212A"/>
  <rect x="24" y="22" width="${sheetW - 48}" height="${sheetH - 44}" rx="16" fill="none" stroke="#D8AE50" stroke-width="2.5" stroke-opacity="0.6"/>
  <text x="85" y="72" fill="#D8AE50" font-family="Georgia, serif" font-size="32" font-weight="bold" letter-spacing="2.5">${spec.assetCode} — ${spec.name.toUpperCase()} — 11 EXPRESSION SHEET</text>
  <text x="85" y="106" fill="#F1E5CB" font-family="sans-serif" font-size="17" opacity="0.85">Eye colour: ${spec.eyeColorName}  |  Skin: ${spec.skinToneName}</text>
  ${cards}
</svg>`;
}
