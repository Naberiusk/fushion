import { resolveGarmentSprite } from './spriteCatalog';
import { CategoryId, GarmentItem, OutfitState } from '../types/outfit';

export type CanvasLayerId =
  | 'bag_front'
  | 'hat_fg'
  | 'glasses_fg'
  | 'earrings'
  | 'scarf'
  | 'necklace'
  | 'mid_hood'
  | 'outer_fg'
  | 'mid_fg'
  | 'one_piece_fg'
  | 'inner_fg'
  | 'ring'
  | 'bracelet'
  | 'watch'
  | 'belt'
  | 'pants_fg'
  | 'shoes'
  | 'socks'
  | 'body'
  | 'hat_bg'
  | 'scarf_bg'
  | 'pants_bg'
  | 'inner_bg'
  | 'one_piece_bg'
  | 'mid_bg'
  | 'outer_bg'
  | 'bag_back';

export type LayerSliceKind = 'full' | 'fg' | 'bg' | 'hood' | 'body';

export interface CanvasLayerMeta {
  id: CanvasLayerId;
  category: CategoryId | 'body';
  label: string;
  badge?: 'FG' | 'BG' | 'HOOD' | 'BODY';
  slice: LayerSliceKind;
}

/**
 * Default Photoshop-style layer order from TOP (front-most) to BOTTOM (back-most).
 * Matches the Hamburger layering stack:
 * hat | glasses | earrings | scarf | necklace | mid-hood | outer-fg | mid-fg | one-piece-fg | base-fg
 * | ring | bracelet | watch | belt | leg | shoes | socks | body
 * | hat-bg | leg-bg | base-bg | one-piece-bg | mid-bg | outer-bg | backpack
 */
export const DEFAULT_LAYER_ORDER: CanvasLayerId[] = [
  'bag_front',
  'hat_fg',
  'glasses_fg',
  'earrings',
  'scarf',
  'necklace',
  'mid_hood',
  'outer_fg',
  'mid_fg',
  'one_piece_fg',
  'inner_fg',
  'ring',
  'bracelet',
  'watch',
  'belt',
  'pants_fg',
  'shoes',
  'socks',
  'body',
  'hat_bg',
  'scarf_bg',
  'pants_bg',
  'inner_bg',
  'one_piece_bg',
  'mid_bg',
  'outer_bg',
  'bag_back',
];

export const LAYER_META_MAP: Record<CanvasLayerId, CanvasLayerMeta> = {
  bag_front: { id: 'bag_front', category: 'bag', label: 'กระเป๋า', slice: 'full' },
  hat_fg: { id: 'hat_fg', category: 'hat', label: 'หมวก', badge: 'FG', slice: 'fg' },
  glasses_fg: { id: 'glasses_fg', category: 'glasses', label: 'แว่นตา', slice: 'fg' },
  earrings: { id: 'earrings', category: 'earrings', label: 'ต่างหู', slice: 'full' },
  scarf: { id: 'scarf', category: 'scarf', label: 'ผ้าพันคอ / เนกไท', badge: 'FG', slice: 'fg' },
  necklace: { id: 'necklace', category: 'necklace', label: 'สร้อยคอ', slice: 'full' },
  mid_hood: { id: 'mid_hood', category: 'mid', label: 'ฮู้ด (เสื้อชั้นกลาง)', badge: 'HOOD', slice: 'hood' },
  outer_fg: { id: 'outer_fg', category: 'outer', label: 'เสื้อชั้นนอก', badge: 'FG', slice: 'fg' },
  mid_fg: { id: 'mid_fg', category: 'mid', label: 'เสื้อชั้นกลาง', badge: 'FG', slice: 'fg' },
  one_piece_fg: { id: 'one_piece_fg', category: 'one_piece', label: 'ชุดชิ้นเดียว', badge: 'FG', slice: 'fg' },
  inner_fg: { id: 'inner_fg', category: 'inner', label: 'เสื้อชั้นใน', badge: 'FG', slice: 'fg' },
  ring: { id: 'ring', category: 'ring', label: 'แหวน', slice: 'full' },
  bracelet: { id: 'bracelet', category: 'bracelet', label: 'กำไลข้อมือ', slice: 'full' },
  watch: { id: 'watch', category: 'watch', label: 'นาฬิกา', slice: 'full' },
  belt: { id: 'belt', category: 'belt', label: 'เข็มขัด', slice: 'full' },
  pants_fg: { id: 'pants_fg', category: 'pants', label: 'ท่อนล่าง', badge: 'FG', slice: 'fg' },
  shoes: { id: 'shoes', category: 'shoes', label: 'รองเท้า', slice: 'full' },
  socks: { id: 'socks', category: 'socks', label: 'ถุงเท้า', slice: 'full' },
  body: { id: 'body', category: 'body', label: 'ตัวหุ่น (Base Body)', badge: 'BODY', slice: 'body' },
  hat_bg: { id: 'hat_bg', category: 'hat', label: 'หมวก (ด้านหลัง)', badge: 'BG', slice: 'bg' },
  scarf_bg: { id: 'scarf_bg', category: 'scarf', label: 'ผ้าพันคอ / เนกไท (ด้านหลัง)', badge: 'BG', slice: 'bg' },
  pants_bg: { id: 'pants_bg', category: 'pants', label: 'กระโปรง (ด้านหลัง)', badge: 'BG', slice: 'bg' },
  inner_bg: { id: 'inner_bg', category: 'inner', label: 'เสื้อชั้นใน (ด้านหลัง)', badge: 'BG', slice: 'bg' },
  one_piece_bg: { id: 'one_piece_bg', category: 'one_piece', label: 'ชุดชิ้นเดียว (ด้านหลัง)', badge: 'BG', slice: 'bg' },
  mid_bg: { id: 'mid_bg', category: 'mid', label: 'เสื้อชั้นกลาง (ด้านหลัง)', badge: 'BG', slice: 'bg' },
  outer_bg: { id: 'outer_bg', category: 'outer', label: 'เสื้อชั้นนอก (ด้านหลัง)', badge: 'BG', slice: 'bg' },
  bag_back: { id: 'bag_back', category: 'bag', label: 'กระเป๋าเป้ (ด้านหลัง)', badge: 'BG', slice: 'full' },
};

