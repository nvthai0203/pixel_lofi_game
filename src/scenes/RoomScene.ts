import Phaser from 'phaser';
import { glassArea, LAMP, paintLightmap } from '../art/room';
import type { MusicPlayer } from '../audio/MusicPlayer';
import { GAME_HEIGHT, GAME_WIDTH, PLAYER_SPEED } from '../config';
import type { Decor, DecorItem } from '../decor/Decor';
import type { FocusTimer } from '../focus/FocusTimer';
import type { Decoration } from '../world/decorations';
import { contains, distance, overlaps, type Point, type Rect } from '../world/geometry';
import { FEET, WalkMap } from '../world/path';
import {
  BEHIND_CHAIR,
  FLOOR,
  FURNITURE,
  FURNITURE_IDS,
  INTERACTABLES,
  nearestInteractable,
  PLAYER_START,
  POSTER,
  RUG,
  SEAT,
  solidArea,
  WINDOW,
  type Interactable,
  type InteractableId,
} from '../world/room';
import { DecorLayer } from './DecorLayer';
import { Player } from './Player';

/** Flat things are drawn below 0..180; standing things use the y of their base as depth. */
const DEPTH = { backdrop: -10, sky: -9, rain: -8, wall: -7, rug: -6, light: 1000, effects: 1001 };

const RAIN_DROPS = 22;
/** Give up on walking somewhere after getting no closer for this long. */
const STUCK_MS = 250;

/** Points the player is walking through on their own. */
interface Route {
  points: Point[];
  /** Shortest distance to the next point so far, and the time since it last improved. */
  closest: number;
  stalledMs: number;
}

interface RoomSceneOptions {
  music: MusicPlayer;
  focus: FocusTimer;
  decor: Decor;
  /** Called with the action now in reach, or null when there is none. */
  onPromptChange: (label: string | null) => void;
}

const interactableAt = (point: Point): Interactable | null =>
  INTERACTABLES.find((i) => contains(i.hitArea, point)) ?? null;

export class RoomScene extends Phaser.Scene {
  private readonly options: RoomSceneOptions;
  private player!: Player;
  private keys!: Record<'up' | 'down' | 'left' | 'right' | 'w' | 'a' | 's' | 'd', Phaser.Input.Keyboard.Key>;
  private lightmap!: Phaser.Textures.CanvasTexture;
  private decorLayer!: DecorLayer;
  private walkMap = new WalkMap();
  private rain: { drop: Phaser.GameObjects.Rectangle; speed: number }[] = [];
  private lampOn = true;
  private route: Route | null = null;
  /** Object the player was sent to by a tap, used on arrival. */
  private tapped: Interactable | null = null;
  /** The player is free to walk, or is taking, using or leaving the desk chair. */
  private posture: 'free' | 'sittingDown' | 'seated' | 'gettingUp' = 'free';
  private chairBody!: Phaser.Physics.Arcade.StaticBody;
  private nearby: Interactable | null = null;
  private promptLabel: string | null = null;

  constructor(options: RoomSceneOptions) {
    super('room');
    this.options = options;
  }

