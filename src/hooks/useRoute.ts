import { useCallback, useEffect, useState } from 'react';

export type Route = { name: 'home' } | { name: 'edit' | 'trace'; id: string };

function read(): Route {
  const m = /^#\/(edit|trace)\/([\w-]+)$/.exec(window.location.hash);
  return m ? { name: m[1] as 'edit' | 'trace', id: m[2] } : { name: 'home' };
}

const depth = () => (window.history.state as { depth?: number } | null)?.depth ?? 0;

/** Hash routing, so the phone's back gesture and reload work as expected. */
export function useRoute() {
  const [route, setRoute] = useState<Route>(read);

  useEffect(() => {
    const onChange = () => setRoute(read());
    window.addEventListener('popstate', onChange);
    return () => window.removeEventListener('popstate', onChange);
  }, []);

  const go = useCallback((next: Route) => {
    const hash = next.name === 'home' ? '#/' : `#/${next.name}/${next.id}`;
    window.history.pushState({ depth: depth() + 1, from: read().name }, '', hash);
    window.scrollTo(0, 0);
    setRoute(next);
  }, []);

  const back = useCallback(() => {
    if (depth() > 0) {
      window.history.back();
    } else {
      window.history.replaceState({ depth: 0 }, '', '#/');
      setRoute({ name: 'home' });
    }
  }, []);

  /** From tracing to preparing: steps back if that is where we came from, so history never loops. */
  const edit = useCallback((id: string) => {
    const state = window.history.state as { from?: string } | null;
    if (state?.from === 'edit') {
      window.history.back();
    } else {
      window.history.replaceState(state, '', `#/edit/${id}`);
      setRoute({ name: 'edit', id });
    }
  }, []);

  return { route, go, back, edit };
}
