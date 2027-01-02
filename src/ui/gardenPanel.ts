import { PLANT_SIZE, plantPainter } from '../art/plants';
import { paint } from '../art/room';
import type { Garden } from '../garden/Garden';
import { PLANT_KINDS } from '../garden/plants';
import { showBook } from './book';
import { byId } from './dom';
import { bindPanel } from './panel';

/** The book of everything that was grown on the window sill. */
export function bindGardenPanel(garden: Garden): void {
  bindPanel('garden');
  const total = byId('garden-count', HTMLElement);
  const list = byId('garden-list', HTMLUListElement);
  garden.subscribe(() =>
    showBook(
      total,
      list,
      PLANT_KINDS.map((kind) => {
        const count = garden.count(kind.id);
        const icon = document.createElement('canvas');
        const { w, h } = PLANT_SIZE;
        Object.assign(icon, { width: w, height: h });
        const context = icon.getContext('2d')!;
        paint(context, plantPainter(kind.id), w, h);
        if (count === 0) {
          // Only its shadow.
          context.globalCompositeOperation = 'source-in';
          context.fillStyle = '#3d3157';
          context.fillRect(0, 0, w, h);
        }
        return { ...kind, icon, count };
      }),
    ),
  );
}
