import { drawPortrait } from '../art/portraits';
import type { NeighbourId } from '../neighbours/people';
import { byId } from './dom';

export interface Speech {
  who: NeighbourId;
  name: string;
  text: string;
}

/** What a neighbour says, next to their face. A tap on it is the same as the button below. */
export function bindSpeech(onTap: () => void): (speech: Speech | null) => void {
  const box = byId('speech', HTMLDivElement);
  const face = byId('speech-face', HTMLCanvasElement).getContext('2d')!;
  const name = byId('speech-name', HTMLElement);
  const text = byId('speech-text', HTMLElement);
  box.addEventListener('click', onTap);
  return (speech) => {
    box.hidden = speech === null;
    if (!speech) return;
    drawPortrait(face, speech.who);
    name.textContent = speech.name[0]!.toUpperCase() + speech.name.slice(1);
    text.textContent = speech.text;
  };
}
