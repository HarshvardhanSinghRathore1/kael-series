/**
 * Modular 3D Environment Registry & Scene Variant Controller for KAEL.
 */
import type { LightingPresetId } from "../lighting/presets";

export type EnvironmentId =
  | "royal_nursery"
  | "sun_kingdom_city"
  | "throne_room"
  | "celebration_courtyard"
  | "royal_bedroom"
  | "palace_corridor"
  | "palace_balcony_stair"
  | "secret_passage"
  | "battlefield_forest"
  | "escape_road_skyline";

export type SceneVariant =
  | "day"
  | "sunset"
  | "night"
  | "celebration"
  | "under_attack"
  | "burning"
  | "abandoned";

export interface EnvironmentSpec {
  id: EnvironmentId;
  assetCode: string;
  name: string;
  category: "A_SUN_KINGDOM" | "B_ROYAL_PALACE" | "C_EXTERIOR";
  glbUrl: string;
  defaultLighting: LightingPresetId;
  defaultCamPos: [number, number, number];
  defaultCamLook: [number, number, number];
  boundsMeters: [number, number, number];
  modularPieces: string[];
  supportedVariants: SceneVariant[];
  description: string;
}

export const VARIANT_TO_LIGHTING: Record<SceneVariant, LightingPresetId> = {
  day: "celebration_daylight",
  sunset: "dramatic_sunset",
  night: "cold_moonlight",
  celebration: "royal_golden_morning",
  under_attack: "dramatic_sunset",
  burning: "burning_kingdom",
  abandoned: "cold_moonlight",
};

