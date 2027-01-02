import { readItem, writeItem, type GetStorage } from '../storage';
import type { CatGifts, GiftsSave } from './CatGifts';
import type { CatId } from './Cats';
import { GIFTS } from './giftKinds';

export const GIFTS_KEY = 'pixel-lofi:gifts';

/** Remembers in this browser what the cats have brought. */
export function bindGiftStorage(gifts: CatGifts, storage: GetStorage): { reload(): void } {
  let saved = gifts.save;
  /** Takes over what is saved, which another tab may have changed. */
  const reload = () => {
    saved = parse(readItem(storage, GIFTS_KEY));
    gifts.restore(saved);
  };
  reload();
  gifts.subscribe(({ save }) => {
    if (save === saved) return;
    saved = save;
    writeItem(storage, GIFTS_KEY, JSON.stringify(save));
  });
  return { reload };
}

type Loose = Record<string, unknown> | null | undefined;
const isCount = (n: unknown): n is number => Number.isSafeInteger(n) && (n as number) > 0;
const isCat = (by: unknown): by is CatId => by === 'home' || by === 'black';

/** Parts that are damaged are left out. */
function parse(text: string | null): GiftsSave {
  let data: { found?: Loose; search?: Loose; waiting?: Loose } | null = null;
  try {
    data = JSON.parse(text ?? 'null');
  } catch {
    // Damaged: start with an empty collection.
  }
  const counts = GIFTS.map(({ id }) => [id, data?.found?.[id]] as const);
  const { search, waiting } = data ?? {};
  const kind = GIFTS.find(({ id }) => id === waiting?.id);
  return {
    found: Object.fromEntries(counts.filter(([, count]) => isCount(count))),
    search: isCat(search?.by) && isCount(search.until) ? { by: search.by, until: search.until } : null,
    waiting: isCat(waiting?.by) && kind ? { by: waiting.by, id: kind.id } : null,
  };
}
