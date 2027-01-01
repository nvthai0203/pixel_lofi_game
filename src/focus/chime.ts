import type { Chime, MusicPlayer } from '../audio/MusicPlayer';
import type { FocusTimer } from './FocusTimer';

/** Rings a bell at the end of every focus session and break. */
export function bindChime(timer: FocusTimer, music: MusicPlayer): void {
  let endsAt: number | null = null;
  let chime: Chime | null = null;
  timer.subscribe((state) => {
    if (state.endsAt === endsAt) return;
    // The phase that was running is over, or it was paused or dropped.
    if (endsAt !== null && Date.now() >= endsAt) chime?.ring();
    else chime?.cancel();
    endsAt = state.endsAt;
    chime = endsAt === null ? null : music.scheduleChime((endsAt - Date.now()) / 1000);
  });
}
