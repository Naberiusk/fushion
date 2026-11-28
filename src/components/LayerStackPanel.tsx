import React, { useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  GripVertical,
  Layers,
  RotateCcw,
  User,
} from 'lucide-react';
import {
  CanvasLayerId,
  getActiveLayersForOutfit,
  HiddenLayersMap,
  isLayerOrderCustom,
} from '../data/layerStack';
import { CategoryId, GarmentItem, OutfitState } from '../types/outfit';

interface LayerStackPanelProps {
  outfit: OutfitState;
  wardrobe: GarmentItem[];
  activeCategory: CategoryId;
  layerOrder: CanvasLayerId[];
  hiddenLayers: HiddenLayersMap;
  clipUnderUpper?: boolean;
  onSelectCategory: (cat: CategoryId) => void;
  onChangeLayerOrder: (next: CanvasLayerId[]) => void;
  onToggleLayerVisibility: (layerId: CanvasLayerId) => void;
  onToggleClipUnderUpper?: () => void;
  onShowAllLayers: () => void;
  onResetLayerStack: () => void;
}

export const LayerStackPanel: React.FC<LayerStackPanelProps> = ({
  outfit,
  wardrobe,
  activeCategory,
  layerOrder,
  hiddenLayers,
  clipUnderUpper = true,
  onSelectCategory,
  onChangeLayerOrder,
  onToggleLayerVisibility,
  onToggleClipUnderUpper,
  onShowAllLayers,
  onResetLayerStack,
}) => {
  const [draggedId, setDraggedId] = useState<CanvasLayerId | null>(null);
  const [dropTarget, setDropTarget] = useState<{
    id: CanvasLayerId;
    position: 'before' | 'after';
  } | null>(null);
  const [showBgLayers, setShowBgLayers] = useState<boolean>(true);

  const allActiveLayers = useMemo(
    () => getActiveLayersForOutfit(layerOrder, outfit, wardrobe),
    [layerOrder, outfit, wardrobe],
  );

  const visibleListLayers = useMemo(
    () =>
      showBgLayers
        ? allActiveLayers
        : allActiveLayers.filter((entry) => entry.meta.slice !== 'bg'),
    [allActiveLayers, showBgLayers],
  );

  const hiddenCount = allActiveLayers.filter((e) => hiddenLayers[e.id]).length;
  const isCustomOrder = isLayerOrderCustom(layerOrder);

  const moveLayerRelativeTo = (
    sourceId: CanvasLayerId,
    targetId: CanvasLayerId,
    position: 'before' | 'after',
  ) => {
    if (sourceId === targetId) return;
    const without = layerOrder.filter((id) => id !== sourceId);
    const targetIdx = without.indexOf(targetId);
    if (targetIdx === -1) return;
    const insertIdx = position === 'before' ? targetIdx : targetIdx + 1;
    const next = [...without];
    next.splice(insertIdx, 0, sourceId);
    onChangeLayerOrder(next);
  };

  const nudgeLayer = (layerId: CanvasLayerId, direction: 'up' | 'down') => {
    const visibleIdx = visibleListLayers.findIndex((e) => e.id === layerId);
    if (visibleIdx === -1) return;
    const neighborIdx = direction === 'up' ? visibleIdx - 1 : visibleIdx + 1;
    if (neighborIdx < 0 || neighborIdx >= visibleListLayers.length) return;
    const neighborId = visibleListLayers[neighborIdx].id;
    moveLayerRelativeTo(layerId, neighborId, direction === 'up' ? 'before' : 'after');
  };

  return (
    <div className="flex flex-col flex-1 min-h-0 overflow-hidden">
      {/* Toolbar Header */}
      <div className="px-3.5 py-2.5 border-b border-[#E7E3DA] bg-[#FCFBF8] flex items-center justify-between gap-2 shrink-0">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5 text-[#B8332A] shrink-0" />
            <span className="text-xs font-semibold text-[#161615]">
              ลำดับชั้น ({allActiveLayers.length})
            </span>
            {hiddenCount > 0 && (
              <span className="text-[10px] text-[#B8332A] font-medium tabular-nums">
                · ซ่อน {hiddenCount}
              </span>
            )}
          </div>
          <p className="text-[10px] text-[#78746C] mt-0.5">
            บนสุด = หน้าสุด · ลากสลับหรือกดลูกศรได้อิสระ
          </p>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {hiddenCount > 0 && (
            <button
              type="button"
              onClick={onShowAllLayers}
              title="แสดงเลเยอร์ที่ซ่อนอยู่ทั้งหมด"
              className="px-2 py-1 text-[10px] font-medium text-[#262523] bg-white border border-[#DDD9CF] hover:border-[#161615] rounded-[2px] transition-colors whitespace-nowrap"
            >
              แสดงทั้งหมด
            </button>
          )}
          {(isCustomOrder || hiddenCount > 0) && (
            <button
              type="button"
              onClick={onResetLayerStack}
              title="รีเซ็ตลำดับเลเยอร์และการแสดงผลเป็นค่าเริ่มต้น"
              className="inline-flex items-center gap-1 px-2 py-1 text-[10px] font-medium text-[#5C5953] bg-white border border-[#DDD9CF] hover:border-[#B8332A] hover:text-[#B8332A] rounded-[2px] transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-3 h-3" />
              รีเซ็ต
            </button>
          )}
        </div>
      </div>

      {/* Sub-filter & Clipping Options Bar */}
      <div className="px-3.5 py-2 bg-[#F6F4EE] border-b border-[#ECE8DF] flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 shrink-0">
        {onToggleClipUnderUpper ? (
          <label
            title="ตัดเฉพาะขอบซ้าย-ขวาตั้งแต่แนวไหล่ลงไปไม่ให้เสื้อชั้นล่างโผล่เลยเสื้อชั้นบน (ช่วงคอ/หัวขึ้นไปและชายเสื้อด้านล่างปล่อยผ่านตามปกติ)"
            className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#262523] cursor-pointer select-none"
          >
            <input
              type="checkbox"
              checked={clipUnderUpper}
              onChange={onToggleClipUnderUpper}
              className="w-3 h-3 accent-[#B8332A] rounded-[1px]"
            />
            <span>กันทะลุซ้าย-ขวา</span>
          </label>
        ) : (
          <span className="text-[10px] font-mono tracking-wider text-[#78746C]">
            FRONT ↑ · BACK ↓
          </span>
        )}
        <label className="inline-flex items-center gap-1.5 text-[11px] text-[#5C5953] cursor-pointer select-none">
          <input
            type="checkbox"
            checked={showBgLayers}
            onChange={(e) => setShowBgLayers(e.target.checked)}
            className="w-3 h-3 accent-[#161615] rounded-[1px]"
          />
          <span>ชิ้นหลัง (BG)</span>
        </label>
      </div>

      {/* Photoshop-style Draggable Layer List */}
      <div className="overflow-y-auto thin-scroll flex-1 divide-y divide-[#F0EDE5]">
        {visibleListLayers.map((entry, idx) => {
          const isHidden = !!hiddenLayers[entry.id];
          const isBody = entry.id === 'body';
          const isSelected = !isBody && activeCategory === entry.meta.category;
          const isDragging = draggedId === entry.id;
          const isDropBefore =
            dropTarget?.id === entry.id && dropTarget.position === 'before';
          const isDropAfter =
            dropTarget?.id === entry.id && dropTarget.position === 'after';

          const badgeStyle =
            entry.meta.badge === 'BODY'
              ? 'bg-[#161615] text-white'
              : entry.meta.badge === 'HOOD'
                ? 'bg-[#B8332A] text-white'
                : entry.meta.badge === 'BG'
                  ? 'bg-[#ECE8DF] text-[#5C5953]'
                  : 'bg-[#F4F1EA] text-[#262523] border border-[#DDD9CF]';

          return (
            <div
              key={entry.id}
              draggable
              onDragStart={(e) => {
                setDraggedId(entry.id);
                e.dataTransfer.effectAllowed = 'move';
                e.dataTransfer.setData('text/plain', entry.id);
              }}
              onDragOver={(e) => {
                e.preventDefault();
                e.dataTransfer.dropEffect = 'move';
                if (!draggedId || draggedId === entry.id) return;
                const rect = e.currentTarget.getBoundingClientRect();
                const midpoint = rect.top + rect.height / 2;
                const pos = e.clientY < midpoint ? 'before' : 'after';
                setDropTarget({ id: entry.id, position: pos });
              }}
              onDragLeave={() => {
                if (dropTarget?.id === entry.id) {
                  setDropTarget(null);
                }
              }}
              onDrop={(e) => {
                e.preventDefault();
                const sourceId =
                  draggedId ?? (e.dataTransfer.getData('text/plain') as CanvasLayerId);
                if (sourceId && dropTarget) {
                  moveLayerRelativeTo(sourceId, entry.id, dropTarget.position);
                }
                setDraggedId(null);
                setDropTarget(null);
              }}
              onDragEnd={() => {
                setDraggedId(null);
                setDropTarget(null);
              }}
              className={`group relative flex items-center gap-1.5 px-2.5 py-2 transition-colors select-none ${
                isBody
                  ? 'bg-[#F7F4EC] border-y border-[#E2DDD1]'
                  : isSelected
                    ? 'bg-[#F4F1EA]'
                    : 'bg-white hover:bg-[#FAF8F3]'
              } ${isDragging ? 'opacity-40' : ''} ${isHidden ? 'opacity-50' : ''}`}
            >
              {/* Vermilion Photoshop Drop Insertion Line */}
              {isDropBefore && (
                <div className="pointer-events-none absolute top-0 left-0 right-0 h-[2px] bg-[#B8332A] z-10" />
              )}
              {isDropAfter && (
                <div className="pointer-events-none absolute bottom-0 left-0 right-0 h-[2px] bg-[#B8332A] z-10" />
              )}

              {/* Eye Visibility Toggle */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleLayerVisibility(entry.id);
                }}
                title={isHidden ? `แสดง ${entry.meta.label}` : `ซ่อน ${entry.meta.label}`}
                aria-label={isHidden ? `แสดง ${entry.meta.label}` : `ซ่อน ${entry.meta.label}`}
                aria-pressed={!isHidden}
                className={`w-6 h-6 rounded-[2px] flex items-center justify-center shrink-0 transition-colors ${
                  isHidden
                    ? 'text-[#B5B0A6] hover:text-[#161615] hover:bg-[#ECE8DF]'
                    : 'text-[#262523] hover:text-[#B8332A] hover:bg-[#F3EEE4]'
                }`}
              >
                {isHidden ? (
                  <EyeOff className="w-3.5 h-3.5" />
                ) : (
                  <Eye className="w-3.5 h-3.5" />
                )}
              </button>

              {/* Drag Grip Handle */}
              <span
                className="text-[#B5B0A6] group-hover:text-[#5C5953] cursor-grab active:cursor-grabbing shrink-0"
                title="ลากเพื่อสลับลำดับเลเยอร์"
                aria-hidden="true"
              >
                <GripVertical className="w-3.5 h-3.5" />
              </span>

              {/* Clickable Layer Body */}
              <button
                type="button"
                onClick={() => {
                  if (!isBody) {
                    onSelectCategory(entry.meta.category as CategoryId);
                  }
                }}
                className="flex-1 min-w-0 flex items-center gap-2 text-left py-0.5 focus-visible:outline-2 focus-visible:outline-[#B8332A]"
              >
                {isBody ? (
                  <span className="w-4 h-4 rounded-[2px] bg-[#161615] text-white flex items-center justify-center shrink-0">
                    <User className="w-2.5 h-2.5" />
                  </span>
                ) : (
                  <span
                    className="w-3.5 h-3.5 rounded-full shrink-0 border border-black/15"
                    style={{ backgroundColor: entry.color ?? '#FFFFFF' }}
                  />
                )}

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span
                      className={`text-xs truncate ${
                        isHidden
                          ? 'line-through text-[#8C877E]'
                          : isSelected || isBody
                            ? 'font-semibold text-[#161615]'
                            : 'font-medium text-[#2B2926]'
                      }`}
                    >
                      {entry.meta.label}
                    </span>
                    {entry.meta.badge && (
                      <span
                        className={`px-1 py-px text-[9px] font-mono tracking-wider rounded-[1px] shrink-0 leading-tight ${badgeStyle}`}
                      >
                        {entry.meta.badge}
                      </span>
                    )}
                  </div>
                  <p className="text-[10px] text-[#78746C] truncate">
                    {entry.itemName}
                  </p>
                </div>
              </button>

              {/* Precision 1-step Up / Down Buttons */}
              <div className="flex items-center gap-0.5 shrink-0 opacity-70 group-hover:opacity-100 transition-opacity">
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={(e) => {
                    e.stopPropagation();
                    nudgeLayer(entry.id, 'up');
                  }}
                  title="ย้ายขึ้นด้านหน้า 1 ชั้น"
                  aria-label={`ย้าย ${entry.meta.label} ขึ้น 1 ชั้น`}
                  className="w-5 h-6 rounded-[2px] flex items-center justify-center text-[#5C5953] hover:text-[#161615] hover:bg-[#ECE8DF] disabled:opacity-25 disabled:pointer-events-none"
                >
                  <ChevronUp className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  disabled={idx === visibleListLayers.length - 1}
                  onClick={(e) => {
                    e.stopPropagation();
                    nudgeLayer(entry.id, 'down');
                  }}
                  title="ย้ายลงด้านหลัง 1 ชั้น"
                  aria-label={`ย้าย ${entry.meta.label} ลง 1 ชั้น`}
                  className="w-5 h-6 rounded-[2px] flex items-center justify-center text-[#5C5953] hover:text-[#161615] hover:bg-[#ECE8DF] disabled:opacity-25 disabled:pointer-events-none"
                >
                  <ChevronDown className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
