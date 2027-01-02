import Phaser from 'phaser';
import {
  laundryPainter,
  parasolPainter,
  plantersPainter,
  roofGlowPainter,
  roofPainter,
  roofSkyPainter,
  roofStarsPainter,
} from '../art/roof';
import { CLOUDS_SIZE } from '../art/sky';
import { skylinePainter, streetAmbient } from '../art/street';
import { roofSounds, type Soundscape } from '../audio/soundscape';
import { GAME_WIDTH } from '../config';
import { isOvercast, mix, scaleRgb, type Look } from '../scenery/look';
import { starsAreOut, type Constellation } from '../stars/constellations';
import type { Point } from '../world/geometry';
import { WalkMap } from '../world/path';
import {
  BEHIND_ROOF_CHAIR,
  HATCH,
  LAUNDRY,
  LOUNGER_SEAT,
  PARASOL,
  ROOF_ENTRANCE,
  ROOF_FLOOR,
  ROOF_FURNITURE,
  ROOF_INTERACTABLES,
  ROOF_LIGHTS,
  ROOF_SEAT,
  ROOF_SKYLINE_Y,
  ROOF_SOLIDS,
  type RoofInteractableId,
} from '../world/roof';
import { Falling } from './Falling';
import { Fireflies } from './Fireflies';
import { Fireworks } from './Fireworks';
import { Rainfall } from './Rainfall';
import { repaint } from './repaint';
import { ShootingStars } from './ShootingStars';
import { StarScope } from './StarScope';
import { Umbrella } from './Umbrella';
import type { PlaceKey, SceneOptions } from './WalkScene';
import { WorkScene } from './WorkScene';

/** As on the street: standing things use the y of their base as depth. */
const DEPTH = { sky: -10, clouds: -9.5, skyline: -9, roof: -8, flat: -6, light: 1000, glow: 1001, rain: 1002, effects: 1003, scope: 2000 };

const { table, ownChair, planters, lounger, sideTable, telescope, tank } = ROOF_FURNITURE;
const CHAIR = ROOF_SOLIDS[Object.keys(ROOF_FURNITURE).indexOf('ownChair')]!;
/** In pixels per second. */
const CLOUD_SPEED = 2.5;
const GUST_MS = 900;
/** Bright enough for the parasol. */
const SUNNY = 0.6;

/** The terrace on top of the house, with a telescope for clear nights. */
export class RoofScene extends WorkScene<RoofInteractableId> {
  protected readonly walkMap = new WalkMap(ROOF_FLOOR, ROOF_SOLIDS);
  protected readonly interactables = ROOF_INTERACTABLES;
  protected readonly entranceFacing = 'up';
  protected readonly effectsDepth = DEPTH.effects;
  protected readonly workSeat = ROOF_SEAT;
  protected readonly behindChair = BEHIND_ROOF_CHAIR;
  protected override readonly seats = { lounger: LOUNGER_SEAT };

  private clouds!: Phaser.GameObjects.TileSprite;
  private parasol!: Phaser.GameObjects.Image;
  private laundry: Phaser.GameObjects.Image[] = [];
  private rain!: Rainfall;
  private falling!: Falling;
  private fireflies!: Fireflies;
  private strayFireflies!: Fireflies;
  private fireworks!: Fireworks;
  private shootingStars!: ShootingStars;
  private scope!: StarScope;
  private umbrella!: Umbrella;
  /** Where the finger that turns the telescope was last. */
  private dragged: Point | null = null;

  constructor(options: SceneOptions) {
    super('roof', options);
  }

