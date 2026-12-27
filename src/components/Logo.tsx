export function Logo() {
  return (
    <span className="flex items-center gap-2.5">
      <svg viewBox="8 8 48 52" className="h-8 w-8" aria-hidden>
        <path d="M14 12h28v36H14z" fill="#fff" />
        <path d="M22 20h28v36H22z" fill="#fff" fillOpacity=".55" stroke="#17212b" strokeWidth="3" />
        <path d="M29 46c3-14 9-17 14-17" fill="none" stroke="#d8311d" strokeWidth="4" strokeLinecap="round" />
      </svg>
      <span className="font-display text-2xl font-semibold">TraceSpace</span>
    </span>
  );
}
