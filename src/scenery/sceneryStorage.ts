import { readItem, writeItem, type GetStorage } from '../storage';
import { TIMES, WEATHERS, type Scenery, type SceneryChoice, type TimeChoice } from './Scenery';

export const SCENERY_KEY = 'pixel-lofi:scenery';

/** Remembers the chosen time of day and weather in this browser. */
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
  const time = data?.time;
  return {
    time: typeof time === 'string' && Object.hasOwn(TIMES, time) ? (time as TimeChoice) : 'auto',
    weather: WEATHERS.find((weather) => weather === data?.weather) ?? 'auto',
  };
}
