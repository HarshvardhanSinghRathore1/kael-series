# KAEL — Art Direction Bible (Phase 0)

## 1. Visual Identity & Genre
**KAEL** is a 20-episode dark-fantasy animated vertical series (`9:16`, `1080x1920` final / `720x1280` preview, `30 fps`) combining:
- **Korean manhwa-inspired 2D character art**: sculpted jawlines, expressive almond/sharp anime eyes with layered irises, fine tapered plum-charcoal ink lines (`#1E1626`), flowing multi-layered hair, regal drapery and armour plates, zero stick-figure or chibi-blob shortcuts.
- **Stylized 3D medieval environments**: genuine architectural volume (foreground, mid-ground, distant silhouettes), procedural painterly stone/plaster/wood/gold textures with baked seam contrast, sharp world ink creases & silhouettes (`#0D0B12`), and atmospheric perspective.
- **Rick's Clips Staging & Camera Grammar**: readable silhouettes at every shot scale, deliberate ease-in/ease-out camera glides (`18–40` frames), slow creeping push-ins on holds (never dead static frames), controlled shallow depth of field (`cInf 10–16 px` on close-ups, `0 px` on wides), and strong warm/cool separation.

## 2. Anti-Goals (Strict Visual Quality Rules)
Every asset and render is rejected during QA if it exhibits:
1. Stick figures, emoji faces, or generic geometric placeholders.
2. Unfinished primitive boxes or flat single-colour environment surfaces.
3. Excessively childish/chibi adult proportions (adults follow **6.5–7.2 head-heights** manhwa heroic proportions; newborns follow realistic **~3.3–3.5 head-heights** infant proportions).
4. Plastic-looking PBR materials (specular highlights reserved strictly for brushed/burnished gold, steel armour, glass bottles, and wet eyes/tears).
5. Static characters sliding across floors without grounded contact shadows and articulated stride/weight.
6. Crushed black shadows (`p2` luma must preserve shadow hue/detail, never dead `#000000` voids) or blown-out bloom (`threshold >= 1.0`).
7. White/black alpha halos around 2D character layers (`premultipliedAlpha` / clean SVG rasterization + crisp `alphaTest` / smooth edge shader).

## 3. 2.5D Integration Principles
- Characters are built from **19 modular anatomical & costume layers** (`head`, `frontHair`, `backHair`, `eyebrows`, `eyes`, `pupils`, `eyelids`, `mouth`, `neck`, `torso`, `upperArmL/R`, `forearmL/R`, `handL/R`, `upperLegL/R`, `lowerLegL/R`, `footL/R`, `clothing`, `accessories`, `cape`), driven by a hierarchical skeletal rig with explicit joint pivots and draw order.
- To prevent flat-card edge exposure when the camera orbits or turns, characters provide **authored multi-angle views** (`front`, `three_quarter`, `side`, `rear`) switched seamlessly by relative camera azimuth (`viewAngleSwitch`).
- Characters receive **scene-coherent dynamic shading** via a custom GLSL shader (`kaelCharacterShader`): directional key light side-ramp, ambient/hemisphere tint, shadow-map visibility floor (preserving facial readability even in dark scenes), warm/gold/supernatural rim lighting on silhouette edges, and grounded contact shadows.

## 4. Sun Kingdom Visual Motif
- Primary emblem: **Twelve-ray Golden Sun** (`assets/references/sun_emblem.svg`), alternating six sovereign lance rays and six curved flame rays around a crimson-burgundy solar ring and diamond star core.
- Applied uniformly across: palace arches, floor mosaics, royal cradle headboard, King's throne backplate, royal banners, wax/gold seals, carriages, and royal guard breastplates/cloaks.
