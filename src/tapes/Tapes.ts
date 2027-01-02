import { TAPES, type TapeId, type TapeKind } from './tapeKinds';

/** What is remembered between visits. */
export interface TapesSave {
  found: readonly TapeId[];
  /** How many sessions were finished when the last one was found, or null before the first. */
  foundAt: number | null;
  /** The player has heard about the one that is lying about. */
  told: boolean;
}
export const NO_TAPES: TapesSave = { found: [], foundAt: null, told: false };

/** Cassettes that lie about in the world, one at a time. The next one turns up after another focus session. */
export class Tapes {
  private completed = 0;
  private current = NO_TAPES;
  private readonly listeners = new Set<(tapes: Tapes) => void>();

  get save(): TapesSave {
    return this.current;
  }

  /** In the order of TAPES. */
  get found(): readonly TapeKind[] {
    return TAPES.filter(({ id }) => this.current.found.includes(id));
  }

  /** The one that can be found now. */
  get lost(): TapeKind | null {
    const { found, foundAt } = this.current;
    if (foundAt !== null && this.completed <= foundAt) return null;
    return TAPES.find(({ id }) => !found.includes(id)) ?? null;
  }

  /** Called on every timer tick. */
  setCompleted(completed: number): void {
    if (completed === this.completed) return;
    this.completed = completed;
    this.notify();
  }

  /** The tape to tell the player about, once. */
  tell(): TapeKind | null {
    const { lost } = this;
    if (!lost || this.current.told) return null;
    this.restore({ ...this.current, told: true });
    return lost;
  }

  /** Takes the tape that is lying about. Returns null when there is none. */
  pickUp(): TapeKind | null {
    const { lost } = this;
    if (!lost) return null;
    this.restore({ found: [...this.current.found, lost.id], foundAt: this.completed, told: false });
    return lost;
  }

  /** Calls the listener now and after every change. Returns a function that unsubscribes. */
  subscribe(listener: (tapes: Tapes) => void): () => void {
    this.listeners.add(listener);
    listener(this);
    return () => this.listeners.delete(listener);
  }

  restore(save: TapesSave): void {
    this.current = save;
    this.notify();
  }

  private notify(): void {
    for (const listener of this.listeners) listener(this);
  }
}
