import Phaser from 'phaser';
import { CLOUDS_SIZE } from '../art/sky';
import { lampPostPainter, SKYLINE_WIDTH, skylinePainter, streetAmbient, streetGlowPainter, streetPainter, streetSkyPainter } from '../art/street';
import { GAME_HEIGHT, GAME_WIDTH } from '../config';
import { streetSounds, type Soundscape } from '../audio/soundscape';
import { isOvercast, mix, scaleRgb, type Look } from '../scenery/look';
import type { Point, Rect } from '../world/geometry';
import { nearestInteractable } from '../world/interactable';
import { WalkMap } from '../world/path';
import { solidArea } from '../world/room';
import {
  BOBBER_SPOT,
  BUS_STOPS,
  DOOR_STEPS,
  LAMP_POSTS,
  PASSERBY_LANES,
  PLOTS,
  PROP_IDS,
  PROPS,
  STRAY_BOWL_SPOT,
  STREET_FLOOR,
  STREET_INTERACTABLES,
  STREET_LIGHTS,
  STREET_SEATS,
  STREET_SOLIDS,
  STREET_START,
  STREET_WIDTH,
  type StreetInteractableId,
} from '../world/street';
import { BusRide } from './BusRide';
import { Falling } from './Falling';
import { Fireflies } from './Fireflies';
import { Fireworks } from './Fireworks';
import { FishingLine } from './FishingLine';
import { FollowingCat } from './FollowingCat';
import { Passerby } from './Passerby';
import { repaint } from './repaint';
import { Umbrella } from './Umbrella';
import { WalkScene, type PlaceKey, type SceneOptions } from './WalkScene';

/** Standing things use the y of their base as depth, as in the room. */
const DEPTH = { sky: -10, clouds: -9.5, skyline: -9, street: -8, light: 1000, glow: 1001, rain: 1002, effects: 1003 };

const RAIN_DROPS = 70;
const SPLASHES = 14;
/** Sideways movement of the rain, as a share of its fall. */
const WIND = 0.18;

const heard = ({ x, w }: { x: number; w: number }, reach: number) => ({ x: x + w / 2, reach });
const HEARD = { park: heard(PLOTS.park, 240), river: heard(PLOTS.river, 260), cafe: heard(PLOTS.cafe, 130) };

/** In pixels per second. */
const CLOUD_SPEED = 2.5;

/** Traffic keeps to the right: the near lane goes to the right, the far lane to the left. */
const LANE_Y = { left: 156, right: 175 };
const MOTORBIKES = [
  { y: LANE_Y.left, speed: -105 },
  { y: LANE_Y.right, speed: 120 },
] as const;
/** Motorbikes speed up by this much to get out of the way of the bus. */
const HURRY = 5;

const LABELS: Record<Exclude<StreetInteractableId, 'phoCart' | 'strayCat'>, string> = {
  home: 'Vào nhà',
  train: 'Lên tàu',
  cafe: 'Vào quán cà phê',
  books: 'Vào hiệu sách',
  pho: 'Vào tiệm phở',
  parkBench: 'Ngồi nghỉ',
  grocery: 'Mua sắm',
  office: 'Vào công ty',
  riverBench: 'Ngồi ngắm sông',
  fishing: 'Ngồi câu cá',
  homeStop: 'Đi xe buýt tới công ty',
  officeStop: 'Đi xe buýt về nhà',
};

const PULL = 'Kéo cần lên';

/** Where the stray gets up. */
const STRAY_FEET: Point = { x: PROPS.strayCat.x + 9, y: PROPS.strayCat.y + 10 };
const STRAY_SOLID = solidArea(PROPS.strayCat);
const WITHOUT_STRAY = STREET_INTERACTABLES.filter(({ id }) => id !== 'strayCat');

export class StreetScene extends WalkScene<StreetInteractableId> {
  protected walkMap = new WalkMap(STREET_FLOOR, STREET_SOLIDS);
  protected readonly entranceFacing = 'down';
  protected readonly effectsDepth = DEPTH.effects;
  protected override readonly seats = STREET_SEATS;

