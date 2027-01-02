import Phaser from 'phaser';
import { holidayPlantPainter, holidayWallPainter } from '../art/holidays';
import { plantPainter } from '../art/plants';
import { photosPainter } from '../art/portraits';
import { glassArea, LAMP, paintLightmap, skyPainter } from '../art/room';
import { GAME_HEIGHT, GAME_WIDTH } from '../config';
import { SESSIONS_TO_BLOOM } from '../garden/Garden';
import type { DecorItem } from '../decor/Decor';
import type { CatId } from '../pets/Cats';
import type { Decoration } from '../world/decorations';
import { roomSounds, type Soundscape } from '../audio/soundscape';
import type { Holiday } from '../scenery/calendar';
import type { Look } from '../scenery/look';
import { contains, overlaps, type Point, type Rect } from '../world/geometry';
import { FEET, WalkMap } from '../world/path';
import {
  BEHIND_CHAIR,
  CAT_BED,
  CAT_BOWL_SPOT,
  DESK_PERCH,
  DOORMAT,
  FLOOR,
  FURNITURE,
  FURNITURE_IDS,
  FIR_LIGHT,
  GIFT,
  GIFT_GIVER,
  GIFT_SPOT,
  HOLIDAY_PLANT,
  HOLIDAY_WALL,
  INTERACTABLES,
  LADDER_FOOT,
  PLAYER_START,
  POSTER,
  RADIO,
  ROOM_ENTRANCE,
  ROOM_SOLIDS,
  RUG,
  SEAT,
  SILL_BED,
  SILL_PLANT,
  solidArea,
  WINDOW,
  type InteractableId,
} from '../world/room';
import type { Interactable } from '../world/interactable';
import { DecorLayer } from './DecorLayer';
import { RoomCat, type CatWorld } from './RoomCat';
import { repaint } from './repaint';
import { Sunshine } from './Sunshine';
import { CAT_NAMES, type PlaceKey, type SceneOptions } from './WalkScene';
import { WindowRain } from './WindowRain';
import { WorkScene } from './WorkScene';

/** Flat things are drawn below 0..180; standing things use the y of their base as depth. */
const DEPTH = { backdrop: -10, sky: -9, rain: -8, wall: -7, rug: -6, light: 1000, effects: 1001 };

/** From the left of its picture, which ends with the loose thread. */
const YARN_MIDDLE = 5;
/** Between the curtains. */
const SUNNY_PANES = [
  { x: 134, w: 24 },
  { x: 162, w: 24 },
];
/** Longer than it takes from anywhere in the room. */
const CARRY_MS = 12_000;
const capital = (text: string) => text[0]!.toUpperCase() + text.slice(1);
/** Things that stay in their place. */
const FIXED = INTERACTABLES.filter(({ id }) => id !== 'cat' && id !== 'blackCat');

export class RoomScene extends WorkScene<InteractableId> {
  protected walkMap = new WalkMap(FLOOR, ROOM_SOLIDS);
  protected readonly entranceFacing = 'up';
  protected readonly effectsDepth = DEPTH.effects;
  protected readonly workSeat = SEAT;
  protected readonly behindChair = BEHIND_CHAIR;

  private lightmap!: Phaser.Textures.CanvasTexture;
  private decorLayer!: DecorLayer;
  private rain!: WindowRain;
  private sunshine!: Sunshine;
  protected override readonly blackoutNews = 'Cúp điện rồi! Lại bàn thắp nến nhé.';
  private lampOn = true;
  private cats!: Record<CatId, RoomCat>;
  /** What the room is decorated for. */
  private holiday: Holiday | null = null;
  private holidayPieces: Phaser.GameObjects.Image[] = [];
  private holidayZone!: Phaser.GameObjects.Zone;
  private bowl!: Phaser.GameObjects.Image;
  private gift!: Phaser.GameObjects.Image;
  /** Time left for a cat to carry its gift to the door. */
  private carryMs = 0;

