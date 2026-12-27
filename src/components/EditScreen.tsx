import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Crop as CropIcon,
  Download,
  FlipHorizontal2,
  FlipVertical2,
  Redo2,
  RotateCcw,
  RotateCw,
  Undo2,
} from 'lucide-react';
import { useArtwork } from '../hooks/useArtwork';
import { useProject } from '../hooks/useProject';
import { DEFAULT_LOOK, type Crop, type ProjectMeta } from '../types';
import { CropBox } from './CropBox';
import { IconButton } from './IconButton';
import { LookControls } from './LookControls';
import { Picture } from './Picture';

interface Props {
  meta: ProjectMeta;
  image: Blob;
  onBack: () => void;
  onTrace: () => void;
}

const FULL: Crop = { x: 0, y: 0, w: 1, h: 1 };

/** Prepare the picture: style, framing and grid. Placement happens while tracing. */
export function EditScreen({ meta, image, onBack, onTrace }: Props) {
  const { t, look, update, setLook, undo, redo, canUndo, canRedo, setArt } = useProject(meta);
  const [cropping, setCropping] = useState<Crop | null>(null);
  const [shown, setShown] = useState(look);
  const isCropping = cropping !== null;

  // While cropping, show the whole picture in its original colours.
  useEffect(() => {
    setShown(isCropping ? { ...look, crop: null, mode: 'photo' } : look);
  }, [isCropping, look]);

  const art = useArtwork(image, shown);
  useEffect(() => {
    if (!isCropping && art?.look === look) setArt(art);
  }, [art, isCropping, look, setArt]);

  // Crops are stored unmirrored; the frame is drawn over the mirrored picture.
  const mirrored = (c: Crop): Crop => ({
    ...c,
    x: t.flipH ? 1 - c.x - c.w : c.x,
    y: t.flipV ? 1 - c.y - c.h : c.y,
  });

  const finishCrop = () => {
    if (!cropping) return;
    const whole = cropping.w > 0.995 && cropping.h > 0.995;
    setLook({ crop: whole ? null : mirrored(cropping) });
    setCropping(null);
  };

  const turn = () => {
    const c = look.crop;
    setLook({ turn: (look.turn + 1) % 4, crop: c && { x: 1 - c.y - c.h, y: c.x, w: c.h, h: c.w } });
    // A quarter turn swaps which axis each mirror acts on.
    if (t.flipH !== t.flipV) update({ flipH: t.flipV, flipV: t.flipH });
  };

  const save = () => {
    if (!art) return;
    const out = document.createElement('canvas');
    out.width = art.canvas.width;
    out.height = art.canvas.height;
    const ctx = out.getContext('2d')!;
    ctx.translate(t.flipH ? out.width : 0, t.flipV ? out.height : 0);
    ctx.scale(t.flipH ? -1 : 1, t.flipV ? -1 : 1);
    ctx.drawImage(art.canvas, 0, 0);
    out.toBlob(blob => {
      if (!blob) return;
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `${meta.name}.png`;
      a.click();
      window.setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
    });
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isCropping) setCropping(null);
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !isCropping) {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const ratio = art ? art.canvas.width / art.canvas.height : 1;

  return (
    <div className="flex h-dvh flex-col bg-white md:flex-row">
      <div className="ruled relative flex h-[46dvh] shrink-0 flex-col bg-sky md:h-auto md:flex-1">
        <header className="flex items-center gap-1 px-2 pt-[max(0.5rem,env(safe-area-inset-top))]">
          <IconButton label="Back" onClick={onBack}>
            <ArrowLeft size={22} />
          </IconButton>
          <h1 className="min-w-0 flex-1 truncate text-2xl">{meta.name}</h1>
          <IconButton label="Undo" onClick={undo} disabled={!canUndo || isCropping}>
            <Undo2 size={20} />
          </IconButton>
          <IconButton label="Redo" onClick={redo} disabled={!canRedo || isCropping}>
            <Redo2 size={20} />
          </IconButton>
        </header>
        <div className="grid min-h-0 flex-1 place-items-center overflow-hidden [container-type:size]">
          {art && (
            <div
              className="sheet relative"
              style={{
                width: `min(86cqw, calc(86cqh * ${ratio}))`,
                // White lines need something dark behind them to be seen here.
                background: !isCropping && look.mode === 'lines' && look.ink === 'white' ? '#17212b' : undefined,
              }}
            >
              <Picture art={art} flip={t} grid={isCropping ? 0 : look.grid} />
              {cropping && <CropBox value={cropping} onChange={setCropping} />}
            </div>
          )}
        </div>
      </div>

      <div className="flex min-h-0 flex-1 flex-col md:w-[400px] md:flex-none">
        {isCropping ? (
          <>
            <div className="flex-1 p-5">
              <h2 className="text-3xl">Crop</h2>
              <p className="mt-2 text-ink-soft">
                Drag the corners around the part you want to trace. The original is kept, so you can change this later.
              </p>
              <button type="button" className="link mt-3" onClick={() => setCropping(FULL)}>
                Use the whole picture
              </button>
            </div>
            <div className="flex gap-3 p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
              <button type="button" className="btn-line flex-1" onClick={() => setCropping(null)}>
                Cancel
              </button>
              <button type="button" className="btn-ink flex-1" onClick={finishCrop}>
                Crop
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="min-h-0 flex-1 overflow-y-auto p-5">
              <div className="mb-5 grid grid-cols-4 gap-1">
                <IconButton
                  label="Crop"
                  caption="Crop"
                  onClick={() => setCropping(mirrored(look.crop ?? FULL))}
                  active={!!look.crop}
                >
                  <CropIcon size={21} />
                </IconButton>
                <IconButton label="Turn a quarter" caption="Turn" onClick={turn}>
                  <RotateCw size={21} />
                </IconButton>
                <IconButton
                  label="Mirror left to right"
                  caption="Mirror"
                  active={t.flipH}
                  onClick={() => update({ flipH: !t.flipH })}
                >
                  <FlipHorizontal2 size={21} />
                </IconButton>
                <IconButton
                  label="Flip top to bottom"
                  caption="Flip"
                  active={t.flipV}
                  onClick={() => update({ flipV: !t.flipV })}
                >
                  <FlipVertical2 size={21} />
                </IconButton>
              </div>
              <LookControls look={look} onChange={setLook}>
                <div className="flex flex-wrap justify-between gap-x-6">
                  <button type="button" className="link" onClick={save}>
                    <Download size={18} /> Save as PNG
                  </button>
                  <button
                    type="button"
                    className="link"
                    onClick={() => {
                      setLook(DEFAULT_LOOK);
                      update({ flipH: false, flipV: false });
                    }}
                  >
                    <RotateCcw size={18} /> Start over
                  </button>
                </div>
              </LookControls>
            </div>
            <div className="border-t border-[#d5dde3] p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
              <button type="button" className="btn-red w-full" onClick={onTrace}>
                Start tracing
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
