import { CATEGORIES, TEXTILE_COLORS } from '../data/wardrobe';
import {
  CategoryId,
  GarmentItem,
  LockedSlots,
  MatchHarmonyMode,
  OutfitState,
} from '../types/outfit';

interface HSL {
  h: number;
  s: number;
  l: number;
}

export function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const num = parseInt(full, 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

export function hexToHsl(hex: string): HSL {
  const { r: r255, g: g255, b: b255 } = hexToRgb(hex);
  const r = r255 / 255;
  const g = g255 / 255;
  const b = b255 / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r:
        h = (g - b) / d + (g < b ? 6 : 0);
        break;
      case g:
        h = (b - r) / d + 2;
        break;
      case b:
        h = (r - g) / d + 4;
        break;
    }
    h *= 60;
  }

  return { h: Math.round(h), s: Math.round(s * 100), l: Math.round(l * 100) };
}

export function adjustHexBrightness(hex: string, amount: number): string {
  const { r, g, b } = hexToRgb(hex);
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v + amount)));
  const toHex = (v: number) => v.toString(16).padStart(2, '0');
  return `#${toHex(clamp(r))}${toHex(clamp(g))}${toHex(clamp(b))}`;
}

export function isLightColor(hex: string): boolean {
  const { r, g, b } = hexToRgb(hex);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.66;
}

export function getColorName(hex: string): string {
  const exact = TEXTILE_COLORS.find(
    (c) => c.hex.toLowerCase() === hex.toLowerCase(),
  );
  if (exact) return exact.name;

  const target = hexToRgb(hex);
  let closest = TEXTILE_COLORS[0];
  let bestDist = Infinity;
  for (const c of TEXTILE_COLORS) {
    const rgb = hexToRgb(c.hex);
    const dist =
      (target.r - rgb.r) ** 2 +
      (target.g - rgb.g) ** 2 +
      (target.b - rgb.b) ** 2;
    if (dist < bestDist) {
      bestDist = dist;
      closest = c;
    }
  }
  return `โทน${closest.name}`;
}

export interface PaletteSwatchInfo {
  hex: string;
  colorName: string;
  categories: string[];
  weight: number;
}

export interface OutfitAnalysis {
  equippedCount: number;
  upperLayerCount: number;
  accessoryCount: number;
  harmonyTitle: string;
  harmonyDetail: string;
  weatherLabel: string;
  formalityLabel: string;
  beltShoeNote: string | null;
  palette: PaletteSwatchInfo[];
}

const VISUAL_WEIGHT: Record<CategoryId, number> = {
  hat: 1.0,
  glasses: 0.4,
  earrings: 0.25,
  scarf: 1.2,
  necklace: 0.35,
  outer: 3.4,
  mid: 2.4,
  inner: 1.8,
  one_piece: 4.5,
  belt: 0.6,
  pants: 3.2,
  socks: 0.7,
  shoes: 1.6,
  bag: 1.4,
  watch: 0.3,
  bracelet: 0.25,
  ring: 0.2,
};

