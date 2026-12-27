import { useEffect, useRef, useState } from 'react';
import { MoreVertical } from 'lucide-react';
import * as db from '../lib/db';
import { formatDate } from '../lib/image';
import type { ProjectMeta } from '../types';

/** The saved thumbnail, or the original for projects made before thumbnails existed. */
export function useThumb(meta: ProjectMeta | undefined): string | null {
  const [url, setUrl] = useState<string | null>(null);
  const id = meta?.id;
  const thumb = meta?.thumb;
  useEffect(() => {
    if (!id || thumb) return;
    let made: string | null = null;
    let gone = false;
    db.getImage(id)
      .then(blob => {
        if (!blob || gone) return;
        made = URL.createObjectURL(blob);
        setUrl(made);
      })
      .catch(() => {});
    return () => {
      gone = true;
      if (made) URL.revokeObjectURL(made);
      setUrl(null);
    };
  }, [id, thumb]);
  return thumb ?? url;
}

interface Props {
  meta: ProjectMeta;
  onOpen: () => void;
  onTrace: () => void;
  onRename: (name: string) => void;
  onDelete: () => void;
}

export function ProjectItem({ meta, onOpen, onTrace, onRename, onDelete }: Props) {
  const url = useThumb(meta);
  const [editing, setEditing] = useState(false);
  const [menu, setMenu] = useState(false);
  const cancelled = useRef(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menu) return;
    const close = (e: Event) => {
      if (e instanceof KeyboardEvent ? e.key === 'Escape' : !menuRef.current?.contains(e.target as Node)) setMenu(false);
    };
    window.addEventListener('pointerdown', close);
    window.addEventListener('keydown', close);
    return () => {
      window.removeEventListener('pointerdown', close);
      window.removeEventListener('keydown', close);
    };
  }, [menu]);

  const item = (label: string, run: () => void, className = '') => (
    <button
      type="button"
      className={`block min-h-[44px] w-full px-4 text-left font-medium hover:bg-sky-pale ${className}`}
      onClick={() => {
        setMenu(false);
        run();
      }}
    >
      {label}
    </button>
  );

  return (
    <li className="min-w-0">
      <button
        type="button"
        onClick={onOpen}
        aria-label={`Open ${meta.name}`}
        className="group grid aspect-square w-full place-items-center bg-sky-pale p-[9%] transition-colors hover:bg-sky"
      >
        {url && (
          <img
            src={url}
            alt=""
            className="sheet max-h-full max-w-full object-contain transition-transform duration-200 group-hover:-translate-y-1"
          />
        )}
      </button>
      <div className="mt-2 flex items-start gap-1">
        <div className="min-w-0 flex-1 pt-1">
          {editing ? (
            <input
              autoFocus
              defaultValue={meta.name}
              maxLength={60}
              aria-label="Project name"
              onFocus={e => e.currentTarget.select()}
              onBlur={e => {
                const next = e.currentTarget.value.trim();
                if (!cancelled.current && next && next !== meta.name) onRename(next);
                cancelled.current = false;
                setEditing(false);
              }}
              onKeyDown={e => {
                if (e.key === 'Escape') cancelled.current = true;
                if (e.key === 'Enter' || e.key === 'Escape') e.currentTarget.blur();
              }}
              className="w-full border-b-2 border-red bg-transparent font-semibold outline-none"
            />
          ) : (
            <p className="truncate font-semibold">{meta.name}</p>
          )}
          <p className="text-sm text-ink-soft">{formatDate(meta.updatedAt)}</p>
        </div>
        <div ref={menuRef} className="relative">
          <button
            type="button"
            aria-label={`Options for ${meta.name}`}
            aria-expanded={menu}
            onClick={() => setMenu(v => !v)}
            className="grid h-11 w-9 place-items-center rounded-md hover:bg-sky-pale"
          >
            <MoreVertical size={20} />
          </button>
          {menu && (
            <div className="absolute bottom-full right-0 z-20 w-40 rounded-md border-2 border-ink bg-white py-1">
              {item('Trace', onTrace)}
              {item('Rename', () => setEditing(true))}
              {item('Delete', onDelete, 'text-red')}
            </div>
          )}
        </div>
      </div>
    </li>
  );
}
