import { beforeEach, describe, expect, it } from 'vitest';
import { FISH_PICTURES, shadowOf } from '../src/art/fish';
import { FISH_KINDS, pickFish, type FishId } from '../src/fishing/fish';
import { Fishing } from '../src/fishing/Fishing';
import { bindFishingStorage, FISHING_KEY } from '../src/fishing/fishingStorage';
import { lookAt, type Look, type Surroundings } from '../src/scenery/look';
import { Wallet } from '../src/shop/Wallet';

const look = (hour: number, around: Partial<Surroundings> = {}): Look =>
  lookAt(hour, { season: 'summer', holiday: null, raining: false, snowing: false, ...around });
const noon = look(12);

let items: Map<string, string>;
const storage = () => ({
  getItem: (key: string) => items.get(key) ?? null,
  setItem: (key: string, value: string) => void items.set(key, value),
});
beforeEach(() => {
  items = new Map();
});

const openPage = (random = () => 0) => {
  const wallet = new Wallet();
  const fishing = new Fishing(wallet, random);
  const saved = bindFishingStorage(fishing, storage);
  return { wallet, fishing, saved };
};

describe('pickFish', () => {
  const biting = (at: Look) => {
    const found = new Set<FishId>();
    for (let i = 0; i < 1000; i++) found.add(pickFish(at, () => true, () => i / 1000).id);
    return found;
  };

  it('depends on the time of day, the weather and the season', () => {
    expect([...biting(noon)].sort()).toEqual(['boot', 'carp', 'koi', 'perch', 'prawn']);
    expect([...biting(look(23, { raining: true, season: 'autumn' }))].sort()).toEqual(
      ['boot', 'carp', 'catfish', 'mudCarp', 'perch', 'snakehead'],
    );
    expect(biting(look(23)).has('moonfish')).toBe(true);
    expect(biting(look(17.5)).has('featherback')).toBe(true);
    expect(biting(look(12, { season: 'winter', snowing: true })).has('koi')).toBe(false);
  });

  it('can catch every kind at some point', () => {
    const all = new Set<FishId>();
    for (const season of ['spring', 'summer', 'autumn', 'winter'] as const) {
      for (const hour of [6, 12, 23]) {
        for (const raining of [false, true]) biting(look(hour, { season, raining })).forEach((id) => all.add(id));
      }
    }
    biting(look(12, { season: 'spring', holiday: 'tet' })).forEach((id) => all.add(id));
    expect(all.size).toBe(FISH_KINDS.length);
  });

  it('still catches something at the very end of the scale', () => {
    expect(pickFish(noon, () => true, () => 1)).toBeDefined();
  });
});

describe('Fishing', () => {
  it('has a fish on the line once a session is finished', () => {
    const { fishing } = openPage();
    fishing.setCompleted(3);
    expect(fishing.hasBite).toBe(false);
    fishing.cast();
    expect([fishing.isCast, fishing.hasBite]).toEqual([true, false]);
    fishing.setCompleted(4);
    expect(fishing.hasBite).toBe(true);
  });

  it('gives one fish and its coins per cast, and casts again', () => {
    const { fishing, wallet } = openPage();
    fishing.cast();
    expect(fishing.pull(noon)).toBeNull();
    fishing.setCompleted(2);
    expect(fishing.pull(noon)).toMatchObject({ fish: { id: 'perch' }, isNew: true });
    expect([wallet.balance, fishing.count('perch'), fishing.hasBite, fishing.isCast]).toEqual([2, 1, false, true]);
    expect(fishing.pull(noon)).toBeNull();
    fishing.setCompleted(3);
    expect(fishing.pull(noon)?.isNew).toBe(false);
    expect(fishing.count('perch')).toBe(2);
  });

  it('does not lose a fish by casting again', () => {
    const { fishing } = openPage();
    fishing.cast();
    fishing.setCompleted(1);
    fishing.cast();
    expect(fishing.hasBite).toBe(true);
  });

  it('can start over when the sessions were cleared', () => {
    const { fishing } = openPage();
    fishing.restore({ caught: {}, castAt: 9 });
    fishing.setCompleted(0);
    fishing.cast();
    fishing.setCompleted(1);
    expect(fishing.hasBite).toBe(true);
  });

  it('keeps the coins of a treat when a fish is sold', () => {
    const { fishing, wallet } = openPage();
    wallet.restore({ ...wallet.save, bonus: 10 });
    wallet.buyTreat('coffee');
    fishing.cast();
    wallet.setSessions({ completed: 1, history: {} });
    fishing.setCompleted(1);
    fishing.pull(noon);
    expect(wallet.balance).toBe(10 - 5 + 25 + 10 + 2);
  });
});

describe('fishing storage', () => {
  it('remembers the catch and the line', () => {
    const first = openPage().fishing;
    first.cast();
    first.setCompleted(1);
    first.pull(noon);
    const second = openPage().fishing;
    second.setCompleted(2);
    expect([second.count('perch'), second.hasBite]).toEqual([1, true]);
  });

  it('takes over what another tab caught', () => {
    const [here, there] = [openPage(), openPage()];
    there.fishing.cast();
    there.fishing.setCompleted(1);
    there.fishing.pull(noon);
    here.saved.reload();
    expect(here.fishing.count('perch')).toBe(1);
  });

  it.each(['{', '7', 'null', '{"caught":null}', '{"caught":{"perch":-1,"whale":3,"carp":"2"},"castAt":"x"}'])(
    'leaves out damaged parts: %s',
    (text) => {
      items.set(FISHING_KEY, text);
      expect(openPage().fishing.save).toEqual({ caught: {}, castAt: null });
    },
  );
});

describe('pictures', () => {
  it.each(Object.entries(FISH_PICTURES))('%s is a rectangle of known colours', (_, { map, colors }) => {
    expect(new Set(map.map((row) => row.length))).toEqual(new Set([16]));
    expect([...map.join('')].filter((c) => c !== '.' && !(c in colors))).toEqual([]);
  });

  it('hides everything but the outline of an unknown kind', () => {
    expect(new Set(Object.values(shadowOf(FISH_PICTURES.koi).colors)).size).toBe(1);
  });
});
