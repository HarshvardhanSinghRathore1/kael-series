# KAEL — Character Design Bible (Phase 0)

## 1. Series Proportions & Anatomical Rules
- **Art Style**: Korean manhwa-inspired 2D character illustrations with variable-width tapered plum-charcoal ink (`#1E1626`), sculpted jawlines, layered anime irises, and warm/cool cel-shadowed drapery.
- **Scale & Height Relationships**:
  - **King Aurelius** (`1.88 m`, `7.2 HH`) — Broad heroic stature
  - **Commander Vaelen** (`1.86 m`, `7.2 HH`) — Lean angular aristocratic stature
  - **Enemy Raider** (`1.84 m`, `7.0 HH`) — Heavy armoured silhouette
  - **Royal Guard** (`1.83 m`, `7.0 HH`) — Disciplined armoured silhouette
  - **Royal Messenger** (`1.75 m`, `6.8 HH`) — Agile courier build
  - **Queen Seraphina** (`1.72 m`, `6.9 HH`) — Slender regal stature
  - **Kingdom Citizen** (`1.70 m`, `6.6 HH`) — Grounded everyday silhouette
  - **Elena (Royal Maid)** (`1.65 m`, `6.7 HH`) — Agile slender servant build
  - **Prince Kael (Newborn)** (`0.54 m`, `3.4 HH`) — Infant swaddle rig
  - **Maid's Newborn Son** (`0.52 m`, `3.3 HH`) — Infant swaddle rig

## 2. Modular Layer Stack & Rigging (`19+` Reusable Layers)
`cape`, `back_hair`, `upper_arm_l`, `forearm_l`, `hand_l`, `upper_leg_l`, `lower_leg_l`, `foot_l`, `upper_leg_r`, `lower_leg_r`, `foot_r`, `torso`, `clothing`, `neck`, `head`, `eyes`, `pupils`, `eyelids`, `eyebrows`, `mouth`, `front_hair`, `upper_arm_r`, `forearm_r`, `hand_r`, `accessories`.

- **Views**: Every character supports `front`, `three_quarter`, `side`, and `rear` authored SVG/PNG artwork, switched dynamically relative to camera azimuth (`selectViewForCamera`).
- **Expressions (`11`)**: `neutral`, `happiness`, `sadness`, `fear`, `shock`, `anger`, `determination`, `grief`, `exhaustion`, `suspicion`, `sinister_smile`.

## 3. Character Roster

| ID | Code | Name | Skin | Eyes | Hair | Signature Palette |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `kael_baby` | `KAEL-CH-001` | Prince Kael (Newborn) | Newborn Peach `#FAE3D3` | Solar Amber-Gold `#D8AE50` (glows gold-violet) | Midnight-Violet Wisps `#241B36` | Warm Ivory `#F1E5CB`, Crimson `#922D39`, Gold `#D8AE50` |
| `king` | `KAEL-CH-002` | King Aurelius | Sun-Kissed `#DFB08C` | Blazing Sun-Gold `#E0A832` | Swept Lion Gold `#D4A64A` | Royal Crimson `#922D39`, Warm Ivory `#F1E5CB`, Gold `#D8AE50` |
| `queen` | `KAEL-CH-003` | Queen Seraphina | Royal Porcelain `#F7DEC9` | Honey-Amber Gold `#D89B38` | Floor-length Silver-Ivory `#EFE5D4` | Warm Ivory `#F1E5CB`, Royal Crimson `#922D39`, Gold `#D8AE50` |
| `royal_commander` | `KAEL-CH-004` | Commander Vaelen | Pale Ivory `#EED0B7` | Cold Steel-Violet `#6C5B9E` | Slicked Midnight + Silver Lock `#1B1E2E` | Midnight Blue `#172139`, Deep Burgundy `#481B29`, Gold `#D8AE50` |
| `royal_maid` | `KAEL-CH-005` | Elena (Royal Maid) | Warm Ivory `#EED0B7` | Warm Chestnut `#87583A` | Braided Chestnut Chignon `#5E3A2F` | Deep Burgundy `#481B29`, Warm Ivory `#F1E5CB`, Charcoal `#20212A` |
| `maid_baby` | `KAEL-CH-006` | Maid's Newborn Son | Warm Peach `#F7DEC9` | Soft Brown `#6E4730` | Soft Chestnut Curls `#6A4335` | Homespun Cream `#D9CCB6`, Muted Burgundy `#6D3B47` |
| `royal_messenger` | `KAEL-CH-007` | Royal Messenger | Sun-Kissed `#DFB08C` | Slate Blue `#4D6D9A` | Windswept Sandy Brown `#7E5E42` | Midnight Blue `#172139`, Ivory `#F1E5CB`, Crimson `#922D39` |
| `royal_guard` | `KAEL-CH-008` | Royal Guard | Warm Ivory `#EED0B7` | Amber-Brown `#7A5234` | Cropped Brown under Sallet Helm | Polished Steel `#9BA3B5`, Crimson `#922D39`, Gold `#D8AE50` |
| `enemy_soldier` | `KAEL-CH-009` | Rival Raider | Weathered Bronze `#BA8765` | Fierce Crimson `#B8353F` | Concealed under Horned Iron Helm | Charcoal `#20212A`, Shadow Violet `#30234D`, Crimson `#631F28` |
| `kingdom_citizen` | `KAEL-CH-010` | Kingdom Citizen | Warm Ivory `#EED0B7` | Olive-Brown `#6E5A38` | Wavy Auburn `#6E4735` | Warm Ivory `#F1E5CB`, Deep Burgundy `#481B29`, Gold `#D8AE50` |
