import { useCallback, useEffect, useRef, useState, type ChangeEvent } from 'react';
import { EditScreen } from './components/EditScreen';
import { HelpDialog } from './components/HelpDialog';
import { HomeScreen } from './components/HomeScreen';
import { TraceScreen } from './components/TraceScreen';
import { useRoute, type Route } from './hooks/useRoute';
import * as db from './lib/db';
import { drawingFile } from './lib/drawings';
import { loadImageInfo, newId } from './lib/image';
import { DEFAULT_LOOK, DEFAULT_TRANSFORM, type ProjectMeta } from './types';

interface Loaded {
  meta: ProjectMeta;
  image: Blob;
}

interface Toast {
  text: string;
  action?: { label: string; run: () => void };
}

export default function App() {
  const { route, go, back, edit } = useRoute();
  const [projects, setProjects] = useState<ProjectMeta[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<Toast | null>(null);
  const [help, setHelp] = useState(false);
  const [dropping, setDropping] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const photoInput = useRef<HTMLInputElement>(null);

  const refresh = useCallback(async () => {
    try {
      setProjects(await db.listProjects());
    } catch {
      setToast({ text: 'Could not read your saved pictures. This browser may be blocking storage.' });
    } finally {
      setLoaded(true);
    }
  }, []);

  // The screen being left saves on unmount, before this runs, so the list is current.
  useEffect(() => {
    if (route.name === 'home') void refresh();
  }, [route.name, refresh]);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 7000);
    return () => window.clearTimeout(id);
  }, [toast]);

  const importFile = async (file: File) => {
    if (busy) return;
    setBusy(true);
    setToast(null);
    try {
      const { width, height } = await loadImageInfo(file);
      const now = Date.now();
      const meta: ProjectMeta = {
        id: newId(),
        name: file.name.replace(/\.[^.]+$/, '').slice(0, 60) || 'Untitled',
        width,
        height,
        transform: DEFAULT_TRANSFORM,
        look: DEFAULT_LOOK,
        createdAt: now,
        updatedAt: now,
      };
      await db.createProject(meta, file);
      // Ask the browser not to evict saved pictures when space runs low.
      void navigator.storage?.persist?.().catch(() => {});
      go({ name: 'edit', id: meta.id });
    } catch (err) {
      const full = (err as DOMException)?.name === 'QuotaExceededError';
      setToast({
        text: full
          ? 'There is no room left to save this picture. Delete one you no longer need and try again.'
          : (err instanceof Error && err.message) || 'Could not add that picture. Try another one.',
      });
    } finally {
      setBusy(false);
    }
  };
  const importRef = useRef(importFile);
  importRef.current = importFile;

  // Drop or paste a picture anywhere except on top of a live tracing session.
  const accepting = route.name !== 'trace';
  useEffect(() => {
    if (!accepting) return;
    const hasFiles = (e: DragEvent) => !!e.dataTransfer?.types.includes('Files');
    const over = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      setDropping(true);
    };
    const leave = (e: DragEvent) => !e.relatedTarget && setDropping(false);
    const drop = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      setDropping(false);
      const file = e.dataTransfer?.files[0];
      if (file) void importRef.current(file);
    };
    const paste = (e: ClipboardEvent) => {
      const file = [...(e.clipboardData?.files ?? [])].find(f => f.type.startsWith('image/'));
      if (file) void importRef.current(file);
    };
    window.addEventListener('dragover', over);
    window.addEventListener('dragleave', leave);
    window.addEventListener('drop', drop);
    window.addEventListener('paste', paste);
    return () => {
      window.removeEventListener('dragover', over);
      window.removeEventListener('dragleave', leave);
      window.removeEventListener('drop', drop);
      window.removeEventListener('paste', paste);
      setDropping(false);
    };
  }, [accepting]);

  const onFileChosen = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ''; // allow choosing the same file again
    if (file) void importFile(file);
  };

  const remove = async (id: string) => {
    try {
      const kept = await db.getProject(id);
      await db.deleteProject(id);
      await refresh();
      if (!kept) return;
      setToast({
        text: `Deleted ${kept.meta.name}.`,
        action: {
          label: 'Undo',
          run: () => void db.createProject(kept.meta, kept.image).then(refresh),
        },
      });
    } catch {
      setToast({ text: 'Could not delete that picture. Try again.' });
    }
  };

  const missing = useCallback(() => {
    setToast({ text: 'That picture is no longer saved on this device.' });
    back();
  }, [back]);

  return (
    <>
      <input ref={fileInput} type="file" accept="image/*" hidden onChange={onFileChosen} />
      <input ref={photoInput} type="file" accept="image/*" capture="environment" hidden onChange={onFileChosen} />

      {route.name === 'home' ? (
        <HomeScreen
          projects={projects}
          loaded={loaded}
          onPick={() => fileInput.current?.click()}
          onSnap={() => photoInput.current?.click()}
          onDrawing={d => void importFile(drawingFile(d))}
          onHelp={() => setHelp(true)}
          onOpen={id => go({ name: 'edit', id })}
          onTrace={id => go({ name: 'trace', id })}
          onRename={(id, name) =>
            void db
              .patchProject(id, { name })
              .then(refresh)
              .catch(() => setToast({ text: 'Could not rename that picture. Try again.' }))
          }
          onDelete={id => void remove(id)}
        />
      ) : (
        <ProjectRoute key={`${route.name}-${route.id}`} route={route} onMissing={missing}>
          {({ meta, image }) =>
            route.name === 'edit' ? (
              <EditScreen meta={meta} image={image} onBack={back} onTrace={() => go({ name: 'trace', id: meta.id })} />
            ) : (
              <TraceScreen meta={meta} image={image} onExit={back} onEdit={() => edit(meta.id)} />
            )
          }
        </ProjectRoute>
      )}

      {help && <HelpDialog onClose={() => setHelp(false)} />}

      {dropping && (
        <div className="pointer-events-none fixed inset-0 z-50 grid place-items-center border-8 border-dashed border-ink bg-sky">
          <p className="font-display text-5xl font-semibold">Drop the picture here</p>
        </div>
      )}

      <div
        role="status"
        className="pointer-events-none fixed inset-x-3 bottom-[max(1rem,env(safe-area-inset-bottom))] z-50 mx-auto max-w-lg"
      >
        {toast && (
          <div className="on-ink pointer-events-auto flex items-center gap-2 rounded-lg bg-ink py-2 pl-4 pr-2 text-white">
            <span className="flex-1 py-2">{toast.text}</span>
            <button
              type="button"
              className="min-h-[44px] rounded-md px-3 font-semibold text-sky hover:bg-ink-raised"
              onClick={() => {
                toast.action?.run();
                setToast(null);
              }}
            >
              {toast.action?.label ?? 'Close'}
            </button>
          </div>
        )}
      </div>
    </>
  );
}

/** Loads one project. Keyed by route, so the previous screen saves before this one reads. */
function ProjectRoute({
  route,
  onMissing,
  children,
}: {
  route: Exclude<Route, { name: 'home' }>;
  onMissing: () => void;
  children: (loaded: Loaded) => React.ReactNode;
}) {
  const [project, setProject] = useState<Loaded | null>(null);
  useEffect(() => {
    let gone = false;
    db.getProject(route.id)
      .catch(() => null)
      .then(rec => {
        if (gone) return;
        if (rec) setProject(rec);
        else onMissing();
      });
    return () => {
      gone = true;
    };
  }, [route.id, onMissing]);
  if (!project) return <div className={`h-dvh ${route.name === 'edit' ? 'ruled bg-sky' : 'bg-ink'}`} />;
  return children(project);
}
