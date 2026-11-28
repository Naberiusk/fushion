import { ComputedRigJoints } from '../components/BaseBodyRig';
import { BottomRise, CategoryId, StylingState } from '../types/outfit';

export type MannequinId = 'rig-1' | 'rig-2';

export interface MannequinOption {
  id: MannequinId;
  shortLabel: string;
  label: string;
  bodyWidthScale: number;
  waistWidthScale: number;
  footWidth: number;
  leftWristX: number;
  rightWristX: number;
}

export const MANNEQUIN_OPTIONS: MannequinOption[] = [
  {
    id: 'rig-1',
    shortLabel: 'หุ่น 1',
    label: 'หุ่น 1 (มาตรฐาน)',
    bodyWidthScale: 1.0,
    waistWidthScale: 1.0,
    footWidth: 112,
    leftWristX: 114,
    rightWristX: 266,
  },
  {
    id: 'rig-2',
    shortLabel: 'หุ่น 2',
    label: 'หุ่น 2 (สมส่วน)',
    bodyWidthScale: 1.06,
    waistWidthScale: 1.04,
    footWidth: 120,
    leftWristX: 110.5,
    rightWristX: 269.5,
  },
];

export const FIXED_RIG_MANNEQUIN: MannequinOption = MANNEQUIN_OPTIONS[0];

export interface ResolvedSprite {
  /** Complete composite sprite URL (for wardrobe thumbnails & single-layer items) */
  url: string;
  /** Front-slice PNG URL for Hamburger layered stacking (drawn IN FRONT of body) */
  fgUrl?: string;
  /** Back-slice PNG URL for Hamburger layered stacking (drawn BEHIND body) */
  bgUrl?: string;
  /** Outermost hood PNG URL (drawn OVER outerwear collar so the hood drapes on top of jackets) */
  hoodUrl?: string;
  /** Native aspect ratio (width / height) of the source PNG */
  aspect: number;
  /** Special mirror mode for paired items split in a single PNG (shoes_18 slides/clogs) */
  halfMirror?: 'left' | 'right';
}

export interface SpriteBox {
  x: number;
  y: number;
  w: number;
  h: number;
  rotate?: number;
  /** Use preserveAspectRatio="none" for subtle orthographic perspective compression (e.g. shoes/socks) */
  fitFill?: boolean;
}

function layeredSprite(
  folder: 'headwear' | 'top' | 'mid' | 'outer' | 'outer-unzip' | 'skirt',
  name: string,
  w: number,
  h: number,
  hasBg = true,
  hasHood = false,
): ResolvedSprite {
  const base = `/sprites/clothes/${folder}`;
  return {
    url: `${base}/${name}.png`,
    fgUrl: `${base}/fg/${name}_fg.png`,
    bgUrl: hasBg ? `${base}/bg/${name}_bg.png` : undefined,
    hoodUrl: hasHood ? `${base}/hood/${name}_hood.png` : undefined,
    aspect: w / h,
  };
}

/**
 * Lifts ultra-dark hex values slightly for multiply tinting so ink seams, pockets,
 * and fold shading inside the PNG sprite remain crisp and visible on black garments.
 */
export function getEffectiveTintHex(hex: string): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return hex;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  if (lum >= 0.2) return hex;
  const lift = Math.round((0.2 - lum) * 145);
  const nr = Math.min(255, r + lift);
  const ng = Math.min(255, g + lift);
  const nb = Math.min(255, b + lift);
  return `#${nr.toString(16).padStart(2, '0')}${ng.toString(16).padStart(2, '0')}${nb.toString(16).padStart(2, '0')}`;
}

/**
 * Resolves root-relative static asset paths (e.g. "/sprites/...") against
 * Vite's BASE_URL so builds work both at "/" and on GitHub Pages subpaths ("/<repo>/").
 */
export function resolveAssetUrl(assetPath: string): string {
  if (!assetPath.startsWith('/')) return assetPath;
  const base = import.meta.env.BASE_URL || '/';
  return `${base.endsWith('/') ? base : `${base}/`}${assetPath.slice(1)}`;
}

export function resolveGarmentSprite(
  category: CategoryId,
  silhouette: string,
  fit?: string,
  stylingState?: StylingState,
): ResolvedSprite {
  const sprite = resolveRawGarmentSprite(category, silhouette, fit, stylingState);
  return {
    ...sprite,
    url: resolveAssetUrl(sprite.url),
    fgUrl: sprite.fgUrl ? resolveAssetUrl(sprite.fgUrl) : undefined,
    bgUrl: sprite.bgUrl ? resolveAssetUrl(sprite.bgUrl) : undefined,
    hoodUrl: sprite.hoodUrl ? resolveAssetUrl(sprite.hoodUrl) : undefined,
  };
}

