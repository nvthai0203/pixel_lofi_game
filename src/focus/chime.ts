import type { Chime, MusicPlayer } from '../audio/MusicPlayer';
import type { FocusTimer } from './FocusTimer';

/**
 * Rings a bell at the end of every focus session and break. Browsers allow no sound before
 * the first tap or key press. Call `rebook` on it: a session restored from an earlier visit
 * may already be running, with its bell booked on an audio clock that stood still.
 */
export function bindChime(timer: FocusTimer, music: MusicPlayer): { rebook(): void } {
  let endsAt: number | null = null;
  let chime: Chime | null = null;
  const book = () => {
    chime = endsAt === null ? null : music.scheduleChime((endsAt - Date.now()) / 1000);
  };
  timer.subscribe((state) => {
    if (state.endsAt === endsAt) return;
    // The phase that was running is over, or it was paused or dropped.
    if (endsAt !== null && Date.now() >= endsAt) chime?.ring();
    else chime?.cancel();
    endsAt = state.endsAt;
    book();
  });
  return {
    rebook() {
      chime?.cancel();
      book();
    },
  };
}
