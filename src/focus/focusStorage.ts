import { readItem, writeItem, type GetStorage } from '../storage';
import { IDLE_SESSION, type FocusSession, type FocusTimer, type Preset } from './FocusTimer';
import { formatHistory, parseHistory } from './history';

/** Prefixed, because sites on a shared host (GitHub Pages) also share their storage. */
export const COMPLETED_KEY = 'pixel-lofi:completed-sessions';
export const HISTORY_KEY = 'pixel-lofi:history';
export const SESSION_KEY = 'pixel-lofi:session';

/**
 * Keeps the current session and the totals of finished ones in this browser. All open
 * tabs share one timer. Each works out the end of a session by itself, and they agree
 * because they write the same totals instead of adding to the stored one.
 */
export function bindFocusStorage(timer: FocusTimer, storage: GetStorage): { sync(): void } {
  /**
   * The totals are read before the session and written after it. A tab that looks halfway
   * through another tab's change then sees old totals with the new session. The other
   * way round, it would finish the old session again and count it twice.
   */
  const read = () => {
    const completed = readItem(storage, COMPLETED_KEY);
    const history = readItem(storage, HISTORY_KEY);
    return { completed, history, session: readItem(storage, SESSION_KEY) };
  };
  const current = () => ({
    completed: String(timer.state.completed),
    history: formatHistory(timer.state.history),
    session: JSON.stringify(timer.session),
  });

  let stored = read();
  let saved = current();
  const load = () => {
    timer.restore(parseSession(stored.session), parseCount(stored.completed), parseHistory(stored.history));
    saved = current();
  };
  load();

  let loading = false;
  timer.subscribe(() => {
    if (loading) return;
    const next = current();
    if (same(next, saved)) return;
    const previous = saved;
    saved = next;
    if (next.session !== previous.session) writeItem(storage, SESSION_KEY, next.session);
    if (next.completed !== previous.completed) writeItem(storage, COMPLETED_KEY, next.completed);
    if (next.history !== previous.history) writeItem(storage, HISTORY_KEY, next.history);
    stored = read();
  });

  return {
    /** Takes over what another tab has changed. Call it before every tick. */
    sync() {
      const found = read();
      if (same(found, stored)) return;
      stored = found;
      loading = true;
      load();
      loading = false;
    },
  };
}

type Texts = Record<'session' | 'completed' | 'history', string | null>;

const same = (a: Texts, b: Texts) =>
  a.session === b.session && a.completed === b.completed && a.history === b.history;

function parseCount(text: string | null): number {
  const count = Number(text);
  return Number.isSafeInteger(count) && count > 0 ? count : 0;
}

/** Only checks the types; the timer checks whether the values make sense. */
function parseSession(text: string | null): FocusSession {
  let data: Partial<Record<keyof FocusSession, unknown>> | null = null;
  try {
    data = JSON.parse(text ?? 'null');
  } catch {
    // Damaged: start idle.
  }
  const { phase, preset, custom, longBreak, endsAt, pausedMs } = data ?? {};
  if (phase !== 'idle' && phase !== 'focus' && phase !== 'break') return IDLE_SESSION;
  if (typeof preset !== 'number' || typeof pausedMs !== 'number') return IDLE_SESSION;
  if (typeof endsAt !== 'number' && endsAt !== null) return IDLE_SESSION;
  return { phase, preset, custom: parseLengths(custom), longBreak: longBreak === true, endsAt, pausedMs };
}

function parseLengths(data: unknown): Preset | null {
  const { focusMinutes, breakMinutes } = (data ?? {}) as Partial<Record<keyof Preset, unknown>>;
  if (typeof focusMinutes !== 'number' || typeof breakMinutes !== 'number') return null;
  return { focusMinutes, breakMinutes };
}
