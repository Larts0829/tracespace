/** Line drawings that ship with the app, as SVG markup centred on 0,0. */

const mirror = (half: string) => `${half}<g transform="scale(-1 1)">${half}</g>`;

const p = (d: string) => `<path pathLength="1" d="${d}"/>`;
const c = (x: number, y: number, r: number) => `<circle pathLength="1" cx="${x}" cy="${y}" r="${r}"/>`;

const barbs = Array.from({ length: 9 }, (_, i) => {
  const t = 0.18 + i * 0.09;
  // Points along the antenna curve 4,-66 → 60,-138.
  const x = 4 + 56 * t ** 1.25;
  const y = -66 - 72 * t ** 0.85;
  const l = 15 * Math.sin(Math.PI * Math.min(1, t * 0.95));
  return p(`M${x.toFixed(1)},${y.toFixed(1)}l${l.toFixed(1)},${(-l * 0.1).toFixed(1)}M${x.toFixed(1)},${y.toFixed(1)}l${(-l * 0.35).toFixed(1)},${(-l * 0.95).toFixed(1)}`);
}).join('');

const MOTH = [
  mirror(
    [
      p('M8,-46 C42,-98 116,-134 192,-124 C194,-108 180,-96 172,-78 C166,-58 146,-34 124,-20 C92,-4 44,2 11,-8'),
      p('M11,-8 C50,6 96,0 124,-20 C142,16 128,66 100,90 C92,104 78,100 70,112 C54,110 46,92 40,76 C30,52 18,36 9,24'),
      p('M12,-38 C62,-78 126,-106 188,-118'),
      p('M13,-28 C60,-52 116,-72 172,-78'),
      p('M13,-18 C50,-24 96,-34 146,-46'),
      p('M158,-126 C160,-96 138,-52 104,-12'),
      p('M148,-125 C148,-96 126,-54 92,-8'),
      p('M58,-88 C66,-62 60,-30 46,-4'),
      p('M124,28 C112,58 88,82 58,94'),
      p('M116,24 C104,52 82,72 52,84'),
      p('M14,4 C38,14 58,16 68,24 M12,14 C30,30 42,52 54,72'),
      c(100, -74, 14),
      c(100, -74, 7),
      c(82, 36, 15),
      c(82, 36, 7.5),
      p('M4,-66 C14,-94 34,-120 60,-138'),
      barbs,
    ].join(''),
  ),
  '<ellipse pathLength="1" cx="0" cy="-34" rx="12" ry="24"/>',
  c(0, -64, 8),
  p('M-10,-16 C-14,22 -8,62 0,80 C8,62 14,22 10,-16'),
  ...[0, 14, 28, 42, 56].map(y => p(`M${-11.5 + y * 0.09},${y} Q0,${y + 8} ${11.5 - y * 0.09},${y}`)),
].join('');

const leaf = (x: number, y: number, angle: number, size: number) => {
  const veins = [0.25, 0.42, 0.59, 0.75]
    .map(t => {
      const h = 0.24 * Math.sin(Math.PI * t) * 100;
      return `M${100 * t},0 Q${100 * t + 7},${-h * 0.5} ${100 * t + 15},${-h * 0.82}M${100 * t},0 Q${100 * t + 7},${h * 0.5} ${100 * t + 15},${h * 0.82}`;
    })
    .join('');
  return `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${size})">${p('M0,0 C18,-34 66,-34 104,0 C66,34 18,34 0,0')}${p(`M-8,0 L100,0${veins}`)}</g>`;
};

const SPRIG = [
  p('M-26,146 C-8,86 -14,20 2,-40 C6,-62 10,-76 16,-92'),
  leaf(16, -90, -72, 0.6),
  leaf(4, -48, -26, 0.92),
  leaf(2, -42, -146, 0.86),
  leaf(-5, 2, -16, 1.18),
  leaf(-5, 10, -158, 1.12),
  leaf(-9, 62, -8, 1.2),
  leaf(-11, 72, -168, 1.05),
].join('');

const scales = Array.from({ length: 9 }, (_, col) =>
  Array.from({ length: 7 }, (_, row) => {
    const x = -62 + col * 17;
    const y = -48 + row * 16 + (col % 2) * 8;
    const room = 52 * Math.sqrt(Math.max(0, 1 - ((x + 25) / 125) ** 2)) - 10;
    return Math.abs(y) < room ? `M${x},${y - 8} q11,8 0,16` : '';
  }).join(''),
).join('');

const FISH = [
  p('M-160,4 C-122,-52 -44,-76 24,-50 C62,-36 88,-20 112,-12 C134,-34 156,-56 184,-66 C172,-34 170,-8 174,8 C176,32 184,52 190,70 C158,60 134,36 112,16 C82,30 56,42 20,54 C-46,72 -122,50 -160,4 Z'),
  p('M-60,-61 C-40,-104 12,-112 48,-92 C40,-78 38,-62 40,-45'),
  p('M-36,-66 L-20,-98 M-14,-64 L6,-101 M10,-55 L28,-97'),
  p('M-34,61 C-28,86 -10,98 14,100 C8,84 8,70 14,56'),
  p('M-92,-49 C-72,-24 -72,24 -94,45'),
  p('M-72,12 C-50,4 -28,14 -16,34 C-38,40 -60,32 -72,12 Z'),
  p('M-60,17 L-26,31 M-56,13 L-24,24'),
  p('M-160,4 C-150,10 -142,12 -132,11'),
  p('M118,-6 L174,-50 M122,0 L166,-20 M122,5 L168,20 M118,10 L176,56'),
  p(scales),
  c(-122, -12, 9),
  c(-122, -12, 3.5),
].join('');

export interface Drawing {
  name: string;
  markup: string;
}

export const DRAWINGS: Drawing[] = [
  { name: 'Moth', markup: MOTH },
  { name: 'Sprig', markup: SPRIG },
  { name: 'Fish', markup: FISH },
];

export const DRAWING_VIEWBOX = '-210 -165 420 330';

export function drawingFile(d: Drawing): File {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1680" height="1320" viewBox="${DRAWING_VIEWBOX}" fill="none" stroke="#17212b" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d.markup}</svg>`;
  return new File([svg], `${d.name}.svg`, { type: 'image/svg+xml' });
}
