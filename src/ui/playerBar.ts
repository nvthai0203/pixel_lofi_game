import type { MusicPlayer, MusicState } from '../audio/MusicPlayer';
import { byId } from './dom';

/** Switches a button between play and pause. */
export function showPlaying(button: HTMLElement, { playing }: MusicState): void {
  button.classList.toggle('is-playing', playing);
  button.setAttribute('aria-label', playing ? 'Tạm dừng' : 'Phát nhạc');
}

/** Connects the HTML controls under the game to the music player. */
export function bindPlayerBar(music: MusicPlayer): void {
  const toggle = byId('toggle', HTMLButtonElement);
  const track = byId('track', HTMLParagraphElement);
  const volume = byId('volume', HTMLInputElement);
  const rain = byId('rain', HTMLInputElement);
  const ambience = byId('ambience', HTMLInputElement);

  toggle.addEventListener('click', () => music.toggle());
  byId('prev', HTMLButtonElement).addEventListener('click', () => music.skip(-1));
  byId('next', HTMLButtonElement).addEventListener('click', () => music.skip(1));
  volume.addEventListener('input', () => music.setVolume(volume.valueAsNumber / 100));
  rain.addEventListener('input', () => music.setRain(rain.valueAsNumber / 100));
  ambience.addEventListener('input', () => music.setAmbience(ambience.valueAsNumber / 100));

  music.subscribe((state) => {
    showPlaying(toggle, state);
    // Only touch the text when it changes, so screen readers don't repeat it.
    if (track.textContent !== state.track.title) track.textContent = state.track.title;
    volume.value = String(Math.round(state.volume * 100));
    rain.value = String(Math.round(state.rain * 100));
    ambience.value = String(Math.round(state.ambience * 100));
  });
}
