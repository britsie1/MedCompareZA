import { useEffect } from 'react';

let lockCount = 0;
let previousBodyOverflow = '';

/**
 * Ref-counted body scroll lock so stacked modals/drawers don't prematurely
 * unlock scrolling or leak overflow-hidden when closed.
 */
export function useBodyScrollLock(locked: boolean): void {
  useEffect(() => {
    if (!locked) return;

    if (lockCount === 0) {
      previousBodyOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
    }
    lockCount += 1;

    return () => {
      lockCount = Math.max(0, lockCount - 1);
      if (lockCount === 0) {
        document.body.style.overflow = previousBodyOverflow;
      }
    };
  }, [locked]);
}
