import Phaser from 'phaser';
import { lastDays } from '../focus/history';
import { FRIEND_COINS, type Chat } from '../neighbours/Neighbours';
import { neighbour, type NeighbourId } from '../neighbours/people';
import { distance, type Point } from '../world/geometry';
import { nearestInteractable } from '../world/interactable';
import { WalkScene, type PlaceKey } from './WalkScene';

/** How often someone with something to tell shows it. */
const STORY_SIGN_MS = 3600;

/** A place with a table to work at. The player sits there while a focus session is running. */
export abstract class WorkScene<Id extends string> extends WalkScene<Id> {
  /** Where the player's feet are while sitting, and the free spot right behind the chair. */
  protected abstract readonly workSeat: Point;
  protected abstract readonly behindChair: Point;
  /** The player is free to walk, or is taking, using or leaving the chair. */
  protected posture: 'free' | 'sittingDown' | 'seated' | 'gettingUp' = 'free';
  /** Collision of the chair, switched off while the player uses it. */
  protected chairBody!: Phaser.Physics.Arcade.StaticBody;

  /** Something to do right now, wherever the player is. Comes before what is in reach. */
  protected momentary: string | null = null;

  /** The conversation the player is in: with whom, where, and the line that was said last. */
  private conversation: { who: NeighbourId; id: Id; chat: Chat; line: number } | null = null;
  private readonly neighbours = new Map<NeighbourId, Phaser.GameObjects.Sprite>();

  /** Picks the table for a session that starts, where there is more than one. */
  protected chooseWorkplace(): void {}

  protected abstract labelFor(id: Id): string;
  /** Uses the thing in reach, other than pausing a running session. */
  protected abstract use(id: Id): void;

  override update(_time: number, delta: number): void {
    if (!this.leaving) this.updatePosture();
    if (this.posture !== 'seated') this.movePlayer(delta);

    if (this.leaving) return;
    this.nearby = nearestInteractable(this.player, this.interactables);
    // Walking away ends it.
    if (this.conversation && (this.working || this.nearby?.id !== this.conversation.id)) this.endTalk();
    if (this.working) this.setPrompt('Tạm dừng');
    else if (this.momentary) this.setPrompt(this.momentary);
    else if (this.resting) this.setPrompt('Đứng dậy');
    else this.setPrompt(this.nearby && this.labelFor(this.nearby.id));
  }

  interact(): void {
    if (this.working) this.options.focus.toggle();
    else if (this.resting) this.standUp();
    else if (this.nearby) this.use(this.nearby.id);
  }

  protected override get canWalk(): boolean {
    return super.canWalk && this.posture === 'free';
  }

  /** Lets sound start on a tap on these. The player still has to walk there before anything plays. */
  protected unlockMusicOn(ids: readonly Id[]): void {
    this.input.on('pointerup', (pointer: Phaser.Input.Pointer) => {
      const id = this.interactableAt({ x: pointer.worldX, y: pointer.worldY })?.id;
      if (id && ids.includes(id)) this.options.music.unlock();
    });
  }

  /** Someone with a name. They stand behind a counter, unless another frame is given. */
  protected addNeighbour(who: NeighbourId, texture: string, at: Point, frame?: string): void {
    const isTalking = () => this.conversation?.who === who;
    this.neighbours.set(who, frame ? this.addPerson(texture, at, frame) : this.addStaff(texture, at, isTalking));
    this.time.addEvent({
      delay: STORY_SIGN_MS,
      loop: true,
      callback: () => {
        if (!this.conversation && this.options.neighbours.hasStory(who, new Date())) this.floatOver(who, 'bubble');
      },
    });
  }

  protected talkLabel(who: NeighbourId): string {
    if (!this.conversation) return this.options.neighbours.labelFor(who, new Date());
    return this.saysMore ? 'Nghe tiếp' : `Chào ${neighbour(who).name}`;
  }

  /** Begins to talk to the neighbour at `id`, or goes on to what they say next. */
  protected talkTo(who: NeighbourId, id: Id): void {
    if (!this.conversation) {
      const { neighbours, scenery, focus, wallet, cats } = this.options;
      const now = new Date();
      const [today] = lastDays(focus.state.history, now, 1);
      const moment = { now, look: scenery.look, sessions: today!.sessions, treat: wallet.treat, adopted: cats.adopted };
      this.conversation = { who, id, chat: neighbours.talk(who, moment), line: 0 };
      const person = this.neighbours.get(who);
      if (person?.frame.name === 'up-idle') person.setFrame('down-idle');
    } else if (this.saysMore) {
      this.conversation.line++;
    } else {
      this.endTalk();
      return;
    }
    this.options.say({ who, name: neighbour(who).name, text: this.conversation.chat.lines[this.conversation.line]! });
  }

  protected override leaveTo(place: PlaceKey): void {
    this.endTalk();
    super.leaveTo(place);
  }

  private get saysMore(): boolean {
    return this.conversation !== null && this.conversation.line < this.conversation.chat.lines.length - 1;
  }

  /** A story that was not heard to the end is told again next time. */
  private endTalk(): void {
    if (!this.conversation) return;
    const { who, chat } = this.conversation;
    const wasLast = !this.saysMore;
    this.conversation = null;
    this.options.say(null);
    if (!wasLast || chat.story === null) return;
    this.floatOver(who, 'heart');
    if (this.options.neighbours.heard(who, chat.story, new Date())) {
      const { name } = neighbour(who);
      this.options.notify(`Bạn và ${name} giờ là bạn thân! Được ${FRIEND_COINS} xu và một tấm ảnh treo trong phòng.`);
    }
  }

  private floatOver(who: NeighbourId, icon: string): void {
    const { x, y } = this.neighbours.get(who)!;
    this.floatUp(icon, { x, y: y - 30, w: 0, h: 0 }, 1);
  }

  private updatePosture(): void {
    if (this.working && this.posture === 'free') this.chooseWorkplace();
    const { workSeat, behindChair } = this;
    if (this.working) {
      if (this.posture === 'free' || this.posture === 'gettingUp') {
        this.standUp();
        this.posture = 'sittingDown';
        this.tapped = null;
        this.chairBody.enable = false;
        this.walkAlong([...this.walkMap.findPath(this.player, behindChair), workSeat]);
      } else if (this.posture === 'sittingDown' && !this.route) {
        this.posture = 'seated';
        this.player.sit(workSeat);
        this.player.setDepth(workSeat.y);
      }
    } else if (this.posture === 'sittingDown' || this.posture === 'seated') {
      this.posture = 'gettingUp';
      // Paused on the way to the table: the player is not in the chair, so just stop.
      const inChair = distance(this.player, workSeat) < distance(workSeat, behindChair);
      this.walkAlong(inChair ? [behindChair] : []);
    } else if (this.posture === 'gettingUp' && !this.route) {
      this.posture = 'free';
      this.chairBody.enable = true;
    }
  }
}
