import { beforeEach, describe, expect, it } from 'vitest';
import { Cats, MEALS_TO_TRUST } from '../src/pets/Cats';
import { bindCatStorage, CATS_KEY } from '../src/pets/catStorage';
import { CAT_FOOD_PRICE, Wallet } from '../src/shop/Wallet';
import { bindWalletStorage } from '../src/shop/walletStorage';

let items: Map<string, string>;
let today: Date;
const storage = () => ({
  getItem: (key: string) => items.get(key) ?? null,
  setItem: (key: string, value: string) => void items.set(key, value),
});
beforeEach(() => {
  items = new Map();
  today = new Date(2027, 0, 30);
});
const sleep = (days = 1) => today.setDate(today.getDate() + days);

/** With coins from ten sessions. */
const openPage = () => {
  const wallet = new Wallet();
  const savedWallet = bindWalletStorage(wallet, storage);
  wallet.setSessions({ completed: 10, history: {} });
  const cats = new Cats(wallet, () => today);
  const savedCats = bindCatStorage(cats, storage);
  return { wallet, cats, savedWallet, savedCats };
};
const stock = (wallet: Wallet, portions: number) => {
  for (let i = 0; i < portions; i++) wallet.buyFood();
};

describe('cat food', () => {
  it('costs coins and is used up', () => {
    const { wallet } = openPage();
    stock(wallet, 2);
    expect(wallet.balance).toBe(250 - 2 * CAT_FOOD_PRICE);
    expect([wallet.takeFood(), wallet.takeFood(), wallet.takeFood()]).toEqual([true, true, false]);
    expect(wallet.food).toBe(0);
  });

  it('is not sold without coins', () => {
    const wallet = new Wallet();
    expect(wallet.buyFood()).toBe(false);
    expect(wallet.food).toBe(0);
  });
});

describe('Cats', () => {
  it('eat once a day each', () => {
    const { wallet, cats } = openPage();
    stock(wallet, 4);
    expect(cats.feed('home')).toBe(true);
    expect(cats.feed('home')).toBe(false);
    expect(cats.feed('black')).toBe(true);
    expect(wallet.food).toBe(2);
    sleep();
    expect(cats.isHungry('home')).toBe(true);
    expect(cats.feed('home')).toBe(true);
  });

  it('stay hungry without food', () => {
    const { cats } = openPage();
    expect(cats.feed('black')).toBe(false);
    expect(cats.isHungry('black')).toBe(true);
    expect(cats.trust).toBe(0);
  });

  it('adopts the stray after enough days, even with breaks', () => {
    const { wallet, cats } = openPage();
    stock(wallet, MEALS_TO_TRUST + 2);
    cats.feed('home');
    expect(cats.trust).toBe(0);
    for (let meal = 1; meal <= MEALS_TO_TRUST; meal++) {
      expect(cats.adopted).toBe(false);
      cats.feed('black');
      expect(cats.trust).toBe(meal);
      sleep(meal);
    }
    expect(cats.adopted).toBe(true);
    cats.feed('black');
    expect(cats.trust).toBe(MEALS_TO_TRUST);
  });
});

describe('bindCatStorage', () => {
  it('remembers the trust and who has eaten', () => {
    const { wallet, cats } = openPage();
    stock(wallet, 3);
    cats.feed('black');
    const reopened = openPage();
    expect(reopened.cats.trust).toBe(1);
    expect(reopened.cats.isHungry('black')).toBe(false);
    expect(reopened.cats.isHungry('home')).toBe(true);
    expect(reopened.wallet.food).toBe(2);
  });

  it('does not feed a cat again that was fed in another tab', () => {
    const first = openPage();
    const second = openPage();
    stock(first.wallet, 2);
    first.cats.feed('black');
    second.savedWallet.reload();
    second.savedCats.reload();
    expect(second.cats.feed('black')).toBe(false);
    expect(second.wallet.food).toBe(1);
  });

  it.each(['{', 'null', '5', '[]', '{"meals":-2,"fed":"x"}', '{"meals":"9","fed":{"home":5}}'])(
    'starts anew when the saved text is %s',
    (text) => {
      items.set(CATS_KEY, text);
      const { cats } = openPage();
      expect(cats.trust).toBe(0);
      expect(cats.isHungry('home')).toBe(true);
    },
  );
});
