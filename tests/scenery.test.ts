import { describe, expect, it } from 'vitest';
import { timeOfYear } from '../src/scenery/calendar';
import { isNight, lookAt, mains, mix, powerFailsAt, rainsAt, type Look, type Surroundings } from '../src/scenery/look';
import { Scenery } from '../src/scenery/Scenery';
import { bindSceneryStorage, SCENERY_KEY } from '../src/scenery/sceneryStorage';

/** In June, when it can rain but not snow. */
const at = (hour: number, minute = 0, day = 15, month = 5) => new Date(2027, month, day, hour, minute);
const CLEAR: Surroundings = { season: 'summer', holiday: null, raining: false, snowing: false };
const colors = (look: Look) => [...look.sky, look.far, look.near, look.clouds, look.sunColor];
const findHour = (rains: boolean, month = 5) => {
  for (let day = 8; day < 28; day++) if (rainsAt(at(12, 0, day, month)) === rains) return at(12, 0, day, month);
  throw new Error('No such weather');
};

/** Storage of a browser, with what was saved before. */
function memory(saved?: string) {
  const items = new Map(saved === undefined ? [] : [[SCENERY_KEY, saved]]);
  return {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => void items.set(key, value),
  } as Storage;
}

describe('lookAt', () => {
  it('is dark at night and bright by day, with the lamps the other way round', () => {
    for (const hour of [0, 3, 21, 23.9]) expect(lookAt(hour, CLEAR)).toMatchObject({ light: 0, lamps: 1, sunshine: 0 });
    for (const hour of [9, 12, 15]) expect(lookAt(hour, CLEAR)).toMatchObject({ light: 1, lamps: 0, sunshine: 1 });
  });

  it('never jumps, not even at midnight', () => {
    const step = 1 / 12;
    for (let i = 0; i < 288; i++) {
      const a = lookAt(i * step, CLEAR);
      const b = lookAt(((i + 1) % 288) * step, CLEAR);
      expect(Math.abs(a.light - b.light), `hour ${i * step}`).toBeLessThan(0.12);
      expect(Math.abs(a.lamps - b.lamps), `hour ${i * step}`).toBeLessThan(0.12);
      a.outdoor.forEach((value, c) => {
        expect(Math.abs(value * a.light - b.outdoor[c]! * b.light), `hour ${i * step}`).toBeLessThan(0.12);
      });
    }
  });

  it('gives colours that can be painted, in any weather', () => {
    for (let hour = 0; hour < 24; hour += 0.25) {
      for (const weather of [{}, { raining: true }, { snowing: true }]) {
        for (const color of colors(lookAt(hour, { ...CLEAR, ...weather }))) expect(color).toMatch(/^#[0-9a-f]{6}$/);
      }
    }
  });

  it('hides the sun and turns on lamps when it rains', () => {
    const look = lookAt(12, { ...CLEAR, raining: true });
    expect(look.sunshine).toBe(0);
    expect(look.lamps).toBeGreaterThan(0);
  });
});

it('mixes colours', () => {
  expect(mix('#000000', '#ff8040', 0)).toBe('#000000');
  expect(mix('#000000', '#ff8040', 0.5)).toBe('#804020');
  expect(mix('#000000', '#ff8040', 1)).toBe('#ff8040');
});

describe('rainsAt', () => {
  it('keeps the weather for three hours', () => {
    for (let day = 1; day <= 28; day++) {
      for (let hour = 0; hour < 24; hour += 3) {
        const rain = rainsAt(at(hour, 0, day));
        expect(rainsAt(at(hour + 1, 30, day))).toBe(rain);
        expect(rainsAt(at(hour + 2, 59, day))).toBe(rain);
      }
    }
  });

  it('rains a little less than half of the time, without a daily pattern', () => {
    const blocks = Array.from({ length: 8 * 365 }, (_, i) => rainsAt(new Date(2027, 0, 1, i * 3)));
    const share = (list: boolean[]) => list.filter(Boolean).length / list.length;
    expect(share(blocks)).toBeGreaterThan(0.4);
    expect(share(blocks)).toBeLessThan(0.5);
    for (let time = 0; time < 8; time++) {
      const sameTime = blocks.filter((_, i) => i % 8 === time);
      expect(share(sameTime), `block ${time}`).toBeGreaterThan(0.33);
      expect(share(sameTime), `block ${time}`).toBeLessThan(0.57);
    }
  });
});

describe('Scenery', () => {
  it('follows the clock in small steps, and keeps the same look in between', () => {
    let now = at(17, 0);
    const scenery = new Scenery(() => false, () => now);
    const { look } = scenery;
    now = at(17, 4);
    expect(scenery.look).toBe(look);
    now = at(17, 5);
    expect(scenery.look).not.toBe(look);
    expect(scenery.look.hour).toBeCloseTo(17 + 5 / 60);
  });

  it('shows the chosen time of day and weather instead', () => {
    const scenery = new Scenery(() => false, () => at(12));
    scenery.choose({ time: 'night', weather: 'rain' });
    expect(scenery.look).toMatchObject({ light: 0, raining: true });
    scenery.choose({ weather: 'clear' });
    expect(scenery.look).toMatchObject({ light: 0, raining: false });
    scenery.choose({ time: 'auto' });
    expect(scenery.look.light).toBe(1);
  });

  it('rains when the weather says so or the rain can be heard, but never when it should be dry', () => {
    let heard = false;
    const dry = new Scenery(() => heard, () => findHour(false));
    expect(dry.look.raining).toBe(false);
    heard = true;
    expect(dry.look.raining).toBe(true);
    dry.choose({ weather: 'clear' });
    expect(dry.look.raining).toBe(false);
    expect(new Scenery(() => false, () => findHour(true)).look.raining).toBe(true);
  });
});

describe('seasons', () => {
  const winter = (rains: boolean) => findHour(rains, 0);

  it('follow the calendar', () => {
    const seasons = Array.from({ length: 12 }, (_, month) => timeOfYear(new Date(2026, month, 15)).season);
    expect(seasons).toEqual([
      'winter', 'spring', 'spring', 'spring', 'summer', 'summer',
      'summer', 'autumn', 'autumn', 'autumn', 'winter', 'winter',
    ]);
  });

  it.each([
    [new Date(2027, 11, 9), null],
    [new Date(2027, 11, 10), 'christmas'],
    [new Date(2028, 0, 5, 23), 'christmas'],
    [new Date(2028, 0, 6), null],
    // Tết is on 26 January 2028.
    [new Date(2028, 0, 15, 23), null],
    [new Date(2028, 0, 16), 'tet'],
    [new Date(2028, 1, 1, 23), 'tet'],
    [new Date(2028, 1, 2), null],
    [new Date(2050, 1, 1), null],
  ])('celebrate at %s: %s', (date, holiday) => {
    expect(timeOfYear(date).holiday).toBe(holiday);
    if (holiday === 'tet') expect(timeOfYear(date).season).toBe('spring');
  });

  it('bring snow instead of rain in winter, unless rain can be heard', () => {
    let heard = false;
    const scenery = new Scenery(() => heard, () => winter(true));
    expect(scenery.look).toMatchObject({ season: 'winter', raining: false, snowing: true });
    heard = true;
    expect(scenery.look).toMatchObject({ raining: true, snowing: false });
    expect(new Scenery(() => false, () => winter(false)).look).toMatchObject({ raining: false, snowing: false });
  });

  it('can be chosen', () => {
    const scenery = new Scenery(() => false, () => findHour(false));
    scenery.choose({ season: 'autumn' });
    expect(scenery.look).toMatchObject({ season: 'autumn', holiday: null });
    scenery.choose({ season: 'tet' });
    expect(scenery.look).toMatchObject({ season: 'spring', holiday: 'tet' });
    scenery.choose({ season: 'summer', weather: 'snow' });
    expect(scenery.look).toMatchObject({ season: 'winter', snowing: true, raining: false });
  });
});

describe('bindSceneryStorage', () => {
  it('remembers the choice', () => {
    const storage = memory();
    const first = new Scenery(() => false);
    bindSceneryStorage(first, () => storage);
    first.choose({ time: 'dusk', weather: 'clear', season: 'tet', market: 'always', power: 'never' });
    const second = new Scenery(() => false);
    bindSceneryStorage(second, () => storage);
    expect(second.choice).toEqual({ time: 'dusk', weather: 'clear', season: 'tet', market: 'always', power: 'never' });
  });

  it('takes over what another tab saved', () => {
    const storage = memory();
    const scenery = new Scenery(() => false);
    const { reload } = bindSceneryStorage(scenery, () => storage);
    storage.setItem(SCENERY_KEY, '{"time":"dawn","weather":"rain"}');
    reload();
    expect(scenery.choice).toEqual({ time: 'dawn', weather: 'rain', season: 'auto', market: 'auto', power: 'auto' });
  });

  it.each(['', 'nonsense', 'null', '[]', '7', '{"time":"toString","weather":"hail","season":"toString"}', '{"time":3}'])(
    'follows the clock when the saved text is %j',
    (saved) => {
      const scenery = new Scenery(() => false);
      bindSceneryStorage(scenery, () => memory(saved));
      expect(scenery.choice).toEqual({ time: 'auto', weather: 'auto', season: 'auto', market: 'auto', power: 'auto' });
    },
  );

  it('works without storage', () => {
    const scenery = new Scenery(() => false);
    bindSceneryStorage(scenery, () => {
      throw new Error('blocked');
    });
    scenery.choose({ time: 'day' });
    expect(scenery.choice.time).toBe('day');
  });
});

describe('power cuts', () => {
  const minutes = Array.from({ length: 365 * 24 * 60 }, (_, i) => new Date(2027, 0, 1, 0, i));
  const failing = minutes.filter(powerFailsAt);
  const wetNight = failing.find((date) => isNight(date.getHours()) && rainsAt(date) && timeOfYear(date).season === 'summer')!;

  it('last a few minutes and stay rare', () => {
    const starts = failing.filter((date) => !powerFailsAt(new Date(+date - 60_000)));
    expect(failing.length / starts.length).toBe(6);
    // Of 8 * 365 blocks of three hours. Most of them are dry or by day, when nothing happens.
    expect(starts.length).toBeGreaterThan(600);
    expect(starts.length).toBeLessThan(860);
    const seen = starts.filter((date) => isNight(date.getHours()) && rainsAt(date));
    expect(seen.length / 365).toBeGreaterThan(0.25);
    expect(seen.length / 365).toBeLessThan(0.6);
  });

  it('need a wet night', () => {
    const scenery = new Scenery(() => false, () => wetNight);
    expect(scenery.look).toMatchObject({ raining: true, blackout: true });
    scenery.choose({ weather: 'clear' });
    expect(scenery.look.blackout).toBe(false);
    scenery.choose({ weather: 'rain', time: 'day' });
    expect(scenery.look.blackout).toBe(false);
    scenery.choose({ time: 'night', power: 'never' });
    expect(scenery.look.blackout).toBe(false);
  });

  it('end by themselves, and can be had at any time', () => {
    let now = wetNight;
    const scenery = new Scenery(() => false, () => now);
    const { look } = scenery;
    expect(scenery.look).toBe(look);
    now = new Date(+now + 6 * 60_000);
    expect(scenery.look.blackout).toBe(false);
    scenery.choose({ power: 'out', weather: 'clear' });
    expect(scenery.look).toMatchObject({ blackout: true, lamps: 1 });
    expect(mains(scenery.look)).toBe(0);
  });
});