function resolveRawGarmentSprite(
  category: CategoryId,
  silhouette: string,
  fit?: string,
  stylingState?: StylingState,
): ResolvedSprite {
  const f = (fit ?? '').toLowerCase();

  switch (category) {
    case 'hat': {
      if (silhouette === 'cap') {
        return f.includes('structured') && !f.includes('unstructured')
          ? layeredSprite('headwear', 'baseball_cap_high', 366, 325, false)
          : layeredSprite('headwear', 'baseball_cap_low', 353, 286, false);
      }
      if (silhouette === 'beanie') {
        return layeredSprite('headwear', 'beanie', 372, 354, true);
      }
      if (silhouette === 'bucket') {
        return layeredSprite('headwear', 'bucket_hat', 434, 296, true);
      }
      if (silhouette === 'beret') {
        return layeredSprite('headwear', 'beret', 421, 264, true);
      }
      if (silhouette === 'fedora') {
        return layeredSprite('headwear', 'fedora_hat', 439, 287, false);
      }
      if (silhouette === 'visor') {
        return f.includes('structured') && !f.includes('unstructured')
          ? layeredSprite('headwear', 'visor_flat', 360, 225, false)
          : layeredSprite('headwear', 'visor_curved', 369, 214, false);
      }
      return layeredSprite('headwear', 'baseball_cap_low', 353, 286, false);
    }

    case 'glasses': {
      const oversized = f.includes('oversized');
      const narrow = f.includes('narrow');
      if (silhouette === 'wayfarer') {
        return narrow
          ? layeredSprite('headwear', 'sunglasses_wayfarer_slim', 409, 157, false)
          : layeredSprite('headwear', 'sunglasses_wayfarer', 405, 153, false);
      }
      if (silhouette === 'aviator') {
        return oversized
          ? layeredSprite('headwear', 'sunglasses_aviator_wide', 410, 179, false)
          : layeredSprite('headwear', 'sunglasses_aviator', 409, 174, false);
      }
      if (silhouette === 'round') {
        return layeredSprite('headwear', 'sunglasses_round', 407, 169, false);
      }
      if (silhouette === 'oval') {
        return narrow
          ? layeredSprite('headwear', 'sunglasses_oval_slim', 408, 115, false)
          : layeredSprite('headwear', 'sunglasses_oval', 410, 125, false);
      }
      if (silhouette === 'cateye') {
        return oversized
          ? layeredSprite('headwear', 'sunglasses_cat_eye_wide', 411, 156, false)
          : layeredSprite('headwear', 'sunglasses_cat_eye', 409, 148, false);
      }
      if (silhouette === 'clear') {
        return oversized
          ? layeredSprite('headwear', 'sunglasses_square_wide', 410, 183, false)
          : layeredSprite('headwear', 'sunglasses_square', 401, 172, false);
      }
      if (silhouette === 'sport') {
        return layeredSprite('headwear', 'sunglasses_sport', 409, 156, false);
      }
      return layeredSprite('headwear', 'sunglasses_square_wide', 410, 183, false);
    }

    case 'earrings':
      return { url: '/sprites/clothes/accessory/assesory_18.png', aspect: 201 / 179 };

    case 'scarf': {
      if (silhouette === 'necktie') {
        return { url: '/sprites/clothes/accessory/assesory_11.png', aspect: 219 / 636 };
      }
      if (
        silhouette === 'neckerchief' ||
        silhouette === 'bandana' ||
        silhouette === 'bowtie'
      ) {
        return { url: '/sprites/clothes/accessory/assesory_10.png', aspect: 237 / 280 };
      }
      return { url: '/sprites/clothes/accessory/assesory_09.png', aspect: 368 / 701 };
    }

    case 'necklace': {
      if (
        silhouette === 'pearl' ||
        silhouette === 'beaded' ||
        silhouette === 'choker'
      ) {
        return { url: '/sprites/clothes/accessory/assesory_13.png', aspect: 291 / 167 };
      }
      return { url: '/sprites/clothes/accessory/assesory_12.png', aspect: 246 / 315 };
    }

    case 'inner': {
      if (silhouette === 'vneck-tee') {
        return layeredSprite('top', 'tshirt_vneck', 403, 455);
      }
      if (silhouette === 'turtleneck') {
        return layeredSprite('top', 'turtleneck_long_sleeve', 405, 523);
      }
      if (silhouette === 'tank') {
        return layeredSprite('top', 'tank_top', 291, 514);
      }
      if (silhouette === 'long-tee') {
        return layeredSprite('top', 'sweatshirt_drop_shoulder', 450, 510);
      }
      if (silhouette === 'dress-shirt') {
        return layeredSprite('top', 'dress_shirt', 439, 544);
      }
      if (silhouette === 'polo') {
        return layeredSprite('top', 'polo_shirt', 429, 494);
      }
      if (silhouette === 'crop-top') {
        return layeredSprite('top', 'crop_tee', 436, 334);
      }
      if (silhouette === 'camisole') {
        return layeredSprite('top', 'camisole', 268, 351, false);
      }
      // crew-tee reacts dynamically to Fit!
      if (f.includes('oversized') || f.includes('loose')) {
        return layeredSprite('top', 'tshirt_oversized', 450, 479);
      }
      if (f.includes('boxy') || f.includes('cropped')) {
        return layeredSprite('top', 'tshirt_boxy_crop', 450, 401);
      }
      if (f.includes('slim') || f.includes('fitted')) {
        return layeredSprite('top', 'tshirt_fitted', 377, 449);
      }
      return layeredSprite('top', 'tshirt_classic', 431, 454);
    }

    case 'mid': {
      if (silhouette === 'utility-vest') {
        return layeredSprite('mid', 'utility_vest', 348, 459);
      }
      if (silhouette === 'vest') {
        return f.includes('oversized') || f.includes('relaxed')
          ? layeredSprite('mid', 'knit_vest_oversized', 370, 497)
          : layeredSprite('mid', 'knit_vest_slim', 316, 461);
      }
      if (silhouette === 'hoodie') {
        return f.includes('cropped')
          ? layeredSprite('mid', 'cropped_hoodie', 424, 494, true, true)
          : layeredSprite('mid', 'hoodie_oversized', 449, 559, true, true);
      }
      if (silhouette === 'cardigan') {
        if (f.includes('longline')) {
          return layeredSprite('mid', 'cardigan_long', 419, 685);
        }
        if (f.includes('cropped') || stylingState === 'Buttoned Up') {
          return layeredSprite('mid', 'cropped_cardigan', 416, 509);
        }
        return layeredSprite('mid', 'cardigan_mid', 426, 557);
      }
      if (silhouette === 'flannel') {
        return layeredSprite('mid', 'flannel_shirt_open', 450, 546);
      }
      if (silhouette === 'oxford') {
        return layeredSprite('mid', 'overshirt_open', 450, 529);
      }
      // crew-knit / halfzip
      return f.includes('oversized') || f.includes('drop')
        ? layeredSprite('mid', 'sweatshirt_oversized', 450, 475)
        : layeredSprite('mid', 'sweatshirt_classic', 433, 472);
    }

    case 'outer': {
      const isOpen = stylingState === 'Open Front';

      if (silhouette === 'trucker') {
        if (isOpen) {
          return f.includes('oversized') || f.includes('boxy')
            ? layeredSprite('outer-unzip', 'denim_jacket_oversized', 446, 509)
            : layeredSprite('outer-unzip', 'denim_jacket_slim', 429, 508);
        }
        if (f.includes('oversized') || f.includes('boxy')) {
          return layeredSprite('outer', 'denim_jacket_oversized', 428, 454);
        }
        if (f.includes('relaxed')) {
          return layeredSprite('outer', 'denim_jacket_classic', 409, 435);
        }
        return layeredSprite('outer', 'denim_jacket_slim', 427, 452);
      }

      if (silhouette === 'bomber') {
        if (isOpen) {
          return f.includes('cropped')
            ? layeredSprite('outer-unzip', 'cropped_bomber_jacket', 448, 501)
            : layeredSprite('outer-unzip', 'bomber_jacket', 451, 509);
        }
        return f.includes('cropped')
          ? layeredSprite('outer', 'cropped_bomber_jacket', 409, 445)
          : layeredSprite('outer', 'bomber_jacket', 445, 461);
      }

      if (silhouette === 'leather') {
        return isOpen
          ? layeredSprite('outer-unzip', 'biker_jacket', 434, 503)
          : layeredSprite('outer', 'biker_jacket', 384, 453);
      }

      if (silhouette === 'blazer') {
        const relaxed = f.includes('oversized') || f.includes('boxy') || f.includes('relaxed');
        if (isOpen) {
          return relaxed
            ? layeredSprite('outer-unzip', 'blazer_oversized', 441, 533)
            : layeredSprite('outer-unzip', 'blazer_slim', 420, 525);
        }
        return relaxed
          ? layeredSprite('outer', 'blazer_oversized', 436, 463)
          : layeredSprite('outer', 'blazer_slim', 397, 454);
      }

      if (silhouette === 'chore') {
        return isOpen
          ? layeredSprite('outer-unzip', 'chore_jacket', 447, 500)
          : layeredSprite('outer', 'chore_jacket_4pocket', 442, 468);
      }

      if (silhouette === 'overshirt') {
        return isOpen
          ? layeredSprite('outer-unzip', 'chore_jacket', 447, 500)
          : layeredSprite('outer', 'chore_jacket_3pocket', 428, 438);
      }

      if (silhouette === 'windbreaker') {
        if (isOpen) {
          return layeredSprite('outer-unzip', 'track_jacket', 408, 448);
        }
        return f.includes('oversized') || f.includes('relaxed')
          ? layeredSprite('outer', 'track_jacket_raglan', 426, 463)
          : layeredSprite('outer', 'track_jacket_setin', 408, 446);
      }

      if (silhouette === 'trench') {
        return isOpen
          ? layeredSprite('outer-unzip', 'trench_coat', 446, 1002)
          : layeredSprite('outer', 'trench_coat', 433, 848);
      }

      if (silhouette === 'puffer') {
        if (isOpen) {
          return f.includes('cropped')
            ? layeredSprite('outer-unzip', 'cropped_puffer_jacket', 445, 500)
            : layeredSprite('outer-unzip', 'puffer_jacket', 448, 512);
        }
        if (f.includes('cropped')) {
          return stylingState === 'Buttoned Up'
            ? layeredSprite('outer', 'cropped_puffer_jacket_placket', 427, 446)
            : layeredSprite('outer', 'cropped_puffer_jacket_zip', 435, 445);
        }
        return f.includes('oversized') || f.includes('boxy')
          ? layeredSprite('outer', 'puffer_jacket_placket', 444, 469)
          : layeredSprite('outer', 'puffer_jacket_long', 435, 454);
      }

      return isOpen
        ? layeredSprite('outer-unzip', 'blazer_slim', 420, 525)
        : layeredSprite('outer', 'blazer_slim', 397, 454);
    }

    case 'one_piece': {
      if (silhouette === 'jumpsuit') {
        return layeredSprite('skirt', 'jumpsuit_long_sleeve', 345, 721);
      }
      if (silhouette === 'overalls') {
        return layeredSprite('skirt', 'overalls', 240, 731, false);
      }
      // dress reacts dynamically to Fit!
      if (f.includes('bodycon')) {
        return layeredSprite('skirt', 'dress_bodycon', 258, 716);
      }
      if (f.includes('shift') || f.includes('loose')) {
        return layeredSprite('skirt', 'dress_shift_long', 282, 708);
      }
      if (f.includes('wrap')) {
        return layeredSprite('skirt', 'dress_wrap', 317, 716);
      }
      return layeredSprite('skirt', 'dress_fit_and_flare', 381, 595);
    }

    case 'belt': {
      if (silhouette === 'western' || f.includes('wide')) {
        return { url: '/sprites/clothes/accessory/assesory_08.png', aspect: 405 / 171 };
      }
      return { url: '/sprites/clothes/accessory/assesory_07.png', aspect: 407 / 118 };
    }

    case 'pants': {
      if (silhouette === 'mini-skirt') {
        return layeredSprite('skirt', 'mini_skirt_flared', 400, 366);
      }
      if (silhouette === 'midi-skirt') {
        return f.includes('pencil')
          ? layeredSprite('skirt', 'pencil_skirt', 296, 527)
          : layeredSprite('skirt', 'midi_skirt_flared', 400, 560);
      }
      if (silhouette === 'maxi-skirt') {
        return layeredSprite('skirt', 'maxi_skirt', 392, 661);
      }
      if (silhouette === 'pleated-skirt') {
        return f.includes('a-line')
          ? layeredSprite('skirt', 'pleated_skirt_mini', 412, 358)
          : layeredSprite('skirt', 'pleated_skirt_long', 404, 568);
      }
      if (silhouette === 'shorts') {
        return { url: '/sprites/clothes/leg/leg_10.png', aspect: 406 / 429 };
      }
      if (silhouette === 'jorts') {
        return { url: '/sprites/clothes/leg/leg_11.png', aspect: 425 / 503 };
      }
      if (silhouette === 'athletic-shorts') {
        return { url: '/sprites/clothes/leg/leg_12.png', aspect: 408 / 321 };
      }
      if (silhouette === 'cargo') {
        return { url: '/sprites/clothes/leg/leg_07.png', aspect: 388 / 708 };
      }
      if (silhouette === 'joggers') {
        return { url: '/sprites/clothes/leg/leg_08.png', aspect: 344 / 705 };
      }
      if (silhouette === 'trouser') {
        if (f.includes('slim') || f.includes('skinny')) {
          return { url: '/sprites/clothes/leg/leg_06.png', aspect: 302 / 695 };
        }
        if (f.includes('tapered')) {
          return { url: '/sprites/clothes/leg/leg_05.png', aspect: 318 / 693 };
        }
        return { url: '/sprites/clothes/leg/leg_09.png', aspect: 383 / 706 };
      }
      if (silhouette === 'chino' || silhouette === 'corduroy') {
        if (f.includes('baggy') || f.includes('wide') || f.includes('loose')) {
          return { url: '/sprites/clothes/leg/leg_09.png', aspect: 383 / 706 };
        }
        if (f.includes('slim') || f.includes('skinny')) {
          return { url: '/sprites/clothes/leg/leg_06.png', aspect: 302 / 695 };
        }
        return { url: '/sprites/clothes/leg/leg_05.png', aspect: 318 / 693 };
      }
      // jeans reacts dynamically to Fit!
      if (f.includes('baggy') || f.includes('wide') || f.includes('loose')) {
        return { url: '/sprites/clothes/leg/leg_01.png', aspect: 389 / 692 };
      }
      if (f.includes('barrel') || f.includes('balloon')) {
        return { url: '/sprites/clothes/leg/leg_02.png', aspect: 358 / 696 };
      }
      if (f.includes('bootcut') || f.includes('flare')) {
        return { url: '/sprites/clothes/leg/leg_04.png', aspect: 329 / 693 };
      }
      if (f.includes('slim') || f.includes('skinny')) {
        return { url: '/sprites/clothes/leg/leg_06.png', aspect: 302 / 695 };
      }
      if (f.includes('tapered')) {
        return { url: '/sprites/clothes/leg/leg_05.png', aspect: 318 / 693 };
      }
      return { url: '/sprites/clothes/leg/leg_03.png', aspect: 301 / 693 };
    }

    case 'socks': {
      if (silhouette === 'no-show') {
        return { url: '/sprites/clothes/shoes/shoes_01.png', aspect: 356 / 320 };
      }
      if (silhouette === 'ankle') {
        return { url: '/sprites/clothes/shoes/shoes_02.png', aspect: 324 / 339 };
      }
      if (silhouette === 'knee-high') {
        return { url: '/sprites/clothes/shoes/shoes_04.png', aspect: 342 / 481 };
      }
      return { url: '/sprites/clothes/shoes/shoes_03.png', aspect: 342 / 411 };
    }

    case 'shoes': {
      const sleek = f.includes('slim') || f.includes('sleek');
      if (silhouette === 'high-top') {
        return { url: '/sprites/clothes/shoes/shoes_05.png', aspect: 395 / 366 };
      }
      if (silhouette === 'chunky') {
        return { url: '/sprites/clothes/shoes/shoes_06.png', aspect: 433 / 351 };
      }
      if (silhouette === 'loafer') {
        return sleek
          ? { url: '/sprites/clothes/shoes/shoes_13.png', aspect: 390 / 362 }
          : { url: '/sprites/clothes/shoes/shoes_07.png', aspect: 404 / 403 };
      }
      if (silhouette === 'derby') {
        return sleek
          ? { url: '/sprites/clothes/shoes/shoes_14.png', aspect: 385 / 359 }
          : { url: '/sprites/clothes/shoes/shoes_08.png', aspect: 403 / 389 };
      }
      if (silhouette === 'mary-jane') {
        return { url: '/sprites/clothes/shoes/shoes_09.png', aspect: 372 / 371 };
      }
      if (silhouette === 'chelsea') {
        return sleek
          ? { url: '/sprites/clothes/shoes/shoes_15.png', aspect: 380 / 393 }
          : { url: '/sprites/clothes/shoes/shoes_10.png', aspect: 399 / 417 };
      }
      if (silhouette === 'work-boot' || silhouette === 'desert-boot') {
        return { url: '/sprites/clothes/shoes/shoes_11.png', aspect: 410 / 459 };
      }
      if (silhouette === 'combat-boot') {
        return { url: '/sprites/clothes/shoes/shoes_16.png', aspect: 405 / 431 };
      }
      if (silhouette === 'sandals') {
        return { url: '/sprites/clothes/shoes/shoes_17.png', aspect: 405 / 334 };
      }
      if (silhouette === 'slides') {
        return {
          url: '/sprites/clothes/shoes/shoes_18.png',
          aspect: 407 / 349,
          halfMirror: 'left',
        };
      }
      if (silhouette === 'clogs') {
        return {
          url: '/sprites/clothes/shoes/shoes_18.png',
          aspect: 407 / 349,
          halfMirror: 'right',
        };
      }
      return { url: '/sprites/clothes/shoes/shoes_12.png', aspect: 393 / 382 };
    }

    case 'bag': {
      if (silhouette === 'tote') {
        return { url: '/sprites/clothes/accessory/assesory_01.png', aspect: 400 / 523 };
      }
      if (silhouette === 'crossbody') {
        return { url: '/sprites/clothes/accessory/assesory_02.png', aspect: 394 / 288 };
      }
      if (silhouette === 'shoulder') {
        return { url: '/sprites/clothes/accessory/assesory_03.png', aspect: 365 / 527 };
      }
      if (silhouette === 'backpack') {
        return { url: '/sprites/clothes/accessory/assesory_04.png', aspect: 346 / 466 };
      }
      if (silhouette === 'sling') {
        return { url: '/sprites/clothes/accessory/assesory_05.png', aspect: 379 / 291 };
      }
      return { url: '/sprites/clothes/accessory/assesory_06.png', aspect: 251 / 433 };
    }

    case 'watch': {
      if (silhouette === 'dress-watch' || f.includes('slim') || f.includes('vintage')) {
        return { url: '/sprites/clothes/accessory/assesory_15.png', aspect: 186 / 343 };
      }
      return { url: '/sprites/clothes/accessory/assesory_14.png', aspect: 186 / 286 };
    }

    case 'bracelet':
      return { url: '/sprites/clothes/accessory/assesory_16.png', aspect: 400 / 206 };

    case 'ring':
      return { url: '/sprites/clothes/accessory/assesory_17.png', aspect: 156 / 102 };
  }
}