  private stray!: Phaser.GameObjects.Image;
  private strayBowl!: Phaser.GameObjects.Image;
  /** The stray on its way to its new home, until the player leaves the street. */
  private follower: FollowingCat | null = null;
  private umbrella!: Umbrella;
  private passersby: Passerby[] = [];
  private readonly motorbikes = new Set<Phaser.Tweens.Tween>();
  /** Everything that drives past. */
  private readonly engines = new Set<Phaser.GameObjects.Image>();
  private ride: BusRide | null = null;
  /** From calling the bus until getting off. */
  private riding = false;
  private clouds!: Phaser.GameObjects.TileSprite;
  private sky!: Phaser.GameObjects.Image;
  private splashes: Phaser.GameObjects.Rectangle[] = [];
  private fireflies!: Fireflies;
  private falling!: Falling;
  private fireworks!: Fireworks;
  private fishingLine!: FishingLine;
  private rain: { drop: Phaser.GameObjects.Rectangle; speed: number }[] = [];

  constructor(options: SceneOptions) {
    super('street', options);
  }

  protected get interactables(): typeof STREET_INTERACTABLES {
    return this.options.cats.adopted ? WITHOUT_STRAY : STREET_INTERACTABLES;
  }

  create({ from }: { from: PlaceKey }): void {
    this.createStreet();
    this.createPlayer(STREET_START, STREET_FLOOR, STREET_WIDTH);
    this.physics.add.collider(
      this.player,
      STREET_SOLIDS.map((solid) => this.addSolid(solid)),
    );
    const strayZone = this.addSolid(STRAY_SOLID);
    this.physics.add.collider(this.player, strayZone);
    this.options.cats.subscribe(({ adopted }) => {
      this.stray.setVisible(!adopted);
      (strayZone.body as Phaser.Physics.Arcade.StaticBody).enable = !adopted;
      this.walkMap = new WalkMap(STREET_FLOOR, adopted ? STREET_SOLIDS : [...STREET_SOLIDS, STRAY_SOLID]);
    });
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

    this.events.on(Phaser.Scenes.Events.POST_UPDATE, () => {
      // The middle of the sky, where the sun and the moon are, when the picture is narrower.
      const left = Math.round((this.cameras.main.width - GAME_WIDTH) / 2);
      for (const part of [this.sky, this.clouds]) part.x = left;
      this.umbrella.hold(this.player, this.options.scenery.look.raining);
    });

    this.time.addEvent({ delay: 7000, loop: true, callback: () => this.sendMotorbike() });
    this.time.addEvent({
      delay: 1300,
      loop: true,
      callback: () => this.floatUp('steam', { ...PROPS.phoCart, x: PROPS.phoCart.x - 8, y: PROPS.phoCart.y + 18 }, 4),
    });
    this.time.addEvent({ delay: 1500, callback: () => this.sendMotorbike() });
    this.arrive(from);
  }

  protected sounds(look: Look): Soundscape {
    const engines = [...this.engines].map((engine) => engine.x);
    return streetSounds(look, this.cameras.main.worldView.centerX, HEARD, engines);
  }

  protected paintLook(look: Look): void {
    repaint(this, 'street-sky', streetSkyPainter(look));
    repaint(this, 'skyline', skylinePainter(look));
    repaint(this, 'street', streetPainter(look));
    repaint(this, 'street-glow', streetGlowPainter(look));
    repaint(this, 'lamp-post', lampPostPainter(look));
    const lights = STREET_LIGHTS.map((light) => ({ ...light, color: scaleRgb(light.color, look.lamps) }));
    this.paintLight('street-light', streetAmbient(look), lights);
    this.clouds.setTint(Phaser.Display.Color.HexStringToColor(mix('#7f7cc0', look.clouds, look.light)).color);
    this.clouds.setAlpha(isOvercast(look) ? 0.75 : 0.35 + 0.5 * look.light);
  }

  override update(time: number, delta: number): void {
    // The desk is at home. The room takes over from there, unless the player works with a line in the river.
    if (this.working && !this.fishing) this.leaveTo('room');
    if (this.riding) this.player.setDepth(this.player.y);
    else this.movePlayer(delta);
    const { look } = this.options.scenery;
    for (const passerby of this.passersby) passerby.update(delta, look.raining);
    this.clouds.tilePositionX += (CLOUD_SPEED * delta) / 1000;
    this.fireflies.update(time, look);
    this.fireworks.update(time, look, this.cameras.main.scrollX);
    this.falling.update(time, delta, look, this.cameras.main.scrollX);
    if (this.riding) this.follower?.setVisible(false);
    else this.follower?.follow(this.player, delta);
    const { cats } = this.options;
    this.strayBowl.setVisible(!cats.adopted && !cats.isHungry('black'));
    this.fishingLine.update(time, this.options.fishing);
    this.moveRain(delta, look.raining);

    if (this.leaving) return;
    if (this.riding) {
      this.setPrompt(null);
      return;
    }
    this.nearby = nearestInteractable(this.player, this.interactables);
    if (this.resting) this.setPrompt(this.fishing ? this.fishingLabel : 'Đứng dậy');
    else this.setPrompt(this.nearby && this.labelFor(this.nearby.id));
  }

