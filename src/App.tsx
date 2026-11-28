import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Download,
  Layers,
  LayoutGrid,
  RotateCcw,
  Shuffle,
  User,
} from 'lucide-react';
import { AddCustomItemModal } from './components/AddCustomItemModal';
import { CategoryRail } from './components/CategoryRail';
import { CuratedPresetsView } from './components/CuratedPresetsView';
import { FlatLayCanvas } from './components/FlatLayCanvas';
import { HarmonySummaryBar } from './components/HarmonySummaryBar';
import { LayerStackPanel } from './components/LayerStackPanel';
import {
  CanvasEditMode,
  OutfitFigureCanvas,
} from './components/OutfitFigureCanvas';
import { SaveLookModal } from './components/SaveLookModal';
import { SavedLookbookView } from './components/SavedLookbookView';
import { WardrobePanel } from './components/WardrobePanel';
import {
  CanvasLayerId,
  DEFAULT_LAYER_ORDER,
  getActiveLayersForOutfit,
  HiddenLayersMap,
  isLayerOrderCustom,
  normalizeLayerOrder,
} from './data/layerStack';
import {
  CATEGORIES,
  CATEGORY_MAP,
  DEFAULT_WARDROBE,
  EMPTY_OUTFIT_SLOTS,
  INITIAL_LOCKS,
  INITIAL_OUTFIT,
} from './data/wardrobe';
import {
  CategoryId,
  EquippedSlot,
  GarmentItem,
  LockedSlots,
  MatchHarmonyMode,
  OutfitState,
  SavedLook,
} from './types/outfit';
import { generateSmartMatch } from './utils/colorHarmony';
import { exportLookboardPng } from './utils/exportLookboard';

type AppTab = 'studio' | 'presets' | 'lookbook';
type CanvasViewMode = 'figure' | 'flatlay';
type LeftPanelTab = 'categories' | 'layers';

const STORAGE_KEYS = {
  OUTFIT: 'fushion_current_outfit_v1',
  LOOKS: 'fushion_saved_looks_v1',
  CUSTOM_ITEMS: 'fushion_custom_wardrobe_v1',
  LAYER_ORDER: 'fushion_layer_order_v1',
  HIDDEN_LAYERS: 'fushion_hidden_layers_v1',
  CLIP_UNDER_UPPER: 'fushion_clip_under_upper_v1',
};

const LEGACY_KEYS = {
  OUTFIT: 'tangtua_current_outfit_v1',
  LOOKS: 'tangtua_saved_looks_v1',
  CUSTOM_ITEMS: 'tangtua_custom_wardrobe_v1',
};

const HARMONY_MODES: { id: MatchHarmonyMode; label: string }[] = [
  { id: 'balanced', label: 'สมดุล (Neutral)' },
  { id: 'earthtone', label: 'เอิร์ธโทน (Earth Tone)' },
  { id: 'monochrome', label: 'โมโนโครม (Monochrome)' },
  { id: 'pastel', label: 'พาสเทล (Pastel)' },
  { id: 'vivid', label: 'สีสด (Vivid)' },
  { id: 'dark', label: 'โทนเข้ม (Dark / Moody)' },
  { id: 'contrast', label: 'ตัดสีเด่น (Contrast)' },
];

function normalizeOutfit(raw: Partial<OutfitState> | null | undefined): OutfitState {
  if (!raw || typeof raw !== 'object') return INITIAL_OUTFIT;
  return {
    ...EMPTY_OUTFIT_SLOTS,
    ...raw,
  };
}

