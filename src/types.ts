export interface OverlayTransform {
  /** Offset from the centre of the screen, in CSS pixels. */
  x: number;
  y: number;
  /** 1 = fitted size. */
  scale: number;
  /** Degrees. */
  rotation: number;
  /** 0.1 – 1. */
  opacity: number;
  flipH: boolean;
  flipV: boolean;
  locked: boolean;
}

export const DEFAULT_TRANSFORM: OverlayTransform = {
  x: 0,
  y: 0,
  scale: 1,
  rotation: 0,
  opacity: 0.6,
  flipH: false,
  flipV: false,
  locked: false,
};

/** Fractions (0 – 1) of the picture after quarter turns are applied. */
export interface Crop {
  x: number;
  y: number;
  w: number;
  h: number;
}

export type LookMode = 'photo' | 'gray' | 'lines' | 'tones';
export type Ink = 'graphite' | 'red' | 'blue' | 'white';

/** How the reference is prepared. Never touches the original file. */
export interface Look {
  mode: LookMode;
  /** 0 – 100, how faint an edge may be and still become a line. */
  detail: number;
  /** 0 – 100, line thickness. */
  weight: number;
  /** Number of flat tones, 2 – 7. */
  steps: number;
  ink: Ink;
  /** Grid columns, 0 = off. */
  grid: number;
  /** Clockwise quarter turns, 0 – 3. */
  turn: number;
  crop: Crop | null;
}

export const DEFAULT_LOOK: Look = {
  mode: 'photo',
  detail: 55,
  weight: 20,
  steps: 4,
  ink: 'blue',
  grid: 0,
  turn: 0,
  crop: null,
};

export const LOOK_MODES: { id: LookMode; label: string }[] = [
  { id: 'photo', label: 'Original' },
  { id: 'gray', label: 'Gray' },
  { id: 'lines', label: 'Lines' },
  { id: 'tones', label: 'Tones' },
];

export const INKS: { id: Ink; label: string; hex: string }[] = [
  { id: 'blue', label: 'Blue', hex: '#0f7fbd' },
  { id: 'red', label: 'Red', hex: '#e0301c' },
  { id: 'graphite', label: 'Graphite', hex: '#17212b' },
  { id: 'white', label: 'White', hex: '#ffffff' },
];

export interface ProjectMeta {
  id: string;
  name: string;
  width: number;
  height: number;
  transform: OverlayTransform;
  look: Look;
  /** Small data URL of the prepared picture, and the settings it was made from. */
  thumb?: string;
  thumbKey?: string;
  createdAt: number;
  updatedAt: number;
}
