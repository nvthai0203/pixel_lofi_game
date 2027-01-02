import { CAFE_AMBIENT, cafeViewPainter } from '../art/cafe';
import { cafeSounds, type Soundscape } from '../audio/soundscape';
import {
  BACK_CUP_SPOT,
  BARISTA,
  BEHIND_CAFE_BACK_CHAIR,
  BEHIND_CAFE_CHAIR,
  CAFE_BACK_SEAT,
  CAFE_DOORMAT,
  CAFE_ENTRANCE,
  CAFE_FLOOR,
  CAFE_FURNITURE,
  CAFE_INTERACTABLES,
  CAFE_LIGHTS,
  CAFE_RUGS,
  CAFE_SEAT,
  CAFE_SOLIDS,
  CAFE_WIDTH,
  CAFE_WINDOWS,
  CUP_SPOT,
  FRIENDS,
  GUEST_AT_BAR,
  GUEST_AT_TABLE,
  GUEST_IN_BACK,
  PIANO_SEAT,
  SOFA_SEAT,
  type CafeInteractableId,
} from '../world/cafe';
import type { Point } from '../world/geometry';
import { InteriorScene, type Interior } from './InteriorScene';
import type { SceneOptions } from './WalkScene';

const F = CAFE_FURNITURE;

const INTERIOR: Interior<CafeInteractableId> = {
  floor: CAFE_FLOOR,
  entrance: CAFE_ENTRANCE,
  doormat: CAFE_DOORMAT,
  width: CAFE_WIDTH,
  rugs: CAFE_RUGS,
  windows: CAFE_WINDOWS,
  sunTop: 104,
  view: cafeViewPainter,
  furniture: [
    ['cafe-counter', F.counter],
    ['cafe-bar', F.bar],
    ['chair', F.guestChair],
    ['chair', F.ownChair],
    ['chair', F.spareChair],
    ['cafe-sofa', F.sofa],
    ['cafeTable', F.guestTable],
    ['cafeTable', F.freeTable],
    ['plant', F.plant],
    ['whiteCat', F.cat],
    ['game-shelf', F.shelf],
    ['cafe-back-bar', F.backBar],
    ['chair', F.backFreeChair],
    ['chair', F.backOwnChair],
    ['chair', F.backGuestChair],
    ['piano', F.piano],
    ['piano-stool', F.stool],
    ['plant', F.cornerPlant],
    ['friends-table', F.friendsTable],
    ['cafe-tree', F.tree],
    ['cafeTable', F.backFreeTable],
    ['plant', F.backPlant],
  ],
  solids: CAFE_SOLIDS,
  interactables: CAFE_INTERACTABLES,
  work: {
    table: { chair: F.ownChair, seat: CAFE_SEAT, behind: BEHIND_CAFE_CHAIR, table: F.bar, treatSpot: CUP_SPOT },
    backTable: {
      chair: F.backOwnChair,
      seat: CAFE_BACK_SEAT,
      behind: BEHIND_CAFE_BACK_CHAIR,
      table: F.backBar,
      treatSpot: BACK_CUP_SPOT,
    },
  },
  treat: { id: 'coffee', icon: 'cup' },
  ambient: CAFE_AMBIENT,
  lights: CAFE_LIGHTS,
};

export class CafeScene extends InteriorScene<CafeInteractableId> {
  protected override readonly seats = { sofa: SOFA_SEAT, piano: PIANO_SEAT };

  /** The phrase on the piano that can be heard now, and when to go on with the next. */
  private playing: { stop: () => void; until: number } | null = null;
  private phrase = 0;

  constructor(options: SceneOptions) {
    super('cafe', options, INTERIOR);
  }

  override update(time: number, delta: number): void {
    super.update(time, delta);
    const atPiano = this.resting && this.chosenSeat === 'piano' && !this.leaving;
    if (!atPiano) {
      this.playing?.stop();
      this.playing = null;
    } else if (!this.playing || time >= this.playing.until) {
      const { seconds, stop } = this.options.music.playPhrase(this.phrase++, 'piano');
      this.playing = { stop, until: time + seconds * 1000 };
    }
  }

  protected override sitOn(id: CafeInteractableId, seat: Point): void {
    if (id === 'piano') this.player.sit(seat);
    else super.sitOn(id, seat);
  }

  protected sounds(): Soundscape {
    return cafeSounds();
  }

  protected labelFor(id: CafeInteractableId): string {
    switch (id) {
      case 'linh':
        return this.talkLabel('linh');
      case 'table':
      case 'backTable':
        return this.workLabel;
      case 'counter':
        return this.treatLabel('coffee');
      case 'sofa':
        return 'Ngồi nghỉ';
      case 'cat':
        return 'Vuốt ve mèo trắng';
      case 'piano':
        return 'Chơi piano';
      case 'friends':
        return 'Chào hai người bạn';
      case 'door':
        return 'Ra phố';
    }
  }

  protected use(id: CafeInteractableId): void {
    switch (id) {
      case 'linh':
        this.talkTo('linh', id);
        return;
      case 'table':
      case 'backTable':
        this.options.focus.toggle();
        return;
      case 'counter':
        this.buyTreat('coffee', 'cup', { x: BARISTA.x, y: BARISTA.y - 30, w: 0, h: 0 });
        return;
      case 'sofa':
      case 'piano':
        this.takeSeat(id);
        return;
      case 'friends':
        for (const { x, y } of FRIENDS) this.floatUp('bubble', { x, y: y - 30, w: 0, h: 0 }, 1);
        return;
      case 'cat':
        this.floatUp('heart', F.cat, 4);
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
    this.addNeighbour('linh', 'barista', BARISTA);
    this.addPerson('passerby-0', GUEST_IN_BACK, 'up-idle').play({ key: 'passerby-0-typing', startFrame: 1 });
    FRIENDS.forEach((at, i) => this.addPerson(`friend-${i}`, at, 'resting-idle'));
    let speaker = 0;
    this.time.addEvent({
      delay: 4100,
      loop: true,
      callback: () => {
        const { x, y } = FRIENDS[speaker++ % FRIENDS.length]!;
        this.floatUp('bubble', { x, y: y - 30, w: 0, h: 0 }, 0);
      },
    });
    this.time.addEvent({
      delay: 620,
      loop: true,
      callback: () => this.playing && this.floatUp('note', { ...F.piano, h: 0 }, 20),
    });

    this.time.addEvent({
      delay: 1700,
      loop: true,
      callback: () => {
        this.floatUp('steam', { x: 24, y: 48, w: 0, h: 0 }, 3);
        if (this.treat?.visible) this.floatUp('steam', { x: this.treat.x + 3, y: this.treat.y - 3, w: 0, h: 0 }, 0);
      },
    });
    this.time.addEvent({ delay: 3100, loop: true, callback: () => this.floatUp('snore', F.cat, 2) });
  }
}
