import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Eye,
  EyeOff,
  FlipHorizontal2,
  Lock,
  Move,
  RotateCcw,
  Scaling,
  Unlock,
} from 'lucide-react';
import {
  CanvasLayerId,
  DEFAULT_LAYER_ORDER,
  HiddenLayersMap,
} from '../data/layerStack';
import {
  getSpritePlacement,
  MANNEQUIN_OPTIONS,
  MannequinId,
  resolveGarmentSprite,
  SpriteBox,
} from '../data/spriteCatalog';
import { CATEGORY_MAP } from '../data/wardrobe';
import {
  CategoryId,
  EquippedSlot,
  GarmentItem,
  GarmentTransform,
  OutfitState,
} from '../types/outfit';
import {
  BaseBodyRig,
  computeRigJoints,
  DEFAULT_RIG_POSE,
  RIG_POSE_PRESETS,
  RigPose,
  RigPoseOverlay,
} from './BaseBodyRig';
import {
  applyGarmentTransform,
  DEFAULT_GARMENT_TRANSFORM,
  GarmentTransformOverlay,
  isTransformModified,
  TRANSFORM_LIMITS,
} from './GarmentTransformOverlay';
import { TintedSprite } from './SpriteLayer';

export type CanvasEditMode = 'select' | 'pose' | 'garment';

interface OutfitFigureCanvasProps {
  outfit: OutfitState;
  wardrobe: GarmentItem[];
  activeCategory: CategoryId;
  onSelectCategory: (cat: CategoryId) => void;
  onUpdateSlot?: (cat: CategoryId, patch: Partial<EquippedSlot>) => void;
  onResetAllTransforms?: () => void;
  editMode?: CanvasEditMode;
  onChangeEditMode?: (mode: CanvasEditMode) => void;
  layerOrder?: CanvasLayerId[];
  hiddenLayers?: HiddenLayersMap;
  onToggleLayerVisibility?: (layerId: CanvasLayerId) => void;
  onSetLayerVisible?: (layerId: CanvasLayerId, visible: boolean) => void;
  svgRef?: React.RefObject<SVGSVGElement | null>;
  interactive?: boolean;
}

type SkinToneId = 'studio' | 'light' | 'medium' | 'tan';
type CameraFraming = 'full' | 'upper' | 'lower';

const SKIN_PALETTES: Record<
  SkinToneId,
  {
    label: string;
    swatch: string;
    tint: string;
  }
> = {
  studio: {
    label: 'หุ่นสตูดิโอ',
    swatch: '#EBE7DE',
    tint: '#F4F1EA',
  },
  light: {
    label: 'ผิวสว่าง',
    swatch: '#F3D6BF',
    tint: '#F5DBC6',
  },
  medium: {
    label: 'ผิวสองสี',
    swatch: '#D9AA85',
    tint: '#DFB38F',
  },
  tan: {
    label: 'ผิวแทน',
    swatch: '#AC7853',
    tint: '#B7845F',
  },
};

const CAMERA_VIEWBOXES: Record<CameraFraming, { label: string; viewBox: string }> = {
  full: { label: 'เต็มตัว', viewBox: '0 0 380 680' },
  upper: { label: 'ช่วงบน', viewBox: '45 10 290 360' },
  lower: { label: 'ช่วงล่าง', viewBox: '45 300 290 375' },
};

const SHORT_OR_SKIRT_SILHOUETTES = new Set([
  'shorts',
  'jorts',
  'athletic-shorts',
  'mini-skirt',
  'midi-skirt',
  'maxi-skirt',
  'pleated-skirt',
]);

