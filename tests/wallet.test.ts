import { beforeEach, describe, expect, it } from 'vitest';
import type { History } from '../src/focus/history';
import { coinsEarned, TREATS, Wallet } from '../src/shop/Wallet';
import { bindWalletStorage, WALLET_KEY } from '../src/shop/walletStorage';

let items: Map<string, string>;
const storage = () => ({
  getItem: (key: string) => items.get(key) ?? null,
  setItem: (key: string, value: string) => void items.set(key, value),
});
beforeEach(() => {
  items = new Map();
});

/** `sessions` finished sessions of 25 minutes. */
const done = (sessions: number): { completed: number; history: History } => ({
  completed: sessions,
  history: sessions > 0 ? { '2027-01-01': { sessions, minutes: sessions * 25 } } : {},
});
const openPage = (sessions: number) => {
  const wallet = new Wallet();
  const saved = bindWalletStorage(wallet, storage);
  wallet.setSessions(done(sessions));
  return { wallet, saved };
};

describe('coinsEarned', () => {
  it('pays one coin per minute', () => {
    expect(coinsEarned(3, { a: { sessions: 1, minutes: 50 }, b: { sessions: 2, minutes: 30 } })).toBe(80);
  });

  it('pays for sessions from before the history was kept', () => {
    expect(coinsEarned(4, { a: { sessions: 1, minutes: 15 } })).toBe(15 + 3 * 25);
  });

  it('never takes coins away for a history that is ahead of the count', () => {
    expect(coinsEarned(0, { a: { sessions: 2, minutes: 50 } })).toBe(50);
  });
});

describe('Wallet', () => {
  it('sells a decoration once', () => {
    const { wallet } = openPage(4);
    expect(wallet.buyDecoration('clock')).toBe(true);
    expect(wallet.balance).toBe(40);
    expect(wallet.buyDecoration('clock')).toBe(false);
    expect(wallet.balance).toBe(40);
    expect(wallet.owned).toEqual(['clock']);
  });

  it('sells nothing that is too expensive or not for sale', () => {
    const { wallet } = openPage(2);
    expect(wallet.buyDecoration('clock')).toBe(false);
    expect(wallet.buyDecoration('cactus')).toBe(false);
    expect(openPage(0).wallet.buyTreat('soda')).toBe(false);
    expect(wallet.balance).toBe(50);
  });

  it('pays the bonus of a treat once, with the next finished session', () => {
    const { wallet } = openPage(1);
    const { price, bonus } = TREATS.coffee;
    expect(wallet.buyTreat('coffee')).toBe(true);
    expect(wallet.treat).toBe('coffee');
    expect(wallet.buyTreat('pho')).toBe(false);
    expect(wallet.balance).toBe(25 - price);

    wallet.setSessions(done(2));
    expect(wallet.treat).toBeNull();
    expect(wallet.balance).toBe(50 - price + bonus);
    wallet.setSessions(done(3));
    expect(wallet.balance).toBe(75 - price + bonus);

    expect(wallet.buyTreat('soda')).toBe(true);
    wallet.setSessions(done(4));
    expect(wallet.balance).toBe(100 - price + bonus - TREATS.soda.price + TREATS.soda.bonus);
  });

  it.each(Object.entries(TREATS))('makes %s worth its price', (_, { price, bonus }) => {
    expect(bonus).toBeGreaterThan(price);
  });
});

describe('bindWalletStorage', () => {
  it('remembers purchases and a treat that is still waiting', () => {
    const { wallet } = openPage(4);
    wallet.buyDecoration('clock');
    wallet.buyTreat('coffee');
    const reopened = openPage(4).wallet;
    expect(reopened.owned).toEqual(['clock']);
    expect(reopened.treat).toBe('coffee');
    expect(reopened.balance).toBe(wallet.balance);
  });

  it('picks up what another tab bought', () => {
    const first = openPage(4);
    const second = openPage(4);
    first.wallet.buyDecoration('clock');
    second.saved.reload();
    expect(second.wallet.balance).toBe(40);
    expect(second.wallet.buyDecoration('clock')).toBe(false);
  });

  it.each(['{', 'null', '5', '[]', '{"spent":-5,"bonus":"9","owned":"clock","treat":{"id":"toString","at":0}}'])(
    'starts empty when the saved text is %s',
    (text) => {
      items.set(WALLET_KEY, text);
      const { wallet } = openPage(2);
      expect(wallet.balance).toBe(50);
      expect(wallet.owned).toEqual([]);
      expect(wallet.treat).toBeNull();
    },
  );

  it('never shows a negative balance', () => {
    items.set(WALLET_KEY, '{"spent":500,"bonus":0,"owned":["fireplace"],"treat":null}');
    expect(openPage(1).wallet.balance).toBe(0);
  });
});
