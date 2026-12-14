# KAEL — Modular 3D Environment & Prop Bible (Phase 0)

## 1. World Scale & Coordinate Standard
- **Units**: `1 unit = 1.0 metre` (Y-up in glTF/Three.js; Blender Z-up converted cleanly via `export_yup=True`).
- **Character Ground Plane**: `y = 0.0 m`. Every prop and modular architectural piece sits cleanly on `y = 0.0` (no floating geometry).
- **Consistent Architectural Heights**:
  - Royal Palace Rooms: `5.0–8.2 m` ceiling height, `4.5 m` tall lancet windows.
  - Fortified City Walls: `7.5 m` parapet, `11.5–15.5 m` corner/gate towers.
  - Half-Timbered Town Houses: `4.2–5.3 m` walls + pitched slate roofs.

## 2. Environment Catalog (10 Modular Locations)

| ID | Code | Location | Category | Key Modular Assets | Supported Variants |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `sun_kingdom_city` | `KAEL-ENV-001` | Sun Kingdom City & Gates | A. Sun Kingdom | City walls, towers, arched castle gate + Sun keystone, houses, cobble bridge, market stalls, palace citadel, mountains, trees, banners | Day, Sunset, Night, Celebration, Under attack, Burning, Abandoned |
| `throne_room` | `KAEL-ENV-002` | Royal Throne Room | B. Royal Palace | Stepped dais, Sunburst Throne, colonnade pillars, tall lancet windows, crimson runner, banners | Day, Sunset, Night, Celebration, Under attack, Burning, Abandoned |
| `celebration_courtyard` | `KAEL-ENV-003` | Celebration Courtyard | B. Royal Palace | Stone fountain, 12-ray Sun mosaic plaza, festive banners, perimeter walls, trees | Day, Sunset, Night, Celebration, Under attack, Burning |
| `royal_nursery` | `KAEL-ENV-004` | Royal Nursery | B. Royal Palace | Sun floor mosaic, mullioned arched window, fluted columns, royal cradle, side table + poison vial + cup, chandelier, curtains, banners | Day, Sunset, Night, Celebration, Under attack, Burning |
| `royal_bedroom` | `KAEL-ENV-005` | Queen's Royal Bedroom | B. Royal Palace | Four-poster crimson canopy bed, bedside table + poison bottle + candle, carpet | Day, Sunset, Night, Under attack, Burning |
| `palace_corridor` | `KAEL-ENV-006` | Palace Stone Corridor | B. Royal Palace | Repeating vaulted pillars & beams, side lancets, crimson runner, wall torches | Day, Sunset, Night, Under attack, Burning, Abandoned |
| `palace_balcony_stair` | `KAEL-ENV-007` | Palace Balcony & Staircase | B. Royal Palace | Sweeping 10-step stone staircase, golden balustrade, overlook balcony, banners | Day, Sunset, Night, Celebration, Under attack, Burning |
| `secret_passage` | `KAEL-ENV-008` | Secret Escape Passage | B. Royal Palace | Subterranean masonry tunnel, timber support frames, wall lanterns | Night, Burning, Abandoned |
| `battlefield_forest` | `KAEL-ENV-009` | Border Forest & Battlefield | C. Exterior | Scorched earth terrain, spiked barricades, wrecked cart, pine & oak canopy | Day, Sunset, Night, Under attack, Burning, Abandoned |
| `escape_road_skyline` | `KAEL-ENV-010` | Escape Road & Kingdom Skyline | C. Exterior | Winding dirt escape road, rolling hills, roadside pines, distant Sun Kingdom skyline | Day, Sunset, Night, Burning, Abandoned |

## 3. Standalone Reusable Props (`assets/props/*.glb`)
`prop_royal_cradle`, `prop_royal_crown`, `prop_throne`, `prop_medicine_bottle`, `prop_ceramic_cup`, `prop_royal_blanket`, `prop_table_royal`, `prop_chair_royal`, `prop_curtain_drape`, `prop_chandelier`, `prop_candle_stand`, `prop_carpet_royal`, `prop_book_stack`, `prop_flower_vase`, `prop_sun_banner`, `prop_wooden_cart`, `prop_royal_carriage`, `prop_horse`, `prop_stone_fountain`, `prop_royal_statue`.
