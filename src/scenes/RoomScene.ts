import Phaser from 'phaser';
import { glassArea, LAMP, paintLightmap } from '../art/room';
import { GAME_HEIGHT, GAME_WIDTH } from '../config';
import type { DecorItem } from '../decor/Decor';
import type { Decoration } from '../world/decorations';
import { distance, overlaps, type Point } from '../world/geometry';
import { nearestInteractable } from '../world/interactable';
import { FEET, WalkMap } from '../world/path';
import {
  BEHIND_CHAIR,
  DOORMAT,
  FLOOR,
  FURNITURE,
  FURNITURE_IDS,
  INTERACTABLES,
  PLAYER_START,
  POSTER,
  ROOM_ENTRANCE,
  ROOM_SOLIDS,
  RUG,
  SEAT,
  solidArea,
  WINDOW,
  type InteractableId,
} from '../world/room';
import { DecorLayer } from './DecorLayer';
import { WalkScene, type SceneOptions } from './WalkScene';

/** Flat things are drawn below 0..180; standing things use the y of their base as depth. */
const DEPTH = { backdrop: -10, sky: -9, rain: -8, wall: -7, rug: -6, light: 1000, effects: 1001 };

const RAIN_DROPS = 22;
export class RoomScene extends WalkScene<InteractableId> {
  protected walkMap = new WalkMap(FLOOR, ROOM_SOLIDS);
  protected readonly interactables = INTERACTABLES;
  protected readonly entrance = ROOM_ENTRANCE;
  protected readonly entranceFacing = 'up';
  protected readonly effectsDepth = DEPTH.effects;

  private lightmap!: Phaser.Textures.CanvasTexture;
  private decorLayer!: DecorLayer;
  private rain: { drop: Phaser.GameObjects.Rectangle; speed: number }[] = [];
  private lampOn = true;
  /** The player is free to walk, or is taking, using or leaving the desk chair. */
  private posture: 'free' | 'sittingDown' | 'seated' | 'gettingUp' = 'free';
  private chairBody!: Phaser.Physics.Arcade.StaticBody;

  constructor(options: SceneOptions) {
    super('room', options);
  }

  create(): void {
    this.createRoom();
    this.createPlayer(PLAYER_START, FLOOR);
    this.createCollisions();
    // The player still has to walk there before the music or the timer starts.
    this.input.on('pointerup', (pointer: Phaser.Input.Pointer) => {
      const id = this.interactableAt({ x: pointer.worldX, y: pointer.worldY })?.id;
      if (id === 'turntable' || id === 'desk') this.options.music.unlock();
    });
    this.updateDecor(this.options.decor.items);
    this.options.decor.subscribe((items) => {
      for (const d of this.updateDecor(items)) {
        for (const spread of [2, d.w / 2, d.w / 2]) this.floatUp('sparkle', d, spread);
      }
    });

    this.time.addEvent({
      delay: 900,
      loop: true,
      callback: () => {
        if (this.options.music.state.playing) this.floatUp('note', FURNITURE.turntable, 8);
      },
    });
    this.time.addEvent({ delay: 2600, loop: true, callback: () => this.floatUp('snore', FURNITURE.cat, 2) });
  }

  override update(_time: number, delta: number): void {
    if (!this.leaving) this.updatePosture();
    if (this.posture !== 'seated') this.player.walk(this.nextDirection(delta));
    this.player.setDepth(this.player.y);
    this.moveRain(delta);

    if (this.leaving) return;
    this.nearby = nearestInteractable(this.player, INTERACTABLES);
    this.setPrompt(this.working ? 'Tạm dừng' : this.nearby && this.labelFor(this.nearby.id));
  }

  /** Uses whatever is in reach. Does nothing when there is nothing. */
  interact(): void {
    if (this.working) {
      this.options.focus.toggle();
      return;
    }
    switch (this.nearby?.id) {
      case 'desk':
        this.options.focus.toggle();
        return;
      case 'lamp':
        this.lampOn = !this.lampOn;
        this.paintLight();
        return;
      case 'turntable':
        this.options.music.toggle();
        return;
      case 'cat':
        this.floatUp('heart', FURNITURE.cat, 4);
        return;
      case 'door':
        this.leaveTo('street');
        return;
    }
  }

  protected override get canWalk(): boolean {
    return super.canWalk && this.posture === 'free';
  }

