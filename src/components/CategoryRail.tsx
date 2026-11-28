import React from 'react';
import { Lock, Unlock, X } from 'lucide-react';
import { CATEGORIES, CATEGORY_ZONES } from '../data/wardrobe';
import {
  CategoryId,
  GarmentItem,
  LockedSlots,
  OutfitState,
} from '../types/outfit';
import { getColorName } from '../utils/colorHarmony';

interface CategoryRailProps {
  outfit: OutfitState;
  locks: LockedSlots;
  wardrobe: GarmentItem[];
  activeCategory: CategoryId;
  onSelectCategory: (cat: CategoryId) => void;
  onToggleLock: (cat: CategoryId) => void;
  onClearSlot: (cat: CategoryId) => void;
  embedded?: boolean;
}

const ZONE_JP: Record<string, string> = {
  head: '頭部',
  upper: 'トップス',
  lower: 'ボトムス・足元',
  accessories: '小物・装飾',
};

export const CategoryRail: React.FC<CategoryRailProps> = ({
  outfit,
  locks,
  wardrobe,
  activeCategory,
  onSelectCategory,
  onToggleLock,
  onClearSlot,
  embedded = false,
}) => {
  const byId = new Map(wardrobe.map((item) => [item.id, item]));
  const activeCount = CATEGORIES.filter((c) => outfit[c.id] !== null).length;
  const lockedCount = CATEGORIES.filter((c) => locks[c.id]).length;

  return (
    <aside
      className={
        embedded
          ? 'bg-white flex flex-col overflow-hidden flex-1 min-h-0'
          : 'bg-white border border-[#DDD9CF] rounded-[2px] flex flex-col overflow-hidden h-full'
      }
    >
      <div className="px-4 py-3 border-b border-[#E7E3DA] bg-[#FCFBF8] flex items-center justify-between gap-2 shrink-0">
        <div>
          <p className="font-serif text-[10px] tracking-[0.16em] text-[#B8332A]">
            構成リスト
          </p>
          <h2 className="font-serif text-sm font-semibold text-[#161615] mt-0.5">
            ส่วนประกอบชุด (17 หมวด)
          </h2>
          <p className="text-[11px] text-[#78746C] mt-0.5 tabular-nums">
            สวมใส่ {activeCount}/17 ชิ้น
            {lockedCount > 0 ? ` · ล็อกไว้ ${lockedCount}` : ''}
          </p>
        </div>
      </div>

      <div className="overflow-y-auto thin-scroll flex-1">
        {CATEGORY_ZONES.map((zone) => {
          const zoneCats = CATEGORIES.filter((c) => c.zone === zone.id);
          return (
            <div key={zone.id} className="border-b border-[#E7E3DA] last:border-b-0">
              <div className="px-3.5 py-1.5 bg-[#F6F4EE] border-b border-[#ECE8DF] flex items-center justify-between">
                <span className="text-[11px] font-medium text-[#5C5953]">
                  {zone.label}
                </span>
                {ZONE_JP[zone.id] && (
                  <span className="font-serif text-[10px] text-[#8C877E] tracking-widest">
                    {ZONE_JP[zone.id]}
                  </span>
                )}
              </div>

              <div className="divide-y divide-[#F0EDE5]">
                {zoneCats.map((cat) => {
                  const slot = outfit[cat.id];
                  const item = slot ? byId.get(slot.itemId) : null;
                  const isSelected = activeCategory === cat.id;
                  const isLocked = locks[cat.id];
                  const replacedByOnePiece =
                    outfit.one_piece !== null &&
                    (cat.id === 'inner' || cat.id === 'pants');
                  const canClear =
                    slot !== null &&
                    (cat.optional ||
                      (outfit.one_piece !== null &&
                        (cat.id === 'inner' || cat.id === 'pants')));

                  return (
                    <div
                      key={cat.id}
                      className={`group flex items-center gap-2 px-3 py-2 transition-colors duration-150 ${
                        isSelected ? 'bg-[#F4F1EA]' : 'hover:bg-[#FAF8F3]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => onSelectCategory(cat.id)}
                        className="flex-1 min-w-0 flex items-center gap-2 text-left py-0.5 focus-visible:outline-2 focus-visible:outline-[#B8332A]"
                      >
                        <span
                          className={`text-[11px] font-mono tabular-nums w-5 shrink-0 ${
                            isSelected ? 'text-[#B8332A] font-semibold' : 'text-[#8C877E]'
                          }`}
                        >
                          {cat.indexLabel}
                        </span>

                        <span
                          className={`w-3.5 h-3.5 rounded-full shrink-0 border ${
                            slot
                              ? 'border-black/15'
                              : 'border-dashed border-[#C7C2B8] bg-transparent'
                          }`}
                          style={slot ? { backgroundColor: slot.color } : undefined}
                          title={slot ? getColorName(slot.color) : 'ไม่ได้สวมใส่'}
                        />

                        <div className="min-w-0 flex-1">
                          <span
                            className={`block text-xs truncate ${
                              isSelected
                                ? 'font-semibold text-[#161615]'
                                : 'font-medium text-[#2B2926]'
                            }`}
                          >
                            {cat.label}
                          </span>
                          <p className="text-[11px] text-[#78746C] truncate">
                            {item
                              ? item.name
                              : replacedByOnePiece
                                ? 'แทนที่ด้วยชุดชิ้นเดียว'
                                : 'ไม่ใส่ชิ้นนี้'}
                          </p>
                        </div>
                      </button>

                      <div className="flex items-center gap-0.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => onToggleLock(cat.id)}
                          title={
                            isLocked
                              ? 'ปลดล็อกชิ้นนี้เมื่อสุ่มแมตช์'
                              : 'ล็อกชิ้นนี้ไว้ไม่ให้เปลี่ยนตอนสุ่มแมตช์'
                          }
                          aria-label={isLocked ? `ปลดล็อก${cat.label}` : `ล็อก${cat.label}`}
                          className={`w-7 h-7 rounded-[2px] flex items-center justify-center transition-colors ${
                            isLocked
                              ? 'text-[#B8332A] bg-[#F8EAE8]'
                              : 'text-[#9A958C] hover:text-[#161615] hover:bg-[#ECE8DF]'
                          }`}
                        >
                          {isLocked ? (
                            <Lock className="w-3.5 h-3.5" />
                          ) : (
                            <Unlock className="w-3.5 h-3.5" />
                          )}
                        </button>

                        {canClear && (
                          <button
                            type="button"
                            onClick={() => onClearSlot(cat.id)}
                            title={`ถอด${cat.label}`}
                            aria-label={`ถอด${cat.label}`}
                            className="w-7 h-7 rounded-[2px] flex items-center justify-center text-[#9A958C] hover:text-[#B8332A] hover:bg-[#F8EAE8] transition-colors"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </aside>
  );
};
