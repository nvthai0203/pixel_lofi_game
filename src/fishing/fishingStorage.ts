import { readItem, writeItem, type GetStorage } from '../storage';
import { FISH_KINDS } from './fish';
import type { Fishing, FishingSave } from './Fishing';

export const FISHING_KEY = 'pixel-lofi:fishing';

/** Remembers in this browser what was caught, and the line in the river. */
export function bindFishingStorage(fishing: Fishing, storage: GetStorage): { reload(): void } {
  let saved = fishing.save;
  /** Takes over what is saved, which another tab may have changed. */
  const reload = () => {
    saved = parse(readItem(storage, FISHING_KEY));
    fishing.restore(saved);
  };
  reload();
  fishing.subscribe(({ save }) => {
    if (save === saved) return;
    saved = save;
    writeItem(storage, FISHING_KEY, JSON.stringify(save));
  });
  return { reload };
}

const isCount = (n: unknown): n is number => Number.isSafeInteger(n) && (n as number) >= 0;

/** Parts that are damaged are left out. */
function parse(text: string | null): FishingSave {
  let data: { caught?: Record<string, unknown> | null; castAt?: unknown } | null = null;
  try {
    data = JSON.parse(text ?? 'null');
  } catch {
    // Damaged: start with an empty book.
  }
  const counts = FISH_KINDS.map(({ id }) => [id, data?.caught?.[id]] as const);
  return {
    caught: Object.fromEntries(counts.filter(([, count]) => isCount(count) && count > 0)),
    castAt: isCount(data?.castAt) ? data.castAt : null,
  };
}
