import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import {
  ArrowLeft,
  EyeOff,
  Crop,
  Flashlight,
  FlipHorizontal2,
  FlipVertical2,
  Lightbulb,
  Lock,
  Maximize,
  Minimize,
  PanelBottomClose,
  RotateCcw,
  SlidersHorizontal,
  SwitchCamera,
  Timer,
  Undo2,
} from 'lucide-react';
import { useArtwork } from '../hooks/useArtwork';
import { useCamera } from '../hooks/useCamera';
import { useProject } from '../hooks/useProject';
import { useWakeLock } from '../hooks/useWakeLock';
import { MAX_SCALE, MIN_SCALE, clamp, wrapDeg } from '../lib/math';
import { DEFAULT_TRANSFORM, type OverlayTransform, type ProjectMeta } from '../types';
import { IconButton } from './IconButton';
import { Overlay } from './Overlay';
import { Picture } from './Picture';
import { Slider } from './Slider';

interface Props {
  meta: ProjectMeta;
  image: Blob;
  onExit: () => void;
  onEdit: () => void;
}

type Surface = 'camera' | 'lightbox';
const SURFACE_KEY = 'tracespace:surface';
const HOLD_MS = 600;
const BLINK_MS = 1000;
/** Height of the closed dock. Fixed, so opening a panel never shifts the picture. */
const DOCK_PX = 160;

/**
 * The tracing screen: camera feed (or a plain white lightbox) with the picture
 * on top. Keyboard shortcuts are listed in HelpDialog and the README.
 */
