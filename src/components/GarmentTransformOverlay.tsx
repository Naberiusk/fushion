import React, { useRef, useState } from 'react';
import { SpriteBox } from '../data/spriteCatalog';
import { GarmentTransform } from '../types/outfit';

export const DEFAULT_GARMENT_TRANSFORM: GarmentTransform = {
  offsetX: 0,
  offsetY: 0,
  scaleX: 1,
  scaleY: 1,
  rotate: 0,
  pairSpread: 0,
};

export const TRANSFORM_LIMITS = {
  offsetX: [-120, 120] as const,
  offsetY: [-150, 150] as const,
  scale: [0.5, 1.85] as const,
  rotate: [-45, 45] as const,
  pairSpread: [-28, 68] as const,
};

export function isTransformModified(t?: GarmentTransform): boolean {
  if (!t) return false;
  return (
    Math.abs(t.offsetX) >= 0.5 ||
    Math.abs(t.offsetY) >= 0.5 ||
    Math.abs(t.scaleX - 1) >= 0.005 ||
    Math.abs(t.scaleY - 1) >= 0.005 ||
    Math.abs(t.rotate ?? 0) >= 0.5 ||
    Math.abs(t.pairSpread ?? 0) >= 0.5
  );
}

/**
 * Applies a user GarmentTransform on top of a calibrated base SpriteBox.
 * Scales around the sprite's center so resizing never drifts off-center.
 */
