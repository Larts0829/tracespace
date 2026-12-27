import { Camera, ImagePlus } from 'lucide-react';
import { DRAWINGS, DRAWING_VIEWBOX, type Drawing } from '../lib/drawings';
import type { ProjectMeta } from '../types';
import { HeroArt } from './HeroArt';
import { Logo } from './Logo';
import { ProjectItem, useThumb } from './ProjectItem';
import { SetupArt } from './SetupArt';

interface Props {
  projects: ProjectMeta[];
  loaded: boolean;
  onPick: () => void;
  onSnap: () => void;
  onDrawing: (d: Drawing) => void;
  onHelp: () => void;
  onOpen: (id: string) => void;
  onTrace: (id: string) => void;
  onRename: (id: string, name: string) => void;
  onDelete: (id: string) => void;
}

const STEPS = [
  ['Prop the phone up', 'Let the camera end stick out past a stack of books, over your paper.'],
  ['Line up the picture', 'Drag, pinch and twist until it sits where you want it, then lock it.'],
  ['Follow the lines', 'Look at the screen while your pencil moves on the paper.'],
];

export function HomeScreen(props: Props) {
  const { projects, loaded, onPick, onSnap, onDrawing, onHelp, onOpen, onTrace, onRename, onDelete } = props;
  const last = projects[0];

  const addButtons = (primary: string) => (
    <>
      <button type="button" className={primary} onClick={onPick}>
        <ImagePlus size={20} /> Choose a picture
      </button>
      <button type="button" className="btn-line hidden [@media(pointer:coarse)]:inline-flex" onClick={onSnap}>
        <Camera size={20} /> Take a photo
      </button>
    </>
  );

  return (
    <div className="min-h-dvh overflow-x-clip">
      <div className="ruled bg-sky">
        <header className="gutter mx-auto flex max-w-[1320px] items-center justify-between pt-[max(1rem,env(safe-area-inset-top))]">
          <Logo />
          <button type="button" className="link" onClick={onHelp}>
            Tips
          </button>
        </header>

        {!loaded ? (
          <div className="h-[60vh]" />
        ) : last ? (
          <Resume meta={last} onOpen={() => onOpen(last.id)} onTrace={() => onTrace(last.id)}>
            {addButtons('btn-line')}
          </Resume>
        ) : (
          <section className="gutter mx-auto grid max-w-[1320px] items-center gap-8 pb-10 pt-6 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:pb-14 lg:gap-14">
            <div>
              <h1 className="text-[clamp(44px,6vw,76px)] leading-[0.98]">Trace any picture onto real paper</h1>
              <p className="mt-5 max-w-[34ch] text-xl">
                Your phone shows the paper with the picture laid over it. You follow the lines with a pencil.
              </p>
              <div className="mt-7 flex flex-wrap gap-3">{addButtons('btn-red')}</div>
              <p className="mt-4 text-[15px]">Pictures stay on this device. There is no account.</p>
            </div>
            <HeroArt />
          </section>
        )}
      </div>

      <main className="gutter mx-auto max-w-[1320px]">
        {projects.length > 0 && (
          <section className="pt-12">
            <h2 className="text-4xl">Your pictures</h2>
            <ul className="mt-5 grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 lg:grid-cols-5">
              {projects.map(p => (
                <ProjectItem
                  key={p.id}
                  meta={p}
                  onOpen={() => onOpen(p.id)}
                  onTrace={() => onTrace(p.id)}
                  onRename={name => onRename(p.id, name)}
                  onDelete={() => onDelete(p.id)}
                />
              ))}
            </ul>
          </section>
        )}

        {loaded && projects.length < 3 ? (
          <section className="py-12">
            <h2 className="text-4xl">Or practise on one of these</h2>
            <ul className="mt-5 grid grid-cols-3 gap-3 sm:gap-6">
              {DRAWINGS.map(d => (
                <li key={d.name}>
                  <button type="button" onClick={() => onDrawing(d)} className="group w-full text-left">
                    <span className="block border-2 border-ink bg-white p-[6%] text-ink transition-colors group-hover:bg-sky">
                      <svg
                        viewBox={DRAWING_VIEWBOX}
                        className="block w-full"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden
                        dangerouslySetInnerHTML={{ __html: d.markup }}
                      />
                    </span>
                    <span className="mt-2 block text-lg font-semibold">{d.name}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ) : (
          <div className="h-12" />
        )}
      </main>

      {loaded && !last && (
        <section className="ruled bg-sky">
          <div className="gutter mx-auto grid max-w-[1320px] items-center gap-10 py-14 md:grid-cols-2 lg:gap-16">
            <div className="max-md:order-2">
              <SetupArt />
            </div>
            <div>
              <h2 className="text-[clamp(36px,4vw,52px)] leading-none">A stack of books is all the stand you need</h2>
              <ol className="mt-6 space-y-4">
                {STEPS.map(([title, body]) => (
                  <li key={title}>
                    <h3 className="font-sans text-xl font-semibold">{title}</h3>
                    <p className="text-[17px]">{body}</p>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>
      )}
      <footer className="bg-ink pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-6 text-white">
        <p className="gutter mx-auto max-w-[1320px] text-[15px]">
          Everything is saved in this browser only. Clearing its site data deletes your pictures.
        </p>
      </footer>
    </div>
  );
}

function Resume({
  meta,
  onOpen,
  onTrace,
  children,
}: {
  meta: ProjectMeta;
  onOpen: () => void;
  onTrace: () => void;
  children: React.ReactNode;
}) {
  const url = useThumb(meta);
  return (
    <section className="gutter mx-auto grid max-w-[1320px] items-center gap-8 pb-12 pt-6 md:grid-cols-2 lg:gap-14">
      <div className="max-md:order-2">
        <h1 className="break-words text-[clamp(40px,5.4vw,68px)] leading-none">Carry on with {meta.name}</h1>
        <div className="mt-7 flex flex-wrap gap-3">
          <button type="button" className="btn-red" onClick={onTrace}>
            Continue tracing
          </button>
          {children}
        </div>
      </div>
      <button type="button" onClick={onOpen} aria-label={`Open ${meta.name}`} className="mx-auto block">
        {url && (
          <img src={url} alt="" className="sheet max-h-[min(46vh,420px)] w-auto max-w-full -rotate-2 bg-white p-4" />
        )}
      </button>
    </section>
  );
}
