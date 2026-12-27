import { useId, useRef, useState, type PointerEvent } from 'react';
import { DRAWINGS } from '../lib/drawings';
import { clamp } from '../lib/math';

const MOTH = { __html: DRAWINGS[0].markup };
const PLACE = 'translate(330 285) rotate(-7) scale(1.32)';

/**
 * A half-traced moth with a phone over it. The phone is a real window: drag it
 * and the blue reference shows through wherever the screen is.
 */
export function HeroArt() {
  const id = useId();
  const svg = useRef<SVGSVGElement>(null);
  const [phone, setPhone] = useState({ x: 352, y: 96 });
  const drag = useRef<{ x: number; y: number } | null>(null);

  const at = (e: PointerEvent) => {
    const m = svg.current!.getScreenCTM()!;
    return { x: (e.clientX - m.e) / m.a, y: (e.clientY - m.f) / m.d };
  };

  const sheet = (animate: boolean) => (
    <g clipPath={`url(#${id}left)`}>
      <g
        transform={PLACE}
        fill="none"
        stroke="#2c3640"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={animate ? 'pencil-in' : undefined}
        dangerouslySetInnerHTML={MOTH}
      />
    </g>
  );

  return (
    <svg
      ref={svg}
      viewBox="0 0 640 560"
      className="block w-full overflow-visible"
      role="img"
      aria-label="A moth half drawn in pencil on a sheet of paper. A phone held over it shows the rest of the moth in blue, ready to trace."
    >
      <defs>
        <clipPath id={`${id}left`}>
          <path d="M-60,-40H396V620H-60Z" />
        </clipPath>
        <clipPath id={`${id}screen`}>
          <rect x={phone.x + 9} y={phone.y + 9} width="194" height="394" rx="19" />
        </clipPath>
      </defs>

      <g transform="rotate(-3 320 280)">
        <rect x="30" y="34" width="600" height="506" fill="#0f5f8c" opacity=".22" />
        <rect x="20" y="20" width="600" height="506" fill="#fff" />
        <path d="M-14,44 L44,-8 L66,16 L8,68Z M632,44 L578,-8 L556,16 L612,66Z" fill="#f4e08a" opacity=".92" />
      </g>
      {sheet(true)}

      <g transform="translate(92 498) rotate(-14)">
        <path d="M6,12 L238,12 L238,30 L6,30Z" fill="#0f5f8c" opacity=".16" />
        <path d="M34,0H206V20H34Z" fill="#d8311d" />
        <path d="M34,0H206V6H34Z" fill="#ee5a45" />
        <path d="M34,14H206V20H34Z" fill="#a9220f" />
        <path d="M34,0 L0,10 L34,20 Q29,16 34,13 Q29,10 34,7 Q29,4 34,0Z" fill="#f0cf9c" />
        <path d="M11,6.8 L0,10 L11,13.2Z" fill="#17212b" />
        <path d="M206,0H222V20H206Z" fill="#c3ccd3" />
        <path d="M222,0H232Q240,10 232,20H222Z" fill="#f2a59a" />
      </g>

      <g
        className="cursor-grab touch-none active:cursor-grabbing"
        onPointerDown={e => {
          e.currentTarget.setPointerCapture(e.pointerId);
          const p = at(e);
          drag.current = { x: p.x - phone.x, y: p.y - phone.y };
        }}
        onPointerMove={e => {
          if (!drag.current) return;
          const p = at(e);
          setPhone({ x: clamp(p.x - drag.current.x, -20, 440), y: clamp(p.y - drag.current.y, 0, 150) });
        }}
        onPointerUp={() => (drag.current = null)}
        onPointerCancel={() => (drag.current = null)}
      >
        <rect x={phone.x + 12} y={phone.y + 16} width="212" height="412" rx="30" fill="#0b3f5e" opacity=".28" />
        <rect x={phone.x} y={phone.y} width="212" height="412" rx="28" fill="#17212b" />
        <rect x={phone.x + 1.5} y={phone.y + 1.5} width="209" height="409" rx="26.5" fill="none" stroke="#5a6b79" strokeWidth="1.5" />
        <g clipPath={`url(#${id}screen)`}>
          <rect x={phone.x} y={phone.y} width="212" height="412" fill="#eef3f5" />
          {sheet(false)}
          <g
            transform={PLACE}
            fill="none"
            stroke="#0f8fd0"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity=".8"
            dangerouslySetInnerHTML={MOTH}
          />
        </g>
        <rect x={phone.x + 80} y={phone.y + 17} width="52" height="13" rx="6.5" fill="#17212b" />
      </g>
    </svg>
  );
}