  create({ from }: { from: PlaceKey }): void {
    this.build();
    this.createPlayer(ROOF_ENTRANCE, ROOF_FLOOR);
    const zones = ROOF_SOLIDS.map((solid) => this.addSolid(solid));
    this.physics.add.collider(this.player, zones);
    this.chairBody = zones[ROOF_SOLIDS.indexOf(CHAIR)]!.body as Phaser.Physics.Arcade.StaticBody;
    this.unlockMusicOn(['table']);

    this.umbrella = new Umbrella(this, 'umbrella-player');
    this.events.on(Phaser.Scenes.Events.POST_UPDATE, () => {
      this.umbrella.hold(this.player, this.options.scenery.look.raining && this.posture !== 'seated');
    });
    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      const before = this.dragged;
      this.dragged = pointer.isDown ? { x: pointer.x, y: pointer.y } : null;
      if (this.scope.isOpen && before && this.dragged) this.scope.drag(pointer.x - before.x, pointer.y - before.y);
    });
    this.input.on('pointerdown', ({ x, y }: Phaser.Input.Pointer) => (this.dragged = { x, y }));
    // Found here, or brought along by a backup or another tab.
    this.options.stars.subscribe(() => this.paintStars());
    this.arrive(from);
  }

  override update(time: number, delta: number): void {
    const { look } = this.options.scenery;
    if (this.scope.isOpen) {
      if (this.working || !starsAreOut(look)) this.scope.close();
      else this.scope.update(delta, this.heldDirection);
    }
    this.shootingStars.update(delta, look, this.resting);
    this.momentary = this.scope.isOpen ? 'Rời kính thiên văn' : this.shootingStars.canWish ? 'Ước một điều' : null;
    super.update(time, delta);

    this.clouds.tilePositionX += (CLOUD_SPEED * delta) / 1000;
    this.rain.update(delta, look.raining);
    this.falling.update(time, delta, look, this.cameras.main.scrollX);
    this.fireflies.update(time, look);
    this.strayFireflies.update(time, look);
    this.fireworks.update(time, look, this.cameras.main.scrollX);
    const gust = Math.floor(time / GUST_MS) % 2;
    this.laundry.forEach((image, i) => image.setVisible(i === gust));
  }

  override interact(): void {
    if (this.working) super.interact();
    else if (this.scope.isOpen) this.scope.close();
    else if (this.shootingStars.canWish) this.wish();
    else super.interact();
  }

  protected override get canWalk(): boolean {
    return super.canWalk && !this.scope.isOpen;
  }

  protected override arrive(from: PlaceKey): void {
    this.scope.close();
    super.arrive(from);
  }

  protected entranceFrom(): Point {
    return ROOF_ENTRANCE;
  }

  protected sounds(look: Look): Soundscape {
    return roofSounds(look);
  }

  protected labelFor(id: RoofInteractableId): string {
    switch (id) {
      case 'table':
        return this.workLabel;
      case 'lounger':
        return starsAreOut(this.options.scenery.look) ? 'Nằm ngắm sao' : 'Nằm nghỉ';
      case 'telescope':
        return 'Nhìn qua kính thiên văn';
      case 'planters':
        return 'Tưới rau';
      case 'hatch':
        return 'Xuống phòng';
    }
  }

  protected use(id: RoofInteractableId): void {
    switch (id) {
      case 'table':
        this.options.focus.toggle();
        return;
      case 'lounger':
        this.takeSeat(id);
        return;
      case 'telescope':
        this.lookThrough();
        return;
      case 'planters':
        for (const spread of [6, 20, 26]) this.floatUp('sparkle', planters, spread);
        return;
      case 'hatch':
        this.leaveTo('room');
        return;
    }
  }

  protected paintLook(look: Look): void {
    repaint(this, 'roof-sky', roofSkyPainter(look));
    repaint(this, 'roof-skyline', skylinePainter(look));
    repaint(this, 'roof', roofPainter(look));
    repaint(this, 'roof-glow', roofGlowPainter(look));
    repaint(this, 'roof-planters', plantersPainter(look));
    repaint(this, 'roof-parasol', parasolPainter(look));
    for (const gust of [0, 1]) repaint(this, `roof-laundry-${gust}`, laundryPainter(look, gust === 1));
    this.paintStars();
    this.parasol.setVisible(isOvercast(look) || look.light > SUNNY);
    const lights = ROOF_LIGHTS.map((light) => ({ ...light, color: scaleRgb(light.color, look.lamps) }));
    this.paintLight('roof-light', look, streetAmbient(look), lights);
    this.clouds.setTint(Phaser.Display.Color.HexStringToColor(mix('#7f7cc0', look.clouds, look.light)).color);
    this.clouds.setAlpha(isOvercast(look) ? 0.75 : 0.12 + 0.7 * look.light);
  }

  private paintStars(): void {
    const { scenery, stars } = this.options;
    repaint(this, 'roof-stars', roofStarsPainter(scenery.look, (id) => stars.has(id)));
  }

  private lookThrough(): void {
    const { scenery, stars, notify } = this.options;
    const { look } = scenery;
    if (!starsAreOut(look)) {
      notify(isOvercast(look) ? 'Mây che hết rồi, đợi trời tạnh nhé.' : 'Trời còn sáng, tối quay lại nhé.');
      return;
    }
    this.scope.open(look.season, stars.save.found);
    notify('Xoay kính tìm chòm sao, rồi giữ nó ở giữa một chút.');
  }

  private seen({ id, name, story }: Constellation): void {
    const coins = this.options.stars.find(id);
    this.options.diary.note(`star:${id}`);
    this.options.notify(coins ? `Tìm thấy chòm ${name}! +${coins} xu. ${story}.` : `Chòm ${name}. ${story}.`);
  }

  private wish(): void {
    this.shootingStars.wished();
    const coins = this.options.stars.wish();
    this.options.diary.note('wish');
    const { x, y } = this.player;
    for (const spread of [2, 7, 7]) this.floatUp('sparkle', { x: x - 5, y: y - 28, w: 10, h: 0 }, spread);
    this.options.notify(coins ? `Điều ước đầu tiên đã gửi lên trời. +${coins} xu.` : 'Điều ước đã gửi lên trời.');
  }

  private build(): void {
    const origin = { x: 0, y: 0 };
    this.addImage('roof-sky', origin, DEPTH.sky);
    this.clouds = this.add.tileSprite(0, 0, GAME_WIDTH, CLOUDS_SIZE.h, 'clouds').setOrigin(0).setDepth(DEPTH.clouds);
    this.addImage('roof-skyline', { x: 0, y: ROOF_SKYLINE_Y }, DEPTH.skyline);
    this.addImage('roof', origin, DEPTH.roof);
    this.addImage('roof-hatch', HATCH, DEPTH.flat);
    for (const [texture, item] of [
      ['roof-table', table],
      ['books-chair', ownChair],
      ['roof-planters', planters],
      ['roof-lounger', lounger],
      ['roof-side-table', sideTable],
      ['telescope', telescope],
      ['roof-tank', tank],
    ] as const) {
      this.addImage(texture, item, item.y + item.h);
    }
    this.parasol = this.addImage('roof-parasol', PARASOL, table.y + table.h - 1);
    this.laundry = [0, 1].map((i) => this.addImage(`roof-laundry-${i}`, LAUNDRY, LAUNDRY.y + LAUNDRY.h));

    this.addLight('roof-light', DEPTH.light);
    this.addImage('roof-stars', origin, DEPTH.glow);
    this.addImage('roof-glow', origin, DEPTH.glow);
    this.shootingStars = new ShootingStars(this, DEPTH.glow);
    this.fireflies = new Fireflies(this, { ...planters, y: planters.y - 6 }, 6, DEPTH.glow);
    this.strayFireflies = new Fireflies(this, { x: 0, y: 50, w: GAME_WIDTH, h: 90 }, 18, DEPTH.glow, true);
    this.fireworks = new Fireworks(this, [{ x: 0, w: GAME_WIDTH }], DEPTH.glow);
    this.rain = new Rainfall(this, DEPTH.rain, ROOF_FLOOR.y, this.options.scenery.look.raining);
    this.falling = new Falling(this, DEPTH.rain);
    this.scope = new StarScope(this, DEPTH.scope, (constellation) => this.seen(constellation));
  }
}
