import Phaser from 'phaser';
import type { Facing } from '../art/sprites';
import { PLAYER_SPEED } from '../config';
import { withLength, type Point } from '../world/geometry';
import { FEET } from '../world/path';

export class Player extends Phaser.Physics.Arcade.Sprite {
  declare body: Phaser.Physics.Arcade.Body;
  private facing: Facing = 'down';

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, 'player', 'down-idle');
    scene.add.existing(this);
    scene.physics.add.existing(this);
    // x, y is the point between the feet; only the feet collide.
    this.setOrigin(0.5, 1);
    this.body.setSize(FEET.w, FEET.h).setOffset(this.width / 2 + FEET.x, this.height + FEET.y);
    this.setCollideWorldBounds(true);
  }

  /** Walks towards `dir`. A zero vector stops. */
  walk(dir: Point): void {
    const velocity = withLength(dir, PLAYER_SPEED);
    this.setVelocity(velocity.x, velocity.y);
    if (velocity.x === 0 && velocity.y === 0) {
      this.anims.stop();
      this.setFrame(`${this.facing}-idle`);
      return;
    }
    if (Math.abs(velocity.x) >= Math.abs(velocity.y)) {
      this.facing = 'side';
      this.setFlipX(velocity.x < 0);
    } else {
      this.facing = velocity.y < 0 ? 'up' : 'down';
      this.setFlipX(false);
    }
    this.anims.play(this.facing, true);
  }

  /** Stands still at `at`, looking in the given direction. */
  place(at: Point, facing: Facing): void {
    this.body.reset(at.x, at.y);
    this.facing = facing;
    this.setFlipX(false);
  }

  /** Turns to the side while standing, with one foot forward for a `step`. */
  look(side: 'left' | 'right', step: boolean): void {
    this.facing = 'side';
    this.setFlipX(side === 'left');
    this.setFrame(step ? 'side-stepA' : 'side-idle');
  }

  /** Sits on a bench, seen from the front, until the next call to walk(). */
  rest(seat: Point): void {
    this.body.reset(seat.x, seat.y);
    this.facing = 'down';
    this.setFlipX(false);
    this.anims.stop();
    this.setFrame('resting-idle');
  }

  /** Sits with the back to us until the next call to walk(). */
  lookAway(seat: Point): void {
    this.body.reset(seat.x, seat.y);
    this.facing = 'up';
    this.setFlipX(false);
    this.anims.stop();
    this.setFrame('up-idle');
  }

  /** Sits down at the desk and types until the next call to walk(). */
  sit(seat: Point): void {
    this.body.reset(seat.x, seat.y);
    this.facing = 'up';
    this.setFlipX(false);
    this.anims.play('typing', true);
  }
}
