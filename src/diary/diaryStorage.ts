import { readItem, writeItem, type GetStorage } from '../storage';
import { MAX_LENGTH } from '../tasks/Tasks';
import { MAX_DAYS, MAX_DONE, type Diary, type DiarySave } from './Diary';

export const DIARY_KEY = 'pixel-lofi:diary';
/** Far more than there are things to do in a day. */
const MAX_MARKS = 200;

/** Keeps the diary in this browser. */
export function bindDiaryStorage(diary: Diary, storage: GetStorage): { reload(): void } {
  let saved = diary.save;
  /** Takes over what is saved, which another tab may have changed. */
  const reload = () => {
    saved = parse(readItem(storage, DIARY_KEY));
    diary.restore(saved);
  };
  reload();
  diary.subscribe(({ save }) => {
    if (save === saved) return;
    saved = save;
    writeItem(storage, DIARY_KEY, JSON.stringify(save));
  });
  return { reload };
}

const strings = (value: unknown, most: number, length: number): string[] =>
  Array.isArray(value)
    ? [...new Set(value.filter((text): text is string => typeof text === 'string' && text.length <= length))].slice(0, most)
    : [];

/** Days that are damaged are left out. */
function parse(text: string | null): DiarySave {
  let data: unknown = null;
  try {
    data = JSON.parse(text ?? 'null');
  } catch {
    // Damaged: start with an empty book.
  }
  if (typeof data !== 'object' || data === null || Array.isArray(data)) return {};
  const days = Object.entries(data as Record<string, unknown>)
    .filter(([day, entry]) => /^\d{4}-\d\d-\d\d$/.test(day) && typeof entry === 'object' && entry !== null)
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .slice(-MAX_DAYS)
    .map(([day, entry]) => {
      const { marks, tasks } = entry as { marks?: unknown; tasks?: unknown };
      return [day, { marks: strings(marks, MAX_MARKS, 40), tasks: strings(tasks, MAX_DONE, MAX_LENGTH) }] as const;
    });
  return Object.fromEntries(days);
}
