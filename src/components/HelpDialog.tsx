import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';

const TIPS = [
  ['Steady the phone', 'Rest it on books or a glass so the camera end sticks out over the paper. If it moves, the picture moves with it.'],
  ['Tape the paper', 'Two bits of tape on the top corners stop the sheet drifting.'],
  ['Line it up, then lock', 'Drag, pinch and twist the picture into place. Lock it before you draw so a stray touch cannot shift it.'],
  ['Check with Peek', 'Hold Peek to hide the picture for a moment and see only your own lines. Blink does it for you every second.'],
  ['No stand? Use the lightbox', 'It turns the screen white. Lay thin paper on top and trace what shows through. Tablets work best.'],
];

const KEYS = [
  ['Arrows', 'Nudge (Shift for bigger steps)'],
  ['+ −', 'Resize'],
  ['[ ]', 'Turn 5°'],
  ['Space', 'Hold to peek'],
  ['L', 'Lock or unlock'],
  ['M V', 'Mirror, flip'],
  ['G', 'Gray on or off'],
  ['C', 'Camera or lightbox'],
  ['H', 'Hide controls'],
  ['F', 'Full screen'],
  ['R', 'Reset placement'],
  ['Ctrl Z', 'Undo (Shift to redo)'],
];

export function HelpDialog({ onClose }: { onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    if (!el.open) el.showModal();
  }, []);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={e => e.target === e.currentTarget && e.currentTarget.close()}
      aria-labelledby="help-title"
      className="m-auto max-h-[88dvh] w-[min(720px,calc(100vw-24px))] overflow-y-auto rounded-lg bg-white p-0 text-ink"
    >
      <div className="p-5 sm:p-8">
        <div className="flex items-start justify-between gap-4">
          <h2 id="help-title" className="text-4xl">
            Getting a clean trace
          </h2>
          <button
            type="button"
            aria-label="Close"
            onClick={() => ref.current?.close()}
            className="grid h-11 w-11 shrink-0 place-items-center rounded-md hover:bg-sky-pale"
          >
            <X size={22} />
          </button>
        </div>
        <dl className="mt-5 grid gap-x-8 gap-y-5 sm:grid-cols-2">
          {TIPS.map(([title, body]) => (
            <div key={title}>
              <dt className="text-lg font-semibold">{title}</dt>
              <dd className="mt-1 text-ink-soft">{body}</dd>
            </div>
          ))}
        </dl>
        <div className="hidden [@media(pointer:fine)]:block">
          <h3 className="mt-8 text-2xl">Keyboard, while tracing</h3>
          <dl className="mt-3 grid gap-x-8 sm:grid-cols-2">
            {KEYS.map(([key, what]) => (
              <div key={key} className="flex gap-4 border-t border-[#d5dde3] py-2">
                <dt className="w-16 shrink-0 font-semibold">{key}</dt>
                <dd>{what}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </dialog>
  );
}