export function analyzeOutfitHarmony(
  outfit: OutfitState,
  wardrobe: GarmentItem[],
): OutfitAnalysis {
  const byId = new Map(wardrobe.map((item) => [item.id, item]));
  const colorMap = new Map<string, PaletteSwatchInfo>();

  let equippedCount = 0;
  let totalWarmth = 0;
  let formalitySum = 0;
  let formalityCount = 0;

  for (const cat of CATEGORIES) {
    const slot = outfit[cat.id];
    if (!slot) continue;
    equippedCount += 1;
    const item = byId.get(slot.itemId);
    if (item) {
      totalWarmth += item.warmth;
      formalitySum += item.formality;
      formalityCount += 1;
    }

    const key = slot.color.toUpperCase();
    const existing = colorMap.get(key);
    if (existing) {
      existing.weight += VISUAL_WEIGHT[cat.id];
      existing.categories.push(cat.label);
    } else {
      colorMap.set(key, {
        hex: key,
        colorName: getColorName(key),
        categories: [cat.label],
        weight: VISUAL_WEIGHT[cat.id],
      });
    }
  }

  const palette = Array.from(colorMap.values()).sort((a, b) => b.weight - a.weight);

  const hslList = palette.map((p) => ({ ...p, hsl: hexToHsl(p.hex) }));
  const chromatic = hslList.filter((item) => item.hsl.s >= 18);
  const lightnessValues = hslList.map((item) => item.hsl.l);
  const lightSpread =
    lightnessValues.length > 1
      ? Math.max(...lightnessValues) - Math.min(...lightnessValues)
      : 0;

  let harmonyTitle = 'คุมโทนมินิมอล';
  let harmonyDetail = 'เน้นสีกลางเป็นหลัก ให้ความรู้สึกสะอาดตาและจับคู่ได้ง่ายในทุกโอกาส';

  if (chromatic.length === 0) {
    if (lightSpread >= 50) {
      harmonyTitle = 'โมโนโครมคอนทราสต์คม';
      harmonyDetail =
        'ใช้คู่สีขาว-เทา-ดำที่ต่างระดับความสว่างชัดเจน ทำให้โครงสร้างเสื้อผ้าดูโดดเด่น';
    } else {
      harmonyTitle = 'โมโนโครมโทนละมุน';
      harmonyDetail =
        'ไล่เฉดสีกลางในระดับความสว่างใกล้เคียงกัน ให้ลุคเรียบหรูสบายตา';
    }
  } else if (chromatic.length === 1) {
    harmonyTitle = 'สีพื้นตัดจุดเด่น 1 เฉด';
    harmonyDetail = `คุมพื้นด้วยสีกลางแล้วชู${chromatic[0].colorName}เป็นจุดนำสายตาของชุด`;
  } else {
    const hues = chromatic.map((c) => c.hsl.h);
    let maxHueDiff = 0;
    for (let i = 0; i < hues.length; i++) {
      for (let j = i + 1; j < hues.length; j++) {
        const diff = Math.abs(hues[i] - hues[j]);
        const circular = Math.min(diff, 360 - diff);
        if (circular > maxHueDiff) maxHueDiff = circular;
      }
    }

    const allPastel = chromatic.every((c) => c.hsl.l >= 68);
    const allDark = hslList.every((c) => c.hsl.l <= 42);
    const allEarthWarm = chromatic.every(
      (c) => (c.hsl.h >= 15 && c.hsl.h <= 110) || c.hsl.s < 35,
    );

    if (allPastel) {
      harmonyTitle = 'โทนพาสเทลนุ่มนวล';
      harmonyDetail = 'จับคู่สีสว่างละมุน ให้ลุคสดใสและโปร่งสบายตา';
    } else if (allDark) {
      harmonyTitle = 'โทนเข้มลุ่มลึก (Dark / Moody)';
      harmonyDetail = 'ใช้เฉดสีเข้มคุมบรรยากาศ ให้ซิลูเอตชุดดูคมและมีเสน่ห์';
    } else if (allEarthWarm) {
      harmonyTitle = 'เอิร์ธโทนกลมกลืน';
      harmonyDetail =
        'ผสานเฉดน้ำตาล เบจ และเขียวธรรมชาติอย่างลงตัว ดูอบอุ่นและมีมิติของเนื้อผ้า';
    } else if (maxHueDiff <= 55) {
      harmonyTitle = 'โทนสีข้างเคียง (Analogous)';
      harmonyDetail =
        'สีหลักอยู่ในกลุ่มอุณหภูมิเดียวกัน ทำให้การซ้อนเลเยอร์ดูต่อเนื่องและเป็นธรรมชาติ';
    } else if (maxHueDiff >= 120) {
      harmonyTitle = 'คู่สีตัดกันอย่างมีมิติ';
      harmonyDetail =
        'มีการตัดกันระหว่างโทนอุ่นและโทนเย็น ช่วยให้ซิลูเอตชุดดูมีพลังและสะดุดตา';
    } else {
      harmonyTitle = 'สมดุลหลากเฉดสี';
      harmonyDetail =
        'กระจายน้ำหนักสีระหว่างชิ้นบนและชิ้นล่างได้ดี หากอยากให้ดูนิ่งขึ้นลองคุมสีเครื่องประดับให้เข้ากับรองเท้า';
    }
  }

  const upperLayerCount =
    (outfit.inner || outfit.one_piece ? 1 : 0) +
    (outfit.mid ? 1 : 0) +
    (outfit.outer ? 1 : 0);

  const accessoryCount = (
    ['bag', 'watch', 'bracelet', 'ring', 'necklace', 'earrings', 'glasses', 'hat'] as CategoryId[]
  ).filter((c) => outfit[c] !== null).length;

  let weatherLabel = 'อากาศร้อน / โปร่งสบาย';
  if (totalWarmth >= 11 || (upperLayerCount === 3 && outfit.scarf)) {
    weatherLabel = 'อากาศหนาว / เที่ยวต่างประเทศ (ต่ำกว่า 15°C)';
  } else if (totalWarmth >= 7 || upperLayerCount === 3) {
    weatherLabel = 'อากาศเย็น / ห้องแอร์ (16–23°C)';
  } else if (totalWarmth >= 4 || upperLayerCount === 2) {
    weatherLabel = 'อากาศสบาย / ใส่ได้ทั้งวัน (24–29°C)';
  }

  const avgFormality = formalityCount > 0 ? formalitySum / formalityCount : 2.5;
  let formalityLabel = 'ลำลอง (Casual)';
  if (avgFormality >= 3.8) {
    formalityLabel = 'กึ่งทางการ (Smart / Tailored)';
  } else if (avgFormality >= 2.7) {
    formalityLabel = 'สมาร์ทแคชชวล (Smart Casual)';
  }

  let beltShoeNote: string | null = null;
  if (outfit.belt && outfit.shoes) {
    const beltHsl = hexToHsl(outfit.belt.color);
    const shoeHsl = hexToHsl(outfit.shoes.color);
    const hueDiff = Math.min(
      Math.abs(beltHsl.h - shoeHsl.h),
      360 - Math.abs(beltHsl.h - shoeHsl.h),
    );
    const lightDiff = Math.abs(beltHsl.l - shoeHsl.l);
    if (lightDiff <= 22 && (hueDiff <= 35 || (beltHsl.s < 20 && shoeHsl.s < 20))) {
      beltShoeNote = 'เข็มขัดและรองเท้าอยู่ในโทนสีเดียวกัน ช่วยให้ช่วงเอวถึงปลายเท้าดูเนี๊ยบ';
    } else {
      beltShoeNote =
        'เข็มขัดและรองเท้าต่างโทนสี เหมาะกับลุคลำลอง หรือปรับสีให้ใกล้กันเพื่อลุคที่เนี้ยบขึ้น';
    }
  }

  return {
    equippedCount,
    upperLayerCount,
    accessoryCount,
    harmonyTitle,
    harmonyDetail,
    weatherLabel,
    formalityLabel,
    beltShoeNote,
    palette,
  };
}

