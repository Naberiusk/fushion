import React from 'react';
import { GarmentItem, OutfitState } from '../types/outfit';
import { analyzeOutfitHarmony } from '../utils/colorHarmony';

interface HarmonySummaryBarProps {
  outfit: OutfitState;
  wardrobe: GarmentItem[];
}

export const HarmonySummaryBar: React.FC<HarmonySummaryBarProps> = ({
  outfit,
  wardrobe,
}) => {
  const analysis = analyzeOutfitHarmony(outfit, wardrobe);
  const totalWeight =
    analysis.palette.reduce((acc, p) => acc + p.weight, 0) || 1;

  return (
    <div className="bg-white border border-[#DDD9CF] rounded-[2px] p-5">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Color Proportion Strip */}
        <div className="lg:col-span-5 space-y-3">
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="font-serif text-sm font-semibold text-[#161615]">
              配色バランス · โทนสีของชุด — {analysis.harmonyTitle}
            </h3>
            <span className="text-xs font-mono text-[#78746C] tabular-nums">
              {analysis.palette.length} เฉดสี
            </span>
          </div>

          <div
            className="w-full h-5 rounded-[1px] overflow-hidden flex border border-[#161615]/15"
            role="img"
            aria-label="แถบสัดส่วนโทนสีของชุด"
          >
            {analysis.palette.map((swatch) => {
              const pct = (swatch.weight / totalWeight) * 100;
              return (
                <div
                  key={swatch.hex}
                  style={{ width: `${pct}%`, backgroundColor: swatch.hex }}
                  title={`${swatch.colorName} (${swatch.categories.join(', ')})`}
                  className="h-full transition-all duration-200"
                />
              );
            })}
          </div>

          <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-[#6E6A63]">
            {analysis.palette.slice(0, 6).map((swatch) => (
              <span key={swatch.hex} className="inline-flex items-center gap-1.5">
                <span
                  className="w-2.5 h-2.5 rounded-full border border-black/15 shrink-0"
                  style={{ backgroundColor: swatch.hex }}
                />
                <span>{swatch.colorName}</span>
              </span>
            ))}
          </div>
        </div>

        {/* Middle: Layering & Formality Facts */}
        <div className="lg:col-span-4 lg:border-l lg:border-[#E7E3DA] lg:pl-6 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-[#78746C]">จำนวนชิ้นทั้งหมด</span>
            <span className="font-medium text-[#161615] tabular-nums">
              {analysis.equippedCount} ชิ้น (เครื่องประดับ/กระเป๋า {analysis.accessoryCount})
            </span>
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="text-[#78746C]">เลเยอร์ท่อนบน</span>
            <span className="font-medium text-[#161615] tabular-nums">
              {outfit.one_piece ? 'ชุดชิ้นเดียว' : `${analysis.upperLayerCount} ชั้น`}
              {outfit.scarf ? ' + ผ้าพันคอ/เนกไท' : ''}
            </span>
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="text-[#78746C]">ระดับความเป็นทางการ</span>
            <span className="font-medium text-[#161615]">
              {analysis.formalityLabel}
            </span>
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="text-[#78746C]">สภาพอากาศที่เหมาะ</span>
            <span className="font-medium text-[#161615] text-right">
              {analysis.weatherLabel}
            </span>
          </div>
        </div>

        {/* Right: Practical Styling Note */}
        <div className="lg:col-span-3 lg:border-l lg:border-[#E7E3DA] lg:pl-6 space-y-1.5">
          <p className="font-serif text-xs font-semibold text-[#161615]">
            メモ · บันทึกการจัดชุด
          </p>
          <p className="text-xs text-[#5C5953] leading-relaxed">
            {analysis.harmonyDetail}
          </p>
          {analysis.beltShoeNote && (
            <p className="text-xs text-[#6E6A63] leading-relaxed pt-1 border-t border-[#EFECE5]">
              {analysis.beltShoeNote}
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
