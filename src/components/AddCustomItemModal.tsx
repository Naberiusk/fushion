import React, { useState } from 'react';
import { X } from 'lucide-react';
import {
  CATEGORY_MAP,
  DEFAULT_WARDROBE,
  FABRIC_OPTIONS,
  PATTERN_OPTIONS,
  TEXTILE_COLORS,
} from '../data/wardrobe';
import {
  CategoryId,
  FabricType,
  GarmentItem,
  PatternType,
} from '../types/outfit';
import { GarmentThumbnail } from './GarmentIllustration';

interface AddCustomItemModalProps {
  isOpen: boolean;
  category: CategoryId;
  onClose: () => void;
  onAdd: (item: GarmentItem) => void;
}

export const AddCustomItemModal: React.FC<AddCustomItemModalProps> = ({
  isOpen,
  category,
  onClose,
  onAdd,
}) => {
  const templates = DEFAULT_WARDROBE.filter((i) => i.category === category);
  const uniqueSilhouettes = Array.from(
    new Map(templates.map((t) => [t.silhouette, t])).values(),
  );
  const meta = CATEGORY_MAP[category];

  const [name, setName] = useState('');
  const [fabric, setFabric] = useState('คอตตอน');
  const [fabricType, setFabricType] = useState<FabricType>('Cotton');
  const [fit, setFit] = useState(meta.fits[0] ?? 'Standard');
  const [silhouette, setSilhouette] = useState(
    uniqueSilhouettes[0]?.silhouette ?? 'solid',
  );
  const [color, setColor] = useState('#233249');
  const [pattern, setPattern] = useState<PatternType>('solid');

  React.useEffect(() => {
    if (isOpen) {
      const first = uniqueSilhouettes[0];
      setName('');
      setFabric(first?.fabric ?? 'คอตตอน');
      setFabricType(first?.fabricType ?? 'Cotton');
      setFit(first?.defaultFit ?? meta.fits[0] ?? 'Standard');
      setSilhouette(first?.silhouette ?? 'solid');
      setColor(first?.defaultColor ?? '#233249');
      setPattern(first?.defaultPattern ?? 'solid');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, category]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const baseTemplate =
      uniqueSilhouettes.find((t) => t.silhouette === silhouette) ??
      uniqueSilhouettes[0];

    const newItem: GarmentItem = {
      id: `custom-${category}-${Date.now()}`,
      category,
      name: name.trim(),
      silhouette,
      defaultColor: color,
      defaultPattern: pattern,
      defaultFit: fit,
      defaultRise: baseTemplate?.defaultRise,
      defaultStylingState: baseTemplate?.defaultStylingState,
      fabric: fabric.trim() || fabricType,
      fabricType,
      warmth: baseTemplate?.warmth ?? 1,
      formality: baseTemplate?.formality ?? 3,
      isCustom: true,
    };

    onAdd(newItem);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#161615]/45 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-custom-item-title"
    >
      <div className="bg-white border border-[#161615]/25 rounded-[2px] w-full max-w-lg max-h-[90vh] flex flex-col shadow-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E7E3DA] bg-[#FCFBF8] flex items-center justify-between shrink-0">
          <div>
            <p className="text-[11px] text-[#78746C]">
              <span className="font-serif text-[#B8332A] mr-1.5">アイテム追加</span>
              · No.{meta.indexLabel} {meta.label}
            </p>
            <h2
              id="add-custom-item-title"
              className="font-serif text-base font-semibold text-[#161615] mt-0.5"
            >
              เพิ่ม{meta.label}ชิ้นใหม่ของคุณ
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดหน้าต่าง"
            className="w-8 h-8 rounded-[2px] flex items-center justify-center text-[#78746C] hover:text-[#161615] hover:bg-[#F4F1EA]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="p-5 space-y-4 overflow-y-auto thin-scroll"
        >
          <div className="flex items-center gap-4 p-3 bg-[#FCFBF8] border border-[#E7E3DA] rounded-[2px]">
            <div className="w-20 h-20 shrink-0 flex items-center justify-center">
              <GarmentThumbnail
                category={category}
                silhouette={silhouette}
                color={color}
                pattern={pattern}
                className="w-20 h-20"
              />
            </div>
            <div className="flex-1 space-y-2">
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={`ชื่อ${meta.label} เช่น แจ็กเก็ตผ้าลูกฟูกสีน้ำตาล`}
                required
                className="w-full px-3 py-2 text-sm bg-white border border-[#D4CFC4] rounded-[2px] focus:outline-none focus:border-[#161615]"
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={fabricType}
                  onChange={(e) => {
                    const nextFab = e.target.value as FabricType;
                    setFabricType(nextFab);
                    setFabric(nextFab);
                  }}
                  aria-label="ชนิดเนื้อผ้า"
                  className="px-2.5 py-1.5 text-xs bg-white border border-[#D4CFC4] rounded-[2px] focus:outline-none focus:border-[#161615]"
                >
                  {FABRIC_OPTIONS.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.label}
                    </option>
                  ))}
                </select>
                <select
                  value={fit}
                  onChange={(e) => setFit(e.target.value)}
                  aria-label="ทรงของชิ้นนี้"
                  className="px-2.5 py-1.5 text-xs bg-white border border-[#D4CFC4] rounded-[2px] focus:outline-none focus:border-[#161615]"
                >
                  {meta.fits.map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Silhouette Template */}
          <div>
            <span className="block text-xs font-medium text-[#262523] mb-1.5">
              รูปแบบซิลูเอต
            </span>
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 max-h-40 overflow-y-auto thin-scroll pr-1">
              {uniqueSilhouettes.map((tpl) => {
                const active = silhouette === tpl.silhouette;
                return (
                  <button
                    key={tpl.silhouette}
                    type="button"
                    onClick={() => setSilhouette(tpl.silhouette)}
                    className={`p-2 rounded-[2px] border flex flex-col items-center gap-1 transition-colors ${
                      active
                        ? 'border-[#161615] bg-[#F4F1EA]'
                        : 'border-[#E5E1D8] hover:border-[#8C877E]'
                    }`}
                  >
                    <div className="w-10 h-10">
                      <GarmentThumbnail
                        category={category}
                        silhouette={tpl.silhouette}
                        color={color}
                        pattern={pattern}
                      />
                    </div>
                    <span className="text-[11px] text-[#262523] truncate w-full text-center">
                      {tpl.name.split(' ')[0]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Color & Pattern */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-medium text-[#262523]">สีเริ่มต้น</span>
                <input
                  type="color"
                  value={color}
                  onChange={(e) => setColor(e.target.value)}
                  className="w-6 h-6 rounded-[1px] border border-[#C7C2B8] cursor-pointer"
                />
              </div>
              <div className="grid grid-cols-7 gap-1.5">
                {TEXTILE_COLORS.slice(0, 21).map((swatch) => (
                  <button
                    key={swatch.hex}
                    type="button"
                    onClick={() => setColor(swatch.hex)}
                    title={swatch.name}
                    className={`w-full aspect-square rounded-full border ${
                      color.toLowerCase() === swatch.hex.toLowerCase()
                        ? 'ring-2 ring-[#B8332A] ring-offset-1 border-black/20'
                        : 'border-black/15'
                    }`}
                    style={{ backgroundColor: swatch.hex }}
                  />
                ))}
              </div>
            </div>

            <div>
              <span className="block text-xs font-medium text-[#262523] mb-1.5">
                ลายผ้า
              </span>
              <div className="flex flex-wrap gap-1.5">
                {PATTERN_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setPattern(opt.id)}
                    className={`px-2 py-1 text-[11px] rounded-[2px] border transition-colors ${
                      pattern === opt.id
                        ? 'bg-[#161615] text-white border-[#161615] font-medium'
                        : 'bg-[#FAF9F5] text-[#4A4843] border-[#E4E0D7] hover:border-[#161615]'
                    }`}
                  >
                    {opt.label.split(' ')[0]}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="pt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-[#5C5953] hover:bg-[#F4F1EA] rounded-[2px] transition-colors"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-medium text-white bg-[#161615] hover:bg-[#B8332A] rounded-[2px] transition-colors"
            >
              เพิ่มและลองสวมเลย
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
