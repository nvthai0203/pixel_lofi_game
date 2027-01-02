import Phaser from 'phaser';
import type { Facing } from '../art/sprites';
import { paintLights, stillLit } from '../art/room';
import type { MusicPlayer } from '../audio/MusicPlayer';
import { GAME_HEIGHT, GAME_WIDTH, PLAYER_SPEED } from '../config';
import type { Steering } from '../controls/steering';
import type { Decor } from '../decor/Decor';
import type { Diary } from '../diary/Diary';
import type { CatGifts } from '../pets/CatGifts';
import type { Tapes } from '../tapes/Tapes';
import type { Fishing } from '../fishing/Fishing';
import type { Garden } from '../garden/Garden';
import type { FocusTimer } from '../focus/FocusTimer';
import { MEALS_TO_TRUST, type CatId, type Cats } from '../pets/Cats';
import { TREATS, type TreatId, type Wallet } from '../shop/Wallet';
import { withoutPower, type Soundscape } from '../audio/soundscape';
import type { Look } from '../scenery/look';
import type { Scenery } from '../scenery/Scenery';
import type { Letter, Mailbox } from '../mail/Mailbox';
import type { Neighbours } from '../neighbours/Neighbours';
import type { Stargazing } from '../stars/Stargazing';
import type { Speech } from '../ui/speech';
import { CANDLES } from '../world/candles';
import { contains, distance, type Point, type Rect } from '../world/geometry';
import { nearestInteractable, type Interactable } from '../world/interactable';
import type { WalkMap } from '../world/path';
import type { Bystander } from '../world/people';
import type { Light } from '../world/room';
import { Candles } from './Candles';
import { Player } from './Player';

/** Give up on walking somewhere after getting no closer for this long. */
const STUCK_MS = 250;
const FADE_MS = 220;
/** A finger that moves this far over the picture leads the player instead of tapping. In game pixels. */
const DRAG_START = 7;
/** The player has caught up with the finger. */
const DRAG_END = 5;
/** Often enough for a motorbike that passes by. */
const SOUND_MS = 100;
const PURR_MS = 4000;
/** How close the player's feet come to a cassette to pick it up, and how often it glints. */
const TAPE_REACH = 11;
const GLINT_MS = 2200;
/** The page's background, so the fade blends in with what is around the picture. */
const FADE_COLOR = [0x17, 0x12, 0x26] as const;

/** How long the lights falter in a power cut, and how long it takes to find a match. */
const FALTER_MS = 880;
const MATCH_MS = 1500;

/** Letters typed into a text field are not meant for the player in the game. */
function isTyping(): boolean {
  const active = document.activeElement;
  if (active instanceof HTMLTextAreaElement) return true;
  return active instanceof HTMLInputElement && (active.type === 'text' || active.type === 'number');
}

/** Points the player is walking through on their own. */
interface Route {
  points: Point[];
  /** Shortest distance to the next point so far, and the time since it last improved. */
  closest: number;
  stalledMs: number;
}

export interface SceneOptions {
  music: MusicPlayer;
  focus: FocusTimer;
  decor: Decor;
  diary: Diary;
  wallet: Wallet;
  cats: Cats;
  gifts: CatGifts;
  fishing: Fishing;
  tapes: Tapes;
  garden: Garden;
  stars: Stargazing;
  neighbours: Neighbours;
  mailbox: Mailbox;
  scenery: Scenery;
  /** The stick on touch screens. */
  steering: Steering;
  /** Shows what the grocery sells. */
  openShop: () => void;
  /** Shows the letters, with the ones just taken out unfolded. */
  openMail: (fresh: readonly Letter[]) => void;
  /** Shows the to-do list. */
  openTasks: () => void;
  /** Shows what the player can wear. */
  openOutfit: () => void;
  /** Tells the player something in a few words. */
  notify: (text: string) => void;
  /** Shows what a neighbour says, or nothing any more. */
  say: (speech: Speech | null) => void;
  /** Called with the action now in reach, or null when there is none. */
  onPromptChange: (label: string | null) => void;
}

