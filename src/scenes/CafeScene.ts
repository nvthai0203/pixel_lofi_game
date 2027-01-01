import Phaser from 'phaser';
import { CAFE_AMBIENT } from '../art/cafe';
import { glassArea } from '../art/room';
import {
  BARISTA,
  BEHIND_CAFE_CHAIR,
  CAFE_DOORMAT,
  CAFE_ENTRANCE,
  CAFE_FLOOR,
  CAFE_FURNITURE,
  CAFE_FURNITURE_IDS,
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
  type CafeFurnitureId,
  type CafeInteractableId,
} from '../world/cafe';
import type { Point } from '../world/geometry';
import { WalkMap } from '../world/path';
import type { PlaceKey, SceneOptions } from './WalkScene';
import { WindowRain } from './WindowRain';
import { WorkScene } from './WorkScene';

/** As in the room: standing things use the y of their base as depth. */
const DEPTH = { backdrop: -10, view: -9, rain: -8, wall: -7, rug: -6, light: 1000, effects: 1001 };

const TEXTURES: Record<CafeFurnitureId, string> = {
  counter: 'cafe-counter',
  bar: 'cafe-bar',
  guestChair: 'chair',
  ownChair: 'chair',
  spareChair: 'chair',
  sofa: 'cafe-sofa',
  guestTable: 'cafeTable',
  freeTable: 'cafeTable',
  plant: 'plant',
  cat: 'whiteCat',
};

export class CafeScene extends WorkScene<CafeInteractableId> {
  protected readonly walkMap = new WalkMap(CAFE_FLOOR, CAFE_SOLIDS);
  protected readonly interactables = CAFE_INTERACTABLES;
  protected readonly entranceFacing = 'up';
  protected readonly effectsDepth = DEPTH.effects;
  protected readonly workSeat = CAFE_SEAT;
  protected readonly behindChair = BEHIND_CAFE_CHAIR;
  protected override readonly seats = { sofa: SOFA_SEAT };

  private rain!: WindowRain;
  /** The player's coffee, on the table once it has been ordered. */
  private cup!: Phaser.GameObjects.Image;

  constructor(options: SceneOptions) {
    super('cafe', options);
  }

  create({ from }: { from: PlaceKey }): void {
    this.createCafe();
    this.createPlayer(CAFE_ENTRANCE, CAFE_FLOOR);
    const solids = CAFE_SOLIDS.map((solid) => this.addSolid(solid));
    this.chairBody = solids[CAFE_FURNITURE_IDS.indexOf('ownChair')]!.body as Phaser.Physics.Arcade.StaticBody;
    this.physics.add.collider(this.player, solids);
    this.unlockMusicOn(['table']);
    this.arrive(from);
  }

  override update(time: number, delta: number): void {
    super.update(time, delta);
    this.rain.update(delta);
  }

  protected override arrive(from: PlaceKey): void {
    this.cup.setVisible(false);
    super.arrive(from);
  }

  protected entranceFrom(): Point {
    return CAFE_ENTRANCE;
  }

  protected labelFor(id: CafeInteractableId): string {
    switch (id) {
      case 'table':
        return this.workLabel;
      case 'counter':
        return this.cup.visible ? 'Gọi thêm cà phê' : 'Gọi cà phê';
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
        this.cup.setVisible(true);
        this.floatUp('cup', { x: BARISTA.x, y: BARISTA.y - 30, w: 0, h: 0 }, 1);
        return;
      case 'sofa':
        this.takeSeat(id);
        return;
      case 'cat':
        this.floatUp('heart', CAFE_FURNITURE.cat, 4);
        return;
      case 'door':
        this.leaveTo('street');
        return;
    }
  }

  private createCafe(): void {
    const origin = { x: 0, y: 0 };
    const glass = glassArea(CAFE_WINDOW);

    this.addImage('cafe', origin, DEPTH.backdrop);
    this.addImage('cafe-view', glass, DEPTH.view);
    this.rain = new WindowRain(this, glass, DEPTH.rain, 34);
    this.addImage('cafe-window', CAFE_WINDOW, DEPTH.wall);
    this.addImage('cafe-rug', CAFE_RUG, DEPTH.rug);
    this.addImage('doormat', CAFE_DOORMAT, DEPTH.rug);
    for (const id of CAFE_FURNITURE_IDS) {
      const item = CAFE_FURNITURE[id];
      this.addImage(TEXTURES[id], item, item.y + item.h);
    }
    const { bar } = CAFE_FURNITURE;
    this.cup = this.addImage('cup', CUP_SPOT, bar.y + bar.h + 0.1).setVisible(false);
    this.createPeople();

    this.addLight('cafe-light', CAFE_AMBIENT, CAFE_LIGHTS, DEPTH.light);

    this.time.addEvent({
      delay: 1700,
      loop: true,
      callback: () => {
        this.floatUp('steam', { x: 24, y: 48, w: 0, h: 0 }, 3);
        if (this.cup.visible) this.floatUp('steam', { x: CUP_SPOT.x + 3, y: CUP_SPOT.y - 3, w: 0, h: 0 }, 0);
      },
    });
    this.time.addEvent({ delay: 3100, loop: true, callback: () => this.floatUp('snore', CAFE_FURNITURE.cat, 2) });
  }

  private createPeople(): void {
    this.addPerson('passerby-1', GUEST_AT_BAR, 'up-idle').play('passerby-1-typing');
    this.addPerson('passerby-2', GUEST_AT_TABLE, 'resting-idle');

    // Turns to the machine and back to the guests.
    const barista = this.addPerson('barista', BARISTA, 'down-idle');
    this.time.addEvent({
      delay: 2800,
      loop: true,
      callback: () => barista.setFrame(barista.frame.name === 'down-idle' ? 'up-idle' : 'down-idle'),
    });
  }
}
