import { useCallback, useEffect, useRef, useState } from 'react';
import * as db from '../lib/db';
import type { Look, OverlayTransform, ProjectMeta } from '../types';
import type { Artwork } from './useArtwork';

interface Doc {
  transform: OverlayTransform;
  look: Look;
}

export type TransformPatch =
  | Partial<OverlayTransform>
  | ((prev: OverlayTransform) => Partial<OverlayTransform>);

const SAVE_DELAY_MS = 350;
/** Changes closer together than this are one undo step (a drag, a ruler scrub). */
const GROUP_MS = 600;
const HISTORY = 80;
const THUMB_EDGE = 480;

function makeThumb(art: Artwork, t: OverlayTransform): string {
  const k = Math.min(1, THUMB_EDGE / Math.max(art.canvas.width, art.canvas.height));
  const out = document.createElement('canvas');
  out.width = Math.max(1, Math.round(art.canvas.width * k));
  out.height = Math.max(1, Math.round(art.canvas.height * k));
  const ctx = out.getContext('2d')!;
  if (art.look.mode === 'lines' && art.look.ink === 'white') {
    ctx.fillStyle = '#17212b';
    ctx.fillRect(0, 0, out.width, out.height);
  }
  ctx.translate(t.flipH ? out.width : 0, t.flipV ? out.height : 0);
  ctx.scale(t.flipH ? -1 : 1, t.flipV ? -1 : 1);
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(art.canvas, 0, 0, out.width, out.height);
  return out.toDataURL('image/webp', 0.85);
}

/**
 * A project's placement and look, with undo and debounced autosave. Pending
 * changes are flushed on unmount and when the page is hidden.
 */
export function useProject(meta: ProjectMeta) {
  const { id } = meta;
  const [doc, setDoc] = useState<Doc>({ transform: meta.transform, look: meta.look });
  const now = useRef(doc);
  const past = useRef<Doc[]>([]);
  const future = useRef<Doc[]>([]);
  const lastEdit = useRef(0);
  const unsaved = useRef(false);
  const timer = useRef<number>();
  const art = useRef<Artwork | null>(null);
  const thumbKey = useRef(meta.thumbKey);

  const flush = useCallback(async () => {
    window.clearTimeout(timer.current);
    const patch: Partial<ProjectMeta> = {};
    if (unsaved.current) Object.assign(patch, now.current);
    if (art.current) {
      const { flipH, flipV } = now.current.transform;
      const key = JSON.stringify([art.current.look, flipH, flipV]);
      if (key !== thumbKey.current) {
        patch.thumb = makeThumb(art.current, now.current.transform);
        patch.thumbKey = thumbKey.current = key;
      }
    }
    unsaved.current = false;
    if (Object.keys(patch).length === 0) return;
    try {
      await db.patchProject(id, patch);
    } catch {
      // Storage can be unavailable (private mode). The session still works; the
      // change simply isn't kept.
    }
  }, [id]);

  const commit = useCallback(
    (next: Doc) => {
      now.current = next;
      unsaved.current = true;
      setDoc(next);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => void flush(), SAVE_DELAY_MS);
    },
    [flush],
  );

  const edit = useCallback(
    (next: Doc) => {
      const time = Date.now();
      if (time - lastEdit.current > GROUP_MS) past.current = [...past.current, now.current].slice(-HISTORY);
      lastEdit.current = time;
      future.current = [];
      commit(next);
    },
    [commit],
  );

  const update = useCallback(
    (patch: TransformPatch) => {
      const prev = now.current.transform;
      edit({ ...now.current, transform: { ...prev, ...(typeof patch === 'function' ? patch(prev) : patch) } });
    },
    [edit],
  );

  const setLook = useCallback(
    (patch: Partial<Look>) => edit({ ...now.current, look: { ...now.current.look, ...patch } }),
    [edit],
  );

  /** Locking is not an edit, so undo never unlocks the picture under your pencil. */
  const setLocked = useCallback(
    (locked: boolean) => commit({ ...now.current, transform: { ...now.current.transform, locked } }),
    [commit],
  );

  const step = useCallback(
    (from: typeof past, to: typeof past) => {
      const target = from.current[from.current.length - 1];
      if (!target) return;
      from.current = from.current.slice(0, -1);
      to.current = [...to.current, now.current];
      lastEdit.current = 0;
      const { locked } = now.current.transform;
      commit({ ...target, transform: { ...target.transform, locked } });
    },
    [commit],
  );

  useEffect(() => {
    const onHide = () => document.visibilityState === 'hidden' && void flush();
    document.addEventListener('visibilitychange', onHide);
    return () => {
      document.removeEventListener('visibilitychange', onHide);
      void flush();
    };
  }, [flush]);

  return {
    t: doc.transform,
    look: doc.look,
    update,
    setLook,
    setLocked,
    undo: () => step(past, future),
    redo: () => step(future, past),
    canUndo: past.current.length > 0,
    canRedo: future.current.length > 0,
    /** Tells autosave which canvas the library thumbnail should show. */
    setArt: useCallback((next: Artwork | null) => {
      art.current = next;
    }, []),
  };
}