  interact(): void {
    if (this.riding) return;
    if (this.resting && this.fishing) {
      if (this.options.fishing.hasBite) this.pullOut();
      else this.options.focus.toggle();
      return;
    }
    if (this.resting) {
      this.standUp();
      return;
    }
    const id = this.nearby?.id;
    switch (id) {
      case 'home':
        this.leaveTo('room');
        return;
      case 'train':
      case 'cafe':
      case 'books':
      case 'pho':
      case 'office':
        this.leaveTo(id);
        return;
      case 'phoCart':
        this.buyTreat('pho', 'bowl', this.abovePlayer());
        return;
      case 'grocery':
        this.options.openShop();
        return;
      case 'strayCat':
        this.tendCat('black', PROPS.strayCat);
        if (this.options.cats.adopted) this.follower = new FollowingCat(this, STRAY_FEET);
        return;
      case 'parkBench':
      case 'riverBench':
      case 'fishing':
        this.takeSeat(id);
        return;
      case 'homeStop':
        this.takeBus('homeStop', 'officeStop');
        return;
      case 'officeStop':
        this.takeBus('officeStop', 'homeStop');
        return;
    }
  }

  /** Sitting at the line, or about to. */
  private get fishing(): boolean {
    return this.chosenSeat === 'fishing';
  }

  private get fishingLabel(): string {
    if (this.options.fishing.hasBite) return PULL;
    return this.working ? 'Tạm dừng' : this.workLabel;
  }

  protected override sitOn(id: StreetInteractableId, seat: Point): void {
    if (id !== 'fishing') {
      super.sitOn(id, seat);
      return;
    }
    this.player.lookAway(seat);
    if (this.options.fishing.hasBite) this.pullOut();
    else this.options.fishing.cast();
  }

  private pullOut(): void {
    const { fishing, scenery, notify } = this.options;
    const catching = fishing.pull(scenery.look);
    if (!catching) return;
    const { fish, isNew } = catching;
    this.floatUp(`fish-${fish.id}`, { ...BOBBER_SPOT, w: 0, h: 0 }, 0);
    notify(`${isNew ? 'Lần đầu câu được' : 'Câu được'} ${fish.name}! +${fish.coins} xu`);
  }

  private labelFor(id: StreetInteractableId): string {
    if (id === 'fishing' && this.options.fishing.hasBite) return PULL;
    if (id === 'strayCat') return this.catLabel('black');
    return id === 'phoCart' ? this.treatLabel('pho') : LABELS[id];
  }

  protected override get canWalk(): boolean {
    return super.canWalk && !this.riding && !this.working;
  }

  protected override arrive(from: PlaceKey): void {
    // A focus session may have started during the ride.
    if (this.riding) this.ride?.cancel();
    this.riding = false;
    this.follower?.destroy();
    this.follower = null;
    super.arrive(from);
  }

  private takeBus(from: keyof typeof BUS_STOPS, to: keyof typeof BUS_STOPS): void {
    const stops = { from: BUS_STOPS[from].at, to: BUS_STOPS[to].at };
    this.riding = true;
    this.walkAlong([]);
    this.player.walk({ x: 0, y: 0 });
    for (const motorbike of this.motorbikes) motorbike.setTimeScale(HURRY);
    this.ride = new BusRide(this, this.player, {
      ...stops,
      laneY: stops.to.x > stops.from.x ? LANE_Y.right : LANE_Y.left,
      glowDepth: DEPTH.glow,
      lamps: this.options.scenery.look.lamps,
      onDone: () => {
        this.riding = false;
      },
    });
    this.addEngine(this.ride.bus);
  }

  protected entranceFrom(place: PlaceKey): Point {
    return place === 'room' || place === 'street' ? STREET_START : DOOR_STEPS[place];
  }

  /** Just over the umbrella. */
  private abovePlayer(): Rect {
    return { x: this.player.x, y: this.player.y - 42, w: 0, h: 0 };
  }