  create(): void {
    this.createRoom();
    this.createPlayer();
    this.createInput();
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
    this.updatePosture();
    if (this.posture !== 'seated') this.player.walk(this.nextDirection(delta));
    this.player.setDepth(this.player.y);
    this.moveRain(delta);

    this.nearby = nearestInteractable(this.player);
    const label = this.working ? 'Tạm dừng' : this.nearby && this.labelFor(this.nearby.id);
    if (label !== this.promptLabel) {
      this.promptLabel = label;
      this.options.onPromptChange(label);
    }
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
    }
  }

  /** A focus session is running, so the player belongs at the desk. */
  private get working(): boolean {
    const { phase, running } = this.options.focus.state;
    return phase === 'focus' && running;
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

  private createPlayer(): void {
    this.physics.world.setBounds(FLOOR.x, FLOOR.y, FLOOR.w, FLOOR.h);
    this.player = new Player(this, PLAYER_START.x, PLAYER_START.y);
    const solids = FURNITURE_IDS.map((id) => {
      const { x, y, w, h } = solidArea(FURNITURE[id]);
      const zone = this.add.zone(x + w / 2, y + h / 2, w, h);
      this.physics.add.existing(zone, true);
      if (id === 'chair') this.chairBody = zone.body as Phaser.Physics.Arcade.StaticBody;
      return zone;
    });
    this.physics.add.collider(this.player, [...solids, ...this.decorLayer.zones]);
  }

  /** Puts decorations in or out of the room. Returns the ones that just appeared. */
  private updateDecor(items: readonly DecorItem[]): Decoration[] {
    const appeared = this.decorLayer.sync(items);
    this.walkMap = new WalkMap(this.decorLayer.blocked);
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

  private createInput(): void {
    const keyboard = this.input.keyboard!;
    // No key capture: the HTML buttons and the volume slider need these keys too.
    this.keys = keyboard.addKeys(
      { up: 'UP', down: 'DOWN', left: 'LEFT', right: 'RIGHT', w: 'W', a: 'A', s: 'S', d: 'D' },
      false,
    ) as typeof this.keys;
    keyboard.on('keydown-E', (event: KeyboardEvent) => {
      if (!event.repeat) this.interact();
    });
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      // Phaser keeps the click from moving focus, so hand the arrow keys back here.
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
      if (this.posture !== 'free') return;
      const point = { x: pointer.worldX, y: pointer.worldY };
      this.tapped = interactableAt(point);
      this.walkAlong(this.walkMap.findPath(this.player, this.tapped?.anchor ?? point));
    });
    // The player still has to walk there before the music or the timer starts.
    this.input.on('pointerup', (pointer: Phaser.Input.Pointer) => {
      const id = interactableAt({ x: pointer.worldX, y: pointer.worldY })?.id;
      if (id === 'turntable' || id === 'desk') this.options.music.unlock();
    });
  }

  private nextDirection(delta: number): Point {
    if (this.posture === 'free') {
      const held = this.readKeys();
      if (held) {
        this.route = null;
        this.tapped = null;
        return held;
      }
      if (this.tapped && nearestInteractable(this.player, [this.tapped])) {
        this.nearby = this.tapped;
        this.route = null;
        this.tapped = null;
        this.interact();
      }
    }
    return this.followRoute(delta);
  }

  /** Direction held on the keyboard, or null when no movement key is down. */
  private readKeys(): Point | null {
    const { up, down, left, right, w, a, s, d } = this.keys;
    // Arrow keys belong to the volume slider or the length menu while one has focus.
    const active = document.activeElement;
    const arrows = !(active instanceof HTMLInputElement || active instanceof HTMLSelectElement);
    const held = (arrow: Phaser.Input.Keyboard.Key, letter: Phaser.Input.Keyboard.Key) =>
      Number((arrows && arrow.isDown) || letter.isDown);
    const x = held(right, d) - held(left, a);
    const y = held(down, s) - held(up, w);
    return x === 0 && y === 0 ? null : { x, y };
  }

  private walkAlong(points: Point[]): void {
    this.route = points.length > 0 ? { points, closest: Infinity, stalledMs: 0 } : null;
  }

  /** Direction towards the next point of the route. Clears the route at its end. */
  private followRoute(delta: number): Point {
    const stop = { x: 0, y: 0 };
    const next = this.route?.points[0];
    if (!this.route || !next) return stop;

    const remaining = distance(this.player, next);
    if (remaining < this.route.closest - 0.5) {
      this.route.closest = remaining;
      this.route.stalledMs = 0;
    } else {
      this.route.stalledMs += delta;
    }
    // At low frame rates one step is longer than 2 px; don't walk back and forth then.
    if (remaining < Math.max(2, (PLAYER_SPEED * delta) / 1000)) {
      this.walkAlong(this.route.points.slice(1));
      return this.route ? this.followRoute(0) : stop;
    }
    if (this.route.stalledMs > STUCK_MS) {
      this.route = null;
      return stop;
    }
    return { x: next.x - this.player.x, y: next.y - this.player.y };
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

  /** Small icon that rises from the top of `from` and fades away. */
  private floatUp(texture: string, from: Rect, spread: number): void {
    const x = Math.round(from.x + from.w / 2 + Phaser.Math.Between(-spread, spread));
    const icon = this.add.image(x, from.y, texture).setDepth(DEPTH.effects);
    this.tweens.add({
      targets: icon,
      y: from.y - 16,
      alpha: { from: 1, to: 0 },
      duration: 1500,
      onComplete: () => icon.destroy(),
    });
  }
}