/**
 * Computes exact anatomical bounding box (in 380x680 SVG coordinates) for each garment
 * aligned to the mannequin (drawn at x=95.5, y=26, w=189, h=618, centerX=190).
 *
 * Measured mannequin landmarks (SVG Y):
 * - Head top: 31 | Eyes: 70 | Earlobes: 79 | Chin: 107
 * - Neck base: 122..132 | Shoulders: 136..146 | Chest: 200
 * - Waist: 266 (high) / 282 (mid) / 298 (low) | Wrists: 326 | Crotch: 342
 * - Knees: 468 | Ankles: 598 | Soles bottom: 641
 */
export function getSpritePlacement(
  category: CategoryId,
  silhouette: string,
  resolved: ResolvedSprite,
  options: {
    fit?: string;
    rise?: BottomRise;
    stylingState?: StylingState;
    mannequin: MannequinOption;
    rigJoints?: ComputedRigJoints;
  },
): SpriteBox {
  const cx = 190;
  const { fit, rise, mannequin, rigJoints } = options;
  const f = (fit ?? '').toLowerCase();
  const bw = mannequin.bodyWidthScale;
  const ww = mannequin.waistWidthScale;

  const waistY = rise === 'High-waist' ? 266 : rise === 'Low-rise' ? 298 : 282;

  const centered = (w: number, h: number, y: number, dx = 0): SpriteBox => ({
    x: cx - w / 2 + dx,
    y,
    w,
    h,
  });

  const fromWidth = (w: number, y: number, dx = 0): SpriteBox => {
    const h = w / resolved.aspect;
    return centered(w, h, y, dx);
  };

  const fromWidthBottom = (w: number, bottomY: number, dx = 0): SpriteBox => {
    const h = w / resolved.aspect;
    return centered(w, h, bottomY - h, dx);
  };

  switch (category) {
    case 'hat': {
      if (silhouette === 'fedora') return fromWidth(106, 7);
      if (silhouette === 'bucket') return fromWidth(94, 13);
      if (silhouette === 'beret') return fromWidth(86, 13, 4);
      if (silhouette === 'beanie') return fromWidth(68, 13);
      if (silhouette === 'visor') return fromWidth(72, 29);
      // cap
      return fromWidth(72, 14);
    }

    case 'glasses': {
      const gw = f.includes('narrow') ? 54 : f.includes('oversized') ? 66 : 60;
      const gh = gw / resolved.aspect;
      return centered(gw, gh, 70 - gh / 2);
    }

    case 'earrings':
      return centered(68, 22, 79);

    case 'scarf': {
      if (silhouette === 'necktie') {
        return fromWidth(40, 118);
      }
      if (
        silhouette === 'neckerchief' ||
        silhouette === 'bandana' ||
        silhouette === 'bowtie'
      ) {
        return fromWidth(56, 108);
      }
      // wool scarf
      return fromWidth(86, 104);
    }

    case 'necklace': {
      if (
        silhouette === 'pearl' ||
        silhouette === 'beaded' ||
        silhouette === 'choker'
      ) {
        return fromWidth(48, 112);
      }
      return fromWidth(46, 114);
    }

    case 'inner': {
      if (silhouette === 'camisole') {
        return fromWidth(104 * bw, 122);
      }
      if (silhouette === 'tank') {
        return fromWidth(112 * bw, 118);
      }
      if (silhouette === 'crop-top') {
        return fromWidth(208 * bw, 110);
      }
      if (silhouette === 'turtleneck') {
        return fromWidth(218 * bw, 98);
      }
      if (silhouette === 'dress-shirt') {
        return fromWidth(226 * bw, 102);
      }
      if (silhouette === 'long-tee') {
        return fromWidth(228 * bw, 106);
      }
      if (silhouette === 'polo') {
        return fromWidth(202 * bw, 110);
      }
      if (silhouette === 'vneck-tee') {
        return fromWidth(192 * bw, 112);
      }
      // crew-tee variations
      if (f.includes('oversized') || f.includes('loose')) {
        return fromWidth(226 * bw, 110);
      }
      if (f.includes('boxy') || f.includes('cropped')) {
        return fromWidth(220 * bw, 112);
      }
      if (f.includes('slim') || f.includes('fitted')) {
        return fromWidth(178 * bw, 114);
      }
      return fromWidth(202 * bw, 112);
    }

    case 'mid': {
      if (silhouette === 'utility-vest') {
        return fromWidth(152 * bw, 112);
      }
      if (silhouette === 'vest') {
        return f.includes('oversized') || f.includes('relaxed')
          ? fromWidth(164 * bw, 110)
          : fromWidth(148 * bw, 112);
      }
      if (silhouette === 'hoodie') {
        return f.includes('cropped')
          ? fromWidth(224 * bw, 100)
          : fromWidth(234 * bw, 98);
      }
      if (silhouette === 'cardigan') {
        if (f.includes('longline')) {
          return fromWidth(222 * bw, 104);
        }
        if (f.includes('cropped')) {
          return fromWidth(218 * bw, 106);
        }
        return fromWidth(226 * bw, 104);
      }
      if (silhouette === 'flannel' || silhouette === 'oxford') {
        return fromWidth(230 * bw, 102);
      }
      // crewneck sweater
      return f.includes('oversized') || f.includes('drop')
        ? fromWidth(236 * bw, 106)
        : fromWidth(224 * bw, 106);
    }

    case 'outer': {
      const isOpen = options.stylingState === 'Open Front';
      if (silhouette === 'trench') {
        return isOpen ? fromWidth(256 * bw, 90) : fromWidth(232 * bw, 100);
      }
      if (silhouette === 'puffer') {
        if (f.includes('cropped')) {
          return isOpen ? fromWidth(246 * bw, 92) : fromWidth(242 * bw, 92);
        }
        return f.includes('oversized') || f.includes('boxy')
          ? fromWidth((isOpen ? 252 : 248) * bw, 86)
          : fromWidth((isOpen ? 246 : 240) * bw, 90);
      }
      if (silhouette === 'bomber') {
        return f.includes('cropped')
          ? fromWidth((isOpen ? 238 : 230) * bw, isOpen ? 98 : 102)
          : fromWidth((isOpen ? 246 : 238) * bw, isOpen ? 98 : 102);
      }
      if (silhouette === 'leather') {
        return fromWidth((isOpen ? 236 : 224) * bw, isOpen ? 98 : 100);
      }
      if (silhouette === 'blazer') {
        return f.includes('oversized') || f.includes('boxy') || f.includes('relaxed')
          ? fromWidth((isOpen ? 242 : 236) * bw, isOpen ? 96 : 100)
          : fromWidth((isOpen ? 234 : 224) * bw, isOpen ? 98 : 102);
      }
      // trucker / chore / overshirt / windbreaker
      return fromWidth((isOpen ? 246 : 244) * bw, isOpen ? 96 : 98);
    }

    case 'one_piece': {
      if (silhouette === 'jumpsuit') {
        return fromWidth(234 * bw, 112);
      }
      if (silhouette === 'overalls') {
        return fromWidth(164 * ww, 116);
      }
      if (f.includes('bodycon')) {
        return fromWidth(144 * bw, 118);
      }
      if (f.includes('shift') || f.includes('loose')) {
        return fromWidth(170 * bw, 118);
      }
      if (f.includes('wrap')) {
        return fromWidth(184 * bw, 116);
      }
      // A-line dress
      return fromWidth(216 * bw, 118);
    }

    case 'belt': {
      const h = silhouette === 'western' || f.includes('wide') ? 28 : 22;
      const w = 122 * ww;
      return centered(w, h, waistY - 1);
    }

    case 'pants': {
      if (silhouette === 'mini-skirt') {
        return fromWidth(188 * ww, waistY - 2);
      }
      if (silhouette === 'midi-skirt') {
        return f.includes('pencil')
          ? fromWidth(154 * ww, waistY - 2)
          : fromWidth(196 * ww, waistY - 2);
      }
      if (silhouette === 'maxi-skirt') {
        return fromWidth(196 * ww, waistY - 2);
      }
      if (silhouette === 'pleated-skirt') {
        return f.includes('a-line')
          ? fromWidth(194 * ww, waistY - 2)
          : fromWidth(198 * ww, waistY - 2);
      }
      if (silhouette === 'athletic-shorts') {
        return fromWidth(154 * ww, waistY - 2);
      }
      if (silhouette === 'shorts') {
        return fromWidth(156 * ww, waistY - 2);
      }
      if (silhouette === 'jorts') {
        return fromWidth(164 * ww, waistY - 2);
      }
      // Full-length pants reach from waistY down to ankle/top of shoe (y≈616)
      const pantH = Math.max(314, 616 - waistY);
      const naturalW = pantH * resolved.aspect;
      const pantW = Math.min(204, Math.max(134, naturalW * (1.02 + (ww - 1) * 0.9)));
      return centered(pantW, pantH, waistY - 2);
    }

    case 'socks': {
      const w = mannequin.footWidth + 6;
      const targetH =
        silhouette === 'no-show'
          ? 64
          : silhouette === 'ankle'
            ? 84
            : silhouette === 'knee-high'
              ? 162
              : 118;
      return {
        ...centered(w, targetH, 645 - targetH),
        fitFill: true,
      };
    }

    case 'shoes': {
      const chunky = f.includes('chunky') || f.includes('platform');
      const sizeMul = chunky ? 1.07 : 1.0;
      const isTall = ['high-top', 'chelsea', 'combat-boot', 'work-boot', 'desert-boot'].includes(
        silhouette,
      );
      const w = ((mannequin.footWidth + 12) / 0.93) * sizeMul;
      const natH = w / resolved.aspect;
      // Low-top shoe PNGs are drawn in 3/4 overhead perspective; gentle vertical fit keeps ankle height realistic
      const h = isTall ? Math.min(natH, 118) : Math.min(natH * 0.78, 94);
      return {
        ...centered(w, h, 648 - h),
        fitFill: true,
      };
    }

    case 'bag': {
      const rwX = rigJoints ? rigJoints.wristR.x : mannequin.rightWristX;
      const rwY = rigJoints ? rigJoints.wristR.y : 316;
      if (silhouette === 'tote') {
        return { x: rwX - 18, y: rwY + 14, w: 82, h: 107 };
      }
      if (silhouette === 'shoulder') {
        return { x: rwX - 16, y: Math.min(rwY - 22, 296), w: 78, h: 112 };
      }
      if (silhouette === 'clutch') {
        return { x: rwX - 10, y: rwY + 14, w: 54, h: 93 };
      }
      if (silhouette === 'crossbody') {
        return { x: 214, y: 274, w: 84, h: 61 };
      }
      if (silhouette === 'sling') {
        return { x: 146, y: 180, w: 96, h: 74, rotate: -14 };
      }
      // backpack — centered behind shoulders so top & side contours peek cleanly
      return { x: 104, y: 112, w: 172, h: 232 };
    }

    case 'watch': {
      const lwX = rigJoints ? rigJoints.wristL.x : mannequin.leftWristX;
      const lwY = rigJoints ? rigJoints.wristL.y : 312;
      return {
        x: lwX - 10,
        y: lwY - 14,
        w: 20,
        h: 30,
        rotate: rigJoints?.leftWristAngle ?? 0,
      };
    }

    case 'bracelet': {
      const rwX = rigJoints ? rigJoints.wristR.x : mannequin.rightWristX;
      const rwY = rigJoints ? rigJoints.wristR.y : 312;
      return {
        x: rwX - 10,
        y: rwY - 5,
        w: 20,
        h: 11,
        rotate: rigJoints?.rightWristAngle ?? 0,
      };
    }

    case 'ring': {
      const rwX = rigJoints ? rigJoints.wristR.x : mannequin.rightWristX;
      const rwY = rigJoints ? rigJoints.wristR.y : 316;
      const angle = rigJoints?.rightWristAngle ?? 0;
      const rad = (angle * Math.PI) / 180;
      const fingerX = rwX - Math.sin(rad) * 26 + Math.cos(rad) * 2;
      const fingerY = rwY + Math.cos(rad) * 26 + Math.sin(rad) * 2;
      return {
        x: fingerX - 6,
        y: fingerY - 4,
        w: 12,
        h: 8,
        rotate: angle,
      };
    }
  }
}
