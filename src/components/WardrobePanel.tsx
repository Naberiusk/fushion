import React, { useState } from 'react';
import {
  Check,
  ChevronDown,
  Lock,
  MoveHorizontal,
  Plus,
  RotateCcw,
  Scaling,
  Trash2,
  Unlock,
} from 'lucide-react';
import {
  CATEGORY_MAP,
  COLOR_TONE_OPTIONS,
  FABRIC_OPTIONS,
  PATTERN_OPTIONS,
  RISE_LABELS,
  STYLING_STATE_LABELS,
  TEXTILE_COLORS,
} from '../data/wardrobe';
import {
  BottomRise,
  CategoryId,
  ColorTone,
  EquippedSlot,
  GarmentItem,
  GarmentTransform,
  PatternType,
  StylingState,
} from '../types/outfit';
import { getColorName, isLightColor } from '../utils/colorHarmony';
import { GarmentThumbnail } from './GarmentIllustration';
import {
  DEFAULT_GARMENT_TRANSFORM,
  isTransformModified,
  TRANSFORM_LIMITS,
} from './GarmentTransformOverlay';

interface WardrobePanelProps {
  activeCategory: CategoryId;
  equippedSlot: EquippedSlot | null;
  items: GarmentItem[];
  onEquipItem: (cat: CategoryId, item: GarmentItem) => void;
  onUpdateSlot: (cat: CategoryId, patch: Partial<EquippedSlot>) => void;
  onClearSlot: (cat: CategoryId) => void;
  onOpenAddCustom: (cat: CategoryId) => void;
  onDeleteCustomItem: (itemId: string) => void;
  isGarmentEditMode?: boolean;
  onToggleGarmentEditMode?: () => void;
}

const NON_PATTERN_CATEGORIES: CategoryId[] = [
  'glasses',
  'earrings',
  'necklace',
  'watch',
  'bracelet',
  'ring',
];

