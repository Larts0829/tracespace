import type { CSSProperties } from 'react';

interface Props {
  label: string;
  /** The value as people read it, e.g. "60%". */
  text: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (value: number) => void;
}

export function Slider({ label, text, value, min, max, step = 1, onChange }: Props) {
  const fill = Math.min(100, Math.max(0, ((value - min) / (max - min)) * 100));
  return (
    <label className="block">
      <span className="flex justify-between font-semibold">
        <span>{label}</span>
        <span className="tabular-nums">{text}</span>
      </span>
      <input
        type="range"
        className="slider"
        aria-label={label}
        aria-valuetext={text}
        min={min}
        max={max}
        step={step}
        value={value}
        style={{ '--fill': `${fill}%` } as CSSProperties}
        onChange={e => onChange(Number(e.target.value))}
      />
    </label>
  );
}
