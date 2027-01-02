import Phaser from 'phaser';
import { marketPainter } from '../art/market';
import { parasolPainter } from '../art/roof';
import { streetAmbient } from '../art/street';
import { marketSounds, type Soundscape } from '../audio/soundscape';
import { RINGS, TOSS_PRICE } from '../market/ringToss';
import { scaleRgb, type Look } from '../scenery/look';
import type { TreatId } from '../shop/Wallet';
import { MARKET_ITEMS, PRIZES } from '../world/decorations';
import type { Point } from '../world/geometry';
import {
  BEHIND_MARKET_STOOL,
  LISTENING_SEAT,
  MARKET_DOORMAT,
  MARKET_ENTRANCE,
  MARKET_FLOOR,
  MARKET_FURNITURE,
  MARKET_GUESTS,
  MARKET_INTERACTABLES,
  MARKET_LANES,
  MARKET_LIGHTS,
  MARKET_PARASOL,
  MARKET_SEAT,
  MARKET_SOLIDS,
  MARKET_WIDTH,
  MUSICIAN,
  SELLERS,
  SNACK_SPOT,
  type MarketInteractableId,
} from '../world/market';
import { WalkMap } from '../world/path';
import { Falling } from './Falling';
import { Fireflies } from './Fireflies';
import { Fireworks } from './Fireworks';
import { Passerby } from './Passerby';
import { Rainfall } from './Rainfall';
import { repaint } from './repaint';
import { RingBooth } from './RingBooth';
import { Umbrella } from './Umbrella';
import type { PlaceKey, SceneOptions } from './WalkScene';
import { WorkScene } from './WorkScene';

/** As on the street: standing things use the y of their base as depth. */
const DEPTH = { ground: -8, flat: -6, light: 1000, glow: 1001, rain: 1002, effects: 1003 };

const F = MARKET_FURNITURE;
const CHAIR = MARKET_SOLIDS[Object.keys(F).indexOf('ownChair')]!;
const STAR_LANTERN = MARKET_ITEMS[0]!;
/** What can be eaten here, with its picture. */
const SNACKS = { che: 'che', banhTrang: 'rice-paper' } as const satisfies Partial<Record<TreatId, string>>;
const SNACK_IDS = Object.keys(SNACKS) as (keyof typeof SNACKS)[];

/** The market in the lane next to the house. Open in the evening at the weekend. */
export class MarketScene extends WorkScene<MarketInteractableId> {
  protected readonly walkMap = new WalkMap(MARKET_FLOOR, MARKET_SOLIDS);
  protected readonly interactables = MARKET_INTERACTABLES;
  protected readonly entranceFacing = 'up';
  protected readonly effectsDepth = DEPTH.effects;
  protected readonly workSeat = MARKET_SEAT;
  protected readonly behindChair = BEHIND_MARKET_STOOL;
  protected override readonly seats = { music: LISTENING_SEAT };

  private booth!: RingBooth;
  private passersby: Passerby[] = [];
  private umbrella!: Umbrella;
  private rain!: Rainfall;
  private falling!: Falling;
  private fireworks!: Fireworks;
  private fireflies!: Fireflies;
  /** The lanterns over the lane. */
  private strings!: Phaser.GameObjects.Image;
  private guitar!: Phaser.GameObjects.Image;
  /** Snacks on the table until a session is finished. */
  private readonly snacks = new Map<TreatId, Phaser.GameObjects.Image>();
  /** The phrase on the guitar that can be heard now, and when to go on with the next. */
  private playing: { stop: () => void; until: number } | null = null;
  private phrase = 0;

  constructor(options: SceneOptions) {
    super('market', options);
  }

  create({ from }: { from: PlaceKey }): void {
    this.build();
    this.furnish();
    this.createPlayer(MARKET_ENTRANCE, MARKET_FLOOR, MARKET_WIDTH);
    const zones = MARKET_SOLIDS.map((solid) => this.addSolid(solid));
    this.physics.add.collider(this.player, zones);
    this.chairBody = zones[MARKET_SOLIDS.indexOf(CHAIR)]!.body as Phaser.Physics.Arcade.StaticBody;
    this.unlockMusicOn(['table', 'music']);
    this.umbrella = new Umbrella(this, 'umbrella-player');
    this.events.on(Phaser.Scenes.Events.POST_UPDATE, () => {
      this.umbrella.hold(this.player, this.options.scenery.look.raining && this.posture !== 'seated');
    });
    // A tap anywhere throws, like the button does.
    this.input.on('pointerdown', () => this.booth.throw());
    this.arrive(from);
  }

