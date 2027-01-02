import { readItem, writeItem, type GetStorage } from '../storage';
import { MARKETS, POWERS, SEASONS, TIMES, WEATHERS, type Scenery, type SceneryChoice } from './Scenery';

export const SCENERY_KEY = 'pixel-lofi:scenery';

/** Remembers the chosen time of day, weather, season, market evenings and power cuts in this browser. */
export function bindSceneryStorage(scenery: Scenery, storage: GetStorage): { reload(): void } {
  let saved = '';
  /** Takes over what is saved, which another tab may have changed. */
  const reload = () => {
    const choice = parse(readItem(storage, SCENERY_KEY));
    saved = JSON.stringify(choice);
    scenery.choose(choice);
  };
  reload();
  scenery.subscribe((choice) => {
    const next = JSON.stringify(choice);
    if (next === saved) return;
    saved = next;
    writeItem(storage, SCENERY_KEY, next);
  });
  return { reload };
}

/** Anything unusable falls back to the clock. */
function parse(text: string | null): SceneryChoice {
  let data: Partial<Record<keyof SceneryChoice, unknown>> | null = null;
  try {
    data = JSON.parse(text ?? 'null');
  } catch {
    // Damaged: use the defaults.
  }
  const oneOf = <T extends string>(names: Record<T, unknown>, value: unknown) =>
    typeof value === 'string' && Object.hasOwn(names, value) ? (value as T) : null;
  return {
    time: oneOf(TIMES, data?.time) ?? 'auto',
    weather: WEATHERS.find((weather) => weather === data?.weather) ?? 'auto',
    season: oneOf(SEASONS, data?.season) ?? 'auto',
    market: MARKETS.find((market) => market === data?.market) ?? 'auto',
    power: POWERS.find((power) => power === data?.power) ?? 'auto',
  };
}
