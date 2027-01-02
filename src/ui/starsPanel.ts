import { STAR_ICON, starIconPainter } from '../art/roof';
import { paint } from '../art/room';
import { CONSTELLATIONS, seasonsText } from '../stars/constellations';
import type { Stargazing } from '../stars/Stargazing';
import { showBook } from './book';
import { byId } from './dom';
import { bindPanel } from './panel';

/** The book of everything that was found in the night sky. */
export function bindStarsPanel(stars: Stargazing): void {
  bindPanel('stars');
  const total = byId('stars-count', HTMLElement);
  const wishes = byId('stars-wishes', HTMLElement);
  const list = byId('stars-list', HTMLUListElement);
  stars.subscribe(() => {
    wishes.textContent = `Số lần ước dưới sao băng: ${stars.save.wishes}`;
    showBook(
      total,
      list,
      CONSTELLATIONS.map((constellation) => {
        const found = stars.has(constellation.id);
        const icon = document.createElement('canvas');
        const { w, h } = STAR_ICON;
        Object.assign(icon, { width: w, height: h });
        paint(icon.getContext('2d')!, starIconPainter(constellation, found), w, h);
        const { name, story } = constellation;
        return { icon, name, count: found ? 1 : 0, when: found ? story : seasonsText(constellation) };
      }),
    );
  });
}
