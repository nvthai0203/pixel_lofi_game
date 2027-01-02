import { readItem, writeItem, type GetStorage } from '../storage';
import { TAPES } from './tapeKinds';
import type { Tapes, TapesSave } from './Tapes';

export const TAPES_KEY = 'pixel-lofi:tapes';

/** Remembers in this browser which cassettes were found. */
export function bindTapeStorage(tapes: Tapes, storage: GetStorage): { reload(): void } {
  let saved = tapes.save;
  /** Takes over what is saved, which another tab may have changed. */
  const reload = () => {
    saved = parse(readItem(storage, TAPES_KEY));
    tapes.restore(saved);
  };
  reload();
  tapes.subscribe(({ save }) => {
    if (save === saved) return;
    saved = save;
    writeItem(storage, TAPES_KEY, JSON.stringify(save));
  });
  return { reload };
}

/** Parts that are damaged are left out. */
function parse(text: string | null): TapesSave {
  let data: { found?: unknown; foundAt?: unknown; told?: unknown } | null = null;
  try {
    data = JSON.parse(text ?? 'null');
  } catch {
    // Damaged: start without any.
  }
  const ids: readonly unknown[] = Array.isArray(data?.found) ? data.found : [];
  const at = data?.foundAt;
  return {
    found: TAPES.map(({ id }) => id).filter((id) => ids.includes(id)),
    foundAt: Number.isSafeInteger(at) && (at as number) >= 0 ? (at as number) : null,
    told: data?.told === true,
  };
}
