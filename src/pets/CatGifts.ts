import type { Look } from '../scenery/look';
import type { Wallet } from '../shop/Wallet';
import type { CatId } from './Cats';
import { giftKind, pickGift, type GiftId, type GiftKind } from './giftKinds';

/** What is remembered between visits. */
export interface GiftsSave {
  found: Readonly<Partial<Record<GiftId, number>>>;
  /** A cat is out looking for something, until this time in ms since 1970. */
  search: { by: CatId; until: number } | null;
  /** Lies in the room until the player picks it up. */
  waiting: { by: CatId; id: GiftId } | null;
}
export const NO_GIFTS: GiftsSave = { found: {}, search: null, waiting: null };

const MINUTE = 60_000;
/** The first one comes soon, so that the player learns about them. */
const FIRST_SEARCH = 3 * MINUTE;
const SEARCH = { from: 20 * MINUTE, to: 90 * MINUTE };
/** How often a meal is worth a gift. */
const GRATEFUL = 0.7;

/** Cats that were fed sometimes bring home a small thing. */
export class CatGifts {
  private current = NO_GIFTS;
  private readonly wallet: Pick<Wallet, 'earn'>;
  private readonly random: () => number;
  private readonly listeners = new Set<(gifts: CatGifts) => void>();

  constructor(wallet: Pick<Wallet, 'earn'>, random = Math.random) {
    this.wallet = wallet;
    this.random = random;
  }

  get save(): GiftsSave {
    return this.current;
  }

  get waiting(): GiftsSave['waiting'] {
    return this.current.waiting;
  }

  count(id: GiftId): number {
    return this.current.found[id] ?? 0;
  }

  /** The cat has just eaten. One gift at a time is enough. */
  thank(by: CatId, now: Date): void {
    const { found, search, waiting } = this.current;
    if (search || waiting) return;
    const isFirst = Object.keys(found).length === 0;
    if (!isFirst && this.random() >= GRATEFUL) return;
    const takes = isFirst ? FIRST_SEARCH : SEARCH.from + this.random() * (SEARCH.to - SEARCH.from);
    this.restore({ ...this.current, search: { by, until: now.getTime() + Math.round(takes) } });
  }

  /** Call it from time to time. Returns whether a gift has just come. */
  deliver(now: Date, look: Look): boolean {
    const { search } = this.current;
    if (!search || now.getTime() < search.until) return false;
    const { id } = pickGift(search.by, look, (kind) => this.count(kind) > 0, this.random);
    this.restore({ ...this.current, search: null, waiting: { by: search.by, id } });
    return true;
  }

  /** Returns null when there is none. */
  pickUp(): { gift: GiftKind; by: CatId; isNew: boolean } | null {
    const { found, waiting } = this.current;
    if (!waiting) return null;
    const gift = giftKind(waiting.id);
    const before = this.count(gift.id);
    this.restore({ ...this.current, found: { ...found, [gift.id]: before + 1 }, waiting: null });
    this.wallet.earn(gift.coins);
    return { gift, by: waiting.by, isNew: before === 0 };
  }

  /** Calls the listener now and after every change. Returns a function that unsubscribes. */
  subscribe(listener: (gifts: CatGifts) => void): () => void {
    this.listeners.add(listener);
    listener(this);
    return () => this.listeners.delete(listener);
  }

  restore(save: GiftsSave): void {
    this.current = save;
    for (const listener of this.listeners) listener(this);
  }
}
