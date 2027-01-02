import Phaser from 'phaser';
import { GAME_WIDTH } from '../config';
import { daylight, glassArea, indoorAmbient, type Painter } from '../art/room';
import type { Look, Rgb } from '../scenery/look';
import type { TreatId } from '../shop/Wallet';
import { distance, type Point, type Rect } from '../world/geometry';
import type { Interactable } from '../world/interactable';
import { WalkMap } from '../world/path';
import type { Bystander, Wanderer } from '../world/people';
import { solidArea, type Furniture, type Light, type PanedWindow } from '../world/room';
import { repaint } from './repaint';
import { Stroller } from './Stroller';
import { Sunshine } from './Sunshine';
import type { PlaceKey, SceneOptions } from './WalkScene';
import { WindowRain } from './WindowRain';
import { WorkScene } from './WorkScene';

/** As in the room: standing things use the y of their base as depth. */
export const DEPTH = { backdrop: -10, view: -9, rain: -8, wall: -7, rug: -6, light: 1000, effects: 1001 };

const DROPS_PER_PIXEL = 0.24;

/** A table to work at. */
export interface Workplace {
  chair: Furniture;
  /** Where the feet are while sitting, and the free spot behind the chair. */
  seat: Point;
  behind: Point;
  /** The table, and where on it an order is put down. */
  table: Furniture;
  treatSpot?: Point;
}

export interface Interior<Id extends string> {
  /** The picture moves along with the player when this is more than the screen shows. */
  width?: number;
  floor: Rect;
  entrance: Point;
  doormat: Rect;
  rugs?: readonly Rect[];
  windows: readonly PanedWindow[];
  /** Where the sunshine starts on the floor. */
  sunTop: number;
  /** One picture from the first window to the last, of which each window shows its part. */
  view: (look: Look) => Painter;
  /** With the texture of each piece. The chair of the player stands among them. */
  furniture: readonly (readonly [texture: string, item: Furniture])[];
  solids: readonly Rect[];
  interactables: readonly Interactable<Id>[];
  /** People who stay at their place, and those who walk about. Further ones are added by furnish(). */
  bystanders?: readonly Bystander[];
  wanderers?: readonly Wanderer[];
  /** By the thing to use for working there. The nearest one is taken. */
  work: Partial<Record<Id, Workplace>>;
  /** What can be ordered here. */
  treat?: { id: TreatId; icon: string };
  ambient: Rgb;
  lights: readonly Light[];
}

/**
 * One room off the street, with windows in the back wall and the way out at the front.
 * Its textures are named after the place: "cafe", "cafe-view", "cafe-window" and "cafe-rug",
 * the last three with the number of the window or rug: "cafe-view-0".
 */
export abstract class InteriorScene<Id extends string> extends WorkScene<Id> {
  protected readonly walkMap: WalkMap;
  protected readonly interactables: readonly Interactable<Id>[];
  protected workSeat!: Point;
  protected behindChair!: Point;
  protected readonly entranceFacing = 'up';
  protected readonly effectsDepth = DEPTH.effects;
  /** What the player has ordered stays on the table until a session is finished. */
  protected treat: Phaser.GameObjects.Image | null = null;

  private readonly place: PlaceKey;
  private readonly interior: Interior<Id>;
  private readonly width: number;
  private readonly workplaces: readonly Workplace[];
  private readonly chairs = new Map<Workplace, Phaser.Physics.Arcade.StaticBody>();
  private rain: readonly WindowRain[] = [];
  private sunshine: readonly Sunshine[] = [];
  private strollers: readonly Stroller[] = [];

  constructor(place: PlaceKey, options: SceneOptions, interior: Interior<Id>) {
    super(place, options);
    this.place = place;
    this.interior = interior;
    this.walkMap = new WalkMap(interior.floor, interior.solids);
    this.interactables = interior.interactables;
    this.width = interior.width ?? GAME_WIDTH;
    this.workplaces = Object.values<Workplace | undefined>(interior.work).filter((place) => place !== undefined);
  }

  /** Adds the people and everything else that only this place has. */
  protected abstract furnish(): void;

