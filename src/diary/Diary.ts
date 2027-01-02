import type { FishId } from '../fishing/fish';
import { dayKey } from '../focus/history';
import type { PlantId } from '../garden/plants';
import type { Sender } from '../mail/letters';
import type { NeighbourId } from '../neighbours/people';
import type { CatId } from '../pets/Cats';
import type { GiftId } from '../pets/giftKinds';
import type { PlaceKey } from '../scenes/WalkScene';
import type { TreatId } from '../shop/Wallet';
import type { ConstellationId } from '../stars/constellations';
import type { TapeId } from '../tapes/tapeKinds';
import type { Task } from '../tasks/Tasks';
import type { DecorationId } from '../world/decorations';
import type { Station } from '../world/trainTrip';

/** Something that happened. Saved, so they must not change. */
export type Mark =
  | `at:${PlaceKey}`
  /** Sat down there to focus. */
  | `work:${PlaceKey}`
  | `sky:${'rain' | 'snow' | 'dark'}`
  | `talk:${NeighbourId}`
  | `friend:${NeighbourId}`
  | `treat:${TreatId}`
  | `fish:${FishId}`
  | `plant:${PlantId}`
  | `star:${ConstellationId}`
  | `tape:${TapeId}`
  | `gift:${GiftId}`
  | `fed:${CatId}`
  | `decor:${DecorationId}`
  | `letter:${Sender}`
  | `trip:${Station}`
  | 'adopted'
  | 'wish'
  | 'wrote'
  | 'piano'
  | 'guitar'
  | 'pingPong';

export interface DayEntry {
  /** In the order in which they happened, each one once. */
  marks: readonly string[];
  /** What was ticked off on the to-do list. */
  tasks: readonly string[];
}
/** By day, as in the history of the sessions. */
export type DiarySave = Readonly<Record<string, DayEntry>>;

export const NO_ENTRY: DayEntry = { marks: [], tasks: [] };
/** Older pages are torn out. */
export const MAX_DAYS = 90;
export const MAX_DONE = 30;

/** Writes down what the player does, day by day. */
export class Diary {
  private current: DiarySave = {};
  private readonly now: () => Date;
  private readonly listeners = new Set<(diary: Diary) => void>();

  constructor(now = () => new Date()) {
    this.now = now;
  }

  get save(): DiarySave {
    return this.current;
  }

  entry(day: string): DayEntry {
    return this.current[day] ?? NO_ENTRY;
  }

  /** Once a day is enough, however often it happens. */
  note(...marks: readonly Mark[]): void {
    const { marks: known, tasks } = this.entry(this.today);
    const fresh = [...new Set(marks)].filter((mark) => !known.includes(mark));
    if (fresh.length > 0) this.write({ marks: [...known, ...fresh], tasks });
  }

  /** What is ticked off stays in the diary when it leaves the list, but not when it is unticked. */
  followTasks(list: readonly Task[]): void {
    const { today } = this;
    const { marks, tasks } = this.entry(today);
    const open = new Set(list.filter(({ doneOn }) => doneOn === null).map(({ text }) => text));
    const done = list.filter(({ doneOn }) => doneOn === today).map(({ text }) => text);
    const next = [...new Set([...tasks.filter((text) => !open.has(text)), ...done])].slice(-MAX_DONE);
    if (next.length !== tasks.length || next.some((text, i) => text !== tasks[i])) this.write({ marks, tasks: next });
  }

  /** Calls the listener now and after every change. Returns a function that unsubscribes. */
  subscribe(listener: (diary: Diary) => void): () => void {
    this.listeners.add(listener);
    listener(this);
    return () => this.listeners.delete(listener);
  }

  restore(save: DiarySave): void {
    this.current = save;
    for (const listener of this.listeners) listener(this);
  }

  private get today(): string {
    return dayKey(this.now());
  }

  private write(entry: DayEntry): void {
    const days = Object.entries({ ...this.current, [this.today]: entry }).sort(([a], [b]) => (a < b ? -1 : 1));
    this.restore(Object.fromEntries(days.slice(-MAX_DAYS)));
  }
}
