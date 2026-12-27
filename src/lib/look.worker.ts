import type { LookMode } from '../types';

export interface LookRequest {
  image: ImageData;
  mode: LookMode;
  detail: number;
  weight: number;
  steps: number;
  rgb: [number, number, number];
}

/** One box-blur pass over rows, written transposed so two calls blur both axes. */
function blurRows(src: Float32Array, dst: Float32Array, w: number, h: number, r: number) {
  const n = 2 * r + 1;
  for (let y = 0; y < h; y++) {
    const row = y * w;
    let sum = src[row] * (r + 1);
    for (let i = 1; i <= r; i++) sum += src[row + Math.min(i, w - 1)];
    for (let x = 0; x < w; x++) {
      dst[x * h + y] = sum / n;
      sum += src[row + Math.min(x + r + 1, w - 1)] - src[row + Math.max(x - r, 0)];
    }
  }
}

function blur(src: Float32Array, w: number, h: number, r: number): Float32Array {
  let a = src;
  for (let pass = 0; pass < 2; pass++) {
    const b = new Float32Array(src.length);
    const out = new Float32Array(src.length);
    blurRows(a, b, w, h, r);
    blurRows(b, out, h, w, r);
    a = out;
  }
  return a;
}

self.onmessage = (e: MessageEvent<LookRequest>) => {
  const { image, mode, detail, weight, steps, rgb } = e.data;
  const { data, width: w, height: h } = image;
  const lum = new Float32Array(w * h);
  for (let i = 0, j = 0; i < lum.length; i++, j += 4) {
    const a = data[j + 3] / 255;
    lum[i] = ((0.299 * data[j] + 0.587 * data[j + 1] + 0.114 * data[j + 2]) / 255) * a + 1 - a;
  }

  if (mode === 'gray') {
    // Colour goes, transparency stays, so line art keeps its clear background.
    for (let j = 0; j < data.length; j += 4) {
      data[j] = data[j + 1] = data[j + 2] = 0.299 * data[j] + 0.587 * data[j + 1] + 0.114 * data[j + 2];
    }
  } else if (mode === 'tones') {
    const soft = blur(lum, w, h, Math.max(1, Math.round(Math.max(w, h) / 500)));
    for (let i = 0, j = 0; i < soft.length; i++, j += 4) {
      const level = Math.min(steps - 1, Math.floor(soft[i] * steps)) / (steps - 1);
      data[j] = data[j + 1] = data[j + 2] = level * 255;
      data[j + 3] = 255;
    }
  } else if (mode === 'lines') {
    // Difference of two blurs: positive where a pixel is darker than its surroundings.
    const r = Math.max(1, Math.round((Math.max(w, h) / 1600) * (1 + (weight / 100) * 5)));
    const near = blur(lum, w, h, r);
    const far = blur(lum, w, h, r * 2 + 1);
    const threshold = 0.075 * Math.pow(0.05, detail / 100);
    for (let i = 0, j = 0; i < near.length; i++, j += 4) {
      const v = Math.min(1, Math.max(0, (far[i] - near[i] - threshold) / (threshold * 0.8 + 0.006)));
      data[j] = rgb[0];
      data[j + 1] = rgb[1];
      data[j + 2] = rgb[2];
      data[j + 3] = v * v * (3 - 2 * v) * 255;
    }
  }
  self.postMessage(image, { transfer: [image.data.buffer] });
};