export function TraceScreen({ meta, image, onExit, onEdit }: Props) {
  const { t, look, update, setLook, setLocked, undo, redo, canUndo, setArt } = useProject(meta);
  const art = useArtwork(image, look);
  const [surface, setSurfaceState] = useState<Surface>(() =>
    localStorage.getItem(SURFACE_KEY) === 'lightbox' ? 'lightbox' : 'camera',
  );
  const [deviceId, setDeviceId] = useState<string>();
  const cam = useCamera(surface === 'camera', deviceId);
  const [panel, setPanel] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [peek, setPeek] = useState(false);
  const [blink, setBlink] = useState(false);
  const [blinkOff, setBlinkOff] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  useWakeLock();

  useEffect(() => {
    if (art) setArt(art);
  }, [art, setArt]);

  const setSurface = (next: Surface) => {
    localStorage.setItem(SURFACE_KEY, next);
    setSurfaceState(next);
  };

  const say = useCallback((msg: string) => setNote(msg), []);
  useEffect(() => {
    if (!note) return;
    const id = window.setTimeout(() => setNote(null), 1600);
    return () => window.clearTimeout(id);
  }, [note]);

  useEffect(() => {
    if (!blink) return;
    const id = window.setInterval(() => setBlinkOff(v => !v), BLINK_MS);
    return () => {
      window.clearInterval(id);
      setBlinkOff(false);
    };
  }, [blink]);

  useEffect(() => {
    const onChange = () => setFullscreen(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', onChange);
    return () => {
      document.removeEventListener('fullscreenchange', onChange);
      if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
    };
  }, []);

  const toggleFullscreen = () => {
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
    else void document.documentElement.requestFullscreen().catch(() => say('Full screen was blocked'));
  };

  const switchCamera = () => {
    const i = cam.devices.findIndex(d => d.deviceId === cam.activeId);
    setDeviceId(cam.devices[(i + 1) % cam.devices.length].deviceId);
  };

  // Anything that would shift the picture under the pencil is off while locked.
  const place = (patch: Partial<OverlayTransform> | ((p: OverlayTransform) => Partial<OverlayTransform>)) => {
    if (t.locked) say('Unlock first');
    else update(patch);
  };
  const lock = () => {
    setLocked(true);
    setPanel(false);
    say('Locked');
  };
  const unlock = () => {
    setLocked(false);
    say('Unlocked');
  };
  const resetPlacement = () => place({ x: 0, y: 0, scale: 1, rotation: 0, opacity: DEFAULT_TRANSFORM.opacity });

  const onKey = useRef<(e: KeyboardEvent) => void>(() => {});
  onKey.current = e => {
    const el = e.target as HTMLElement;
    const key = e.key.toLowerCase();
    if (e.type === 'keyup') {
      if (key === ' ') setPeek(false);
      return;
    }
    if (el.matches?.('input:not([type=range]), textarea')) return;
    if (e.ctrlKey || e.metaKey) {
      if (key !== 'z') return;
      e.preventDefault();
      if (t.locked) say('Unlock first');
      else if (e.shiftKey) redo();
      else undo();
      return;
    }
    if (e.altKey) return;
    const n = e.shiftKey ? 12 : 2;
    const toggles: Record<string, () => void> = {
      escape: () => {
        if (document.fullscreenElement) return;
        if (panel) setPanel(false);
        else if (hidden) setHidden(false);
        else onExit();
      },
      arrowleft: () => place(p => ({ x: p.x - n })),
      arrowright: () => place(p => ({ x: p.x + n })),
      arrowup: () => place(p => ({ y: p.y - n })),
      arrowdown: () => place(p => ({ y: p.y + n })),
      '+': () => place(p => ({ scale: clamp(p.scale * 1.05, MIN_SCALE, MAX_SCALE) })),
      '-': () => place(p => ({ scale: clamp(p.scale / 1.05, MIN_SCALE, MAX_SCALE) })),
      '[': () => place(p => ({ rotation: wrapDeg(p.rotation - 5) })),
      ']': () => place(p => ({ rotation: wrapDeg(p.rotation + 5) })),
      m: () => place(p => ({ flipH: !p.flipH })),
      v: () => place(p => ({ flipV: !p.flipV })),
      g: () => setLook({ mode: look.mode === 'gray' ? 'photo' : 'gray' }),
      l: t.locked ? unlock : lock,
      r: resetPlacement,
      f: toggleFullscreen,
      h: () => setHidden(v => !v),
      c: () => setSurface(surface === 'camera' ? 'lightbox' : 'camera'),
      ' ': () => setPeek(true),
    };
    toggles['='] = toggles['+'];
    toggles['_'] = toggles['-'];
    // Focused controls keep their own keys.
    if (key === ' ' && el.matches?.('button')) return;
    if (key.startsWith('arrow') && el.matches?.('[type=range]')) return;
    if (!toggles[key]) return;
    if (key === ' ' || key.startsWith('arrow')) e.preventDefault();
    if (e.repeat && !/arrow|[+\-=_[\]]/.test(key)) return;
    toggles[key]();
  };
  useEffect(() => {
    const handler = (e: KeyboardEvent) => onKey.current(e);
    window.addEventListener('keydown', handler);
    window.addEventListener('keyup', handler);
    return () => {
      window.removeEventListener('keydown', handler);
      window.removeEventListener('keyup', handler);
    };
  }, []);

  const camera = surface === 'camera';
  const ratio = art ? art.canvas.width / art.canvas.height : 1;
  const untouched = t.x === 0 && t.y === 0 && t.scale === 1 && t.rotation === 0 && !t.locked;
  const peekButton = (
    <button
      type="button"
      aria-label="Hold to hide the picture"
      aria-pressed={peek}
      onPointerDown={e => {
        e.currentTarget.setPointerCapture(e.pointerId);
        setPeek(true);
      }}
      onPointerUp={() => setPeek(false)}
      onPointerCancel={() => setPeek(false)}
      onKeyDown={e => (e.key === ' ' || e.key === 'Enter') && setPeek(true)}
      onKeyUp={() => setPeek(false)}
      onBlur={() => setPeek(false)}
      onContextMenu={e => e.preventDefault()}
      className={`flex min-h-[52px] flex-1 touch-none items-center justify-center gap-2 rounded-md font-semibold ${
        peek ? 'bg-sky text-ink' : 'bg-ink-raised'
      }`}
    >
      <EyeOff size={20} /> Peek
    </button>
  );

  return (
    <div
      className={`on-ink fixed inset-0 select-none overflow-hidden text-white [-webkit-touch-callout:none] ${
        camera ? 'bg-ink' : 'bg-white'
      }`}
    >
      <video
        ref={cam.videoRef}
        muted
        playsInline
        autoPlay
        className={`absolute inset-0 h-full w-full object-cover ${camera && cam.status === 'live' ? '' : 'invisible'}`}
      />

      {art && (
        <Overlay
          baseCss={`min(92vw, calc((100dvh - ${DOCK_PX + 90}px) * ${ratio}))`}
          dock={DOCK_PX}
          transform={t}
          visible={!peek && !blinkOff}
          onChange={update}
        >
          <Picture art={art} flip={t} grid={look.grid} />
        </Overlay>
      )}

      {camera && cam.status === 'starting' && (
        <p className="pointer-events-none absolute inset-x-0 top-1/3 text-center">
          <span className="rounded-md bg-ink px-4 py-2 font-medium">Starting the camera…</span>
        </p>
      )}

      {camera && cam.status === 'error' && (
        <div
          role="alert"
          className="absolute inset-x-4 top-[18%] z-20 mx-auto max-w-md rounded-lg bg-white p-5 text-ink"
        >
          <h2 className="text-3xl">No camera picture</h2>
          <p className="mt-2">{cam.error}</p>
          <p className="mt-2">
            The lightbox works without one: lay thin paper on the screen and trace what shows through.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <button type="button" className="btn-red flex-1" onClick={() => setSurface('lightbox')}>
              Use the lightbox
            </button>
            <button type="button" className="btn-line flex-1" onClick={cam.retry}>
              Try again
            </button>
          </div>
        </div>
      )}

      <p
        role="status"
        className="pointer-events-none absolute inset-x-0 top-[calc(env(safe-area-inset-top)+4.75rem)] z-30 text-center"
      >
        {note && <span className="inline-block rounded-md bg-ink px-4 py-2 font-medium">{note}</span>}
      </p>

      {hidden ? (
        <button
          type="button"
          onClick={() => setHidden(false)}
          className="absolute bottom-[max(1rem,env(safe-area-inset-bottom))] right-4 z-30 min-h-[44px] rounded-md bg-ink px-4 font-medium"
        >
          Show controls
        </button>
      ) : (
        <>
          {/* Back is put away while locked: a resting palm must not end the session. */}
          <header className="pointer-events-none absolute inset-x-0 top-0 z-30 flex justify-between gap-2 px-2 pt-[max(0.5rem,env(safe-area-inset-top))]">
            <div
              className={`pointer-events-auto flex min-w-0 items-center rounded-lg bg-ink ${t.locked ? 'invisible' : ''}`}
            >
              <IconButton label="Back" onClick={onExit}>
                <ArrowLeft size={22} />
              </IconButton>
              <h1 className="truncate pr-4 text-xl">{meta.name}</h1>
            </div>
            <div className="pointer-events-auto flex shrink-0 rounded-lg bg-ink">
              {!t.locked && (
                <IconButton label="Undo" onClick={undo} disabled={!canUndo}>
                  <Undo2 size={20} />
                </IconButton>
              )}
            </div>
          </header>

          <div className="absolute inset-x-0 bottom-0 z-30 mx-auto max-w-[560px] bg-ink pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:bottom-4 sm:rounded-xl sm:pb-3">
            {untouched && !panel && (
              <p className="pointer-events-none absolute inset-x-0 -top-12 text-center">
                <span className="rounded-md bg-ink px-4 py-2 font-medium">
                  <span className="[@media(pointer:fine)]:hidden">Drag to move, pinch to resize and turn</span>
                  <span className="hidden [@media(pointer:fine)]:inline">Drag to move, scroll to resize</span>
                </span>
              </p>
            )}

            {panel && (
              <div className="max-h-[42dvh] overflow-y-auto px-4 pt-4">
                <Slider
                  label="Size"
                  text={`${Math.round(t.scale * 100)}%`}
                  value={Math.log2(t.scale)}
                  min={Math.log2(MIN_SCALE)}
                  max={Math.log2(MAX_SCALE)}
                  step={0.01}
                  onChange={v => update({ scale: 2 ** v })}
                />
                <Slider
                  label="Angle"
                  text={`${Math.round(t.rotation)}°`}
                  value={Math.round(t.rotation)}
                  min={-180}
                  max={180}
                  onChange={rotation => update({ rotation })}
                />
                <div className="mb-3 grid grid-cols-4 gap-1 border-b border-[#4a5966] pb-3">
                  <IconButton label="Edit picture" caption="Edit" onClick={onEdit}>
                    <Crop size={21} />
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
                  <IconButton label="Reset placement" caption="Reset" onClick={resetPlacement}>
                    <RotateCcw size={21} />
                  </IconButton>
                  <IconButton
                    label="Lightbox: white screen instead of the camera"
                    caption="Lightbox"
                    active={!camera}
                    onClick={() => setSurface(camera ? 'lightbox' : 'camera')}
                  >
                    <Lightbulb size={21} />
                  </IconButton>
                  <IconButton
                    label="Blink the picture on and off"
                    caption="Blink"
                    active={blink}
                    onClick={() => setBlink(v => !v)}
                  >
                    <Timer size={21} />
                  </IconButton>
                  <IconButton label="Hide controls" caption="Hide" onClick={() => setHidden(true)}>
                    <PanelBottomClose size={21} />
                  </IconButton>
                  {document.fullscreenEnabled && (
                    <IconButton
                      label="Full screen"
                      caption="Full screen"
                      active={fullscreen}
                      onClick={toggleFullscreen}
                    >
                      {fullscreen ? <Minimize size={21} /> : <Maximize size={21} />}
                    </IconButton>
                  )}
                  {cam.hasTorch && (
                    <IconButton label="Torch" caption="Torch" active={cam.torch} onClick={() => void cam.toggleTorch()}>
                      <Flashlight size={21} />
                    </IconButton>
                  )}
                  {camera && cam.devices.length > 1 && (
                    <IconButton label="Switch camera" caption="Switch" onClick={switchCamera}>
                      <SwitchCamera size={21} />
                    </IconButton>
                  )}
                </div>
              </div>
            )}

            <div className="px-4 pt-3">
              <Slider
                label="Opacity"
                text={`${Math.round(t.opacity * 100)}%`}
                value={Math.round(t.opacity * 100)}
                min={10}
                max={100}
                onChange={v => update({ opacity: v / 100 })}
              />
            </div>

            <div className="mt-1 flex gap-2 px-3">
              {t.locked ? (
                <>
                  {peekButton}
                  <HoldButton onHold={unlock}>
                    <Lock size={20} /> Hold to unlock
                  </HoldButton>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    aria-expanded={panel}
                    onClick={() => setPanel(v => !v)}
                    className={`flex min-h-[52px] flex-1 items-center justify-center gap-2 rounded-md font-semibold ${
                      panel ? 'bg-sky text-ink' : 'bg-ink-raised'
                    }`}
                  >
                    <SlidersHorizontal size={20} /> Adjust
                  </button>
                  {peekButton}
                  <button type="button" onClick={lock} className="btn-red min-h-[52px] flex-1 px-3">
                    <Lock size={20} /> Lock
                  </button>
                </>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

/** Needs a deliberate press, so a resting hand does not trigger it. Keyboard activates at once. */
function HoldButton({ onHold, children }: { onHold: () => void; children: ReactNode }) {
  const [holding, setHolding] = useState(false);
  const timer = useRef<number>();
  const stop = () => {
    window.clearTimeout(timer.current);
    setHolding(false);
  };
  useEffect(() => () => window.clearTimeout(timer.current), []);
  return (
    <button
      type="button"
      onPointerDown={e => {
        e.currentTarget.setPointerCapture(e.pointerId);
        setHolding(true);
        timer.current = window.setTimeout(onHold, HOLD_MS);
      }}
      onPointerUp={stop}
      onPointerCancel={stop}
      onClick={e => e.detail === 0 && onHold()}
      onContextMenu={e => e.preventDefault()}
      className={`relative min-h-[52px] flex-[2] touch-none overflow-hidden rounded-md bg-red font-semibold ${holding ? 'holding' : ''}`}
    >
      <span className="hold-fill absolute inset-0 bg-red-dark" />
      <span className="relative flex items-center justify-center gap-2">{children}</span>
    </button>
  );
}