export const OutfitFigureCanvas: React.FC<OutfitFigureCanvasProps> = ({
  outfit,
  wardrobe,
  activeCategory,
  onSelectCategory,
  onUpdateSlot,
  onResetAllTransforms,
  editMode: controlledEditMode,
  onChangeEditMode,
  layerOrder,
  hiddenLayers,
  onToggleLayerVisibility,
  onSetLayerVisible,
  svgRef,
  interactive = true,
}) => {
  const [hovered, setHovered] = useState<CategoryId | null>(null);
  const [skinTone, setSkinTone] = useState<SkinToneId>('light');
  const [rigId, setRigId] = useState<MannequinId>('rig-1');
  const [internalShowMannequin, setInternalShowMannequin] = useState<boolean>(true);
  const [camera, setCamera] = useState<CameraFraming>('full');
  const [pose, setPose] = useState<RigPose>(DEFAULT_RIG_POSE);
  const [internalEditMode, setInternalEditMode] = useState<CanvasEditMode>('select');
  const [mirrorSymmetry, setMirrorSymmetry] = useState<boolean>(true);
  const [lockAspect, setLockAspect] = useState<boolean>(true);
  const [isDraggingGarment, setIsDraggingGarment] = useState<boolean>(false);
  const [activeJoint, setActiveJoint] = useState<{ label: string; angle: number } | null>(null);

  const effectiveLayerOrder = layerOrder ?? DEFAULT_LAYER_ORDER;
  const effectiveHidden = hiddenLayers ?? {};
  const showMannequin =
    hiddenLayers !== undefined ? !effectiveHidden.body : internalShowMannequin;

  const setMannequinVisible = (visible: boolean) => {
    if (onSetLayerVisible) {
      onSetLayerVisible('body', visible);
    } else if (onToggleLayerVisibility) {
      if (visible !== showMannequin) {
        onToggleLayerVisibility('body');
      }
    } else {
      setInternalShowMannequin(visible);
    }
  };

  const toggleMannequinVisible = () => {
    if (onToggleLayerVisibility) {
      onToggleLayerVisibility('body');
    } else {
      setInternalShowMannequin((prev) => !prev);
    }
  };

  const editMode: CanvasEditMode = controlledEditMode ?? internalEditMode;
  const setEditMode = (next: CanvasEditMode) => {
    if (onChangeEditMode) {
      onChangeEditMode(next);
    } else {
      setInternalEditMode(next);
    }
    setHovered(null);
    setActiveJoint(null);
  };

  const poseEditMode = editMode === 'pose';
  const garmentEditMode = editMode === 'garment';

  const uid = React.useId().replace(/:/g, '');
  const byId = new Map(wardrobe.map((item) => [item.id, item]));
  const skin = SKIN_PALETTES[skinTone];
  const mannequin =
    MANNEQUIN_OPTIONS.find((m) => m.id === rigId) ?? MANNEQUIN_OPTIONS[0];
  const rigJoints = useMemo(() => computeRigJoints(pose, rigId), [pose, rigId]);

  const isPoseModified = useMemo(
    () =>
      (Object.keys(DEFAULT_RIG_POSE) as (keyof RigPose)[]).some(
        (key) => pose[key] !== DEFAULT_RIG_POSE[key],
      ),
    [pose],
  );

  const anyGarmentTransformed = useMemo(
    () =>
      (Object.values(outfit) as (EquippedSlot | null)[]).some((slot) =>
        isTransformModified(slot?.transform),
      ),
    [outfit],
  );

  const activeEquippedSlot = outfit[activeCategory];
  const activeTransform: GarmentTransform =
    activeEquippedSlot?.transform ?? DEFAULT_GARMENT_TRANSFORM;
  const isActiveGarmentModified = isTransformModified(activeEquippedSlot?.transform);

  // Keyboard arrow-key nudging when adjusting garments on canvas
  useEffect(() => {
    if (!interactive || !garmentEditMode || !activeEquippedSlot || !onUpdateSlot) {
      return;
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      const step = e.shiftKey ? 5 : 1;
      let dx = 0;
      let dy = 0;
      if (e.key === 'ArrowLeft') dx = -step;
      else if (e.key === 'ArrowRight') dx = step;
      else if (e.key === 'ArrowUp') dy = -step;
      else if (e.key === 'ArrowDown') dy = step;
      else return;

      e.preventDefault();
      const cur = activeEquippedSlot.transform ?? DEFAULT_GARMENT_TRANSFORM;
      const nextX = Math.max(
        TRANSFORM_LIMITS.offsetX[0],
        Math.min(TRANSFORM_LIMITS.offsetX[1], Math.round((cur.offsetX + dx) * 10) / 10),
      );
      const nextY = Math.max(
        TRANSFORM_LIMITS.offsetY[0],
        Math.min(TRANSFORM_LIMITS.offsetY[1], Math.round((cur.offsetY + dy) * 10) / 10),
      );
      onUpdateSlot(activeCategory, {
        transform: { ...cur, offsetX: nextX, offsetY: nextY },
      });
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [interactive, garmentEditMode, activeCategory, activeEquippedSlot, onUpdateSlot]);

  const getSlot = (cat: CategoryId) => {
    const slot = outfit[cat];
    if (!slot) return null;
    const item = byId.get(slot.itemId);
    if (!item) return null;
    return { ...slot, item };
  };

  const hat = getSlot('hat');
  const glasses = getSlot('glasses');
  const earrings = getSlot('earrings');
  const scarf = getSlot('scarf');
  const necklace = getSlot('necklace');
  const outer = getSlot('outer');
  const mid = getSlot('mid');
  const inner = getSlot('inner');
  const onePiece = getSlot('one_piece');
  const belt = getSlot('belt');
  const pants = getSlot('pants');
  const socks = getSlot('socks');
  const shoes = getSlot('shoes');
  const bag = getSlot('bag');
  const watch = getSlot('watch');
  const bracelet = getSlot('bracelet');
  const ring = getSlot('ring');

  const waistY =
    pants?.rise === 'High-waist'
      ? 266
      : pants?.rise === 'Low-rise'
        ? 298
        : 282;

  const isShortOrSkirt =
    pants !== null && SHORT_OR_SKIRT_SILHOUETTES.has(pants.item.silhouette);

  const pantsAboveSocks =
    !effectiveHidden.pants_fg &&
    effectiveLayerOrder.indexOf('pants_fg') < effectiveLayerOrder.indexOf('socks');
  const onePieceAboveSocks =
    !effectiveHidden.one_piece_fg &&
    effectiveLayerOrder.indexOf('one_piece_fg') < effectiveLayerOrder.indexOf('socks');

  const clipSocksAtAnkle =
    (!onePiece && pants !== null && !isShortOrSkirt && pantsAboveSocks) ||
    (onePiece !== null &&
      (onePiece.item.silhouette === 'jumpsuit' ||
        onePiece.item.silhouette === 'overalls') &&
      onePieceAboveSocks);

  const innerTucked =
    !onePiece &&
    inner !== null &&
    pants !== null &&
    inner.stylingState === 'Tucked-in';

  const slotBoxes = new Map<CategoryId, { base: SpriteBox; rendered: SpriteBox }>();

  const interactiveProps = (cat: CategoryId, shadowFilter?: string) => {
    if (!interactive) {
      return { filter: shadowFilter };
    }
    if (poseEditMode) {
      return {
        filter: shadowFilter,
        style: { pointerEvents: 'none' as const },
      };
    }
    const isHighlighted = hovered === cat && !isDraggingGarment;
    return {
      onClick: () => onSelectCategory(cat),
      onMouseEnter: () => {
        if (!isDraggingGarment) setHovered(cat);
      },
      onMouseLeave: () => setHovered(null),
      filter: isHighlighted ? `url(#${uid}-active-glow)` : shadowFilter,
      style: {
        cursor: garmentEditMode ? 'pointer' : 'pointer',
        transition: 'opacity 150ms ease',
      },
    };
  };

  const renderSlotLayer = (
    cat: CategoryId,
    slotData: NonNullable<ReturnType<typeof getSlot>> | null,
    options?: {
      layer?: 'full' | 'fg' | 'bg' | 'hood';
      shadow?: 'soft' | 'tight';
      clipTopY?: number;
      clipBottomY?: number;
      splitEarrings?: boolean;
    },
  ) => {
    if (!slotData) return null;

    const layer = options?.layer ?? 'full';
    const effectiveFit = slotData.fit ?? slotData.item.defaultFit;
    const effectiveRise = slotData.rise ?? slotData.item.defaultRise;
    const effectiveStyling =
      slotData.stylingState ?? slotData.item.defaultStylingState;

    const resolved = resolveGarmentSprite(
      cat,
      slotData.item.silhouette,
      effectiveFit,
      effectiveStyling,
    );

    if (layer === 'bg' && !resolved.bgUrl) {
      return null;
    }
    if (layer === 'hood' && !resolved.hoodUrl) {
      return null;
    }

    const urlOverride =
      layer === 'bg'
        ? resolved.bgUrl
        : layer === 'hood'
          ? resolved.hoodUrl
          : layer === 'fg'
            ? (resolved.fgUrl ?? resolved.url)
            : resolved.url;

    const baseBox = getSpritePlacement(cat, slotData.item.silhouette, resolved, {
      fit: effectiveFit,
      rise: effectiveRise,
      stylingState: effectiveStyling,
      mannequin,
      rigJoints,
    });

    const box = applyGarmentTransform(baseBox, slotData.transform);
    if (layer !== 'bg' && layer !== 'hood') {
      slotBoxes.set(cat, { base: baseBox, rendered: box });
    } else if (!slotBoxes.has(cat)) {
      slotBoxes.set(cat, { base: baseBox, rendered: box });
    }

    const shadowFilter =
      layer === 'bg'
        ? undefined
        : options?.shadow === 'soft'
          ? `url(#${uid}-ao-soft)`
          : options?.shadow === 'tight'
            ? `url(#${uid}-ao-tight)`
            : undefined;

    return (
      <g
        key={`${cat}-${layer}`}
        data-slot={cat}
        data-layer={layer}
        data-active={activeCategory === cat ? 'true' : undefined}
        {...interactiveProps(cat, shadowFilter)}
      >
        <TintedSprite
          uid={`${uid}-${cat}-${layer}`}
          sprite={resolved}
          urlOverride={urlOverride}
          x={box.x}
          y={box.y}
          w={box.w}
          h={box.h}
          rotate={box.rotate}
          fitFill={box.fitFill}
          color={slotData.color}
          pattern={slotData.pattern}
          clipTopY={options?.clipTopY}
          clipBottomY={options?.clipBottomY}
          splitEarrings={options?.splitEarrings}
        />
      </g>
    );
  };

  const renderCanvasLayer = (layerId: CanvasLayerId): React.ReactNode => {
    if (effectiveHidden[layerId]) return null;

    switch (layerId) {
      case 'bag_back':
        return bag?.item.silhouette === 'backpack'
          ? renderSlotLayer('bag', bag, { shadow: 'soft' })
          : null;
      case 'bag_front':
        return bag && bag.item.silhouette !== 'backpack'
          ? renderSlotLayer('bag', bag, { shadow: 'soft' })
          : null;
      case 'outer_bg':
        return renderSlotLayer('outer', outer, { layer: 'bg' });
      case 'mid_bg':
        return renderSlotLayer('mid', mid, { layer: 'bg' });
      case 'one_piece_bg':
        return renderSlotLayer('one_piece', onePiece, { layer: 'bg' });
      case 'inner_bg':
        return !onePiece ? renderSlotLayer('inner', inner, { layer: 'bg' }) : null;
      case 'pants_bg':
        return !onePiece ? renderSlotLayer('pants', pants, { layer: 'bg' }) : null;
      case 'hat_bg':
        return renderSlotLayer('hat', hat, { layer: 'bg' });
      case 'body':
        return (
          <BaseBodyRig
            key="layer-body"
            pose={pose}
            rigId={rigId}
            filterId={`${uid}-mannequin-tint`}
          />
        );
      case 'socks':
        return renderSlotLayer('socks', socks, {
          shadow: 'tight',
          clipTopY: clipSocksAtAnkle ? 584 : undefined,
        });
      case 'shoes':
        return renderSlotLayer('shoes', shoes, { shadow: 'tight' });
      case 'pants_fg':
        return !onePiece
          ? renderSlotLayer('pants', pants, { layer: 'fg', shadow: 'soft' })
          : null;
      case 'belt':
        return renderSlotLayer('belt', belt, { shadow: 'tight' });
      case 'watch':
        return renderSlotLayer('watch', watch, { shadow: 'tight' });
      case 'bracelet':
        return renderSlotLayer('bracelet', bracelet, { shadow: 'tight' });
      case 'ring':
        return renderSlotLayer('ring', ring, { shadow: 'tight' });
      case 'inner_fg':
        return !onePiece
          ? renderSlotLayer('inner', inner, {
              layer: 'fg',
              shadow: 'tight',
              clipBottomY: innerTucked ? waistY + 14 : undefined,
            })
          : null;
      case 'one_piece_fg':
        return renderSlotLayer('one_piece', onePiece, { layer: 'fg', shadow: 'soft' });
      case 'mid_fg':
        return renderSlotLayer('mid', mid, { layer: 'fg', shadow: 'soft' });
      case 'outer_fg':
        return renderSlotLayer('outer', outer, { layer: 'fg', shadow: 'soft' });
      case 'mid_hood':
        return renderSlotLayer('mid', mid, { layer: 'hood', shadow: 'tight' });
      case 'necklace':
        return renderSlotLayer('necklace', necklace, { shadow: 'tight' });
      case 'scarf':
        return renderSlotLayer('scarf', scarf, { shadow: 'soft' });
      case 'earrings':
        return renderSlotLayer('earrings', earrings, {
          shadow: 'tight',
          splitEarrings: true,
        });
      case 'glasses_fg':
        return renderSlotLayer('glasses', glasses, { layer: 'fg', shadow: 'tight' });
      case 'hat_fg':
        return renderSlotLayer('hat', hat, { layer: 'fg', shadow: 'soft' });
      default:
        return null;
    }
  };

  return (
    <div className="relative w-full h-full flex items-center justify-center select-none overflow-hidden">
      {/* Japanese vertical editorial caption (Tategaki) on top-right margin */}
      {interactive && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-4 right-3.5 z-10 jp-vertical font-serif text-[10px] text-[#8C877E] select-none"
        >
          融合するファッション
        </div>
      )}

      {/* Pose Editor Floating Bar when Pose Mode is active */}
      {interactive && poseEditMode && (
        <div className="absolute top-3 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-1.5 max-w-[92%]">
          <div className="flex flex-wrap items-center justify-center gap-1 bg-white/95 border border-[#161615] rounded-[2px] px-1.5 py-1 shadow-sm">
            {RIG_POSE_PRESETS.map((preset) => {
              const isCurrent = (Object.keys(preset.pose) as (keyof RigPose)[]).every(
                (k) => pose[k] === preset.pose[k],
              );
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => setPose(preset.pose)}
                  className={`px-2 py-0.5 text-[11px] rounded-[1px] transition-colors whitespace-nowrap ${
                    isCurrent
                      ? 'bg-[#161615] text-white font-medium'
                      : 'text-[#5C5953] hover:text-[#161615] hover:bg-[#F3F0E8]'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}

            <span className="h-3.5 w-px bg-[#DDD9CF] mx-0.5" aria-hidden="true" />

            <button
              type="button"
              onClick={() => setMirrorSymmetry((v) => !v)}
              title="ปรับแขน/ขาซ้ายขวาสมมาตรพร้อมกัน"
              className={`inline-flex items-center gap-1 px-2 py-0.5 text-[11px] rounded-[1px] transition-colors whitespace-nowrap ${
                mirrorSymmetry
                  ? 'bg-[#B8332A] text-white font-medium'
                  : 'text-[#5C5953] hover:text-[#161615] hover:bg-[#F3F0E8]'
              }`}
            >
              <FlipHorizontal2 className="w-3 h-3" />
              สมมาตร
            </button>

            <button
              type="button"
              onClick={() => setPose(DEFAULT_RIG_POSE)}
              title="รีเซ็ตมุมแขนและขา"
              className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] text-[#5C5953] hover:text-[#161615] hover:bg-[#F3F0E8] rounded-[1px] transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-3 h-3" />
              รีเซ็ต
            </button>

            <button
              type="button"
              onClick={() => setEditMode('select')}
              className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] bg-[#161615] text-white hover:bg-[#2B2B29] rounded-[1px] transition-colors whitespace-nowrap"
            >
              <Check className="w-3 h-3" />
              เสร็จสิ้น
            </button>
          </div>

          <div className="pointer-events-none bg-[#161615]/90 text-white text-[11px] px-2.5 py-0.5 rounded-[2px] tracking-wide whitespace-nowrap">
            {activeJoint
              ? `${activeJoint.label} · ${activeJoint.angle > 0 ? '+' : ''}${activeJoint.angle}°`
              : 'ลากจุดข้อต่อแขนหรือขาเพื่อปรับมุมให้รับกับชุด'}
          </div>
        </div>
      )}

      {/* Garment Transform Floating Bar when Garment Position/Size Mode is active */}
      {interactive && garmentEditMode && (
        <div className="absolute top-3 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-1.5 max-w-[94%]">
          <div className="flex flex-wrap items-center justify-center gap-1 bg-white/95 border border-[#161615] rounded-[2px] px-1.5 py-1 shadow-sm">
            <span className="px-1.5 py-0.5 text-[11px] font-medium text-[#161615] whitespace-nowrap">
              <span className="font-mono text-[#B8332A] mr-1">
                {CATEGORY_MAP[activeCategory].indexLabel}
              </span>
              {CATEGORY_MAP[activeCategory].label}
            </span>

            <span className="h-3.5 w-px bg-[#DDD9CF] mx-0.5" aria-hidden="true" />

            <button
              type="button"
              onClick={toggleMannequinVisible}
              title={showMannequin ? 'ซ่อนตัวหุ่นโชว์' : 'แสดงตัวหุ่นโชว์'}
              className={`inline-flex items-center gap-1 px-2 py-0.5 text-[11px] rounded-[1px] transition-colors whitespace-nowrap ${
                showMannequin
                  ? 'text-[#5C5953] hover:text-[#161615] hover:bg-[#F3F0E8]'
                  : 'bg-[#161615] text-white font-medium'
              }`}
            >
              {showMannequin ? (
                <Eye className="w-3 h-3" />
              ) : (
                <EyeOff className="w-3 h-3" />
              )}
              หุ่น
            </button>

            <button
              type="button"
              onClick={() => setLockAspect((v) => !v)}
              title="ล็อกสัดส่วนกว้าง-สูงเมื่อลากมุม"
              className={`inline-flex items-center gap-1 px-2 py-0.5 text-[11px] rounded-[1px] transition-colors whitespace-nowrap ${
                lockAspect
                  ? 'bg-[#B8332A] text-white font-medium'
                  : 'text-[#5C5953] hover:text-[#161615] hover:bg-[#F3F0E8]'
              }`}
            >
              {lockAspect ? (
                <Lock className="w-3 h-3" />
              ) : (
                <Unlock className="w-3 h-3" />
              )}
              สัดส่วน
            </button>

            {activeEquippedSlot && onUpdateSlot && (
              <button
                type="button"
                disabled={!isActiveGarmentModified}
                onClick={() =>
                  onUpdateSlot(activeCategory, { transform: undefined })
                }
                title="รีเซ็ตตำแหน่งและขนาดชิ้นที่เลือก"
                className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] text-[#5C5953] hover:text-[#161615] hover:bg-[#F3F0E8] rounded-[1px] transition-colors whitespace-nowrap disabled:opacity-40"
              >
                <RotateCcw className="w-3 h-3" />
                รีเซ็ตชิ้นนี้
              </button>
            )}

            {anyGarmentTransformed && onResetAllTransforms && (
              <button
                type="button"
                onClick={onResetAllTransforms}
                title="รีเซ็ตตำแหน่งและขนาดเสื้อผ้าทั้งหมด"
                className="px-2 py-0.5 text-[11px] text-[#B8332A] hover:bg-[#FDF2F0] rounded-[1px] transition-colors whitespace-nowrap"
              >
                รีเซ็ตทั้งหมด
              </button>
            )}

            <button
              type="button"
              onClick={() => setEditMode('select')}
              className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] bg-[#161615] text-white hover:bg-[#2B2B29] rounded-[1px] transition-colors whitespace-nowrap"
            >
              <Check className="w-3 h-3" />
              เสร็จสิ้น
            </button>
          </div>

          <div className="pointer-events-none bg-[#161615]/90 text-white text-[11px] px-2.5 py-0.5 rounded-[2px] tracking-wide whitespace-nowrap font-mono">
            {activeEquippedSlot ? (
              isDraggingGarment || isActiveGarmentModified ? (
                `X:${activeTransform.offsetX >= 0 ? '+' : ''}${activeTransform.offsetX}  Y:${activeTransform.offsetY >= 0 ? '+' : ''}${activeTransform.offsetY} · ${Math.round(activeTransform.scaleX * 100)}%×${Math.round(activeTransform.scaleY * 100)}%${activeTransform.rotate ? ` · ${activeTransform.rotate > 0 ? '+' : ''}${activeTransform.rotate}°` : ''}`
              ) : (
                <span className="font-sans">
                  ลากกรอบเพื่อย้าย · ลากมุมหรือขอบเพื่อปรับขนาด · คลิกชิ้นอื่นเพื่อสลับ
                </span>
              )
            ) : (
              <span className="font-sans">
                ยังไม่ได้สวมใส่หมวดนี้ · คลิกชิ้นชุดบนหุ่นเพื่อเลือกปรับ
              </span>
            )}
          </div>
        </div>
      )}

      {/* Hover callout label */}
      {interactive && editMode === 'select' && hovered && (
        <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 z-20 bg-[#161615]/95 text-white text-xs px-3 py-1.5 rounded-[2px] shadow-md whitespace-nowrap tracking-wide">
          {CATEGORY_MAP[hovered].indexLabel}. {CATEGORY_MAP[hovered].label}
          {getSlot(hovered)?.item.name ? ` · ${getSlot(hovered)!.item.name}` : ''}
        </div>
      )}

      {/* Top-left Mannequin Rig Switcher & Visibility Toggle */}
      {interactive && editMode === 'select' && (
        <div className="absolute top-3 left-3 z-20 flex items-center gap-1.5">
          <button
            type="button"
            onClick={toggleMannequinVisible}
            aria-pressed={showMannequin}
            title={showMannequin ? 'ซ่อนตัวหุ่นโชว์' : 'แสดงตัวหุ่นโชว์'}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] rounded-[2px] border transition-colors whitespace-nowrap ${
              showMannequin
                ? 'bg-white/95 border-[#DDD9CF] text-[#262523] hover:border-[#161615] hover:text-[#161615]'
                : 'bg-[#161615] border-[#161615] text-white font-medium hover:bg-[#2B2B29]'
            }`}
          >
            {showMannequin ? (
              <Eye className="w-3.5 h-3.5 text-[#5C5953]" />
            ) : (
              <EyeOff className="w-3.5 h-3.5 text-white" />
            )}
            <span>{showMannequin ? 'แสดงหุ่น' : 'ซ่อนหุ่นอยู่'}</span>
          </button>

          <div
            className={`inline-flex items-center gap-0.5 bg-white/95 border border-[#DDD9CF] rounded-[2px] p-0.5 transition-opacity ${
              showMannequin ? 'opacity-100' : 'opacity-60'
            }`}
            role="group"
            aria-label="เลือกรูปร่างหุ่น"
          >
            {MANNEQUIN_OPTIONS.map((opt) => {
              const active = rigId === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setRigId(opt.id);
                    if (!showMannequin) setMannequinVisible(true);
                  }}
                  title={opt.label}
                  className={`px-2 py-1 text-[11px] rounded-[1px] transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#161615] text-white font-medium'
                      : 'text-[#5C5953] hover:text-[#161615]'
                  }`}
                >
                  {opt.shortLabel}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Studio Controls: Skin Tone + Rig Pose + Garment Free Transform (bottom-left) & Camera Framing (bottom-right) */}
      {interactive && (
        <>
          <div className="absolute bottom-3 left-3 z-20 flex items-center gap-1.5 bg-white/95 border border-[#DDD9CF] rounded-[2px] px-2 py-1.5">
            {/* Skin tone swatches */}
            <div
              className={`flex items-center gap-1.5 transition-opacity ${
                showMannequin ? 'opacity-100' : 'opacity-40'
              }`}
              role="group"
              aria-label="โทนสีหุ่น"
            >
              {(Object.keys(SKIN_PALETTES) as SkinToneId[]).map((id) => {
                const p = SKIN_PALETTES[id];
                const active = skinTone === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      setSkinTone(id);
                      if (!showMannequin) setMannequinVisible(true);
                    }}
                    title={p.label}
                    aria-label={`โทนหุ่น: ${p.label}`}
                    className={`w-3.5 h-3.5 rounded-full transition-transform ${
                      active
                        ? 'ring-2 ring-[#B8332A] ring-offset-1 scale-105'
                        : 'border border-black/20 hover:scale-110'
                    }`}
                    style={{ backgroundColor: p.swatch }}
                  />
                );
              })}
            </div>

            <span className="h-3.5 w-px bg-[#DDD9CF]" aria-hidden="true" />

            {/* Rig Limb Angle Adjustment Mode Toggle */}
            <button
              type="button"
              onClick={() => {
                if (!poseEditMode && !showMannequin) {
                  setMannequinVisible(true);
                }
                setEditMode(poseEditMode ? 'select' : 'pose');
              }}
              title="ลากปรับมุมแขนและขาให้ตรงกับแขนเสื้อหรือกางเกง"
              className={`inline-flex items-center gap-1 px-1.5 sm:px-2 py-0.5 text-[11px] rounded-[1px] transition-colors whitespace-nowrap ${
                poseEditMode
                  ? 'bg-[#B8332A] text-white font-medium'
                  : 'text-[#262523] hover:text-[#161615] hover:bg-[#F3F0E8]'
              }`}
            >
              <Move className="w-3 h-3" />
              <span>ปรับแขน/ขา</span>
              {!poseEditMode && isPoseModified && (
                <span
                  className="w-1.5 h-1.5 rounded-full bg-[#B8332A]"
                  aria-label="มีการปรับท่าทางแล้ว"
                />
              )}
            </button>

            {/* Garment Free Position & Size Mode Toggle */}
            {onUpdateSlot && (
              <button
                type="button"
                onClick={() => setEditMode(garmentEditMode ? 'select' : 'garment')}
                title="ลากปรับขนาดและตำแหน่งของเสื้อผ้าได้อย่างอิสระ"
                className={`inline-flex items-center gap-1 px-1.5 sm:px-2 py-0.5 text-[11px] rounded-[1px] transition-colors whitespace-nowrap ${
                  garmentEditMode
                    ? 'bg-[#B8332A] text-white font-medium'
                    : 'text-[#262523] hover:text-[#161615] hover:bg-[#F3F0E8]'
                }`}
              >
                <Scaling className="w-3 h-3" />
                <span>ปรับชุด</span>
                {!garmentEditMode && anyGarmentTransformed && (
                  <span
                    className="w-1.5 h-1.5 rounded-full bg-[#B8332A]"
                    aria-label="มีการปรับขนาดหรือตำแหน่งเสื้อผ้าแล้ว"
                  />
                )}
              </button>
            )}
          </div>

          <div
            className="absolute bottom-3 right-3 z-20 inline-flex items-center gap-0.5 bg-white/95 border border-[#DDD9CF] rounded-[2px] p-0.5"
            role="group"
            aria-label="มุมกล้อง"
          >
            {(Object.keys(CAMERA_VIEWBOXES) as CameraFraming[]).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setCamera(mode)}
                className={`px-2.5 py-1 text-[11px] rounded-[1px] transition-colors whitespace-nowrap ${
                  camera === mode
                    ? 'bg-[#161615] text-white font-medium'
                    : 'text-[#5C5953] hover:text-[#161615]'
                }`}
              >
                {CAMERA_VIEWBOXES[mode].label}
              </button>
            ))}
          </div>
        </>
      )}

      <svg
        ref={svgRef}
        viewBox={CAMERA_VIEWBOXES[camera].viewBox}
        className="w-full h-full max-w-[420px] max-h-[650px] transition-all duration-300"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-label="ภาพจำลองการแต่งตัวด้วยชุดสไปรต์ 17 หมวด"
      >
        <defs>
          {/* Studio Cyclorama Backdrop */}
          <radialGradient id={`${uid}-cyc`} cx="50%" cy="38%" r="65%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="68%" stopColor="#FAF9F5" />
            <stop offset="100%" stopColor="#F0ECE3" />
          </radialGradient>

          <linearGradient id={`${uid}-floor`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#EFECE3" stopOpacity="0" />
            <stop offset="35%" stopColor="#E9E4D8" stopOpacity="0.65" />
            <stop offset="100%" stopColor="#E2DCCE" stopOpacity="0.95" />
          </linearGradient>

          <filter id={`${uid}-floor-blur`} x="-25%" y="-60%" width="150%" height="220%">
            <feGaussianBlur stdDeviation="4.5" />
          </filter>

          {/* Soft Depth Shadows between Garment Layers */}
          <filter id={`${uid}-ao-soft`} x="-10%" y="-10%" width="120%" height="125%">
            <feDropShadow
              dx="0"
              dy="2.5"
              stdDeviation="2.6"
              floodColor="#161615"
              floodOpacity="0.14"
            />
          </filter>

          <filter id={`${uid}-ao-tight`} x="-10%" y="-10%" width="120%" height="125%">
            <feDropShadow
              dx="0"
              dy="1.2"
              stdDeviation="1.4"
              floodColor="#161615"
              floodOpacity="0.11"
            />
          </filter>

          {/* Hover Vermilion Editorial Highlight */}
          <filter id={`${uid}-active-glow`} x="-12%" y="-12%" width="124%" height="124%">
            <feDropShadow
              dx="0"
              dy="0"
              stdDeviation="3"
              floodColor="#B8332A"
              floodOpacity="0.48"
            />
          </filter>

          {/* Mannequin Skin-Tone Multiply Tint */}
          <filter id={`${uid}-mannequin-tint`} colorInterpolationFilters="sRGB">
            <feFlood floodColor={skin.tint} result="flood" />
            <feComposite in="flood" in2="SourceAlpha" operator="in" result="tinted" />
            <feBlend in="SourceGraphic" in2="tinted" mode="multiply" />
          </filter>
        </defs>

        {/* Studio Cyclorama Backdrop & Seamless Floor Horizon */}
        <rect x="0" y="0" width="380" height="680" fill={`url(#${uid}-cyc)`} />
        <rect x="0" y="592" width="380" height="88" fill={`url(#${uid}-floor)`} />
        <line
          x1="0"
          y1="604"
          x2="380"
          y2="604"
          stroke="rgba(22,22,21,0.05)"
          strokeWidth="1"
        />

        {/* Floor Contact Shadows (subtly follow rigged foot positions) */}
        <ellipse
          cx="190"
          cy="647"
          rx="86"
          ry="11"
          fill="rgba(22,20,18,0.12)"
          filter={`url(#${uid}-floor-blur)`}
        />
        {(showMannequin || (shoes !== null && !effectiveHidden.shoes)) && (
          <>
            <ellipse
              cx={rigJoints.ankleL.x}
              cy="645"
              rx="24"
              ry="4.8"
              fill="rgba(22,20,18,0.22)"
              filter={`url(#${uid}-floor-blur)`}
            />
            <ellipse
              cx={rigJoints.ankleR.x}
              cy="645"
              rx="24"
              ry="4.8"
              fill="rgba(22,20,18,0.22)"
              filter={`url(#${uid}-floor-blur)`}
            />
          </>
        )}

        {/* =====================================================================
            DYNAMIC PHOTOSHOP-STYLE LAYER STACK (Painted Bottom -> Top)
            effectiveLayerOrder is stored Top (front) -> Bottom (back), so we
            reverse it for SVG painter's order.
           ===================================================================== */}
        {[...effectiveLayerOrder].reverse().map((layerId) => renderCanvasLayer(layerId))}

        {/* 17. Interactive Rig Joint Drag Handles (excluded from PNG export) */}
        {interactive && poseEditMode && (
          <RigPoseOverlay
            pose={pose}
            rigId={rigId}
            mirrorSymmetry={mirrorSymmetry}
            onChangePose={setPose}
            onActiveJointChange={(label, angle) =>
              setActiveJoint(label && angle !== null ? { label, angle } : null)
            }
          />
        )}

        {/* 18. Interactive Garment Position / Resize / Rotate Box (excluded from PNG export) */}
        {interactive &&
          garmentEditMode &&
          onUpdateSlot &&
          slotBoxes.has(activeCategory) && (
            <GarmentTransformOverlay
              baseBox={slotBoxes.get(activeCategory)!.base}
              renderedBox={slotBoxes.get(activeCategory)!.rendered}
              transform={activeTransform}
              lockAspect={lockAspect}
              onChangeTransform={(next) =>
                onUpdateSlot(activeCategory, {
                  transform: isTransformModified(next) ? next : undefined,
                })
              }
              onDragStateChange={setIsDraggingGarment}
            />
          )}
      </svg>
    </div>
  );
};
