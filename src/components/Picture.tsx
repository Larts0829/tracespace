import { useLayoutEffect, useRef } from 'react';
import type { Artwork } from '../hooks/useArtwork';
import type { OverlayTransform } from '../types';

interface Props {
  art: Artwork;
  flip: Pick<OverlayTransform, 'flipH' | 'flipV'>;
  grid: number;
}

/** The prepared picture with its optional drawing grid. Fills the width it is given. */
export function Picture({ art, flip, grid }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const { width, height } = art.canvas;

  useLayoutEffect(() => {
    const el = ref.current!;
    el.width = width;
    el.height = height;
    el.getContext('2d')!.drawImage(art.canvas, 0, 0);
  }, [art.canvas, width, height]);

  const cell = grid ? width / grid : 0;
  const d = grid
    ? [
        ...Array.from({ length: grid + 1 }, (_, i) => `M${i * cell},0V${height}`),
        ...Array.from({ length: Math.floor(height / cell + 0.001) + 1 }, (_, i) => `M0,${i * cell}H${width}`),
        `M0,${height}H${width}`,
      ].join('')
    : '';

  return (
    <div className="relative">
      <canvas
        ref={ref}
        className="block h-auto w-full"
        style={{ transform: `scale(${flip.flipH ? -1 : 1}, ${flip.flipV ? -1 : 1})` }}
      />
      {grid > 0 && (
        <svg viewBox={`0 0 ${width} ${height}`} className="absolute inset-0 h-full w-full overflow-visible" aria-hidden>
          <path d={d} fill="none" stroke="#fff" strokeOpacity=".7" strokeWidth="3" vectorEffect="non-scaling-stroke" />
          <path d={d} fill="none" stroke="#d8311d" strokeWidth="1.25" vectorEffect="non-scaling-stroke" />
        </svg>
      )}
    </div>
  );
}
