import { cafeViewPainter } from '../art/cafe';
import { PHO_AMBIENT } from '../art/phoShop';
import { phoSounds, type Soundscape } from '../audio/soundscape';
import {
  BEHIND_PHO_STOOL,
  BOWL_SPOT,
  COOK,
  FAN_X,
  GUEST_AT_WINDOW,
  GUESTS_AT_TABLES,
  PHO_DOORMAT,
  PHO_ENTRANCE,
  PHO_FLOOR,
  PHO_FURNITURE,
  PHO_INTERACTABLES,
  PHO_LIGHTS,
  PHO_SEAT,
  PHO_SOLIDS,
  PHO_WINDOWS,
  POTS,
  type PhoInteractableId,
} from '../world/phoShop';
import { DEPTH, InteriorScene, type Interior } from './InteriorScene';
import type { SceneOptions } from './WalkScene';

const { table, guestStool, ownChair, fridge, kitchen, leftTable, rightTable, plant } = PHO_FURNITURE;

const INTERIOR: Interior<PhoInteractableId> = {
  floor: PHO_FLOOR,
  entrance: PHO_ENTRANCE,
  doormat: PHO_DOORMAT,
  windows: PHO_WINDOWS,
  sunTop: 104,
  view: cafeViewPainter,
  furniture: [
    ['pho-table', table],
    ['stool', guestStool],
    ['stool', ownChair],
    ['pho-fridge', fridge],
    ['pho-kitchen', kitchen],
    ['pho-small-table', leftTable],
    ['pho-small-table', rightTable],
    ['plant', plant],
  ],
  solids: PHO_SOLIDS,
  interactables: PHO_INTERACTABLES,
  work: { table: { chair: ownChair, seat: PHO_SEAT, behind: BEHIND_PHO_STOOL, table, treatSpot: BOWL_SPOT } },
  treat: { id: 'pho', icon: 'bowl' },
  ambient: PHO_AMBIENT,
  lights: PHO_LIGHTS,
};

export class PhoScene extends InteriorScene<PhoInteractableId> {
  constructor(options: SceneOptions) {
    super('pho', options, INTERIOR);
  }

  protected sounds(): Soundscape {
    return phoSounds();
  }

  protected labelFor(id: PhoInteractableId): string {
    switch (id) {
      case 'tu':
        return this.talkLabel('tu');
      case 'table':
        return this.workLabel;
      case 'kitchen':
        return this.treatLabel('pho');
      case 'fridge':
        return 'Uống trà đá (miễn phí)';
      case 'guests':
        return 'Chào mọi người';
      case 'door':
        return 'Ra phố';
    }
  }

  protected use(id: PhoInteractableId): void {
    switch (id) {
      case 'tu':
        this.talkTo('tu', id);
        return;
      case 'table':
        this.options.focus.toggle();
        return;
      case 'kitchen':
        this.buyTreat('pho', 'bowl', { x: COOK.x, y: COOK.y - 30, w: 0, h: 0 });
        return;
      case 'fridge':
        this.floatUp('tea', { x: this.player.x, y: this.player.y - 32, w: 0, h: 0 }, 1);
        return;
      case 'guests':
        this.talk(0);
        this.talk(1);
        return;
      case 'door':
        this.leaveTo('street');
        return;
    }
  }

  protected furnish(): void {
    this.addPerson('passerby-2', GUEST_AT_WINDOW, 'typing-idle');
    GUESTS_AT_TABLES.forEach((at, i) => this.addPerson(`colleague-${[3, 1, 0][i]!}`, at, 'resting-idle'));
    this.addNeighbour('tu', 'cook', COOK);

    const fan = this.add.image(FAN_X + 1, 9, 'fan-0').setDepth(DEPTH.wall);
    this.time.addEvent({
      delay: 110,
      loop: true,
      callback: () => fan.setTexture(fan.texture.key === 'fan-0' ? 'fan-1' : 'fan-0'),
    });
    let pot = 0;
    this.time.addEvent({
      delay: 650,
      loop: true,
      callback: () => this.floatUp('steam', { ...POTS[pot++ % POTS.length]!, w: 0, h: 0 }, 5),
    });
    this.time.addEvent({
      delay: 1700,
      loop: true,
      callback: () => {
        if (this.treat?.visible) this.floatUp('steam', { x: BOWL_SPOT.x + 5, y: BOWL_SPOT.y - 2, w: 0, h: 0 }, 1);
      },
    });
    let speaker = 0;
    this.time.addEvent({ delay: 4100, loop: true, callback: () => this.talk(speaker++ % 2) });
  }

  private talk(guest: number): void {
    const { x, y } = GUESTS_AT_TABLES[guest]!;
    this.floatUp('bubble', { x, y: y - 30, w: 0, h: 0 }, 1);
  }
}
