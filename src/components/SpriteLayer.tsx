import React from 'react';
import { PatternType } from '../types/outfit';
import { getEffectiveTintHex, ResolvedSprite } from '../data/spriteCatalog';
import { isLightColor } from '../utils/colorHarmony';

interface TintedSpriteProps {
  uid: string;
  sprite: ResolvedSprite;
  /** Optional explicit PNG URL (e.g. sprite.fgUrl or sprite.bgUrl for Hamburger layered rendering) */
  urlOverride?: string;
  x: number;
  y: number;
  w: number;
  h: number;
  color: string;
  pattern?: PatternType;
  opacity?: number;
  rotate?: number;
  /** Optional clip bounds for tucked-in shirts (clipBottomY) or socks under full pants (clipTopY) */
  clipTopY?: number;
  clipBottomY?: number;
  /** Render as paired left/right hoops on mannequin earlobes */
  splitEarrings?: boolean;
  /** Fill exact bounding box (preserveAspectRatio="none") for subtle perspective alignment */
  fitFill?: boolean;
  /** Symmetric horizontal spacing offset between left & right halves of a paired sprite (e.g. shoes) */
  pairSpread?: number;
}

/**
 * Renders a white-base transparent PNG fashion sprite inside SVG with:
 * 1. Rich multiply color tinting (preserves crisp black outlines + grey shading).
 * 2. Optional pattern overlay strictly masked to the garment interior via luminance mask.
 * 3. Support for mirrored half-sprites (slides/clogs in shoes_18.png), split earrings, and pair spread.
 */