  override update(time: number, delta: number): void {
    const { look } = this.options.scenery;
    if (this.working && this.booth.isOpen) this.giveBack();
    this.booth.update(delta);
    this.momentary = this.booth.isOpen ? `Ném! (còn ${this.booth.ringsLeft} vòng)` : null;
    super.update(time, delta);
    if (!look.market && !this.working && !this.leaving) this.close();

    for (const passerby of this.passersby) passerby.update(delta, look.raining);
    this.rain.update(delta, look.raining);
    this.falling.update(time, delta, look, this.cameras.main.scrollX);
    this.fireworks.update(time, look, this.cameras.main.scrollX);
    this.fireflies.update(time, look);
    for (const [id, image] of this.snacks) image.setVisible(this.options.wallet.treat === id);
    this.playGuitar(time);
  }

  override interact(): void {
    if (this.booth.isOpen && !this.working) this.booth.throw();
    else super.interact();
  }

  protected override get canWalk(): boolean {
    return super.canWalk && !this.booth.isOpen;
  }

  protected override arrive(from: PlaceKey): void {
    this.booth.cancel();
    super.arrive(from);
  }

  protected entranceFrom(): Point {
    return MARKET_ENTRANCE;
  }

  protected sounds(look: Look): Soundscape {
    return marketSounds(look, this.player.x - F.grill.x - F.grill.w / 2);
  }

  protected override sitOn(_id: MarketInteractableId, seat: Point): void {
    this.player.lookAway(seat);
  }

  protected labelFor(id: MarketInteractableId): string {
    const { balance, owned } = this.options.wallet;
    const price = (action: string, coins: number) =>
      coins > balance ? `${action}: ${coins} xu, còn thiếu ${coins - balance}` : `${action} (${coins} xu)`;
    switch (id) {
      case 'khoa':
        return this.talkLabel('khoa');
      case 'sweets':
        return this.treatLabel('che');
      case 'grill':
        return this.treatLabel('banhTrang');
      case 'toss':
        return price(`Ném ${RINGS} vòng`, TOSS_PRICE);
      case 'music':
        return 'Ngồi nghe đàn';
      case 'lanterns':
        return owned.includes(STAR_LANTERN.id) ? 'Ngắm đèn lồng' : price('Mua đèn ông sao', STAR_LANTERN.price);
      case 'table':
        return this.workLabel;
      case 'guests':
      case 'frontGuests':
        return 'Chào mọi người';
      case 'door':
        return 'Ra phố';
    }
  }

  protected use(id: MarketInteractableId): void {
    const { focus, wallet, diary, notify } = this.options;
    switch (id) {
      case 'khoa':
        this.talkTo('khoa', id);
        return;
      case 'sweets':
        this.buyTreat('che', SNACKS.che, { x: SELLERS.sweets.x, y: 56, w: 0, h: 0 });
        return;
      case 'grill':
        this.buyTreat('banhTrang', SNACKS.banhTrang, { x: SELLERS.grill.x, y: 56, w: 0, h: 0 });
        return;
      case 'toss':
        if (!wallet.pay(TOSS_PRICE)) return;
        this.player.lookAway(this.player);
        this.booth.start();
        return;
      case 'music':
        this.takeSeat(id);
        return;
      case 'lanterns':
        if (wallet.buyDecoration(STAR_LANTERN.id)) {
          diary.note(`decor:${STAR_LANTERN.id}`);
          notify('Đèn ông sao đã treo trong phòng bạn.');
        }
        for (const spread of [6, 26, 30]) this.floatUp('sparkle', { ...F.lanterns, y: 60 }, spread);
        return;
      case 'table':
        focus.toggle();
        return;
      case 'guests':
        this.talk(0);
        this.talk(1);
        return;
      case 'frontGuests':
        this.talk(2);
        this.talk(3);
        return;
      case 'door':
        this.leaveTo('street');
        return;
    }
  }

  protected paintLook(look: Look): void {
    repaint(this, 'market', marketPainter(look));
    repaint(this, 'market-parasol', parasolPainter(look));
    this.strings.setTint(look.blackout ? 0x4a4a78 : 0xffffff);
    // Someone may still be at work after the market has closed.
    const lights = MARKET_LIGHTS.map((light) => ({ ...light, color: scaleRgb(light.color, look.lamps) }));
    this.paintLight('market-light', look, streetAmbient(look), lights);
  }

  /** The stalls pack up around midnight. */
  private close(): void {
    this.options.notify('Chợ đêm tan rồi, tối cuối tuần lại mở.');
    this.leaveTo('street');
  }

  /** A focus session starts in the middle of a game. */
  private giveBack(): void {
    this.booth.cancel();
    this.options.wallet.earn(TOSS_PRICE);
  }

  private finishToss(hits: number, won: boolean): void {
    const { wallet, diary, notify } = this.options;
    if (!won) {
      notify(hits > 0 ? `Trúng ${hits}/${RINGS}, suýt nữa thì có quà.` : 'Hụt cả ba vòng mất rồi.');
      return;
    }
    for (const spread of [4, 10, 14]) this.floatUp('sparkle', { x: this.player.x, y: this.player.y - 30, w: 0, h: 0 }, spread);
    const prize = PRIZES.find(({ id }) => !wallet.owned.includes(id));
    if (prize) {
      wallet.win(prize.id);
      diary.note(`decor:${prize.id}`);
      this.floatUp(prize.id, { x: this.player.x, y: this.player.y - 36, w: 0, h: 0 }, 0);
      notify(`Trúng ${hits}/${RINGS}! Được ${prize.name.toLowerCase()}, để sẵn trên giường bạn.`);
    } else {
      wallet.earn(TOSS_PRICE);
      notify(`Trúng ${hits}/${RINGS}! Hết quà mới rồi nên bạn được trả lại ${TOSS_PRICE} xu.`);
    }
  }

