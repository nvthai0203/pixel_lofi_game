import { readItem, writeItem, type GetStorage } from '../storage';
import type { MusicPlayer, MusicSettings } from './MusicPlayer';

export const MUSIC_KEY = 'pixel-lofi:music';

/**
 * Remembers the volumes and the chosen track in this browser. Tabs already open keep their
 * own settings, so that turning one down does not change what another one is playing.
 */
export function bindMusicStorage(music: MusicPlayer, storage: GetStorage): void {
  music.restore(parse(readItem(storage, MUSIC_KEY)));
  let saved = JSON.stringify(music.settings);
  music.subscribe(() => {
    const next = JSON.stringify(music.settings);
    if (next === saved) return;
    saved = next;
    writeItem(storage, MUSIC_KEY, next);
  });
}

/** Keeps what is usable; the player has defaults for the rest. */
function parse(text: string | null): Partial<MusicSettings> {
  let data: Partial<Record<keyof MusicSettings, unknown>> | null = null;
  try {
    data = JSON.parse(text ?? 'null');
  } catch {
    // Damaged: use the defaults.
  }
  const { volume, rain, ambience, track, radio } = data ?? {};
  return {
    ...(typeof volume === 'number' && { volume }),
    ...(typeof rain === 'number' && { rain }),
    ...(typeof ambience === 'number' && { ambience }),
    ...(typeof track === 'string' && { track }),
    ...(typeof radio === 'boolean' && { radio }),
  };
}
