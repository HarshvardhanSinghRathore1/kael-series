# KAEL — Phase 0.6 Character Art, Animation & Cinematic Upgrade Report

**Branch:** `phase-0.6-cinematic-upgrade` (branched off `phase-0.5-upgrade`)  
**Episode 1 Status:** NOT STARTED (stopped strictly at Phase 0.6 completion and review deliverables).

## 1. Summary of Root-Cause Upgrades
Phase 0.6 targeted the exact artistic, kinematic, and compositing defects identified during Phase 0.5 review:

1. **Character Proportions, Manhwa Styling & 6-Direction Views**
   - Widened anatomical shoulder/torso/sleeve silhouettes (`computeArmFK`, `buildAdultBodyLayers` in `src/characters/svgBody.ts`), removing stiff narrow tubes (`isBroad: 94`, `isGown: 72`, sleeves `15..19.5`).
   - Added directional `three_quarter_left`, `three_quarter_right`, `side_left`, and `side_right` `ViewAngle`s (`src/characters/types.ts`, `src/characters/characterRig3D.ts`) selected via camera-relative `selectViewForCamera()` without mirror flipping asymmetrical details (Queen's asymmetrical royal dress folds, Commander's diagonal sword baldric, Messenger's shoulder satchel).
   - Added vertical perspective head pitch (`lookPitchDeg` in `src/characters/svgFace.ts`) alongside 3-zone radial irides, feathered eyelashes, sculpted lips, layered S-curve hair locks, Queen crown/bodice filigree embroidery, Maid laced bodice, Commander pauldrons/cape trim, and properly scaled newborn proportions for `kael_baby`.
   - Upgraded `resolveFacialState()` across 16 expressions (including `gentle_smile`, `desperation`, `weakness`, `breakdown`, `relief`) plus progressive multi-beat acting curves (`evaluateMaidEmotionalTimeline(t)`).

2. **Direction-Aware Walking & Planted Feet**
   - Replaced symmetric opposing leg rotations (`~23°` scissor spread when walking toward the camera) in `src/animation/actionLibrary.ts` and `src/characters/svgBody.ts` with a 4-phase foreshortened gait (`Contact -> Down -> Passing -> Up`), depth-aware near/far leg draw ordering, knee/ankle articulation, hip weight sway (`hipSwayX`), shoulder counter-rotation (`shoulderTwist`), and optional 3D `walkDebug` visualizers (`src/characters/characterRig3D.ts`).

3. **Pose-Dependent Baby Holding & Two-Character Handover**
   - Replaced chest-height baby attachment with exact 2D FK sockets (`computeArmFK()` -> `getCradleAttachment()` returning `wristLSocket`, `wristRSocket`, `forearmSocket`, `headSupportSocket`, and `bodySupportSocket`).
   - Extended `KaelSceneCanvas.tsx` with dual-actor attachment blending (`attachBlendToActorIndex`, `attachBlendAlpha`) and verified Queen-to-Maid baby transfer across `Phase06-Test04-CharacterHandover`.

4. **Supernatural Awakening VFX & Environmental Polish**
   - Replaced blurry radial glow circles (`src/effects/vfxSystem.ts`) with crisp dark-indigo/violet crescent shadow tendrils orbiting behind Baby Kael and geometric 4-point `"mote"` particles, preserving facial legibility in `Phase06-Test07-SupernaturalAwakening`.
   - Added rim-selective glow accumulator `rimGlowAcc` and dark-environment eye readability preservation in `src/shaders/kaelCharacterShader.ts`.
   - Enhanced Blender-exported modular 3D worlds (`blender/generate_nursery_and_props.py`, `blender/generate_all_worlds_and_props.py`) by adding nursery cornice trim, royal chest, amphora foreground depth, crenellated battlements, street lamps, market barrels, cathedral wings, sky birds, and replacing abstract citizen cylinders with articulated `royal_guard`, `royal_messenger`, and `kingdom_citizen` card actors in `Phase06-Test05-SunKingdom`.
   - Expanded `src/camera/cameraGrammar.ts` with all 14 reusable `CameraPresetId` helpers (`buildCameraPreset`), headroom/wall-clipping clamping (`clampCameraSafe`), and optional `handheldAmp`.

## 2. Artwork Toolchain Transparency
- Checked local environment: `NVIDIA GeForce RTX 3050 6GB Laptop GPU` (`6144 MiB` total, `5241 MiB` free), Python 3.13 (`torch 2.14.0+cpu`, `cuda: False`, `diffusers: False`), and no local `Krita AI Diffusion`, `ComfyUI`, or `Material Maker` installation.
- All Phase 0.6 character artwork improvements are 100% locally authored vector Bezier SVG layers rasterized to `896x1493` Canvas2D/WebGL textures (`src/characters/`) paired with Blender 4.5 LTS procedural/GLB worlds and props (`blender/`). No external paid APIs or unverified AI raster claims were used.

## 3. Verification & Visual QA Outcomes
- **TypeScript & Viewer Build:** `npm run typecheck` and `npm run viewer:build` (`vite v6.4.6`, `104` modules transformed) succeeded with 0 errors.
- **Asset Verification (`node tests/verify_assets.mjs`):** Passed all checks (10 characters x 4 canonical views x 11 baseline expressions = 440 SVGs, 18 actions, 8 lighting presets, 10 environment GLBs, 20 prop GLBs).
- **Mandatory Technical MP4 Suite (`scripts/render_phase06_tests.mjs` + `scripts/qa_phase06.py`):**
  - **8 / 8 H.264 MP4 videos** verified via `ffprobe.exe` at `720x1280`, `30 FPS`, vertical `9:16`, zero watermarks/captions/browser errors.
  - **40 / 40 extracted QA stills** (including `1080x1920` mid-action frames) passed luminance/contrast audit (`previews/phase-0.6/performance/phase06_qa_audit.json`) and were visually inspected.
  - **Iterative Fixes Caught by Visual Inspection:**
    - `Test04` (`_f120_1080p.png`): caught left-edge Queen framing clipping & inverted/dangling right-forearm handover extension -> corrected SVG rotation sign/angle curves in `svgBody.ts` + spacing/framing in `TechnicalTests.tsx` -> re-rendered and verified clean continuity.
    - `Test05` (`sun_kingdom_city`): removed low-poly cylinder citizen stubs and replaced street life with articulated character rigs + street props.
    - `Test08` (`_f225.png`): caught newborn Kael standing turnaround at `y = 0` clipping the carpet plane -> corrected turntable pedestal offset `[0, 0.32, 0]` in `TechnicalTests.tsx` -> re-rendered and verified cleanly.

## 4. Visual Comparison & Gallery Deliverables
- Before/After Characters: `previews/phase-0.6/comparisons/before_after_characters.png`
- Before/After Environments: `previews/phase-0.6/comparisons/before_after_environments.png`
- Before/After Animations & VFX: `previews/phase-0.6/comparisons/before_after_phase05_vs_06_animations.png`
- All 8 Tests Overview Sheet: `previews/phase-0.6/contact-sheets/all_8_tests_overview_sheet.png`
- 6-Preset Lighting Comparison: `previews/phase-0.6/lighting/lighting_6_presets_sheet.png`
- Individual Per-Test Contact Sheets: `previews/phase-0.6/contact-sheets/test01..test08_*_sheet.png`
- MP4 Renders: `previews/phase-0.6/animations/test01_queen_and_kael.mp4` through `test08_character_turnaround.mp4`
- Interactive Viewer Launch: `npm run viewer:dev` (or `npm run viewer:preview` after `npm run viewer:build`)

## 5. Related Documentation
- Character Art & Layer Spec: [`CHARACTER_ART_GUIDE.md`](CHARACTER_ART_GUIDE.md)
- Rigging, FK Sockets & Walking Spec: [`documentation/ANIMATION_GUIDE.md`](documentation/ANIMATION_GUIDE.md)
- Lighting, Colour & Shader Integration: [`documentation/LIGHTING_GUIDE.md`](documentation/LIGHTING_GUIDE.md)
- Benchmarks & WebGL Scene Budgets: [`PERFORMANCE_REPORT.md`](PERFORMANCE_REPORT.md)
- Open Known Issues: [`REMAINING_ISSUES.md`](REMAINING_ISSUES.md)
