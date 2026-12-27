import { useEffect, useRef, useState } from 'react';
import type { LookRequest } from '../lib/look.worker';
import { clamp } from '../lib/math';
import { INKS, type Look } from '../types';

/** Longest edge of the working copy. Sharp on a phone, quick to process. */
const MAX_EDGE = 1600;
/** Small pictures are enlarged to this, so extracted lines come out smooth. */
const MIN_EDGE = 1200;

export interface Artwork {
  canvas: HTMLCanvasElement;
  /** The settings this canvas was made from; can briefly lag behind the controls. */
  look: Look;
}

function makeCanvas(w: number, h: number) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(w));
  canvas.height = Math.max(1, Math.round(h));
  return canvas;
}

function frame(img: HTMLImageElement, look: Look): HTMLCanvasElement {
  const { turn } = look;
  const crop = look.crop ?? { x: 0, y: 0, w: 1, h: 1 };
  const nw = img.naturalWidth;
  const nh = img.naturalHeight;
  const tw = turn % 2 ? nh : nw;
  const th = turn % 2 ? nw : nh;
  const edge = Math.max(tw * crop.w, th * crop.h);
  const k = clamp(edge, MIN_EDGE, MAX_EDGE) / edge;
  const canvas = makeCanvas(tw * crop.w * k, th * crop.h * k);
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  ctx.imageSmoothingQuality = 'high';
  ctx.scale(k, k);
  ctx.translate(tw / 2 - crop.x * tw, th / 2 - crop.y * th);
  ctx.rotate((turn * Math.PI) / 2);
  ctx.drawImage(img, -nw / 2, -nh / 2, nw, nh);
  return canvas;
}

const hexToRgb = (hex: string): [number, number, number] => [
  parseInt(hex.slice(1, 3), 16),
  parseInt(hex.slice(3, 5), 16),
  parseInt(hex.slice(5, 7), 16),
];

/**
 * Turns the stored picture into the canvas shown on screen: quarter turns and
 * crop on this thread, line and tone extraction in a worker. While the worker is
 * busy only the newest request is kept, so scrubbing a control stays smooth.
 */
export function useArtwork(blob: Blob, look: Look): Artwork | null {
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [art, setArt] = useState<Artwork | null>(null);
  const framed = useRef<{ key: string; img: HTMLImageElement; canvas: HTMLCanvasElement } | null>(null);
  const worker = useRef<Worker | null>(null);
  const running = useRef<Look | null>(null);
  const queued = useRef<(() => void) | null>(null);
  const wanted = useRef(look);
  wanted.current = look;

  useEffect(() => {
    const url = URL.createObjectURL(blob);
    const el = new Image();
    el.onload = () => setImg(el);
    el.src = url;
    return () => {
      el.onload = null;
      URL.revokeObjectURL(url);
    };
  }, [blob]);

  useEffect(() => {
    const w = new Worker(new URL('../lib/look.worker.ts', import.meta.url), { type: 'module' });
    worker.current = w;
    w.onmessage = (e: MessageEvent<ImageData>) => {
      const done = running.current;
      running.current = null;
      if (done && wanted.current.mode !== 'photo') {
        const canvas = makeCanvas(e.data.width, e.data.height);
        canvas.getContext('2d')!.putImageData(e.data, 0, 0);
        setArt({ canvas, look: done });
      }
      const next = queued.current;
      queued.current = null;
      next?.();
    };
    return () => {
      w.terminate();
      worker.current = null;
      running.current = null;
      queued.current = null;
    };
  }, []);

  useEffect(() => {
    if (!img) return;
    const key = JSON.stringify([look.turn, look.crop]);
    if (framed.current?.key !== key || framed.current.img !== img) {
      framed.current = { key, img, canvas: frame(img, look) };
    }
    const source = framed.current.canvas;
    if (look.mode === 'photo') {
      queued.current = null;
      setArt({ canvas: source, look });
      return;
    }
    const run = () => {
      const image = source.getContext('2d')!.getImageData(0, 0, source.width, source.height);
      const rgb = hexToRgb(INKS.find(i => i.id === look.ink)!.hex);
      const { mode, detail, weight, steps } = look;
      running.current = look;
      const req: LookRequest = { image, mode, detail, weight, steps, rgb };
      worker.current?.postMessage(req, [image.data.buffer]);
    };
    if (running.current) queued.current = run;
    else run();
  }, [img, look]);

  return art;
}
