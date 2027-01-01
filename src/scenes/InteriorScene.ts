import Phaser from 'phaser';
import { daylight, glassArea, indoorAmbient, type Painter } from '../art/room';
import type { Look, Rgb } from '../scenery/look';
import type { TreatId } from '../shop/Wallet';
import type { Point, Rect } from '../world/geometry';
import type { Interactable } from '../world/interactable';
import { WalkMap } from '../world/path';
import { solidArea, type Furniture, type Light } from '../world/room';
import { repaint } from './repaint';
import { Sunshine } from './Sunshine';
import type { PlaceKey, SceneOptions } from './WalkScene';
import { WindowRain } from './WindowRain';
import { WorkScene } from './WorkScene';

/** As in the room: standing things use the y of their base as depth. */
export const DEPTH = { backdrop: -10, view: -9, rain: -8, wall: -7, rug: -6, light: 1000, effects: 1001 };

const DROPS_PER_PIXEL = 0.24;

export interface Interior<Id extends string> {
  floor: Rect;
  entrance: Point;
  doormat: Rect;
  rug?: Rect;
  window: Rect;
  /** Number of panes, which the sun shines through onto the floor at `sunTop`. */
  panes: number;
  sunTop: number;
  view: (look: Look) => Painter;
  /** With the texture of each piece. The chair of the player stands among them. */
  furniture: readonly (readonly [texture: string, item: Furniture])[];
  solids: readonly Rect[];
  interactables: readonly Interactable<Id>[];
  /** Where the player works: the table, the chair, the feet while sitting, and the free spot behind. */
  work: { id: Id; chair: Furniture; seat: Point; behind: Point };
  /** What can be ordered here, and where it is put down. */
  treat?: { id: TreatId; icon: string; spot: Point; on: Furniture };
  ambient: Rgb;
  lights: readonly Light[];
}

/**
 * One room off the street, with a window in the back wall and the way out at the front.
 * Its textures are named after the place: "cafe", "cafe-view", "cafe-window" and "cafe-rug".
 */
export abstract class InteriorScene<Id extends string> extends WorkScene<Id> {
  protected readonly walkMap: WalkMap;
  protected readonly interactables: readonly Interactable<Id>[];
  protected readonly workSeat: Point;
  protected readonly behindChair: Point;
  protected readonly entranceFacing = 'up';
  protected readonly effectsDepth = DEPTH.effects;
  /** What the player has ordered stays on the table until a session is finished. */
  protected treat: Phaser.GameObjects.Image | null = null;

  private readonly place: PlaceKey;
  private readonly interior: Interior<Id>;
  private rain!: WindowRain;
  private sunshine!: Sunshine;

  constructor(place: PlaceKey, options: SceneOptions, interior: Interior<Id>) {
    super(place, options);
    this.place = place;
    this.interior = interior;
    this.walkMap = new WalkMap(interior.floor, interior.solids);
    this.interactables = interior.interactables;
    this.workSeat = interior.work.seat;
    this.behindChair = interior.work.behind;
  }

  /** Adds the people and everything else that only this place has. */
  protected abstract furnish(): void;

  create({ from }: { from: PlaceKey }): void {
    const { floor, entrance, solids, work } = this.interior;
    this.build();
    this.furnish();
    this.createPlayer(entrance, floor);
    const chair = solidArea(work.chair);
    const chairZone = this.addSolid(chair);
    this.chairBody = chairZone.body as Phaser.Physics.Arcade.StaticBody;
    const others = solids.filter(({ x, y }) => x !== chair.x || y !== chair.y).map((solid) => this.addSolid(solid));
    this.physics.add.collider(this.player, [chairZone, ...others]);
    this.unlockMusicOn([work.id]);
    this.arrive(from);
  }

  override update(time: number, delta: number): void {
    super.update(time, delta);
    this.rain.update(delta, this.options.scenery.look);
    this.sunshine.update(time, delta);
    this.treat?.setVisible(this.options.wallet.treat === this.interior.treat?.id);
  }

  protected paintLook(look: Look): void {
    const { view, ambient, lights, window } = this.interior;
    repaint(this, `${this.place}-view`, view(look));
    this.sunshine.paint(look);
    this.paintLight(`${this.place}-light`, indoorAmbient(ambient, look), [...lights, daylight(window.x + window.w / 2, look)]);
  }

  protected entranceFrom(): Point {
    return this.interior.entrance;
  }

  private build(): void {
    const { place, interior } = this;
    const { window, panes, sunTop, rug, doormat, furniture, treat } = interior;
    const glass = glassArea(window);

    this.addImage(place, { x: 0, y: 0 }, DEPTH.backdrop);
    this.addImage(`${place}-view`, glass, DEPTH.view);
    this.rain = new WindowRain(this, glass, DEPTH.rain, Math.round(glass.w * DROPS_PER_PIXEL), this.options.scenery.look);
    this.addImage(`${place}-window`, window, DEPTH.wall);
    if (rug) this.addImage(`${place}-rug`, rug, DEPTH.rug);
    this.addImage('doormat', doormat, DEPTH.rug);
    for (const [texture, item] of furniture) this.addImage(texture, item, item.y + item.h);
    if (treat) this.treat = this.addImage(treat.icon, treat.spot, treat.on.y + treat.on.h + 0.1).setVisible(false);

    this.addLight(`${place}-light`, DEPTH.light);
    const pane = glass.w / panes;
    const sunny = Array.from({ length: panes }, (_, i) => ({ x: Math.round(glass.x + i * pane) + 1, w: Math.round(pane) - 3 }));
    this.sunshine = new Sunshine(this, sunny, sunTop, { floor: DEPTH.rug + 0.5, air: DEPTH.effects });
  }
}
