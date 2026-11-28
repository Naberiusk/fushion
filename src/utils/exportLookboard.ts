import { CATEGORIES } from '../data/wardrobe';
import { GarmentItem, OutfitState } from '../types/outfit';
import { analyzeOutfitHarmony, getColorName } from './colorHarmony';

function imageUrlToDataUrl(href: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const c = document.createElement('canvas');
        c.width = img.naturalWidth || img.width;
        c.height = img.naturalHeight || img.height;
        const cctx = c.getContext('2d');
        if (!cctx) {
          reject(new Error('Canvas context unavailable'));
          return;
        }
        cctx.drawImage(img, 0, 0);
        resolve(c.toDataURL('image/png'));
      } catch (err) {
        reject(err);
      }
    };
    img.onerror = () => reject(new Error(`Failed to load sprite: ${href}`));
    img.src = href;
  });
}

async function inlineSvgImages(svg: SVGSVGElement): Promise<void> {
  const imageEls = Array.from(svg.querySelectorAll('image'));
  const cache = new Map<string, Promise<string>>();

  await Promise.all(
    imageEls.map(async (imgEl) => {
      const href =
        imgEl.getAttribute('href') ||
        imgEl.getAttributeNS('http://www.w3.org/1999/xlink', 'href');
      if (!href || href.startsWith('data:')) return;

      let dataUrlPromise = cache.get(href);
      if (!dataUrlPromise) {
        dataUrlPromise = imageUrlToDataUrl(href);
        cache.set(href, dataUrlPromise);
      }

      try {
        const dataUrl = await dataUrlPromise;
        imgEl.setAttribute('href', dataUrl);
        imgEl.setAttributeNS('http://www.w3.org/1999/xlink', 'xlink:href', dataUrl);
      } catch {
        // Keep original href if image loading fails
      }
    }),
  );
}

