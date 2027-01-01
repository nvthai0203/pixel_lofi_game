import Phaser from 'phaser';
import { paintLights } from '../art/room';
import { SKYLINE_WIDTH, STREET_AMBIENT } from '../art/street';
import { GAME_HEIGHT, GAME_WIDTH } from '../config';
import type { Point, Rect } from '../world/geometry';
import { nearestInteractable } from '../world/interactable';
import { WalkMap } from '../world/path';
import { solidArea } from '../world/room';
import {
  benchSeat,
  LAMP_POSTS,
  PASSERBY_LANES,
  PROP_IDS,
  PROPS,
  STREET_FLOOR,
  STREET_INTERACTABLES,
  STREET_LIGHTS,
  STREET_SOLIDS,
  STREET_START,
  STREET_WIDTH,
  type BenchId,
  type StreetInteractableId,
} from '../world/street';
import { Passerby } from './Passerby';
import { Umbrella } from './Umbrella';
import { WalkScene, type SceneOptions } from './WalkScene';

/** Standing things use the y of their base as depth, as in the room. */
const DEPTH = { sky: -10, skyline: -9, street: -8, light: 1000, glow: 1001, rain: 1002, effects: 1003 };

const RAIN_DROPS = 70;
const SPLASHES = 14;
/** Sideways movement of the rain, as a share of its fall. */
const WIND = 0.18;

/** Motorbikes drive on the right: the near lane to the right, the far lane to the left. */
const ROAD_LANES = [
  { y: 156, speed: -105 },
  { y: 175, speed: 120 },
] as const;

const LABELS: Record<StreetInteractableId, string> = {
  home: 'Vào nhà',
  cafe: 'Mua cà phê',
  strayCat: 'Vuốt ve mèo đen',
  parkBench: 'Ngồi nghỉ',
  pho: 'Ăn phở',
  riverBench: 'Ngồi ngắm sông',
};

const anchorOf = (bench: BenchId): Point => STREET_INTERACTABLES.find(({ id }) => id === bench)!.anchor;

export class StreetScene extends WalkScene<StreetInteractableId> {
  protected readonly walkMap = new WalkMap(STREET_FLOOR, STREET_SOLIDS);
  protected readonly interactables = STREET_INTERACTABLES;
  protected readonly entrance = STREET_START;
  protected readonly entranceFacing = 'down';
  protected readonly effectsDepth = DEPTH.effects;

  private umbrella!: Umbrella;
  private passersby: Passerby[] = [];
  private rain: { drop: Phaser.GameObjects.Rectangle; speed: number }[] = [];
  /** Bench the player is walking up to, and the one they sit on. */
  private nextBench: BenchId | null = null;
  private bench: BenchId | null = null;

  constructor(options: SceneOptions) {
    super('street', options);
  }

  create(): void {
    this.createStreet();
    this.createPlayer(STREET_START, STREET_FLOOR);
    this.physics.add.collider(
      this.player,
      STREET_SOLIDS.map((solid) => this.addSolid(solid)),
    );
    this.umbrella = new Umbrella(this, 'umbrella-player');
    this.passersby = PASSERBY_LANES.map(
      (y, i) =>
        new Passerby(
          this,
          { texture: `passerby-${i}`, umbrella: `umbrella-${i}` },
          [330, 700, 40][i % 3]!,
          y,
          [26, -21, 32][i % 3]!,
        ),
    );
    this.createRain();

    const camera = this.cameras.main;
    camera.setBounds(0, 0, STREET_WIDTH, GAME_HEIGHT);
    // After the physics step, so the picture and the player never move a pixel apart.
    this.events.on(Phaser.Scenes.Events.POST_UPDATE, () => {
      camera.scrollX = Math.round(this.player.x) - GAME_WIDTH / 2;
      this.umbrella.hold(this.player);
    });

    this.time.addEvent({ delay: 7000, loop: true, callback: () => this.sendMotorbike() });
    this.time.addEvent({
      delay: 1300,
      loop: true,
      callback: () => this.floatUp('steam', { ...PROPS.phoCart, x: PROPS.phoCart.x - 8, y: PROPS.phoCart.y + 18 }, 4),
    });
    this.time.addEvent({ delay: 1500, callback: () => this.sendMotorbike() });
    this.arrive();
  }

  override update(_time: number, delta: number): void {
    // The desk is at home. The room takes over from there.
    if (this.working) this.leaveTo('room');
    const direction = this.leaving ? { x: 0, y: 0 } : this.nextDirection(delta);
    if (!this.bench) this.player.walk(direction);
    if (this.nextBench && !this.route && !this.leaving) this.sitDown(this.nextBench);
    // On a bench the player sits above its base but in front of it.
    this.player.setDepth(this.player.y + (this.bench ? 4 : 0));
    for (const passerby of this.passersby) passerby.update(delta);
    this.moveRain(delta);

    if (this.leaving) return;
    this.nearby = nearestInteractable(this.player, STREET_INTERACTABLES);
    this.setPrompt(this.bench ? 'Đứng dậy' : this.nearby && LABELS[this.nearby.id]);
  }