  private updatePosture(): void {
    if (this.working) {
      if (this.posture === 'free' || this.posture === 'gettingUp') {
        this.posture = 'sittingDown';
        this.tapped = null;
        this.chairBody.enable = false;
        this.walkAlong([...this.walkMap.findPath(this.player, BEHIND_CHAIR), SEAT]);
      } else if (this.posture === 'sittingDown' && !this.route) {
        this.posture = 'seated';
        this.player.sit(SEAT);
      }
    } else if (this.posture === 'sittingDown' || this.posture === 'seated') {
      this.posture = 'gettingUp';
      // Paused on the way to the desk: the player is not in the chair, so just stop.
      const inChair = distance(this.player, SEAT) < distance(SEAT, BEHIND_CHAIR);
      this.walkAlong(inChair ? [BEHIND_CHAIR] : []);
    } else if (this.posture === 'gettingUp' && !this.route) {
      this.posture = 'free';
      this.chairBody.enable = true;
    }
  }

  private labelFor(id: InteractableId): string {
    switch (id) {
      case 'desk':
        return this.options.focus.state.phase === 'focus' ? 'Tập trung tiếp' : 'Bắt đầu tập trung';
      case 'lamp':
        return this.lampOn ? 'Tắt đèn' : 'Bật đèn';
      case 'turntable':
        return this.options.music.state.playing ? 'Dừng nhạc' : 'Bật nhạc';
      case 'cat':
        return 'Vuốt ve mèo';
      case 'door':
        return 'Ra phố';
    }
  }

  private createRoom(): void {
    const image = (key: string, at: Point, depth: number) =>
      this.add.image(at.x, at.y, key).setOrigin(0).setDepth(depth);

    image('backdrop', { x: 0, y: 0 }, DEPTH.backdrop);
    image('sky', glassArea(WINDOW), DEPTH.sky);
    image('window', WINDOW, DEPTH.wall);
    image('poster', POSTER, DEPTH.wall);
    image('rug', RUG, DEPTH.rug);
    image('doormat', DOORMAT, DEPTH.rug);
    for (const id of FURNITURE_IDS) {
      const item = FURNITURE[id];
      image(id, item, item.y + item.h);
    }
    this.decorLayer = new DecorLayer(this, this.options.decor.items, DEPTH);

    this.lightmap = this.textures.createCanvas('light', GAME_WIDTH, GAME_HEIGHT)!;
    image('light', { x: 0, y: 0 }, DEPTH.light).setBlendMode(Phaser.BlendModes.MULTIPLY);

    const glass = glassArea(WINDOW);
    this.rain = Array.from({ length: RAIN_DROPS }, () => ({
      drop: this.add
        .rectangle(
          Phaser.Math.Between(glass.x, glass.x + glass.w - 1),
          Phaser.Math.Between(glass.y, glass.y + glass.h - 4),
          1,
          3,
          0xb9c8f5,
          0.55,
        )
        .setOrigin(0)
        .setDepth(DEPTH.rain),
      speed: Phaser.Math.Between(60, 110),
    }));
  }

  private createCollisions(): void {
    const solids = FURNITURE_IDS.map((id) => {
      const zone = this.addSolid(solidArea(FURNITURE[id]));
      if (id === 'chair') this.chairBody = zone.body as Phaser.Physics.Arcade.StaticBody;
      return zone;
    });
    this.physics.add.collider(this.player, [...solids, ...this.decorLayer.zones]);
  }

  /** Puts decorations in or out of the room. Returns the ones that just appeared. */
  private updateDecor(items: readonly DecorItem[]): Decoration[] {
    const appeared = this.decorLayer.sync(items);
    this.walkMap = new WalkMap(FLOOR, [...ROOM_SOLIDS, ...this.decorLayer.blocked]);
    this.paintLight();

    // Something may have appeared right where the player stands, or across their path.
    const feet = { x: this.player.x + FEET.x, y: this.player.y + FEET.y, w: FEET.w, h: FEET.h };
    if (this.decorLayer.blocked.some((area) => overlaps(area, feet))) {
      const spot = this.walkMap.nearestFree(this.player);
      this.player.body.reset(spot.x, spot.y);
    }
    if (this.posture === 'free') {
      this.walkAlong([]);
      this.tapped = null;
    }
    // Plans the way to the desk again.
    if (this.posture === 'sittingDown') this.posture = 'free';
    return appeared;
  }

  private paintLight(): void {
    paintLightmap(this.lightmap.context, [...(this.lampOn ? [LAMP] : []), ...this.decorLayer.lights]);
    this.lightmap.refresh();
  }

  private moveRain(delta: number): void {
    const glass = glassArea(WINDOW);
    for (const { drop, speed } of this.rain) {
      drop.y += (speed * delta) / 1000;
      if (drop.y > glass.y + glass.h - 3) {
        drop.setPosition(Phaser.Math.Between(glass.x, glass.x + glass.w - 1), glass.y);
      }
    }
  }
}
