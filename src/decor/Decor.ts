import { DECORATIONS, type Decoration, type DecorationId } from '../world/decorations';

export interface DecorItem {
  decoration: Decoration;
  unlocked: boolean;
  /** Unlocked and not put away. */
  visible: boolean;
  /** Unlocked since the list was last looked at. */
  isNew: boolean;
}

/** What is remembered between visits. */
export interface DecorSave {
  hidden: readonly DecorationId[];
  /** Number of finished sessions when the list was last looked at. */
  seen: number;
}

/** Which decorations are unlocked and which of them are out in the room. */
export class Decor {
  private completed = 0;
  private seen = 0;
  private hidden = new Set<DecorationId>();
  private readonly listeners = new Set<(items: readonly DecorItem[]) => void>();

  get items(): readonly DecorItem[] {
    return DECORATIONS.map((decoration) => {
      const unlocked = decoration.unlockAt <= this.completed;
      return {
        decoration,
        unlocked,
        visible: unlocked && !this.hidden.has(decoration.id),
        isNew: unlocked && decoration.unlockAt > this.seen,
      };
    });
  }

  get save(): DecorSave {
    return { hidden: [...this.hidden], seen: this.seen };
  }

  /** Calls the listener now and after every change. Returns a function that unsubscribes. */
  subscribe(listener: (items: readonly DecorItem[]) => void): () => void {
    this.listeners.add(listener);
    listener(this.items);
    return () => this.listeners.delete(listener);
  }

  /** Called on every timer tick, so it only reports real changes. */
  setCompleted(completed: number): void {
    if (completed === this.completed) return;
    this.completed = completed;
    this.notify();
  }

  setVisible(id: DecorationId, visible: boolean): void {
    if (visible) this.hidden.delete(id);
    else this.hidden.add(id);
    this.notify();
  }

  markSeen(): void {
    this.seen = this.completed;
    this.notify();
  }

  restore({ hidden, seen }: DecorSave): void {
    this.hidden = new Set(hidden);
    this.seen = seen;
    this.notify();
  }

  private notify(): void {
    for (const listener of this.listeners) listener(this.items);
  }
}
