import { FISH_PICTURES, shadowOf } from '../art/fish';
import { drawMap } from '../art/person';
import { FISH_KINDS } from '../fishing/fish';
import type { Fishing } from '../fishing/Fishing';
import { byId } from './dom';
import { bindPanel } from './panel';

const capital = (text: string) => text[0]!.toUpperCase() + text.slice(1);

/** The book of everything that was caught in the river. */
export function bindFishPanel(fishing: Fishing): void {
  bindPanel('fish');
  const count = byId('fish-count', HTMLElement);
  const list = byId('fish-list', HTMLUListElement);

  fishing.subscribe(() => {
    count.textContent = `${FISH_KINDS.filter(({ id }) => fishing.count(id) > 0).length}/${FISH_KINDS.length}`;
    list.replaceChildren(
      ...FISH_KINDS.map(({ id, name, when, coins }) => {
        const caught = fishing.count(id);
        const { map, colors } = caught > 0 ? FISH_PICTURES[id] : shadowOf(FISH_PICTURES[id]);
        const icon = document.createElement('canvas');
        icon.width = map[0]!.length;
        icon.height = map.length;
        icon.setAttribute('aria-hidden', 'true');
        drawMap(icon.getContext('2d')!, map, 0, 0, colors);
        const title = document.createElement('span');
        title.textContent = caught > 0 ? `${capital(name)} x${caught}` : 'Chưa gặp';
        const hint = document.createElement('small');
        hint.textContent = caught > 0 ? `${when}. ${coins} xu` : when;
        const item = document.createElement('li');
        item.classList.toggle('is-unknown', caught === 0);
        item.append(icon, title, hint);
        return item;
      }),
    );
  });
}