export const WardrobePanel: React.FC<WardrobePanelProps> = ({
  activeCategory,
  equippedSlot,
  items,
  onEquipItem,
  onUpdateSlot,
  onClearSlot,
  onOpenAddCustom,
  onDeleteCustomItem,
  isGarmentEditMode = false,
  onToggleGarmentEditMode,
}) => {
  const [toneFilter, setToneFilter] = useState<'ALL' | ColorTone>('ALL');
  const [showTransformControls, setShowTransformControls] = useState(false);
  const [lockScaleRatio, setLockScaleRatio] = useState(true);
  const meta = CATEGORY_MAP[activeCategory];
  const equippedItem = equippedSlot
    ? items.find((i) => i.id === equippedSlot.itemId) ?? null
    : null;

  const currentTransform: GarmentTransform =
    equippedSlot?.transform ?? DEFAULT_GARMENT_TRANSFORM;
  const hasCustomTransform = isTransformModified(equippedSlot?.transform);

  const patchTransform = (patch: Partial<GarmentTransform>) => {
    const next: GarmentTransform = {
      ...currentTransform,
      ...patch,
    };
    onUpdateSlot(activeCategory, {
      transform: isTransformModified(next) ? next : undefined,
    });
  };

  const filteredColors =
    toneFilter === 'ALL'
      ? TEXTILE_COLORS
      : TEXTILE_COLORS.filter((c) => c.tones.includes(toneFilter));

  const showPatterns = !NON_PATTERN_CATEGORIES.includes(activeCategory);

  return (
    <section className="bg-white border border-[#DDD9CF] rounded-[2px] flex flex-col overflow-hidden h-full">
      {/* Header */}
      <div className="px-5 py-4 border-b border-[#E7E3DA] bg-[#FCFBF8] flex items-start justify-between gap-3 shrink-0">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-[11px] text-[#78746C]">
            <span className="font-mono tabular-nums text-[#B8332A] font-medium">
              No.{meta.indexLabel}
            </span>
            <span aria-hidden="true">/</span>
            <span>{meta.enLabel}</span>
          </div>
          <h2 className="font-serif text-lg font-semibold text-[#161615] mt-0.5">
            {meta.label}
          </h2>
          <p className="text-xs text-[#6E6A63] mt-0.5">{meta.hint}</p>
        </div>

        <button
          type="button"
          onClick={() => onOpenAddCustom(activeCategory)}
          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#161615] bg-white border border-[#D4CFC4] hover:border-[#161615] rounded-[2px] transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          เพิ่มชิ้นใหม่
        </button>
      </div>

      {/* Scrollable Body */}
      <div className="p-5 space-y-5 overflow-y-auto thin-scroll flex-1">
        {/* Customization Controls for currently equipped item */}
        {equippedSlot && equippedItem ? (
          <div className="space-y-4 pb-5 border-b border-[#E7E3DA]">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <span className="text-[11px] text-[#78746C]">กำลังสวมใส่ · 着用中</span>
                <p className="text-sm font-semibold text-[#161615] truncate">
                  {equippedItem.name}
                </p>
              </div>
              {meta.optional && (
                <button
                  type="button"
                  onClick={() => onClearSlot(activeCategory)}
                  className="px-3 py-1.5 text-xs font-medium text-[#6E6A63] hover:text-[#B8332A] border border-[#DDD9CF] hover:border-[#B8332A] rounded-[2px] transition-colors whitespace-nowrap shrink-0"
                >
                  ถอดออก
                </button>
              )}
            </div>

            {/* Color Tone Filter & Swatch Picker */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[#262523]">
                  สี · {getColorName(equippedSlot.color)}
                </span>
                <label className="inline-flex items-center gap-1.5 text-xs text-[#B8332A] hover:underline cursor-pointer">
                  <span className="font-mono uppercase text-[11px]">
                    {equippedSlot.color}
                  </span>
                  <input
                    type="color"
                    value={equippedSlot.color}
                    onChange={(e) =>
                      onUpdateSlot(activeCategory, { color: e.target.value })
                    }
                    aria-label="เลือกสีที่ต้องการเอง"
                    className="w-5 h-5 rounded-[1px] border border-[#C7C2B8] cursor-pointer bg-transparent p-0"
                  />
                </label>
              </div>

              {/* Tone filter buttons */}
              <div className="flex items-center gap-1 overflow-x-auto pb-1 thin-scroll">
                <button
                  type="button"
                  onClick={() => setToneFilter('ALL')}
                  className={`px-2 py-1 text-[11px] rounded-[2px] transition-colors whitespace-nowrap shrink-0 ${
                    toneFilter === 'ALL'
                      ? 'bg-[#161615] text-white font-medium'
                      : 'bg-[#F4F1EA] text-[#5C5953] hover:bg-[#EAE6DC]'
                  }`}
                >
                  ทั้งหมด
                </button>
                {COLOR_TONE_OPTIONS.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setToneFilter(t.id)}
                    className={`px-2 py-1 text-[11px] rounded-[2px] transition-colors whitespace-nowrap shrink-0 ${
                      toneFilter === t.id
                        ? 'bg-[#161615] text-white font-medium'
                        : 'bg-[#F4F1EA] text-[#5C5953] hover:bg-[#EAE6DC]'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-11 gap-1.5">
                {filteredColors.map((swatch) => {
                  const selected =
                    swatch.hex.toLowerCase() === equippedSlot.color.toLowerCase();
                  const light = isLightColor(swatch.hex);

                  return (
                    <button
                      key={swatch.hex}
                      type="button"
                      onClick={() =>
                        onUpdateSlot(activeCategory, { color: swatch.hex })
                      }
                      title={swatch.name}
                      aria-label={`เลือก${swatch.name}`}
                      className={`w-full aspect-square rounded-full flex items-center justify-center transition-transform duration-150 hover:scale-110 focus-visible:outline-2 focus-visible:outline-[#B8332A] ${
                        selected
                          ? 'ring-2 ring-[#B8332A] ring-offset-2'
                          : 'border border-black/15'
                      }`}
                      style={{ backgroundColor: swatch.hex }}
                    >
                      {selected && (
                        <Check
                          className={`w-3 h-3 ${
                            light ? 'text-[#161615]' : 'text-white'
                          }`}
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Fit Selector */}
            {meta.fits.length > 0 && (
              <div>
                <span className="block text-xs font-medium text-[#262523] mb-1.5">
                  ทรง / สัดส่วน (Fit)
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {meta.fits.map((fitOption) => {
                    const active =
                      (equippedSlot.fit ?? equippedItem.defaultFit) === fitOption;
                    return (
                      <button
                        key={fitOption}
                        type="button"
                        onClick={() =>
                          onUpdateSlot(activeCategory, { fit: fitOption })
                        }
                        className={`px-2.5 py-1 text-[11px] rounded-[2px] border transition-colors whitespace-nowrap ${
                          active
                            ? 'bg-[#161615] text-white border-[#161615] font-medium'
                            : 'bg-[#FAF9F5] text-[#4A4843] border-[#E4E0D7] hover:border-[#161615]'
                        }`}
                      >
                        {fitOption}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Rise Selector */}
            {meta.rises && meta.rises.length > 0 && (
              <div>
                <span className="block text-xs font-medium text-[#262523] mb-1.5">
                  ระดับเอว (Rise)
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {meta.rises.map((riseOption: BottomRise) => {
                    const active =
                      (equippedSlot.rise ?? equippedItem.defaultRise ?? 'Mid-rise') ===
                      riseOption;
                    return (
                      <button
                        key={riseOption}
                        type="button"
                        onClick={() =>
                          onUpdateSlot(activeCategory, { rise: riseOption })
                        }
                        className={`px-2.5 py-1 text-[11px] rounded-[2px] border transition-colors whitespace-nowrap ${
                          active
                            ? 'bg-[#161615] text-white border-[#161615] font-medium'
                            : 'bg-[#FAF9F5] text-[#4A4843] border-[#E4E0D7] hover:border-[#161615]'
                        }`}
                      >
                        {RISE_LABELS[riseOption]}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Styling State Selector */}
            {meta.stylingStates && meta.stylingStates.length > 0 && (
              <div>
                <span className="block text-xs font-medium text-[#262523] mb-1.5">
                  สไตล์การสวมใส่ (Styling State)
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {meta.stylingStates.map((stateOpt: StylingState) => {
                    const active =
                      (equippedSlot.stylingState ?? equippedItem.defaultStylingState) ===
                      stateOpt;
                    return (
                      <button
                        key={stateOpt}
                        type="button"
                        onClick={() =>
                          onUpdateSlot(activeCategory, { stylingState: stateOpt })
                        }
                        className={`px-2.5 py-1 text-[11px] rounded-[2px] border transition-colors whitespace-nowrap ${
                          active
                            ? 'bg-[#B8332A] text-white border-[#B8332A] font-medium'
                            : 'bg-[#FAF9F5] text-[#4A4843] border-[#E4E0D7] hover:border-[#161615]'
                        }`}
                      >
                        {STYLING_STATE_LABELS[stateOpt]}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Dedicated Shoe Spacing Control (Left <-> Right) */}
            {activeCategory === 'shoes' && (
              <div className="border border-[#E4E0D7] rounded-[2px] bg-[#FAF9F5] p-3 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#262523]">
                    <MoveHorizontal className="w-3.5 h-3.5 text-[#B8332A]" />
                    ระยะห่างรองเท้า (ซ้าย ↔ ขวา)
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-mono tabular-nums text-[#161615]">
                      {(currentTransform.pairSpread ?? 0) > 0 ? '+' : ''}
                      {Math.round(currentTransform.pairSpread ?? 0)} px
                    </span>
                    {Math.abs(currentTransform.pairSpread ?? 0) >= 0.5 && (
                      <button
                        type="button"
                        onClick={() => patchTransform({ pairSpread: 0 })}
                        className="inline-flex items-center gap-0.5 text-[11px] text-[#6E6A63] hover:text-[#B8332A] transition-colors"
                      >
                        <RotateCcw className="w-3 h-3" />
                        รีเซ็ต
                      </button>
                    )}
                  </div>
                </div>

                <input
                  type="range"
                  min={TRANSFORM_LIMITS.pairSpread[0]}
                  max={TRANSFORM_LIMITS.pairSpread[1]}
                  step={1}
                  value={currentTransform.pairSpread ?? 0}
                  onChange={(e) =>
                    patchTransform({ pairSpread: Number(e.target.value) })
                  }
                  aria-label="ปรับระยะห่างรองเท้าทั้งสองข้าง"
                  className="w-full accent-[#B8332A] h-1.5 cursor-pointer"
                />

                <div className="grid grid-cols-4 gap-1.5">
                  {[
                    { label: 'ชิด', value: -12 },
                    { label: 'มาตรฐาน', value: 0 },
                    { label: 'กว้าง', value: 16 },
                    { label: 'กว้างมาก', value: 32 },
                  ].map((preset) => {
                    const active =
                      Math.round(currentTransform.pairSpread ?? 0) === preset.value;
                    return (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => patchTransform({ pairSpread: preset.value })}
                        className={`py-1 text-[11px] rounded-[2px] border transition-colors whitespace-nowrap ${
                          active
                            ? 'bg-[#161615] text-white border-[#161615] font-medium'
                            : 'bg-white text-[#4A4843] border-[#E4E0D7] hover:border-[#161615]'
                        }`}
                      >
                        {preset.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Free Position & Size Adjustment Panel */}
            <div className="border border-[#E4E0D7] rounded-[2px] bg-[#FAF9F5]">
              <div className="flex items-center justify-between gap-2 px-3 py-2">
                <button
                  type="button"
                  onClick={() => setShowTransformControls((v) => !v)}
                  className="flex-1 flex items-center justify-between text-left gap-2"
                >
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#262523]">
                    <Scaling className="w-3.5 h-3.5 text-[#B8332A]" />
                    ปรับขนาดและตำแหน่ง
                    {hasCustomTransform && (
                      <span className="text-[10px] font-mono px-1.5 py-0.5 bg-[#B8332A]/10 text-[#B8332A] rounded-[1px]">
                        ปรับแล้ว
                      </span>
                    )}
                  </span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 text-[#78746C] transition-transform ${
                      showTransformControls ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {onToggleGarmentEditMode && (
                  <button
                    type="button"
                    onClick={onToggleGarmentEditMode}
                    className={`px-2 py-1 text-[11px] rounded-[2px] border transition-colors whitespace-nowrap shrink-0 ${
                      isGarmentEditMode
                        ? 'bg-[#B8332A] text-white border-[#B8332A] font-medium'
                        : 'bg-white text-[#262523] border-[#D4CFC4] hover:border-[#161615]'
                    }`}
                  >
                    {isGarmentEditMode ? 'กำลังลากบนหุ่น' : 'ลากบนหุ่น'}
                  </button>
                )}
              </div>

              {showTransformControls && (
                <div className="px-3 pb-3 pt-2 border-t border-[#E4E0D7] space-y-2.5 bg-white">
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setLockScaleRatio((v) => !v)}
                      className={`inline-flex items-center gap-1 px-2 py-0.5 text-[11px] rounded-[2px] border transition-colors ${
                        lockScaleRatio
                          ? 'bg-[#161615] text-white border-[#161615]'
                          : 'bg-[#FAF9F5] text-[#5C5953] border-[#DDD9CF] hover:border-[#161615]'
                      }`}
                    >
                      {lockScaleRatio ? (
                        <Lock className="w-3 h-3" />
                      ) : (
                        <Unlock className="w-3 h-3" />
                      )}
                      {lockScaleRatio ? 'ล็อกสัดส่วน' : 'ปรับกว้าง/สูงแยก'}
                    </button>

                    <button
                      type="button"
                      disabled={!hasCustomTransform}
                      onClick={() =>
                        onUpdateSlot(activeCategory, { transform: undefined })
                      }
                      className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] text-[#6E6A63] hover:text-[#B8332A] disabled:opacity-40 transition-colors"
                    >
                      <RotateCcw className="w-3 h-3" />
                      รีเซ็ต
                    </button>
                  </div>

                  {/* X / Y Position Sliders */}
                  <div className="grid grid-cols-2 gap-3">
                    <label className="space-y-1">
                      <div className="flex items-center justify-between text-[11px] text-[#5C5953]">
                        <span>ซ้าย / ขวา</span>
                        <span className="font-mono tabular-nums text-[#161615]">
                          {currentTransform.offsetX > 0 ? '+' : ''}
                          {Math.round(currentTransform.offsetX)}
                        </span>
                      </div>
                      <input
                        type="range"
                        min={TRANSFORM_LIMITS.offsetX[0]}
                        max={TRANSFORM_LIMITS.offsetX[1]}
                        step={1}
                        value={currentTransform.offsetX}
                        onChange={(e) =>
                          patchTransform({ offsetX: Number(e.target.value) })
                        }
                        className="w-full accent-[#B8332A] h-1.5 cursor-pointer"
                      />
                    </label>

                    <label className="space-y-1">
                      <div className="flex items-center justify-between text-[11px] text-[#5C5953]">
                        <span>บน / ล่าง</span>
                        <span className="font-mono tabular-nums text-[#161615]">
                          {currentTransform.offsetY > 0 ? '+' : ''}
                          {Math.round(currentTransform.offsetY)}
                        </span>
                      </div>
                      <input
                        type="range"
                        min={TRANSFORM_LIMITS.offsetY[0]}
                        max={TRANSFORM_LIMITS.offsetY[1]}
                        step={1}
                        value={currentTransform.offsetY}
                        onChange={(e) =>
                          patchTransform({ offsetY: Number(e.target.value) })
                        }
                        className="w-full accent-[#B8332A] h-1.5 cursor-pointer"
                      />
                    </label>
                  </div>

                  {/* Scale Sliders (locked uniform or independent W/H) */}
                  {lockScaleRatio ? (
                    <label className="block space-y-1">
                      <div className="flex items-center justify-between text-[11px] text-[#5C5953]">
                        <span>ขนาดรวม</span>
                        <span className="font-mono tabular-nums text-[#161615]">
                          {Math.round(currentTransform.scaleX * 100)}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={Math.round(TRANSFORM_LIMITS.scale[0] * 100)}
                        max={Math.round(TRANSFORM_LIMITS.scale[1] * 100)}
                        step={1}
                        value={Math.round(currentTransform.scaleX * 100)}
                        onChange={(e) => {
                          const s = Number(e.target.value) / 100;
                          patchTransform({ scaleX: s, scaleY: s });
                        }}
                        className="w-full accent-[#B8332A] h-1.5 cursor-pointer"
                      />
                    </label>
                  ) : (
                    <div className="grid grid-cols-2 gap-3">
                      <label className="space-y-1">
                        <div className="flex items-center justify-between text-[11px] text-[#5C5953]">
                          <span>ความกว้าง</span>
                          <span className="font-mono tabular-nums text-[#161615]">
                            {Math.round(currentTransform.scaleX * 100)}%
                          </span>
                        </div>
                        <input
                          type="range"
                          min={Math.round(TRANSFORM_LIMITS.scale[0] * 100)}
                          max={Math.round(TRANSFORM_LIMITS.scale[1] * 100)}
                          step={1}
                          value={Math.round(currentTransform.scaleX * 100)}
                          onChange={(e) =>
                            patchTransform({ scaleX: Number(e.target.value) / 100 })
                          }
                          className="w-full accent-[#B8332A] h-1.5 cursor-pointer"
                        />
                      </label>

                      <label className="space-y-1">
                        <div className="flex items-center justify-between text-[11px] text-[#5C5953]">
                          <span>ความสูง</span>
                          <span className="font-mono tabular-nums text-[#161615]">
                            {Math.round(currentTransform.scaleY * 100)}%
                          </span>
                        </div>
                        <input
                          type="range"
                          min={Math.round(TRANSFORM_LIMITS.scale[0] * 100)}
                          max={Math.round(TRANSFORM_LIMITS.scale[1] * 100)}
                          step={1}
                          value={Math.round(currentTransform.scaleY * 100)}
                          onChange={(e) =>
                            patchTransform({ scaleY: Number(e.target.value) / 100 })
                          }
                          className="w-full accent-[#B8332A] h-1.5 cursor-pointer"
                        />
                      </label>
                    </div>
                  )}

                  {/* Rotation Slider */}
                  <label className="block space-y-1">
                    <div className="flex items-center justify-between text-[11px] text-[#5C5953]">
                      <span>หมุน / เอียง</span>
                      <span className="font-mono tabular-nums text-[#161615]">
                        {(currentTransform.rotate ?? 0) > 0 ? '+' : ''}
                        {currentTransform.rotate ?? 0}°
                      </span>
                    </div>
                    <input
                      type="range"
                      min={TRANSFORM_LIMITS.rotate[0]}
                      max={TRANSFORM_LIMITS.rotate[1]}
                      step={1}
                      value={currentTransform.rotate ?? 0}
                      onChange={(e) =>
                        patchTransform({ rotate: Number(e.target.value) })
                      }
                      className="w-full accent-[#B8332A] h-1.5 cursor-pointer"
                    />
                  </label>
                </div>
              )}
            </div>

            {/* Pattern & Fabric Selectors */}
            {showPatterns && (
              <div className="space-y-3">
                <div>
                  <span className="block text-xs font-medium text-[#262523] mb-1.5">
                    ลายผ้า (Pattern)
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {PATTERN_OPTIONS.map((opt) => {
                      const active = equippedSlot.pattern === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() =>
                            onUpdateSlot(activeCategory, {
                              pattern: opt.id as PatternType,
                            })
                          }
                          className={`px-2.5 py-1 text-[11px] rounded-[2px] border transition-colors whitespace-nowrap ${
                            active
                              ? 'bg-[#161615] text-white border-[#161615] font-medium'
                              : 'bg-[#FAF9F5] text-[#4A4843] border-[#E4E0D7] hover:border-[#161615]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <span className="block text-xs font-medium text-[#262523] mb-1.5">
                    เนื้อผ้า (Fabric)
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {FABRIC_OPTIONS.map((fab) => {
                      const active =
                        (equippedSlot.fabric ?? equippedItem.fabricType) === fab.id;
                      return (
                        <button
                          key={fab.id}
                          type="button"
                          onClick={() =>
                            onUpdateSlot(activeCategory, { fabric: fab.id })
                          }
                          className={`px-2.5 py-1 text-[11px] rounded-[2px] border transition-colors whitespace-nowrap ${
                            active
                              ? 'bg-[#161615] text-white border-[#161615] font-medium'
                              : 'bg-[#FAF9F5] text-[#4A4843] border-[#E4E0D7] hover:border-[#161615]'
                          }`}
                        >
                          {fab.id}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="pb-4 border-b border-[#E7E3DA] text-xs text-[#6E6A63] space-y-1">
            <p>ตอนนี้ไม่ได้สวมใส่{meta.label} — เลือกแบบด้านล่างเพื่อลองแมตช์</p>
            {meta.replacesSlots && (
              <p className="text-[11px] text-[#78746C]">
                หมายเหตุ: เมื่อเลือกชุดชิ้นเดียว ระบบจะแทนที่เสื้อชั้นในและท่อนล่างอัตโนมัติ
              </p>
            )}
          </div>
        )}

        {/* Garment Silhouette Grid */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-[#262523]">
              แบบทั้งหมด ({items.length})
            </span>
            {meta.optional && equippedSlot === null && (
              <span className="text-xs text-[#78746C]">กำลังเว้นว่าง</span>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            {meta.optional && (
              <button
                type="button"
                onClick={() => onClearSlot(activeCategory)}
                className={`flex flex-col items-center justify-center p-3 rounded-[2px] border text-center min-h-[140px] transition-colors ${
                  equippedSlot === null
                    ? 'border-[#161615] bg-[#F6F4EE]'
                    : 'border-dashed border-[#D4CFC4] hover:border-[#161615] bg-white'
                }`}
              >
                <span className="text-sm font-medium text-[#161615]">ไม่ใส่ชิ้นนี้</span>
                <span className="text-[11px] text-[#78746C] mt-1">
                  เว้นว่าง{meta.label}
                </span>
              </button>
            )}

            {items.map((item) => {
              const isSelected = equippedSlot?.itemId === item.id;
              const previewColor = isSelected
                ? equippedSlot.color
                : item.defaultColor;
              const previewPattern = isSelected
                ? equippedSlot.pattern
                : item.defaultPattern;

              const previewFit = isSelected
                ? equippedSlot.fit ?? item.defaultFit
                : item.defaultFit;
              const previewStyling = isSelected
                ? equippedSlot.stylingState ?? item.defaultStylingState
                : item.defaultStylingState;

              return (
                <div
                  key={item.id}
                  className={`relative group rounded-[2px] border transition-all duration-150 ${
                    isSelected
                      ? 'border-[#161615] bg-[#F7F5EE]'
                      : 'border-[#E5E1D8] hover:border-[#8C877E] bg-white'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onEquipItem(activeCategory, item)}
                    className="w-full p-2.5 text-left flex flex-col h-full focus-visible:outline-2 focus-visible:outline-[#B8332A]"
                  >
                    <div className="w-full h-20 flex items-center justify-center mb-1.5">
                      <GarmentThumbnail
                        category={activeCategory}
                        silhouette={item.silhouette}
                        color={previewColor}
                        pattern={previewPattern}
                        fit={previewFit}
                        stylingState={previewStyling}
                        className="w-20 h-20 transition-transform duration-150 group-hover:-translate-y-0.5"
                      />
                    </div>
                    <p className="text-xs font-semibold text-[#161615] leading-snug line-clamp-2">
                      {item.name}
                    </p>
                    <p className="text-[11px] text-[#78746C] mt-0.5 truncate">
                      {item.fabric}
                    </p>
                  </button>

                  {item.isCustom && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteCustomItem(item.id);
                      }}
                      title="ลบชิ้นที่เพิ่มเอง"
                      aria-label={`ลบ ${item.name}`}
                      className="absolute top-2 right-2 w-7 h-7 rounded-[2px] bg-white/95 border border-[#DDD9CF] flex items-center justify-center text-[#78746C] hover:text-[#B8332A] hover:border-[#B8332A] transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
