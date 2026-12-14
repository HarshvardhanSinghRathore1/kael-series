# KAEL — Lighting, Colour & Shadow Integration Guide (Phase 0.6)

## 1. Colour Pipeline & Linear Workflow
- `initColorManagement(gl)` (`src/lighting/palette.ts`) enforces Three.js linear working space with **exactly one** sRGB output conversion after `GradeEffect` (`ToneMappingMode.NEUTRAL`), avoiding double gamma crushing.
- Core Sun Kingdom identity: Royal Gold `#D8AE50`, Warm Ivory `#F1E5CB`, Royal Crimson `#922D39`, Deep Burgundy `#481B29`, Midnight Blue `#172139`, Charcoal `#20212A`, reserving Shadow Violet `#30234D` for supernatural beats rather than scene-wide magenta contamination.

## 2. Eight Core Lighting Presets (`src/lighting/presets.ts`)
| Preset ID | Mood & Story Use | Key Warmth | Shadow Chromaticity | Rim Accent |
| :--- | :--- | :--- | :--- | :--- |
| `royal_golden_morning` | Sun Kingdom establishing majesty | Honey gold `#FFD796` | Cool lavender-violet `#30234D` | Sun-gold edge `#FFE29A` |
| `celebration_daylight` | Royal birth festival & courtyard | Crisp ivory sun `#FFF2DC` | Clear slate-violet | Soft warm ivory |
| `soft_royal_interior` | Throne room, corridors, nursery day | Diffused window ivory `#FFE8C4` | Deep velvet violet `#444269` | Window gold `#FFDCA8` |
| `dramatic_sunset` | Ominous arrival / betrayal tension | Backlit amber `#FF9B54` | Deep blue-violet | Strong orange-gold rim |
| `candlelit_bedroom` | Queen's chambers / secret poison | Intimate amber `#FFB15E` | Deep burgundy-plum `#481B29` | Warm candle halo |
| `cold_moonlight` | Maid's escape / night guards | Pale silver-blue `#A9C8FF` | Midnight blue `#172139` | Cold lunar rim |
| `burning_kingdom` | Palace siege & fire | Fiery orange-crimson `#FF6A2E` | Charcoal-plum smoke | Intense ember rim |
| `dark_supernatural` | Baby Kael's living shadows | Ethereal amethyst `#9A7CFF` | Void indigo `#14102C` | Sovereign gold-amber rim |

## 3. Character Shader & Shadow Integration (`src/shaders/kaelCharacterShader.ts`)
1. **Dynamic Key/Fill/Rim Response**: `KAEL_CHAR_GLOBAL_UNIFORMS` feeds live key light direction, fill color, and rim edge intensity directly into each character card material so 2D characters react cohesively inside 3D rooms.
2. **Dark-Scene Eye & Skin Readability**: Skin readability floors (`charShadeFloor`) preserve warm natural skin tones under moonlight/candlelight while eye whites & golden irides retain high-contrast legibility even inside `dark_supernatural` shadows.
3. **Rim-Selective Supernatural Glow (`rimGlowAcc`)**: Isolates supernatural amethyst/gold bloom strictly to silhouette rims and awakened pupils without washing out facial line art.
4. **Directional Silhouette & Contact Shadows (`KaelLightingRig` + `characterRig3D.ts`)**: Alpha-tested character cards cast crisp directional key-aligned shadow silhouettes onto stone/carpet floors (`2048x2048` shadow map) anchored by grounded multiply contact shadows so feet stay planted with zero floating artifacts.
