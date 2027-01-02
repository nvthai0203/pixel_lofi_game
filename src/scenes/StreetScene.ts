import Phaser from 'phaser';
import { CLOUDS_SIZE } from '../art/sky';
import { lampPostPainter, SKYLINE_WIDTH, skylinePainter, streetAmbient, streetGlowPainter, streetPainter, streetSkyPainter } from '../art/street';
import { GAME_WIDTH } from '../config';
import { streetSounds, type Soundscape } from '../audio/soundscape';
import { isOvercast, mix, scaleRgb, type Look } from '../scenery/look';
import type { Point, Rect } from '../world/geometry';
import { nearestInteractable } from '../world/interactable';
import { WalkMap } from '../world/path';
import { solidArea } from '../world/room';
import {
  BOBBER_SPOT,
  BUS_STOPS,
  BYSTANDERS,
  DOOR_STEPS,
  LAMP_POSTS,
  MAILBOX,
  MARKET_LIGHT,
  PASSERSBY,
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
  STREET_TALKS,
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
import { Rainfall } from './Rainfall';
import { repaint } from './repaint';
import { Umbrella } from './Umbrella';
import { WalkScene, type PlaceKey, type SceneOptions } from './WalkScene';

/** Standing things use the y of their base as depth, as in the room. */
const DEPTH = { sky: -10, clouds: -9.5, skyline: -9, street: -8, light: 1000, glow: 1001, rain: 1002, effects: 1003 };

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
  mailbox: 'Mở hòm thư',
  train: 'Lên tàu',
  market: 'Vào chợ đêm',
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

export class StreetScene extends WalkScene<StreetInteractableId> {
  protected walkMap = new WalkMap(STREET_FLOOR, STREET_SOLIDS);
  protected readonly entranceFacing = 'down';
  protected readonly effectsDepth = DEPTH.effects;
  protected override readonly seats = STREET_SEATS;

  private stray!: Phaser.GameObjects.Image;
  private strayBowl!: Phaser.GameObjects.Image;
  /** Over the mailbox while there is something in it. */
  private envelope!: Phaser.GameObjects.Image;
  /** The stray on its way to its new home, until the player leaves the street. */
  private follower: FollowingCat | null = null;
  private umbrella!: Umbrella;
  private passersby: Passerby[] = [];
  /** Those who stand still need an umbrella as well. */
  private bystanders: { person: Phaser.GameObjects.Sprite; umbrella: Umbrella }[] = [];
  private readonly motorbikes = new Set<Phaser.Tweens.Tween>();
  /** Everything that drives past. */
  private readonly engines = new Set<Phaser.GameObjects.Image>();
  private ride: BusRide | null = null;
  /** From calling the bus until getting off. */
  private riding = false;
  private clouds!: Phaser.GameObjects.TileSprite;
  private sky!: Phaser.GameObjects.Image;
  private fireflies!: Fireflies;
  private strayFireflies!: Fireflies;
  private falling!: Falling;
  private fireworks!: Fireworks;
  private fishingLine!: FishingLine;
  private rain!: Rainfall;

  constructor(options: SceneOptions) {
    super('street', options);
  }

  protected get interactables(): typeof STREET_INTERACTABLES {
    const { cats, scenery } = this.options;
    return STREET_INTERACTABLES.filter(
      ({ id }) => (id !== 'strayCat' || !cats.adopted) && (id !== 'market' || scenery.look.market),
    );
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
    this.passersby = PASSERSBY.map(
      ({ look, x, y, speed, strolls }) =>
        new Passerby(this, { texture: `passerby-${look}`, umbrella: `umbrella-${look}`, strolls }, x, y, speed),
    );
    this.bystanders = BYSTANDERS.map((who, i) => ({
      person: this.addBystander(who),
      umbrella: new Umbrella(this, `umbrella-${i % PASSERSBY.length}`),
    }));
    STREET_TALKS.forEach((pair, i) => this.keepTalking(pair.map((one) => BYSTANDERS[one]!.at), 3300 + i * 700));
    this.rain = new Rainfall(this, DEPTH.rain, 90, this.options.scenery.look.raining);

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
    const all = look.market ? [...STREET_LIGHTS, MARKET_LIGHT] : STREET_LIGHTS;
    const lights = all.map((light) => ({ ...light, color: scaleRgb(light.color, look.lamps) }));
    this.paintLight('street-light', look, streetAmbient(look), lights);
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
    for (const { person, umbrella } of this.bystanders) umbrella.hold(person, look.raining);
    this.clouds.tilePositionX += (CLOUD_SPEED * delta) / 1000;
    this.fireflies.update(time, look);
    this.strayFireflies.update(time, look);
    this.fireworks.update(time, look, this.cameras.main.scrollX);
    this.falling.update(time, delta, look, this.cameras.main.scrollX);
    if (this.riding) this.follower?.setVisible(false);
    else this.follower?.follow(this.player, delta);
    const { cats } = this.options;
    this.strayBowl.setVisible(!cats.adopted && !cats.isHungry('black'));
    this.envelope.setVisible(this.options.mailbox.waiting > 0);
    this.fishingLine.update(time, this.options.fishing);
    this.rain.update(delta, look.raining);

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
      case 'market':
      case 'cafe':
      case 'books':
      case 'pho':
      case 'office':
        this.leaveTo(id);
        return;
      case 'mailbox': {
        const letters = this.options.mailbox.collect(new Date());
        this.options.diary.note(...letters.map(({ from }) => `letter:${from}` as const));
        this.options.openMail(letters);
        return;
      }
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
    const { fishing, scenery, diary, notify } = this.options;
    const catching = fishing.pull(scenery.look);
    if (!catching) return;
    const { fish, isNew } = catching;
    diary.note(`fish:${fish.id}`);
    this.floatUp(`fish-${fish.id}`, { ...BOBBER_SPOT, w: 0, h: 0 }, 0);
    notify(`${isNew ? 'Lần đầu câu được' : 'Câu được'} ${fish.name}! +${fish.coins} xu`);
  }

  private labelFor(id: StreetInteractableId): string {
    if (id === 'fishing' && this.options.fishing.hasBite) return PULL;
    if (id === 'strayCat') return this.catLabel('black');
    if (id === 'mailbox' && this.options.mailbox.waiting > 0) return 'Lấy thư';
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
    return place === 'room' || place === 'roof' || place === 'street' ? STREET_START : DOOR_STEPS[place];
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

    this.envelope = this.addImage('envelope', { x: MAILBOX.x + 3, y: MAILBOX.y - 20 }, DEPTH.glow);
    this.tweens.add({ targets: this.envelope, y: '+=3', duration: 900, ease: 'Sine.InOut', yoyo: true, repeat: -1 });

    this.fishingLine = new FishingLine(this, DEPTH.glow);

    this.addLight('street-light', DEPTH.light, STREET_WIDTH);
    const { park } = PLOTS;
    this.fireflies = new Fireflies(this, { x: park.x + 6, y: 56, w: park.w - 12, h: 30 }, 14, DEPTH.glow);
    this.strayFireflies = new Fireflies(this, { x: 0, y: 40, w: STREET_WIDTH, h: 90 }, 110, DEPTH.glow, true);
    this.addImage('street-glow', origin, DEPTH.glow);
    this.fireworks = new Fireworks(this, [PLOTS.park, PLOTS.river], DEPTH.glow);
    this.falling = new Falling(this, DEPTH.rain);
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