export type PlaceKey = 'room' | 'roof' | 'street' | 'market' | 'cafe' | 'books' | 'pho' | 'office' | 'train';

export const CAT_NAMES: Record<CatId, string> = { home: 'mèo vàng', black: 'mèo đen' };

/** A place to walk around in: keys, taps, finding the way, things to use, and leaving for another place. */
export abstract class WalkScene<Id extends string> extends Phaser.Scene {
  protected readonly options: SceneOptions;
  protected player!: Player;
  protected route: Route | null = null;
  /** Object the player was sent to by a tap, used on arrival. */
  protected tapped: Interactable<Id> | null = null;
  protected nearby: Interactable<Id> | null = null;
  /** On the way to another place; nothing can be done here any more. */
  protected leaving = false;

  protected abstract walkMap: WalkMap;
  protected abstract readonly interactables: readonly Interactable<Id>[];
  protected abstract readonly entranceFacing: Facing;
  /** Benches and sofas: where the feet are while sitting on them. */
  protected readonly seats: Partial<Record<Id, Point>> = {};
  /** Depth of the small icons that float up. */
  protected abstract readonly effectsDepth: number;

  private keys!: Record<'up' | 'down' | 'left' | 'right' | 'w' | 'a' | 's' | 'd', Phaser.Input.Keyboard.Key>;
  /** When to update the sounds again, and how long a cat purrs. In the time of the scene. */
  private soundAt = 0;
  private purrUntil = 0;
  /** The look the place was last painted in. */
  private shown: Look | null = null;
  private promptLabel: string | null = null;
  /** What the finger or mouse button that is down on the picture does. */
  private touch: 'tap' | 'lead' | null = null;
  /** Seat the player is walking up to, and the one they sit on. */
  private nextSeat: Interactable<Id> | null = null;
  private seat: Interactable<Id> | null = null;

  constructor(key: PlaceKey, options: SceneOptions) {
    super(key);
    this.options = options;
  }

  /** Where the player is on the screen, from its left edge. */
  get playerOnScreen(): number {
    return this.player.x - this.cameras.main.worldView.x;
  }

  /** Where the player appears when coming from another place. */
  protected abstract entranceFrom(place: PlaceKey): Point;

  /** Uses whatever is in reach. Does nothing when there is nothing. */
  abstract interact(): void;

  /** Whether keys and taps move the player right now. */
  protected get canWalk(): boolean {
    return !this.leaving;
  }

  /** A focus session is running, so the player belongs at the desk. */
  protected get working(): boolean {
    const { phase, running } = this.options.focus.state;
    return phase === 'focus' && running;
  }

  /** Sitting on one of the `seats`. */
  protected get resting(): boolean {
    return this.seat !== null;
  }

  /** The seat in use, or the one the player is walking up to. */
  protected get chosenSeat(): Id | null {
    return (this.seat ?? this.nextSeat)?.id ?? null;
  }

  /** The picture shows a part of a place that is wider, and moves along with the player. */
  protected createPlayer(start: Point, floor: Rect, width = GAME_WIDTH): void {
    this.physics.world.setBounds(floor.x, floor.y, floor.w, floor.h);
    this.player = new Player(this, start.x, start.y);
    this.createInput();
    this.candles = new Candles(this, CANDLES[this.scene.key] ?? [], this.effectsDepth);
    this.showLook();
    this.createTape();
    this.events.on(Phaser.Scenes.Events.UPDATE, (time: number) => {
      this.showLook();
      this.findTape();
      this.candles.update(time);
      this.makeSound(time);
    });
    const camera = this.cameras.main;
    camera.setBounds(0, 0, width, GAME_HEIGHT);
    // After the physics step, so the picture and the player never move a pixel apart.
    this.events.on(Phaser.Scenes.Events.POST_UPDATE, () => {
      camera.scrollX = Math.round(this.player.x) - Math.floor(camera.width / 2);
    });
    this.events.on(Phaser.Scenes.Events.WAKE, (_: unknown, { from }: { from: PlaceKey }) => this.arrive(from));
  }