function safeLoad<T>(key: string, legacyKey: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key) ?? localStorage.getItem(legacyKey);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('studio');
  const [canvasMode, setCanvasMode] = useState<CanvasViewMode>('figure');
  const [canvasEditMode, setCanvasEditMode] = useState<CanvasEditMode>('select');
  const [leftPanelTab, setLeftPanelTab] = useState<LeftPanelTab>('categories');
  const [mobileLayersOpen, setMobileLayersOpen] = useState<boolean>(false);
  const [activeCategory, setActiveCategory] = useState<CategoryId>('outer');
  const [matchMode, setMatchMode] = useState<MatchHarmonyMode>('balanced');

  const [customItems, setCustomItems] = useState<GarmentItem[]>(() =>
    safeLoad<GarmentItem[]>(STORAGE_KEYS.CUSTOM_ITEMS, LEGACY_KEYS.CUSTOM_ITEMS, []),
  );
  const [outfit, setOutfit] = useState<OutfitState>(() =>
    normalizeOutfit(
      safeLoad<Partial<OutfitState>>(
        STORAGE_KEYS.OUTFIT,
        LEGACY_KEYS.OUTFIT,
        INITIAL_OUTFIT,
      ),
    ),
  );
  const [layerOrder, setLayerOrder] = useState<CanvasLayerId[]>(() =>
    normalizeLayerOrder(
      safeLoad<unknown>(STORAGE_KEYS.LAYER_ORDER, '', DEFAULT_LAYER_ORDER),
    ),
  );
  const [hiddenLayers, setHiddenLayers] = useState<HiddenLayersMap>(() =>
    safeLoad<HiddenLayersMap>(STORAGE_KEYS.HIDDEN_LAYERS, '', {}),
  );
  const [clipUnderUpper, setClipUnderUpper] = useState<boolean>(() =>
    safeLoad<boolean>(STORAGE_KEYS.CLIP_UNDER_UPPER, '', true),
  );
  const [locks, setLocks] = useState<LockedSlots>(INITIAL_LOCKS);
  const [savedLooks, setSavedLooks] = useState<SavedLook[]>(() =>
    safeLoad<SavedLook[]>(STORAGE_KEYS.LOOKS, LEGACY_KEYS.LOOKS, []).map((l) => ({
      ...l,
      outfit: normalizeOutfit(l.outfit),
    })),
  );

  const [currentLookTitle, setCurrentLookTitle] = useState<string>('ชุดแมตช์ประจำวัน');
  const [isSaveModalOpen, setIsSaveModalOpen] = useState(false);
  const [customModalCategory, setCustomModalCategory] = useState<CategoryId | null>(
    null,
  );
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);

  const figureSvgRef = useRef<SVGSVGElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const wardrobe = useMemo(
    () => [...customItems, ...DEFAULT_WARDROBE],
    [customItems],
  );

  const activeCanvasLayers = useMemo(
    () => getActiveLayersForOutfit(layerOrder, outfit, wardrobe),
    [layerOrder, outfit, wardrobe],
  );
  const hiddenLayerCount = useMemo(
    () => activeCanvasLayers.filter((entry) => hiddenLayers[entry.id]).length,
    [activeCanvasLayers, hiddenLayers],
  );
  const hasCustomLayering = useMemo(
    () => isLayerOrderCustom(layerOrder) || hiddenLayerCount > 0,
    [layerOrder, hiddenLayerCount],
  );

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.OUTFIT, JSON.stringify(outfit));
    } catch {
      // Ignore storage quota issues
    }
  }, [outfit]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.LOOKS, JSON.stringify(savedLooks));
    } catch {
      // Ignore storage quota issues
    }
  }, [savedLooks]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEYS.CUSTOM_ITEMS,
        JSON.stringify(customItems),
      );
    } catch {
      // Ignore storage quota issues
    }
  }, [customItems]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.LAYER_ORDER, JSON.stringify(layerOrder));
    } catch {
      // Ignore storage quota issues
    }
  }, [layerOrder]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEYS.HIDDEN_LAYERS,
        JSON.stringify(hiddenLayers),
      );
    } catch {
      // Ignore storage quota issues
    }
  }, [hiddenLayers]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEYS.CLIP_UNDER_UPPER,
        JSON.stringify(clipUnderUpper),
      );
    } catch {
      // Ignore storage quota issues
    }
  }, [clipUnderUpper]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 2600);
  };

  const handleEquipItem = (cat: CategoryId, item: GarmentItem) => {
    setOutfit((prev) => {
      const sameItem = prev[cat]?.itemId === item.id;
      const nextSlot: EquippedSlot = {
        itemId: item.id,
        color: sameItem ? prev[cat]!.color : item.defaultColor,
        pattern: sameItem ? prev[cat]!.pattern : item.defaultPattern,
        fit: sameItem ? prev[cat]!.fit : item.defaultFit,
        rise: sameItem ? prev[cat]!.rise : item.defaultRise,
        fabric: sameItem ? prev[cat]!.fabric : item.fabricType,
        stylingState: sameItem
          ? prev[cat]!.stylingState
          : item.defaultStylingState,
        transform: sameItem
          ? prev[cat]!.transform
          : cat === 'shoes' && prev.shoes?.transform?.pairSpread
            ? {
                offsetX: 0,
                offsetY: 0,
                scaleX: 1,
                scaleY: 1,
                rotate: 0,
                pairSpread: prev.shoes.transform.pairSpread,
              }
            : undefined,
      };

      const next: OutfitState = { ...prev, [cat]: nextSlot };
      const meta = CATEGORY_MAP[cat];

      if (meta.replacesSlots) {
        meta.replacesSlots.forEach((slotToClear) => {
          next[slotToClear] = null;
        });
      }

      if ((cat === 'inner' || cat === 'pants') && prev.one_piece !== null) {
        next.one_piece = null;
        if (cat === 'inner' && !next.pants) {
          next.pants = {
            itemId: 'pants-selvedge-denim',
            color: '#233249',
            pattern: 'denim',
            fit: 'Straight',
            rise: 'Mid-rise',
          };
        }
        if (cat === 'pants' && !next.inner) {
          next.inner = {
            itemId: 'inner-crew-tee',
            color: '#FFFFFF',
            pattern: 'solid',
            fit: 'Regular / Standard',
            stylingState: 'Untucked',
          };
        }
      }

      return next;
    });

    if (cat === 'one_piece') {
      showToast('สวมชุดชิ้นเดียว (แทนที่เสื้อชั้นในและท่อนล่างอัตโนมัติ)');
    }
  };

  const handleUpdateSlot = (cat: CategoryId, patch: Partial<EquippedSlot>) => {
    setOutfit((prev) => {
      const slot = prev[cat];
      if (!slot) return prev;
      return {
        ...prev,
        [cat]: { ...slot, ...patch },
      };
    });
  };

  const handleResetAllTransforms = () => {
    setOutfit((prev) => {
      const next = { ...prev };
      CATEGORIES.forEach((cat) => {
        const slot = next[cat.id];
        if (slot?.transform) {
          next[cat.id] = { ...slot, transform: undefined };
        }
      });
      return next;
    });
    showToast('รีเซ็ตขนาดและตำแหน่งเสื้อผ้าทั้งหมดแล้ว');
  };

  const handleClearSlot = (cat: CategoryId) => {
    setOutfit((prev) => {
      const next: OutfitState = { ...prev, [cat]: null };
      if (cat === 'one_piece') {
        if (!next.inner) {
          next.inner = {
            itemId: 'inner-crew-tee',
            color: '#FFFFFF',
            pattern: 'solid',
            fit: 'Regular / Standard',
            stylingState: 'Untucked',
          };
        }
        if (!next.pants) {
          next.pants = {
            itemId: 'pants-selvedge-denim',
            color: '#233249',
            pattern: 'denim',
            fit: 'Straight',
            rise: 'Mid-rise',
          };
        }
      }
      return next;
    });
  };

  const handleToggleLock = (cat: CategoryId) => {
    setLocks((prev) => ({
      ...prev,
      [cat]: !prev[cat],
    }));
  };

  const handleToggleLayerVisibility = (layerId: CanvasLayerId) => {
    setHiddenLayers((prev) => {
      const next = { ...prev };
      if (next[layerId]) {
        delete next[layerId];
      } else {
        next[layerId] = true;
      }
      return next;
    });
  };

  const handleSetLayerVisible = (layerId: CanvasLayerId, visible: boolean) => {
    setHiddenLayers((prev) => {
      const currentlyHidden = Boolean(prev[layerId]);
      if (visible && !currentlyHidden) return prev;
      if (!visible && currentlyHidden) return prev;
      const next = { ...prev };
      if (visible) {
        delete next[layerId];
      } else {
        next[layerId] = true;
      }
      return next;
    });
  };

  const handleShowAllLayers = () => {
    setHiddenLayers({});
    showToast('แสดงเลเยอร์ทั้งหมดแล้ว');
  };

  const handleResetLayerStack = () => {
    setLayerOrder([...DEFAULT_LAYER_ORDER]);
    setHiddenLayers({});
    setClipUnderUpper(true);
    showToast('รีเซ็ตลำดับและการแสดงผลเลเยอร์เป็นค่าเริ่มต้นแล้ว');
  };

  const handleToggleClipUnderUpper = () => {
    setClipUnderUpper((prev) => {
      const next = !prev;
      showToast(
        next
          ? 'เปิดโหมดกันเสื้อทะลุขอบซ้าย-ขวาแล้ว'
          : 'ปิดโหมดกันทะลุซ้าย-ขวา (แสดงขอบเสื้อเต็มทุกด้าน)',
      );
      return next;
    });
  };

  const handleSmartShuffle = () => {
    const next = generateSmartMatch(outfit, locks, wardrobe, matchMode);
    setOutfit(next);
    const lockedCount = CATEGORIES.filter((c) => locks[c.id]).length;
    showToast(
      lockedCount > 0
        ? `สุ่มแมตช์ใหม่โดยคงชิ้นที่ล็อกไว้ ${lockedCount} ชิ้น`
        : 'สุ่มแมตช์ชุดใหม่เรียบร้อย',
    );
  };

  const handleResetToMinimalBase = () => {
    setOutfit({
      ...EMPTY_OUTFIT_SLOTS,
      inner: {
        itemId: 'inner-crew-tee',
        color: '#FFFFFF',
        pattern: 'solid',
        fit: 'Regular / Standard',
        stylingState: 'Untucked',
      },
      pants: {
        itemId: 'pants-selvedge-denim',
        color: '#233249',
        pattern: 'denim',
        fit: 'Straight',
        rise: 'Mid-rise',
      },
      socks: {
        itemId: 'socks-ribbed-crew',
        color: '#F7F5F0',
        pattern: 'ribbed',
        fit: 'Standard',
      },
      shoes: {
        itemId: 'shoes-minimal-sneaker',
        color: '#FFFFFF',
        pattern: 'solid',
        fit: 'Standard',
      },
    });
    setLocks(INITIAL_LOCKS);
    setLayerOrder([...DEFAULT_LAYER_ORDER]);
    setHiddenLayers({});
    setCurrentLookTitle('ชุดพื้นฐานใหม่');
    showToast('รีเซ็ตเป็นชุดพื้นฐานเรียบร้อย');
  };

  const handleApplyOutfit = (nextOutfit: OutfitState, title: string) => {
    setOutfit(normalizeOutfit(nextOutfit));
    setCurrentLookTitle(title);
    setActiveTab('studio');
    showToast(`โหลดลุค "${title}" เข้าสตูดิโอแล้ว`);
  };

  const handleSaveLook = (name: string, occasion: string, note: string) => {
    const newLook: SavedLook = {
      id: `look-${Date.now()}`,
      name,
      occasion,
      note: note || undefined,
      createdAt: new Date().toISOString(),
      outfit: JSON.parse(JSON.stringify(outfit)) as OutfitState,
    };
    setSavedLooks((prev) => [newLook, ...prev]);
    setCurrentLookTitle(name);
    showToast(`บันทึกลุค "${name}" ลงสมุดลุคแล้ว`);
  };

  const handleDeleteLook = (id: string) => {
    setSavedLooks((prev) => prev.filter((l) => l.id !== id));
    showToast('ลบลุคออกจากสมุดลุคแล้ว');
  };

  const handleAddCustomItem = (item: GarmentItem) => {
    setCustomItems((prev) => [item, ...prev]);
    handleEquipItem(item.category, item);
    showToast(`เพิ่ม "${item.name}" และสวมใส่บนหุ่นแล้ว`);
  };

  const handleDeleteCustomItem = (itemId: string) => {
    const target = customItems.find((i) => i.id === itemId);
    setCustomItems((prev) => prev.filter((i) => i.id !== itemId));
    if (target && outfit[target.category]?.itemId === itemId) {
      const fallback = DEFAULT_WARDROBE.find(
        (i) => i.category === target.category,
      );
      setOutfit((prev) => ({
        ...prev,
        [target.category]: fallback
          ? {
              itemId: fallback.id,
              color: fallback.defaultColor,
              pattern: fallback.defaultPattern,
              fit: fallback.defaultFit,
              rise: fallback.defaultRise,
              fabric: fallback.fabricType,
              stylingState: fallback.defaultStylingState,
            }
          : null,
      }));
    }
    showToast('ลบชิ้นเสื้อผ้าที่เพิ่มเองแล้ว');
  };

  const handleExportPng = async () => {
    if (canvasMode !== 'figure') {
      setCanvasMode('figure');
      showToast('สลับเป็นโหมดสวมใส่เพื่อสร้างภาพ PNG กรุณากดอีกครั้ง');
      return;
    }
    setIsExporting(true);
    try {
      const ok = await exportLookboardPng(
        figureSvgRef.current,
        currentLookTitle,
        outfit,
        wardrobe,
      );
      if (ok) {
        showToast('ดาวน์โหลดภาพ fu-shi-on Lookboard PNG เรียบร้อย');
      } else {
        showToast('ไม่สามารถสร้างภาพได้ในขณะนี้');
      }
    } finally {
      setIsExporting(false);
    }
  };

  const activeItems = useMemo(
    () => wardrobe.filter((item) => item.category === activeCategory),
    [wardrobe, activeCategory],
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F5] text-[#161615]">
      {/* Strict 3-Zone Top Bar Contract — Japanese Editorial Header */}
      <header className="sticky top-0 z-30 bg-[#FAF9F5]/95 backdrop-blur-xs border-b border-[#161615]/14">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Wordmark in Shippori Mincho + crisp editorial BETA badge */}
          <button
            type="button"
            onClick={() => setActiveTab('studio')}
            title="fu-shi-on (Beta — อยู่ระหว่างการพัฒนา)"
            className="inline-flex items-center gap-2 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#B8332A]"
          >
            <span className="font-serif text-2xl font-semibold tracking-[0.12em] text-[#161615]">
              fu-shi-on
            </span>
            <span
              aria-label="เวอร์ชัน Beta อยู่ระหว่างการพัฒนา"
              className="px-1.5 py-0.5 text-[10px] font-mono font-medium uppercase tracking-[0.14em] text-[#B8332A] bg-[#FAF0EE] border border-[#B8332A]/45 rounded-[2px] leading-none"
            >
              BETA
            </span>
          </button>

          {/* Zone 2: Clean single-line text navigation links with vermilion active underline */}
          <nav
            aria-label="เมนูหลัก"
            className="flex items-center gap-6 sm:gap-9 text-sm"
          >
            <button
              type="button"
              onClick={() => setActiveTab('studio')}
              className={`py-1.5 transition-colors whitespace-nowrap shrink-0 border-b-[1.5px] ${
                activeTab === 'studio'
                  ? 'text-[#161615] font-semibold border-[#B8332A]'
                  : 'text-[#66635D] border-transparent hover:text-[#161615]'
              }`}
            >
              สตูดิโอแมตช์
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('presets')}
              className={`py-1.5 transition-colors whitespace-nowrap shrink-0 border-b-[1.5px] ${
                activeTab === 'presets'
                  ? 'text-[#161615] font-semibold border-[#B8332A]'
                  : 'text-[#66635D] border-transparent hover:text-[#161615]'
              }`}
            >
              ลุคแนะนำ
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('lookbook')}
              className={`py-1.5 transition-colors whitespace-nowrap shrink-0 border-b-[1.5px] tabular-nums ${
                activeTab === 'lookbook'
                  ? 'text-[#161615] font-semibold border-[#B8332A]'
                  : 'text-[#66635D] border-transparent hover:text-[#161615]'
              }`}
            >
              สมุดลุค ({savedLooks.length})
            </button>
          </nav>

          {/* Zone 3: Single sharp primary action */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => setIsSaveModalOpen(true)}
              className="px-4 py-2 text-xs font-medium tracking-wide text-white bg-[#161615] hover:bg-[#B8332A] rounded-[2px] transition-colors whitespace-nowrap shrink-0"
            >
              บันทึกลุค
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-10 py-7">
        {activeTab === 'studio' && (
          <div className="space-y-6">
            {/* Editorial Japanese Workspace Header & Controls */}
            <div className="pb-4 border-b border-[#DDD9CF] flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-xs text-[#78746C]">
                  <span className="font-serif tracking-widest text-[#B8332A]">
                    コーディネート
                  </span>
                  <span aria-hidden="true">/</span>
                  <span>Fusion the fashion · 17 หมวด</span>
                </div>
                <h1 className="font-serif text-2xl sm:text-[26px] font-semibold text-[#161615] tracking-tight mt-1">
                  สตูดิโอจัดชุดและผสมผสานสไตล์
                </h1>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {/* Canvas View Switcher */}
                <div
                  className="inline-flex items-center p-0.5 bg-[#EFECE5] border border-[#DDD9CF] rounded-[2px]"
                  role="tablist"
                  aria-label="มุมมองชุด"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={canvasMode === 'figure'}
                    onClick={() => setCanvasMode('figure')}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-[1px] transition-colors whitespace-nowrap ${
                      canvasMode === 'figure'
                        ? 'bg-white text-[#161615] shadow-2xs'
                        : 'text-[#5C5953] hover:text-[#161615]'
                    }`}
                  >
                    <User className="w-3.5 h-3.5" />
                    โหมดสวมใส่
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={canvasMode === 'flatlay'}
                    onClick={() => setCanvasMode('flatlay')}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-[1px] transition-colors whitespace-nowrap ${
                      canvasMode === 'flatlay'
                        ? 'bg-white text-[#161615] shadow-2xs'
                        : 'text-[#5C5953] hover:text-[#161615]'
                    }`}
                  >
                    <LayoutGrid className="w-3.5 h-3.5" />
                    โหมดจัดวาง
                  </button>
                </div>

                {/* Smart Match Mode + Shuffle */}
                <div className="inline-flex items-center bg-white border border-[#D4CFC4] rounded-[2px] p-0.5 gap-1">
                  <select
                    aria-label="โทนสีสำหรับสุ่มแมตช์"
                    value={matchMode}
                    onChange={(e) =>
                      setMatchMode(e.target.value as MatchHarmonyMode)
                    }
                    className="text-xs text-[#262523] bg-transparent pl-2.5 pr-1 py-1.5 focus:outline-none cursor-pointer"
                  >
                    {HARMONY_MODES.map((m) => (
                      <option key={m.id} value={m.id}>
                        โทน{m.label}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={handleSmartShuffle}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-[#B8332A] hover:bg-[#992820] rounded-[1px] transition-colors whitespace-nowrap"
                  >
                    <Shuffle className="w-3.5 h-3.5" />
                    สุ่มแมตช์
                  </button>
                </div>

                {/* Reset */}
                <button
                  type="button"
                  onClick={handleResetToMinimalBase}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#4A4843] bg-white border border-[#D4CFC4] hover:border-[#161615] hover:text-[#161615] rounded-[2px] transition-colors whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  รีเซ็ต
                </button>

                {/* Export PNG */}
                <button
                  type="button"
                  onClick={handleExportPng}
                  disabled={isExporting}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#161615] bg-white border border-[#D4CFC4] hover:border-[#161615] rounded-[2px] transition-colors whitespace-nowrap disabled:opacity-50"
                >
                  <Download className="w-3.5 h-3.5" />
                  {isExporting ? 'กำลังสร้างภาพ...' : 'บันทึก PNG'}
                </button>
              </div>
            </div>

            {/* Mobile horizontal 17-category quick strip + Layer manager toggle */}
            <div className="lg:hidden space-y-2">
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 thin-scroll">
                <button
                  type="button"
                  onClick={() => setMobileLayersOpen((prev) => !prev)}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs rounded-[2px] border transition-colors whitespace-nowrap shrink-0 ${
                    mobileLayersOpen
                      ? 'bg-[#B8332A] text-white border-[#B8332A] font-medium'
                      : 'bg-white text-[#161615] border-[#161615]/30 font-medium'
                  }`}
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span>เลเยอร์ ({activeCanvasLayers.length})</span>
                  {!mobileLayersOpen && hasCustomLayering && (
                    <span className="w-1.5 h-1.5 rounded-full bg-[#B8332A]" />
                  )}
                </button>

                {CATEGORIES.map((cat) => {
                  const slot = outfit[cat.id];
                  const active = activeCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setActiveCategory(cat.id)}
                      className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs rounded-[2px] border transition-colors whitespace-nowrap shrink-0 ${
                        active
                          ? 'bg-[#161615] text-white border-[#161615] font-medium'
                          : 'bg-white text-[#262523] border-[#DDD9CF]'
                      }`}
                    >
                      <span
                        className={`w-2.5 h-2.5 rounded-full border ${
                          slot
                            ? 'border-black/20'
                            : 'border-dashed border-current opacity-50'
                        }`}
                        style={slot ? { backgroundColor: slot.color } : undefined}
                      />
                      {cat.label}
                    </button>
                  );
                })}
              </div>

              {mobileLayersOpen && (
                <div className="bg-white border border-[#DDD9CF] rounded-[2px] overflow-hidden flex flex-col max-h-[380px]">
                  <LayerStackPanel
                    outfit={outfit}
                    wardrobe={wardrobe}
                    activeCategory={activeCategory}
                    layerOrder={layerOrder}
                    hiddenLayers={hiddenLayers}
                    clipUnderUpper={clipUnderUpper}
                    onSelectCategory={setActiveCategory}
                    onChangeLayerOrder={setLayerOrder}
                    onToggleLayerVisibility={handleToggleLayerVisibility}
                    onToggleClipUnderUpper={handleToggleClipUnderUpper}
                    onShowAllLayers={handleShowAllLayers}
                    onResetLayerStack={handleResetLayerStack}
                  />
                </div>
              )}
            </div>

            {/* Main 3-Column Japanese Editorial Studio Workspace */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
              {/* Left Column: Tabbed 17-Slot Selector & Photoshop-Style Layer Manager */}
              <div className="hidden lg:flex lg:col-span-3 flex-col lg:h-[728px]">
                <div className="bg-white border border-[#DDD9CF] rounded-[2px] flex flex-col overflow-hidden h-full">
                  <div
                    className="grid grid-cols-2 border-b border-[#E7E3DA] bg-[#F5F2EB] shrink-0"
                    role="tablist"
                    aria-label="สลับมุมมองหมวดชุดและเลเยอร์"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={leftPanelTab === 'categories'}
                      onClick={() => setLeftPanelTab('categories')}
                      className={`py-2.5 px-3 text-xs font-medium transition-colors border-b-2 whitespace-nowrap ${
                        leftPanelTab === 'categories'
                          ? 'bg-white text-[#161615] font-semibold border-[#B8332A]'
                          : 'text-[#66635D] border-transparent hover:text-[#161615]'
                      }`}
                    >
                      หมวดชุด (17)
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={leftPanelTab === 'layers'}
                      onClick={() => setLeftPanelTab('layers')}
                      className={`py-2.5 px-3 text-xs font-medium transition-colors border-b-2 inline-flex items-center justify-center gap-1.5 whitespace-nowrap ${
                        leftPanelTab === 'layers'
                          ? 'bg-white text-[#161615] font-semibold border-[#B8332A]'
                          : 'text-[#66635D] border-transparent hover:text-[#161615]'
                      }`}
                    >
                      <Layers className="w-3.5 h-3.5" />
                      <span className="tabular-nums">
                        เลเยอร์ ({activeCanvasLayers.length})
                      </span>
                      {hasCustomLayering && (
                        <span
                          className="w-1.5 h-1.5 rounded-full bg-[#B8332A]"
                          aria-label="มีการปรับแต่งเลเยอร์"
                        />
                      )}
                    </button>
                  </div>

                  {leftPanelTab === 'categories' ? (
                    <CategoryRail
                      embedded
                      outfit={outfit}
                      locks={locks}
                      wardrobe={wardrobe}
                      activeCategory={activeCategory}
                      onSelectCategory={setActiveCategory}
                      onToggleLock={handleToggleLock}
                      onClearSlot={handleClearSlot}
                    />
                  ) : (
                    <LayerStackPanel
                      outfit={outfit}
                      wardrobe={wardrobe}
                      activeCategory={activeCategory}
                      layerOrder={layerOrder}
                      hiddenLayers={hiddenLayers}
                      clipUnderUpper={clipUnderUpper}
                      onSelectCategory={setActiveCategory}
                      onChangeLayerOrder={setLayerOrder}
                      onToggleLayerVisibility={handleToggleLayerVisibility}
                      onToggleClipUnderUpper={handleToggleClipUnderUpper}
                      onShowAllLayers={handleShowAllLayers}
                      onResetLayerStack={handleResetLayerStack}
                    />
                  )}
                </div>
              </div>

              {/* Center Column: Primary Styling Canvas */}
              <div className="lg:col-span-5 bg-white border border-[#DDD9CF] rounded-[2px] overflow-hidden flex flex-col min-h-[560px] lg:h-[728px]">
                <div className="px-4 py-2.5 border-b border-[#E7E3DA] flex items-center justify-between gap-2 bg-[#FCFBF8]">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-mono text-[10px] text-[#B8332A] tracking-wider shrink-0">
                      STYLE
                    </span>
                    <span className="text-xs font-semibold text-[#161615] truncate">
                      {currentLookTitle}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {canvasMode === 'figure' && (
                      <button
                        type="button"
                        onClick={() => {
                          setLeftPanelTab((prev) =>
                            prev === 'layers' ? 'categories' : 'layers',
                          );
                          setMobileLayersOpen((prev) => !prev);
                        }}
                        title="เปิดแผงจัดเรียงลำดับและเปิด/ปิดเลเยอร์แบบ Photoshop"
                        className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] rounded-[2px] border transition-colors whitespace-nowrap ${
                          leftPanelTab === 'layers'
                            ? 'bg-[#161615] text-white border-[#161615] font-medium'
                            : 'bg-white text-[#262523] border-[#DDD9CF] hover:border-[#161615]'
                        }`}
                      >
                        <Layers className="w-3 h-3" />
                        <span>จัดเลเยอร์</span>
                        {hasCustomLayering && (
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              leftPanelTab === 'layers' ? 'bg-[#E56B62]' : 'bg-[#B8332A]'
                            }`}
                          />
                        )}
                      </button>
                    )}
                    <span className="hidden sm:inline text-[11px] text-[#78746C] whitespace-nowrap">
                      {canvasMode === 'figure'
                        ? 'คลิกชิ้นชุดเพื่อแก้ไข'
                        : 'คลิกแต่ละช่องเพื่อเปลี่ยนแบบ'}
                    </span>
                  </div>
                </div>

                <div className="flex-1 studio-grid-bg relative overflow-hidden">
                  {canvasMode === 'figure' ? (
                    <OutfitFigureCanvas
                      outfit={outfit}
                      wardrobe={wardrobe}
                      activeCategory={activeCategory}
                      onSelectCategory={setActiveCategory}
                      onUpdateSlot={handleUpdateSlot}
                      onResetAllTransforms={handleResetAllTransforms}
                      editMode={canvasEditMode}
                      onChangeEditMode={setCanvasEditMode}
                      layerOrder={layerOrder}
                      hiddenLayers={hiddenLayers}
                      clipUnderUpper={clipUnderUpper}
                      onToggleLayerVisibility={handleToggleLayerVisibility}
                      onSetLayerVisible={handleSetLayerVisible}
                      svgRef={figureSvgRef}
                    />
                  ) : (
                    <FlatLayCanvas
                      outfit={outfit}
                      wardrobe={wardrobe}
                      activeCategory={activeCategory}
                      onSelectCategory={setActiveCategory}
                    />
                  )}
                </div>
              </div>

              {/* Right Column: Active Category Wardrobe & Attribute Editor */}
              <div className="lg:col-span-4 flex flex-col lg:h-[728px]">
                <WardrobePanel
                  activeCategory={activeCategory}
                  equippedSlot={outfit[activeCategory]}
                  items={activeItems}
                  onEquipItem={handleEquipItem}
                  onUpdateSlot={handleUpdateSlot}
                  onClearSlot={handleClearSlot}
                  onOpenAddCustom={(cat) => setCustomModalCategory(cat)}
                  onDeleteCustomItem={handleDeleteCustomItem}
                  isGarmentEditMode={canvasMode === 'figure' && canvasEditMode === 'garment'}
                  onToggleGarmentEditMode={() => {
                    if (canvasMode !== 'figure') {
                      setCanvasMode('figure');
                      setCanvasEditMode('garment');
                    } else {
                      setCanvasEditMode((m) => (m === 'garment' ? 'select' : 'garment'));
                    }
                  }}
                />
              </div>
            </div>

            {/* Bottom Full-Width Color Harmony & Layering Summary */}
            <HarmonySummaryBar outfit={outfit} wardrobe={wardrobe} />
          </div>
        )}

        {activeTab === 'presets' && (
          <CuratedPresetsView
            wardrobe={wardrobe}
            onApplyPreset={handleApplyOutfit}
          />
        )}

        {activeTab === 'lookbook' && (
          <SavedLookbookView
            savedLooks={savedLooks}
            wardrobe={wardrobe}
            onLoadLook={handleApplyOutfit}
            onDeleteLook={handleDeleteLook}
            onGoToStudio={() => setActiveTab('studio')}
          />
        )}
      </main>

      {/* Quiet Japanese Editorial Footer with Hanko Seal */}
      <footer className="border-t border-[#161615]/14 mt-12 bg-[#F5F3EC]/60">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#6E6A63]">
          <div className="flex items-center gap-2.5">
            <span className="jp-hanko" aria-hidden="true">
              融
            </span>
            <span className="font-serif text-base font-semibold tracking-[0.1em] text-[#161615]">
              fu-shi-on
            </span>
            <span className="px-1.5 py-0.5 text-[9px] font-mono font-medium uppercase tracking-[0.14em] text-[#B8332A] bg-[#FAF0EE] border border-[#B8332A]/40 rounded-[2px] leading-none">
              BETA
            </span>
            <span aria-hidden="true" className="text-[#C7C2B8]">
              ·
            </span>
            <span className="font-serif tracking-wide text-[#5C5953]">
              Fusion the fashion
            </span>
          </div>
          <span>
            融合するファッション · เวอร์ชัน Beta (อยู่ระหว่างการพัฒนา) · สตูดิโอจัดชุด 17 หมวด
          </span>
        </div>
      </footer>

      {/* Save Look Modal */}
      <SaveLookModal
        isOpen={isSaveModalOpen}
        defaultName={currentLookTitle}
        onClose={() => setIsSaveModalOpen(false)}
        onSave={handleSaveLook}
      />

      {/* Add Custom Garment Modal */}
      <AddCustomItemModal
        isOpen={customModalCategory !== null}
        category={customModalCategory ?? activeCategory}
        onClose={() => setCustomModalCategory(null)}
        onAdd={handleAddCustomItem}
      />

      {/* Non-intrusive Toast */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 bg-[#161615] text-white text-xs font-medium px-4 py-2.5 rounded-[2px] border border-white/15 shadow-lg whitespace-nowrap"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
