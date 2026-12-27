import type { ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';
import { INKS, LOOK_MODES, type Look } from '../types';
import { Slider } from './Slider';

interface Props {
  look: Look;
  onChange: (patch: Partial<Look>) => void;
  /** Extra rows for the end of "More options". */
  children?: ReactNode;
}

const NOTES: Record<Look['mode'], string> = {
  photo: 'Your picture, unchanged.',
  gray: 'No colour, just light and dark.',
  lines: 'Just the outlines. The easiest to trace.',
  tones: 'Simple areas of light and dark, for shading.',
};

const choice = (on: boolean) =>
  `min-h-[44px] flex-1 rounded-md px-2 text-[15px] font-semibold transition-colors ${
    on ? 'bg-sky text-ink' : 'hover:bg-sky/25'
  }`;

export function LookControls({ look, onChange, children }: Props) {
  return (
    <div className="space-y-4">
      <div>
        <div role="group" aria-label="Picture style" className="flex rounded-lg border border-[#8796a3] p-1">
          {LOOK_MODES.map(m => (
            <button
              key={m.id}
              type="button"
              aria-pressed={look.mode === m.id}
              className={choice(look.mode === m.id)}
              onClick={() => onChange({ mode: m.id })}
            >
              {m.label}
            </button>
          ))}
        </div>
        <p className="mt-2 text-[15px] opacity-80">{NOTES[look.mode]}</p>
      </div>

      {look.mode === 'lines' && (
        <Slider
          label="Detail"
          text={`${look.detail}`}
          value={look.detail}
          min={0}
          max={100}
          onChange={detail => onChange({ detail })}
        />
      )}

      <details className="group">
        <summary className="flex min-h-[48px] cursor-pointer list-none items-center justify-between font-semibold [&::-webkit-details-marker]:hidden">
          More options
          <ChevronDown size={20} className="transition-transform group-open:rotate-180" />
        </summary>
        <div className="space-y-4 pt-2">
          {look.mode === 'lines' && (
            <>
              <Slider
                label="Thickness"
                text={`${look.weight}`}
                value={look.weight}
                min={0}
                max={100}
                onChange={weight => onChange({ weight })}
              />
              <Choices label="Line colour">
                {INKS.map(i => (
                  <button
                    key={i.id}
                    type="button"
                    aria-pressed={look.ink === i.id}
                    aria-label={i.label}
                    title={i.label}
                    onClick={() => onChange({ ink: i.id })}
                    className={`grid h-11 w-11 place-items-center rounded-full border-[3px] ${
                      look.ink === i.id ? 'border-sky-line' : 'border-transparent'
                    }`}
                  >
                    <span className="h-7 w-7 rounded-full border border-[#8796a3]" style={{ background: i.hex }} />
                  </button>
                ))}
              </Choices>
            </>
          )}

          {look.mode === 'tones' && (
            <Choices label="Tones">
              {[2, 3, 4, 5, 6, 7].map(n => (
                <button
                  key={n}
                  type="button"
                  aria-pressed={look.steps === n}
                  className={`w-10 ${choice(look.steps === n)}`}
                  onClick={() => onChange({ steps: n })}
                >
                  {n}
                </button>
              ))}
            </Choices>
          )}

          <Choices label="Grid">
            {[0, 3, 4, 6].map(n => (
              <button
                key={n}
                type="button"
                aria-pressed={look.grid === n}
                aria-label={n ? `${n} columns` : 'No grid'}
                className={`w-11 ${choice(look.grid === n)}`}
                onClick={() => onChange({ grid: n })}
              >
                {n || 'Off'}
              </button>
            ))}
          </Choices>
          {children}
        </div>
      </details>
    </div>
  );
}

function Choices({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div role="group" aria-label={label} className="flex items-center justify-between gap-4">
      <span className="text-[15px] font-semibold">{label}</span>
      <div className="flex gap-1">{children}</div>
    </div>
  );
}
