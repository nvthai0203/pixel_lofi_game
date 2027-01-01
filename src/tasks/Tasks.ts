import { dayKey } from '../focus/history';

export const MAX_TASKS = 30;
export const MAX_LENGTH = 60;

export interface Task {
  id: number;
  text: string;
  /** Focus sessions finished while this was the current task. */
  sessions: number;
  /** Day on which it was ticked off, or null while it is still to do. */
  doneOn: string | null;
}

/** What is remembered between visits. */
export interface TasksSave {
  list: readonly Task[];
  current: number | null;
  /** Finished sessions that are already accounted for, or null before the first count. */
  counted: number | null;
}

/** What the player wants to get done, and which of it the next session is for. */
export class Tasks {
  private state: TasksSave = { list: [], current: null, counted: null };
  private readonly now: () => Date;
  private readonly listeners = new Set<(tasks: Tasks) => void>();

  constructor(now = () => new Date()) {
    this.now = now;
  }

  get save(): TasksSave {
    return this.state;
  }

  get list(): readonly Task[] {
    return this.state.list;
  }

  get current(): Task | null {
    return this.find(this.state.current) ?? null;
  }

  /** Calls the listener now and after every change. Returns a function that unsubscribes. */
  subscribe(listener: (tasks: Tasks) => void): () => void {
    this.listeners.add(listener);
    listener(this);
    return () => this.listeners.delete(listener);
  }

  restore(save: TasksSave): void {
    this.change(save);
  }

  /** Returns whether there was something to add, and room for it. */
  add(text: string): boolean {
    const clean = text.trim().replace(/\s+/g, ' ').slice(0, MAX_LENGTH);
    const { list, current } = this.state;
    if (!clean || list.length >= MAX_TASKS) return false;
    const id = Math.max(0, ...list.map((task) => task.id)) + 1;
    this.change({ list: [...list, { id, text: clean, sessions: 0, doneOn: null }], current: current ?? id });
    return true;
  }

  /** Makes it the one that sessions count for. */
  choose(id: number): void {
    if (this.find(id)?.doneOn === null) this.change({ current: id });
  }

  setDone(id: number, done: boolean): void {
    const list = this.state.list.map((task) =>
      task.id === id ? { ...task, doneOn: done ? dayKey(this.now()) : null } : task,
    );
    this.replaceList(list);
  }

  remove(id: number): void {
    this.replaceList(this.state.list.filter((task) => task.id !== id));
  }

  /** Takes away what was ticked off on an earlier day. */
  tidy(): void {
    const today = dayKey(this.now());
    const list = this.state.list.filter(({ doneOn }) => doneOn === null || doneOn === today);
    if (list.length < this.state.list.length) this.replaceList(list);
  }

  /**
   * `completed` is the number of sessions ever finished. Several tabs may report the same
   * one: what has been counted is saved with the tasks, so each session counts once.
   */
  setCompleted(completed: number): void {
    const { list, current, counted } = this.state;
    if (completed === counted) return;
    const fresh = Math.max(0, completed - (counted ?? completed));
    this.change({
      list: fresh ? list.map((task) => (task.id === current ? { ...task, sessions: task.sessions + fresh } : task)) : list,
      counted: completed,
    });
  }

  /** When the current task is done or gone, the next open one takes over. */
  private replaceList(list: readonly Task[]): void {
    const open = list.filter((task) => task.doneOn === null);
    const current = open.find((task) => task.id === this.state.current) ?? open[0];
    this.change({ list, current: current?.id ?? null });
  }

  private find(id: number | null): Task | undefined {
    return this.state.list.find((task) => task.id === id);
  }

  private change(change: Partial<TasksSave>): void {
    this.state = { ...this.state, ...change };
    for (const listener of this.listeners) listener(this);
  }
}
