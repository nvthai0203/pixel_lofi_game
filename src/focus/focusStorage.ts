import { readItem, writeItem, type GetStorage } from '../storage';
import { IDLE_SESSION, type FocusSession, type FocusTimer } from './FocusTimer';

/** Prefixed, because sites on a shared host (GitHub Pages) also share their storage. */
export const COMPLETED_KEY = 'pixel-lofi:completed-sessions';
export const SESSION_KEY = 'pixel-lofi:session';

/**
 * Keeps the current session and the number of finished ones in this browser. All open
 * tabs share one timer. Each works out the end of a session by itself, and they agree
 * because they write the same totals instead of adding to the stored one.
 */
export function bindFocusStorage(timer: FocusTimer, storage: GetStorage): { sync(): void } {
  /**
   * The count is read before the session and written after it. A tab that looks halfway
   * through another tab's change then sees the old count with the new session. The other
   * way round, it would finish the old session again and count it twice.
   */
  const read = () => {
    const completed = readItem(storage, COMPLETED_KEY);
    return { completed, session: readItem(storage, SESSION_KEY) };
  };
  const current = () => ({
    completed: String(timer.state.completed),
    session: JSON.stringify(timer.session),
  });

  let stored = read();
  let saved = current();
  const load = () => {
    timer.restore(parseSession(stored.session), parseCount(stored.completed));
    saved = current();
  };
  load();

  let loading = false;
  timer.subscribe(() => {
    if (loading) return;
    const next = current();
    const { session, completed } = saved;
    if (next.session === session && next.completed === completed) return;
    saved = next;
    if (next.session !== session) writeItem(storage, SESSION_KEY, next.session);
    if (next.completed !== completed) writeItem(storage, COMPLETED_KEY, next.completed);
    stored = read();
  });

  return {
    /** Takes over what another tab has changed. Call it before every tick. */
    sync() {
      const found = read();
      if (found.session === stored.session && found.completed === stored.completed) return;
      stored = found;
      loading = true;
      load();
      loading = false;
    },
  };
}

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
  const { phase, preset, endsAt, pausedMs } = data ?? {};
  if (phase !== 'idle' && phase !== 'focus' && phase !== 'break') return IDLE_SESSION;
  if (typeof preset !== 'number' || typeof pausedMs !== 'number') return IDLE_SESSION;
  if (typeof endsAt !== 'number' && endsAt !== null) return IDLE_SESSION;
  return { phase, preset, endsAt, pausedMs };
}
