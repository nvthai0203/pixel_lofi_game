import { dayKey } from '../focus/history';
import type { Wallet } from '../shop/Wallet';

/** The cat in the room, and the stray that starts out in the street. */
export type CatId = 'home' | 'black';

/** Days the stray has to be fed on before it moves in. They need not follow each other. */
export const MEALS_TO_TRUST = 5;

/** What is remembered between visits. */
export interface CatsSave {
  /** How often the stray was fed. */
  meals: number;
  /** The day each cat last ate, as a dayKey. */
  fed: Readonly<Record<CatId, string | null>>;
}
export const NEW_CATS: CatsSave = { meals: 0, fed: { home: null, black: null } };

/** The cats, which eat once a day. */
export class Cats {
  private current = NEW_CATS;
  private readonly wallet: Wallet;
  private readonly now: () => Date;
  private readonly listeners = new Set<(cats: Cats) => void>();

  constructor(wallet: Wallet, now = () => new Date()) {
    this.wallet = wallet;
    this.now = now;
  }

  get save(): CatsSave {
    return this.current;
  }

  /** How far the stray trusts the player, up to MEALS_TO_TRUST. */
  get trust(): number {
    return Math.min(this.current.meals, MEALS_TO_TRUST);
  }

  /** The stray has moved in. */
  get adopted(): boolean {
    return this.trust === MEALS_TO_TRUST;
  }

  isHungry(id: CatId): boolean {
    return this.current.fed[id] !== dayKey(this.now());
  }

  /** Takes one portion of the food that was bought. Returns whether the cat ate. */
  feed(id: CatId): boolean {
    if (!this.isHungry(id) || !this.wallet.takeFood()) return false;
    const { meals, fed } = this.current;
    this.restore({
      meals: id === 'black' ? meals + 1 : meals,
      fed: { ...fed, [id]: dayKey(this.now()) },
    });
    return true;
  }

  /** Calls the listener now and after every change. Returns a function that unsubscribes. */
  subscribe(listener: (cats: Cats) => void): () => void {
    this.listeners.add(listener);
    listener(this);
    return () => this.listeners.delete(listener);
  }

  restore(save: CatsSave): void {
    this.current = save;
    for (const listener of this.listeners) listener(this);
  }
}
