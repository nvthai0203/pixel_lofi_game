import { readItem, writeItem, type GetStorage } from '../storage';
import { DECORATIONS } from '../world/decorations';
import type { Decor, DecorSave } from './Decor';

export const DECOR_KEY = 'pixel-lofi:decor';

/** Remembers in this browser which decorations are put away and which were seen. */
export function bindDecorStorage(decor: Decor, storage: GetStorage): { reload(): void } {
  let saved = '';
  /** Takes over the saved choice, which another tab may have changed. */
  const reload = () => {
    const save = parse(readItem(storage, DECOR_KEY));
    saved = JSON.stringify(save);
    decor.restore(save);
  };
  reload();
  decor.subscribe(() => {
    const next = JSON.stringify(decor.save);
    if (next === saved) return;
    saved = next;
    writeItem(storage, DECOR_KEY, next);
  });
  return { reload };
}

/** Anything unusable in the saved text falls back to "everything shown, nothing seen". */
function parse(text: string | null): DecorSave {
  let data: Partial<Record<keyof DecorSave, unknown>> | null = null;
  try {
    data = JSON.parse(text ?? 'null');
  } catch {
    // Damaged: use the defaults.
  }
  const hidden: unknown[] = Array.isArray(data?.hidden) ? data.hidden : [];
  return {
    hidden: DECORATIONS.map((d) => d.id).filter((id) => hidden.includes(id)),
    seen: typeof data?.seen === 'number' ? data.seen : 0,
  };
}
