import { beforeEach, describe, expect, it } from 'vitest';
import { GIFT_PICTURES } from '../src/art/gifts';
import { CatGifts } from '../src/pets/CatGifts';
import { GIFTS, pickGift, type GiftId } from '../src/pets/giftKinds';
import { bindGiftStorage, GIFTS_KEY } from '../src/pets/giftStorage';
import { lookAt, type Surroundings } from '../src/scenery/look';

const look = (around: Partial<Surroundings> = {}) =>
  lookAt(12, { season: 'summer', holiday: null, raining: false, snowing: false, ...around });
const at = (minutes: number) => new Date(Date.UTC(2027, 5, 1) + minutes * 60_000);

let items: Map<string, string>;
let coins: number;
let chance: number;
const open = () => {
  const gifts = new CatGifts({ earn: (n) => void (coins += n) }, () => chance);
  const storage = () => ({
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => void items.set(key, value),
  });
  return { gifts, ...bindGiftStorage(gifts, storage) };
};
beforeEach(() => {
  items = new Map();
  coins = 0;
  chance = 0;
});

describe('CatGifts', () => {
  it('brings the first one a few minutes after a meal', () => {
    const { gifts } = open();
    expect(gifts.deliver(at(0), look())).toBe(false);
    chance = 0.99;
    gifts.thank('home', at(0));
    expect(gifts.deliver(at(2), look())).toBe(false);
    expect(gifts.deliver(at(3), look())).toBe(true);
    expect(gifts.deliver(at(4), look())).toBe(false);
    expect(gifts.waiting?.by).toBe('home');
    const taken = gifts.pickUp()!;
    expect(taken.isNew).toBe(true);
    expect(coins).toBe(taken.gift.coins);
    expect(gifts.count(taken.gift.id)).toBe(1);
    expect(gifts.pickUp()).toBeNull();
  });

  it('then takes longer, and does not come after every meal', () => {
    const { gifts } = open();
    gifts.thank('home', at(0));
    gifts.deliver(at(3), look());
    gifts.pickUp();
    chance = 0.9;
    gifts.thank('home', at(10));
    expect(gifts.save.search).toBeNull();
    chance = 0.5;
    gifts.thank('home', at(10));
    expect(gifts.deliver(at(10 + 54), look())).toBe(false);
    expect(gifts.deliver(at(10 + 55), look())).toBe(true);
  });

  it('brings one at a time', () => {
    const { gifts } = open();
    gifts.thank('home', at(0));
    gifts.thank('black', at(1));
    expect(gifts.save.search?.by).toBe('home');
    gifts.deliver(at(3), look());
    gifts.thank('black', at(4));
    expect(gifts.save.search).toBeNull();
  });
});

describe('pickGift', () => {
  const all = (by: 'home' | 'black', around: Partial<Surroundings>) =>
    new Set(Array.from({ length: 1000 }, (_, i) => pickGift(by, look(around), () => false, () => i / 1000).id));

  it('can fill the whole collection', () => {
    const found = new Set<GiftId>([
      ...all('home', { season: 'spring', holiday: 'tet' }),
      ...all('black', { season: 'summer' }),
      ...all('home', { season: 'autumn' }),
      ...all('black', { season: 'winter', holiday: 'christmas' }),
    ]);
    expect(found.size).toBe(GIFTS.length);
  });

  it('depends on the cat and the season', () => {
    expect(all('home', {})).not.toContain('feather');
    expect(all('black', {})).not.toContain('button');
    expect(all('black', {})).toContain('cicada');
    expect(all('black', {})).not.toContain('pinecone');
  });
});

describe('bindGiftStorage', () => {
  it('remembers the search, the gift at the door and the collection', () => {
    open().gifts.thank('black', at(0));
    const second = open().gifts;
    expect(second.deliver(at(3), look())).toBe(true);
    const third = open().gifts;
    expect(third.waiting).toEqual(second.waiting);
    const { gift } = third.pickUp()!;
    expect(open().gifts.count(gift.id)).toBe(1);
    expect(open().gifts.waiting).toBeNull();
  });

  it.each(['{', 'null', '7', '[]', '{"found":{"button":-1,"x":2},"search":{"by":"dog","until":5},"waiting":{"by":"home","id":"x"}}'])(
    'starts empty when the saved text is %s',
    (text) => {
      items.set(GIFTS_KEY, text);
      expect(open().gifts.save).toEqual({ found: {}, search: null, waiting: null });
    },
  );
});

describe('pictures', () => {
  it.each(Object.entries(GIFT_PICTURES))('%s is a clean picture', (_, { map, colors }) => {
    expect(map.length).toBeLessThanOrEqual(12);
    expect(map[0]!.length).toBeLessThanOrEqual(16);
    for (const row of map) {
      expect(row).toHaveLength(map[0]!.length);
      for (const char of row.replaceAll('.', '')) expect(colors).toHaveProperty(char);
    }
  });
});
