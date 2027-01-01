import Phaser from 'phaser';
import { glassArea } from '../art/room';
import type { MusicPlayer } from '../audio/MusicPlayer';
import { contains, distance, type Point, type Rect } from '../world/geometry';
import {
  FLOOR,
  FURNITURE,
  FURNITURE_IDS,
  INTERACTABLES,
  nearestInteractable,
  PLAYER_START,
  POSTER,
  RUG,
  solidArea,
  WINDOW,
  type Interactable,
  type InteractableId,
} from '../world/room';
import { Player } from './Player';

/** Flat things are drawn below 0..180; standing things use the y of their base as depth. */
const DEPTH = { backdrop: -10, sky: -9, rain: -8, wall: -7, rug: -6, light: 1000, effects: 1001 };

const RAIN_DROPS = 22;
/** Give up on a tapped destination after getting no closer for this long. */
const STUCK_MS = 250;

interface Destination {
  point: Point;
  interactable: Interactable | null;
  /** Shortest distance reached so far, and the time since it last improved. */
  closest: number;
  stalledMs: number;
}

interface RoomSceneOptions {
  music: MusicPlayer;
  /** Called with the action now in reach, or null when there is none. */
  onPromptChange: (label: string | null) => void;
}

export class RoomScene extends Phaser.Scene {
  private readonly options: RoomSceneOptions;
  private player!: Player;
  private keys!: Record<'up' | 'down' | 'left' | 'right' | 'w' | 'a' | 's' | 'd', Phaser.Input.Keyboard.Key>;
  private light!: Phaser.GameObjects.Image;
  private rain: { drop: Phaser.GameObjects.Rectangle; speed: number }[] = [];
  private lampOn = true;
  private destination: Destination | null = null;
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
    this.player.walk(this.readKeys() ?? this.followDestination(delta));
    this.player.setDepth(this.player.y);
    this.moveRain(delta);

    this.nearby = nearestInteractable(this.player);
    const label = this.nearby && this.labelFor(this.nearby.id);
    if (label !== this.promptLabel) {
      this.promptLabel = label;
      this.options.onPromptChange(label);
    }
  }

  /** Uses whatever is in reach. Does nothing when there is nothing. */
  interact(): void {
    switch (this.nearby?.id) {
      case 'lamp':
        this.lampOn = !this.lampOn;
        this.light.setTexture(this.lampOn ? 'light-on' : 'light-off');
        return;
      case 'turntable':
        this.options.music.toggle();
        return;
      case 'cat':
        this.floatUp('heart', FURNITURE.cat, 4);
        return;
    }
  }

  private labelFor(id: InteractableId): string {
    switch (id) {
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
    this.light = image('light-on', { x: 0, y: 0 }, DEPTH.light).setBlendMode(Phaser.BlendModes.MULTIPLY);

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
      return zone;
    });
    this.physics.add.collider(this.player, solids);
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
      const point = { x: pointer.worldX, y: pointer.worldY };
      const interactable = INTERACTABLES.find((i) => contains(i.hitArea, point)) ?? null;
      this.destination = {
        point: interactable?.anchor ?? point,
        interactable,
        closest: Infinity,
        stalledMs: 0,
      };
    });
  }

  /** Direction held on the keyboard, or null when no movement key is down. */
  private readKeys(): Point | null {
    // Arrow keys belong to the volume slider while it has focus.
    if (document.activeElement instanceof HTMLInputElement) return null;
    const { up, down, left, right, w, a, s, d } = this.keys;
    const x = Number(right.isDown || d.isDown) - Number(left.isDown || a.isDown);
    const y = Number(down.isDown || s.isDown) - Number(up.isDown || w.isDown);
    if (x === 0 && y === 0) return null;
    this.destination = null;
    return { x, y };
  }

  /** Direction towards the tapped point. Uses the tapped object once it is in reach. */
  private followDestination(delta: number): Point {
    const stop = { x: 0, y: 0 };
    const target = this.destination;
    if (!target) return stop;

    if (target.interactable && nearestInteractable(this.player, [target.interactable])) {
      this.destination = null;
      this.nearby = target.interactable;
      this.interact();
      return stop;
    }
    const remaining = distance(this.player, target.point);
    if (remaining < target.closest - 0.5) {
      target.closest = remaining;
      target.stalledMs = 0;
    } else {
      target.stalledMs += delta;
    }
    if (remaining < 2 || target.stalledMs > STUCK_MS) {
      this.destination = null;
      return stop;
    }
    return { x: target.point.x - this.player.x, y: target.point.y - this.player.y };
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
