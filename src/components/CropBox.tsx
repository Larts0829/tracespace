import { useRef, type KeyboardEvent, type PointerEvent } from 'react';
import { clamp } from '../lib/math';
import type { Crop } from '../types';

const MIN = 0.06;
const HANDLES = [
  { id: 'nw', label: 'Top left corner', x: 0, y: 0, cursor: 'nwse-resize' },
  { id: 'ne', label: 'Top right corner', x: 1, y: 0, cursor: 'nesw-resize' },
  { id: 'sw', label: 'Bottom left corner', x: 0, y: 1, cursor: 'nesw-resize' },
  { id: 'se', label: 'Bottom right corner', x: 1, y: 1, cursor: 'nwse-resize' },
];

interface Props {
  /** In on-screen fractions, already mirrored to match the picture. */
  value: Crop;
  onChange: (crop: Crop) => void;
}

/** Crop frame drawn over the picture. Drag corners to resize, the middle to move. */
export function CropBox({ value: c, onChange }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const drag = useRef<{ handle: string; x: number; y: number; c: Crop } | null>(null);

  const apply = (handle: string, from: Crop, dx: number, dy: number) => {
    if (handle === 'move') {
      onChange({ ...from, x: clamp(from.x + dx, 0, 1 - from.w), y: clamp(from.y + dy, 0, 1 - from.h) });
      return;
    }
    let l = from.x;
    let t = from.y;
    let r = from.x + from.w;
    let b = from.y + from.h;
    if (handle.includes('w')) l = clamp(l + dx, 0, r - MIN);
    if (handle.includes('e')) r = clamp(r + dx, l + MIN, 1);
    if (handle.includes('n')) t = clamp(t + dy, 0, b - MIN);
    if (handle.includes('s')) b = clamp(b + dy, t + MIN, 1);
    onChange({ x: l, y: t, w: r - l, h: b - t });
  };

  const bind = (handle: string) => ({
    onPointerDown: (e: PointerEvent<HTMLElement>) => {
      e.stopPropagation();
      e.currentTarget.setPointerCapture(e.pointerId);
      drag.current = { handle, x: e.clientX, y: e.clientY, c };
    },
    onPointerMove: (e: PointerEvent<HTMLElement>) => {
      const d = drag.current;
      if (!d || d.handle !== handle) return;
      const box = ref.current!.getBoundingClientRect();
      apply(handle, d.c, (e.clientX - d.x) / box.width, (e.clientY - d.y) / box.height);
    },
    onPointerUp: () => (drag.current = null),
    onPointerCancel: () => (drag.current = null),
    onKeyDown: (e: KeyboardEvent) => {
      const by: Record<string, [number, number]> = {
        ArrowLeft: [-0.01, 0],
        ArrowRight: [0.01, 0],
        ArrowUp: [0, -0.01],
        ArrowDown: [0, 0.01],
      };
      if (!by[e.key]) return;
      e.preventDefault();
      e.stopPropagation();
      apply(handle, c, ...by[e.key]);
    },
  });

  return (
    <div ref={ref} className="absolute inset-0 touch-none">
      <div className="absolute inset-0 overflow-hidden">
        <div
          tabIndex={0}
          role="group"
          aria-label="Crop area, use arrow keys to move"
          className="absolute cursor-move border-2 border-white"
          style={{
            left: `${c.x * 100}%`,
            top: `${c.y * 100}%`,
            width: `${c.w * 100}%`,
            height: `${c.h * 100}%`,
            boxShadow: '0 0 0 4000px rgba(23,33,43,.6)',
          }}
          {...bind('move')}
        />
      </div>
      {HANDLES.map(h => (
        <button
          key={h.id}
          type="button"
          aria-label={`${h.label}, use arrow keys to resize`}
          className="absolute grid h-11 w-11 -translate-x-1/2 -translate-y-1/2 touch-none place-items-center rounded-full"
          style={{ left: `${(c.x + h.x * c.w) * 100}%`, top: `${(c.y + h.y * c.h) * 100}%`, cursor: h.cursor }}
          {...bind(h.id)}
        >
          <span className="h-5 w-5 rounded-full border-[3px] border-white bg-red shadow" />
        </button>
      ))}
    </div>
  );
}
