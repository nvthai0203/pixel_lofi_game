import { readItem, writeItem, type GetStorage } from '../storage';
import type { Cats, CatsSave } from './Cats';

export const CATS_KEY = 'pixel-lofi:cats';

/** Remembers in this browser when the cats were fed. */
export function bindCatStorage(cats: Cats, storage: GetStorage): { reload(): void } {
  let saved = cats.save;
  /** Takes over what is saved, which another tab may have changed. */
  const reload = () => {
    saved = parse(readItem(storage, CATS_KEY));
    cats.restore(saved);
  };
  reload();
  cats.subscribe(({ save }) => {
    if (save === saved) return;
    saved = save;
    writeItem(storage, CATS_KEY, JSON.stringify(save));
  });
  return { reload };
}

/** Parts that are damaged fall back to cats that were never fed. */
function parse(text: string | null): CatsSave {
  let data: { meals?: unknown; fed?: { home?: unknown; black?: unknown } | null } | null = null;
  try {
    data = JSON.parse(text ?? 'null');
  } catch {
    // Damaged: start anew.
  }
  const day = (value: unknown) => (typeof value === 'string' ? value : null);
  const meals = data?.meals;
  return {
    meals: Number.isSafeInteger(meals) && (meals as number) > 0 ? (meals as number) : 0,
    fed: { home: day(data?.fed?.home), black: day(data?.fed?.black) },
  };
}