function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function generateSmartMatch(
  current: OutfitState,
  locks: LockedSlots,
  wardrobe: GarmentItem[],
  mode: MatchHarmonyMode = 'balanced',
): OutfitState {
  const paletteSets: Record<
    MatchHarmonyMode,
    {
      base: string[];
      mid: string[];
      outer: string[];
      pants: string[];
      leather: string[];
      accent: string[];
      metal: string[];
    }[]
  > = {
    balanced: [
      {
        base: ['#FFFFFF', '#F7F5F0'],
        mid: ['#E6DFD3', '#D4D4CE', '#B6C9DA'],
        outer: ['#546148', '#233249', '#3D3F42'],
        pants: ['#233249', '#C9B99F', '#1B1C1E'],
        leather: ['#433228', '#1B1C1E'],
        accent: ['#2B4236', '#6E262E', '#B48A5A'],
        metal: ['#C9C9C9', '#D4AF5A'],
      },
      {
        base: ['#F7F5F0', '#FFFFFF'],
        mid: ['#8A8D8F', '#2B4236', '#E6DFD3'],
        outer: ['#2E4365', '#433228', '#C9B99F'],
        pants: ['#C9B99F', '#3D3F42', '#233249'],
        leather: ['#7A5438', '#433228'],
        accent: ['#233249', '#9E4B33', '#546148'],
        metal: ['#D4AF5A', '#C9C9C9'],
      },
    ],
    monochrome: [
      {
        base: ['#FFFFFF', '#F7F5F0', '#1B1C1E'],
        mid: ['#D4D4CE', '#8A8D8F', '#3D3F42'],
        outer: ['#1B1C1E', '#3D3F42', '#8A8D8F'],
        pants: ['#1B1C1E', '#3D3F42', '#D4D4CE'],
        leather: ['#1B1C1E', '#3D3F42'],
        accent: ['#8A8D8F', '#F7F5F0', '#1B1C1E'],
        metal: ['#C9C9C9'],
      },
    ],
    earthtone: [
      {
        base: ['#F7F5F0', '#E6DFD3'],
        mid: ['#E6DFD3', '#C9B99F', '#B48A5A'],
        outer: ['#546148', '#433228', '#7A5438', '#C9B99F'],
        pants: ['#C9B99F', '#433228', '#546148'],
        leather: ['#7A5438', '#433228', '#B48A5A'],
        accent: ['#2B4236', '#B48A5A', '#9E4B33'],
        metal: ['#D4AF5A'],
      },
    ],
    contrast: [
      {
        base: ['#FFFFFF', '#1B1C1E', '#F7F5F0'],
        mid: ['#B6C9DA', '#C29B38', '#E6DFD3'],
        outer: ['#233249', '#1B1C1E', '#6E262E'],
        pants: ['#C9B99F', '#1B1C1E', '#2E4365'],
        leather: ['#1B1C1E', '#7A5438'],
        accent: ['#9E4B33', '#6E262E', '#2B4236', '#1F56B8'],
        metal: ['#D4AF5A', '#C9C9C9'],
      },
    ],
    pastel: [
      {
        base: ['#FFFFFF', '#F7F5F0'],
        mid: ['#F3D4D8', '#D8CEE8', '#CBE2D6', '#F7E7B4'],
        outer: ['#B6C9DA', '#E6DFD3', '#889B8B'],
        pants: ['#F7F5F0', '#C9B99F', '#B6C9DA'],
        leather: ['#C9B99F', '#E6DFD3', '#7A5438'],
        accent: ['#F3D4D8', '#D8CEE8', '#CBE2D6'],
        metal: ['#D4AF5A', '#C9C9C9'],
      },
    ],
    vivid: [
      {
        base: ['#FFFFFF', '#1B1C1E'],
        mid: ['#1F56B8', '#E06B22', '#C29B38'],
        outer: ['#C82829', '#1C8A5B', '#1F56B8', '#1B1C1E'],
        pants: ['#1B1C1E', '#233249', '#F7F5F0'],
        leather: ['#1B1C1E', '#FFFFFF'],
        accent: ['#C82829', '#E06B22', '#1C8A5B', '#1F56B8'],
        metal: ['#C9C9C9', '#D4AF5A'],
      },
    ],
    dark: [
      {
        base: ['#1B1C1E', '#3D3F42', '#233249'],
        mid: ['#3D3F42', '#433228', '#2B4236', '#1E1A2B'],
        outer: ['#1B1C1E', '#233249', '#433228', '#6E262E'],
        pants: ['#1B1C1E', '#3D3F42', '#233249'],
        leather: ['#1B1C1E', '#433228'],
        accent: ['#6E262E', '#6B5B6E', '#2B4236'],
        metal: ['#C9C9C9'],
      },
    ],
  };

  const scheme = pickRandom(paletteSets[mode]);
  const leatherColor =
    locks.shoes && current.shoes
      ? current.shoes.color
      : locks.belt && current.belt
        ? current.belt.color
        : pickRandom(scheme.leather);
  const metalColor = pickRandom(scheme.metal);

  const next: OutfitState = { ...current };

  const pickItem = (cat: CategoryId) => {
    const items = wardrobe.filter((w) => w.category === cat);
    return pickRandom(items);
  };

  // Decide whether this shuffle uses one_piece or inner+pants
  const useOnePiece =
    locks.one_piece
      ? current.one_piece !== null
      : locks.inner || locks.pants
        ? false
        : Math.random() < 0.22;

  const optionalProb: Partial<Record<CategoryId, number>> = {
    hat: 0.65,
    glasses: 0.68,
    earrings: 0.45,
    scarf: 0.42,
    necklace: 0.48,
    outer: 0.82,
    mid: useOnePiece ? 0.25 : 0.72,
    belt: 0.78,
    socks: 0.88,
    bag: 0.7,
    watch: 0.65,
    bracelet: 0.45,
    ring: 0.42,
  };

  for (const cat of CATEGORIES) {
    if (locks[cat.id]) continue;

    if (cat.id === 'one_piece') {
      if (!useOnePiece) {
        next.one_piece = null;
        continue;
      }
    } else if (useOnePiece && (cat.id === 'inner' || cat.id === 'pants')) {
      next[cat.id] = null;
      continue;
    } else if (cat.optional) {
      const prob = optionalProb[cat.id] ?? 0.55;
      if (Math.random() > prob) {
        next[cat.id] = null;
        continue;
      }
    }

    const item = pickItem(cat.id);
    let color = item.defaultColor;

    switch (cat.id) {
      case 'inner':
        color = pickRandom(scheme.base);
        break;
      case 'mid':
        color = pickRandom(scheme.mid);
        break;
      case 'outer':
        color = pickRandom(scheme.outer);
        break;
      case 'one_piece':
        color = pickRandom([...scheme.outer, ...scheme.pants]);
        break;
      case 'pants':
        color = pickRandom(scheme.pants);
        break;
      case 'belt':
        color = item.silhouette === 'chain' ? metalColor : leatherColor;
        break;
      case 'shoes':
        color =
          item.silhouette === 'sneaker' || item.silhouette === 'chunky'
            ? pickRandom(['#FFFFFF', '#F7F5F0', leatherColor])
            : leatherColor;
        break;
      case 'hat':
        color = pickRandom([...scheme.outer, ...scheme.accent]);
        break;
      case 'glasses':
        color = pickRandom(['#1B1C1E', '#433228', '#3D3F42', '#7A5438', '#D4D4CE']);
        break;
      case 'scarf':
        color = pickRandom([...scheme.accent, ...scheme.mid]);
        break;
      case 'socks':
        color = pickRandom(['#F7F5F0', '#8A8D8F', ...scheme.accent]);
        break;
      case 'bag':
        color = pickRandom([leatherColor, ...scheme.outer, ...scheme.accent]);
        break;
      case 'earrings':
      case 'necklace':
      case 'bracelet':
      case 'ring':
        color = item.silhouette === 'pearl' ? '#F7F5F0' : metalColor;
        break;
      case 'watch':
        color = item.silhouette === 'dress-watch' ? leatherColor : metalColor;
        break;
    }

    next[cat.id] = {
      itemId: item.id,
      color,
      pattern: item.defaultPattern,
      fit: item.defaultFit,
      rise: item.defaultRise,
      fabric: item.fabricType,
      stylingState: item.defaultStylingState,
    };
  }

  return next;
}
