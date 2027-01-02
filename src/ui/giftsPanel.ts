import { shadowOf } from '../art/fish';
import { GIFT_PICTURES } from '../art/gifts';
import { drawMap } from '../art/person';
import type { CatGifts } from '../pets/CatGifts';
import { GIFTS } from '../pets/giftKinds';
import { showBook } from './book';
import { byId } from './dom';
import { bindPanel } from './panel';

/** The collection of everything the cats have brought home. */
export function bindGiftsPanel(gifts: CatGifts): void {
  bindPanel('gifts');
  const total = byId('gifts-count', HTMLElement);
  const list = byId('gifts-list', HTMLUListElement);
  gifts.subscribe(() =>
    showBook(
      total,
      list,
      GIFTS.map((kind) => {
        const count = gifts.count(kind.id);
        const { map, colors } = count > 0 ? GIFT_PICTURES[kind.id] : shadowOf(GIFT_PICTURES[kind.id]);
        const icon = document.createElement('canvas');
        // Room around it, so that they all appear in the same size.
        icon.width = 16;
        icon.height = 12;
        drawMap(icon.getContext('2d')!, map, Math.floor((16 - map[0]!.length) / 2), 12 - map.length, colors);
        return { ...kind, icon, count };
      }),
    ),
  );
}