export type HiddenLayersMap = Partial<Record<CanvasLayerId, boolean>>;

/** Ensures any persisted layer order always contains every valid CanvasLayerId exactly once. */
export function normalizeLayerOrder(raw: unknown): CanvasLayerId[] {
  if (!Array.isArray(raw)) return [...DEFAULT_LAYER_ORDER];
  const validSet = new Set<CanvasLayerId>(DEFAULT_LAYER_ORDER);
  const seen = new Set<CanvasLayerId>();
  const cleaned: CanvasLayerId[] = [];
  for (const entry of raw) {
    if (typeof entry === 'string' && validSet.has(entry as CanvasLayerId) && !seen.has(entry as CanvasLayerId)) {
      seen.add(entry as CanvasLayerId);
      cleaned.push(entry as CanvasLayerId);
    }
  }
  for (let i = 0; i < DEFAULT_LAYER_ORDER.length; i++) {
    const id = DEFAULT_LAYER_ORDER[i];
    if (!seen.has(id)) {
      const prevId = i > 0 ? DEFAULT_LAYER_ORDER[i - 1] : null;
      const prevIdx = prevId ? cleaned.indexOf(prevId) : -1;
      if (prevIdx >= 0) {
        cleaned.splice(prevIdx + 1, 0, id);
      } else {
        cleaned.push(id);
      }
      seen.add(id);
    }
  }
  return cleaned;
}

export function isLayerOrderCustom(order: CanvasLayerId[]): boolean {
  if (order.length !== DEFAULT_LAYER_ORDER.length) return true;
  return order.some((id, idx) => id !== DEFAULT_LAYER_ORDER[idx]);
}

export interface ActiveLayerEntry {
  id: CanvasLayerId;
  meta: CanvasLayerMeta;
  itemName: string;
  color?: string;
}

/**
 * Returns the ordered list of layers (Top -> Bottom) that currently exist on the canvas
 * for the equipped outfit (plus the Base Body rig).
 */
export function getActiveLayersForOutfit(
  layerOrder: CanvasLayerId[],
  outfit: OutfitState,
  wardrobe: GarmentItem[],
): ActiveLayerEntry[] {
  const byId = new Map(wardrobe.map((i) => [i.id, i]));
  const hasOnePiece = outfit.one_piece !== null;

  const getSlotItem = (cat: CategoryId) => {
    const slot = outfit[cat];
    if (!slot) return null;
    const item = byId.get(slot.itemId);
    if (!item) return null;
    const resolved = resolveGarmentSprite(
      cat,
      item.silhouette,
      slot.fit ?? item.defaultFit,
      slot.stylingState ?? item.defaultStylingState,
    );
    return { slot, item, resolved };
  };

  const result: ActiveLayerEntry[] = [];

  for (const id of layerOrder) {
    const meta = LAYER_META_MAP[id];
    if (id === 'body') {
      result.push({
        id,
        meta,
        itemName: 'หุ่นโชว์ข้อต่อ 16 ชิ้น',
      });
      continue;
    }

    const cat = meta.category as CategoryId;
    if (hasOnePiece && (cat === 'inner' || cat === 'pants')) {
      continue;
    }

    const data = getSlotItem(cat);
    if (!data) continue;

    if (id === 'bag_front' && data.item.silhouette === 'backpack') continue;
    if (id === 'bag_back' && data.item.silhouette !== 'backpack') continue;
    if (meta.slice === 'bg' && !data.resolved.bgUrl) continue;
    if (meta.slice === 'hood' && !data.resolved.hoodUrl) continue;

    result.push({
      id,
      meta,
      itemName: data.item.name,
      color: data.slot.color,
    });
  }

  return result;
}