export async function exportLookboardPng(
  svgElement: SVGSVGElement | null,
  title: string,
  outfit: OutfitState,
  wardrobe: GarmentItem[],
): Promise<boolean> {
  if (!svgElement) return false;

  const width = 1280;
  const height = 980;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return false;

  ctx.fillStyle = '#FAF9F5';
  ctx.fillRect(0, 0, width, height);

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(36, 36, width - 72, height - 72);
  ctx.strokeStyle = '#161615';
  ctx.lineWidth = 1.25;
  ctx.strokeRect(36, 36, width - 72, height - 72);

  const cloned = svgElement.cloneNode(true) as SVGSVGElement;
  cloned.querySelectorAll('[data-rig-overlay="true"]').forEach((el) => el.remove());
  cloned.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  cloned.setAttribute('xmlns:xlink', 'http://www.w3.org/1999/xlink');
  cloned.setAttribute('viewBox', '0 0 380 680');
  cloned.setAttribute('width', '460');
  cloned.setAttribute('height', '820');
  await inlineSvgImages(cloned);

  const svgXml = new XMLSerializer().serializeToString(cloned);
  const svgBlob = new Blob([svgXml], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(svgBlob);

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = reject;
      image.src = url;
    });

    ctx.fillStyle = '#FCFBF8';
    ctx.fillRect(68, 68, 480, 844);
    ctx.strokeStyle = '#DDD9CF';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(68, 68, 480, 844);

    const drawH = 780;
    const drawW = (380 / 680) * drawH;
    const drawX = 68 + (480 - drawW) / 2;
    const drawY = 100;
    ctx.drawImage(img, drawX, drawY, drawW, drawH);

    const rightX = 592;
    const stripW = 612;

    // Japanese Hanko seal at top-right corner
    ctx.strokeStyle = '#B8332A';
    ctx.lineWidth = 2;
    ctx.strokeRect(rightX + stripW - 36, 76, 36, 36);
    ctx.fillStyle = '#B8332A';
    ctx.font = '700 20px "Shippori Mincho", serif';
    ctx.textAlign = 'center';
    ctx.fillText('融', rightX + stripW - 18, 102);
    ctx.textAlign = 'left';

    ctx.fillStyle = '#B8332A';
    ctx.font = '600 14px "Shippori Mincho", "IBM Plex Sans Thai", serif';
    ctx.fillText('FU-SHI-ON (BETA)  ·  FUSION THE FASHION  /  コーディネート', rightX, 106);

    ctx.fillStyle = '#161615';
    ctx.font = '600 32px "Shippori Mincho", "IBM Plex Sans Thai", serif';
    ctx.fillText(title || 'ชุดแมตช์ประจำวัน', rightX, 150);

    const analysis = analyzeOutfitHarmony(outfit, wardrobe);
    ctx.fillStyle = '#5C5953';
    ctx.font = '400 16px "IBM Plex Sans Thai", sans-serif';
    ctx.fillText(
      `${analysis.harmonyTitle}  ·  ${analysis.formalityLabel}  ·  ${analysis.equippedCount} ชิ้น`,
      rightX,
      182,
    );

    // Palette strip
    const stripY = 204;
    const totalWeight = analysis.palette.reduce((s, p) => s + p.weight, 0) || 1;
    let cursorX = rightX;
    analysis.palette.forEach((swatch) => {
      const w = (swatch.weight / totalWeight) * stripW;
      ctx.fillStyle = swatch.hex;
      ctx.fillRect(cursorX, stripY, Math.max(w, 6), 22);
      cursorX += w;
    });
    ctx.strokeStyle = 'rgba(22,22,21,0.18)';
    ctx.strokeRect(rightX, stripY, stripW, 22);

    // Active items list (up to 17 rows cleanly spaced)
    const byId = new Map(wardrobe.map((i) => [i.id, i]));
    const activeRows = CATEGORIES.filter((cat) => outfit[cat.id] !== null);
    let rowY = 272;
    const rowStep = Math.min(44, Math.floor(600 / Math.max(activeRows.length, 1)));

    activeRows.forEach((cat) => {
      const slot = outfit[cat.id]!;
      const item = byId.get(slot.itemId);

      ctx.fillStyle = '#8C877E';
      ctx.font = '500 13px "IBM Plex Mono", monospace';
      ctx.fillText(cat.indexLabel, rightX, rowY);

      ctx.fillStyle = '#161615';
      ctx.font = '600 14px "IBM Plex Sans Thai", sans-serif';
      ctx.fillText(cat.label, rightX + 30, rowY);

      ctx.fillStyle = slot.color;
      ctx.beginPath();
      ctx.arc(rightX + 204, rowY - 5, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.22)';
      ctx.stroke();

      const metaBits = [getColorName(slot.color), slot.fit, slot.rise, slot.stylingState]
        .filter(Boolean)
        .join(' · ');

      ctx.fillStyle = '#262523';
      ctx.font = '400 14px "IBM Plex Sans Thai", sans-serif';
      ctx.fillText(
        `${item?.name ?? cat.label} (${metaBits})`,
        rightX + 220,
        rowY,
        stripW - 224,
      );

      ctx.strokeStyle = '#ECE8DF';
      ctx.beginPath();
      ctx.moveTo(rightX, rowY + Math.round(rowStep * 0.34));
      ctx.lineTo(rightX + stripW, rowY + Math.round(rowStep * 0.34));
      ctx.stroke();

      rowY += rowStep;
    });

    ctx.fillStyle = '#6E6A63';
    ctx.font = '400 14px "IBM Plex Sans Thai", sans-serif';
    ctx.fillText(`เหมาะสำหรับ: ${analysis.weatherLabel}`, rightX, 902);

    const pngUrl = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = pngUrl;
    a.download = `fu-shi-on-lookboard-${Date.now()}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    return true;
  } finally {
    URL.revokeObjectURL(url);
  }
}