  create({ from }: { from: PlaceKey }): void {
    const { floor, entrance, solids, work } = this.interior;
    this.build();
    this.furnish();
    const { bystanders = [], wanderers = [] } = this.interior;
    for (const who of bystanders) this.addBystander(who);
    this.strollers = wanderers.map((who) => new Stroller(this, this.walkMap, who));
    this.createPlayer(entrance, floor, this.width);
    const zones = solids.map((solid) => this.addSolid(solid));
    this.physics.add.collider(this.player, zones);
    for (const workplace of this.workplaces) {
      const chair = solidArea(workplace.chair);
      const zone = zones[solids.findIndex(({ x, y }) => x === chair.x && y === chair.y)]!;
      this.chairs.set(workplace, zone.body as Phaser.Physics.Arcade.StaticBody);
    }
    this.workAt(this.workplaces[0]!);
    this.unlockMusicOn(Object.keys(work) as Id[]);
    this.arrive(from);
  }

  override update(time: number, delta: number): void {
    super.update(time, delta);
    for (const rain of this.rain) rain.update(delta, this.options.scenery.look);
    for (const sunshine of this.sunshine) sunshine.update(time, delta);
    for (const stroller of this.strollers) stroller.update(delta);
    this.treat?.setVisible(this.options.wallet.treat === this.interior.treat?.id);
  }

  protected override chooseWorkplace(): void {
    const far = ({ behind }: Workplace) => distance(this.player, behind);
    this.workAt(this.workplaces.reduce((best, place) => (far(place) < far(best) ? place : best)));
  }

  /** What was ordered comes along to the table. */
  private workAt(workplace: Workplace): void {
    this.workSeat = workplace.seat;
    this.behindChair = workplace.behind;
    this.chairBody = this.chairs.get(workplace)!;
    const { treatSpot, table } = workplace;
    if (treatSpot) this.treat?.setPosition(treatSpot.x, treatSpot.y).setDepth(table.y + table.h + 0.1);
  }

  protected paintLook(look: Look): void {
    const { view, ambient, lights, windows } = this.interior;
    const glass = windows.map(glassArea);
    const left = glass[0]!.x;
    const last = glass.at(-1)!;
    glass.forEach((part, i) => {
      repaint(this, `${this.place}-view-${i}`, (px, _w, h) => {
        const shifted: typeof px = (color, x, y, w, ph) => px(color, x + left - part.x, y, w, ph);
        view(look)(shifted, last.x + last.w - left, h);
      });
    });
    for (const sunshine of this.sunshine) sunshine.paint(look);
    const days = windows.map(({ x, w }) => daylight(x + w / 2, look));
    this.paintLight(`${this.place}-light`, look, indoorAmbient(ambient, look), [...lights, ...days]);
  }

  protected entranceFrom(): Point {
    return this.interior.entrance;
  }

  private build(): void {
    const { place, interior } = this;
    const { windows, sunTop, rugs = [], doormat, furniture, treat } = interior;
    const { look } = this.options.scenery;

    this.addImage(place, { x: 0, y: 0 }, DEPTH.backdrop);
    const glass = windows.map(glassArea);
    this.rain = glass.map((part, i) => {
      this.addImage(`${place}-view-${i}`, part, DEPTH.view);
      return new WindowRain(this, part, DEPTH.rain, Math.round(part.w * DROPS_PER_PIXEL), look);
    });
    windows.forEach((window, i) => this.addImage(`${place}-window-${i}`, window, DEPTH.wall));
    rugs.forEach((rug, i) => this.addImage(`${place}-rug-${i}`, rug, DEPTH.rug));
    this.addImage('doormat', doormat, DEPTH.rug);
    for (const [texture, item] of furniture) this.addImage(texture, item, item.y + item.h);
    if (treat) this.treat = this.addImage(treat.icon, { x: 0, y: 0 }, 0).setVisible(false);

    this.addLight(`${place}-light`, DEPTH.light, this.width);
    this.sunshine = glass.map(({ x, w }, i) => {
      const { panes } = windows[i]!;
      const pane = w / panes;
      const sunny = Array.from({ length: panes }, (_, n) => ({ x: Math.round(x + n * pane) + 1, w: Math.round(pane) - 3 }));
      const depth = { floor: DEPTH.rug + 0.5, air: DEPTH.effects };
      return new Sunshine(this, sunny, sunTop, depth, { name: `-${i}`, width: this.width });
    });
  }
}
