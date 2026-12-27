import type { ReactNode } from 'react';

interface Props {
  label: string;
  onClick: () => void;
  active?: boolean;
  disabled?: boolean;
  /** Show the label under the icon instead of only on hover. */
  caption?: string;
  children: ReactNode;
}

/** Icon control. Colours follow the surface it sits on through currentColor. */
export function IconButton({ label, onClick, active, disabled, caption, children }: Props) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={active}
      title={label}
      onClick={onClick}
      disabled={disabled}
      className={`flex shrink-0 flex-col items-center justify-center gap-1 rounded-md transition-colors disabled:opacity-35 ${
        caption ? 'min-h-[60px] w-full px-1 text-sm font-medium' : 'h-11 w-11'
      } ${active ? 'bg-sky text-ink' : 'enabled:hover:bg-sky/25'}`}
    >
      {children}
      {caption && <span>{caption}</span>}
    </button>
  );
}
