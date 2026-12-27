/** Side view of the usual set-up: phone overhanging a stack of books, paper below. */
export function SetupArt() {
  return (
    <svg
      viewBox="0 0 560 360"
      className="block w-full"
      role="img"
      aria-label="Side view of a desk: a phone lies on a stack of books with its camera end sticking out over a sheet of paper."
    >
      <path d="M262,118 L156,316 H446 L282,118Z" fill="#fff" opacity=".55" />
      <path d="M262,118 L156,316 M282,118 L446,316" stroke="#2b8fc4" strokeWidth="2" strokeDasharray="7 7" />
      <path d="M0,320H560V360H0Z" fill="#17212b" />
      <path d="M150,312H470V320H150Z" fill="#fff" />
      <g>
        <path d="M14,272H190V320H14Z" fill="#d8311d" />
        <path d="M24,279H190V313H24Z" fill="#fff" />
        <path d="M24,288H190M24,296H190M24,304H190" stroke="#c3ccd3" strokeWidth="2" />
        <path d="M34,226H206V272H34Z" fill="#2b8fc4" />
        <path d="M34,226H206V236H34Z" fill="#4fabdb" />
        <path d="M58,226V272M182,226V272" stroke="#fff" strokeWidth="3" />
        <path d="M8,180H180V226H8Z" fill="#25323e" />
        <path d="M18,187H180V219H18Z" fill="#fff" />
        <path d="M18,196H180M18,204H180M18,212H180" stroke="#c3ccd3" strokeWidth="2" />
        <path d="M30,122H196V180H30Z" fill="#f4e08a" />
        <path d="M30,122H196V133H30Z" fill="#fbeeb0" />
        <path d="M52,148H148" stroke="#17212b" strokeWidth="5" />
      </g>
      <rect x="66" y="104" width="240" height="17" rx="8" fill="#17212b" />
      <path d="M78,107H294" stroke="#a5dcf3" strokeWidth="2.5" strokeLinecap="round" />
      <rect x="260" y="119" width="24" height="6" rx="2" fill="#4a5966" />
      <g transform="translate(336 310) rotate(-52)">
        <path d="M0,0 L24,-8 H150 V8 H24Z" fill="#d8311d" />
        <path d="M24,-8H150V-3H24Z" fill="#ee5a45" />
        <path d="M0,0 L24,-8 V8Z" fill="#f0cf9c" />
        <path d="M0,0 L9,-3 V3Z" fill="#17212b" />
      </g>
    </svg>
  );
}
