import React from 'react';
import { CategoryId, PatternType, StylingState } from '../types/outfit';
import { resolveGarmentSprite } from '../data/spriteCatalog';
import { TintedSprite } from './SpriteLayer';

interface GarmentThumbnailProps {
  category: CategoryId;
  silhouette: string;
  color: string;
  pattern: PatternType;
  fit?: string;
  stylingState?: StylingState;
  className?: string;
}

export const GarmentThumbnail: React.FC<GarmentThumbnailProps> = ({
  category,
  silhouette,
  color,
  pattern,
  fit,
  stylingState,
  className = 'w-full h-full',
}) => {
  const uid = React.useId().replace(/:/g, '');
  const sprite = resolveGarmentSprite(category, silhouette, fit, stylingState);

  return (
    <svg
      viewBox="0 0 120 120"
      className={className}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <defs>
        <filter id={`${uid}-lift`} x="-14%" y="-12%" width="128%" height="130%">
          <feDropShadow
            dx="0.8"
            dy="2.2"
            stdDeviation="1.8"
            floodColor="#161615"
            floodOpacity="0.14"
          />
        </filter>
      </defs>

      <g filter={`url(#${uid}-lift)`}>
        <TintedSprite
          uid={uid}
          sprite={sprite}
          x={10}
          y={10}
          w={100}
          h={100}
          color={color}
          pattern={pattern}
        />
      </g>
    </svg>
  );
};
