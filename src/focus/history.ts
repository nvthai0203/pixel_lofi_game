export interface DayTotal {
  sessions: number;
  minutes: number;
}

/** Finished focus sessions per day. Days without any are left out. */
export type History = Readonly<Record<string, DayTotal>>;

const NONE: DayTotal = { sessions: 0, minutes: 0 };

/** "2027-01-31" in the player's own time zone. */
export function dayKey(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** By calendar rather than by 24 hours, which would skip or repeat a day when clocks change. */
const daysBefore = (date: Date, days: number) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate() - days);

/** A session belongs to the day on which it ended. */
export function addSession(history: History, endedAt: number, minutes: number): History {
  const key = dayKey(new Date(endedAt));
  const day = history[key] ?? NONE;
  return { ...history, [key]: { sessions: day.sessions + 1, minutes: day.minutes + minutes } };
}

/** Sessions that ended on the day of `time`. */
export function sessionsOn(history: History, time: number): number {
  return (history[dayKey(new Date(time))] ?? NONE).sessions;
}

/** The last `count` days including today, oldest first. */
export function lastDays(history: History, today: Date, count: number): (DayTotal & { date: Date })[] {
  return Array.from({ length: count }, (_, i) => {
    const date = daysBefore(today, count - 1 - i);
    return { date, ...(history[dayKey(date)] ?? NONE) };
  });
}

/** Days in a row with a finished session. Today only counts once it has one, but breaks nothing. */
export function streak(history: History, today: Date): number {
  const active = (days: number) => dayKey(daysBefore(today, days)) in history;
  const first = active(0) ? 0 : 1;
  let end = first;
  while (active(end)) end++;
  return end - first;
}

/** Short form for storage: {"2027-01-31":[sessions,minutes]}. */
export function formatHistory(history: History): string {
  return JSON.stringify(
    Object.fromEntries(Object.entries(history).map(([key, { sessions, minutes }]) => [key, [sessions, minutes]])),
  );
}

/** Leaves out every day that is damaged. */
export function parseHistory(text: string | null): History {
  let data: unknown = null;
  try {
    data = JSON.parse(text ?? 'null');
  } catch {
    // Damaged: start empty.
  }
  if (typeof data !== 'object' || data === null) return {};
  const valid = (n: unknown): n is number => Number.isSafeInteger(n) && (n as number) > 0;
  const days: Record<string, DayTotal> = {};
  for (const [key, value] of Object.entries(data)) {
    if (!/^\d{4}-\d\d-\d\d$/.test(key) || !Array.isArray(value)) continue;
    const [sessions, minutes]: unknown[] = value;
    if (valid(sessions) && valid(minutes)) days[key] = { sessions, minutes };
  }
  return days;
}
