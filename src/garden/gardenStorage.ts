import { readItem, writeItem, type GetStorage } from '../storage';
import type { Garden, GardenSave } from './Garden';
import { PLANT_KINDS } from './plants';

export const GARDEN_KEY = 'pixel-lofi:garden';

/** Remembers in this browser what grows in the pot, and what was harvested. */
export function bindGardenStorage(garden: Garden, storage: GetStorage): { reload(): void } {
  let saved = garden.save;
  /** Takes over what is saved, which another tab may have changed. */
  const reload = () => {
    saved = parse(readItem(storage, GARDEN_KEY));
    garden.restore(saved);
  };
  reload();
  garden.subscribe(({ save }) => {
    if (save === saved) return;
    saved = save;
    writeItem(storage, GARDEN_KEY, JSON.stringify(save));
  });
  return { reload };
}

const isCount = (n: unknown): n is number => Number.isSafeInteger(n) && (n as number) >= 0;

/** Parts that are damaged are left out. */
function parse(text: string | null): GardenSave {
  let data: { sown?: { kind?: unknown; at?: unknown } | null; grown?: Record<string, unknown> | null } | null = null;
  try {
    data = JSON.parse(text ?? 'null');
  } catch {
    // Damaged: start with an empty pot.
  }
  const counts = PLANT_KINDS.map(({ id }) => [id, data?.grown?.[id]] as const);
  const kind = PLANT_KINDS.find(({ id }) => id === data?.sown?.kind)?.id;
  const at = data?.sown?.at;
  return {
    sown: kind && isCount(at) ? { kind, at } : null,
    grown: Object.fromEntries(counts.filter(([, count]) => isCount(count) && count > 0)),
  };
}
