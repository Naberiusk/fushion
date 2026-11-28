export type CategoryId =
  | 'hat'
  | 'glasses'
  | 'earrings'
  | 'scarf'
  | 'necklace'
  | 'outer'
  | 'mid'
  | 'inner'
  | 'one_piece'
  | 'belt'
  | 'pants'
  | 'socks'
  | 'shoes'
  | 'bag'
  | 'watch'
  | 'bracelet'
  | 'ring';

export type PatternType =
  | 'solid'
  | 'stripe'
  | 'plaid'
  | 'ribbed'
  | 'denim'
  | 'heather'
  | 'graphic'
  | 'floral';

export type ColorTone =
  | 'Neutral'
  | 'Earth Tone'
  | 'Pastel'
  | 'Vivid'
  | 'Monochrome'
  | 'Dark / Moody';

export type FabricType =
  | 'Cotton'
  | 'Denim'
  | 'Linen'
  | 'Leather'
  | 'Knit / Wool'
  | 'Nylon / Technical'
  | 'Polyester'
  | 'Suede';

export type StylingState =
  | 'Untucked'
  | 'Tucked-in'
  | 'Half-tuck'
  | 'Open Front'
  | 'Buttoned Up'
  | 'Rolled Sleeves'
  | 'Cuffed Hem';

export type BottomRise = 'Low-rise' | 'Mid-rise' | 'High-waist';

export type CategoryZone = 'head' | 'upper' | 'lower' | 'accessories';

export interface CategoryMeta {
  id: CategoryId;
  slotKey: string;
  indexLabel: string;
  label: string;
  enLabel: string;
  zIndex: number;
  optional: boolean;
  zone: CategoryZone;
  hint: string;
  fits: string[];
  rises?: BottomRise[];
  replacesSlots?: CategoryId[];
  stylingStates?: StylingState[];
}

export interface TextileColor {
  hex: string;
  name: string;
  family: 'neutral' | 'earth' | 'cool' | 'warm';
  tones: ColorTone[];
}

export interface GarmentItem {
  id: string;
  category: CategoryId;
  name: string;
  silhouette: string;
  defaultColor: string;
  defaultPattern: PatternType;
  defaultFit?: string;
  defaultRise?: BottomRise;
  defaultStylingState?: StylingState;
  fabric: string;
  fabricType?: FabricType;
  warmth: number; // 0 to 3
  formality: number; // 1 (casual) to 5 (formal)
  isCustom?: boolean;
}

export interface GarmentTransform {
  offsetX: number;
  offsetY: number;
  scaleX: number;
  scaleY: number;
  rotate?: number;
  /** Horizontal spacing offset between left and right items in a pair (e.g. shoes) */
  pairSpread?: number;
}

export interface EquippedSlot {
  itemId: string;
  color: string;
  pattern: PatternType;
  fit?: string;
  rise?: BottomRise;
  fabric?: string;
  stylingState?: StylingState;
  transform?: GarmentTransform;
}

export type OutfitState = Record<CategoryId, EquippedSlot | null>;
export type LockedSlots = Record<CategoryId, boolean>;

export interface SavedLook {
  id: string;
  name: string;
  occasion: string;
  note?: string;
  createdAt: string;
  outfit: OutfitState;
}

export interface StylePreset {
  id: string;
  title: string;
  subtitle: string;
  occasion: string;
  description: string;
  image?: string;
  outfit: OutfitState;
}

export type MatchHarmonyMode =
  | 'balanced'
  | 'monochrome'
  | 'earthtone'
  | 'contrast'
  | 'pastel'
  | 'vivid'
  | 'dark';