  /** The cassette somebody left here, if there is one. Walking up to it is enough to take it. */
  private tape!: Phaser.GameObjects.Image;

  private createTape(): void {
    this.tape = this.add.image(0, 0, 'catBowl').setOrigin(0.5, 1).setVisible(false);
    this.time.addEvent({
      delay: GLINT_MS,
      loop: true,
      callback: () => {
        const { x, y, visible } = this.tape;
        if (visible) this.floatUp('sparkle', { x, y: y - 9, w: 0, h: 0 }, 6);
      },
    });
  }

  private findTape(): void {
    const { tapes, music, diary, notify } = this.options;
    const { lost } = tapes;
    const isHere = lost?.place === this.scene.key;
    this.tape.setVisible(isHere);
    if (!isHere) return;
    const { id, at, track } = lost;
    this.tape.setTexture(`tape-${id}`).setPosition(at.x, at.y).setDepth(at.y);
    if (this.leaving || this.resting || distance(this.player, at) > TAPE_REACH) return;
    tapes.pickUp();
    diary.note(`tape:${id}`);
    const { playing, radio } = music.state;
    music.insert(track);
    for (const spread of [2, 9, 9]) this.floatUp('note', { x: at.x, y: at.y - 9, w: 0, h: 0 }, spread);
    const next = !playing ? 'Bấm phát để nghe.' : radio ? 'Nghe ở Thống kê, mục Băng cassette.' : 'Mở lên nghe luôn nhé.';
    notify(`Nhặt được băng “${track.title}”! ${next}`);
  }

  protected addSolid({ x, y, w, h }: Rect): Phaser.GameObjects.Zone {
    const zone = this.add.zone(x + w / 2, y + h / 2, w, h);
    this.physics.add.existing(zone, true);
    return zone;
  }

  /** Image with its top left corner at `at`. */
  protected addImage(key: string, at: Point, depth: number): Phaser.GameObjects.Image {
    return this.add.image(at.x, at.y, key).setOrigin(0).setDepth(depth);
  }

  /** Someone who stays where they are, with their feet at `at`. */
  protected addPerson(texture: string, at: Point, frame: string): Phaser.GameObjects.Sprite {
    return this.add.sprite(at.x, at.y, texture, frame).setOrigin(0.5, 1).setDepth(at.y);
  }

  protected addBystander({ texture, at, pose, left, luggage }: Bystander): Phaser.GameObjects.Sprite {
    const person = this.addPerson(texture, at, pose === 'typing' ? 'typing-idle' : pose).setFlipX(left ?? false);
    // Not in step with each other.
    if (pose === 'typing') person.play({ key: `${texture}-typing`, startFrame: at.x % 4 });
    if (luggage) this.add.image(at.x - 15, at.y, 'suitcase').setOrigin(0, 1).setDepth(at.y);
    return person;
  }

  /** People who go on talking, one after the other. */
  protected keepTalking(people: readonly Point[], delay: number): void {
    let speaker = 0;
    this.time.addEvent({
      delay,
      loop: true,
      callback: () => {
        const { x, y } = people[speaker++ % people.length]!;
        this.floatUp('bubble', { x, y: y - 30, w: 0, h: 0 }, 0);
      },
    });
  }

  /** Someone behind a counter, who turns to their work and back to the guests. */
  protected addStaff(texture: string, at: Point, isTalking = () => false): Phaser.GameObjects.Sprite {
    const person = this.addPerson(texture, at, 'down-idle');
    this.time.addEvent({
      delay: 2800,
      loop: true,
      callback: () => person.setFrame(person.frame.name === 'down-idle' && !isTalking() ? 'up-idle' : 'down-idle'),
    });
    return person;
  }

