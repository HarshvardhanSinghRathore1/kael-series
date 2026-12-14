# KAEL — Phase 0.6 Character Art & Layered Design Guide

## 1. Visual Target & Proportions
- **Style**: Korean dark-fantasy manhwa illustration paired with clean tapered ink outlines, 3-step cel shading (`Highlight -> Midtone -> Shadow`), and painterly 3D stage lighting.
- **Proportion System** (`600x1000` adult canvas; `400x500` newborn canvas, exported at `896x1493` SVG texture rasterization):
  - **Queen Seraphina (`queen`, 1.72m / ~6.9 heads)**: Graceful shoulder width (`isGown: 72`), sculpted hourglass gown bodice in ivory & crimson (`#F1E5CB` / `#922D39`), gold royal filigree (`#D8AE50`), flowing crimson cloak with gold hem, long silver-white layered S-curve hair locks, royal crown, and subtle poisoned pallor on `exhaustion`/`weakness`.
  - **Maid Elena (`royal_maid`, 1.65m / ~6.7 heads)**: Warm grounded proportions, practical dark-brown tied hair with loose cheek tendrils, burgundy bodice with gold criss-cross lacing over ivory peasant chemise skirt, and compassionate high-contrast eyes + multi-stage tear meniscus/trails.
  - **Commander Vaelen (`royal_commander`, 1.86m / ~7.2 heads)**: Heroic broad shoulders (`isBroad: 94`, heavier arms/thighs `armW: 19.5`, `thighW: 26`), bevelled laminated shoulder pauldrons with gold rim, diagonal gilded sword baldric, sweeping midnight-blue cloak (`#151F36`), sharp angular jaw and brows.
  - **Baby Kael (`kael_baby`, 0.54m / ~3.4 heads)**: Soft newborn cranium, rounded cheeks, wispy dark hair curl, golden iris with awakened supernatural pupil glow (`eyeGlow`), wrapped in tailored ivory swaddle with crimson sash and 12-ray Sun Kingdom crest (`miniSunCrest`).

## 2. Layered Character Architecture (`src/characters/`)
All SVG character textures preserve distinct draw-ordered anatomical/garment layers (`svgBody.ts`, `svgFace.ts`, `svgManhwaBuilder.ts`):
- **Body layers**: `cape`, `upperLegL/R`, `lowerLegL/R`, `footL/R`, `upperArmL/R`, `forearmL/R`, `handL/R`, `torso`, `clothing`, `neck`, `accessories`.
- **Facial layers**: `backHair`, `head` (ear + jaw contour + nose bridge + cheek shading/tears), `eyes` (sclera, 3-zone radial iris, catchlights, feathered lashes, upper/lower eyelids), `eyebrows`, `mouth` (continuous jawDrop & mouthCurve Bézier lips), `frontHair` (layered S-curve strands + specular hair shine ribbon), plus crown/headband hardware.
- **Foreground Cradle Overlay (`overlayMesh` / `buildCradleHandsOverlayMarkup`)**: Separated foreground arm/cupped-hand card rendered on a slightly closer Z plane than the cradled infant swaddle so hands physically wrap in front of Baby Kael during holds and handovers.

## 3. Six-Direction View System & Pitch Perspective
- `ViewAngle` (`src/characters/types.ts`) supports `front`, `three_quarter`, `three_quarter_left`, `three_quarter_right`, `side`, `side_left`, `side_right`, `rear`.
- `normalizeViewMeta()` (`src/characters/svgFace.ts`) extracts base framing (`front | three_quarter | side | rear`) and facing direction (`dir: -1 | 1`) cleanly so `selectViewForCamera()` (`src/characters/characterRig3D.ts`) never mirrors character costumes horizontally across camera orbits.
- `lookPitchDeg` subtly offsets vertical facial landmarks (`eyes`, `nose`, `mouth`, `jawline`) for upward alertness or downward maternal gazes.

## 4. 16 Expressions & Progressive Emotional Rigging
- Core + Phase 0.6 `ExpressionId`s (`src/characters/types.ts`): `neutral`, `happiness`, `gentle_smile`, `sadness`, `fear`, `shock`, `anger`, `determination`, `grief`, `exhaustion`, `suspicion`, `sinister_smile`, `desperation`, `weakness`, `breakdown`, `relief`.
- `resolveFacialState()` blends defaults with continuous per-frame overrides (`FacialRigOverrides` in `src/characters/poseTypes.ts`): `browRaiseL/R`, `browTiltL/R`, `upperLidPos`, `lowerLidPos`, `pupilScale`, `mouthCurve`, `jawDrop`, `foreheadStress`, `cheekFlush`, `tearsIntensity`, and `blinkClosed`.
