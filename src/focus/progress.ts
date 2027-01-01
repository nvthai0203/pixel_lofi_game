import type { FocusTimer } from './FocusTimer';

/** Prefixed, because sites on a shared host (GitHub Pages) also share their storage. */
export const STORAGE_KEY = 'pixel-lofi:completed-sessions';

type ProgressStorage = Pick<Storage, 'getItem' | 'setItem'>;

/**
 * Keeps the number of finished sessions in this browser. Storage is passed as a function
 * because merely reading window.localStorage throws when the browser blocks it; the game
 * then simply counts from zero.
 */
export function bindProgress(timer: FocusTimer, storage: () => ProgressStorage): { reload(): void } {
  let saved = load(storage);
  timer.restoreCompleted(saved);
  timer.subscribe(({ completed }) => {
    if (completed === saved) return;
    saved = completed;
    try {
      storage().setItem(STORAGE_KEY, String(completed));
    } catch {
      // Blocked or full: the count still works until the page is closed.
    }
  });
  return {
    /** Takes over the count another tab has just saved. */
    reload() {
      saved = load(storage);
      timer.restoreCompleted(saved);
    },
  };
}

function load(storage: () => ProgressStorage): number {
  try {
    const count = Number(storage().getItem(STORAGE_KEY));
    return Number.isSafeInteger(count) && count > 0 ? count : 0;
  } catch {
    return 0;
  }
}