  /** Goes on shining in a power cut. */
  protected readonly hasOwnPower: boolean = false;
  protected readonly blackoutNews: string = 'Cúp điện rồi! Cả phố tối om.';
  protected candles!: Candles;

  /** Paints everything that depends on the time of day and the weather. */
  protected abstract paintLook(look: Look): void;

  /** Picture of the colours the place is multiplied by. Fill it with paintLight(). */
  protected addLight(key: string, depth: number, width = GAME_WIDTH): void {
    this.textures.createCanvas(key, width, GAME_HEIGHT);
    this.addImage(key, { x: 0, y: 0 }, depth).setBlendMode(Phaser.BlendModes.MULTIPLY);
  }

  /** Darkens the place, except around its lights. */
  protected paintLight(key: string, look: Look, ambient: Light['color'], lights: readonly Light[]): void {
    const light = this.textures.get(key) as Phaser.Textures.CanvasTexture;
    paintLights(light.context, ambient, stillLit([...lights, ...this.candles.lights], look));
    light.refresh();
  }

  /** What is heard here. */
  protected abstract sounds(look: Look): Soundscape;

  private makeSound(time: number): void {
    if (time < this.soundAt) return;
    this.soundAt = time + SOUND_MS;
    const purr = time < this.purrUntil ? 1 : 0;
    const look = this.localLook();
    const sounds = this.sounds(look);
    this.options.music.surround({ ...(look.blackout ? withoutPower(sounds) : sounds), purr });
  }

  private showLook(): void {
    const { look } = this.options.scenery;
    if (look === this.shown) return;
    const before = this.shown;
    this.shown = look;
    if (before && before.blackout !== look.blackout) {
      this.switchPower(look.blackout);
      return;
    }
    if (!before) {
      this.candles.set(look.blackout, this.lightsCandles);
      if (look.blackout && !this.lightsCandles) this.options.notify(this.blackoutNews);
    }
    this.repaintLook();
  }

  private repaintLook(): void {
    this.paintLook(this.localLook());
  }

  /** The look of the world, in a place that may have power of its own. */
  private localLook(): Look {
    const { look } = this.options.scenery;
    return this.hasOwnPower && look.blackout ? { ...look, blackout: false } : look;
  }

  /** Somebody lights the candles here as soon as it is dark. */
  protected get lightsCandles(): boolean {
    return true;
  }

  protected burnCandles(burning: boolean): void {
    this.candles.set(true, burning);
    this.repaintLook();
  }

  /** The lights falter before they go out, and come back all at once. */
  private switchPower(out: boolean): void {
    const { notify } = this.options;
    if (!this.working) notify(out ? this.blackoutNews : 'Có điện lại rồi!');
    if (!out) {
      this.candles.set(false, false);
      this.repaintLook();
      return;
    }
    const isOut = () => this.options.scenery.look.blackout;
    if (!this.hasOwnPower) this.falter();
    this.time.delayedCall(FALTER_MS, () => {
      if (isOut()) this.candles.set(true, false);
      this.repaintLook();
    });
    this.time.delayedCall(FALTER_MS + MATCH_MS, () => {
      if (isOut() && !this.hasOwnPower && this.lightsCandles) this.burnCandles(true);
    });
  }

  private falter(): void {
    const camera = this.cameras.main;
    const dim = (alpha: number, duration: number) => ({ targets: camera, alpha, duration });
    this.tweens.chain({
      tweens: [dim(0.55, 120), dim(1, 200), dim(0.8, 260), dim(0.4, 240), dim(1, 60)],
      onComplete: () => camera.setAlpha(1),
    });
  }

