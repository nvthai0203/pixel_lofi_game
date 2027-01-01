import { readItem, writeItem, type GetStorage } from '../storage';
import type { Outfit, OutfitSave } from './Outfit';
import { PARTS } from './styles';

export const OUTFIT_KEY = 'pixel-lofi:outfit';

/** Remembers in this browser what the player wears. */
export function bindOutfitStorage(outfit: Outfit, storage: GetStorage): { reload(): void } {
  let saved = outfit.save;
  /** Takes over what is saved, which another tab may have changed. */
  const reload = () => {
    saved = parse(readItem(storage, OUTFIT_KEY));
    outfit.restore(saved);
  };
  reload();
  outfit.subscribe(() => {
    const { save } = outfit;
    if (save === saved) return;
    saved = save;
    writeItem(storage, OUTFIT_KEY, JSON.stringify(save));
  });
  return { reload };
}

/** Parts that are damaged are left out. */
function parse(text: string | null): OutfitSave {
  let data: Record<string, unknown> | null = null;
  try {
    data = JSON.parse(text ?? 'null');
  } catch {
    // Damaged: back to the usual clothes.
  }
  const save: OutfitSave = {};
  for (const part of PARTS) {
    const id = data?.[part];
    if (typeof id === 'string') save[part] = id;
  }
  return save;
}
