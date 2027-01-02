import { FISH_PICTURES, shadowOf } from '../art/fish';
import { drawMap } from '../art/person';
import { FISH_KINDS } from '../fishing/fish';
import type { Fishing } from '../fishing/Fishing';
import { showBook } from './book';
import { byId } from './dom';
import { bindPanel } from './panel';

/** The book of everything that was caught in the river. */
export function bindFishPanel(fishing: Fishing): void {
  bindPanel('fish');
  const total = byId('fish-count', HTMLElement);
  const list = byId('fish-list', HTMLUListElement);
  fishing.subscribe(() =>
    showBook(
      total,
      list,
      FISH_KINDS.map((kind) => {
        const count = fishing.count(kind.id);
        const { map, colors } = count > 0 ? FISH_PICTURES[kind.id] : shadowOf(FISH_PICTURES[kind.id]);
        const icon = document.createElement('canvas');
        icon.width = map[0]!.length;
        icon.height = map.length;
        drawMap(icon.getContext('2d')!, map, 0, 0, colors);
        return { ...kind, icon, count };
      }),
    ),
  );
}
