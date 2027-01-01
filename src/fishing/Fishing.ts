import type { Look } from '../scenery/look';
import type { Wallet } from '../shop/Wallet';
import { pickFish, type FishId, type FishKind } from './fish';

/** What is remembered between visits. */
export interface FishingSave {
  /** How many of each kind were caught. */
  caught: Readonly<Partial<Record<FishId, number>>>;
  /** How many sessions were finished when the line was cast, or null while it is not. */
  castAt: number | null;
}
export const NO_FISH: FishingSave = { caught: {}, castAt: null };

/** A line in the river. A fish takes it once a focus session is finished, wherever the player works. */
export class Fishing {
  private completed = 0;
  private current = NO_FISH;
  private readonly wallet: Pick<Wallet, 'earn'>;
  private readonly random: () => number;
  private readonly listeners = new Set<(fishing: Fishing) => void>();

  constructor(wallet: Pick<Wallet, 'earn'>, random = Math.random) {
    this.wallet = wallet;
    this.random = random;
  }

  get save(): FishingSave {
    return this.current;
  }

  get isCast(): boolean {
    return this.current.castAt !== null;
  }

  /** A fish is on the line, and stays there until it is pulled out. */
  get hasBite(): boolean {
    const { castAt } = this.current;
    return castAt !== null && this.completed > castAt;
  }

  count(id: FishId): number {
    return this.current.caught[id] ?? 0;
  }

  /** Calls the listener now and after every change. Returns a function that unsubscribes. */
  subscribe(listener: (fishing: Fishing) => void): () => void {
    this.listeners.add(listener);
    listener(this);
    return () => this.listeners.delete(listener);
  }

  /** Called on every timer tick. */
  setCompleted(completed: number): void {
    this.completed = completed;
  }

  /** Does nothing when a fish is already on the line. */
  cast(): void {
    if (!this.hasBite && this.current.castAt !== this.completed) this.restore({ ...this.current, castAt: this.completed });
  }

  /** Takes the fish off the line and casts again. Returns null when there is none. */
  pull(look: Look): { fish: FishKind; isNew: boolean } | null {
    if (!this.hasBite) return null;
    const fish = pickFish(look, (id) => this.count(id) > 0, this.random);
    const before = this.count(fish.id);
    this.restore({ caught: { ...this.current.caught, [fish.id]: before + 1 }, castAt: this.completed });
    this.wallet.earn(fish.coins);
    return { fish, isNew: before === 0 };
  }

  restore(save: FishingSave): void {
    this.current = save;
    for (const listener of this.listeners) listener(this);
  }
}
