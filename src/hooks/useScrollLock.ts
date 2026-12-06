import { useEffect } from 'react';

let activeScrollLocks = 0;

/**
 * Locks document background scrolling while `locked` is true.
 * Reference-counted so overlapping modals/sheets restore scroll safely.
 */
export function useScrollLock(locked: boolean): void {
  useEffect(() => {
    if (!locked || typeof document === 'undefined') return;

    const html = document.documentElement;
    const body = document.body;

    if (activeScrollLocks === 0) {
      html.style.overflow = 'hidden';
      body.style.overflow = 'hidden';
    }
    activeScrollLocks += 1;

    return () => {
      activeScrollLocks = Math.max(0, activeScrollLocks - 1);
      if (activeScrollLocks === 0) {
        html.style.overflow = '';
        body.style.overflow = '';
      }
    };
  }, [locked]);
}
