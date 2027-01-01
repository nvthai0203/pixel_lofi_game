import Phaser from 'phaser';
import { PLAYER_SPEED } from '../config';
import { distance, type Point } from '../world/geometry';

/** Distance it keeps to the player. */
const GAP = 20;
const SPEED = PLAYER_SPEED * 1.15;

/** A cat that walks exactly where the player walked, so it never runs into anything. */
export class FollowingCat extends Phaser.GameObjects.Sprite {
  private trail: Point[] = [];

  constructor(scene: Phaser.Scene, at: Point) {
    super(scene, at.x, at.y, 'blackCat-walk-0');
    this.setOrigin(0.5, 1);
    scene.add.existing(this);
  }

  follow(leader: Point, delta: number): void {
    if (!this.visible) {
      // Gets off the bus together with the player.
      this.trail = [];
      this.setPosition(leader.x, leader.y).setVisible(true);
    }
    if (distance(this.trail.at(-1) ?? this, leader) > 4) this.trail.push({ x: leader.x, y: leader.y });

    if (distance(this, leader) <= GAP) {
      this.anims.stop();
      this.setTexture('blackCat-walk-0');
    } else {
      this.advance((SPEED * delta) / 1000);
      this.anims.play('blackCat-walk', true);
    }
    this.setDepth(this.y);
  }

  private advance(length: number): void {
    let left = length;
    for (let next = this.trail[0]; next && left > 0; next = this.trail[0]) {
      const d = distance(this, next);
      const share = d > left ? left / d : 1;
      // The picture looks to the left.
      if (Math.abs(next.x - this.x) > 0.5) this.setFlipX(next.x > this.x);
      this.setPosition(this.x + (next.x - this.x) * share, this.y + (next.y - this.y) * share);
      if (share === 1) this.trail.shift();
      left -= d;
    }
  }
}
