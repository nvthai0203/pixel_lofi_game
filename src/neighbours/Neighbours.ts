import { dayKey } from '../focus/history';
import type { Wallet } from '../shop/Wallet';
import { neighbour, NEIGHBOURS, type Moment, type NeighbourId } from './people';

/** In coins, from someone who has told all their stories. */
export const FRIEND_COINS = 30;
/** After this many days somebody wonders where the player was. */
const MISSED_AFTER = 3;
/** Sessions in one day that others worry about. */
const BUSY_FROM = 4;
/** They keep count, and mention it now and then. */
const COUNT_EVERY = 5;

/** What one neighbour remembers about the player. */
export interface Acquaintance {
  /** Stories told so far. */
  told: number;
  /** When the last one was told: the day, and the sessions finished by then. */
  storyDay: string;
  storyAt: number;
  /** Days on which the two talked, and the last of them. */
  visits: number;
  lastDay: string;
}
export type NeighboursSave = Readonly<Partial<Record<NeighbourId, Acquaintance>>>;

const STRANGER: Acquaintance = { told: 0, storyDay: '', storyAt: 0, visits: 0, lastDay: '' };

export interface Chat {
  lines: readonly string[];
  /** The story that is told, or null for small talk. */
  story: number | null;
}

/** Days from one dayKey() to another. Noon keeps the change of the clocks out of it. */
function daysBetween(from: string, to: string): number {
  const at = (day: string) => new Date(`${day}T12:00:00`).getTime();
  return Math.round((at(to) - at(from)) / 86_400_000);
}

/** The people with names: what they have told the player, and what they remember. */
export class Neighbours {
  private completed = 0;
  private current: NeighboursSave = {};
  /** Goes on with every small talk, so that nobody repeats themselves at once. */
  private smallTalk = 0;
  private readonly wallet: Pick<Wallet, 'earn' | 'win'>;
  private readonly listeners = new Set<(neighbours: Neighbours) => void>();

  constructor(wallet: Pick<Wallet, 'earn' | 'win'>) {
    this.wallet = wallet;
  }

  get save(): NeighboursSave {
    return this.current;
  }

  /** Those who have told everything. */
  get friends(): NeighbourId[] {
    return NEIGHBOURS.filter(({ id, stories }) => this.told(id) >= stories.length).map(({ id }) => id);
  }

  told(id: NeighbourId): number {
    return this.know(id).told;
  }

  /** Calls the listener now and after every change. Returns a function that unsubscribes. */
  subscribe(listener: (neighbours: Neighbours) => void): () => void {
    this.listeners.add(listener);
    listener(this);
    return () => this.listeners.delete(listener);
  }

  /** Called on every timer tick. */
  setCompleted(completed: number): void {
    this.completed = completed;
  }

  /** There is a next story every day, and after every session. */
  hasStory(id: NeighbourId, now: Date): boolean {
    const { told, storyDay, storyAt } = this.know(id);
    return told < neighbour(id).stories.length && (storyDay !== dayKey(now) || storyAt !== this.completed);
  }

  /** What talking to them would be about, in a few words. */
  labelFor(id: NeighbourId, now: Date): string {
    const { name, stranger } = neighbour(id);
    if (this.told(id) === 0) return `Làm quen với ${stranger}`;
    return this.hasStory(id, now) ? `Nghe ${name} kể chuyện` : `Hỏi thăm ${name}`;
  }

  /** Begins to talk. A story only counts once it was heard to the end, see heard(). */
  talk(id: NeighbourId, moment: Moment): Chat {
    const known = this.know(id);
    const today = dayKey(moment.now);
    const hello = known.told > 0 && known.lastDay !== today ? [this.greeting(id, moment)] : [];
    const story = this.hasStory(id, moment.now) ? known.told : null;
    if (known.lastDay !== today) this.change(id, { ...known, visits: known.visits + 1, lastDay: today });
    return {
      story,
      lines: [...hello, ...(story === null ? [this.remark(id, moment)] : neighbour(id).stories[story]!.lines)],
    };
  }

  /** Returns whether it was the last story, which makes the two friends. */
  heard(id: NeighbourId, story: number, now: Date): boolean {
    const known = this.know(id);
    // Another tab may have been faster.
    if (known.told !== story) return false;
    const told = story + 1;
    this.change(id, { ...known, told, storyDay: dayKey(now), storyAt: this.completed });
    if (told < neighbour(id).stories.length) return false;
    this.wallet.earn(FRIEND_COINS);
    this.wallet.win('photos');
    return true;
  }

  restore(save: NeighboursSave): void {
    this.current = save;
    for (const listener of this.listeners) listener(this);
  }

  /** The first words of the day, from someone who knows the player. */
  private greeting(id: NeighbourId, { now, sessions }: Moment): string {
    const { visits, lastDay } = this.know(id);
    const { missed, busy, regular, hello } = neighbour(id);
    const days = daysBetween(lastDay, dayKey(now));
    if (days >= MISSED_AFTER) return missed(days);
    if (sessions >= BUSY_FROM) return busy(sessions);
    return (visits + 1) % COUNT_EVERY === 0 ? regular(visits + 1) : hello;
  }

  /** What fits the moment comes first. */
  private remark(id: NeighbourId, moment: Moment): string {
    const { topics } = neighbour(id);
    const pool = [...topics.filter(({ when }) => when?.(moment)), ...topics.filter(({ when }) => !when)];
    return pool[this.smallTalk++ % pool.length]!.text;
  }

  private know(id: NeighbourId): Acquaintance {
    return this.current[id] ?? STRANGER;
  }

  private change(id: NeighbourId, known: Acquaintance): void {
    this.restore({ ...this.current, [id]: known });
  }
}