export function applyGarmentTransform(
  base: SpriteBox,
  transform?: GarmentTransform,
): SpriteBox {
  if (!transform || !isTransformModified(transform)) {
    return base;
  }
  const newW = base.w * transform.scaleX;
  const newH = base.h * transform.scaleY;
  const newX = base.x + (base.w - newW) / 2 + transform.offsetX;
  const newY = base.y + (base.h - newH) / 2 + transform.offsetY;
  const totalRotate = (base.rotate ?? 0) + (transform.rotate ?? 0);
  const nonUniform = Math.abs(transform.scaleX - transform.scaleY) > 0.005;

  return {
    x: newX,
    y: newY,
    w: newW,
    h: newH,
    rotate: totalRotate || undefined,
    fitFill: base.fitFill || nonUniform,
  };
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function round1(v: number): number {
  return Math.round(v * 10) / 10;
}

function round2(v: number): number {
  return Math.round(v * 100) / 100;
}

function clientToSvgPoint(
  svg: SVGSVGElement,
  clientX: number,
  clientY: number,
): { x: number; y: number } | null {
  const ctm = svg.getScreenCTM();
  if (!ctm) return null;
  const pt = svg.createSVGPoint();
  pt.x = clientX;
  pt.y = clientY;
  const res = pt.matrixTransform(ctm.inverse());
  return { x: res.x, y: res.y };
}

type DragHandleType =
  | 'move'
  | 'nw'
  | 'ne'
  | 'sw'
  | 'se'
  | 'n'
  | 's'
  | 'e'
  | 'w'
  | 'rotate';

interface DragSession {
  type: DragHandleType;
  svg: SVGSVGElement;
  startPt: { x: number; y: number };
  startTransform: GarmentTransform;
  baseBox: SpriteBox;
  startCenter: { x: number; y: number };
  startPointerAngle: number;
}

interface GarmentTransformOverlayProps {
  baseBox: SpriteBox;
  renderedBox: SpriteBox;
  transform: GarmentTransform;
  lockAspect: boolean;
  onChangeTransform: (next: GarmentTransform) => void;
  onDragStateChange?: (dragging: boolean) => void;
}

/**
 * Interactive SVG bounding box with drag-to-move, 4 corner resize handles,
 * 4 edge width/height handles, and a top rotation handle.
 * Tagged with data-rig-overlay="true" so Lookboard PNG export strips it automatically.
 */
export const GarmentTransformOverlay: React.FC<GarmentTransformOverlayProps> = ({
  baseBox,
  renderedBox,
  transform,
  lockAspect,
  onChangeTransform,
  onDragStateChange,
}) => {
  const [activeHandle, setActiveHandle] = useState<DragHandleType | null>(null);
  const [snappedCenterX, setSnappedCenterX] = useState(false);
  const sessionRef = useRef<DragSession | null>(null);

  const { x, y, w, h } = renderedBox;
  const cx = x + w / 2;
  const cy = y + h / 2;
  const totalRotate = renderedBox.rotate ?? 0;

  const startDrag = (
    type: DragHandleType,
    e: React.PointerEvent<SVGElement>,
  ) => {
    e.stopPropagation();
    const svg = e.currentTarget.ownerSVGElement;
    if (!svg) return;
    const pt = clientToSvgPoint(svg, e.clientX, e.clientY);
    if (!pt) return;

    e.currentTarget.setPointerCapture(e.pointerId);
    const startPointerAngle =
      (Math.atan2(pt.y - cy, pt.x - cx) * 180) / Math.PI;

    sessionRef.current = {
      type,
      svg,
      startPt: pt,
      startTransform: {
        offsetX: transform.offsetX,
        offsetY: transform.offsetY,
        scaleX: transform.scaleX,
        scaleY: transform.scaleY,
        rotate: transform.rotate ?? 0,
      },
      baseBox,
      startCenter: { x: cx, y: cy },
      startPointerAngle,
    };

    setActiveHandle(type);
    onDragStateChange?.(true);
  };

  const handlePointerMove = (e: React.PointerEvent<SVGElement>) => {
    const s = sessionRef.current;
    if (!s) return;
    e.stopPropagation();
    const pt = clientToSvgPoint(s.svg, e.clientX, e.clientY);
    if (!pt) return;

    const dx = pt.x - s.startPt.x;
    const dy = pt.y - s.startPt.y;
    const st = s.startTransform;

    if (s.type === 'move') {
      let nextX = clamp(
        st.offsetX + dx,
        TRANSFORM_LIMITS.offsetX[0],
        TRANSFORM_LIMITS.offsetX[1],
      );
      const nextY = clamp(
        st.offsetY + dy,
        TRANSFORM_LIMITS.offsetY[0],
        TRANSFORM_LIMITS.offsetY[1],
      );

      // Gentle snap to original horizontal alignment (offsetX === 0)
      if (!e.altKey && Math.abs(nextX) <= 2.8) {
        nextX = 0;
        setSnappedCenterX(true);
      } else {
        setSnappedCenterX(false);
      }

      onChangeTransform({
        ...st,
        offsetX: round1(nextX),
        offsetY: round1(nextY),
      });
      return;
    }

    if (s.type === 'rotate') {
      const currentAngle =
        (Math.atan2(pt.y - s.startCenter.y, pt.x - s.startCenter.x) * 180) /
        Math.PI;
      let delta = currentAngle - s.startPointerAngle;
      while (delta > 180) delta -= 360;
      while (delta < -180) delta += 360;
      let nextRot = clamp(
        (st.rotate ?? 0) + delta,
        TRANSFORM_LIMITS.rotate[0],
        TRANSFORM_LIMITS.rotate[1],
      );
      if (!e.altKey && Math.abs(nextRot) <= 2) {
        nextRot = 0;
      }
      onChangeTransform({
        ...st,
        rotate: Math.round(nextRot),
      });
      return;
    }

    // Rotate delta into the garment's local axis for intuitive resize even when tilted
    const rad = -((totalRotate * Math.PI) / 180);
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);
    const ldx = dx * cos - dy * sin;
    const ldy = dx * sin + dy * cos;

    const baseW = Math.max(12, s.baseBox.w);
    const baseH = Math.max(12, s.baseBox.h);
    const startW = baseW * st.scaleX;
    const startH = baseH * st.scaleY;

    let nextScaleX = st.scaleX;
    let nextScaleY = st.scaleY;
    let shiftLocalX = 0;
    let shiftLocalY = 0;

    const isCorner =
      s.type === 'nw' || s.type === 'ne' || s.type === 'sw' || s.type === 'se';

    if (isCorner) {
      const signX = s.type === 'ne' || s.type === 'se' ? 1 : -1;
      const signY = s.type === 'sw' || s.type === 'se' ? 1 : -1;
      const proposedW = startW + signX * ldx;
      const proposedH = startH + signY * ldy;
      const propScaleX = proposedW / baseW;
      const propScaleY = proposedH / baseH;

      const keepRatio = lockAspect !== e.shiftKey;
      if (keepRatio) {
        // Uniform proportional scale driven by whichever axis moved further
        const ratioX = proposedW / Math.max(12, startW);
        const ratioY = proposedH / Math.max(12, startH);
        const factor =
          Math.abs(ratioX - 1) >= Math.abs(ratioY - 1) ? ratioX : ratioY;
        const clampedFactor = clamp(
          factor,
          Math.max(
            TRANSFORM_LIMITS.scale[0] / st.scaleX,
            TRANSFORM_LIMITS.scale[0] / st.scaleY,
          ),
          Math.min(
            TRANSFORM_LIMITS.scale[1] / st.scaleX,
            TRANSFORM_LIMITS.scale[1] / st.scaleY,
          ),
        );
        nextScaleX = st.scaleX * clampedFactor;
        nextScaleY = st.scaleY * clampedFactor;
      } else {
        nextScaleX = clamp(
          propScaleX,
          TRANSFORM_LIMITS.scale[0],
          TRANSFORM_LIMITS.scale[1],
        );
        nextScaleY = clamp(
          propScaleY,
          TRANSFORM_LIMITS.scale[0],
          TRANSFORM_LIMITS.scale[1],
        );
      }

      // Anchor opposite corner slightly while resizing so corner follows pointer naturally
      const dW = baseW * nextScaleX - startW;
      const dH = baseH * nextScaleY - startH;
      shiftLocalX = (signX * dW) / 2;
      shiftLocalY = (signY * dH) / 2;
    } else if (s.type === 'e' || s.type === 'w') {
      const signX = s.type === 'e' ? 1 : -1;
      const proposedW = startW + signX * ldx;
      nextScaleX = clamp(
        proposedW / baseW,
        TRANSFORM_LIMITS.scale[0],
        TRANSFORM_LIMITS.scale[1],
      );
      const dW = baseW * nextScaleX - startW;
      shiftLocalX = (signX * dW) / 2;
    } else if (s.type === 'n' || s.type === 's') {
      const signY = s.type === 's' ? 1 : -1;
      const proposedH = startH + signY * ldy;
      nextScaleY = clamp(
        proposedH / baseH,
        TRANSFORM_LIMITS.scale[0],
        TRANSFORM_LIMITS.scale[1],
      );
      const dH = baseH * nextScaleY - startH;
      shiftLocalY = (signY * dH) / 2;
    }

    // Transform local center shift back into SVG world space
    const invCos = Math.cos(-rad);
    const invSin = Math.sin(-rad);
    const worldShiftX = shiftLocalX * invCos - shiftLocalY * invSin;
    const worldShiftY = shiftLocalX * invSin + shiftLocalY * invCos;

    const nextOffsetX = clamp(
      st.offsetX + worldShiftX,
      TRANSFORM_LIMITS.offsetX[0],
      TRANSFORM_LIMITS.offsetX[1],
    );
    const nextOffsetY = clamp(
      st.offsetY + worldShiftY,
      TRANSFORM_LIMITS.offsetY[0],
      TRANSFORM_LIMITS.offsetY[1],
    );

    onChangeTransform({
      ...st,
      offsetX: round1(nextOffsetX),
      offsetY: round1(nextOffsetY),
      scaleX: round2(nextScaleX),
      scaleY: round2(nextScaleY),
    });
  };

  const endDrag = (e: React.PointerEvent<SVGElement>) => {
    if (!sessionRef.current) return;
    e.stopPropagation();
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    sessionRef.current = null;
    setActiveHandle(null);
    setSnappedCenterX(false);
    onDragStateChange?.(false);
  };

  const corners: {
    id: 'nw' | 'ne' | 'sw' | 'se';
    hx: number;
    hy: number;
    cursor: string;
  }[] = [
    { id: 'nw', hx: x, hy: y, cursor: 'nwse-resize' },
    { id: 'ne', hx: x + w, hy: y, cursor: 'nesw-resize' },
    { id: 'sw', hx: x, hy: y + h, cursor: 'nesw-resize' },
    { id: 'se', hx: x + w, hy: y + h, cursor: 'nwse-resize' },
  ];

  const edges: {
    id: 'n' | 's' | 'e' | 'w';
    hx: number;
    hy: number;
    vertical: boolean;
    cursor: string;
  }[] = [
    { id: 'n', hx: cx, hy: y, vertical: false, cursor: 'ns-resize' },
    { id: 's', hx: cx, hy: y + h, vertical: false, cursor: 'ns-resize' },
    { id: 'w', hx: x, hy: cy, vertical: true, cursor: 'ew-resize' },
    { id: 'e', hx: x + w, hy: cy, vertical: true, cursor: 'ew-resize' },
  ];

  const rotStemY = y - 20;

  return (
    <g data-rig-overlay="true">
      {/* Center vertical alignment snap guide */}
      {snappedCenterX && (
        <line
          x1={baseBox.x + baseBox.w / 2}
          y1={16}
          x2={baseBox.x + baseBox.w / 2}
          y2={664}
          stroke="#B8332A"
          strokeWidth={1}
          strokeDasharray="3 3"
          strokeOpacity={0.65}
          pointerEvents="none"
        />
      )}

      <g transform={totalRotate ? `rotate(${totalRotate} ${cx} ${cy})` : undefined}>
        {/* Draggable move interior + crisp CAD bounding frame */}
        <rect
          x={x}
          y={y}
          width={w}
          height={h}
          fill="#B8332A"
          fillOpacity={activeHandle === 'move' ? 0.08 : 0.03}
          stroke="#B8332A"
          strokeWidth={1.5}
          strokeDasharray="5 3"
          style={{
            cursor: activeHandle === 'move' ? 'grabbing' : 'grab',
            touchAction: 'none',
          }}
          onPointerDown={(e) => startDrag('move', e)}
          onPointerMove={handlePointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
        />

        {/* Subtle center crosshair */}
        <g pointerEvents="none" opacity={0.55}>
          <line x1={cx - 4} y1={cy} x2={cx + 4} y2={cy} stroke="#B8332A" strokeWidth={1.1} />
          <line x1={cx} y1={cy - 4} x2={cx} y2={cy + 4} stroke="#B8332A" strokeWidth={1.1} />
        </g>

        {/* Top rotation stem + handle */}
        <line
          x1={cx}
          y1={y}
          x2={cx}
          y2={rotStemY + 5}
          stroke="#B8332A"
          strokeWidth={1.3}
          pointerEvents="none"
        />
        <g
          style={{
            cursor: activeHandle === 'rotate' ? 'grabbing' : 'grab',
            touchAction: 'none',
          }}
          onPointerDown={(e) => startDrag('rotate', e)}
          onPointerMove={handlePointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
        >
          <circle cx={cx} cy={rotStemY} r={14} fill="transparent" />
          <circle
            cx={cx}
            cy={rotStemY}
            r={5.5}
            fill={activeHandle === 'rotate' ? '#B8332A' : '#FFFFFF'}
            stroke="#B8332A"
            strokeWidth={1.6}
          />
          <circle
            cx={cx}
            cy={rotStemY}
            r={1.6}
            fill={activeHandle === 'rotate' ? '#FFFFFF' : '#B8332A'}
            pointerEvents="none"
          />
        </g>

        {/* 4 Edge width/height resize bars */}
        {edges.map((edge) => {
          const isActive = activeHandle === edge.id;
          const bw = edge.vertical ? 5 : 14;
          const bh = edge.vertical ? 14 : 5;
          return (
            <g
              key={edge.id}
              style={{ cursor: edge.cursor, touchAction: 'none' }}
              onPointerDown={(e) => startDrag(edge.id, e)}
              onPointerMove={handlePointerMove}
              onPointerUp={endDrag}
              onPointerCancel={endDrag}
            >
              <rect
                x={edge.hx - 12}
                y={edge.hy - 12}
                width={24}
                height={24}
                fill="transparent"
              />
              <rect
                x={edge.hx - bw / 2}
                y={edge.hy - bh / 2}
                width={bw}
                height={bh}
                rx={1}
                fill={isActive ? '#B8332A' : '#FFFFFF'}
                stroke={isActive ? '#B8332A' : '#161615'}
                strokeWidth={1.4}
                pointerEvents="none"
              />
            </g>
          );
        })}

        {/* 4 Corner scale handles */}
        {corners.map((corner) => {
          const isActive = activeHandle === corner.id;
          const size = isActive ? 10 : 8.5;
          return (
            <g
              key={corner.id}
              style={{ cursor: corner.cursor, touchAction: 'none' }}
              onPointerDown={(e) => startDrag(corner.id, e)}
              onPointerMove={handlePointerMove}
              onPointerUp={endDrag}
              onPointerCancel={endDrag}
            >
              <rect
                x={corner.hx - 13}
                y={corner.hy - 13}
                width={26}
                height={26}
                fill="transparent"
              />
              <rect
                x={corner.hx - size / 2}
                y={corner.hy - size / 2}
                width={size}
                height={size}
                rx={1}
                fill={isActive ? '#B8332A' : '#FFFFFF'}
                stroke="#B8332A"
                strokeWidth={1.6}
                pointerEvents="none"
              />
            </g>
          );
        })}
      </g>
    </g>
  );
};
