import { beforeEach, describe, expect, it } from 'vitest';
import { lookAt, type Surroundings } from '../src/scenery/look';
import { Wallet } from '../src/shop/Wallet';
import {
  constellationAt,
  CONSTELLATIONS,
  constellationsOf,
  DISCOVERY_COINS,
  SCOPE_RADIUS,
  seasonsText,
  SKY_MAP,
  starsAreOut,
} from '../src/stars/constellations';
import { FIRST_WISH_COINS, Stargazing } from '../src/stars/Stargazing';
import { bindStarStorage, STARS_KEY } from '../src/stars/starStorage';

const SEASONS = ['spring', 'summer', 'autumn', 'winter'] as const;

describe('constellations', () => {
  it.each(CONSTELLATIONS.map((c) => [c.name, c] as const))('%s is joined up and can be centred', (_, { at, stars, lines }) => {
    const reached = new Set([lines[0]![0]]);
    // Nam Thập is a cross of two lines, which only meet in between.
    if (stars.length > 4) {
      for (let i = 0; i < lines.length; i++) {
        for (const [a, b] of lines) if (reached.has(a) || reached.has(b)) reached.add(a).add(b);
      }
      expect(reached.size).toBe(stars.length);
    }
    for (const index of lines.flat()) expect(stars[index]).toBeDefined();
    expect(at.x >= SCOPE_RADIUS && at.x <= SKY_MAP.w - SCOPE_RADIUS).toBe(true);
    expect(at.y >= SCOPE_RADIUS && at.y <= SKY_MAP.h - SCOPE_RADIUS).toBe(true);
  });

  it.each(SEASONS)('has some in %s that stay apart from each other', (season) => {
    const boxes = constellationsOf(season).map(({ at, stars }) => {
      const [xs, ys] = [stars.map(([x]) => at.x + x), stars.map(([, y]) => at.y + y)];
      return { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys) };
    });
    expect(boxes.length).toBeGreaterThanOrEqual(4);
    const gap = 12;
    boxes.forEach((a, i) =>
      boxes.slice(i + 1).forEach((b) => {
        const apart =
          a.right + gap < b.left || b.right + gap < a.left || a.bottom + gap < b.top || b.bottom + gap < a.top;
        expect(apart).toBe(true);
      }),
    );
  });

  it('are found only near the middle, and only in their season', () => {
    const orion = CONSTELLATIONS.find(({ id }) => id === 'orion')!;
    expect(constellationAt({ x: orion.at.x + 9, y: orion.at.y - 9 }, 'winter')).toBe(orion);
    expect(constellationAt({ x: orion.at.x + 30, y: orion.at.y }, 'winter')).toBeNull();
    expect(constellationAt(orion.at, 'summer')).toBeNull();
    expect(seasonsText(orion)).toBe('Mùa đông, mùa xuân');
  });
});

describe('starsAreOut', () => {
  const look = (hour: number, around: Partial<Surroundings> = {}) =>
    lookAt(hour, { season: 'winter', holiday: null, raining: false, snowing: false, ...around });
  it('needs a clear night', () => {
    expect([look(22), look(2), look(12), look(17.5)].map(starsAreOut)).toEqual([true, true, false, false]);
    expect([look(22, { raining: true }), look(22, { snowing: true })].map(starsAreOut)).toEqual([false, false]);
  });
});

describe('Stargazing', () => {
  let items: Map<string, string>;
  const storage = () => ({
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => void items.set(key, value),
  });
  const openPage = () => {
    const wallet = new Wallet();
    const stars = new Stargazing(wallet);
    return { wallet, stars, saved: bindStarStorage(stars, storage) };
  };
  beforeEach(() => {
    items = new Map();
  });

  it('pays once for every discovery, and for the first wish', () => {
    const { wallet, stars } = openPage();
    expect([stars.find('orion'), stars.find('orion'), stars.find('leo')]).toEqual([DISCOVERY_COINS, 0, DISCOVERY_COINS]);
    expect([stars.wish(), stars.wish()]).toEqual([FIRST_WISH_COINS, 0]);
    expect(wallet.balance).toBe(2 * DISCOVERY_COINS + FIRST_WISH_COINS);
    expect(stars.save).toEqual({ found: ['orion', 'leo'], wishes: 2 });
  });

  it('is remembered, also in another tab', () => {
    const [first, other] = [openPage(), openPage()];
    first.stars.find('crux');
    first.stars.wish();
    other.saved.reload();
    for (const { stars } of [other, openPage()]) expect(stars.save).toEqual({ found: ['crux'], wishes: 1 });
  });

  it.each(['{', '7', 'null', '{"found":"orion","wishes":-2}', '{"found":["sun",3,null],"wishes":1.5}'])(
    'leaves out damaged parts: %s',
    (text) => {
      items.set(STARS_KEY, text);
      expect(openPage().stars.save).toEqual({ found: [], wishes: 0 });
    },
  );
  it('keeps what is good, once', () => {
    items.set(STARS_KEY, '{"found":["leo","sun","leo"],"wishes":3}');
    expect(openPage().stars.save).toEqual({ found: ['leo'], wishes: 3 });
  });
});
