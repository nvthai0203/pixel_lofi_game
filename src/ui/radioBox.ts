import type { MusicPlayer } from '../audio/MusicPlayer';
import { drawHost } from '../art/portraits';
import type { Radio } from '../radio/Radio';
import { HOSTS } from '../radio/script';
import { byId } from './dom';

/** The button of the radio, and what the host says. A tap on that skips it. */
export function bindRadio(radio: Radio, music: MusicPlayer): void {
  const toggle = byId('radio-toggle', HTMLButtonElement);
  toggle.addEventListener('click', () => music.setRadio(!music.state.radio));
  music.subscribe((state) => toggle.setAttribute('aria-pressed', String(state.radio)));

  const box = byId('radio', HTMLButtonElement);
  const face = byId('radio-face', HTMLCanvasElement).getContext('2d')!;
  const name = byId('radio-name', HTMLElement);
  const text = byId('radio-text', HTMLElement);
  box.addEventListener('click', () => radio.hush());
  radio.subscribe((line) => {
    box.hidden = line === null;
    if (!line) return;
    drawHost(face, line.host);
    name.textContent = HOSTS[line.host].name;
    text.textContent = line.text;
  });
}
