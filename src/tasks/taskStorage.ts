import { readItem, writeItem, type GetStorage } from '../storage';
import { MAX_LENGTH, MAX_TASKS, type Task, type Tasks, type TasksSave } from './Tasks';

export const TASKS_KEY = 'pixel-lofi:tasks';

/** Remembers the list in this browser. */
export function bindTaskStorage(tasks: Tasks, storage: GetStorage): { reload(): void } {
  let saved: TasksSave;
  /** Takes over what is saved, which another tab may have changed. */
  const reload = () => {
    saved = parse(readItem(storage, TASKS_KEY));
    tasks.restore(saved);
    saved = tasks.save;
  };
  reload();
  tasks.subscribe(({ save }) => {
    if (save === saved) return;
    saved = save;
    writeItem(storage, TASKS_KEY, JSON.stringify(save));
  });
  return { reload };
}

const isCount = (value: unknown): value is number => Number.isSafeInteger(value) && (value as number) >= 0;

function parseTask(data: Partial<Record<keyof Task, unknown>> | null): Task[] {
  const { id, text, sessions, doneOn } = data ?? {};
  if (!isCount(id) || typeof text !== 'string' || !text.trim()) return [];
  return [
    {
      id,
      text: text.slice(0, MAX_LENGTH),
      sessions: isCount(sessions) ? sessions : 0,
      doneOn: typeof doneOn === 'string' ? doneOn : null,
    },
  ];
}

/** Keeps every task that is still readable. */
function parse(text: string | null): TasksSave {
  let data: Partial<Record<keyof TasksSave, unknown>> | null = null;
  try {
    data = JSON.parse(text ?? 'null');
  } catch {
    // Damaged: start with an empty list.
  }
  const list: Task[] = Array.isArray(data?.list) ? data.list.flatMap(parseTask).slice(0, MAX_TASKS) : [];
  const unique = list.filter((task, i) => list.findIndex((other) => other.id === task.id) === i);
  const open = unique.filter((task) => task.doneOn === null);
  return {
    list: unique,
    current: (open.find((task) => task.id === data?.current) ?? open[0])?.id ?? null,
    counted: isCount(data?.counted) ? data.counted : null,
  };
}
