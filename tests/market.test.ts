import { describe, expect, it } from 'vitest';
import { write } from '../src/art/street';
import { HITS_TO_WIN, RINGS, RingToss, TOSS_PRICE } from '../src/market/ringToss';
import { lookAt } from '../src/scenery/look';
import { Scenery } from '../src/scenery/Scenery';
import { Wallet } from '../src/shop/Wallet';
import { bindWalletStorage, WALLET_KEY } from '../src/shop/walletStorage';
import { MARKET_ITEMS, PRIZES } from '../src/world/decorations';
import { overlaps } from '../src/world/geometry';
import { BOTTLES, MARKET_FURNITURE, MARKET_LANES, MARKET_SOLIDS, MARKET_WIDTH } from '../src/world/market';
import { FEET } from '../src/world/path';

describe('opening hours', () => {
  // 5 June 2027 is a Saturday.
  const open = (day: number, hour: number, minute = 0) => {
    const scenery = new Scenery(() => false, () => new Date(2027, 5, day, hour, minute));
    return scenery.look.market;
  };

  it('are the evenings of the weekend', () => {
    expect([4, 5, 6, 7].map((day) => open(day, 20))).toEqual([false, true, true, false]);
    expect([16, 17, 23].map((hour) => open(5, hour, 30))).toEqual([false, true, true]);
    expect(open(6, 0, 30)).toBe(false);
  });

  it('can be every evening', () => {
    const scenery = new Scenery(() => false, () => new Date(2027, 5, 2, 12));
    scenery.choose({ market: 'always' });
    expect(scenery.look.market).toBe(false);
    scenery.choose({ time: 'night' });
    expect(scenery.look.market).toBe(true);
    scenery.choose({ market: 'auto' });
    expect(scenery.look.market).toBe(false);
  });

  it('do not matter to a look made without them', () => {
    expect(lookAt(20, { season: 'summer', holiday: null, raining: false, snowing: false }).market).toBe(false);
  });
});

describe('RingToss', () => {
  const game = new RingToss(BOTTLES);
  const moveTo = (near: (x: number) => boolean) => {
    for (let i = 0; i < 20_000 && !near(game.x); i++) game.update(5);
  };
  const onBottle = (x: number) => BOTTLES.some((at) => Math.abs(at - x) < 1);
  const between = (x: number) => BOTTLES.every((at) => Math.abs(at - x) > 4);

  it('lands on a bottle when the hand is over it', () => {
    game.start();
    for (let i = 0; i < RINGS; i++) {
      moveTo(onBottle);
      expect(game.throw()!.bottle).not.toBeNull();
      game.update(400);
    }
    expect(game.hits).toBe(RINGS);
    expect(game.won).toBe(true);
    expect(game.throw()).toBeNull();
  });

  it('needs more than one hit', () => {
    game.start();
    moveTo(onBottle);
    game.throw();
    while (game.left > 0) {
      moveTo(between);
      expect(game.throw()!.bottle).toBeNull();
    }
    expect(game.hits).toBe(1);
    expect(game.won).toBe(1 >= HITS_TO_WIN);
  });

  it('keeps the hand in front of the booth, and is hard to win without looking', () => {
    const { x, w } = MARKET_FURNITURE.toss;
    let hits = 0;
    for (let i = 0; i < 1000; i++) {
      game.start();
      game.update(i * 7);
      expect(game.x).toBeGreaterThan(x);
      expect(game.x).toBeLessThan(x + w);
      if (game.throw()!.bottle !== null) hits++;
    }
    expect(hits / 1000).toBeGreaterThan(0.2);
    expect(hits / 1000).toBeLessThan(0.45);
  });
});

describe('prizes', () => {
  const rich = () => {
    const wallet = new Wallet();
    wallet.earn(500);
    return wallet;
  };

  it('are kept once, and remembered', () => {
    const items = new Map<string, string>();
    const storage = () =>
      ({ getItem: (k: string) => items.get(k) ?? null, setItem: (k: string, v: string) => void items.set(k, v) }) as Storage;
    const wallet = new Wallet();
    bindWalletStorage(wallet, storage);
    wallet.earn(500);
    for (const { id } of [...PRIZES, PRIZES[0]!]) wallet.win(id);
    expect(wallet.buyDecoration(MARKET_ITEMS[0]!.id)).toBe(true);
    expect(wallet.balance).toBe(500 - MARKET_ITEMS[0]!.price);
    expect(items.has(WALLET_KEY)).toBe(true);

    const again = new Wallet();
    bindWalletStorage(again, storage);
    expect([...again.owned].sort()).toEqual([...PRIZES, ...MARKET_ITEMS].map(({ id }) => id).sort());
  });

  it('cannot be bought', () => {
    const wallet = rich();
    for (const { id } of PRIZES) expect(wallet.buyDecoration(id)).toBe(false);
  });

  it('cost a game, which needs enough coins', () => {
    const wallet = rich();
    expect(wallet.pay(TOSS_PRICE)).toBe(true);
    expect(wallet.balance).toBe(500 - TOSS_PRICE);
    expect(new Wallet().pay(TOSS_PRICE)).toBe(false);
  });
});

describe('market layout', () => {
  it.each(MARKET_LANES)('has nothing in the way of strollers at y=%i', (y) => {
    const lane = { x: 0, y: y + FEET.y, w: MARKET_WIDTH, h: FEET.h };
    expect(MARKET_SOLIDS.filter((solid) => overlaps(solid, lane))).toEqual([]);
  });

  it('has signs that can be written', () => {
    for (const text of ['CHỢ', 'ĐÊM', 'CHÈ', 'NƯỚNG', 'NÉM VÒNG', 'ĐÈN']) {
      expect(write(() => {}, text, '', 0, 0)).toBeGreaterThan(10);
    }
  });
});
