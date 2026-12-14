# KAEL — Reusable Animation, Rigging & Camera Guide (Phase 0.6)

## 1. Rig Hierarchy, FK Sockets & Pivots
### Adult Rig (`600 x 1000` design space, foot anchor `y = 965`)
- `root` `(300, 965)` -> `pelvis` `(0, -405)` -> `torso` `(0, -100)` -> `neck` `(0, -210)` -> `head` `(0, -35)`
- Arms: `shoulderL/R` -> `upperArmL/R` (`126px`) -> `forearmL/R` (`112px`) -> `handL/R` (`drawAnimeHand`)
- **Shared 2D FK Solver (`computeArmFK` in `src/characters/svgBody.ts`)**: Exports exact `[sx, sy]`, `[ex, ey]`, `[wx, wy]` coordinates into `KaelCharacterRig3D.getCradleAttachment()` (`src/characters/characterRig3D.ts`) to expose live 3D sockets:
  - `wristLSocket`, `wristRSocket`, `forearmSocket`, `headSupportSocket`, and `bodySupportSocket`.
- **Dual-Actor Handover (`KaelSceneCanvas.tsx`)**: Supports `attachBlendToActorIndex` + `attachBlendAlpha` (`0..1`) alongside `cradleExtend` and `reachExtend` so a recipient caregiver can smoothly take over cradle sockets without baby floating or limb detachment.

### Newborn Infant Rig (`400 x 500` design space, swaddle base `y = 380`)
- Compact rounded head (`~3.4` head-heights), layered swaddle folds, miniature Sun emblem, and articulated peeking hand.

## 2. Direction-Aware Walking (`walking` & `running`)
- `WalkHeading` (`"toward" | "away" | "side" | "three_quarter_toward" | "three_quarter_away"`) drives `evaluateAction()` (`src/animation/actionLibrary.ts`) and `buildAdultBodyLayers()` (`src/characters/svgBody.ts`).
- **4-Phase Foreshortened Gait**: Evaluates `Contact -> Down -> Passing -> Up` (`walkPhase`), shifting near vs far leg depth draw order, perspective thigh/shin shortening, knee/ankle articulation, hip lateral sway (`hipSwayX`), and shoulder counter-twist (`shoulderTwist`) — eliminating 2D lateral scissor-leg spread during walks toward camera.
- Set `walkDebug: true` on any `SceneActorConfig` to toggle live 3D stride/foot-contact gizmos.

## 3. Progressive Emotional Acting (`src/animation/actionLibrary.ts`)
- `evaluateMaidEmotionalTimeline(t)` provides a deterministic 0–6s beat curve (`neutral/relief -> subtle suspicion -> shock -> defensive chest clutch fear -> tear-streaked breakdown/grief`), driving `FacialRigOverrides` (`src/characters/poseTypes.ts`) smoothly instead of abrupt expression swaps.
- **18 Action IDs**: `idle_breathing`, `blinking`, `looking_around`, `head_turning`, `speaking`, `walking`, `running`, `kneeling`, `sitting`, `holding_baby`, `comforting_baby`, `crying`, `trembling`, `falling`, `reaching_out`, `hair_movement`, `clothing_movement`, `cape_movement`.

## 4. 14 Reusable Cinematic Camera Presets (`src/camera/cameraGrammar.ts`)
- `buildCameraPreset(presetId: CameraPresetId, targetPos, opts)` builds framed vertical `9:16` shots for:
  - `establishing_aerial`, `wide_environmental`, `medium_character`, `emotional_closeup`, `extreme_eye_closeup`, `over_the_shoulder`, `low_angle_intimidating`, `high_angle_vulnerable`, `slow_dolly_in`, `tracking_shot`, `controlled_handheld`, `reveal_shot`, `parallax_movement`, `rack_focus`.
- Every evaluated camera position runs through `clampCameraSafe()` to prevent subterranean clipping and wall intersections, with deterministic `handheldAmp` micro-drift when needed.
