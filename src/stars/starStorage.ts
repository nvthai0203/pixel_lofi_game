import { readItem, writeItem, type GetStorage } from '../storage';
import { CONSTELLATIONS } from './constellations';
import type { Stargazing, StarsSave } from './Stargazing';

export const STARS_KEY = 'pixel-lofi:stars';

/** Remembers in this browser what was seen in the sky. */
export function bindStarStorage(stars: Stargazing, storage: GetStorage): { reload(): void } {
  let saved = stars.save;
  /** Takes over what is saved, which another tab may have changed. */
  const reload = () => {
    saved = parse(readItem(storage, STARS_KEY));
    stars.restore(saved);
  };
  reload();
  stars.subscribe(({ save }) => {
    if (save === saved) return;
    saved = save;
    writeItem(storage, STARS_KEY, JSON.stringify(save));
  });
  return { reload };
}

/** Parts that are damaged are left out. */
function parse(text: string | null): StarsSave {
  let data: { found?: unknown; wishes?: unknown } | null = null;
  try {
    data = JSON.parse(text ?? 'null');
  } catch {
    // Damaged: start with an empty book.
  }
  const found: readonly unknown[] = Array.isArray(data?.found) ? data.found : [];
  const wishes = data?.wishes;
  return {
    found: [...new Set(found)].flatMap((id) => CONSTELLATIONS.find((c) => c.id === id)?.id ?? []),
    wishes: Number.isSafeInteger(wishes) && (wishes as number) > 0 ? (wishes as number) : 0,
  };
}
