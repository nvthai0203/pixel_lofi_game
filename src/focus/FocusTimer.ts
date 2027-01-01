const MINUTE = 60_000;

export interface Preset {
  focusMinutes: number;
  breakMinutes: number;
}

export const PRESETS: readonly Preset[] = [
  { focusMinutes: 15, breakMinutes: 3 },
  { focusMinutes: 25, breakMinutes: 5 },
  { focusMinutes: 50, breakMinutes: 10 },
];
export const DEFAULT_PRESET = 1;

export interface FocusState {
  phase: 'idle' | 'focus' | 'break';
  /** False when idle and when a focus session is paused. */
  running: boolean;
  remainingMs: number;
  /** Clock time at which the phase ends, or null while nothing is running. */
  endsAt: number | null;
  preset: number;
  /** Focus sessions finished so far, including the restored ones. */
  completed: number;
}

/**
 * Focus session, then a break, then idle. Time is measured against the clock rather
 * than by counting ticks, so late or skipped ticks never make the timer drift.
 */
export class FocusTimer {
  private phase: FocusState['phase'] = 'idle';
  private endsAt: number | null = null;
  private pausedMs = 0;
  private preset = DEFAULT_PRESET;
  private completed = 0;
  private readonly now: () => number;
  private readonly listeners = new Set<(state: FocusState) => void>();

  constructor(now: () => number = Date.now) {
    this.now = now;
  }

  get state(): FocusState {
    return {
      phase: this.phase,
      running: this.endsAt !== null,
      remainingMs: this.remaining(),
      endsAt: this.endsAt,
      preset: this.preset,
      completed: this.completed,
    };
  }

  /** Calls the listener now and after every change or tick. Returns a function that unsubscribes. */
  subscribe(listener: (state: FocusState) => void): () => void {
    this.listeners.add(listener);
    listener(this.state);
    return () => this.listeners.delete(listener);
  }

  /** The main button: starts a session, or pauses and resumes the current one. */
  toggle(): void {
    if (this.phase !== 'focus') {
      this.phase = 'focus';
      this.endsAt = this.now() + this.current.focusMinutes * MINUTE;
    } else if (this.endsAt !== null) {
      this.pausedMs = this.remaining();
      this.endsAt = null;
    } else {
      this.endsAt = this.now() + this.pausedMs;
    }
    this.notify();
  }

  /** Drops the current session or break. */
  reset(): void {
    this.phase = 'idle';
    this.endsAt = null;
    this.notify();
  }

  /** Only possible while idle; a session keeps the length it started with. */
  choosePreset(index: number): void {
    if (this.phase === 'idle' && index in PRESETS) this.preset = index;
    this.notify();
  }

  /** Sets the count of finished sessions to one saved earlier. */
  restoreCompleted(count: number): void {
    this.completed = count;
    this.notify();
  }

  /** Call regularly. Moves on to the next phase when the current one is over. */
  tick(): void {
    if (this.endsAt === null) return;
    // A loop, because the computer may have slept through more than one phase.
    while (this.endsAt !== null && this.now() >= this.endsAt) {
      if (this.phase === 'focus') {
        this.completed++;
        this.phase = 'break';
        this.endsAt += this.current.breakMinutes * MINUTE;
      } else {
        this.phase = 'idle';
        this.endsAt = null;
      }
    }
    this.notify();
  }

  private get current(): Preset {
    return PRESETS[this.preset]!;
  }

  private remaining(): number {
    if (this.endsAt !== null) return Math.max(0, this.endsAt - this.now());
    return this.phase === 'focus' ? this.pausedMs : this.current.focusMinutes * MINUTE;
  }

  private notify(): void {
    for (const listener of this.listeners) listener(this.state);
  }
}

/** "24:59". Rounds up, so the full length shows first and 00:00 only at the very end. */
export function formatTime(ms: number): string {
  const seconds = Math.ceil(ms / 1000);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(Math.floor(seconds / 60))}:${pad(seconds % 60)}`;
}