  interact(): void {
    if (this.nextBench) return;
    if (this.bench) {
      this.standUp();
      return;
    }
    const id = this.nearby?.id;
    switch (id) {
      case 'home':
        this.leaveTo('room');
        return;
      case 'cafe':
        this.floatUp('cup', this.abovePlayer(), 1);
        return;
      case 'pho':
        this.floatUp('bowl', this.abovePlayer(), 1);
        return;
      case 'strayCat':
        this.floatUp('heart', PROPS.strayCat, 4);
        return;
      case 'parkBench':
      case 'riverBench':
        this.nextBench = id;
        this.walkAlong(this.walkMap.findPath(this.player, anchorOf(id)));
        return;
    }
  }

  protected override beforeWalk(): void {
    this.standUp();
  }

  protected override arrive(): void {
    this.standUp();
    super.arrive();
  }

  private sitDown(bench: BenchId): void {
    this.nextBench = null;
    this.bench = bench;
    // Otherwise the bench would push the player out again.
    this.player.body.enable = false;
    this.player.rest(benchSeat(bench));
  }

  private standUp(): void {
    this.nextBench = null;
    if (!this.bench) return;
    const anchor = anchorOf(this.bench);
    this.bench = null;
    this.player.body.enable = true;
    this.player.body.reset(anchor.x, anchor.y);
  }

  /** Just over the umbrella. */
  private abovePlayer(): Rect {
    return { x: this.player.x, y: this.player.y - 42, w: 0, h: 0 };
  }

  private createStreet(): void {
    const image = (key: string, at: Point, depth: number) =>
      this.add.image(at.x, at.y, key).setOrigin(0).setDepth(depth);

    const origin = { x: 0, y: 0 };
    image('street-sky', origin, DEPTH.sky).setScrollFactor(0);
    // Far away, so it moves slower and its right end is reached together with the street's.
    image('skyline', origin, DEPTH.skyline).setScrollFactor(
      (SKYLINE_WIDTH - GAME_WIDTH) / (STREET_WIDTH - GAME_WIDTH),
      0,
    );
    image('street', origin, DEPTH.street);
    for (const id of PROP_IDS) image(id, PROPS[id], PROPS[id].y + PROPS[id].h);
    for (const lamp of LAMP_POSTS) image('lamp-post', lamp, solidArea(lamp).y + lamp.footprint);

    const light = this.textures.createCanvas('street-light', STREET_WIDTH, GAME_HEIGHT)!;
    paintLights(light.context, STREET_AMBIENT, STREET_LIGHTS);
    light.refresh();
    image('street-light', origin, DEPTH.light).setBlendMode(Phaser.BlendModes.MULTIPLY);
    image('street-glow', origin, DEPTH.glow);
  }

  private createRain(): void {
    const { Between } = Phaser.Math;
    this.rain = Array.from({ length: RAIN_DROPS }, () => ({
      drop: this.add
        .rectangle(Between(0, GAME_WIDTH), Between(0, GAME_HEIGHT), 1, Between(3, 5), 0xb9c8f5, 0.38)
        .setOrigin(0)
        .setScrollFactor(0)
        .setDepth(DEPTH.rain),
      speed: Between(150, 230),
    }));

    // Drops hitting the ground: each splash jumps to a new place a few times per second.
    const splashes = Array.from({ length: SPLASHES }, () =>
      this.add.rectangle(0, 0, 3, 1, 0xb9c8f5, 0.45).setOrigin(0).setScrollFactor(0).setDepth(0),
    );
    this.time.addEvent({
      delay: 130,
      loop: true,
      callback: () => {
        for (const splash of splashes) {
          if (Math.random() < 0.5) splash.setPosition(Between(0, GAME_WIDTH), Between(90, GAME_HEIGHT - 2));
        }
      },
    });
  }

  private moveRain(delta: number): void {
    for (const { drop, speed } of this.rain) {
      const fall = (speed * delta) / 1000;
      drop.y += fall;
      drop.x -= fall * WIND;
      if (drop.y > GAME_HEIGHT) drop.setPosition(Phaser.Math.Between(0, GAME_WIDTH * 1.15), -5);
    }
  }

  private sendMotorbike(): void {
    const { y, speed } = Phaser.Utils.Array.GetRandom([...ROAD_LANES]);
    const view = this.cameras.main.scrollX;
    const [from, to] = speed > 0 ? [view - 60, STREET_WIDTH + 80] : [view + GAME_WIDTH + 60, -80];
    const left = speed < 0;
    const bike = this.add.image(from, y, 'motorbike').setOrigin(0.5, 1).setFlipX(left).setDepth(y);
    const beam = this.add
      .image(from + (left ? -17 : 17), y - 20, 'headlight')
      .setOrigin(left ? 1 : 0, 0)
      .setFlipX(left)
      .setDepth(DEPTH.glow)
      .setBlendMode(Phaser.BlendModes.ADD);
    this.tweens.add({
      targets: [bike, beam],
      x: `+=${to - from}`,
      duration: (Math.abs(to - from) / Math.abs(speed)) * 1000,
      onComplete: () => {
        bike.destroy();
        beam.destroy();
      },
    });
  }
}
