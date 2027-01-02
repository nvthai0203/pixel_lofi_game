import type { Wallet } from '../shop/Wallet';
import { DISCOVERY_COINS, type ConstellationId } from './constellations';

/** In coins, for the first wish. */
export const FIRST_WISH_COINS = 20;

/** What is remembered between visits. */
export interface StarsSave {
  /** In the order they were found. */
  found: readonly ConstellationId[];
  /** How often the player wished for something under a shooting star. */
  wishes: number;
}
export const NO_STARS: StarsSave = { found: [], wishes: 0 };

/** What the player has seen in the night sky. Pays only once for everything: looking up is not work. */
export class Stargazing {
  private current = NO_STARS;
  private readonly wallet: Pick<Wallet, 'earn'>;
  private readonly listeners = new Set<(stars: Stargazing) => void>();

  constructor(wallet: Pick<Wallet, 'earn'>) {
    this.wallet = wallet;
  }

  get save(): StarsSave {
    return this.current;
  }

  has(id: ConstellationId): boolean {
    return this.current.found.includes(id);
  }

  /** Calls the listener now and after every change. Returns a function that unsubscribes. */
  subscribe(listener: (stars: Stargazing) => void): () => void {
    this.listeners.add(listener);
    listener(this);
    return () => this.listeners.delete(listener);
  }

  /** Returns the coins for it: none when it was found before. */
  find(id: ConstellationId): number {
    if (this.has(id)) return 0;
    this.restore({ ...this.current, found: [...this.current.found, id] });
    this.wallet.earn(DISCOVERY_COINS);
    return DISCOVERY_COINS;
  }

  /** Returns the coins for it: none after the first time. */
  wish(): number {
    const isFirst = this.current.wishes === 0;
    this.restore({ ...this.current, wishes: this.current.wishes + 1 });
    if (!isFirst) return 0;
    this.wallet.earn(FIRST_WISH_COINS);
    return FIRST_WISH_COINS;
  }

  restore(save: StarsSave): void {
    this.current = save;
    for (const listener of this.listeners) listener(this);
  }
}
