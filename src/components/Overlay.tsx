import { useEffect, useRef, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react';
import type { OverlayTransform } from '../types';
import { MAX_SCALE, MIN_SCALE, angleDelta, angleOf, clamp, dist, midpoint, wrapDeg, type Point } from '../lib/math';

interface Props {
  /** CSS width of the picture at scale 1, e.g. "min(90vw, calc(88vh * 0.75))". */
  baseCss: string;
  transform: OverlayTransform;
  visible: boolean;
  /** Space the controls take at the bottom; the picture centres in what is left. */
  dock: number;
  onChange: (patch: Partial<OverlayTransform>) => void;
  children: ReactNode;
}

interface GestureBase {
  t: OverlayTransform;
  ids: number[];
  pts: Point[];
}

/** Scale and turn a placement while the point under `from` ends up under `to`. */
function pivot(t: OverlayTransform, from: Point, to: Point, factor: number, turn: number): Partial<OverlayTransform> {
  const scale = clamp(t.scale * factor, MIN_SCALE, MAX_SCALE);
  const k = scale / t.scale;
  const dx = t.x - from.x;
  const dy = t.y - from.y;
  const cos = Math.cos(turn) * k;
  const sin = Math.sin(turn) * k;
  return {
    scale,
    rotation: wrapDeg(t.rotation + (turn * 180) / Math.PI),
    x: to.x + dx * cos - dy * sin,
    y: to.y + dx * sin + dy * cos,
  };
}

/**
 * Places the picture above the camera feed: one-pointer drag, two-pointer
 * pinch/rotate/pan around the fingers, and wheel zoom around the cursor.
 * Does nothing while the placement is locked.
 */
export function Overlay({ baseCss, transform: t, visible, dock, onChange, children }: Props) {
  const areaRef = useRef<HTMLDivElement>(null);
  const pointers = useRef(new Map<number, Point>());
  const base = useRef<GestureBase | null>(null);
  // Always-current values for event handlers that outlive a render.
  const dockRef = useRef(dock);
  dockRef.current = dock;
  const latest = useRef({ t, onChange });
  latest.current = { t, onChange };

  /** Pointer position measured from the centre of the stage. */
  const at = (e: { clientX: number; clientY: number }): Point => {
    const box = areaRef.current!.getBoundingClientRect();
    return { x: e.clientX - box.left - box.width / 2, y: e.clientY - box.top - (box.height - dockRef.current) / 2 };
  };

  const rebase = () => {
    const ids = [...pointers.current.keys()].slice(0, 2);
    base.current = { t: latest.current.t, ids, pts: ids.map(id => pointers.current.get(id)!) };
  };

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (t.locked || e.button !== 0) return;
    pointers.current.set(e.pointerId, at(e));
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* capture is best-effort */
    }
    rebase();
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!pointers.current.has(e.pointerId)) return;
    pointers.current.set(e.pointerId, at(e));
    const b = base.current;
    if (!b || latest.current.t.locked) return;
    const cur = b.ids.map(id => pointers.current.get(id)).filter((p): p is Point => p !== undefined);
    if (cur.length === 1) {
      latest.current.onChange({ x: b.t.x + cur[0].x - b.pts[0].x, y: b.t.y + cur[0].y - b.pts[0].y });
    } else if (cur.length === 2) {
      const d0 = dist(b.pts[0], b.pts[1]);
      if (d0 < 1) return;
      latest.current.onChange(
        pivot(
          b.t,
          midpoint(b.pts[0], b.pts[1]),
          midpoint(cur[0], cur[1]),
          dist(cur[0], cur[1]) / d0,
          angleDelta(angleOf(b.pts[0], b.pts[1]), angleOf(cur[0], cur[1])),
        ),
      );
    }
  };

  const onPointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!pointers.current.delete(e.pointerId)) return;
    if (pointers.current.size > 0) rebase();
    else base.current = null;
  };

  // Registered natively so we can call preventDefault.
  useEffect(() => {
    const el = areaRef.current!;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const current = latest.current.t;
      if (current.locked) return;
      const patch = pivot(current, at(e), at(e), Math.exp(-e.deltaY * 0.0015), 0);
      latest.current.t = { ...current, ...patch };
      latest.current.onChange(patch);
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, []);

  return (
    <div
      ref={areaRef}
      className={`absolute inset-0 flex touch-none select-none items-center justify-center overflow-hidden ${
        t.locked ? '' : 'cursor-grab active:cursor-grabbing'
      }`}
      style={{ paddingBottom: dock }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
    >
      <div
        className="shrink-0 will-change-transform"
        style={{
          width: baseCss,
          opacity: visible ? t.opacity : 0,
          transform: `translate(${t.x}px, ${t.y}px) rotate(${t.rotation}deg) scale(${t.scale})`,
        }}
      >
        {children}
      </div>
    </div>
  );
}
