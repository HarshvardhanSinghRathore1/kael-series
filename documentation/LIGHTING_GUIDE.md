# KAEL — Lighting & Atmosphere Guide

## 1. Eight Core Lighting Presets
Every preset in `src/lighting/presets.ts` configures:
- **Directional Key Light** (`sunColor`, `sunIntensity`, azimuth `az`, elevation `el`)
- **Soft Fill & Hemisphere Ambient** (`fillColor`, `hemiSky`, `hemiGround`)
- **Rim Light** (`rimLightColor`, `charRimCol`, `charRimStrength`)
- **World Two-Tone Shading** (`litCol`, `shadeCol`, `shadeLift`, `bounce`, `worldSat`)
- **Character Shading Floor & Tint** (`charTint`, `charShadowTint`, `charShadeFloor`)
- **Atmospheric Fog & Sky Gradient** (`skyStops`, `fogColor`, `fogNear`, `fogFar`)
- **Controlled Bloom & Grade Curve** (`bloomThreshold >= 0.9`, `grade`)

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

## 2. Character Integration Guarantees
1. **Readability Floor (`charShadeFloor` 0.68–0.82)**: Characters cast and receive shadows, but never sink into unreadable black blobs; skin tones and eyes remain legible in night and siege scenes.
2. **Chromatic Shadows**: Shadowed zones shift toward `charShadowTint` (violet/midnight/burgundy) rather than muddying to neutral grey.
3. **No Halo / No Pasted-On Look**: Alpha cutouts discard clean edges without premultiplication halos, and character luminance locks dynamically to the active light rig.
4. **Contact Shadows**: Grounded soft multiply ellipses sit directly beneath feet (`y + 0.015 m`), aligned with key light direction so characters never float.
