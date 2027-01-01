import Phaser from 'phaser';
import type { Facing } from '../art/sprites';
import { PLAYER_SPEED } from '../config';
import { withLength, type Point } from '../world/geometry';

export class Player extends Phaser.Physics.Arcade.Sprite {
  declare body: Phaser.Physics.Arcade.Body;
  private facing: Facing = 'down';

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, 'player', 'down-idle');
    scene.add.existing(this);
    scene.physics.add.existing(this);
    // x, y is the point between the feet; only the feet collide.
    this.setOrigin(0.5, 1);
    this.body.setSize(10, 5).setOffset(3, 19);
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
    this.anims.play(`walk-${this.facing}`, true);
  }
}
