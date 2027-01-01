import { CAFE_AMBIENT, cafeViewPainter } from '../art/cafe';
import { cafeSounds, type Soundscape } from '../audio/soundscape';
import {
  BARISTA,
  BEHIND_CAFE_CHAIR,
  CAFE_DOORMAT,
  CAFE_ENTRANCE,
  CAFE_FLOOR,
  CAFE_FURNITURE,
  CAFE_INTERACTABLES,
  CAFE_LIGHTS,
  CAFE_RUG,
  CAFE_SEAT,
  CAFE_SOLIDS,
  CAFE_WINDOW,
  CUP_SPOT,
  GUEST_AT_BAR,
  GUEST_AT_TABLE,
  SOFA_SEAT,
  type CafeInteractableId,
} from '../world/cafe';
import { InteriorScene, type Interior } from './InteriorScene';
import type { SceneOptions } from './WalkScene';

const { counter, bar, guestChair, ownChair, spareChair, sofa, guestTable, freeTable, plant, cat } = CAFE_FURNITURE;

const INTERIOR: Interior<CafeInteractableId> = {
  floor: CAFE_FLOOR,
  entrance: CAFE_ENTRANCE,
  doormat: CAFE_DOORMAT,
  rug: CAFE_RUG,
  window: CAFE_WINDOW,
  panes: 3,
  sunTop: 104,
  view: cafeViewPainter,
  furniture: [
    ['cafe-counter', counter],
    ['cafe-bar', bar],
    ['chair', guestChair],
    ['chair', ownChair],
    ['chair', spareChair],
    ['cafe-sofa', sofa],
    ['cafeTable', guestTable],
    ['cafeTable', freeTable],
    ['plant', plant],
    ['whiteCat', cat],
  ],
  solids: CAFE_SOLIDS,
  interactables: CAFE_INTERACTABLES,
  work: { id: 'table', chair: ownChair, seat: CAFE_SEAT, behind: BEHIND_CAFE_CHAIR },
  treat: { id: 'coffee', icon: 'cup', spot: CUP_SPOT, on: bar },
  ambient: CAFE_AMBIENT,
  lights: CAFE_LIGHTS,
};

export class CafeScene extends InteriorScene<CafeInteractableId> {
  protected override readonly seats = { sofa: SOFA_SEAT };

  constructor(options: SceneOptions) {
    super('cafe', options, INTERIOR);
  }

  protected sounds(): Soundscape {
    return cafeSounds();
  }

  protected labelFor(id: CafeInteractableId): string {
    switch (id) {
      case 'table':
        return this.workLabel;
      case 'counter':
        return this.treatLabel('coffee');
      case 'sofa':
        return 'Ngồi nghỉ';
      case 'cat':
        return 'Vuốt ve mèo trắng';
      case 'door':
        return 'Ra phố';
    }
  }

  protected use(id: CafeInteractableId): void {
    switch (id) {
      case 'table':
        this.options.focus.toggle();
        return;
      case 'counter':
        this.buyTreat('coffee', 'cup', { x: BARISTA.x, y: BARISTA.y - 30, w: 0, h: 0 });
        return;
      case 'sofa':
        this.takeSeat(id);
        return;
      case 'cat':
        this.floatUp('heart', cat, 4);
        this.purr();
        return;
      case 'door':
        this.leaveTo('street');
        return;
    }
  }

  protected furnish(): void {
    this.addPerson('passerby-1', GUEST_AT_BAR, 'up-idle').play('passerby-1-typing');
    this.addPerson('passerby-2', GUEST_AT_TABLE, 'resting-idle');
    this.addStaff('barista', BARISTA);

    this.time.addEvent({
      delay: 1700,
      loop: true,
      callback: () => {
        this.floatUp('steam', { x: 24, y: 48, w: 0, h: 0 }, 3);
        if (this.treat?.visible) this.floatUp('steam', { x: CUP_SPOT.x + 3, y: CUP_SPOT.y - 3, w: 0, h: 0 }, 0);
      },
    });
    this.time.addEvent({ delay: 3100, loop: true, callback: () => this.floatUp('snore', cat, 2) });
  }
}