  constructor(options: SceneOptions) {
    super('room', options);
  }

  create(): void {
    this.createRoom();
    this.createPlayer(PLAYER_START, FLOOR);
    this.createCollisions();
    this.unlockMusicOn(['turntable', 'radio', 'desk']);
    this.options.neighbours.subscribe(({ friends }) => repaint(this, 'photos', photosPainter(friends)));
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
        const { playing, radio } = this.options.music.state;
        if (playing) this.floatUp('note', radio ? RADIO : FURNITURE.turntable, radio ? 3 : 8);
      },
    });
    this.time.addEvent({ delay: 2600, loop: true, callback: () => this.dream('home') });
    this.time.addEvent({ delay: 3300, loop: true, callback: () => this.dream('black') });

    const { cats } = this.options;
    const { black } = this.cats;
    black.setVisible(cats.adopted);
    cats.subscribe(({ adopted }) => {
      // Waits with the hearts until the player is home, too: nothing moves here before that.
      if (adopted && !black.visible) {
        for (const spread of [3, 8, 8]) this.floatUp('heart', black.area, spread);
        this.purr();
      }
      black.setVisible(adopted);
    });

    let wasWaiting = this.options.gifts.waiting !== null;
    this.options.gifts.subscribe(({ waiting }) => {
      if (waiting) this.gift.setTexture(`gift-${waiting.id}`);
      if (waiting && !wasWaiting && this.scene.isActive()) this.carry(this.cats[waiting.by]);
      wasWaiting = waiting !== null;
    });

    let grownTo: string | null = null;
    this.options.garden.subscribe(({ save: { sown }, stage, isRipe }) => {
      const picture = `${sown?.kind} ${stage}`;
      if (picture === grownTo) return;
      if (isRipe && grownTo) this.glitter();
      grownTo = picture;
      repaint(this, 'sillPlant', plantPainter(sown?.kind ?? null, stage ?? 0));
    });
    this.time.addEvent({
      delay: 3700,
      loop: true,
      callback: () => {
        if (this.options.garden.isRipe) this.floatUp('sparkle', SILL_PLANT, 6);
      },
    });

    // The cat on the desk can be petted without getting up.
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      const { home } = this.cats;
      if (this.posture !== 'seated' || !contains(home.area, { x: pointer.worldX, y: pointer.worldY })) return;
      this.floatUp('heart', home.area, 4);
      this.purr();
    });
  }

  override update(time: number, delta: number): void {
    const wasSeated = this.posture === 'seated';
    super.update(time, delta);
    // Nobody works in the dark.
    if (!wasSeated && this.posture === 'seated' && this.options.scenery.look.blackout) this.burnCandles(true);
    this.rain.update(delta, this.options.scenery.look);
    this.sunshine.update(time, delta);
    this.bowl.setVisible(!this.options.cats.isHungry('home'));
    this.carryMs -= delta;
    this.gift.setVisible(this.hasGift);
    this.updateCats(delta);
  }

  protected get interactables(): readonly Interactable<InteractableId>[] {
    const catAt = (id: InteractableId, { anchor, area: { x, y, w, h } }: RoomCat) => ({
      id,
      anchor,
      hitArea: { x: x - 4, y: y - 5, w: w + 8, h: h + 9 },
    });
    const { home, black } = this.cats;
    // Cats come first: a tap on one means the cat, not what it is lying on.
    return [catAt('cat', home), ...(black.visible ? [catAt('blackCat', black)] : []), ...(this.hasGift ? [GIFT] : []), ...FIXED];
  }

  private get hasGift(): boolean {
    return this.options.gifts.waiting !== null && this.carryMs <= 0;
  }

  /** The gift appears when the cat puts it down, or after a while if something came up on the way. */
  private carry(cat: RoomCat): void {
    const putDown = () => {
      this.carryMs = 0;
      this.floatUp('sparkle', { ...GIFT_SPOT, y: GIFT_SPOT.y - 12, w: 0, h: 0 }, 5);
    };
    if (cat.bring(GIFT_GIVER, putDown)) this.carryMs = CARRY_MS;
  }

  private takeGift(): void {
    const { gifts, diary, notify } = this.options;
    const taken = gifts.pickUp();
    if (!taken) return;
    const { gift, by, isNew } = taken;
    diary.note(`gift:${gift.id}`);
    this.floatUp(`gift-${gift.id}`, { ...GIFT_SPOT, y: GIFT_SPOT.y - 14, w: 0, h: 0 }, 0);
    for (const spread of [3, 8]) this.floatUp('heart', this.cats[by].area, spread);
    this.purr();
    notify(`${capital(CAT_NAMES[by])} tặng bạn ${gift.name}! +${gift.coins} xu.${isNew ? ' Món mới trong bộ sưu tập.' : ''}`);
  }

  private glitter(): void {
    for (const spread of [2, 6, 8]) this.floatUp('sparkle', SILL_PLANT, spread);
  }

  private tendPlant(): void {
    const { garden, scenery, diary, notify } = this.options;
    if (garden.stage === null) {
      garden.sow(scenery.look);
      notify(`Đã gieo hạt. Xong ${SESSIONS_TO_BLOOM} phiên tập trung là cây nở.`);
      return;
    }
    const harvest = garden.harvest(scenery.look);
    if (!harvest) {
      notify(`Cây đang lớn, xong thêm ${SESSIONS_TO_BLOOM - garden.stage} phiên là nở.`);
      return;
    }
    const { plant, isNew } = harvest;
    diary.note(`plant:${plant.id}`);
    this.glitter();
    notify(`${isNew ? 'Lần đầu trồng được' : 'Thu hoạch'} ${plant.name}! +${plant.coins} xu. Đã gieo hạt mới.`);
  }

  private updateCats(delta: number): void {
    const { home, black } = this.cats;
    const { x, y } = this.player.body.velocity;
    const wanted = this.tapped?.id ?? (x !== 0 || y !== 0 ? this.nearby?.id : undefined);
    if (wanted === 'cat') home.waitHere();
    if (wanted === 'blackCat') black.waitHere();
    home.live(delta, this.player);
    if (black.visible) black.live(delta, this.player);
  }

  /** A cat that has eaten today also dreams of something nice. */
  private dream(id: CatId): void {
    const cat = this.cats[id];
    if (!cat.visible || !cat.asleep) return;
    const happy = !this.options.cats.isHungry(id) && Math.random() < 0.5;
    this.floatUp(happy ? 'heart' : 'snore', cat.area, 2);
  }

  protected sounds(look: Look): Soundscape {
    return roomSounds(look, this.options.decor.items.some((item) => item.visible && item.decoration.id === 'fireplace'));
  }

  protected paintLook(look: Look): void {
    repaint(this, 'sky', skyPainter(look));
    this.sunshine.paint(look);
    this.celebrate(look.holiday);
    this.paintRoomLight();
  }

  protected entranceFrom(place: PlaceKey): Point {
    return place === 'roof' ? LADDER_FOOT : ROOM_ENTRANCE;
  }

  protected use(id: InteractableId): void {
    switch (id) {
      case 'gift':
        this.takeGift();
        return;
      case 'desk':
        this.options.focus.toggle();
        return;
      case 'lamp':
        if (this.options.scenery.look.blackout) {
          this.burnCandles(!this.candles.lit);
          return;
        }
        this.lampOn = !this.lampOn;
        this.paintRoomLight();
        return;
      case 'turntable':
        this.options.music.toggle();
        return;
      case 'radio':
        this.options.music.setRadio(!this.hearsRadio);
        return;
      case 'mirror':
        this.options.openOutfit();
        return;
      case 'sillPlant':
        this.tendPlant();
        return;
      case 'ladder':
        this.leaveTo('roof');
        return;
      case 'cat':
        if (this.tendCat('home', this.cats.home.area)) this.cats.home.eat();
        return;
      case 'blackCat':
        this.tendCat('black', this.cats.black.area);
        return;
      case 'door':
        this.leaveTo('street');
        return;
    }
  }

  protected labelFor(id: InteractableId): string {
    switch (id) {
      case 'gift':
        return 'Nhận quà của mèo';
      case 'desk':
        return this.workLabel;
      case 'lamp':
        if (this.options.scenery.look.blackout) return this.candles.lit ? 'Thổi nến' : 'Thắp nến';
        return this.lampOn ? 'Tắt đèn' : 'Bật đèn';
      case 'turntable':
        return this.options.music.state.playing ? 'Dừng nhạc' : 'Bật nhạc';
      case 'radio':
        return this.hearsRadio ? 'Tắt radio' : 'Bật radio';
      case 'mirror':
        return 'Đổi ngoại hình';
      case 'sillPlant':
        return this.options.garden.isRipe ? 'Thu hoạch' : this.options.garden.stage === null ? 'Gieo hạt' : 'Ngắm cây';
      case 'ladder':
        return 'Lên sân thượng';
      case 'cat':
        return this.catLabel('home');
      case 'blackCat':
        return this.catLabel('black');
      case 'door':
        return this.options.mailbox.waiting > 0 ? 'Ra phố lấy thư' : 'Ra phố';
    }
  }

  /** At home that is up to the player, unless they are busy. */
  protected override get lightsCandles(): boolean {
    return this.working;
  }

  private get hearsRadio(): boolean {
    const { radio, playing } = this.options.music.state;
    return radio && playing;
  }

  private celebrate(holiday: Holiday | null): void {
    if (holiday === this.holiday) return;
    this.holiday = holiday;
    if (holiday) {
      repaint(this, 'holiday-plant', holidayPlantPainter(holiday));
      repaint(this, 'holiday-wall', holidayWallPainter(holiday));
    }
    for (const piece of this.holidayPieces) piece.setVisible(holiday !== null);
    (this.holidayZone.body as Phaser.Physics.Arcade.StaticBody).enable = holiday !== null;
    this.updateDecor(this.options.decor.items);
  }

  /** Where things stand that are not always in the room. */
  private get blocked(): Rect[] {
    return this.holiday ? [...this.decorLayer.blocked, solidArea(HOLIDAY_PLANT)] : this.decorLayer.blocked;
  }

  private createRoom(): void {
    this.addImage('backdrop', { x: 0, y: 0 }, DEPTH.backdrop);
    this.addImage('sky', glassArea(WINDOW), DEPTH.sky);
    this.addImage('window', WINDOW, DEPTH.wall);
    this.addImage('sillPlant', SILL_PLANT, DEPTH.wall + 0.5);
    this.bowl = this.addImage('catBowl', CAT_BOWL_SPOT, CAT_BOWL_SPOT.y + 5);
    this.gift = this.add.image(GIFT_SPOT.x, GIFT_SPOT.y, 'gift-button').setOrigin(0.5, 1).setDepth(GIFT_SPOT.y).setVisible(false);
    this.addImage('poster', POSTER, DEPTH.wall);
    this.addImage('rug', RUG, DEPTH.rug);
    this.addImage('doormat', DOORMAT, DEPTH.rug);
    for (const id of FURNITURE_IDS) {
      const item = FURNITURE[id];
      this.addImage(id, item, item.y + item.h);
    }
    this.addImage('radio', RADIO, FURNITURE.shelf.y + FURNITURE.shelf.h + 0.5);
    // Above the light, so that it glows in the dark.
    const dial = this.add.rectangle(RADIO.x + 8, RADIO.y + 5, 5, 2, 0xffd98a).setOrigin(0).setDepth(DEPTH.effects);
    this.options.music.subscribe(() => dial.setVisible(this.hearsRadio));
    this.holidayPieces = [
      this.addImage('holiday-plant', HOLIDAY_PLANT, HOLIDAY_PLANT.y + HOLIDAY_PLANT.h),
      this.addImage('holiday-wall', HOLIDAY_WALL, DEPTH.wall),
    ].map((piece) => piece.setVisible(false));
    this.holidayZone = this.addSolid(solidArea(HOLIDAY_PLANT));
    (this.holidayZone.body as Phaser.Physics.Arcade.StaticBody).enable = false;
    this.decorLayer = new DecorLayer(this, this.options.decor.items, DEPTH);

    const world: CatWorld = {
      floor: FLOOR,
      map: () => this.walkMap,
      avoid: FIXED.map(({ anchor }) => anchor),
      working: () => this.posture === 'seated',
      yarn: () => {
        const yarn = this.decorLayer.find('yarn');
        return yarn && { x: yarn.x + YARN_MIDDLE, y: yarn.y + yarn.height };
      },
      rollYarn: (to) => this.rollYarn(to),
    };
    this.cats = {
      home: new RoomCat(this, { lie: 'cat', sit: 'cat-sit', walk: 'cat-walk' }, world, {
        bed: CAT_BED,
        desk: DESK_PERCH,
      }),
      black: new RoomCat(this, { lie: 'strayCat', sit: 'blackCat-sit', walk: 'blackCat-walk' }, world, {
        bed: SILL_BED,
      }),
    };

    this.lightmap = this.textures.createCanvas('light', GAME_WIDTH, GAME_HEIGHT)!;
    this.addImage('light', { x: 0, y: 0 }, DEPTH.light).setBlendMode(Phaser.BlendModes.MULTIPLY);

    this.rain = new WindowRain(this, glassArea(WINDOW), DEPTH.rain, 22, this.options.scenery.look);
    this.sunshine = new Sunshine(this, SUNNY_PANES, 92, { floor: DEPTH.rug + 0.5, air: DEPTH.effects });
  }

  private rollYarn(to: Point): void {
    const yarn = this.decorLayer.find('yarn');
    if (!yarn) return;
    const end = { x: to.x - YARN_MIDDLE, y: to.y - yarn.height };
    this.tweens.killTweensOf(yarn);
    this.tweens.add({
      targets: yarn,
      ...end,
      duration: 20 * Math.hypot(end.x - yarn.x, end.y - yarn.y),
      ease: 'Quad.easeOut',
      onUpdate: () => {
        // Turns over every few pixels.
        yarn.setFlipX(Math.floor((yarn.x + yarn.y) / 5) % 2 === 0).setDepth(yarn.y + yarn.height);
      },
    });
  }

  private createCollisions(): void {
    const solids = FURNITURE_IDS.map((id) => {
      const zone = this.addSolid(solidArea(FURNITURE[id]));
      if (id === 'chair') this.chairBody = zone.body as Phaser.Physics.Arcade.StaticBody;
      return zone;
    });
    this.physics.add.collider(this.player, [...solids, this.holidayZone, ...this.decorLayer.zones]);
  }

  /** Puts decorations in or out of the room. Returns the ones that just appeared. */
  private updateDecor(items: readonly DecorItem[]): Decoration[] {
    const appeared = this.decorLayer.sync(items);
    this.walkMap = new WalkMap(FLOOR, [...ROOM_SOLIDS, ...this.blocked]);
    for (const cat of Object.values(this.cats)) cat.reroute();
    this.paintRoomLight();

    // Something may have appeared right where the player stands, or across their path.
    const feet = { x: this.player.x + FEET.x, y: this.player.y + FEET.y, w: FEET.w, h: FEET.h };
    if (this.blocked.some((area) => overlaps(area, feet))) {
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

  private paintRoomLight(): void {
    paintLightmap(this.lightmap.context, this.options.scenery.look, [
      ...(this.lampOn ? [LAMP] : []),
      ...(this.holiday === 'christmas' ? [FIR_LIGHT] : []),
      ...this.decorLayer.lights,
      ...this.candles.lights,
    ]);
    this.lightmap.refresh();
  }
}