export const TintedSprite: React.FC<TintedSpriteProps> = ({
  uid,
  sprite,
  urlOverride,
  x,
  y,
  w,
  h,
  color,
  pattern = 'solid',
  opacity = 1,
  rotate,
  clipTopY,
  clipBottomY,
  splitEarrings = false,
  fitFill = false,
  pairSpread = 0,
}) => {
  const imageHref = urlOverride ?? sprite.url;
  const tintHex = getEffectiveTintHex(color);
  const filterId = `${uid}-tint`;
  const maskId = `${uid}-mask`;
  const patId = `${uid}-pat`;
  const clipId = `${uid}-clip`;
  const leftClipId = `${uid}-half-l`;
  const rightClipId = `${uid}-half-r`;
  const aspectMode = fitFill ? 'none' : 'xMidYMid meet';

  const light = isLightColor(tintHex);
  const patDark = light ? 'rgba(22,22,21,0.22)' : 'rgba(255,255,255,0.24)';
  const patSubtle = light ? 'rgba(22,22,21,0.1)' : 'rgba(255,255,255,0.13)';

  const renderSpriteImage = (suffix: string) => {
    const lClip = `${leftClipId}-${suffix}`;
    const rClip = `${rightClipId}-${suffix}`;

    if (splitEarrings) {
      // assesory_18 has two hoops side by side; draw left hoop on left earlobe & right hoop on right earlobe
      const hoopW = Math.max(4, w * (11 / 68));
      const hoopH = Math.max(6, h * (19 / 22));
      const leftX = x;
      const rightX = x + w - hoopW;
      return (
        <>
          <clipPath id={lClip}>
            <rect x={leftX} y={y} width={hoopW} height={hoopH} />
          </clipPath>
          <clipPath id={rClip}>
            <rect x={rightX} y={y} width={hoopW} height={hoopH} />
          </clipPath>
          <image
            href={imageHref}
            x={leftX}
            y={y}
            width={hoopW * 2}
            height={hoopH}
            preserveAspectRatio="none"
            clipPath={`url(#${lClip})`}
          />
          <image
            href={imageHref}
            x={rightX - hoopW}
            y={y}
            width={hoopW * 2}
            height={hoopH}
            preserveAspectRatio="none"
            clipPath={`url(#${rClip})`}
          />
        </>
      );
    }

    const halfW = w / 2;
    const halfSpread = pairSpread / 2;

    if (sprite.halfMirror === 'left') {
      // Left half of shoes_18 is a slide; draw it on left AND horizontally mirrored on right
      return (
        <>
          <clipPath id={lClip}>
            <rect x={x} y={y} width={halfW} height={h} />
          </clipPath>
          <g transform={halfSpread ? `translate(${-halfSpread}, 0)` : undefined}>
            <image
              href={imageHref}
              x={x}
              y={y}
              width={w}
              height={h}
              preserveAspectRatio={aspectMode}
              clipPath={`url(#${lClip})`}
            />
          </g>
          <g transform={`translate(${2 * (x + halfW) + halfSpread}, 0) scale(-1, 1)`}>
            <image
              href={imageHref}
              x={x}
              y={y}
              width={w}
              height={h}
              preserveAspectRatio={aspectMode}
              clipPath={`url(#${lClip})`}
            />
          </g>
        </>
      );
    }

    if (sprite.halfMirror === 'right') {
      // Right half of shoes_18 is a clog; draw it on right AND horizontally mirrored on left
      return (
        <>
          <clipPath id={rClip}>
            <rect x={x + halfW} y={y} width={halfW} height={h} />
          </clipPath>
          <g transform={halfSpread ? `translate(${halfSpread}, 0)` : undefined}>
            <image
              href={imageHref}
              x={x}
              y={y}
              width={w}
              height={h}
              preserveAspectRatio={aspectMode}
              clipPath={`url(#${rClip})`}
            />
          </g>
          <g transform={`translate(${2 * (x + halfW) - halfSpread}, 0) scale(-1, 1)`}>
            <image
              href={imageHref}
              x={x}
              y={y}
              width={w}
              height={h}
              preserveAspectRatio={aspectMode}
              clipPath={`url(#${rClip})`}
            />
          </g>
        </>
      );
    }

    if (Math.abs(pairSpread) >= 0.25) {
      // Split symmetrically down the center so left & right shoes move closer or further apart
      return (
        <>
          <clipPath id={lClip}>
            <rect x={x} y={y} width={halfW} height={h} />
          </clipPath>
          <clipPath id={rClip}>
            <rect x={x + halfW} y={y} width={halfW} height={h} />
          </clipPath>
          <g transform={`translate(${-halfSpread}, 0)`}>
            <image
              href={imageHref}
              x={x}
              y={y}
              width={w}
              height={h}
              preserveAspectRatio={aspectMode}
              clipPath={`url(#${lClip})`}
            />
          </g>
          <g transform={`translate(${halfSpread}, 0)`}>
            <image
              href={imageHref}
              x={x}
              y={y}
              width={w}
              height={h}
              preserveAspectRatio={aspectMode}
              clipPath={`url(#${rClip})`}
            />
          </g>
        </>
      );
    }

    return (
      <image
        href={imageHref}
        x={x}
        y={y}
        width={w}
        height={h}
        preserveAspectRatio={aspectMode}
      />
    );
  };

  const renderPatternDef = () => {
    if (pattern === 'solid') return null;

    if (pattern === 'stripe') {
      return (
        <pattern id={patId} width="10" height="8" patternUnits="userSpaceOnUse">
          <rect x="0" y="0" width="10" height="2.4" fill={patDark} />
        </pattern>
      );
    }

    if (pattern === 'ribbed') {
      return (
        <pattern id={patId} width="4" height="10" patternUnits="userSpaceOnUse">
          <line x1="2" y1="0" x2="2" y2="10" stroke={patDark} strokeWidth="1.1" />
        </pattern>
      );
    }

    if (pattern === 'plaid') {
      return (
        <pattern id={patId} width="14" height="14" patternUnits="userSpaceOnUse">
          <rect x="0" y="0" width="14" height="3.5" fill={patSubtle} />
          <rect x="0" y="0" width="3.5" height="14" fill={patSubtle} />
          <line x1="0" y1="9" x2="14" y2="9" stroke={patDark} strokeWidth="1.1" />
          <line x1="9" y1="0" x2="9" y2="14" stroke={patDark} strokeWidth="1.1" />
        </pattern>
      );
    }

    if (pattern === 'denim') {
      return (
        <pattern
          id={patId}
          width="5"
          height="5"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(38)"
        >
          <line x1="0" y1="1.5" x2="5" y2="1.5" stroke={patSubtle} strokeWidth="1" />
          <line x1="0" y1="3.8" x2="5" y2="3.8" stroke="rgba(255,255,255,0.14)" strokeWidth="0.7" />
        </pattern>
      );
    }

    if (pattern === 'graphic') {
      return (
        <pattern id={patId} width="18" height="18" patternUnits="userSpaceOnUse">
          <rect x="3" y="3" width="6" height="6" fill="none" stroke={patDark} strokeWidth="1" />
          <path d="M11 15 L14 9 L17 15 Z" fill={patSubtle} stroke={patDark} strokeWidth="0.8" />
        </pattern>
      );
    }

    if (pattern === 'floral') {
      return (
        <pattern id={patId} width="16" height="16" patternUnits="userSpaceOnUse">
          <circle cx="5" cy="5" r="1.2" fill={patDark} />
          <circle cx="5" cy="3" r="1" fill={patSubtle} />
          <circle cx="5" cy="7" r="1" fill={patSubtle} />
          <circle cx="3" cy="5" r="1" fill={patSubtle} />
          <circle cx="7" cy="5" r="1" fill={patSubtle} />
          <circle cx="12.5" cy="12.5" r="1.1" fill={patDark} />
        </pattern>
      );
    }

    // heather
    return (
      <pattern id={patId} width="6" height="6" patternUnits="userSpaceOnUse">
        <circle cx="1.5" cy="1.8" r="0.8" fill={patDark} />
        <circle cx="4.6" cy="4.2" r="0.7" fill={patSubtle} />
      </pattern>
    );
  };

  const cx = x + w / 2;
  const cy = y + h / 2;
  const groupTransform = rotate ? `rotate(${rotate} ${cx} ${cy})` : undefined;

  const spreadPad = Math.max(0, pairSpread / 2);
  const hasClip = clipTopY !== undefined || clipBottomY !== undefined;
  const clipRectY = clipTopY !== undefined ? clipTopY : y - 10;
  const clipRectBottom = clipBottomY !== undefined ? clipBottomY : y + h + 10;
  const clipRectH = Math.max(0, clipRectBottom - clipRectY);

  return (
    <g
      opacity={opacity}
      transform={groupTransform}
      clipPath={hasClip ? `url(#${clipId})` : undefined}
    >
      <defs>
        <filter id={filterId} colorInterpolationFilters="sRGB">
          <feFlood floodColor={tintHex} result="flood" />
          <feComposite in="flood" in2="SourceAlpha" operator="in" result="tinted" />
          <feBlend in="SourceGraphic" in2="tinted" mode="multiply" />
        </filter>

        {hasClip && (
          <clipPath id={clipId}>
            <rect
              x={x - 10 - spreadPad}
              y={clipRectY}
              width={w + 20 + spreadPad * 2}
              height={clipRectH}
            />
          </clipPath>
        )}

        {pattern !== 'solid' && !splitEarrings && (
          <>
            {renderPatternDef()}
            <mask id={maskId}>{renderSpriteImage('mask')}</mask>
          </>
        )}
      </defs>

      {/* Main tinted PNG sprite */}
      <g filter={`url(#${filterId})`}>{renderSpriteImage('main')}</g>

      {/* Subtle pattern texture strictly inside white fabric regions */}
      {pattern !== 'solid' && !splitEarrings && (
        <rect
          x={x - spreadPad}
          y={y}
          width={w + spreadPad * 2}
          height={h}
          fill={`url(#${patId})`}
          mask={`url(#${maskId})`}
          pointerEvents="none"
        />
      )}
    </g>
  );
};
