import React from 'react';
import { ArrowUpRight, Trash2 } from 'lucide-react';
import { CATEGORIES } from '../data/wardrobe';
import { GarmentItem, OutfitState, SavedLook } from '../types/outfit';
import { OutfitFigureCanvas } from './OutfitFigureCanvas';

interface SavedLookbookViewProps {
  savedLooks: SavedLook[];
  wardrobe: GarmentItem[];
  onLoadLook: (outfit: OutfitState, name: string) => void;
  onDeleteLook: (id: string) => void;
  onGoToStudio: () => void;
}

export const SavedLookbookView: React.FC<SavedLookbookViewProps> = ({
  savedLooks,
  wardrobe,
  onLoadLook,
  onDeleteLook,
  onGoToStudio,
}) => {
  const byId = new Map(wardrobe.map((item) => [item.id, item]));

  return (
    <section className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#DDD9CF]">
        <div className="max-w-2xl">
          <div className="flex items-center gap-2 text-xs text-[#78746C] tabular-nums">
            <span className="font-serif tracking-widest text-[#B8332A]">スタイル帳</span>
            <span aria-hidden="true">/</span>
            <span>fu-shi-on Personal Lookbook · บันทึกไว้ทั้งหมด {savedLooks.length} ลุค</span>
          </div>
          <h1 className="font-serif text-2xl md:text-3xl font-semibold text-[#161615] tracking-tight mt-1.5">
            สมุดลุคที่บันทึกไว้
          </h1>
          <p className="text-sm text-[#5C5953] mt-2">
            รวมชุดที่คุณจับคู่ไว้สำหรับโอกาสต่างๆ กดเปิดกลับเข้าสตูดิโอเพื่อปรับสีหรือเปลี่ยนชิ้นได้ตลอดเวลา
          </p>
        </div>

        <button
          type="button"
          onClick={onGoToStudio}
          className="px-4 py-2 text-xs font-medium text-white bg-[#161615] hover:bg-[#B8332A] rounded-[2px] transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          กลับไปสตูดิโอแมตช์
        </button>
      </div>

      {savedLooks.length === 0 ? (
        <div className="bg-white border border-[#DDD9CF] rounded-[2px] p-12 text-center space-y-3">
          <p className="font-serif text-base font-medium text-[#161615]">
            ยังไม่มีลุคที่บันทึกไว้
          </p>
          <p className="text-sm text-[#6E6A63] max-w-md mx-auto">
            ลองจัดชุดในสตูดิโอ fu-shi-on ทั้ง 17 หมวด แล้วกดปุ่ม &ldquo;บันทึกลุค&rdquo;
            ที่มุมขวาบนเพื่อเก็บไว้เปรียบเทียบหรือใช้งานวันหลัง
          </p>
          <div className="pt-2">
            <button
              type="button"
              onClick={onGoToStudio}
              className="px-4 py-2.5 text-xs font-medium text-white bg-[#161615] hover:bg-[#B8332A] rounded-[2px] transition-colors"
            >
              เริ่มแมตช์ชุดแรก
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {savedLooks.map((look) => {
            const activeSlots = CATEGORIES.filter((c) => look.outfit[c.id] != null);
            const dateStr = new Date(look.createdAt).toLocaleDateString('th-TH', {
              day: 'numeric',
              month: 'short',
              year: 'numeric',
            });

            return (
              <article
                key={look.id}
                className="bg-white border border-[#DDD9CF] rounded-[2px] overflow-hidden flex flex-col hover:border-[#161615] transition-colors"
              >
                <div className="h-64 studio-grid-bg border-b border-[#E7E3DA] flex items-center justify-center p-3">
                  <div className="w-36 h-56 pointer-events-none">
                    <OutfitFigureCanvas
                      outfit={look.outfit}
                      wardrobe={wardrobe}
                      activeCategory="outer"
                      onSelectCategory={() => {}}
                      interactive={false}
                    />
                  </div>
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-xs text-[#78746C]">
                      <span>{look.occasion}</span>
                      <span aria-hidden="true">·</span>
                      <span>{dateStr}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{activeSlots.length} ชิ้น</span>
                    </div>

                    <h2 className="font-serif text-base font-semibold text-[#161615]">
                      {look.name}
                    </h2>

                    {look.note && (
                      <p className="text-xs text-[#6E6A63] line-clamp-2">
                        {look.note}
                      </p>
                    )}

                    <div className="pt-2 flex flex-wrap gap-x-2.5 gap-y-1 text-[11px] text-[#5C5953]">
                      {activeSlots.slice(0, 5).map((cat) => {
                        const slot = look.outfit[cat.id]!;
                        const item = byId.get(slot.itemId);
                        return (
                          <span key={cat.id} className="inline-flex items-center gap-1">
                            <span
                              className="w-2 h-2 rounded-full border border-black/15"
                              style={{ backgroundColor: slot.color }}
                            />
                            <span>{item?.name ?? cat.label}</span>
                          </span>
                        );
                      })}
                      {activeSlots.length > 5 && (
                        <span className="text-[#8C877E]">
                          +{activeSlots.length - 5} ชิ้น
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-[#EFECE5] flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onDeleteLook(look.id)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs text-[#78746C] hover:text-[#B8332A] hover:bg-[#F8EAE8] rounded-[2px] transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      ลบ
                    </button>

                    <button
                      type="button"
                      onClick={() => onLoadLook(look.outfit, look.name)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#161615] hover:bg-[#B8332A] rounded-[2px] transition-colors whitespace-nowrap"
                    >
                      เปิดในสตูดิโอ
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
};
