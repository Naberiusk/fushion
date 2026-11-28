import React from 'react';
import { Plus } from 'lucide-react';
import { CATEGORIES, CATEGORY_ZONES } from '../data/wardrobe';
import { CategoryId, GarmentItem, OutfitState } from '../types/outfit';
import { getColorName } from '../utils/colorHarmony';
import { GarmentThumbnail } from './GarmentIllustration';

interface FlatLayCanvasProps {
  outfit: OutfitState;
  wardrobe: GarmentItem[];
  activeCategory: CategoryId;
  onSelectCategory: (cat: CategoryId) => void;
}

export const FlatLayCanvas: React.FC<FlatLayCanvasProps> = ({
  outfit,
  wardrobe,
  activeCategory,
  onSelectCategory,
}) => {
  const byId = new Map(wardrobe.map((i) => [i.id, i]));

  return (
    <div className="w-full h-full p-4 md:p-5 overflow-y-auto thin-scroll space-y-5">
      {CATEGORY_ZONES.map((zone) => {
        const zoneCats = CATEGORIES.filter((c) => c.zone === zone.id);
        return (
          <div key={zone.id} className="space-y-2">
            <h3 className="text-[11px] font-medium text-[#6E6A63] tracking-wider border-b border-[#E5E1D8] pb-1">
              {zone.label}
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {zoneCats.map((meta) => {
                const slot = outfit[meta.id];
                const item = slot ? byId.get(slot.itemId) : null;
                const isActive = activeCategory === meta.id;
                const replacedByOnePiece =
                  outfit.one_piece !== null &&
                  (meta.id === 'inner' || meta.id === 'pants');

                return (
                  <button
                    key={meta.id}
                    type="button"
                    onClick={() => onSelectCategory(meta.id)}
                    className={`group relative flex flex-col justify-between text-left p-2.5 rounded-[2px] transition-all duration-150 focus-visible:outline-2 focus-visible:outline-[#B8332A] ${
                      isActive
                        ? 'bg-white ring-1 ring-[#161615]'
                        : replacedByOnePiece
                          ? 'bg-[#F4F1EA]/70 ring-1 ring-[#E4E0D7] opacity-70 hover:opacity-100'
                          : 'bg-white/90 hover:bg-white ring-1 ring-[#E4E0D7] hover:ring-[#8C877E]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1.5 w-full">
                      <span
                        className={`text-[11px] font-medium tabular-nums truncate ${
                          isActive ? 'text-[#B8332A]' : 'text-[#6E6A63]'
                        }`}
                      >
                        {meta.indexLabel}. {meta.label}
                      </span>
                      {slot && (
                        <span
                          className="w-2.5 h-2.5 rounded-full border border-black/15 shrink-0"
                          style={{ backgroundColor: slot.color }}
                          title={getColorName(slot.color)}
                        />
                      )}
                    </div>

                    <div className="w-full h-20 flex items-center justify-center my-1">
                      {slot && item ? (
                        <div className="w-20 h-20 flex items-center justify-center transition-transform duration-150 group-hover:-translate-y-0.5">
                          <GarmentThumbnail
                            category={meta.id}
                            silhouette={item.silhouette}
                            color={slot.color}
                            pattern={slot.pattern}
                            fit={slot.fit ?? item.defaultFit}
                            stylingState={slot.stylingState ?? item.defaultStylingState}
                            className="w-full h-full"
                          />
                        </div>
                      ) : (
                        <div className="flex flex-col items-center justify-center gap-0.5 text-[#9A958C]">
                          <Plus className="w-3.5 h-3.5" />
                          <span className="text-[10px]">
                            {replacedByOnePiece ? 'ใช้ชุดชิ้นเดียว' : 'ไม่ใส่'}
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="w-full pt-1.5 border-t border-[#EFECE5]">
                      <p className="text-[11px] font-medium text-[#161615] truncate">
                        {item ? item.name : `เลือก${meta.label}`}
                      </p>
                      <p className="text-[10px] text-[#78746C] truncate">
                        {slot
                          ? `${getColorName(slot.color)}${slot.fit ? ` · ${slot.fit}` : ''}`
                          : 'เว้นว่างไว้'}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
};
