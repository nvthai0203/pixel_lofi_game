import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Decor } from '../src/decor/Decor';
import { bindDecorStorage, DECOR_KEY } from '../src/decor/decorStorage';
import { REWARDS, SHOP_ITEMS } from '../src/world/decorations';

let items: Map<string, string>;
const storage = () => ({
  getItem: (key: string) => items.get(key) ?? null,
  setItem: (key: string, value: string) => void items.set(key, value),
});

const openPage = (completed: number) => {
  const decor = new Decor();
  const saved = bindDecorStorage(decor, storage);
  decor.setCompleted(completed);
  return { decor, saved };
};
const ids = (decor: Decor, flag: 'unlocked' | 'visible' | 'isNew') =>
  decor.items.filter((item) => item[flag]).map((item) => item.decoration.id);

beforeEach(() => {
  items = new Map();
});

describe('decorations', () => {
  it('are listed in the order they unlock, one at a time', () => {
    const steps = REWARDS.map((d) => d.unlockAt);
    expect(steps).toEqual([...new Set(steps)].sort((a, b) => a - b));
  });

  it('are sold from cheap to expensive', () => {
    const prices = SHOP_ITEMS.map((d) => d.price);
    expect(prices).toEqual([...prices].sort((a, b) => a - b));
  });
});

describe('Decor', () => {
  it('unlocks by finished sessions', () => {
    const { decor } = openPage(0);
    expect(ids(decor, 'unlocked')).toEqual([]);
    decor.setCompleted(1);
    expect(ids(decor, 'visible')).toEqual(['cactus']);
    decor.setCompleted(20);
    expect(ids(decor, 'visible')).toHaveLength(REWARDS.length);
  });

  it('shows what was bought, without calling it new', () => {
    const { decor } = openPage(0);
    decor.setOwned(['clock']);
    expect(ids(decor, 'visible')).toEqual(['clock']);
    expect(ids(decor, 'isNew')).toEqual([]);
  });

  it('stays quiet when the count did not change', () => {
    const { decor } = openPage(2);
    const listener = vi.fn();
    decor.subscribe(listener);
    decor.setCompleted(2);
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('marks unlocked items as new until the list was looked at', () => {
    const { decor } = openPage(1);
    expect(ids(decor, 'isNew')).toEqual(['cactus']);
    decor.markSeen();
    expect(ids(decor, 'isNew')).toEqual([]);
    decor.setCompleted(2);
    expect(ids(decor, 'isNew')).toEqual(['painting']);
  });
});

describe('bindDecorStorage', () => {
  it('remembers what was put away and seen', () => {
    const { decor } = openPage(2);
    decor.setVisible('cactus', false);
    decor.markSeen();
    const reopened = openPage(2).decor;
    expect(ids(reopened, 'visible')).toEqual(['painting']);
    expect(ids(reopened, 'isNew')).toEqual([]);
    reopened.setVisible('cactus', true);
    expect(ids(openPage(2).decor, 'visible')).toEqual(['cactus', 'painting']);
  });

  it('picks up a change made in another tab', () => {
    const first = openPage(2);
    const second = openPage(2);
    first.decor.setVisible('painting', false);
    second.saved.reload();
    expect(ids(second.decor, 'visible')).toEqual(['cactus']);
  });

  it.each(['{', 'null', '[]', '5', '{"hidden":"cactus","seen":"x"}', '{"hidden":[1,"sofa"]}'])(
    'shows everything when the saved text is %s',
    (text) => {
      items.set(DECOR_KEY, text);
      const { decor } = openPage(2);
      expect(ids(decor, 'visible')).toEqual(['cactus', 'painting']);
      expect(ids(decor, 'isNew')).toEqual(['cactus', 'painting']);
    },
  );
});
