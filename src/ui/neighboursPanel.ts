import { drawPortrait, PORTRAIT } from '../art/portraits';
import type { Neighbours } from '../neighbours/Neighbours';
import { NEIGHBOURS, type Neighbour } from '../neighbours/people';
import { byId } from './dom';
import { bindPanel } from './panel';

/** The book of the neighbours, with every story they have told so far. */
export function bindNeighboursPanel(neighbours: Neighbours): void {
  bindPanel('neighbours');
  const total = byId('neighbours-count', HTMLElement);
  const list = byId('neighbours-list', HTMLUListElement);

  const entry = ({ id, name, where, stories }: Neighbour): HTMLLIElement => {
    const told = neighbours.told(id);
    const face = document.createElement('canvas');
    Object.assign(face, { width: PORTRAIT.w, height: PORTRAIT.h });
    face.setAttribute('aria-hidden', 'true');
    drawPortrait(face.getContext('2d')!, id, told > 0);
    const title = document.createElement('span');
    title.textContent = told > 0 ? name[0]!.toUpperCase() + name.slice(1) : 'Chưa quen';
    const note = document.createElement('small');
    note.textContent = told === 0 ? where : told < stories.length ? `Đã kể ${told}/${stories.length} chuyện` : 'Bạn thân';
    const item = document.createElement('li');
    item.classList.toggle('is-unknown', told === 0);
    item.append(face, title, note);
    for (const { title: heading, lines } of stories.slice(0, told)) {
      const summary = document.createElement('summary');
      summary.textContent = heading;
      const story = document.createElement('details');
      story.append(
        summary,
        ...lines.map((line) => {
          const paragraph = document.createElement('p');
          paragraph.textContent = line;
          return paragraph;
        }),
      );
      item.append(story);
    }
    return item;
  };

  let shown = '';
  neighbours.subscribe(({ friends }) => {
    // Everybody notes down each visit, but that does not change the book.
    const state = NEIGHBOURS.map(({ id }) => neighbours.told(id)).join();
    if (state === shown) return;
    shown = state;
    total.textContent = `${friends.length}/${NEIGHBOURS.length}`;
    list.replaceChildren(...NEIGHBOURS.map(entry));
  });
}
