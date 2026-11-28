import React, { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { CATEGORIES, STYLE_PRESETS } from '../data/wardrobe';
import { GarmentItem, OutfitState, StylePreset } from '../types/outfit';
import { OutfitFigureCanvas } from './OutfitFigureCanvas';

interface CuratedPresetsViewProps {
  wardrobe: GarmentItem[];
  onApplyPreset: (outfit: OutfitState, title: string) => void;
}

const PresetImageOrFallback: React.FC<{
  preset: StylePreset;
  wardrobe: GarmentItem[];
}> = ({ preset, wardrobe }) => {
  const [failed, setFailed] = useState(false);

  if (preset.image && !failed) {
    return (
      <img
        src={preset.image}
        alt={`ภาพจัดวางชุด ${preset.title} — ${preset.subtitle}`}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
      />
    );
  }

  return (
    <div className="w-full h-full studio-grid-bg flex items-center justify-center p-4">
      <div className="w-40 h-56 pointer-events-none">
        <OutfitFigureCanvas
          outfit={preset.outfit}
          wardrobe={wardrobe}
          activeCategory="outer"
          onSelectCategory={() => {}}
          interactive={false}
        />
      </div>
    </div>
  );
};

export const CuratedPresetsView: React.FC<CuratedPresetsViewProps> = ({
  wardrobe,
  onApplyPreset,
}) => {
  return (
    <section className="space-y-8">
      <div className="max-w-2xl pb-5 border-b border-[#DDD9CF]">
        <div className="flex items-center gap-2 text-xs text-[#78746C]">
          <span className="font-serif tracking-widest text-[#B8332A]">特集ルック</span>
          <span aria-hidden="true">/</span>
          <span>fu-shi-on Editorial Lookbook · 6 โครงสร้างการแต่งตัว</span>
        </div>
        <h1 className="font-serif text-2xl md:text-3xl font-semibold text-[#161615] tracking-tight mt-1.5 [text-wrap:balance]">
          ลุคแนะนำพร้อมปรับแต่งต่อได้ทันที
        </h1>
        <p className="text-sm text-[#5C5953] mt-2 leading-relaxed">
          เลือกชุดตั้งต้นที่ใกล้เคียงกับสไตล์หรือโอกาสที่ต้องการ แล้วนำเข้าสู่สตูดิโอ fu-shi-on เพื่อเปลี่ยนสี
          สลับชิ้น หรือถอดเลเยอร์ให้เข้ากับเสื้อผ้าในตู้ของคุณ
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {STYLE_PRESETS.map((preset, index) => {
          const activeSlots = CATEGORIES.filter((c) => preset.outfit[c.id] !== null);
          const uniqueColors = Array.from(
            new Set(activeSlots.map((c) => preset.outfit[c.id]!.color)),
          );
          const issueNo = String(index + 1).padStart(2, '0');

          return (
            <article
              key={preset.id}
              className="group bg-white border border-[#DDD9CF] rounded-[2px] overflow-hidden flex flex-col transition-colors duration-200 hover:border-[#161615]"
            >
              <div className="aspect-[4/3] bg-[#F4F1EA] overflow-hidden border-b border-[#E7E3DA]">
                <PresetImageOrFallback preset={preset} wardrobe={wardrobe} />
              </div>

              <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-xs text-[#78746C]">
                    <span className="font-mono text-[#B8332A] tabular-nums">
                      LOOK {issueNo}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{preset.occasion}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{activeSlots.length} ชิ้น</span>
                  </div>

                  <h2 className="font-serif text-lg font-semibold text-[#161615]">
                    {preset.title}
                  </h2>
                  <p className="text-xs font-medium text-[#4A4843]">
                    {preset.subtitle}
                  </p>
                  <p className="text-xs text-[#6E6A63] leading-relaxed">
                    {preset.description}
                  </p>
                </div>

                <div className="pt-3 border-t border-[#EFECE5] flex items-center justify-between gap-3">
                  <div className="flex items-center gap-1.5">
                    {uniqueColors.slice(0, 6).map((hex) => (
                      <span
                        key={hex}
                        className="w-4 h-4 rounded-full border border-black/15"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => onApplyPreset(preset.outfit, preset.title)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#161615] hover:bg-[#B8332A] rounded-[2px] transition-colors whitespace-nowrap shrink-0"
                  >
                    ลองสวมลุคนี้
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
};