  private playGuitar(time: number): void {
    const listening = this.resting && !this.leaving;
    if (!listening) {
      this.playing?.stop();
      this.playing = null;
    } else if (!this.playing || time >= this.playing.until) {
      this.options.diary.note('guitar');
      const { seconds, stop } = this.options.music.playPhrase(this.phrase++, 'guitar');
      this.playing = { stop, until: time + seconds * 1000 };
    }
  }

  private talk(guest: number): void {
    const { x, y } = MARKET_GUESTS[guest]!;
    this.floatUp('bubble', { x, y: y - 30, w: 0, h: 0 }, 1);
  }

  private build(): void {
    const origin = { x: 0, y: 0 };
    this.addImage('market', origin, DEPTH.ground);
    this.addImage('doormat', MARKET_DOORMAT, DEPTH.flat);
    for (const [texture, item] of [
      ['market-sweets', F.sweets],
      ['market-toss', F.toss],
      ['market-grill', F.grill],
      ['market-lanterns', F.lanterns],
      ['stool', F.listeningStool],
      ['market-table', F.table],
      ['stool', F.ownChair],
      ['pho-small-table', F.guestTable],
      ['pho-small-table', F.frontTable],
    ] as const) {
      this.addImage(texture, item, item.y + item.h);
    }
    this.addImage('market-parasol', MARKET_PARASOL, F.table.y + F.table.h - 1);
    for (const id of SNACK_IDS) this.snacks.set(id, this.addImage(SNACKS[id], SNACK_SPOT, F.table.y + F.table.h + 0.1));

    this.addLight('market-light', DEPTH.light, MARKET_WIDTH);
    this.strings = this.addImage('market-glow', origin, DEPTH.glow);
    this.fireflies = new Fireflies(this, { x: 0, y: 40, w: MARKET_WIDTH, h: 70 }, 26, DEPTH.glow, true);
    this.rain = new Rainfall(this, DEPTH.rain, MARKET_FLOOR.y, this.options.scenery.look.raining);
    this.falling = new Falling(this, DEPTH.rain);
    this.fireworks = new Fireworks(this, [{ x: 0, w: MARKET_WIDTH }], DEPTH.glow);
    this.booth = new RingBooth(this, DEPTH.glow, (hits, won) => this.finishToss(hits, won));
  }

  private furnish(): void {
    this.addStaff('barista', SELLERS.sweets);
    this.addStaff('colleague-6', SELLERS.toss);
    this.addStaff('cook', SELLERS.grill);
    this.addStaff('bookseller', SELLERS.lanterns);
    MARKET_GUESTS.forEach((at, i) => this.addPerson(['friend-0', 'colleague-3', 'friend-1', 'colleague-1'][i]!, at, 'resting-idle'));

    this.addImage('market-stage', { x: MUSICIAN.x - 23, y: MUSICIAN.y - 30 }, DEPTH.flat);
    this.addImage('stool', { x: MUSICIAN.x - 7, y: MUSICIAN.y - 11 }, MUSICIAN.y - 1);
    this.addNeighbour('khoa', 'musician', MUSICIAN, 'resting-idle');
    this.guitar = this.addImage('held-guitar', { x: MUSICIAN.x - 10, y: MUSICIAN.y - 13 }, MUSICIAN.y + 0.1);
    this.addImage('coin-hat', { x: MUSICIAN.x + 12, y: MUSICIAN.y }, MUSICIAN.y + 6);

    this.passersby = MARKET_LANES.map(
      (y, i) =>
        new Passerby(
          this,
          { texture: `passerby-${[1, 2][i]!}`, umbrella: `umbrella-${[1, 2][i]!}` },
          [420, 130][i]!,
          y,
          [-17, 22][i]!,
          MARKET_WIDTH,
        ),
    );

    const repeat = (delay: number, callback: () => void) => this.time.addEvent({ delay, loop: true, callback });
    repeat(700, () => this.floatUp('steam', { x: F.grill.x + 41, y: F.grill.y + 24, w: 0, h: 0 }, 12));
    repeat(900, () => this.floatUp('note', { x: MUSICIAN.x, y: MUSICIAN.y - 28, w: 0, h: 0 }, 12));
    // Strumming
    repeat(360, () => this.guitar.setY(MUSICIAN.y - 13 + (this.guitar.y === MUSICIAN.y - 13 ? 1 : 0)));
    let speaker = 0;
    repeat(3300, () => this.talk([0, 2, 1, 3][speaker++ % 4]!));
  }
}
