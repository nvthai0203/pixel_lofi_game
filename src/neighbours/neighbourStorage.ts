import { readItem, writeItem, type GetStorage } from '../storage';
import type { Acquaintance, Neighbours, NeighboursSave } from './Neighbours';
import { NEIGHBOURS } from './people';

export const NEIGHBOURS_KEY = 'pixel-lofi:neighbours';

/** Remembers in this browser what the neighbours have told, and when they saw the player last. */
export function bindNeighbourStorage(neighbours: Neighbours, storage: GetStorage): { reload(): void } {
  let saved = neighbours.save;
  /** Takes over what is saved, which another tab may have changed. */
  const reload = () => {
    saved = parse(readItem(storage, NEIGHBOURS_KEY));
    neighbours.restore(saved);
  };
  reload();
  neighbours.subscribe(({ save }) => {
    if (save === saved) return;
    saved = save;
    writeItem(storage, NEIGHBOURS_KEY, JSON.stringify(save));
  });
  return { reload };
}

const isCount = (n: unknown): n is number => Number.isSafeInteger(n) && (n as number) >= 0;
const isDay = (day: unknown): day is string =>
  typeof day === 'string' && /^\d{4}-\d\d-\d\d$/.test(day) && !Number.isNaN(Date.parse(day));

/** Whoever has a damaged memory meets the player for the first time again. */
function parse(text: string | null): NeighboursSave {
  let data: Record<string, Partial<Record<keyof Acquaintance, unknown>> | null> | null = null;
  try {
    data = JSON.parse(text ?? 'null');
  } catch {
    // Damaged: everybody is a stranger.
  }
  const entries = NEIGHBOURS.flatMap(({ id, stories }) => {
    const { told, storyDay, storyAt, visits, lastDay } = data?.[id] ?? {};
    if (!isCount(told) || !isCount(storyAt) || !isCount(visits) || !isDay(lastDay)) return [];
    if (told > 0 && !isDay(storyDay)) return [];
    const known: Acquaintance = {
      told: Math.min(told, stories.length),
      storyDay: isDay(storyDay) ? storyDay : '',
      storyAt,
      visits,
      lastDay,
    };
    return [[id, known] as const];
  });
  return Object.fromEntries(entries);
}
