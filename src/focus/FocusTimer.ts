import { addSession, sessionsOn, type History } from './history';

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
/** Stands for the lengths that the player has set. */
export const CUSTOM_PRESET = PRESETS.length;

/** What the player may set, in minutes. */
export const LIMITS = { focusMinutes: [5, 120], breakMinutes: [1, 60] } as const;

/** Every fourth session of a day earns a break three times as long. */
export const SESSIONS_PER_LONG_BREAK = 4;
const LONG_BREAK_FACTOR = 3;
const MAX_LONG_BREAK = 60;

const longBreakMinutes = ({ breakMinutes }: Preset) =>
  Math.max(breakMinutes, Math.min(breakMinutes * LONG_BREAK_FACTOR, MAX_LONG_BREAK));

function isAllowed(preset: Preset | null): preset is Preset {
  if (!preset) return false;
  const inside = (value: number, [min, max]: readonly [number, number]) =>
    Number.isInteger(value) && value >= min && value <= max;
  return inside(preset.focusMinutes, LIMITS.focusMinutes) && inside(preset.breakMinutes, LIMITS.breakMinutes);
}

export interface FocusState {
  phase: 'idle' | 'focus' | 'break';
  /** False when idle and when a focus session is paused. */
  running: boolean;
  remainingMs: number;
  /** Clock time at which the phase ends, or null while nothing is running. */
  endsAt: number | null;
  /** Index in PRESETS, or CUSTOM_PRESET. */
  preset: number;
  /** The player's own lengths, or null if they never set any. */
  custom: Preset | null;
  /** Whether the current break is a long one. */
  longBreak: boolean;
  /** Focus sessions finished so far, including the restored ones. */
  completed: number;
  /** The same per day. Replaced, never changed, so it can be compared with ===. */
  history: History;
}

/** Everything needed to pick a session up again later. */
export interface FocusSession {
  phase: FocusState['phase'];
  preset: number;
  custom: Preset | null;
  longBreak: boolean;
  endsAt: number | null;
  /** Time left in a paused focus session, otherwise 0. */
  pausedMs: number;
}
export const IDLE_SESSION: FocusSession = {
  phase: 'idle',
  preset: DEFAULT_PRESET,
  custom: null,
  longBreak: false,
  endsAt: null,
  pausedMs: 0,
};

/**
 * Focus session, then a break, then idle. Time is measured against the clock rather
 * than by counting ticks, so late or skipped ticks never make the timer drift.
 */
export class FocusTimer {
  private phase: FocusState['phase'] = 'idle';
  private endsAt: number | null = null;
  private pausedMs = 0;
  private preset = DEFAULT_PRESET;
  private custom: Preset | null = null;
  private longBreak = false;
  private completed = 0;
  private history: History = {};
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
      custom: this.custom,
      longBreak: this.longBreak,
      completed: this.completed,
      history: this.history,
    };
  }

  /** Unlike `state`, this stays the same while time passes. */
  get session(): FocusSession {
    const { phase, preset, custom, longBreak, endsAt, pausedMs } = this;
    return { phase, preset, custom, longBreak, endsAt, pausedMs };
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
      this.longBreak = false;
      this.endsAt = this.now() + this.current.focusMinutes * MINUTE;
    } else if (this.endsAt !== null) {
      this.pausedMs = this.remaining();
      this.endsAt = null;
    } else {
      this.endsAt = this.now() + this.pausedMs;
      this.pausedMs = 0;
    }
    this.notify();
  }

  /** Drops the current session or break. */
  reset(): void {
    this.phase = 'idle';
    this.longBreak = false;
    this.endsAt = null;
    this.pausedMs = 0;
    this.notify();
  }

  /** Only possible while idle; a session keeps the length it started with. */
  choosePreset(index: number): void {
    if (this.phase === 'idle' && this.lengths(index)) this.preset = index;
    this.notify();
  }

  /** Sets and chooses the player's own lengths. Returns whether that was possible. */
  setCustom(custom: Preset): boolean {
    if (this.phase !== 'idle' || !isAllowed(custom)) return false;
    this.custom = custom;
    this.preset = CUSTOM_PRESET;
    this.notify();
    return true;
  }

  /**
   * Takes over what was saved earlier. The clock kept running in the meantime, so the
   * next tick may finish the session. Unusable values leave the timer idle.
   */
  restore(session: FocusSession, completed: number, history: History): void {
    this.custom = isAllowed(session.custom) ? session.custom : null;
    const valid = this.lengths(session.preset) && (session.phase !== 'break' || session.endsAt !== null);
    const { phase, preset, longBreak, endsAt, pausedMs } = valid ? session : IDLE_SESSION;
    this.phase = phase;
    this.preset = preset;
    this.longBreak = phase === 'break' && longBreak;
    const length = { idle: 0, focus: this.current.focusMinutes, break: this.breakMinutes }[phase] * MINUTE;
    // Never longer than a full phase, even if the computer's clock was set back.
    this.endsAt = phase === 'idle' || endsAt === null ? null : Math.min(endsAt, this.now() + length);
    this.pausedMs = phase === 'focus' && endsAt === null ? Math.min(Math.max(0, pausedMs), length) : 0;
    this.completed = completed;
    this.history = history;
    this.notify();
  }

  /** Call regularly. Moves on to the next phase when the current one is over. */
  tick(): void {
    if (this.endsAt === null) return;
    // A loop, because the computer may have slept through more than one phase.
    while (this.endsAt !== null && this.now() >= this.endsAt) {
      if (this.phase === 'focus') {
        this.completed++;
        this.history = addSession(this.history, this.endsAt, this.current.focusMinutes);
        this.phase = 'break';
        this.longBreak = sessionsOn(this.history, this.endsAt) % SESSIONS_PER_LONG_BREAK === 0;
        this.endsAt += this.breakMinutes * MINUTE;
      } else {
        this.phase = 'idle';
        this.longBreak = false;
        this.endsAt = null;
      }
    }
    this.notify();
  }

  private get current(): Preset {
    return this.lengths(this.preset)!;
  }

  private get breakMinutes(): number {
    return this.longBreak ? longBreakMinutes(this.current) : this.current.breakMinutes;
  }

  private lengths(preset: number): Preset | null {
    return preset === CUSTOM_PRESET ? this.custom : (PRESETS[preset] ?? null);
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