  private createStreet(): void {
    const origin = { x: 0, y: 0 };
    this.sky = this.addImage('street-sky', origin, DEPTH.sky).setScrollFactor(0);
    this.clouds = this.add
      .tileSprite(0, 0, GAME_WIDTH, CLOUDS_SIZE.h, 'clouds')
      .setOrigin(0)
      .setScrollFactor(0)
      .setDepth(DEPTH.clouds);
    // Far away, so it moves slower and its right end is reached together with the street's.
    this.addImage('skyline', origin, DEPTH.skyline).setScrollFactor(
      (SKYLINE_WIDTH - GAME_WIDTH) / (STREET_WIDTH - GAME_WIDTH),
      0,
    );
    this.addImage('street', origin, DEPTH.street);
    for (const id of PROP_IDS) {
      const image = this.addImage(id, PROPS[id], PROPS[id].y + PROPS[id].h);
      if (id === 'strayCat') this.stray = image;
    }
    this.strayBowl = this.addImage('catBowl', STRAY_BOWL_SPOT, STRAY_BOWL_SPOT.y + 5);
    for (const lamp of LAMP_POSTS) this.addImage('lamp-post', lamp, solidArea(lamp).y + lamp.footprint);
    for (const { sign } of Object.values(BUS_STOPS)) this.addImage('bus-sign', sign, sign.y + sign.h);

    this.fishingLine = new FishingLine(this, DEPTH.glow);

    this.addLight('street-light', DEPTH.light, STREET_WIDTH);
    const { park } = PLOTS;
    this.fireflies = new Fireflies(this, { x: park.x + 6, y: 56, w: park.w - 12, h: 30 }, 14, DEPTH.glow);
    this.addImage('street-glow', origin, DEPTH.glow);
    this.fireworks = new Fireworks(this, [PLOTS.park, PLOTS.river], DEPTH.glow);
    this.falling = new Falling(this, DEPTH.rain);
  }

  private createRain(): void {
    const { Between } = Phaser.Math;
    this.rain = Array.from({ length: RAIN_DROPS }, () => ({
      drop: this.add
        .rectangle(Between(0, GAME_WIDTH), Between(0, GAME_HEIGHT), 1, Between(3, 5), 0xb9c8f5, 0.38)
        .setOrigin(0)
        .setScrollFactor(0)
        .setVisible(this.options.scenery.look.raining)
        .setDepth(DEPTH.rain),
      speed: Between(150, 230),
    }));

    // Drops hitting the ground: each splash jumps to a new place a few times per second.
    this.splashes = Array.from({ length: SPLASHES }, () =>
      this.add.rectangle(0, 0, 3, 1, 0xb9c8f5, 0.45).setOrigin(0).setScrollFactor(0).setDepth(0),
    );
    this.time.addEvent({
      delay: 130,
      loop: true,
      callback: () => {
        const { raining } = this.options.scenery.look;
        for (const splash of this.splashes) {
          splash.setVisible(raining);
          if (Math.random() < 0.5) splash.setPosition(Between(0, GAME_WIDTH), Between(90, GAME_HEIGHT - 2));
        }
      },
    });
  }

  private moveRain(delta: number, raining: boolean): void {
    for (const { drop, speed } of this.rain) {
      const fall = (speed * delta) / 1000;
      drop.y += fall;
      drop.x -= fall * WIND;
      if (drop.y > GAME_HEIGHT) drop.setPosition(Phaser.Math.Between(0, GAME_WIDTH * 1.15), -5).setVisible(raining);
    }
  }

  /** Can be heard until it is destroyed. */
  private addEngine(engine: Phaser.GameObjects.Image): void {
    this.engines.add(engine);
    engine.once(Phaser.GameObjects.Events.DESTROY, () => this.engines.delete(engine));
  }

  private sendMotorbike(): void {
    if (this.riding) return;
    const { y, speed } = Phaser.Utils.Array.GetRandom([...MOTORBIKES]);
    const view = this.cameras.main.scrollX;
    const [from, to] = speed > 0 ? [view - 60, STREET_WIDTH + 80] : [view + GAME_WIDTH + 60, -80];
    const left = speed < 0;
    const bike = this.add.image(from, y, 'motorbike').setOrigin(0.5, 1).setFlipX(left).setDepth(y);
    this.addEngine(bike);
    const beam = this.add
      .image(from + (left ? -17 : 17), y - 20, 'headlight')
      .setOrigin(left ? 1 : 0, 0)
      .setFlipX(left)
      .setDepth(DEPTH.glow)
      .setAlpha(this.options.scenery.look.lamps)
      .setBlendMode(Phaser.BlendModes.ADD);
    const ride = this.tweens.add({
      targets: [bike, beam],
      x: `+=${to - from}`,
      duration: (Math.abs(to - from) / Math.abs(speed)) * 1000,
      onComplete: () => {
        this.motorbikes.delete(ride);
        bike.destroy();
        beam.destroy();
      },
    });
    this.motorbikes.add(ride);
  }
}
