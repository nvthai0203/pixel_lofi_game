import type { MusicPlayer } from '../audio/MusicPlayer';
import { CASSETTE, cassetteColors } from '../art/cassette';
import { shadowOf } from '../art/fish';
import { drawMap } from '../art/person';
import { TAPES } from '../tapes/tapeKinds';
import type { Tapes } from '../tapes/Tapes';
import { byId } from './dom';
import { bindPanel } from './panel';

/** The cassettes that were found, each with a button to listen to it. */
export function bindTapesPanel(tapes: Tapes, music: MusicPlayer): void {
  bindPanel('tapes');
  const total = byId('tapes-count', HTMLElement);
  const hint = byId('tapes-hint', HTMLParagraphElement);
  const list = byId('tapes-list', HTMLUListElement);
  /** A change of the sessions alone must not take the focus off a button. */
  let shown: unknown;
  tapes.subscribe(({ found, lost, save }) => {
    hint.textContent = lost
      ? `Nghe nói có một cuộn ở ${lost.where}.`
      : found.length < TAPES.length
        ? 'Xong thêm một phiên tập trung thì có cuộn tiếp theo.'
        : 'Bạn đã tìm đủ cả bộ rồi!';
    if (save.found === shown) return;
    shown = save.found;
    total.textContent = `${found.length}/${TAPES.length}`;
    list.replaceChildren(
      ...TAPES.map((tape) => {
        const isFound = save.found.includes(tape.id);
        const picture = { map: CASSETTE, colors: cassetteColors(tape) };
        const { map, colors } = isFound ? picture : shadowOf(picture);
        const icon = document.createElement('canvas');
        icon.width = 15;
        icon.height = 11;
        icon.setAttribute('aria-hidden', 'true');
        drawMap(icon.getContext('2d')!, map, 1, 1, colors);
        const title = document.createElement('span');
        title.textContent = isFound ? tape.track.title : 'Chưa tìm thấy';
        const item = document.createElement('li');
        item.classList.toggle('is-unknown', !isFound);
        item.append(icon, title);
        if (isFound) {
          const play = document.createElement('button');
          play.type = 'button';
          play.textContent = 'Nghe';
          play.setAttribute('aria-label', `Nghe ${tape.track.title}`);
          play.addEventListener('click', () => music.playTrack(tape.track));
          item.append(play);
        }
        return item;
      }),
    );
  });
}
