import Phaser from 'phaser';
import { distance, type Point } from '../world/geometry';
import { nearestInteractable } from '../world/interactable';
import { WalkScene } from './WalkScene';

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