  protected arrive(from: PlaceKey): void {
    this.leaving = false;
    // What happened to the power meanwhile is no news here.
    if (this.shown?.blackout !== this.options.scenery.look.blackout) this.shown = null;
    this.touch = null;
    this.standUp();
    // Keys released while this place was asleep would otherwise stay down.
    this.input.keyboard!.resetKeys();
    this.player.place(this.entranceFrom(from), this.entranceFacing);
    this.cameras.main.fadeIn(FADE_MS, ...FADE_COLOR);
  }

  protected leaveTo(place: PlaceKey): void {
    if (this.leaving) return;
    this.leaving = true;
    this.walkAlong([]);
    this.tapped = null;
    this.setPrompt(null);
    const camera = this.cameras.main;
    camera.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      this.scene.switch(place, { from: this.scene.key });
    });
    camera.fadeOut(FADE_MS, ...FADE_COLOR);
  }

  protected setPrompt(label: string | null): void {
    if (label === this.promptLabel) return;
    this.promptLabel = label;
    this.options.onPromptChange(label);
  }

  protected interactableAt(point: Point): Interactable<Id> | null {
    return this.interactables.find((i) => contains(i.hitArea, point)) ?? null;
  }

  /** Walks up to one of the `seats` and sits down until the player moves again. */
  protected takeSeat(id: Id): void {
    if (this.nextSeat) return;
    this.nextSeat = this.interactables.find((i) => i.id === id)!;
    this.walkAlong(this.walkMap.findPath(this.player, this.nextSeat.anchor));
  }

  /** The player has reached the seat. */
  protected sitOn(_id: Id, seat: Point): void {
    this.player.rest(seat);
  }

  protected get workLabel(): string {
    return this.options.focus.state.phase === 'focus' ? 'Tập trung tiếp' : 'Bắt đầu tập trung';
  }

  protected standUp(): void {
    this.nextSeat = null;
    if (!this.seat) return;
    const { anchor } = this.seat;
    this.seat = null;
    this.player.body.enable = true;
    this.player.body.reset(anchor.x, anchor.y);
  }

  /** One step of walking, or of sitting still. */
  protected movePlayer(delta: number): void {
    const direction = this.nextDirection(delta);
    if (!this.seat) this.player.walk(direction);
    if (this.nextSeat && !this.route && !this.leaving) {
      this.seat = this.nextSeat;
      this.nextSeat = null;
      // Otherwise the seat would push the player out again.
      this.player.body.enable = false;
      this.sitOn(this.seat.id, this.seats[this.seat.id]!);
    }
    // On a seat the player is above its base but in front of it.
    this.player.setDepth(this.player.y + (this.seat ? 4 : 0));
  }

  /** Held on the keyboard or with the stick. */
  protected get heldDirection(): Point | null {
    return this.readKeys() ?? this.options.steering.direction;
  }

  private nextDirection(delta: number): Point {
    if (this.canWalk) {
      const held = this.heldDirection ?? this.leadTo();
      if (held) {
        this.standUp();
        this.route = null;
        this.tapped = null;
        return held;
      }
      if (this.tapped && this.hasReached(this.tapped)) {
        this.nearby = this.tapped;
        this.route = null;
        this.tapped = null;
        this.interact();
      }
    }
    return this.followRoute(delta);
  }

  /** Goes on past things that are closer, so that the prompt afterwards is about the same thing. */
  private hasReached(target: Interactable<Id>): boolean {
    if (!nearestInteractable(this.player, [target])) return false;
    return !this.route || nearestInteractable(this.player, this.interactables)?.id === target.id;
  }

  protected walkAlong(points: Point[]): void {
    this.route = points.length > 0 ? { points, closest: Infinity, stalledMs: 0 } : null;
  }

  /** Small icon that rises from the top of `from` and fades away. */
  protected floatUp(texture: string, from: Rect, spread: number): void {
    const x = Math.round(from.x + from.w / 2 + Phaser.Math.Between(-spread, spread));
    const icon = this.add.image(x, from.y, texture).setDepth(this.effectsDepth);
    this.tweens.add({
      targets: icon,
      y: from.y - 16,
      alpha: { from: 1, to: 0 },
      duration: 1500,
      onComplete: () => icon.destroy(),
    });
  }

  /** What buying this would do, or why it can't be bought now. */
  protected treatLabel(id: TreatId): string {
    const { treat, balance } = this.options.wallet;
    if (treat) return `Đã nạp sức, phiên tới +${TREATS[treat].bonus} xu`;
    const { action, price, bonus } = TREATS[id];
    if (price > balance) return `${action}: ${price} xu, còn thiếu ${price - balance}`;
    return `${action} (${price} xu, phiên tới +${bonus})`;
  }

  /** Small things to eat and drink, which make the next session worth more. */
  protected buyTreat(id: TreatId, icon: string, from: Rect): void {
    if (!this.options.wallet.buyTreat(id)) return;
    this.options.diary.note(`treat:${id}`);
    this.floatUp(icon, from, 1);
  }

  protected catLabel(id: CatId): string {
    const { cats, wallet } = this.options;
    const name = CAT_NAMES[id];
    const hungry = cats.isHungry(id);
    if (hungry && wallet.food > 0) return `Cho ${name} ăn (còn ${wallet.food} phần)`;
    const pet = `Vuốt ve ${name}`;
    if (id === 'home' || cats.adopted) return pet;
    return hungry ? `${pet} (đang đói)` : `${pet} (đã quen ${cats.trust}/${MEALS_TO_TRUST})`;
  }

  /** Feeds the cat if it is hungry and there is food, otherwise pets it. Returns whether it ate. */
  protected tendCat(id: CatId, at: Rect): boolean {
    const { cats, gifts, diary } = this.options;
    const wasAdopted = cats.adopted;
    const ate = cats.feed(id);
    if (ate) diary.note(`fed:${id}`);
    if (cats.adopted && !wasAdopted) diary.note('adopted');
    if (ate && (id === 'home' || cats.adopted)) gifts.thank(id, new Date());
    for (const spread of ate ? [3, 8, 8] : [4]) this.floatUp('heart', at, spread);
    this.purr();
    return ate;
  }

  protected purr(): void {
    this.purrUntil = this.time.now + PURR_MS;
    this.soundAt = 0;
  }

  private createInput(): void {
    const keyboard = this.input.keyboard!;
    // No key capture: the HTML buttons and the volume slider need these keys too.
    this.keys = keyboard.addKeys(
      { up: 'UP', down: 'DOWN', left: 'LEFT', right: 'RIGHT', w: 'W', a: 'A', s: 'S', d: 'D' },
      false,
    ) as typeof this.keys;
    keyboard.on('keydown-E', (event: KeyboardEvent) => {
      if (!event.repeat && !this.leaving && !isTyping()) this.interact();
    });
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      // Phaser keeps the click from moving focus, so hand the arrow keys back here.
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
      if (!this.canWalk) return;
      this.touch = 'tap';
      this.standUp();
      const point = { x: pointer.worldX, y: pointer.worldY };
      const target = this.interactableAt(point);
      this.tapped = target?.paid && target !== this.nearby ? null : target;
      this.walkAlong(this.walkMap.findPath(this.player, target?.anchor ?? point));
    });
  }

  /** Direction to the finger that moves over the picture, or null when there is none. */
  private leadTo(): Point | null {
    const pointer = this.input.activePointer;
    if (!pointer.isDown) this.touch = null;
    if (!this.touch) return null;
    if (pointer.getDistance() > DRAG_START) this.touch = 'lead';
    if (this.touch !== 'lead') return null;
    const to = {
      x: pointer.x + this.cameras.main.worldView.x - this.player.x,
      y: pointer.y - this.player.y,
    };
    return Math.hypot(to.x, to.y) > DRAG_END ? to : { x: 0, y: 0 };
  }

  /** Direction held on the keyboard, or null when no movement key is down. */
  private readKeys(): Point | null {
    if (isTyping()) return null;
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
}
