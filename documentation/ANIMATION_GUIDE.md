# KAEL — Reusable Animation & Rigging Guide (Phase 0)

## 1. Rig Hierarchy & Pivots
### Adult Rig (`600 x 1000` design space, foot anchor `y = 965`)
- `root` `(300, 965)` -> `pelvis` `(0, -405)` -> `torso` `(0, -100)` -> `neck` `(0, -210)` -> `head` `(0, -35)`
- Secondary attachments: `cape` on upper torso, `back_hair` & `front_hair` on head
- Arms: `upper_arm_l/r` `(±58, -182)` -> `forearm_l/r` `(0, 118)` -> `hand_l/r` `(0, 105)`
- Legs: `upper_leg_l/r` `(±32, 12)` -> `lower_leg_l/r` `(0, 175)` -> `foot_l/r` `(0, 178)`

### Newborn Infant Rig (`400 x 500` design space, swaddle base `y = 380`)
- `root` `(200, 380)` -> `torso` `(0, -70)` -> `neck` `(0, -95)` -> `head` `(0, -18)`
- Soft swaddle tuck prevents floating neck gaps; tiny chest-peeking hand articulates subtly for breathing/startle beats.
- **Cradle Socket Attachment**: Adult rigs in `cradleMode` compute `getCradleAnchorPosition(cameraPos)` at chest height (`0.64 * heightMeters`) so `kael_baby` or `maid_baby` attaches with zero arm clipping.

## 2. 18 Reusable Actions (`src/animation/actionLibrary.ts`)
1. `idle_breathing` — Subtle sinusoidal ribcage/shoulder lift (`2.2 rad/s`) + delayed hair/cape overlap
2. `blinking` — Natural 4-frame cadence (`1.2–2.7s` intervals)
3. `looking_around` — Coordinated pupil `lookX` + subtle head tilt
4. `head_turning` — Seamless transition across `front` / `three_quarter` / `side` authored views
5. `speaking` — Vowel mouth envelope + subtle head/forearm emphasis
6. `walking` — Grounded stride (`1.15 m/s`), hip bob, counter-swinging arms, trailing cape/hair
7. `running` — Forward torso lean (`11°`), higher knee lift, `2.6 m/s` stride, swept cape
8. `kneeling` — Compressed knee/hip articulation (`kneelFactor = 1`) with lowered root height
9. `sitting` — Seated hip/knee bend (`sitFactor = 1`)
10. `holding_baby` — Folded `cradleMode` arms + gentle downward maternal gaze (`headTiltDeg = 9°`)
11. `comforting_baby` — Rhythmic rocking sway (`2.4 rad/s`) with head & cape follow-through
12. `crying` — Tear streaks, sobbing vertical impulse, trembling micro-offsets
13. `trembling` — High-frequency fear tremor with defensive raised forearms
14. `falling` — Accelerating pitch tilt (`72°`) + flailing arms + quadratic drop
15. `reaching_out` — Forward torso lean + extended reaching arm (`-82°`)
16. `hair_movement` — Wind/momentum secondary overlap
17. `clothing_movement` — Subtle cloth/hem shift
18. `cape_movement` — Broad trailing cape wave (`capeSwayDeg`)
