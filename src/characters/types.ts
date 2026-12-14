/**
 * Core type definitions for KAEL 2.5D Character Asset System.
 */

export type CharacterId =
  | "kael_baby"
  | "king"
  | "queen"
  | "royal_commander"
  | "royal_maid"
  | "maid_baby"
  | "royal_messenger"
  | "royal_guard"
  | "enemy_soldier"
  | "kingdom_citizen";

export type ViewAngle =
  | "front"
  | "three_quarter"
  | "three_quarter_left"
  | "three_quarter_right"
  | "side"
  | "side_left"
  | "side_right"
  | "rear";

export type ExpressionId =
  | "neutral"
  | "happiness"
  | "gentle_smile"
  | "sadness"
  | "fear"
  | "shock"
  | "anger"
  | "determination"
  | "grief"
  | "exhaustion"
  | "suspicion"
  | "sinister_smile"
  | "desperation"
  | "weakness"
  | "breakdown"
  | "relief";

export const ALL_EXPRESSIONS: ExpressionId[] = [
  "neutral",
  "happiness",
  "sadness",
  "fear",
  "shock",
  "anger",
  "determination",
  "grief",
  "exhaustion",
  "suspicion",
  "sinister_smile",
];

export const ALL_EXTENDED_EXPRESSIONS: ExpressionId[] = [
  ...ALL_EXPRESSIONS,
  "gentle_smile",
  "desperation",
  "weakness",
  "breakdown",
  "relief",
];

export const ALL_VIEWS: ViewAngle[] = ["front", "three_quarter", "side", "rear"];
export const ALL_RIG_VIEWS: ViewAngle[] = [
  "front",
  "three_quarter_left",
  "three_quarter_right",
  "side_left",
  "side_right",
  "rear",
];

export type CharacterLayerId =
  | "cape"
  | "back_hair"
  | "upper_leg_l"
  | "lower_leg_l"
  | "foot_l"
  | "upper_leg_r"
  | "lower_leg_r"
  | "foot_r"
  | "upper_arm_l"
  | "forearm_l"
  | "hand_l"
  | "torso"
  | "clothing"
  | "neck"
  | "head"
  | "eyes"
  | "pupils"
  | "eyelids"
  | "eyebrows"
  | "mouth"
  | "front_hair"
  | "upper_arm_r"
  | "forearm_r"
  | "hand_r"
  | "accessories";

export const LAYER_DRAW_ORDER: CharacterLayerId[] = [
  "cape",
  "back_hair",
  "upper_arm_l",
  "forearm_l",
  "hand_l",
  "upper_leg_l",
  "lower_leg_l",
  "foot_l",
  "upper_leg_r",
  "lower_leg_r",
  "foot_r",
  "torso",
  "clothing",
  "neck",
  "head",
  "eyes",
  "pupils",
  "eyelids",
  "eyebrows",
  "mouth",
  "front_hair",
  "upper_arm_r",
  "forearm_r",
  "hand_r",
  "accessories",
];

export interface JointPivot {
  id: string;
  parent: string | null;
  /** Offset from parent pivot in character design space (0..600 x, 0..1000 y) */
  offset: [number, number];
  /** Z-layer draw priority */
  zIndex: number;
  /** Min/max anatomical rotation limits in degrees */
  limitsDeg: [number, number];
}

export interface CharacterPaletteSpec {
  skinBase: string;
  skinShadow: string;
  hairBase: string;
  hairHighlight: string;
  hairShadow: string;
  eyeIris: string;
  eyeAccent: string;
  primaryCloth: string;
  primaryClothShadow: string;
  secondaryCloth: string;
  accentTrim: string;
  metalPrimary: string;
  metalHighlight: string;
  inkColor: string;
}

export interface CharacterDesignSpec {
  id: CharacterId;
  assetCode: string;
  name: string;
  role: string;
  isMajor: boolean;
  isInfant: boolean;
  /** Physical world height in metres */
  heightMeters: number;
  /** Manhwa proportion ratio (e.g. 7.0 head-heights for adults, 3.4 for newborns) */
  headHeights: number;
  /** Relative body scale vs standard adult (1.0) */
  buildType: "newborn" | "slender_regal" | "slender_agile" | "heroic_broad" | "armored_heavy" | "average_citizen";
  facialStructure: string;
  eyeShape: string;
  eyeColorName: string;
  hairstyle: string;
  skinToneName: string;
  clothingDesign: string;
  materialReferences: string[];
  accessories: string[];
  personality: string[];
  palette: CharacterPaletteSpec;
  hasSunEmblem: boolean;
  supernaturalTraits?: string;
}
