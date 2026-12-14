# KAEL — Colour Management & Palette Guide

## 1. Colour Space Architecture (No Double Gamma)
- **Working space**: Linear sRGB (`THREE.ColorManagement.enabled = true`).
- **Input textures**:
  - Colour / Albedo textures (character SVG/PNGs, painted stone, wood, fabric, mosaic): `THREE.SRGBColorSpace` (decoded from sRGB to linear automatically on GPU texture fetch).
  - Normal maps, roughness maps, shading masks, data LUTs: `THREE.NoColorSpace` (raw linear values).
- **Lighting & Shaders**: All directional, hemisphere, point, rim, fog, and custom GLSL calculations run strictly in **linear space**.
- **Post-Processing Order**:
  1. `InkPass` (world geometry silhouettes & creases on layer `0`, excluding `NOINK` layer `3`).
  2. `LensBlur` (pre + main thin-lens bokeh depth of field in linear HDR).
  3. `BloomEffect` (`luminanceThreshold: 1.0`, `ADD` blend — only true HDR emissives like fire, candles, golden sun magic, and Kael's glowing eyes bloom).
  4. `ToneMappingEffect` (`ToneMappingMode.NEUTRAL` — single tone-mapping step; `renderer.toneMapping = THREE.NoToneMapping`).
  5. `GradeEffect` (display-referred 7-knot monotone cubic Hermite curve, 3-band saturation, 3-zone split-tone tint, vignette; encodes linear -> sRGB -> grades -> decodes back to linear for composer output).
  6. Final output encoding: `renderer.outputColorSpace = THREE.SRGBColorSpace`.

## 2. Sun Kingdom Primary Palette
| Token | Hex | Linear Intent | Usage |
| :--- | :--- | :--- | :--- |
| Royal Gold | `#D8AE50` | Warm metallic gold | Crowns, sun emblem, palace trim, royal embroidery |
| Warm Ivory | `#F1E5CB` | Sunlit limestone / silk | Palace walls, royal robes, nursery linen, light accents |
| Royal Crimson | `#922D39` | Rich sacred velvet | King/Queen capes, throne upholstery, royal banners |
| Deep Burgundy | `#481B29` | Shadowed velvet / seal | Deep folds, royal insignia borders, dark wood stain |
| Midnight Blue | `#172139` | Night / betrayal tone | Night skies, Commander's shadow cloak, cold moonlight |
| Shadow Violet | `#30234D` | Chromatic shadow core | Non-black architectural shadows, supernatural aura base |
| Charcoal | `#20212A` | Armour & slate | Iron trim, slate roofs, heavy structural accents |
| Character Ink | `#1E1626` | Plum-charcoal linework | Tapered character outlines (warms slightly under firelight) |
| World Ink | `#0D0B12` | Deep obsidian-violet | 3D edge & crease outlines |

## 3. Skin & Material Separation Rules
- **Characters never use unlit pure emissive** (which looks pasted-on) and never inherit full muddy architectural shadows (which makes faces unreadable).
- Shadows preserve hue and chromaticity: cool violet/midnight shifts in daylight/moonlight shadows (`#30234D` / `#172139`), warm burgundy-plum shifts in candlelit/burning scenes (`#481B29`).
- Gold (`#D8AE50`) preserves specular highlight ramps (`#FFF2CC` -> `#D8AE50` -> `#8C6520`) so royal filigree reads clearly in both daylight and candlelight.
