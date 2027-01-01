import { describe, expect, it } from 'vitest';
import { lookAt, mix, rainsAt, type Look } from '../src/scenery/look';
import { Scenery } from '../src/scenery/Scenery';
import { bindSceneryStorage, SCENERY_KEY } from '../src/scenery/sceneryStorage';

const at = (hour: number, minute = 0, day = 15) => new Date(2027, 0, day, hour, minute);
const colors = (look: Look) => [...look.sky, look.far, look.near, look.clouds, look.sunColor];
const findHour = (rains: boolean) => {
  for (let day = 1; day < 20; day++) if (rainsAt(at(12, 0, day)) === rains) return at(12, 0, day);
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
    for (const hour of [0, 3, 21, 23.9]) expect(lookAt(hour, false)).toMatchObject({ light: 0, lamps: 1, sunshine: 0 });
    for (const hour of [9, 12, 15]) expect(lookAt(hour, false)).toMatchObject({ light: 1, lamps: 0, sunshine: 1 });
  });

  it('never jumps, not even at midnight', () => {
    const step = 1 / 12;
    for (let i = 0; i < 288; i++) {
      const a = lookAt(i * step, false);
      const b = lookAt(((i + 1) % 288) * step, false);
      expect(Math.abs(a.light - b.light), `hour ${i * step}`).toBeLessThan(0.12);
      expect(Math.abs(a.lamps - b.lamps), `hour ${i * step}`).toBeLessThan(0.12);
      a.outdoor.forEach((value, c) => {
        expect(Math.abs(value * a.light - b.outdoor[c]! * b.light), `hour ${i * step}`).toBeLessThan(0.12);
      });
    }
  });

  it('gives colours that can be painted, in any weather', () => {
    for (let hour = 0; hour < 24; hour += 0.25) {
      for (const raining of [true, false]) {
        for (const color of colors(lookAt(hour, raining))) expect(color).toMatch(/^#[0-9a-f]{6}$/);
      }
    }
  });

  it('hides the sun and turns on lamps when it rains', () => {
    const look = lookAt(12, true);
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

describe('bindSceneryStorage', () => {
  it('remembers the choice', () => {
    const storage = memory();
    const first = new Scenery(() => false);
    bindSceneryStorage(first, () => storage);
    first.choose({ time: 'dusk', weather: 'clear' });
    const second = new Scenery(() => false);
    bindSceneryStorage(second, () => storage);
    expect(second.choice).toEqual({ time: 'dusk', weather: 'clear' });
  });

  it('takes over what another tab saved', () => {
    const storage = memory();
    const scenery = new Scenery(() => false);
    const { reload } = bindSceneryStorage(scenery, () => storage);
    storage.setItem(SCENERY_KEY, '{"time":"dawn","weather":"rain"}');
    reload();
    expect(scenery.choice).toEqual({ time: 'dawn', weather: 'rain' });
  });

  it.each(['', 'nonsense', 'null', '[]', '7', '{"time":"toString","weather":"snow"}', '{"time":3}'])(
    'follows the clock when the saved text is %j',
    (saved) => {
      const scenery = new Scenery(() => false);
      bindSceneryStorage(scenery, () => memory(saved));
      expect(scenery.choice).toEqual({ time: 'auto', weather: 'auto' });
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