export const ENVIRONMENT_SPECS: Record<EnvironmentId, EnvironmentSpec> = {
  royal_nursery: {
    id: "royal_nursery",
    assetCode: "KAEL-ENV-004",
    name: "Royal Nursery",
    category: "B_ROYAL_PALACE",
    glbUrl: "/assets/environments/royal_nursery.glb",
    defaultLighting: "soft_royal_interior",
    defaultCamPos: [0.0, 1.85, 4.4],
    defaultCamLook: [0.0, 1.15, -1.2],
    boundsMeters: [10, 5.5, 10],
    modularPieces: ["Marble Floor + 12-Ray Sun Mosaic", "Arched Mullioned Window", "Fluted Limestone Pillars", "Royal Cradle", "Side Table + Poison Vial + Cup", "Sun Banners", "Chandelier"],
    supportedVariants: ["day", "sunset", "night", "celebration", "under_attack", "burning"],
    description: "Warm ivory limestone royal chamber featuring central 12-ray Sun Kingdom floor mosaic, tall arched window, fluted columns, chandelier, and Prince Kael's gilded oak cradle.",
  },
  sun_kingdom_city: {
    id: "sun_kingdom_city",
    assetCode: "KAEL-ENV-001",
    name: "Sun Kingdom City & Gates",
    category: "A_SUN_KINGDOM",
    glbUrl: "/assets/environments/sun_kingdom_city.glb",
    defaultLighting: "royal_golden_morning",
    defaultCamPos: [0.0, 4.2, 18.0],
    defaultCamLook: [0.0, 3.0, -4.0],
    boundsMeters: [48, 22, 52],
    modularPieces: ["Fortified City Walls", "Watch Towers", "Arched Castle Gate", "Cobble Bridge", "Half-Timber Medieval Houses", "Market Stalls", "Palace Exterior Citadel", "Distant Mountains", "Stylized Trees", "Sun Banners"],
    supportedVariants: ["day", "sunset", "night", "celebration", "under_attack", "burning", "abandoned"],
    description: "Multi-depth Sun Kingdom cityscape from foreground stone bridge and market street through fortified castle gates up to the palace citadel and distant mountain silhouettes.",
  },
  throne_room: {
    id: "throne_room",
    assetCode: "KAEL-ENV-002",
    name: "Royal Throne Room",
    category: "B_ROYAL_PALACE",
    glbUrl: "/assets/environments/throne_room.glb",
    defaultLighting: "royal_golden_morning",
    defaultCamPos: [0.0, 2.2, 8.5],
    defaultCamLook: [0.0, 1.8, -5.0],
    boundsMeters: [14, 8, 20],
    modularPieces: ["Stepped Crimson Dais", "Sunburst Golden Throne", "Colonnade Pillars", "Tall Lancets", "Royal Carpet Runner", "Sun Banners"],
    supportedVariants: ["day", "sunset", "night", "celebration", "under_attack", "burning", "abandoned"],
    description: "Grand vaulted royal throne hall anchored by a stepped dais, 12-ray sunburst throne, colonnade of ivory pillars, and crimson ceremonial runner.",
  },
  celebration_courtyard: {
    id: "celebration_courtyard",
    assetCode: "KAEL-ENV-003",
    name: "Celebration Courtyard",
    category: "B_ROYAL_PALACE",
    glbUrl: "/assets/environments/celebration_courtyard.glb",
    defaultLighting: "celebration_daylight",
    defaultCamPos: [0.0, 4.4, 9.8],
    defaultCamLook: [0.0, 1.2, -1.5],
    boundsMeters: [22, 10, 22],
    modularPieces: ["Stone Fountain", "Sun Mosaic Plaza", "Festive Crimson Banners", "Arcaded Cloister Walls", "Flower Arrangements"],
    supportedVariants: ["day", "sunset", "night", "celebration", "under_attack", "burning"],
    description: "Open-air palace courtyard centered around a carved limestone fountain and Sun Kingdom banners for Prince Kael's birth festival.",
  },
  royal_bedroom: {
    id: "royal_bedroom",
    assetCode: "KAEL-ENV-005",
    name: "Queen's Royal Bedroom",
    category: "B_ROYAL_PALACE",
    glbUrl: "/assets/environments/royal_bedroom.glb",
    defaultLighting: "candlelit_bedroom",
    defaultCamPos: [-1.8, 1.8, 4.2],
    defaultCamLook: [0.2, 1.2, -1.2],
    boundsMeters: [10, 5, 10],
    modularPieces: ["Canopied Royal Bed", "Velvet Curtains", "Candle Stands", "Poison & Medicine Side Table", "Bookcase", "Carved Chest"],
    supportedVariants: ["day", "sunset", "night", "under_attack", "burning"],
    description: "Intimate royal bedchamber with crimson velvet canopy bed, flickering candelabras, and bedside medicine/poison table.",
  },
  palace_corridor: {
    id: "palace_corridor",
    assetCode: "KAEL-ENV-006",
    name: "Palace Stone Corridor",
    category: "B_ROYAL_PALACE",
    glbUrl: "/assets/environments/palace_corridor.glb",
    defaultLighting: "dramatic_sunset",
    defaultCamPos: [0.0, 1.65, 8.2],
    defaultCamLook: [0.0, 1.45, -6.0],
    boundsMeters: [5, 5, 22],
    modularPieces: ["Vaulted Ribbed Arches", "Tall Side Lancets", "Crimson Runner Carpet", "Wall Torch Sconces", "Royal Statues"],
    supportedVariants: ["day", "sunset", "night", "under_attack", "burning", "abandoned"],
    description: "Deep perspective palace gallery with repeating Gothic arches, rhythmic side-window light shafts, and crimson runner.",
  },
  palace_balcony_stair: {
    id: "palace_balcony_stair",
    assetCode: "KAEL-ENV-007",
    name: "Palace Balcony & Grand Staircase",
    category: "B_ROYAL_PALACE",
    glbUrl: "/assets/environments/palace_balcony_stair.glb",
    defaultLighting: "dramatic_sunset",
    defaultCamPos: [3.4, 4.2, 7.6],
    defaultCamLook: [0.0, 2.0, -1.5],
    boundsMeters: [14, 9, 14],
    modularPieces: ["Sweeping Stone Staircase", "Carved Balustrade", "Overlook Balcony", "Sun Banners"],
    supportedVariants: ["day", "sunset", "night", "celebration", "under_attack", "burning"],
    description: "Two-tier grand palace staircase and stone overlook balcony framing the city skyline beyond.",
  },
  secret_passage: {
    id: "secret_passage",
    assetCode: "KAEL-ENV-008",
    name: "Secret Escape Passage",
    category: "B_ROYAL_PALACE",
    glbUrl: "/assets/environments/secret_passage.glb",
    defaultLighting: "candlelit_bedroom",
    defaultCamPos: [0.0, 1.5, 5.5],
    defaultCamLook: [0.0, 1.3, -4.5],
    boundsMeters: [3.2, 3.4, 18],
    modularPieces: ["Rough-Hewn Tunnel Masonry", "Timber Pit Props", "Iron Gate", "Wall Lanterns"],
    supportedVariants: ["night", "burning", "abandoned"],
    description: "Narrow subterranean stone escape tunnel beneath the palace used by Elena to flee with Prince Kael.",
  },
  battlefield_forest: {
    id: "battlefield_forest",
    assetCode: "KAEL-ENV-009",
    name: "Border Forest & Battlefield",
    category: "C_EXTERIOR",
    glbUrl: "/assets/environments/battlefield_forest.glb",
    defaultLighting: "burning_kingdom",
    defaultCamPos: [0.0, 3.6, 11.5],
    defaultCamLook: [0.0, 1.4, -3.5],
    boundsMeters: [36, 14, 36],
    modularPieces: ["Scorched Earth Terrain", "Shattered Barricades", "Dense Pine & Oak Canopy", "Burned Wooden Carts", "Distant Ridges"],
    supportedVariants: ["day", "sunset", "night", "under_attack", "burning", "abandoned"],
    description: "Forest-edge battlefield combining charred siege barricades, broken supply carts, and stylized dark-fantasy trees.",
  },
  escape_road_skyline: {
    id: "escape_road_skyline",
    assetCode: "KAEL-ENV-010",
    name: "Countryside Escape Road & Skyline",
    category: "C_EXTERIOR",
    glbUrl: "/assets/environments/escape_road_skyline.glb",
    defaultLighting: "cold_moonlight",
    defaultCamPos: [0.0, 3.8, 12.0],
    defaultCamLook: [0.0, 1.5, -18.0],
    boundsMeters: [42, 18, 56],
    modularPieces: ["Winding Dirt Escape Road", "Rolling Countryside Hills", "Wooden Carts & Carriage", "Distant Burning Sun Kingdom Skyline"],
    supportedVariants: ["day", "sunset", "night", "burning", "abandoned"],
    description: "Winding countryside escape road looking back toward the distant fortified skyline of the Sun Kingdom.",
  },
};

export const ENVIRONMENT_IDS = Object.keys(ENVIRONMENT_SPECS) as EnvironmentId[];
