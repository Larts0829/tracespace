import { useEffect } from 'react';

/** Keeps the screen from sleeping while mounted, where the browser allows it. */
export function useWakeLock() {
  useEffect(() => {
    if (!('wakeLock' in navigator)) return;
    let lock: WakeLockSentinel | null = null;
    let gone = false;
    const request = async () => {
      if (document.visibilityState !== 'visible') return;
      try {
        const next = await navigator.wakeLock.request('screen');
        if (gone) void next.release();
        else lock = next;
      } catch {
        /* low battery or unsupported: the screen may sleep as usual */
      }
    };
    void request();
    // The browser drops the lock whenever the page is hidden.
    const onVisible = () => void request();
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      gone = true;
      document.removeEventListener('visibilitychange', onVisible);
      void lock?.release();
    };
  }, []);
}
