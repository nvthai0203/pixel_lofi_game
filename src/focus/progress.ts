import { readItem, writeItem, type GetStorage } from '../storage';
import type { FocusTimer } from './FocusTimer';

/** Prefixed, because sites on a shared host (GitHub Pages) also share their storage. */
export const STORAGE_KEY = 'pixel-lofi:completed-sessions';

/** Keeps the number of finished sessions in this browser. */
export function bindProgress(timer: FocusTimer, storage: GetStorage): { reload(): void } {
  let saved = 0;
  /** Takes over the saved count, which another tab may have changed. */
  const reload = () => {
    const count = Number(readItem(storage, STORAGE_KEY));
    saved = Number.isSafeInteger(count) && count > 0 ? count : 0;
    timer.restoreCompleted(saved);
  };
  reload();
  timer.subscribe(({ completed }) => {
    if (completed === saved) return;
    saved = completed;
    writeItem(storage, STORAGE_KEY, String(completed));
  });
  return { reload };
}
