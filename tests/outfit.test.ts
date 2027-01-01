import { beforeEach, describe, expect, it } from 'vitest';
import { Outfit } from '../src/outfit/Outfit';
import { bindOutfitStorage, OUTFIT_KEY } from '../src/outfit/outfitStorage';
import { PARTS, SOLD_STYLES, STYLES, styleKey } from '../src/outfit/styles';
import { Wallet } from '../src/shop/Wallet';
import { bindWalletStorage } from '../src/shop/walletStorage';

let items: Map<string, string>;
const storage = () => ({
  getItem: (key: string) => items.get(key) ?? null,
  setItem: (key: string, value: string) => void items.set(key, value),
});
beforeEach(() => {
  items = new Map();
});

const openPage = (sessions: number) => {
  const wallet = new Wallet();
  const walletStorage = bindWalletStorage(wallet, storage);
  wallet.setSessions({ completed: sessions, history: {} });
  const outfit = new Outfit(wallet);
  const saved = bindOutfitStorage(outfit, storage);
  return { wallet, walletStorage, outfit, saved };
};
const style = (part: (typeof PARTS)[number], id: string) => STYLES[part].find((s) => s.id === id)!;

describe('styles', () => {
  it.each(PARTS)('%s starts with something free and has every id once', (part) => {
    expect(STYLES[part][0]!.price).toBe(0);
    expect(new Set(STYLES[part].map((s) => s.id)).size).toBe(STYLES[part].length);
  });

  it('sells only what has a price', () => {
    expect(SOLD_STYLES.has(styleKey('hair', style('hair', 'black')))).toBe(false);
    expect(SOLD_STYLES.get('hair:pink')).toBe(style('hair', 'pink'));
  });
});

describe('Outfit', () => {
  it('wears free styles at once, and others only after buying them', () => {
    const { wallet, outfit } = openPage(3);
    outfit.wear('hair', style('hair', 'black'));
    expect(outfit.worn.hair.id).toBe('black');
    outfit.wear('hair', style('hair', 'pink'));
    expect(outfit.worn.hair.id).toBe('black');

    expect(outfit.buy('hair', style('hair', 'pink'))).toBe(true);
    expect(outfit.worn.hair.id).toBe('pink');
    expect(wallet.balance).toBe(25);
    expect(outfit.buy('hair', style('hair', 'pink'))).toBe(false);
    expect(outfit.buy('headphones', style('headphones', 'catPink'))).toBe(false);
    expect(wallet.balance).toBe(25);
  });

  it('only reports real changes', () => {
    const { wallet, outfit } = openPage(3);
    let calls = 0;
    outfit.subscribe(() => calls++);
    wallet.buyFood();
    outfit.wear('hair', style('hair', 'brown'));
    expect(calls).toBe(1);
    outfit.wear('hair', style('hair', 'black'));
    expect(calls).toBe(2);
  });
});

describe('bindOutfitStorage', () => {
  it('remembers what was bought and worn', () => {
    openPage(3).outfit.buy('shirt', style('shirt', 'sky'));
    const { outfit, wallet } = openPage(3);
    expect(outfit.worn.shirt.id).toBe('sky');
    expect(wallet.balance).toBe(45);
  });

  it('remembers going back to the first style', () => {
    const { outfit } = openPage(0);
    outfit.wear('hair', style('hair', 'black'));
    outfit.wear('hair', style('hair', 'brown'));
    expect(openPage(0).outfit.worn.hair.id).toBe('brown');
  });

  it('follows another tab, in whichever order its changes arrive', () => {
    const first = openPage(3);
    const second = openPage(3);
    first.outfit.buy('hair', style('hair', 'blond'));
    second.saved.reload();
    second.walletStorage.reload();
    expect(second.outfit.worn.hair.id).toBe('blond');
  });

  it.each(['{', 'null', '5', '[]', '{"hair":5,"shirt":"toString"}', '{"hair":"pink"}'])(
    'wears the usual clothes when the saved text is %s',
    (text) => {
      items.set(OUTFIT_KEY, text);
      const { worn } = openPage(0).outfit;
      expect(PARTS.map((part) => worn[part])).toEqual(PARTS.map((part) => STYLES[part][0]));
    },
  );
});
